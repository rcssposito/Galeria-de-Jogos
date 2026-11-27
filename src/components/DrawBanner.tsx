"use client";

import { useState } from "react";
import { Dices, Sparkles, Trophy, User } from "lucide-react";
import type { PlayerProfile } from "@/lib/types";
import { TrophyIcon } from "./TrophyIcon";

interface DrawBannerProps {
  totalGames: number;
  pendingCount: number;
  completedCount: number;
  newGameEligibleCount: number;
  currentSelectionCount: number;
  lastPsnSyncAt?: string;
  playerProfile?: PlayerProfile;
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
  playerProfile,
  onDrawNewGame,
  onDrawFromSelection,
}: DrawBannerProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  const formattedSync = lastPsnSyncAt
    ? new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(lastPsnSyncAt))
    : null;

  const earned = playerProfile?.earnedTrophies;
  const totalTrophies = earned
    ? earned.platinum + earned.gold + earned.silver + earned.bronze
    : 0;

  return (
    <section className="rounded-3xl border border-[#EAE4F7] bg-white p-5 shadow-sm shadow-violet-950/[0.03] sm:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-3.5">
          {playerProfile ? (
            <div className="flex flex-wrap items-center gap-3.5">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-violet-300 bg-[#F3EEFF] shadow-sm">
                {playerProfile.avatarUrl && !avatarFailed ? (
                  <img
                    src={playerProfile.avatarUrl}
                    alt={`Avatar de ${playerProfile.onlineId}`}
                    onError={() => setAvatarFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-violet-700">
                    <User className="h-6 w-6" />
                  </div>
                )}
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-extrabold tracking-tight text-[#1E182E]">
                    {playerProfile.onlineId}
                  </span>
                  {playerProfile.isPlus ? (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-amber-800">
                      PS PLUS
                    </span>
                  ) : null}
                  {playerProfile.trophyLevel ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EEFF] px-2.5 py-0.5 text-[11px] font-bold text-violet-800">
                      <Trophy className="h-3 w-3 text-violet-600" />
                      <span>Nível {playerProfile.trophyLevel}</span>
                      {typeof playerProfile.trophyLevelProgress === "number" ? (
                        <span className="text-[10px] font-semibold text-violet-600">
                          ({playerProfile.trophyLevelProgress}%)
                        </span>
                      ) : null}
                    </span>
                  ) : null}
                </div>

                {earned ? (
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-sm font-semibold text-[#5F5675]">
                    <span
                      className="inline-flex items-center gap-2 rounded-xl bg-[#F5F0FF] px-2.5 py-1.5 text-violet-900 ring-1 ring-violet-200/70"
                      title="Platina"
                    >
                      <TrophyIcon grade="platinum" className="h-6 w-6 shrink-0" />
                      <span className="font-extrabold tabular-nums">
                        {earned.platinum.toLocaleString("pt-BR")}
                      </span>
                    </span>
                    <span
                      className="inline-flex items-center gap-2 rounded-xl bg-amber-50/80 px-2.5 py-1.5 text-amber-900 ring-1 ring-amber-200/60"
                      title="Ouro"
                    >
                      <TrophyIcon grade="gold" className="h-6 w-6 shrink-0" />
                      <span className="font-extrabold tabular-nums">
                        {earned.gold.toLocaleString("pt-BR")}
                      </span>
                    </span>
                    <span
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 text-slate-700 ring-1 ring-slate-200/80"
                      title="Prata"
                    >
                      <TrophyIcon grade="silver" className="h-6 w-6 shrink-0" />
                      <span className="font-extrabold tabular-nums">
                        {earned.silver.toLocaleString("pt-BR")}
                      </span>
                    </span>
                    <span
                      className="inline-flex items-center gap-2 rounded-xl bg-orange-50/70 px-2.5 py-1.5 text-orange-950 ring-1 ring-orange-200/70"
                      title="Bronze"
                    >
                      <TrophyIcon grade="bronze" className="h-6 w-6 shrink-0" />
                      <span className="font-extrabold tabular-nums">
                        {earned.bronze.toLocaleString("pt-BR")}
                      </span>
                    </span>
                    <span className="text-xs font-medium text-[#8E84A6]">
                      ({totalTrophies.toLocaleString("pt-BR")} troféus)
                    </span>
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EEFF] px-3 py-1 text-xs font-semibold text-violet-700">
                <Sparkles className="h-3.5 w-3.5" />
                Sua estante pessoal
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1.5">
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
            {formattedSync ? (
              <span className="text-xs font-medium text-[#8E84A6]">
                • Sync {formattedSync}
              </span>
            ) : null}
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
