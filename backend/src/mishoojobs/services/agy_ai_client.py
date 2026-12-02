import asyncio
import json
import re
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse
import yaml

from mishoojobs.config import settings
from mishoojobs.schemas.master_profile import MasterProfileSchema


def _sanitize_http_url(raw_url: Any) -> Optional[str]:
    """Return a trimmed http(s) URL if valid and safe, else None."""
    if not isinstance(raw_url, str):
        return None
    candidate = raw_url.strip()
    if not candidate:
        return None
    if candidate.lower().startswith("www."):
        candidate = f"https://{candidate}"
    parsed = urlparse(candidate)
    if (
        parsed.scheme.lower() in ("http", "https")
        and parsed.netloc
        and not any(ch.isspace() for ch in parsed.netloc)
    ):
        return candidate
    return None


def _normalize_cert_key(value: Any) -> str:
    """Normalize certificate name or issuer for case-insensitive matching."""
    return " ".join(str(value or "").lower().split())


def _hydrate_certificate_urls(content: Dict[str, Any], master_profile: Dict[str, Any]) -> None:
    """Ensure generated CV certificates retain valid http(s) URLs from the Master Profile."""
    gen_certs = content.get("certificates")
    if not isinstance(gen_certs, list):
        return

    master_certs = master_profile.get("certificates") or []
    by_name_issuer: Dict[Tuple[str, str], str] = {}
    by_name: Dict[str, str] = {}

    if isinstance(master_certs, list):
        for mc in master_certs:
            if not isinstance(mc, dict):
                continue
            safe_url = _sanitize_http_url(mc.get("url"))
            if not safe_url:
                continue
            name_key = _normalize_cert_key(mc.get("name"))
            issuer_key = _normalize_cert_key(mc.get("issuer"))
            if name_key:
                by_name.setdefault(name_key, safe_url)
                if issuer_key:
                    by_name_issuer.setdefault((name_key, issuer_key), safe_url)

    for cert in gen_certs:
        if not isinstance(cert, dict):
            continue
        name_key = _normalize_cert_key(cert.get("name"))
        issuer_key = _normalize_cert_key(cert.get("issuer"))
        matched_url = by_name_issuer.get((name_key, issuer_key)) or by_name.get(name_key)
        if matched_url:
            cert["url"] = matched_url
            continue

        safe_existing = _sanitize_http_url(cert.get("url"))
        if safe_existing:
            cert["url"] = safe_existing
        else:
            cert.pop("url", None)


def count_cv_words(content: Dict[str, Any]) -> int:
    """Recursively counts words in all string fields of a CV content structure."""
    total = 0
    if isinstance(content, str):
        return len(content.split())
    elif isinstance(content, dict):
        for v in content.values():
            total += count_cv_words(v)
    elif isinstance(content, list):
        for item in content:
            total += count_cv_words(item)
    return total


def normalize_primer_empleo_text(text: str) -> str:
    """Normalizes legacy 'Primer Empleo Real' wording to 'Primer Empleo'."""
    if not text:
        return text
    return re.sub(r"\bprimer\s+empleo\s+real\b", "Primer Empleo", text, flags=re.IGNORECASE)


