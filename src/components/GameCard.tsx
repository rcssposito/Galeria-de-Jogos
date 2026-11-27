"use client";

import { CheckCircle2, Clock, Star, Trophy } from "lucide-react";
import {
  formatPlaytime,
  getGamePlatforms,
  getGamePlaytimeMinutes,
  getGameTrophySummary,
  hasGameStarted,
  isGameAvailable,
} from "@/lib/game-helpers";
import type { GameEntry } from "@/lib/types";
import { GameCover } from "./GameCover";
import { TrophyIcon } from "./TrophyIcon";

interface GameCardProps {
  game: GameEntry;
  onSelect: (game: GameEntry) => void;
}

export function GameCard({ game, onSelect }: GameCardProps) {
  const platforms = getGamePlatforms(game);
  const available = isGameAvailable(game);
  const started = hasGameStarted(game);
  const playtime = getGamePlaytimeMinutes(game);
  const trophies = getGameTrophySummary(game);

  return (
    <button
      type="button"
      onClick={() => onSelect(game)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#EAE4F7] bg-white text-left shadow-sm shadow-violet-950/[0.03] transition-all duration-200 hover:-translate-y-1 hover:border-violet-300 hover:shadow-lg hover:shadow-violet-900/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F3EEFF]">
        <GameCover
          title={game.title}
          coverUrl={game.coverUrl}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />

        {/* Top badges */}
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-1.5">
          <div className="flex flex-wrap gap-1">
            {platforms.map((plat) => (
              <span
                key={plat}
                className="rounded-lg bg-white/90 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#1E182E] shadow-sm backdrop-blur-sm"
              >
                {plat}
              </span>
            ))}
          </div>

          {game.completed ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm backdrop-blur-sm">
              <CheckCircle2 className="h-3 w-3" />
              Zerado
            </span>
          ) : !available ? (
            <span className="rounded-full bg-zinc-800/85 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm backdrop-blur-sm">
              Indisponível
            </span>
          ) : !started ? (
            <span className="rounded-full bg-[#7C3AED]/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm backdrop-blur-sm">
              Novo
            </span>
          ) : null}
        </div>

        {/* Bottom gradient fade for subtle polish */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/20 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

        {/* Subtle trophy progress bar along cover bottom */}
        {trophies ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-black/20">
            <div
              className={`h-full transition-all ${
                trophies.hasPlatinum
                  ? "bg-gradient-to-r from-cyan-400 via-violet-500 to-fuchsia-500"
                  : "bg-[#7C3AED]"
              }`}
              style={{ width: `${Math.min(100, Math.max(0, trophies.progress))}%` }}
            />
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-1.5 p-3">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[#1E182E] group-hover:text-violet-700">
          {game.title}
        </h3>

        <div className="space-y-1.5 pt-0.5">
          {trophies ? (
            <div className="flex items-center justify-between gap-1.5 text-[11px]">
              <span
                className={`inline-flex items-center gap-1 font-bold ${
                  trophies.hasPlatinum ? "text-violet-700" : "text-[#5F5675]"
                }`}
              >
                {trophies.hasPlatinum ? (
                  <TrophyIcon grade="platinum" className="h-4 w-4 shrink-0" />
                ) : (
                  <Trophy className="h-3.5 w-3.5 text-amber-500" />
                )}
                <span>{trophies.progress}%</span>
                {trophies.hasPlatinum ? (
                  <span className="rounded bg-[#EDE9FE] px-1 py-px text-[9px] font-extrabold uppercase tracking-wide text-violet-800">
                    Platina
                  </span>
                ) : null}
              </span>

              {trophies.earnedTotal > 0 ? (
                <span className="flex items-center gap-1.5 font-semibold tabular-nums text-[#5F5675]">
                  {trophies.earned.gold > 0 ? (
                    <span className="inline-flex items-center gap-0.5" title="Ouro">
                      <TrophyIcon grade="gold" className="h-4 w-4 shrink-0" />
                      {trophies.earned.gold}
                    </span>
                  ) : null}
                  {trophies.earned.silver > 0 ? (
                    <span className="inline-flex items-center gap-0.5" title="Prata">
                      <TrophyIcon grade="silver" className="h-4 w-4 shrink-0" />
                      {trophies.earned.silver}
                    </span>
                  ) : null}
                  {trophies.earned.bronze > 0 ? (
                    <span className="inline-flex items-center gap-0.5" title="Bronze">
                      <TrophyIcon grade="bronze" className="h-4 w-4 shrink-0" />
                      {trophies.earned.bronze}
                    </span>
                  ) : null}
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2 text-xs text-[#5F5675]">
            {game.rating ? (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                {game.rating}
              </span>
            ) : (
              <span className="text-[11px] text-[#8E84A6]">
                {game.editions.length > 1
                  ? `${game.editions.length} edições`
                  : game.completed
                  ? "Concluído"
                  : "Pendente"}
              </span>
            )}

            {playtime > 0 ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5F5675]">
                <Clock className="h-3 w-3 text-violet-500" />
                {formatPlaytime(playtime)}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </button>
  );
}
