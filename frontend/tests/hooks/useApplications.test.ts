import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, beforeEach } from "vitest";
import { useApplications } from "../../src/hooks/useApplications";
import { db } from "../../src/db";
import type { JobVacancy } from "../../src/types/job";

describe("useApplications Hook Tests (US5 & FR-014/FR-017)", () => {
  beforeEach(async () => {
    await db.applications.clear();
  });

  const createVacancy = (
    fingerprint: string,
    title: string,
    company: string,
    heuristicFitScore?: number
  ): JobVacancy => ({
    fingerprint,
    title,
    company_name: company,
    location_state: "CDMX",
    modality: "remoto",
    seniority_level: "junior",
    years_required_min: 1,
    is_real_first_job: false,
    audit_status: "preliminary",
    reasoning: "",
    has_discrepancy: false,
    currency: "MXN",
    description: "Job desc",
    skills: ["React"],
    heuristic_fit_score: heuristicFitScore,
    external_links: [
      {
        portal_name: "computrabajo",
        direct_url: `https://example.com/${fingerprint}`,
        is_active: true,
      },
    ],
  });

  it("resolves multi-portal duplicates sharing canonical fingerprint (FR-014)", async () => {
    const { result } = renderHook(() => useApplications());

    const vacComputrabajo = createVacancy("fp-react-fintech-mx", "Frontend Developer", "Fintech MX");
    const vacOCC = createVacancy("fp-react-fintech-mx", "Frontend Developer", "Fintech MX");

    await act(async () => {
      await result.current.setApplicationStatus(vacComputrabajo, "applied");
    });

    expect(result.current.statusMap[vacComputrabajo.fingerprint]).toBe("applied");
    expect(result.current.statusMap[vacOCC.fingerprint]).toBe("applied");
    expect(result.current.appliedFingerprintSet.has("fp-react-fintech-mx")).toBe(true);
  });

  it("keeps distinct fingerprints for anonymous employers separated without collision (FR-017)", async () => {
    const { result } = renderHook(() => useApplications());

    const anonVac1 = createVacancy(
      "fp-confidencial-computrabajo-101",
      "Desarrollador Java",
      "Empresa Confidencial"
    );
    const anonVac2 = createVacancy(
      "fp-confidencial-indeed-202",
      "Desarrollador Java",
      "Empresa Confidencial"
    );

    await act(async () => {
      await result.current.setApplicationStatus(anonVac1, "applied");
    });

    expect(result.current.appliedFingerprintSet.has(anonVac1.fingerprint)).toBe(true);
    expect(result.current.appliedFingerprintSet.has(anonVac2.fingerprint)).toBe(false);
    expect(result.current.statusMap[anonVac1.fingerprint]).toBe("applied");
    expect(result.current.statusMap[anonVac2.fingerprint]).toBeUndefined();
  });

  it("includes all post-application statuses in appliedFingerprintSet and excludes 'saved'", async () => {
    const { result } = renderHook(() => useApplications());

    const vacSaved = createVacancy("fp-saved", "Saved Role", "Co A");
    const vacApplied = createVacancy("fp-applied", "Applied Role", "Co B");
    const vacInterviewing = createVacancy("fp-interviewing", "Interviewing Role", "Co C");
    const vacRejected = createVacancy("fp-rejected", "Rejected Role", "Co D");
    const vacOffer = createVacancy("fp-offer", "Offer Role", "Co E");

    await act(async () => {
      await result.current.setApplicationStatus(vacSaved, "saved");
      await result.current.setApplicationStatus(vacApplied, "applied");
      await result.current.setApplicationStatus(vacInterviewing, "interviewing");
      await result.current.setApplicationStatus(vacRejected, "rejected");
      await result.current.setApplicationStatus(vacOffer, "offer");
    });

    expect(result.current.appliedFingerprintSet.has(vacSaved.fingerprint)).toBe(false);
    expect(result.current.appliedFingerprintSet.has(vacApplied.fingerprint)).toBe(true);
    expect(result.current.appliedFingerprintSet.has(vacInterviewing.fingerprint)).toBe(true);
    expect(result.current.appliedFingerprintSet.has(vacRejected.fingerprint)).toBe(true);
    expect(result.current.appliedFingerprintSet.has(vacOffer.fingerprint)).toBe(true);
  });

  it("synchronizes status removal and updates correctly", async () => {
    const { result } = renderHook(() => useApplications());
    const vac = createVacancy("fp-sync-test", "QA Tester", "Tech QA");

    await act(async () => {
      await result.current.setApplicationStatus(vac, "applied");
    });
    expect(result.current.appliedFingerprintSet.has(vac.fingerprint)).toBe(true);

    await act(async () => {
      await result.current.removeApplication(vac.fingerprint);
    });
    expect(result.current.appliedFingerprintSet.has(vac.fingerprint)).toBe(false);
    expect(result.current.statusMap[vac.fingerprint]).toBeUndefined();
  });

  it("manages hidden_at lifecycle, descending hiddenApplications sort, fit_score preservation, and activeApplicationsCount", async () => {
    const { result } = renderHook(() => useApplications());

    // Seed an older legacy hidden record without hidden_at
    await db.applications.put({
      vacancy_fingerprint: "fp-legacy-hidden",
      title: "Legacy Role",
      company_name: "Legacy Co",
      status: "ignored",
      direct_url: "https://example.com/legacy",
      fit_score: 64,
      updated_at: "2026-11-01T10:00:00.000Z",
    });

    const vacSaved = createVacancy("fp-active-saved", "Backend Jr", "Fintech", 85);
    const vacHiddenNew = createVacancy("fp-hidden-new", "Frontend Becario", "Startup MX", 72);

    await act(async () => {
      await result.current.refreshApplications();
      await result.current.setApplicationStatus(vacSaved, "saved");
      await result.current.setApplicationStatus(vacHiddenNew, "ignored", "", 91);
    });

    // SC-005: activeApplicationsCount excludes ignored records
    expect(result.current.activeApplicationsCount).toBe(1);
    expect(result.current.hiddenManualCount).toBe(2);
    expect(result.current.ignoredSet.has("fp-hidden-new")).toBe(true);
    expect(result.current.ignoredSet.has("fp-legacy-hidden")).toBe(true);

    // Sorted descending by hidden_at ?? updated_at (newest first)
    expect(result.current.hiddenApplications.map((a) => a.vacancy_fingerprint)).toEqual([
      "fp-hidden-new",
      "fp-legacy-hidden",
    ]);
    expect(result.current.hiddenApplications[0].hidden_at).toBeTruthy();
    expect(result.current.hiddenApplications[0].fit_score).toBe(91);

    // Reclassify hidden vacancy to applied -> clears hidden_at, sets applied_at, preserves fit_score
    const stubHiddenNew = createVacancy("fp-hidden-new", "Frontend Becario", "Startup MX");
    await act(async () => {
      await result.current.setApplicationStatus(stubHiddenNew, "applied");
    });

    const movedToApplied = result.current.applications.find(
      (a) => a.vacancy_fingerprint === "fp-hidden-new"
    );
    expect(movedToApplied?.status).toBe("applied");
    expect(movedToApplied?.hidden_at).toBeNull();
    expect(movedToApplied?.applied_at).toBeTruthy();
    expect(movedToApplied?.fit_score).toBe(91);
    expect(result.current.hiddenManualCount).toBe(1);
    expect(result.current.activeApplicationsCount).toBe(2);

    // Post-application transition preserves applied_at and fit_score
    const firstAppliedAt = movedToApplied?.applied_at;
    await act(async () => {
      await result.current.setApplicationStatus(stubHiddenNew, "interviewing");
    });
    const movedToInterview = result.current.applications.find(
      (a) => a.vacancy_fingerprint === "fp-hidden-new"
    );
    expect(movedToInterview?.applied_at).toBe(firstAppliedAt);
    expect(movedToInterview?.fit_score).toBe(91);

    // Restoring legacy hidden item removes it from db.applications and ignoredSet
    await act(async () => {
      await result.current.removeApplication("fp-legacy-hidden");
    });
    expect(result.current.hiddenManualCount).toBe(0);
    expect(result.current.ignoredSet.has("fp-legacy-hidden")).toBe(false);
  });
});
