import type { DeduplicationSummary, JobVacancy, PortalStatus, SeniorityFilter, StreamEndEvent } from "../types/job";

export interface StreamCallbacks {
  onPortalStatus?: (status: PortalStatus) => void;
  onVacancyBatch?: (vacancies: JobVacancy[]) => void;
  onDeduplicationSummary?: (summary: DeduplicationSummary) => void;
  onStreamEnd?: (end: StreamEndEvent) => void;
  onError?: (err: Error) => void;
}

export interface StreamFilterParams {
  query: string;
  location?: string;
  modality?: string;
  seniority?: SeniorityFilter | string;
  limit_per_portal?: number;
}

export function startJobStream(
  params: StreamFilterParams,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): () => void {
  const abortController = new AbortController();
  const linkedSignal = signal || abortController.signal;

  const searchParams = new URLSearchParams({
    query: params.query,
    location: params.location || "México",
    modality: params.modality || "all",
    seniority: params.seniority || "all",
    limit_per_portal: String(params.limit_per_portal || 15),
  });

  const url = `/api/v1/jobs/stream?${searchParams.toString()}`;

  fetch(url, { signal: linkedSignal })
    .then(async (response) => {
      if (!response.ok || !response.body) {
        let serverMessage = `Error en el servidor: HTTP ${response.status}`;
        try {
          const text = await response.text();
          if (text) {
            const parsed = JSON.parse(text) as { message?: string; detail?: string };
            const detail = parsed.message || parsed.detail;
            if (detail) {
              serverMessage = `${detail} (HTTP ${response.status})`;
            }
          }
        } catch {
          // Non-JSON or empty proxy response; keep default HTTP status message
        }
        throw new Error(serverMessage);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const rawEvent of events) {
          if (!rawEvent.trim()) continue;

          let eventName = "message";
          let dataStr = "";

          const lines = rawEvent.split("\n");
          for (const line of lines) {
            if (line.startsWith("event:")) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
              dataStr = line.slice(5).trim();
            }
          }

          if (!dataStr) continue;

          try {
            const parsedData = JSON.parse(dataStr);
            if (eventName === "portal_status" && callbacks.onPortalStatus) {
              callbacks.onPortalStatus(parsedData);
            } else if (eventName === "vacancy_batch" && callbacks.onVacancyBatch) {
              callbacks.onVacancyBatch(parsedData.vacancies || []);
            } else if (eventName === "deduplication_summary" && callbacks.onDeduplicationSummary) {
              callbacks.onDeduplicationSummary(parsedData);
            } else if (eventName === "stream_end" && callbacks.onStreamEnd) {
              callbacks.onStreamEnd(parsedData);
            }
          } catch (e) {
            console.error("Error al parsear evento SSE:", e, dataStr);
          }
        }
      }
    })
    .catch((err) => {
      if (err.name !== "AbortError") {
        callbacks.onError?.(err instanceof Error ? err : new Error(String(err)));
      }
    });

  return () => {
    abortController.abort();
  };
}
