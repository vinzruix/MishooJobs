import { useEffect, useState, useCallback, useMemo } from "react";
import { db } from "../db";
import {
  APPLIED_STATUSES,
  type ApplicationRecord,
  type ApplicationStatus,
} from "../types/application";
import type { JobVacancy } from "../types/job";

const POST_APPLICATION_STATUSES = new Set<ApplicationStatus>([
  "interviewing",
  "rejected",
  "offer",
]);

function buildApplicationRecord(
  vacancy: JobVacancy,
  status: ApplicationStatus,
  notes: string,
  fitScore: number | undefined,
  existing: ApplicationRecord | undefined,
  now: string
): ApplicationRecord {
  const directUrl = vacancy.external_links?.[0]?.direct_url || existing?.direct_url || "";
  const resolvedFitScore = fitScore ?? vacancy.heuristic_fit_score ?? existing?.fit_score ?? undefined;

  let appliedAt: string | null = null;
  if (status === "applied") {
    appliedAt = now;
  } else if (POST_APPLICATION_STATUSES.has(status)) {
    appliedAt = existing?.applied_at ?? null;
  }

  const hiddenAt =
    status === "ignored"
      ? existing?.status === "ignored" && existing.hidden_at
        ? existing.hidden_at
        : now
      : null;

  return {
    vacancy_fingerprint: vacancy.fingerprint,
    title: vacancy.title,
    company_name: vacancy.company_name,
    status,
    direct_url: directUrl,
    fit_score: resolvedFitScore,
    notes,
    applied_at: appliedAt,
    hidden_at: hiddenAt,
    updated_at: now,
  };
}

export function useApplications() {
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshApplications = useCallback(async () => {
    try {
      const all = await db.applications.toArray();
      setApplications(all);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshApplications();
  }, [refreshApplications]);

  const statusMap = useMemo(() => {
    const map: Record<string, ApplicationStatus> = {};
    for (const app of applications) {
      map[app.vacancy_fingerprint] = app.status;
    }
    return map;
  }, [applications]);

  const ignoredSet = useMemo(() => {
    const set = new Set<string>();
    for (const app of applications) {
      if (app.status === "ignored") {
        set.add(app.vacancy_fingerprint);
      }
    }
    return set;
  }, [applications]);

  const hiddenApplications = useMemo(() => {
    return applications
      .filter((app) => app.status === "ignored")
      .sort((a, b) => {
        const aTime = new Date(a.hidden_at ?? a.updated_at).getTime();
        const bTime = new Date(b.hidden_at ?? b.updated_at).getTime();
        return bTime - aTime;
      });
  }, [applications]);

  const hiddenManualCount = hiddenApplications.length;

  const activeApplicationsCount = useMemo(() => {
    return applications.filter((app) => app.status !== "ignored").length;
  }, [applications]);

  const appliedFingerprintSet = useMemo(() => {
    const set = new Set<string>();
    for (const app of applications) {
      if (APPLIED_STATUSES.has(app.status)) {
        set.add(app.vacancy_fingerprint);
      }
    }
    return set;
  }, [applications]);

  const setApplicationStatus = useCallback(
    async (
      vacancy: JobVacancy,
      status: ApplicationStatus,
      notes: string = "",
      fitScore?: number
    ) => {
      const now = new Date().toISOString();

      // Optimistic instant state update (<16ms)
      setApplications((prev) => {
        const existingIdx = prev.findIndex((a) => a.vacancy_fingerprint === vacancy.fingerprint);
        const existing = existingIdx >= 0 ? prev[existingIdx] : undefined;
        const optimisticRecord = buildApplicationRecord(
          vacancy,
          status,
          notes,
          fitScore,
          existing,
          now
        );
        if (existingIdx >= 0) {
          const next = [...prev];
          next[existingIdx] = optimisticRecord;
          return next;
        }
        return [...prev, optimisticRecord];
      });

      const persistedExisting = await db.applications.get(vacancy.fingerprint);
      const persistedRecord = buildApplicationRecord(
        vacancy,
        status,
        notes,
        fitScore,
        persistedExisting,
        now
      );

      await db.applications.put(persistedRecord);
      await refreshApplications();
    },
    [refreshApplications]
  );

  const removeApplication = useCallback(
    async (fingerprint: string) => {
      // Optimistic instant state update (<16ms)
      setApplications((prev) => prev.filter((a) => a.vacancy_fingerprint !== fingerprint));

      await db.applications.delete(fingerprint);
      await refreshApplications();
    },
    [refreshApplications]
  );

  return {
    applications,
    statusMap,
    ignoredSet,
    hiddenApplications,
    hiddenManualCount,
    activeApplicationsCount,
    appliedFingerprintSet,
    isLoading,
    setApplicationStatus,
    removeApplication,
    refreshApplications,
  };
}
