import React, { useEffect } from "react";
import {
  X,
  EyeOff,
  RotateCcw,
  ExternalLink,
  Trash2,
  Sparkles,
} from "lucide-react";
import type { ApplicationRecord, ApplicationStatus } from "../types/application";

export interface HiddenVacanciesDrawerProps {
  isOpen: boolean;
  hiddenApplications: ApplicationRecord[];
  onClose: () => void;
  onRestore: (fingerprint: string) => void;
  onUpdateStatus: (record: ApplicationRecord, newStatus: ApplicationStatus) => void;
  onRemove: (fingerprint: string) => void;
}

export const HiddenVacanciesDrawer: React.FC<HiddenVacanciesDrawerProps> = ({
  isOpen,
  hiddenApplications,
  onClose,
  onRestore,
  onUpdateStatus,
  onRemove,
}) => {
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

  if (!isOpen) return null;

  return (
    <div
      data-testid="hidden-vacancies-drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hidden-vacancies-drawer-title"
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:justify-end bg-slate-900/40 backdrop-blur-sm sm:p-4 font-sans"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#F8F9FA] border border-slate-200 w-full sm:max-w-lg h-[85vh] sm:h-[92vh] rounded-t-2xl sm:rounded-2xl flex flex-col shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:slide-in-from-right-4 duration-200"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 bg-white">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center flex-shrink-0">
              <EyeOff className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="hidden-vacancies-drawer-title"
                  className="text-sm font-bold text-slate-900 tracking-tight"
                >
                  Vacantes ocultas
                </h2>
                <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                  {hiddenApplications.length}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Restáuralas para volver a verlas en búsqueda o muévelas a tu pipeline.
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-hidden-drawer-btn"
            onClick={onClose}
            aria-label="Cerrar vacantes ocultas"
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors flex-shrink-0 active:scale-[0.98]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
          {hiddenApplications.length === 0 ? (
            <div
              data-testid="hidden-drawer-empty-state"
              className="py-14 px-5 text-center border border-dashed border-slate-300 rounded-2xl bg-white/70 text-slate-500"
            >
              <EyeOff className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-800">
                No tienes vacantes ocultas
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
                Las vacantes que ocultes desde el feed de búsqueda con &ldquo;Ocultar&rdquo; aparecerán aquí para recuperarlas en cualquier momento.
              </p>
            </div>
          ) : (
            hiddenApplications.map((app) => {
              const hiddenDate = new Date(
                app.hidden_at ?? app.updated_at
              ).toLocaleDateString("es-MX");

              return (
                <div
                  key={app.vacancy_fingerprint}
                  data-testid={`hidden-drawer-item-${app.vacancy_fingerprint}`}
                  className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-slate-900 line-clamp-2 break-words">
                        {app.title}
                      </h3>
                      <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                        {app.company_name}
                      </p>
                    </div>

                    {app.fit_score !== undefined && (
                      <span className="text-[10px] text-slate-700 font-bold bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full flex items-center gap-1 flex-shrink-0 whitespace-nowrap">
                        <Sparkles className="w-3 h-3 text-indigo-500" />
                        {app.fit_score}% Fit
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>Oculta el {hiddenDate}</span>

                    {app.direct_url && (
                      <a
                        href={app.direct_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium underline underline-offset-2"
                      >
                        <span>Ver vacante</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {/* Item Actions */}
                  <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <select
                      aria-label={`Cambiar estado de ${app.title}`}
                      value={app.status}
                      onChange={(e) =>
                        onUpdateStatus(app, e.target.value as ApplicationStatus)
                      }
                      className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11px] text-slate-800 font-medium focus:outline-none focus:border-slate-400"
                    >
                      <option value="saved">Guardada</option>
                      <option value="applied">Postulada</option>
                      <option value="interviewing">En Entrevista</option>
                      <option value="rejected">Rechazada</option>
                      <option value="ignored">Oculta</option>
                    </select>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid={`restore-hidden-btn-${app.vacancy_fingerprint}`}
                        onClick={() => onRestore(app.vacancy_fingerprint)}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors active:scale-[0.98]"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restaurar</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`delete-hidden-btn-${app.vacancy_fingerprint}`}
                        onClick={() => onRemove(app.vacancy_fingerprint)}
                        aria-label={`Eliminar ${app.title}`}
                        title="Eliminar permanentemente de tu lista local"
                        className="p-1.5 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 transition-colors active:scale-[0.98]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
