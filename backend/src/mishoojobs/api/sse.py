import asyncio
import json
import logging
import time
from typing import AsyncGenerator, List
from sqlalchemy import case, cast, select
from sqlalchemy.dialects.postgresql import insert

logger = logging.getLogger(__name__)

from mishoojobs.database import async_session_factory
from mishoojobs.models.scam import ScamAssessment
from mishoojobs.models.vacancy import ExternalJobLink, JobVacancy
from mishoojobs.schemas.job import (
    PortalName,
    PortalScraperStatus,
    PortalStatusEvent,
    SearchParams,
    SeniorityFilterEnum,
    VacancyDTO,
)
from mishoojobs.services.deduplicator import CrossPortalDeduplicator
from mishoojobs.services.scam_detector import MexicanScamDetector
from mishoojobs.services.scrapers.computrabajo import ComputrabajoScraper
from mishoojobs.services.scrapers.indeed import IndeedScraper
from mishoojobs.services.scrapers.occ import OCCScraper
from mishoojobs.services.verifier import URLVerifier

def format_sse(event: str, data: dict) -> str:
    """Formats payload into SSE wire specification."""
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False, default=str)}\n\n"

async def persist_vacancies_safe(vacancies: List[VacancyDTO]) -> None:
    """Persists discovered active vacancies and external links to PostgreSQL using upsert."""
    if not vacancies:
        return
    try:
        async with async_session_factory() as session:
            for v in vacancies:
                stmt = (
                    insert(JobVacancy)
                    .values(
                        fingerprint=v.fingerprint,
                        title=v.title,
                        company_name=v.company_name,
                        location_city=v.location_city,
                        location_state=v.location_state,
                        modality=v.modality,
                        seniority_level=v.seniority_level.value if hasattr(v.seniority_level, "value") else v.seniority_level,
                        years_required_min=v.years_required_min,
                        is_real_first_job=v.is_real_first_job,
                        audit_status=v.audit_status.value if hasattr(v.audit_status, "value") else v.audit_status,
                        reasoning=v.reasoning,
                        has_discrepancy=v.has_discrepancy,
                        salary_min=v.salary_min,
                        salary_max=v.salary_max,
                        salary_period=v.salary_period.value if v.salary_period else None,
                        currency="MXN",
                        description_clean=v.description,
                        skills_extracted=v.skills,
                        published_at=v.published_at,
                        is_verified_active=True,
                    )
                    .on_conflict_do_update(
                        index_elements=["fingerprint"],
                        set_={
                            "salary_min": v.salary_min,
                            "salary_max": v.salary_max,
                            "skills_extracted": v.skills,
                            "published_at": v.published_at,
                            "audit_status": case(
                                (JobVacancy.audit_status == "verified", JobVacancy.audit_status),
                                else_=cast(
                                    v.audit_status.value if hasattr(v.audit_status, "value") else v.audit_status,
                                    JobVacancy.audit_status.type,
                                ),
                            ),
                            "seniority_level": case(
                                (JobVacancy.audit_status == "verified", JobVacancy.seniority_level),
                                else_=cast(
                                    v.seniority_level.value if hasattr(v.seniority_level, "value") else v.seniority_level,
                                    JobVacancy.seniority_level.type,
                                ),
                            ),
                            "years_required_min": case(
                                (JobVacancy.audit_status == "verified", JobVacancy.years_required_min),
                                else_=v.years_required_min,
                            ),
                            "is_real_first_job": case(
                                (JobVacancy.audit_status == "verified", JobVacancy.is_real_first_job),
                                else_=v.is_real_first_job,
                            ),
                            "reasoning": case(
                                (JobVacancy.audit_status == "verified", JobVacancy.reasoning),
                                else_=v.reasoning,
                            ),
                            "has_discrepancy": case(
                                (JobVacancy.audit_status == "verified", JobVacancy.has_discrepancy),
                                else_=v.has_discrepancy,
                            ),
                        },
                    )
                    .returning(JobVacancy.id)
                )
                res = await session.execute(stmt)
                vac_id = res.scalar_one_or_none()

                if vac_id:
                    if v.scam_report:
                        existing_scam = await session.execute(
                            select(ScamAssessment.id)
                            .where(ScamAssessment.vacancy_fingerprint == v.fingerprint)
                            .limit(1)
                        )
                        if not existing_scam.scalars().first():
                            scam_stmt = insert(ScamAssessment).values(
                                vacancy_fingerprint=v.fingerprint,
                                risk_level=v.scam_report.risk_level.value,
                                risk_categories=v.scam_report.risk_categories,
                                matched_indicators=v.scam_report.matched_indicators,
                                badge_label=v.scam_report.badge_label,
                                explanation=v.scam_report.explanation,
                            )
                            await session.execute(scam_stmt)

                    existing_links_res = await session.execute(
                        select(ExternalJobLink.direct_url).where(ExternalJobLink.vacancy_id == vac_id)
                    )
                    existing_urls = set(existing_links_res.scalars().all())

                    for link in v.external_links:
                        if link.direct_url not in existing_urls:
                            link_stmt = insert(ExternalJobLink).values(
                                vacancy_id=vac_id,
                                portal_name=link.portal_name.value,
                                direct_url=link.direct_url,
                                http_status_code=link.http_status_code or 200,
                                is_active=link.is_active,
                            )
                            await session.execute(link_stmt)
                            existing_urls.add(link.direct_url)
            await session.commit()
    except Exception as e:
        logger.warning(f"Error persisting vacancies safe: {e}")

