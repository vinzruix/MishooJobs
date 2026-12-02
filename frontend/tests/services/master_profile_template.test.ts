import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  PROFILE_TEMPLATE_SECTIONS,
  ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML,
  copyProfileTemplateToClipboard,
  downloadProfileTemplateYAML,
} from "../../src/services/master_profile_template";
import { parseAndValidateYAML } from "../../src/services/master_profile_service";
import * as masterProfileService from "../../src/services/master_profile_service";

describe("master_profile_template service", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("validates ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML cleanly under parseAndValidateYAML", () => {
    const result = parseAndValidateYAML(ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML);
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
    expect(result.parsed?.personal_info.full_name).toBeTruthy();
    expect(result.parsed?.experience.length).toBeGreaterThanOrEqual(1);
    expect(result.parsed?.projects.length).toBeGreaterThanOrEqual(1);
  });

  it("documents all 9 canonical MasterProfileData sections in exact order", () => {
    const expectedIds = [
      "personal_info",
      "about_me",
      "tech",
      "languages",
      "experience",
      "projects",
      "education",
      "certificates",
      "logros_academicos",
    ];

    expect(PROFILE_TEMPLATE_SECTIONS.map((s) => s.id)).toEqual(expectedIds);
    for (const section of PROFILE_TEMPLATE_SECTIONS) {
      expect(section.title.length).toBeGreaterThan(0);
      expect(section.summary.length).toBeGreaterThan(0);
      expect(section.fields.length).toBeGreaterThan(0);
      expect(section.yamlSnippet.length).toBeGreaterThan(0);
    }
  });

  it("copies annotated YAML template to clipboard offline", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const ok = await copyProfileTemplateToClipboard();
    expect(ok).toBe(true);
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML);
  });

  it("downloads annotated YAML template via exportMasterProfileYAML with default filename", () => {
    const exportSpy = vi
      .spyOn(masterProfileService, "exportMasterProfileYAML")
      .mockImplementation(() => {});

    downloadProfileTemplateYAML();
    expect(exportSpy).toHaveBeenCalledWith(
      ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML,
      "plantilla_perfil_maestro.yaml"
    );
  });
});
