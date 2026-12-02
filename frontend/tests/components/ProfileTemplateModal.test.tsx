import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "fake-indexeddb/auto";
import { db } from "../../src/db";
import { ProfileTemplateModal } from "../../src/components/ProfileTemplateModal";
import {
  PROFILE_TEMPLATE_SECTIONS,
  ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML,
} from "../../src/services/master_profile_template";
import * as masterProfileService from "../../src/services/master_profile_service";

describe("ProfileTemplateModal Component Tests", () => {
  beforeEach(async () => {
    await db.master_profile.clear();
    vi.restoreAllMocks();
  });

  it("renders all 9 canonical sections, required/optional indicators, and Mexican examples without modifying db.master_profile", async () => {
    await db.master_profile.put({
      id: "current",
      raw_yaml: "personal_info:\n  full_name: 'Saved User'",
      parsed: {} as never,
      updated_at: "2026-11-01T00:00:00.000Z",
    });

    render(<ProfileTemplateModal isOpen={true} onClose={vi.fn()} />);

    expect(screen.getByTestId("profile-template-modal")).toBeInTheDocument();
    expect(screen.getByText("Plantilla de estructura para CVs con IA")).toBeInTheDocument();

    for (const section of PROFILE_TEMPLATE_SECTIONS) {
      expect(screen.getByTestId(`template-section-${section.id}`)).toBeInTheDocument();
    }

    expect(screen.getAllByText("Obligatoria").length).toBeGreaterThanOrEqual(4);
    expect(screen.getAllByText("Opcional").length).toBeGreaterThanOrEqual(5);
    expect(screen.getAllByText(/UNAM/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/\+52 55 4321 8765/).length).toBeGreaterThanOrEqual(1);

    // "Usar en el editor" is omitted unless onApplyToEditor is passed
    expect(screen.queryByTestId("apply-template-to-editor-btn")).not.toBeInTheDocument();

    const saved = await db.master_profile.get("current");
    expect(saved?.raw_yaml).toBe("personal_info:\n  full_name: 'Saved User'");
  });

  it("copies annotated YAML to clipboard and shows confirmation state", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<ProfileTemplateModal isOpen={true} onClose={vi.fn()} />);

    const copyBtn = screen.getByTestId("copy-template-yaml-btn");
    fireEvent.click(copyBtn);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML);
      expect(screen.getByText("Copiado")).toBeInTheDocument();
    });
  });

  it("triggers .yaml download on click without modifying saved profile", () => {
    const exportSpy = vi
      .spyOn(masterProfileService, "exportMasterProfileYAML")
      .mockImplementation(() => {});

    render(<ProfileTemplateModal isOpen={true} onClose={vi.fn()} />);

    fireEvent.click(screen.getByTestId("download-template-yaml-btn"));
    expect(exportSpy).toHaveBeenCalledWith(
      ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML,
      "plantilla_perfil_maestro.yaml"
    );
  });

  it("closes on Escape in capture phase and stops immediate propagation", () => {
    const onClose = vi.fn();
    const bubbleWindowListener = vi.fn();
    window.addEventListener("keydown", bubbleWindowListener);

    render(<ProfileTemplateModal isOpen={true} onClose={onClose} />);

    fireEvent.keyDown(window, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(bubbleWindowListener).not.toHaveBeenCalled();

    window.removeEventListener("keydown", bubbleWindowListener);
  });

  it("renders 'Usar en el editor' when onApplyToEditor is provided", () => {
    const onApply = vi.fn();
    render(
      <ProfileTemplateModal
        isOpen={true}
        onClose={vi.fn()}
        onApplyToEditor={onApply}
      />
    );

    const applyBtn = screen.getByTestId("apply-template-to-editor-btn");
    fireEvent.click(applyBtn);
    expect(onApply).toHaveBeenCalledWith(ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML);
  });
});
