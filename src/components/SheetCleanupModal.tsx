"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  FileSpreadsheet,
  Loader2,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { BulkAction } from "@/app/api/games/bulk/route";
import {
  formatPlaytime,
  getGamePlatforms,
  getGamePlaytimeMinutes,
  getGameTrophySummary,
  hasGamePlatinum,
  hasGameStarted,
} from "@/lib/game-helpers";
import {
  matchLibraryAgainstSheet,
  parseSheetText,
  type SheetMatchResult,
} from "@/lib/sheet-matcher";
import type { GameEntry } from "@/lib/types";
import { GameCover } from "./GameCover";

interface SheetCleanupModalProps {
  open: boolean;
  games: GameEntry[];
  onClose: () => void;
  onBulkAction: (action: BulkAction, ids: string[]) => Promise<boolean>;
}

export function SheetCleanupModal({
  open,
  games,
  onClose,
  onBulkAction,
}: SheetCleanupModalProps) {
  const [rawText, setRawText] = useState("");
  const [analysis, setAnalysis] = useState<SheetMatchResult | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [listSearch, setListSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const visibleNotInSheet = useMemo(() => {
    if (!analysis) return [];
    const q = listSearch.trim().toLowerCase();
    if (!q) return analysis.notInSheet;
    return analysis.notInSheet.filter((g) =>
      g.title.toLowerCase().includes(q)
    );
  }, [analysis, listSearch]);

  if (!open) return null;

  function runAnalysis(text: string) {
    const rows = parseSheetText(text);
    if (rows.length === 0) {
      setError(
        "Cole pelo menos um nome de jogo (ex: selecione as colunas A e B no Google Sheets e dê Ctrl+C)."
      );
      return;
    }
    setError(null);
    const result = matchLibraryAgainstSheet(games, rows);
    setAnalysis(result);
    setConfirmDelete(false);
    // Pre-select games outside the sheet that are not platinum and not completed
    const initialSelected = new Set(
      result.notInSheet
        .filter((g) => !g.completed && !hasGamePlatinum(g))
        .map((g) => g.id)
    );
    setSelectedIds(initialSelected);
  }

  function toggleId(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllVisible() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const g of visibleNotInSheet) next.add(g.id);
      return next;
    });
  }

  function selectOnlyUnstarted() {
    if (!analysis) return;
    setSelectedIds(
      new Set(
        analysis.notInSheet
          .filter((g) => !hasGameStarted(g))
          .map((g) => g.id)
      )
    );
  }

  async function executeBulk(action: BulkAction, ids: string[]) {
    if (ids.length === 0 || submitting) return;
    setSubmitting(true);
    const ok = await onBulkAction(action, ids);
    setSubmitting(false);
    if (ok) {
      if (action === "hide" || action === "delete") {
        const affectedSet = new Set(ids);
        setAnalysis((prev) =>
          prev
            ? {
                ...prev,
                notInSheet: prev.notInSheet.filter(
                  (g) => !affectedSet.has(g.id)
                ),
              }
            : null
        );
        setSelectedIds(new Set());
        setConfirmDelete(false);
      } else if (action === "mark_completed") {
        setAnalysis((prev) =>
          prev ? { ...prev, matchedCompletedToSync: [] } : null
        );
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E182E]/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Limpar estante com planilha"
    >
      <div className="animate-float-in flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#EAE4F7] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAE4F7] px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F3EEFF] text-violet-700">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#1E182E]">
                Curadoria pela planilha
              </h2>
              <p className="text-xs text-[#5F5675]">
                Compare sua lista do Google Sheets com a PSN e oculte ou remova em massa
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-xl p-2 text-[#5F5675] hover:bg-[#FAF8FF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        {!analysis ? (
          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            <div className="rounded-2xl border border-[#EAE4F7] bg-[#FAF8FF] p-4 text-xs leading-relaxed text-[#5F5675]">
              <p className="font-bold text-[#1E182E]">Como funciona:</p>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                <li>
                  No Google Sheets, selecione as colunas <strong>A e B</strong>{" "}
                  (Jogos e Terminado?) e pressione <strong>Ctrl+C</strong>.
                </li>
                <li>Cole o conteúdo abaixo e clique em <strong>Analisar biblioteca</strong>.</li>
                <li>
                  Tudo o que veio da PSN e <strong>não estiver na sua planilha</strong>{" "}
                  aparecerá em uma lista para você ocultar (reversível) ou remover em massa.
                </li>
              </ol>
            </div>

            <div>
              <label
                htmlFor="sheet-paste-input"
                className="mb-1.5 block text-xs font-semibold text-[#1E182E]"
              >
                Lista copiada da planilha (colunas A e B ou só nomes)
              </label>
              <textarea
                id="sheet-paste-input"
                rows={10}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={"99Vidas\tTRUE\nA ascensão do Ronin\tFALSE\nAlan Wake 2\tFALSE"}
                className="w-full rounded-2xl border border-[#EAE4F7] bg-[#FAF8FF] p-3.5 font-mono text-xs text-[#1E182E] focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-200"
              />
            </div>

            {error ? (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </p>
            ) : null}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-xl border border-[#EAE4F7] px-4 text-sm font-semibold text-[#5F5675] hover:bg-[#FAF8FF]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => runAnalysis(rawText)}
                className="h-10 rounded-xl bg-[#7C3AED] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#6D28D9]"
              >
                Analisar biblioteca
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-3 border-b border-[#EAE4F7] bg-[#FAF8FF] px-6 py-4">
              {/* Summary badges */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-[#7C3AED] px-3 py-1 font-bold text-white">
                    Fora da planilha: {analysis.notInSheet.length}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 font-bold text-emerald-800">
                    Na planilha: {analysis.matched.length}
                  </span>
                  <span className="rounded-full bg-white px-3 py-1 font-semibold text-[#5F5675] ring-1 ring-[#EAE4F7]">
                    Só na planilha: {analysis.onlyInSheet.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setAnalysis(null)}
                  className="text-xs font-semibold text-violet-700 hover:underline"
                >
                  Colar outra lista
                </button>
              </div>

              {/* Sync completed from sheet banner */}
              {analysis.matchedCompletedToSync.length > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
                  <span className="inline-flex items-center gap-2 font-medium">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>
                      <strong>{analysis.matchedCompletedToSync.length}</strong>{" "}
                      jogos marcados como Zerados na planilha ainda estão pendentes aqui.
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      executeBulk(
                        "mark_completed",
                        analysis.matchedCompletedToSync.map((g) => g.id)
                      )
                    }
                    className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Sincronizar Zerados
                  </button>
                </div>
              ) : null}

              {/* Bulk selection controls */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E84A6]" />
                  <input
                    type="search"
                    value={listSearch}
                    onChange={(e) => setListSearch(e.target.value)}
                    placeholder="Filtrar lista fora da planilha..."
                    className="h-9 w-full rounded-xl border border-[#EAE4F7] bg-white pl-8 pr-3 text-xs text-[#1E182E] focus:border-violet-400 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={selectAllVisible}
                  className="h-9 rounded-xl border border-[#EAE4F7] bg-white px-3 text-xs font-semibold text-[#1E182E] hover:bg-[#F3EEFF]"
                >
                  Selecionar visíveis
                </button>
                <button
                  type="button"
                  onClick={selectOnlyUnstarted}
                  className="h-9 rounded-xl border border-[#EAE4F7] bg-white px-3 text-xs font-semibold text-violet-700 hover:bg-[#F3EEFF]"
                >
                  Só nunca iniciados
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="h-9 rounded-xl border border-[#EAE4F7] bg-white px-3 text-xs font-semibold text-[#5F5675] hover:bg-zinc-100"
                >
                  Limpar seleção
                </button>
              </div>
            </div>

            {/* Scrollable game list */}
            <div className="flex-1 space-y-2 overflow-y-auto p-6">
              {visibleNotInSheet.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DDD3F5] bg-[#FAF8FF] p-8 text-center text-sm text-[#5F5675]">
                  Nenhum jogo fora da planilha encontrado. Sua estante está limpinha!
                </div>
              ) : (
                visibleNotInSheet.map((game) => {
                  const checked = selectedIds.has(game.id);
                  const platforms = getGamePlatforms(game);
                  const playtime = getGamePlaytimeMinutes(game);
                  const trophies = getGameTrophySummary(game);
                  const started = hasGameStarted(game);

                  return (
                    <label
                      key={game.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-2.5 transition-colors ${
                        checked
                          ? "border-violet-300 bg-[#F7F3FF]"
                          : "border-[#EAE4F7] bg-white hover:bg-[#FAF8FF]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleId(game.id)}
                        className="h-4 w-4 shrink-0 rounded accent-[#7C3AED]"
                      />

                      <div className="h-12 w-9 shrink-0 overflow-hidden rounded-lg border border-[#EAE4F7] bg-[#F3EEFF]">
                        <GameCover title={game.title} coverUrl={game.coverUrl} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold text-[#1E182E]">
                          {game.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#5F5675]">
                          {platforms.map((p) => (
                            <span
                              key={p}
                              className="rounded bg-[#EDE9FE] px-1.5 py-px text-[10px] font-bold text-violet-800"
                            >
                              {p}
                            </span>
                          ))}
                          {started ? (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-px text-[10px] font-semibold text-amber-800">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {playtime > 0
                                ? formatPlaytime(playtime)
                                : "Iniciado"}
                              {trophies ? ` • ${trophies.progress}% troféus` : ""}
                            </span>
                          ) : (
                            <span className="text-[10px] text-[#8E84A6]">
                              Nunca iniciado
                            </span>
                          )}
                        </div>
                      </div>
                    </label>
                  );
                })
              )}
            </div>

            {/* Footer actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE4F7] bg-[#FAF8FF] px-6 py-4">
              <span className="text-xs font-bold text-[#1E182E]">
                {selectedIds.size}{" "}
                {selectedIds.size === 1
                  ? "jogo selecionado"
                  : "jogos selecionados"}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {confirmDelete ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="h-10 rounded-xl border border-[#EAE4F7] bg-white px-3 text-xs font-semibold text-[#5F5675]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={submitting || selectedIds.size === 0}
                      onClick={() =>
                        executeBulk("delete", Array.from(selectedIds))
                      }
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Confirmar remoção ({selectedIds.size})
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={submitting || selectedIds.size === 0}
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-45"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remover e bloquear
                  </button>
                )}

                <button
                  type="button"
                  disabled={submitting || selectedIds.size === 0}
                  onClick={() => executeBulk("hide", Array.from(selectedIds))}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#7C3AED] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#6D28D9] disabled:opacity-45"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                  <span>Ocultar selecionados ({selectedIds.size})</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
