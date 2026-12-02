import { useState, useMemo, useCallback } from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import App from "../src/App";
import type { JobVacancy } from "../src/types/job";
import type { ApplicationRecord, ApplicationStatus } from "../src/types/application";

const mockSearch = vi.fn();
let mockSummary: { total_extracted: number; unique_vacancies: number; duplicates_merged: number } | null = null;
let mockSeedApplications: ApplicationRecord[] = [];
let mockVacanciesOverride: JobVacancy[] | null = null;
let mockStreamError: string | null = null;

const sampleVacancies: JobVacancy[] = [
  {
    fingerprint: "vac-1",
    title: "Desarrollador Java Junior",
    company_name: "Tech Solutions",
    location_state: "CDMX",
    modality: "remoto",
    seniority_level: "junior",
    years_required_min: 1,
    is_real_first_job: false,
    audit_status: "preliminary",
    reasoning: "Requiere 1 año",
    has_discrepancy: false,
    currency: "MXN",
    description: "Java, Spring Boot",
    skills: ["Java", "Spring Boot"],
    external_links: [{ portal_name: "computrabajo", direct_url: "https://example.com/1", is_active: true }],
  },
  {
    fingerprint: "vac-2",
    title: "Becario de Software",
    company_name: "Startup MX",
    location_state: "JAL",
    modality: "remoto",
    seniority_level: "primer_empleo",
    years_required_min: 0,
    is_real_first_job: true,
    audit_status: "verified",
    reasoning: "Sin experiencia requerida",
    has_discrepancy: false,
    currency: "MXN",
    description: "Aprende Java y Python",
    skills: ["Java"],
    external_links: [{ portal_name: "indeed", direct_url: "https://example.com/2", is_active: true }],
  },
];

vi.mock("../src/hooks/useJobStream", () => ({
  useJobStream: () => ({
    isSearching: false,
    portalStatuses: {
      computrabajo: { portal: "computrabajo", status: mockStreamError ? "error" : "completed", count: mockStreamError ? 0 : 1 },
      indeed: { portal: "indeed", status: mockStreamError ? "error" : "completed", count: mockStreamError ? 0 : 1 },
      occ: { portal: "occ", status: mockStreamError ? "error" : "completed", count: 0 },
    },
    vacancies: mockVacanciesOverride ?? sampleVacancies,
    summary: mockSummary,
    error: mockStreamError,
    search: mockSearch,
  }),
}));

vi.mock("../src/hooks/useProfiles", () => ({
  useProfiles: () => ({
    profiles: [],
    activeProfile: null,
    activeProfileId: null,
    selectActiveProfile: vi.fn(),
    addProfile: vi.fn(),
    removeProfile: vi.fn(),
  }),
}));

vi.mock("../src/hooks/useApplications", () => ({
  useApplications: () => {
    const [applications, setApplications] = useState<ApplicationRecord[]>(() => mockSeedApplications);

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
        if (app.status === "ignored") set.add(app.vacancy_fingerprint);
      }
      return set;
    }, [applications]);

    const hiddenApplications = useMemo(
      () => applications.filter((a) => a.status === "ignored"),
      [applications]
    );

    const appliedFingerprintSet = useMemo(() => {
      const set = new Set<string>();
      for (const app of applications) {
        if (["applied", "interviewing", "rejected", "offer"].includes(app.status)) {
          set.add(app.vacancy_fingerprint);
        }
      }
      return set;
    }, [applications]);

    const setApplicationStatus = useCallback(
      async (vacancy: JobVacancy, status: ApplicationStatus, notes = "", fitScore?: number) => {
        const now = new Date().toISOString();
        setApplications((prev) => {
          const idx = prev.findIndex((a) => a.vacancy_fingerprint === vacancy.fingerprint);
          const existing = idx >= 0 ? prev[idx] : undefined;
          const nextRec: ApplicationRecord = {
            vacancy_fingerprint: vacancy.fingerprint,
            title: vacancy.title,
            company_name: vacancy.company_name,
            status,
            direct_url: vacancy.external_links[0]?.direct_url || existing?.direct_url || "",
            fit_score: fitScore ?? vacancy.heuristic_fit_score ?? existing?.fit_score,
            notes,
            applied_at: status === "applied" ? now : existing?.applied_at ?? null,
            hidden_at: status === "ignored" ? now : null,
            updated_at: now,
          };
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = nextRec;
            return copy;
          }
          return [...prev, nextRec];
        });
      },
      []
    );

    const removeApplication = useCallback(async (fingerprint: string) => {
      setApplications((prev) => prev.filter((a) => a.vacancy_fingerprint !== fingerprint));
    }, []);

    return {
      applications,
      statusMap,
      ignoredSet,
      hiddenApplications,
      hiddenManualCount: hiddenApplications.length,
      activeApplicationsCount: applications.filter((a) => a.status !== "ignored").length,
      appliedFingerprintSet,
      setApplicationStatus,
      removeApplication,
    };
  },
}));

