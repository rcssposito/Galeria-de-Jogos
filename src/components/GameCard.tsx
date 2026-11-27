"use client";

import { CheckCircle2, Clock, Star } from "lucide-react";
import {
  formatPlaytime,
  getGamePlatforms,
  getGamePlaytimeMinutes,
  hasGameStarted,
  isGameAvailable,
} from "@/lib/game-helpers";
import type { GameEntry } from "@/lib/types";
import { GameCover } from "./GameCover";

interface GameCardProps {
  game: GameEntry;
  onSelect: (game: GameEntry) => void;
}

export function GameCard({ game, onSelect }: GameCardProps) {
  const platforms = getGamePlatforms(game);
  const available = isGameAvailable(game);
  const started = hasGameStarted(game);
  const playtime = getGamePlaytimeMinutes(game);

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
      </div>

      <div className="flex flex-1 flex-col justify-between gap-1.5 p-3">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[#1E182E] group-hover:text-violet-700">
          {game.title}
        </h3>

        <div className="flex items-center justify-between gap-2 pt-0.5 text-xs text-[#5F5675]">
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
    </button>
  );
}
