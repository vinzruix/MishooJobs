import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "fake-indexeddb/auto";
import { db } from "../../src/db";
import { MasterProfileEditor } from "../../src/components/MasterProfileEditor";
import { ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML } from "../../src/services/master_profile_template";

describe("MasterProfileEditor Component Tests", () => {
  beforeEach(async () => {
    await db.master_profile.clear();
    await db.master_profile_photo.clear();
  });

  it("renders editor with valid starter template and light design tokens", async () => {
    const { container } = render(<MasterProfileEditor isOpen={true} onClose={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId("syntax-valid-badge")).toBeInTheDocument();
    });

    expect(container.firstChild).toHaveClass("bg-slate-900/40");
    const modalBox = container.querySelector(".max-w-5xl");
    expect(modalBox).toHaveClass("bg-white");
    expect(modalBox).toHaveClass("border-slate-200");

    expect(screen.getByText("Estructura válida")).toBeInTheDocument();
    const saveBtn = screen.getByTestId("save-master-profile-btn");
    expect(saveBtn).not.toBeDisabled();
  });

  it("toggles to rose error badge and disables save button on syntax error", async () => {
    render(<MasterProfileEditor isOpen={true} onClose={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId("syntax-valid-badge")).toBeInTheDocument();
    });

    const textarea = screen.getByTestId("master-profile-textarea");
    fireEvent.change(textarea, { target: { value: "invalid: [ unclosed" } });

    await waitFor(() => {
      expect(screen.getByTestId("syntax-error-badge")).toBeInTheDocument();
    });

    const saveBtn = screen.getByTestId("save-master-profile-btn");
    expect(saveBtn).toBeDisabled();
  });

  it("opens destructive overwrite confirmation dialog when a file is selected", async () => {
    render(<MasterProfileEditor isOpen={true} onClose={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId("syntax-valid-badge")).toBeInTheDocument();
    });

    const fileInput = screen.getByLabelText("Subir currículum");
    const fakeFile = new File(["personal_info: test"], "resume.yml", { type: "text/yaml" });

    fireEvent.change(fileInput, { target: { files: [fakeFile] } });

    await waitFor(() => {
      expect(screen.getByTestId("overwrite-confirm-modal")).toBeInTheDocument();
    });

    expect(screen.getByText("¿Sobreescribir Perfil Maestro?")).toBeInTheDocument();
  });

  it("saves valid master profile to IndexedDB and immediately closes modal", async () => {
    const onSaved = vi.fn();
    const onClose = vi.fn();
    render(<MasterProfileEditor isOpen={true} onClose={onClose} onProfileSaved={onSaved} />);

    await waitFor(() => {
      expect(screen.getByTestId("syntax-valid-badge")).toBeInTheDocument();
    });

    const saveBtn = screen.getByTestId("save-master-profile-btn");
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalled();
      expect(onClose).toHaveBeenCalled();
    });

    const record = await db.master_profile.get("current");
    expect(record).toBeDefined();
    expect(record?.raw_yaml).toContain("personal_info:");
  });

  it("opens non-destructive 'Plantilla de estructura' without altering current editor draft", async () => {
    render(<MasterProfileEditor isOpen={true} onClose={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId("syntax-valid-badge")).toBeInTheDocument();
    });

    const textarea = screen.getByTestId("master-profile-textarea") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "custom_draft: true" } });

    fireEvent.click(screen.getByTestId("editor-view-template-btn"));
    expect(screen.getByTestId("profile-template-modal")).toBeInTheDocument();

    // Closing via Escape keeps MasterProfileEditor open and draft untouched
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("profile-template-modal")).not.toBeInTheDocument();
    expect(textarea.value).toBe("custom_draft: true");
  });

  it("loads starter template immediately when editor is empty without prompting", async () => {
    render(<MasterProfileEditor isOpen={true} onClose={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId("syntax-valid-badge")).toBeInTheDocument();
    });

    const textarea = screen.getByTestId("master-profile-textarea") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "   " } });

    fireEvent.click(screen.getByTestId("editor-load-template-btn"));

    expect(screen.queryByTestId("template-overwrite-confirm-modal")).not.toBeInTheDocument();
    expect(textarea.value).toBe(ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML);
    expect(screen.getByTestId("syntax-valid-badge")).toBeInTheDocument();
  });

  it("guards non-empty editor content with overwrite confirmation, preserves draft on cancel, and validates on confirm without auto-saving", async () => {
    await db.master_profile.put({
      id: "current",
      raw_yaml: "persisted_only: true",
      parsed: {} as never,
      updated_at: "2026-11-01T00:00:00.000Z",
    });

    render(<MasterProfileEditor isOpen={true} onClose={() => {}} />);

    await waitFor(() => {
      expect((screen.getByTestId("master-profile-textarea") as HTMLTextAreaElement).value).toBe(
        "persisted_only: true"
      );
    });

    const textarea = screen.getByTestId("master-profile-textarea") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "mi_borrador: sin_guardar" } });

    // Trigger load template -> shows confirmation modal
    fireEvent.click(screen.getByTestId("editor-load-template-btn"));
    expect(screen.getByTestId("template-overwrite-confirm-modal")).toBeInTheDocument();

    // Cancel preserves draft
    fireEvent.click(screen.getByTestId("cancel-load-template-btn"));
    expect(screen.queryByTestId("template-overwrite-confirm-modal")).not.toBeInTheDocument();
    expect(textarea.value).toBe("mi_borrador: sin_guardar");

    // Trigger again and confirm replacement
    fireEvent.click(screen.getByTestId("editor-load-template-btn"));
    fireEvent.click(screen.getByTestId("confirm-load-template-btn"));

    expect(screen.queryByTestId("template-overwrite-confirm-modal")).not.toBeInTheDocument();
    expect(textarea.value).toBe(ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML);
    expect(screen.getByTestId("syntax-valid-badge")).toBeInTheDocument();
    expect(screen.getByText("Estructura válida")).toBeInTheDocument();

    // Verify db.master_profile is NOT auto-saved until explicit save button click
    const saved = await db.master_profile.get("current");
    expect(saved?.raw_yaml).toBe("persisted_only: true");
  });
});
