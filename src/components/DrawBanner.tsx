"use client";

import { Dices, Sparkles } from "lucide-react";

interface DrawBannerProps {
  totalGames: number;
  pendingCount: number;
  completedCount: number;
  newGameEligibleCount: number;
  currentSelectionCount: number;
  lastPsnSyncAt?: string;
  onDrawNewGame: () => void;
  onDrawFromSelection: () => void;
}

export function DrawBanner({
  totalGames,
  pendingCount,
  completedCount,
  newGameEligibleCount,
  currentSelectionCount,
  lastPsnSyncAt,
  onDrawNewGame,
  onDrawFromSelection,
}: DrawBannerProps) {
  const formattedSync = lastPsnSyncAt
    ? new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(lastPsnSyncAt))
    : null;

  return (
    <section className="rounded-3xl border border-[#EAE4F7] bg-white p-5 shadow-sm shadow-violet-950/[0.03] sm:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EEFF] px-3 py-1 text-xs font-semibold text-violet-700">
              <Sparkles className="h-3.5 w-3.5" />
              Sua estante pessoal
            </span>
            {formattedSync ? (
              <span className="text-xs font-medium text-[#5F5675]">
                Última sincronização PSN: {formattedSync}
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <div>
              <span className="text-2xl font-extrabold tracking-tight text-[#1E182E]">
                {totalGames}
              </span>
              <span className="ml-1.5 text-sm font-medium text-[#5F5675]">
                {totalGames === 1 ? "jogo na estante" : "jogos na estante"}
              </span>
            </div>
            <div className="text-sm text-[#5F5675]">
              <strong className="font-bold text-violet-700">
                {pendingCount}
              </strong>{" "}
              pendentes
            </div>
            <div className="text-sm text-[#5F5675]">
              <strong className="font-bold text-emerald-700">
                {completedCount}
              </strong>{" "}
              zerados
            </div>
            <div className="text-sm text-[#5F5675]">
              <strong className="font-bold text-[#1E182E]">
                {newGameEligibleCount}
              </strong>{" "}
              nunca iniciados
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onDrawNewGame}
            disabled={newGameEligibleCount === 0}
            className="inline-flex min-h-[46px] items-center justify-between gap-3 rounded-2xl bg-[#7C3AED] px-4 py-2.5 text-left text-white shadow-sm shadow-violet-500/25 transition-all hover:bg-[#6D28D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 shrink-0" />
              <div>
                <div className="text-sm font-semibold leading-tight">
                  Quero começar algo novo
                </div>
                <div className="text-[11px] text-violet-100">
                  Disponíveis, pendentes e nunca iniciados
                </div>
              </div>
            </div>
            <span className="rounded-lg bg-white/20 px-2 py-0.5 text-xs font-bold tabular-nums">
              {newGameEligibleCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onDrawFromSelection}
            disabled={currentSelectionCount === 0}
            className="inline-flex min-h-[46px] items-center justify-between gap-3 rounded-2xl border border-[#DDD3F5] bg-[#FAF8FF] px-4 py-2.5 text-left text-[#1E182E] transition-all hover:border-violet-400 hover:bg-[#F3EEFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <div className="flex items-center gap-2.5">
              <Dices className="h-4 w-4 shrink-0 text-violet-600" />
              <div>
                <div className="text-sm font-semibold leading-tight">
                  Sortear desta seleção
                </div>
                <div className="text-[11px] text-[#5F5675]">
                  Usa os filtros atuais da estante
                </div>
              </div>
            </div>
            <span className="rounded-lg bg-violet-100 px-2 py-0.5 text-xs font-bold tabular-nums text-violet-700">
              {currentSelectionCount}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