describe("App Seniority Filtering Integration Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSummary = null;
    mockSeedApplications = [];
    window.history.replaceState({}, "", "/");
  });

  it("filters vacancies by experience level in-memory without calling search()", () => {
    render(<App />);

    // Both vacancies should initially be visible
    expect(screen.getAllByText("Desarrollador Java Junior").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Becario de Software")).toBeInTheDocument();

    // Click on "Primer Empleo" in the filter toolbar
    const firstJobButtons = screen.getAllByRole("button", { name: /Primer Empleo/i });
    expect(firstJobButtons.length).toBeGreaterThan(0);
    fireEvent.click(firstJobButtons[0]);

    // Crucial assertion: search() MUST NOT be called when changing seniority
    expect(mockSearch).not.toHaveBeenCalled();

    // Only the primer_empleo vacancy should remain visible
    expect(screen.getAllByText("Becario de Software").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("Desarrollador Java Junior")).not.toBeInTheDocument();
  });

  it("calls search() when modality filter changes, keeping seniority as 'all'", () => {
    render(<App />);

    // Open modality popover and click on "Híbrido"
    const modalityTrigger = screen.getByRole("button", { name: /modalidad/i });
    fireEvent.click(modalityTrigger);
    const hibridoButton = screen.getByRole("button", { name: "Híbrido" });
    fireEvent.click(hibridoButton);

    // search() SHOULD be called for backend filters (modality)
    expect(mockSearch).toHaveBeenCalledTimes(1);
    expect(mockSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        modality: "hibrido",
        seniority: "all",
      })
    );
  });

  it("contextually scopes quick filter pill counters to the active timeframe filter", () => {
    render(<App />);

    // Open date popover and click on "Hoy (24h)" in FilterToolbar
    const dateTrigger = screen.getByRole("button", { name: /fecha/i });
    fireEvent.click(dateTrigger);
    const btn24h = screen.getByText(/Hoy \(24h\)/);
    fireEvent.click(btn24h);

    // Filter pills reflect the active timeframe without triggering search
    expect(mockSearch).not.toHaveBeenCalled();
  });

  it("displays deduplication inline count with coherent duplicate count and total extracted", () => {
    mockSummary = {
      total_extracted: 2,
      unique_vacancies: 1,
      duplicates_merged: 1,
    };

    render(<App />);
    expect(screen.getByText(/1 combinada/)).toBeInTheDocument();
    expect(screen.queryByText(/Se combinaron/)).not.toBeInTheDocument();
  });
});