async def job_search_stream_generator(params: SearchParams) -> AsyncGenerator[str, None]:
    """Concurrent multi-portal streaming generator yielding SSE events in real-time."""
    start_time = time.monotonic()
    scrapers = [
        (PortalName.COMPUTRABAJO, ComputrabajoScraper()),
        (PortalName.INDEED, IndeedScraper()),
        (PortalName.OCC, OCCScraper()),
    ]

    verifier = URLVerifier()
    deduplicator = CrossPortalDeduplicator()
    all_extracted_vacancies: List[VacancyDTO] = []

    # 1. Emit initial "searching" events for all portals immediately
    for portal_name, _ in scrapers:
        yield format_sse(
            "portal_status",
            PortalStatusEvent(
                portal=portal_name,
                status=PortalScraperStatus.SEARCHING,
                count=0,
                message=f"{portal_name.value.capitalize()}: Consultando en tiempo real...",
                duration_ms=0,
            ).model_dump(mode="json"),
        )

    scam_detector = MexicanScamDetector()

    # 2. Worker function for each portal
    async def run_portal(p_name: PortalName, scraper) -> tuple[PortalName, List[VacancyDTO], int, str]:
        p_start = time.monotonic()
        try:
            raw_vacancies = await scraper.search(
                query=params.query,
                location=params.location,
                modality=params.modality.value if params.modality else "all",
                seniority=params.seniority.value if params.seniority else "all",
                limit=params.limit_per_portal,
            )

            # Filter out listings with foreign visa restrictions (FR-015, SC-003)
            mexican_filtered = [
                v for v in raw_vacancies
                if not scam_detector.is_foreign_visa_restricted(v.title, v.description)
            ]

            # In-flight URL verification (FR-002)
            verified = await verifier.verify_vacancies(mexican_filtered)

            # Predatory and scam assessment (FR-012, FR-013)
            for v in verified:
                v.scam_report = scam_detector.assess_vacancy(v.title, v.description)

            # Filter stream batches if specific seniority requested
            if params.seniority and params.seniority.value != "all":
                target_tier = params.seniority.value
                verified = [
                    v for v in verified
                    if (v.seniority_level.value if hasattr(v.seniority_level, "value") else v.seniority_level) == target_tier
                ]

            p_duration = int((time.monotonic() - p_start) * 1000)
            return (p_name, verified, p_duration, "completed")
        except asyncio.TimeoutError:
            p_duration = int((time.monotonic() - p_start) * 1000)
            return (p_name, [], p_duration, "timeout")
        except Exception as exc:
            logger.warning("Portal %s search failed: %s", p_name.value if hasattr(p_name, "value") else p_name, exc, exc_info=True)
            p_duration = int((time.monotonic() - p_start) * 1000)
            return (p_name, [], p_duration, "error")

    # Run scrapers as tasks completed in arrival order (progressive delivery)
    tasks = [asyncio.create_task(run_portal(p_name, sc)) for p_name, sc in scrapers]

    for completed_task in asyncio.as_completed(tasks):
        portal_name, verified_vacs, duration_ms, status_str = await completed_task

        if status_str == "completed":
            p_status = PortalScraperStatus.COMPLETED
            deduped_portal_vacs, _ = deduplicator.deduplicate_batch(verified_vacs) if verified_vacs else ([], None)
            delivered_count = len(deduped_portal_vacs)
            msg = f"{portal_name.value.capitalize()}: {delivered_count} vacantes verificadas"
        elif status_str == "timeout":
            p_status = PortalScraperStatus.TIMEOUT
            deduped_portal_vacs = []
            delivered_count = 0
            msg = f"{portal_name.value.capitalize()}: Tiempo de espera agotado"
        else:
            p_status = PortalScraperStatus.ERROR
            deduped_portal_vacs = []
            delivered_count = 0
            msg = f"{portal_name.value.capitalize()}: No disponible temporalmente"

        # Emit portal status update with actual verified vacancies delivered
        yield format_sse(
            "portal_status",
            PortalStatusEvent(
                portal=portal_name,
                status=p_status,
                count=delivered_count,
                message=msg,
                duration_ms=duration_ms,
            ).model_dump(mode="json"),
        )

        # Emit batch if vacancies found
        if deduped_portal_vacs:
            all_extracted_vacancies.extend(deduped_portal_vacs)
            asyncio.create_task(persist_vacancies_safe(deduped_portal_vacs))
            yield format_sse(
                "vacancy_batch",
                {
                    "portal": portal_name.value,
                    "vacancies": [v.model_dump(mode="json") for v in deduped_portal_vacs],
                },
            )

    # 3. Cross-portal Deduplication
    unique_vacancies, summary = deduplicator.deduplicate_batch(all_extracted_vacancies)
    yield format_sse(
        "deduplication_summary",
        {
            **summary.model_dump(mode="json"),
            "vacancies": [v.model_dump(mode="json") for v in unique_vacancies],
        },
    )

    # 4. Async persistence in background
    asyncio.create_task(persist_vacancies_safe(unique_vacancies))

    # 5. Emit terminal stream_end event
    total_duration_ms = int((time.monotonic() - start_time) * 1000)
    final_status = "complete" if unique_vacancies else "failed" if not all_extracted_vacancies else "partial"
    yield format_sse(
        "stream_end",
        {
            "status": final_status,
            "total_vacancies": len(unique_vacancies),
            "total_duration_ms": total_duration_ms,
        },
    )
