import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { HiddenVacanciesDrawer } from "../../src/components/HiddenVacanciesDrawer";
import type { ApplicationRecord } from "../../src/types/application";

const hiddenItems: ApplicationRecord[] = [
  {
    vacancy_fingerprint: "fp-hidden-1",
    title: "Desarrollador Python Junior",
    company_name: "FinTech MX",
    status: "ignored",
    direct_url: "https://example.com/job/1",
    fit_score: 88,
    hidden_at: "2026-11-30T15:00:00.000Z",
    updated_at: "2026-11-30T15:00:00.000Z",
  },
  {
    vacancy_fingerprint: "fp-hidden-2",
    title: "Becario Frontend React",
    company_name: "Startup Guadalajara",
    status: "ignored",
    direct_url: "",
    updated_at: "2026-11-28T10:00:00.000Z",
  },
];

describe("HiddenVacanciesDrawer Component Tests", () => {
  it("renders compact metadata for hidden vacancies and triggers Restore, Status Change, and Delete", () => {
    const onClose = vi.fn();
    const onRestore = vi.fn();
    const onUpdateStatus = vi.fn();
    const onRemove = vi.fn();

    render(
      <HiddenVacanciesDrawer
        isOpen={true}
        hiddenApplications={hiddenItems}
        onClose={onClose}
        onRestore={onRestore}
        onUpdateStatus={onUpdateStatus}
        onRemove={onRemove}
      />
    );

    expect(screen.getByTestId("hidden-vacancies-drawer")).toBeInTheDocument();
    expect(screen.getByText("Vacantes ocultas")).toBeInTheDocument();
    expect(screen.getByText("Desarrollador Python Junior")).toBeInTheDocument();
    expect(screen.getByText("FinTech MX")).toBeInTheDocument();
    expect(screen.getByText("88% Fit")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver vacante/i })).toHaveAttribute(
      "href",
      "https://example.com/job/1"
    );
    expect(screen.getAllByText(/Oculta el/i).length).toBe(2);

    // Restore
    fireEvent.click(screen.getByTestId("restore-hidden-btn-fp-hidden-1"));
    expect(onRestore).toHaveBeenCalledWith("fp-hidden-1");

    // Reclassify via select
    const select = screen.getByLabelText("Cambiar estado de Desarrollador Python Junior");
    fireEvent.change(select, { target: { value: "saved" } });
    expect(onUpdateStatus).toHaveBeenCalledWith(hiddenItems[0], "saved");

    // Permanent delete
    fireEvent.click(screen.getByTestId("delete-hidden-btn-fp-hidden-2"));
    expect(onRemove).toHaveBeenCalledWith("fp-hidden-2");
  });

  it("closes on Escape key press", () => {
    const onClose = vi.fn();
    render(
      <HiddenVacanciesDrawer
        isOpen={true}
        hiddenApplications={hiddenItems}
        onClose={onClose}
        onRestore={vi.fn()}
        onUpdateStatus={vi.fn()}
        onRemove={vi.fn()}
      />
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders clear empty state when zero hidden vacancies exist", () => {
    render(
      <HiddenVacanciesDrawer
        isOpen={true}
        hiddenApplications={[]}
        onClose={vi.fn()}
        onRestore={vi.fn()}
        onUpdateStatus={vi.fn()}
        onRemove={vi.fn()}
      />
    );

    expect(screen.getByTestId("hidden-drawer-empty-state")).toBeInTheDocument();
    expect(screen.getByText("No tienes vacantes ocultas")).toBeInTheDocument();
  });

  it("handles worst-case long vacancy titles, long company names, and many hidden items cleanly", () => {
    const manyItems: ApplicationRecord[] = Array.from({ length: 25 }, (_, i) => ({
      vacancy_fingerprint: `fp-stress-${i}`,
      title:
        i === 0
          ? "Desarrollador Full-Stack Senior / Arquitecto de Microservicios Cloud-Native en Kubernetes y FastAPI con Integración Continua"
          : `Vacante de Ingeniería en Software #${i}`,
      company_name:
        i === 0
          ? "Corporativo Internacional de Tecnología Financiera y Pagos Digitales de América Latina S.A. de C.V."
          : `Empresa ${i}`,
      status: "ignored",
      direct_url: `https://example.com/very-long-portal-url-path/vacancies/engineering/${i}`,
      fit_score: i === 0 ? 100 : 65,
      hidden_at: "2026-11-30T15:00:00.000Z",
      updated_at: "2026-11-30T15:00:00.000Z",
    }));

    render(
      <HiddenVacanciesDrawer
        isOpen={true}
        hiddenApplications={manyItems}
        onClose={vi.fn()}
        onRestore={vi.fn()}
        onUpdateStatus={vi.fn()}
        onRemove={vi.fn()}
      />
    );

    expect(screen.getByText("25")).toBeInTheDocument();
    expect(screen.getByTestId("restore-hidden-btn-fp-stress-0")).toBeInTheDocument();
    expect(screen.getByTestId("restore-hidden-btn-fp-stress-24")).toBeInTheDocument();
  });
});
