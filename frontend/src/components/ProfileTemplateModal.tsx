import React, { useEffect, useState } from "react";
import {
  X,
  Copy,
  Check,
  Download,
  FileCode2,
  Sparkles,
  Info,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import {
  PROFILE_TEMPLATE_SECTIONS,
  ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML,
  copyProfileTemplateToClipboard,
  downloadProfileTemplateYAML,
} from "../services/master_profile_template";

export interface ProfileTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyToEditor?: (yamlContent: string) => void;
}

export const ProfileTemplateModal: React.FC<ProfileTemplateModalProps> = ({
  isOpen,
  onClose,
  onApplyToEditor,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setCopied(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    const ok = await copyProfileTemplateToClipboard();
    if (ok) {
      setCopied(true);
      toast.success("Plantilla YAML copiada al portapapeles");
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("No se pudo copiar al portapapeles. Usa 'Descargar .yaml'.");
    }
  };

  const handleDownload = () => {
    downloadProfileTemplateYAML("plantilla_perfil_maestro.yaml");
    toast.success("Plantilla descargada (plantilla_perfil_maestro.yaml)");
  };

  return (
    <div
      data-testid="profile-template-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-template-modal-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-3 sm:p-5 font-sans"
    >
      <div className="bg-[#F8F9FA] border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-start sm:items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 bg-white">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
              <FileCode2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="profile-template-modal-title"
                className="text-sm sm:text-base font-bold text-slate-900 tracking-tight"
              >
                Plantilla de estructura para CVs con IA
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Guía de las 9 secciones canónicas que lee la IA para adaptar tu currículum sin inventar datos.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            data-testid="close-profile-template-btn"
            aria-label="Cerrar plantilla"
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors flex-shrink-0 active:scale-[0.98]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 min-h-0">
          {/* Canonical Rule Callout */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-start gap-3">
            <Info className="w-4 h-4 text-sky-600 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-slate-600 leading-relaxed space-y-1">
              <p className="font-semibold text-slate-900">
                Regla clave de formato YAML
              </p>
              <p>
                Conserva siempre las <strong>9 claves raíz</strong> en tu archivo (
                <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded text-slate-800">
                  personal_info
                </code>
                ,{" "}
                <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded text-slate-800">
                  about_me
                </code>
                ,{" "}
                <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded text-slate-800">
                  tech
                </code>
                ,{" "}
                <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded text-slate-800">
                  languages
                </code>
                ,{" "}
                <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded text-slate-800">
                  experience
                </code>
                ,{" "}
                <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded text-slate-800">
                  projects
                </code>
                ,{" "}
                <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded text-slate-800">
                  education
                </code>
                ,{" "}
                <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded text-slate-800">
                  certificates
                </code>
                ,{" "}
                <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded text-slate-800">
                  logros_academicos
                </code>
                ). Si una sección de lista es opcional y no tienes entradas todavía, déjala como{" "}
                <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded text-slate-800">
                  []
                </code>
                .
              </p>
            </div>
          </div>

          {/* 9 Section Cards */}
          {PROFILE_TEMPLATE_SECTIONS.map((section) => (
            <section
              key={section.id}
              data-testid={`template-section-${section.id}`}
              className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{section.title}</h3>
                  <code className="text-[11px] font-mono bg-slate-100 border border-slate-200/80 text-slate-700 px-2 py-0.5 rounded-lg">
                    {section.id}
                  </code>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                    section.required
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  {section.required ? "Obligatoria" : "Opcional"}
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{section.summary}</p>

              {section.tip && (
                <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-900 flex items-start gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
                  <span>{section.tip}</span>
                </div>
              )}

              {/* Fields Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-2 px-3">Campo YAML</th>
                      <th className="py-2 px-3">Estado</th>
                      <th className="py-2 px-3">Guía y Ejemplo (MX)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {section.fields.map((field) => (
                      <tr key={field.key} className="align-top">
                        <td className="py-2 px-3 whitespace-nowrap">
                          <code className="font-mono text-[11px] font-semibold text-slate-900">
                            {field.key}
                          </code>
                          <div className="text-[11px] text-slate-500">{field.label}</div>
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <span
                            className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                              field.required
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            {field.required ? "Obligatorio" : "Opcional"}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-600 space-y-1">
                          <div>{field.guidance}</div>
                          <div className="font-mono text-[11px] text-slate-700 bg-slate-50 border border-slate-200/70 rounded px-2 py-0.5 inline-block [overflow-wrap:anywhere]">
                            {field.example}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Clean YAML Snippet */}
              <div className="rounded-xl bg-slate-900 text-slate-100 p-3 overflow-x-auto">
                <pre className="text-[11px] font-mono leading-relaxed whitespace-pre">
                  {section.yamlSnippet}
                </pre>
              </div>
            </section>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-3.5 border-t border-slate-200 bg-white">
          <span className="text-[11px] text-slate-500">
            100% local y sin conexión • Compatible con el editor y carga de archivos .yaml
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="copy-template-yaml-btn"
              onClick={handleCopy}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors active:scale-[0.98]"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>Copiar plantilla YAML</span>
                </>
              )}
            </button>

            <button
              type="button"
              data-testid="download-template-yaml-btn"
              onClick={handleDownload}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors active:scale-[0.98]"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Descargar .yaml</span>
            </button>

            {onApplyToEditor && (
              <button
                type="button"
                data-testid="apply-template-to-editor-btn"
                onClick={() => onApplyToEditor(ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors active:scale-[0.98]"
              >
                <span>Usar en el editor</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