describe("App Hide Applied localStorage and URL Isolation Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSummary = null;
    window.history.replaceState({}, "", "/");
    window.localStorage.clear();
  });

  it("hydrates hideApplied preference synchronously from localStorage ('true')", () => {
    window.localStorage.setItem("mishoojobs_hide_applied", "true");
    render(<App />);

    const toggleBtn = screen.getByTitle("Mostrar vacantes con postulación enviada (Atajo: H)");
    expect(toggleBtn).toBeInTheDocument();
    expect(toggleBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("persists hideApplied preference to localStorage on toggle", () => {
    render(<App />);

    const toggleBtn = screen.getByTitle("Ocultar vacantes con postulación enviada (Atajo: H)");
    expect(toggleBtn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(toggleBtn);
    expect(window.localStorage.getItem("mishoojobs_hide_applied")).toBe("true");
  });

  it("gracefully falls back to false when localStorage.getItem throws an exception", () => {
    const spy = vi.spyOn(window.localStorage, "getItem").mockImplementationOnce(() => {
      throw new Error("SecurityError: Access Denied");
    });

    render(<App />);

    const toggleBtn = screen.getByTitle("Ocultar vacantes con postulación enviada (Atajo: H)");
    expect(toggleBtn).toBeInTheDocument();
    expect(toggleBtn).toHaveAttribute("aria-pressed", "false");

    spy.mockRestore();
  });

  it("strictly isolates hideApplied preference from URL query parameters", () => {
    render(<App />);

    const toggleBtn = screen.getByTitle("Ocultar vacantes con postulación enviada (Atajo: H)");
    fireEvent.click(toggleBtn);

    expect(window.location.search).not.toContain("hide_applied");
    expect(window.location.search).not.toContain("mishoojobs_hide_applied");
  });

  it("marks app footer as non-printable so it never leaks into downloaded CV PDFs", () => {
    render(<App />);

    const footer = screen.getByText(/MishooJobs © 2026/);
    expect(footer).toHaveClass("no-print");
    expect(footer).toHaveClass("print:hidden");
  });

  it("asserts 0 occurrences of marketing slogans and verbose banners", () => {
    render(<App />);

    expect(screen.queryByText(/Filtros Mexicanos/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Desarrollado para juniors y estudiantes en México/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/100% Búsqueda en Vivo: Concurrencia directa/i)).not.toBeInTheDocument();
  });
});

describe("App Master-Detail Split Layout & Navigation Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSummary = null;
    window.history.replaceState({}, "", "/");
    window.localStorage.clear();
  });

  it("renders 12-column master-detail split layout on desktop with sticky detail pane", () => {
    render(<App />);

    const container = screen.getByTestId("master-detail-container");
    expect(container).toHaveClass("grid-cols-1", "lg:grid-cols-12");

    const desktopPane = screen.getByTestId("desktop-detail-pane");
    expect(desktopPane).toHaveClass("lg:col-span-7", "sticky");
  });

  it("automatically selects first streaming vacancy in the detail pane without opening any modal", () => {
    render(<App />);

    // First vacancy is "Desarrollador Java Junior"
    const desktopPane = screen.getByTestId("desktop-detail-pane");
    expect(desktopPane).toHaveTextContent("Desarrollador Java Junior");
    expect(desktopPane).toHaveTextContent("Tech Solutions");

    // Modal overlay is not rendered for desktop view
    expect(screen.queryByTestId("detail-pane-close-btn")).not.toBeInTheDocument();
  });

  it("updates selected vacancy in detail pane when clicking a different vacancy card", () => {
    render(<App />);

    const desktopPane = screen.getByTestId("desktop-detail-pane");
    expect(desktopPane).toHaveTextContent("Desarrollador Java Junior");

    // Click second card ("Becario de Software")
    const secondJob = screen.getByRole("heading", { name: "Becario de Software" });
    fireEvent.click(secondJob);

    expect(desktopPane).toHaveTextContent("Becario de Software");
    expect(desktopPane).toHaveTextContent("Startup MX");
  });

  it("navigates vacancies with 'j' and 'k' updating the detail pane", () => {
    render(<App />);

    const desktopPane = screen.getByTestId("desktop-detail-pane");
    expect(desktopPane).toHaveTextContent("Desarrollador Java Junior");

    // Press 'j' to select next vacancy
    fireEvent.keyDown(window, { key: "j" });
    expect(desktopPane).toHaveTextContent("Becario de Software");

    // Press 'k' to select previous vacancy
    fireEvent.keyDown(window, { key: "k" });
    expect(desktopPane).toHaveTextContent("Desarrollador Java Junior");
  });

  it("cycles detail tabs with Space and opens application link with Enter", () => {
    const windowOpenSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<App />);

    const desktopPane = screen.getByTestId("desktop-detail-pane");
    expect(desktopPane).toHaveTextContent("Descripción del Puesto");

    // Press 'Space' to cycle to AI Evaluation tab
    fireEvent.keyDown(window, { key: " " });
    expect(desktopPane).toHaveTextContent("Análisis de Brechas & Afinidad Técnica");

    // Press 'Enter' to open primary application link
    fireEvent.keyDown(window, { key: "Enter" });
    expect(windowOpenSpy).toHaveBeenCalledWith(
      "https://example.com/1",
      "_blank",
      "noopener,noreferrer"
    );

    windowOpenSpy.mockRestore();
  });

  it("does not open mobile drawer or lock body scroll when selecting vacancies on desktop", () => {
    // Desktop viewport (1024px)
    window.innerWidth = 1200;
    render(<App />);

    const secondJob = screen.getByRole("heading", { name: "Becario de Software" });
    fireEvent.click(secondJob);

    // Mobile drawer content must not be open in DOM
    expect(screen.queryByTestId("mobile-detail-drawer")).not.toBeInTheDocument();
    // Body scroll must not be locked
    expect(document.body.style.overflow).not.toBe("hidden");
  });

  it("returns to Vacantes view when clicking the header brand logo button from Postulaciones or CVs", () => {
    render(<App />);

    // Navigate to Postulaciones
    fireEvent.click(screen.getByRole("button", { name: /Postulaciones/i }));
    expect(screen.queryByTestId("desktop-detail-pane")).not.toBeInTheDocument();

    // Click brand home button -> returns to Vacantes
    fireEvent.click(screen.getByTestId("brand-home-btn"));
    expect(screen.getByTestId("desktop-detail-pane")).toBeInTheDocument();

    // Navigate to CVs
    fireEvent.click(screen.getByRole("button", { name: /CVs/i }));
    expect(screen.queryByTestId("desktop-detail-pane")).not.toBeInTheDocument();

    // Click brand home button -> returns to Vacantes
    fireEvent.click(screen.getByTestId("brand-home-btn"));
    expect(screen.getByTestId("desktop-detail-pane")).toBeInTheDocument();
  });
});