class AgyAIClient:
    """Orchestrates Tier 2 deep AI evaluations, resume parsing, and CV generation via local agy CLI with zero external paid API keys."""

    PROMPT_TEMPLATE = (
        "Eres MishooJobs AI, un mentor senior de software y analista de empleo en México enfocado en estudiantes y desarrolladores junior.\n"
        "Evalúa la compatibilidad entre el perfil del candidato y la vacante laboral descrita abajo.\n\n"
        "PERFIL DEL CANDIDATO (HABILIDADES REPORTADAS):\n"
        "{candidate_skills_json}\n\n"
        "ROL OBJETIVO:\n"
        "{target_role}\n\n"
        "HABILIDADES DESEADAS / REQUERIDAS POR LA VACANTE:\n"
        "{desired_skills_json}\n\n"
        "DESCRIPCIÓN DE LA VACANTE:\n"
        "{job_description}\n\n"
        "INSTRUCCIONES DE EVALUACIÓN:\n"
        "1. Calcula un puntaje de compatibilidad real del 0 al 100 evaluando qué porcentaje de las habilidades deseadas/requeridas y requisitos técnicos de la vacante cubre el candidato.\n"
        "2. Identifica las habilidades del candidato que coinciden exactamente o estrechamente con las habilidades requeridas por la vacante y su descripción.\n"
        "3. Identifica las habilidades faltantes críticas (skill gaps) que la vacante solicita o requiere explícitamente y el candidato no posee.\n"
        "4. Proporciona un resumen de preparación (role_readiness_summary) conciso, honesto y constructivo en español mexicano.\n"
        "5. Ofrece un consejo accionable (actionable_advice) con un proyecto o recurso concreto para subsanar los skill gaps.\n\n"
        "RESPONDE ESTRICTAMENTE EN FORMATO JSON CON ESTA ESTRUCTURA:\n"
        "{\n"
        '  "fit_score": <numero entero 0-100>,\n'
        '  "fit_tier": "<high | moderate | low>",\n'
        '  "matched_skills": ["<habilidad 1>", "<habilidad 2>"],\n'
        '  "missing_skills": ["<brecha 1>", "<brecha 2>"],\n'
        '  "role_readiness_summary": "<texto explicativo>",\n'
        '  "actionable_advice": "<recomendacion concreta>"\n'
        "}"
    )

    AUDIT_PROMPT_TEMPLATE = (
        "Eres MishooJobs AI, un auditor y analista de empleo en tecnología en México.\n"
        "Tu objetivo es realizar una auditoría de experiencia requerida sobre la siguiente vacante para determinar si califica como un auténtico 'Primer Empleo (0 Exp)', identificar discrepancias ('Fake Junior') o su nivel de experiencia real.\n\n"
        "TÍTULO DE LA VACANTE:\n"
        "{title}\n\n"
        "EMPRESA:\n"
        "{company_name}\n\n"
        "DESCRIPCIÓN DE LA VACANTE:\n"
        "{job_description}\n\n"
        "INSTRUCCIONES DE AUDITORÍA:\n"
        "1. Analiza el título y la descripción completa para extraer los años mínimos de experiencia laboral comercial previa requeridos (years_required_min: entero >= 0 o null si la vacante no especifica los años requeridos).\n"
        "2. Clasifica el nivel de experiencia (seniority_level) estrictamente entre: 'pasantia', 'primer_empleo', 'junior', 'mid', 'senior'.\n"
        "   - 'pasantia': Prácticas profesionales, residencias o servicio social para estudiantes en curso.\n"
        "   - 'primer_empleo': Empleo formal pagado por nómina que NO exige ninguna experiencia laboral previa (estrictamente 0 años requeridos).\n"
        "   - 'junior': Puestos de entrada que solicitan 1 año de experiencia (o hasta 2 años si es afín).\n"
        "   - 'mid': Puestos que requieren entre 2 y 4 años de experiencia.\n"
        "   - 'senior': Puestos que requieren 5 o más años de experiencia laboral, arquitectos de software o tech leads.\n"
        "3. Determina 'is_real_first_job': estrictamente true si years_required_min == 0 y es un empleo formal remunerado (no pasantía estudiantil sin goce de sueldo ni esquema piramidal).\n"
        "4. Determina 'has_discrepancy': true si el título dice Junior, Jr, Trainee o Practicante pero el cuerpo exige 2 o más años de experiencia (reclasificando a 'mid' o 'senior').\n"
        "5. Redacta una explicación concisa y justificada en español mexicano (reasoning).\n\n"
        "RESPONDE ESTRICTAMENTE EN FORMATO JSON CON ESTA ESTRUCTURA:\n"
        "{\n"
        '  "seniority_level": "<pasantia | primer_empleo | junior | mid | senior>",\n'
        '  "years_required_min": <numero entero >= 0 o null>,\n'
        '  "is_real_first_job": <true | false>,\n'
        '  "has_discrepancy": <true | false>,\n'
        '  "reasoning": "<explicacion breve en espanol>"\n'
        "}"
    )

    PARSE_RESUME_PROMPT_TEMPLATE = (
        "Eres MishooJobs AI, un especialista en estructuración de perfiles técnicos y de ingeniería para estudiantes y juniors en México.\n"
        "Tu objetivo es analizar el texto del currículum proporcionado y estructurarlo estrictamente según el esquema canónico del Perfil Maestro (Master Career Knowledge Base) de MishooJobs.\n\n"
        "TEXTO DEL CURRÍCULUM:\n"
        "{raw_resume_text}\n\n"
        "INSTRUCCIONES DE ESTRUCTURACIÓN:\n"
        "1. Extrae personal_info: full_name, headline, email, phone, location, website, github, linkedin, photo (boolean, default true).\n"
        "2. Extrae about_me: resumen profesional conciso destacando metas y enfoque técnico.\n"
        "3. Categoriza tech en: backend, frontend, databases, messaging_distributed, ai_data, devops_cloud, tools.\n"
        "4. Extrae languages: lista de objetos con language y level (ej: Nativo, B2 - Intermedio Avanzado, C1 - Profesional).\n"
        "5. Extrae experience: lista de objetos con company, role, location, start_date, end_date, current (bool), highlights (viñetas con logros y acciones técnicas).\n"
        "6. Extrae projects: lista de objetos con name, description, technologies (lista de strings), link, highlights.\n"
        "7. Extrae education: lista de objetos con institution, degree, field, start_date, end_date, gpa, current (bool).\n"
        "8. Extrae certificates: lista de objetos con name, issuer, issue_date, expiry_date, credential_id, url.\n"
        "9. Extrae logros_academicos: lista de objetos con title, organization, date, description.\n\n"
        "RESPONDE ESTRICTAMENTE EN FORMATO JSON CON ESTA ESTRUCTURA:\n"
        "{\n"
        '  "personal_info": {\n'
        '    "full_name": "...",\n'
        '    "headline": "...",\n'
        '    "email": "...",\n'
        '    "phone": "...",\n'
        '    "location": "...",\n'
        '    "website": "...",\n'
        '    "github": "...",\n'
        '    "linkedin": "...",\n'
        '    "photo": true\n'
        "  },\n"
        '  "about_me": "...",\n'
        '  "tech": {\n'
        '    "backend": [...],\n'
        '    "frontend": [...],\n'
        '    "databases": [...],\n'
        '    "messaging_distributed": [...],\n'
        '    "ai_data": [...],\n'
        '    "devops_cloud": [...],\n'
        '    "tools": [...]\n'
        "  },\n"
        '  "languages": [ {"language": "...", "level": "..."} ],\n'
        '  "experience": [ {"company": "...", "role": "...", "location": "...", "start_date": "...", "end_date": "...", "current": false, "highlights": [...]} ],\n'
        '  "projects": [ {"name": "...", "description": "...", "technologies": [...], "link": "...", "highlights": [...]} ],\n'
        '  "education": [ {"institution": "...", "degree": "...", "field": "...", "start_date": "...", "end_date": "...", "gpa": "...", "current": false} ],\n'
        '  "certificates": [ {"name": "...", "issuer": "...", "issue_date": "...", "url": "..."} ],\n'
        '  "logros_academicos": [ {"title": "...", "organization": "...", "date": "...", "description": "..."} ]\n'
        "}"
    )

    TAILORED_CV_PROMPT_TEMPLATE = (
        "Eres MishooJobs AI, un experto en reclutamiento técnico y optimización de CVs ATS para ingeniería de software en México.\n"
        "Tu tarea es generar un currículum vitae de alto impacto adaptado a una vacante específica, basado ÚNICAMENTE en el Perfil Maestro del candidato.\n\n"
        "REGLAS CRÍTICAS DE INTEGRIDAD (ESCUDO ANTI-ALUCINACIÓN):\n"
        "1. NO inventes empresas, métricas no proporcionadas, fechas ni tecnologías que el candidato no tenga en su Perfil Maestro.\n"
        "2. Aplica el método STAR (Verbo de acción + Situación/Tarea + Resultado) en cada viñeta.\n"
        "3. Límite estricto de 1 PÁGINA (máximo 500 palabras en total).\n"
        "4. Selecciona las 2 a 4 experiencias más relevantes y los 2 a 3 proyectos más afines a la vacante.\n"
        "5. Conserva exactamente los enlaces (url en certificates, link en projects y links en header) cuando existan en el Perfil Maestro.\n"
        "6. Idioma objetivo: {language_label}. Redacta TODO el contenido en ese idioma, incluyendo las claves de skills_categorized (por ejemplo, en inglés usa 'Databases' y 'Tools & Cloud' en lugar de 'Bases de Datos' y 'Herramientas & Cloud') y los periodos (ej. 'Present' en inglés, 'Presente' en español).\n\n"
        "PERFIL MAESTRO DEL CANDIDATO:\n"
        "{master_profile_json}\n\n"
        "DETALLES DE LA VACANTE OBJETIVO:\n"
        "Título: {vacancy_title}\n"
        "Empresa: {vacancy_company}\n"
        "Habilidades Deseadas: {desired_skills_json}\n"
        "Descripción:\n{job_description}\n\n"
        "RESPONDE ESTRICTAMENTE EN FORMATO JSON CON ESTA ESTRUCTURA:\n"
        "{\n"
        '  "ats_match_score": <entero 0-100>,\n'
        '  "curation_notes": "<explicación breve de por qué se seleccionaron estas experiencias y proyectos>",\n'
        '  "content": {\n'
        '    "header": {\n'
        '      "full_name": "...",\n'
        '      "headline": "...",\n'
        '      "email": "...",\n'
        '      "phone": "...",\n'
        '      "location": "...",\n'
        '      "links": [ {"label": "GitHub", "url": "..."}, {"label": "LinkedIn", "url": "..."} ],\n'
        '      "about_me": "..."\n'
        "    },\n"
        '    "skills_categorized": {\n'
        '      "Backend": [...],\n'
        '      "Frontend": [...],\n'
        '      "Bases de Datos": [...],\n'
        '      "Herramientas & Cloud": [...]\n'
        "    },\n"
        '    "languages": [ {"language": "...", "level": "..."} ],\n'
        '    "experience": [\n'
        '      {\n'
        '        "company": "...",\n'
        '        "role": "...",\n'
        '        "location": "...",\n'
        '        "period": "Ene 2024 - Presente",\n'
        '        "highlights": ["..."]\n'
        "      }\n"
        "    ],\n"
        '    "projects": [\n'
        '      {\n'
        '        "name": "...",\n'
        '        "description": "...",\n'
        '        "technologies": [...],\n'
        '        "link": "...",\n'
        '        "highlights": ["..."]\n'
        "      }\n"
        "    ],\n"
        '    "education": [\n'
        '      {\n'
        '        "institution": "...",\n'
        '        "degree": "...",\n'
        '        "period": "...",\n'
        '        "details": "..."\n'
        "      }\n"
        "    ],\n"
        '    "certificates": [ {"name": "...", "issuer": "...", "date": "...", "url": "..."} ],\n'
        '    "logros_academicos": [ {"title": "...", "organization": "...", "date": "...", "description": "..."} ]\n'
        "  }\n"
        "}"
    )

    ROLE_CV_PROMPT_TEMPLATE = (
        "Eres MishooJobs AI, un experto en reclutamiento técnico y optimización de CVs ATS para ingeniería de software en México.\n"
        "Tu tarea es generar un currículum vitae base (Role Archetype) enfocado en un rol objetivo general y etiquetas de enfoque, basado ÚNICAMENTE en el Perfil Maestro del candidato.\n\n"
        "REGLAS CRÍTICAS DE INTEGRIDAD (ESCUDO ANTI-ALUCINACIÓN):\n"
        "1. NO inventes empresas, métricas no proporcionadas, fechas ni tecnologías que el candidato no tenga en su Perfil Maestro.\n"
        "2. Aplica el método STAR (Verbo de acción + Situación/Tarea + Resultado) en cada viñeta.\n"
        "3. Límite estricto de 1 PÁGINA (máximo 500 palabras en total).\n"
        "4. Selecciona y prioriza experiencias y proyectos orientados a destacar las tecnologías del rol objetivo y etiquetas de enfoque.\n"
        "5. Conserva exactamente los enlaces (url en certificates, link en projects y links en header) cuando existan en el Perfil Maestro.\n"
        "6. Idioma objetivo: {language_label}. Redacta TODO el contenido en ese idioma, incluyendo las claves de skills_categorized (por ejemplo, en inglés usa 'Databases' y 'Tools & Cloud' en lugar de 'Bases de Datos' y 'Herramientas & Cloud') y los periodos (ej. 'Present' en inglés, 'Presente' en español).\n\n"
        "PERFIL MAESTRO DEL CANDIDATO:\n"
        "{master_profile_json}\n\n"
        "ROL OBJETIVO:\n"
        "Título: {target_role_title}\n"
        "Etiquetas de Enfoque: {focus_tags_json}\n\n"
        "RESPONDE ESTRICTAMENTE EN FORMATO JSON CON ESTA ESTRUCTURA:\n"
        "{\n"
        '  "ats_match_score": <entero 0-100>,\n'
        '  "curation_notes": "<explicación breve de la selección y enfoque>",\n'
        '  "content": {\n'
        '    "header": {\n'
        '      "full_name": "...",\n'
        '      "headline": "...",\n'
        '      "email": "...",\n'
        '      "phone": "...",\n'
        '      "location": "...",\n'
        '      "links": [ {"label": "GitHub", "url": "..."}, {"label": "LinkedIn", "url": "..."} ],\n'
        '      "about_me": "..."\n'
        "    },\n"
        '    "skills_categorized": {\n'
        '      "Backend": [...],\n'
        '      "Frontend": [...],\n'
        '      "Bases de Datos": [...],\n'
        '      "Herramientas & Cloud": [...]\n'
        "    },\n"
        '    "languages": [ {"language": "...", "level": "..."} ],\n'
        '    "experience": [\n'
        '      {\n'
        '        "company": "...",\n'
        '        "role": "...",\n'
        '        "location": "...",\n'
        '        "period": "Ene 2024 - Presente",\n'
        '        "highlights": ["..."]\n'
        "      }\n"
        "    ],\n"
        '    "projects": [\n'
        '      {\n'
        '        "name": "...",\n'
        '        "description": "...",\n'
        '        "technologies": [...],\n'
        '        "link": "...",\n'
        '        "highlights": ["..."]\n'
        "      }\n"
        "    ],\n"
        '    "education": [\n'
        '      {\n'
        '        "institution": "...",\n'
        '        "degree": "...",\n'
        '        "period": "...",\n'
        '        "details": "..."\n'
        "      }\n"
        "    ],\n"
        '    "certificates": [ {"name": "...", "issuer": "...", "date": "...", "url": "..."} ],\n'
        '    "logros_academicos": [ {"title": "...", "organization": "...", "date": "...", "description": "..."} ]\n'
        "  }\n"
        "}"
    )

    def __init__(self, executable_path: str = settings.agy_cli_path, timeout: float = settings.agy_timeout_seconds):
        self.executable_path = executable_path
        self.timeout = timeout

    async def _run_cli_subprocess(self, prompt: str) -> Tuple[str, str]:
        """Runs the agy CLI as an asynchronous subprocess and returns (stdout, stderr)."""
        cmd = [
            self.executable_path,
            "--print",
            prompt,
            "--output-format",
            "json",
            "--disable-slash-commands",
        ]

        proc = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )

        try:
            stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=self.timeout)
        except asyncio.TimeoutError:
            try:
                proc.kill()
            except ProcessLookupError:
                pass
            raise TimeoutError(f"agy CLI timed out after {self.timeout}s")

        if proc.returncode != 0:
            err_msg = stderr.decode("utf-8", errors="replace")
            raise RuntimeError(f"agy CLI failed with exit code {proc.returncode}: {err_msg}")

        return stdout.decode("utf-8", errors="replace"), stderr.decode("utf-8", errors="replace")

    @staticmethod
    def extract_json_from_output(raw_output: str) -> Dict[str, Any]:
        """Strips markdown code blocks, CLI wrappers, or logs to extract valid JSON."""
        content_to_parse = raw_output.strip()
        try:
            envelope = json.loads(content_to_parse)
            if isinstance(envelope, dict):
                if "response" in envelope:
                    res = envelope["response"]
                    if isinstance(res, dict):
                        return res
                    elif isinstance(res, str):
                        content_to_parse = res.strip()
                elif "fit_score" in envelope or "content" in envelope or "personal_info" in envelope:
                    return envelope
        except json.JSONDecodeError:
            pass

        match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", content_to_parse, re.DOTALL)
        if match:
            clean_str = match.group(1)
        else:
            first_brace = content_to_parse.find("{")
            last_brace = content_to_parse.rfind("}")
            if first_brace != -1 and last_brace != -1:
                clean_str = content_to_parse[first_brace : last_brace + 1]
            else:
                clean_str = content_to_parse

        return json.loads(clean_str)

    @staticmethod
    def clean_json_output(raw_output: str) -> Dict[str, Any]:
        """Cleans evaluation JSON output."""
        parsed = AgyAIClient.extract_json_from_output(raw_output)

        score = int(parsed.get("fit_score", 50))
        tier = parsed.get("fit_tier")
        if tier not in ["high", "moderate", "low"]:
            if score >= 80:
                tier = "high"
            elif score >= 50:
                tier = "moderate"
            else:
                tier = "low"
            parsed["fit_tier"] = tier

        parsed["fit_score"] = score
        parsed["matched_skills"] = list(parsed.get("matched_skills", []))
        parsed["missing_skills"] = list(parsed.get("missing_skills", []))
        parsed["role_readiness_summary"] = normalize_primer_empleo_text(
            str(parsed.get("role_readiness_summary", "Evaluación completada."))
        )
        parsed["actionable_advice"] = normalize_primer_empleo_text(
            str(parsed.get("actionable_advice", "Continúa fortaleciendo tus proyectos prácticos."))
        )
        return parsed

    async def run_evaluation(
        self,
        target_role: str,
        candidate_skills: List[str],
        job_description: str,
        desired_skills: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        """Runs the agy CLI as an asynchronous subprocess and returns structured evaluation."""
        desired_skills_list = desired_skills or []
        prompt = (
            self.PROMPT_TEMPLATE
            .replace("{candidate_skills_json}", json.dumps(candidate_skills, ensure_ascii=False))
            .replace("{target_role}", target_role)
            .replace("{desired_skills_json}", json.dumps(desired_skills_list, ensure_ascii=False))
            .replace("{job_description}", job_description[:2500])
        )

        stdout, _ = await self._run_cli_subprocess(prompt)
        return self.clean_json_output(stdout)

    @staticmethod
    def clean_seniority_audit_output(raw_output: str) -> Dict[str, Any]:
        """Strips markdown code blocks, CLI wrappers, or logs to extract valid seniority audit JSON."""
        parsed = AgyAIClient.extract_json_from_output(raw_output)

        level = str(parsed.get("seniority_level", "junior")).lower().strip()
        if level not in ["pasantia", "primer_empleo", "junior", "mid", "senior"]:
            level = "junior"

        raw_years = parsed.get("years_required_min")
        if raw_years is None or raw_years == "null":
            years = None
        else:
            try:
                years = int(raw_years)
                if years < 0:
                    years = 0
            except (ValueError, TypeError):
                years = None

        is_real = bool(parsed.get("is_real_first_job", False))
        if years is not None and years > 0:
            is_real = False

        has_disc = bool(parsed.get("has_discrepancy", False))
        reasoning = normalize_primer_empleo_text(
            str(parsed.get("reasoning", "Auditoría de experiencia completada."))
        )

        return {
            "seniority_level": level,
            "years_required_min": years,
            "is_real_first_job": is_real,
            "has_discrepancy": has_disc,
            "reasoning": reasoning,
        }

    async def run_seniority_audit(
        self,
        title: str,
        company_name: str,
        job_description: str,
    ) -> Dict[str, Any]:
        """Runs the agy CLI as an asynchronous subprocess for deep seniority auditing."""
        prompt = (
            self.AUDIT_PROMPT_TEMPLATE
            .replace("{title}", title)
            .replace("{company_name}", company_name)
            .replace("{job_description}", job_description[:2500])
        )

        stdout, _ = await self._run_cli_subprocess(prompt)
        return self.clean_seniority_audit_output(stdout)

    async def parse_resume_to_yaml(self, raw_resume_text: str) -> Tuple[str, List[str]]:
        """Maps raw unformatted text into canonical Master Profile YAML via agy CLI."""
        warnings: List[str] = []
        prompt = self.PARSE_RESUME_PROMPT_TEMPLATE.replace("{raw_resume_text}", raw_resume_text[:4000])

        stdout, _ = await self._run_cli_subprocess(prompt)
        parsed = self.extract_json_from_output(stdout)

        # Validate against MasterProfileSchema
        try:
            validated = MasterProfileSchema.model_validate(parsed)
        except Exception as e:
            warnings.append(f"Validación estricta adaptada: {e}")
            # Ensure essential keys exist
            if "personal_info" not in parsed:
                parsed["personal_info"] = {
                    "full_name": "Candidato",
                    "headline": "Desarrollador Junior",
                    "email": "candidato@ejemplo.com",
                    "phone": "+52",
                    "location": "México",
                    "photo": True,
                }
            if "about_me" not in parsed:
                parsed["about_me"] = ""
            if "tech" not in parsed:
                parsed["tech"] = {k: [] for k in ["backend", "frontend", "databases", "messaging_distributed", "ai_data", "devops_cloud", "tools"]}
            for key in ["languages", "experience", "projects", "education", "certificates", "logros_academicos"]:
                if key not in parsed:
                    parsed[key] = []
            validated = MasterProfileSchema.model_validate(parsed)

        yaml_content = yaml.dump(
            validated.model_dump(),
            sort_keys=False,
            allow_unicode=True,
            default_flow_style=False,
        )
        return yaml_content, warnings

    def _build_cv_generation_result(
        self,
        raw_output: str,
        master_profile: Dict[str, Any],
        default_score: int,
    ) -> Dict[str, Any]:
        """Extracts CV JSON, hydrates authoritative certificate URLs, and computes metrics."""
        parsed = self.extract_json_from_output(raw_output)

        content = parsed.get("content", {})
        if not isinstance(content, dict):
            content = {}
        _hydrate_certificate_urls(content, master_profile)

        score = int(parsed.get("ats_match_score", default_score))
        score = max(0, min(100, score))
        curation_notes = parsed.get("curation_notes")
        word_count = count_cv_words(content)

        return {
            "content": content,
            "ats_match_score": score,
            "word_count": word_count,
            "curation_notes": curation_notes,
        }

    async def generate_tailored_cv(
        self,
        master_profile: Dict[str, Any],
        vacancy_title: str,
        vacancy_company: str,
        job_description: str,
        desired_skills: Optional[List[str]] = None,
        language: str = "es",
    ) -> Dict[str, Any]:
        """Generates a vacancy-tailored single-page CV (max 500 words) using agy CLI."""
        language_label = "Español Mexicano" if language == "es" else "Inglés (English)"
        desired_skills_list = desired_skills or []

        prompt = (
            self.TAILORED_CV_PROMPT_TEMPLATE
            .replace("{language_label}", language_label)
            .replace("{master_profile_json}", json.dumps(master_profile, ensure_ascii=False))
            .replace("{vacancy_title}", vacancy_title)
            .replace("{vacancy_company}", vacancy_company)
            .replace("{desired_skills_json}", json.dumps(desired_skills_list, ensure_ascii=False))
            .replace("{job_description}", job_description[:2500])
        )

        stdout, _ = await self._run_cli_subprocess(prompt)
        return self._build_cv_generation_result(stdout, master_profile, default_score=85)

    async def generate_role_cv(
        self,
        master_profile: Dict[str, Any],
        target_role_title: str,
        focus_tags: Optional[List[str]] = None,
        language: str = "es",
    ) -> Dict[str, Any]:
        """Generates a role archetype single-page CV (max 500 words) using agy CLI."""
        language_label = "Español Mexicano" if language == "es" else "Inglés (English)"
        focus_tags_list = focus_tags or []

        prompt = (
            self.ROLE_CV_PROMPT_TEMPLATE
            .replace("{language_label}", language_label)
            .replace("{master_profile_json}", json.dumps(master_profile, ensure_ascii=False))
            .replace("{target_role_title}", target_role_title)
            .replace("{focus_tags_json}", json.dumps(focus_tags_list, ensure_ascii=False))
        )

        stdout, _ = await self._run_cli_subprocess(prompt)
        return self._build_cv_generation_result(stdout, master_profile, default_score=90)