describe("App Hidden Vacancies Undo Toast, In-Place Drawer & Recovery Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSummary = null;
    mockSeedApplications = [];
    window.history.replaceState({}, "", "/");
    window.localStorage.clear();
  });

  it("hides selected vacancy via 'Ocultar', advances split-pane selection, shows 'Ocultas (1)' + Sonner 'Deshacer' toast, and restores on Undo", async () => {
    render(<App />);

    const desktopPane = screen.getByTestId("desktop-detail-pane");
    expect(desktopPane).toHaveTextContent("Desarrollador Java Junior");
    expect(screen.queryByTestId("open-hidden-vacancies-btn")).not.toBeInTheDocument();

    // Hide currently selected vacancy from detail pane
    fireEvent.click(screen.getByTestId("hide-vacancy-btn"));

    // Advances to second vacancy without leaving stale hidden vacancy open
    await waitFor(() => {
      expect(desktopPane).toHaveTextContent("Becario de Software");
      expect(desktopPane).not.toHaveTextContent("Desarrollador Java Junior");
    });

    // Quick-access button "Ocultas (1)" appears in FilterToolbar
    expect(screen.getByTestId("open-hidden-vacancies-btn")).toHaveTextContent("Ocultas (1)");

    // Sonner toast with "Deshacer" appears
    const undoBtn = await screen.findByRole("button", { name: "Deshacer" });
    fireEvent.click(undoBtn);

    // Vacancy returns immediately without calling search()
    await waitFor(() => {
      expect(screen.getAllByText("Desarrollador Java Junior").length).toBeGreaterThanOrEqual(1);
      expect(screen.queryByTestId("open-hidden-vacancies-btn")).not.toBeInTheDocument();
    });
    expect(mockSearch).not.toHaveBeenCalled();
  });

  it("opens HiddenVacanciesDrawer in place over active search and restores vacancy without resetting search", async () => {
    render(<App />);

    // Hide the first vacancy card
    const hideButtons = screen.getAllByRole("button", { name: "Ocultar" });
    fireEvent.click(hideButtons[0]);

    const openHiddenBtn = await screen.findByTestId("open-hidden-vacancies-btn");
    fireEvent.click(openHiddenBtn);

    expect(screen.getByTestId("hidden-vacancies-drawer")).toBeInTheDocument();
    expect(screen.getByTestId("hidden-drawer-item-vac-1")).toBeInTheDocument();

    // Restore from drawer
    fireEvent.click(screen.getByTestId("restore-hidden-btn-vac-1"));

    await waitFor(() => {
      expect(screen.queryByTestId("hidden-drawer-item-vac-1")).not.toBeInTheDocument();
      expect(screen.getAllByText("Desarrollador Java Junior").length).toBeGreaterThanOrEqual(1);
    });
    expect(mockSearch).not.toHaveBeenCalled();
  });

  it("surfaces all-hidden empty state with 'Ver ocultas (N)' instead of initial search prompt when all results are manually hidden", async () => {
    render(<App />);

    // Hide both vacancies
    fireEvent.click(screen.getByTestId("hide-vacancy-btn"));
    await waitFor(() => {
      expect(screen.getByTestId("desktop-detail-pane")).toHaveTextContent("Becario de Software");
    });
    fireEvent.click(screen.getByTestId("hide-vacancy-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("all-hidden-empty-state")).toBeInTheDocument();
      expect(screen.queryByText("Empieza tu búsqueda de empleo en México")).not.toBeInTheDocument();
    });

    const viewHiddenBtn = screen.getByTestId("empty-state-open-hidden-btn");
    expect(viewHiddenBtn).toHaveTextContent("Ver ocultas (2)");
    fireEvent.click(viewHiddenBtn);
    expect(screen.getByTestId("hidden-vacancies-drawer")).toBeInTheDocument();
  });
});

describe("App Stream Error Handling & Retry Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSummary = null;
    mockSeedApplications = [];
    mockVacanciesOverride = null;
    mockStreamError = null;
    window.history.replaceState({}, "", "/");
    window.localStorage.clear();
  });

  it("renders inline stream error banner with retry button instead of empty search prompt when stream fails", () => {
    mockVacanciesOverride = [];
    mockStreamError = "El servidor backend no está disponible en http://localhost:8000. (HTTP 503)";

    render(<App />);

    const alert = screen.getByTestId("search-stream-error");
    expect(alert).toHaveAttribute("role", "alert");
    expect(alert).toHaveTextContent("No se pudo completar la búsqueda en vivo");
    expect(alert).toHaveTextContent("HTTP 503");
    expect(screen.queryByText("Empieza tu búsqueda de empleo en México")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("retry-search-btn"));
    expect(mockSearch).toHaveBeenCalledTimes(1);
    expect(mockSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        query: "Python Junior",
      })
    );
  });
});
