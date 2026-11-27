"use client";

import { useRef, useState } from "react";
import { Download, Eye, Loader2, Sparkles, Trophy } from "lucide-react";
import { getCardTierInfo } from "@/lib/card-tiers";
import {
  formatPlaytime,
  getGamePlatforms,
  getGamePlaytimeMinutes,
  getGameTrophySummary,
} from "@/lib/game-helpers";
import { downloadCollectibleCardPng } from "@/lib/render-card-png";
import type { GameEntry } from "@/lib/types";
import { GameCover } from "./GameCover";

interface CollectibleCardProps {
  game: GameEntry;
  serialNumber: number;
  playerName?: string;
  onSelect: (game: GameEntry) => void;
  onNotify?: (message: string, tone?: "success" | "error") => void;
}

export function CollectibleCard({
  game,
  serialNumber,
  playerName,
  onSelect,
  onNotify,
}: CollectibleCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  const tier = getCardTierInfo(game);
  const trophies = getGameTrophySummary(game);
  const playtime = getGamePlaytimeMinutes(game);
  const platforms = getGamePlatforms(game);
  const serialLabel = `#${String(serialNumber).padStart(4, "0")}`;

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 11;
    const rotateX = (0.5 - py) * 11;

    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    el.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(
      2
    )}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.018, 1.018, 1.018)`;
  }

  function handlePointerLeave() {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--mx", "50%");
    el.style.setProperty("--my", "50%");
    el.style.transform =
      "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
  }

  async function handleDownload(e: React.MouseEvent) {
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadCollectibleCardPng(game, serialNumber, playerName);
      onNotify?.(`Card de ${game.title} baixado em PNG!`);
    } catch {
      onNotify?.("Não foi possível gerar o PNG deste card.", "error");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      {/* Outer Slab with 3D Tilt */}
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        onClick={() => onSelect(game)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect(game);
          }
        }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={`Card colecionável de ${game.title}`}
        className="group relative aspect-[5/7] w-full cursor-pointer select-none rounded-[22px] bg-[#120E1D] p-2 shadow-xl shadow-violet-950/20 transition-transform duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
      >
        {/* Metallic Frame */}
        <div
          className="relative h-full w-full overflow-hidden rounded-[16px] p-[5px]"
          style={{ background: tier.frameGradientCss }}
        >
          {/* Artwork Window */}
          <div className="relative h-full w-full overflow-hidden rounded-[12px] bg-[#1D1630]">
            <GameCover title={game.title} coverUrl={game.coverUrl} />

            {/* Top & Bottom Vignettes */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#0C0816]/80 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#0C0816]/95 via-[#0C0816]/70 to-transparent" />

            {/* Interactive Holographic Foil Overlay */}
            <div
              className={`tcg-holo-sheen pointer-events-none absolute inset-0 transition-opacity duration-200 ${
                tier.isHolo
                  ? "opacity-45 group-hover:opacity-90"
                  : "opacity-0 group-hover:opacity-45"
              }`}
            />

            {/* Top Header Strip */}
            <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-[#120E1D]/85 px-2.5 py-0.5 text-[10px] font-extrabold text-white backdrop-blur-sm">
                {trophies ? (
                  <>
                    <Trophy className="h-3 w-3 text-violet-300" />
                    {trophies.progress}%
                  </>
                ) : game.completed ? (
                  "100%"
                ) : (
                  <Sparkles className="h-3 w-3 text-violet-300" />
                )}
              </span>

              <span
                className={`rounded-full px-2.5 py-0.5 text-[9px] font-black tracking-wider shadow-sm ${tier.badgeTextCss}`}
                style={{ background: tier.badgeBgCss }}
              >
                {tier.stageLabel}
              </span>

              <span className="rounded-full border border-white/25 bg-[#120E1D]/85 px-2.5 py-0.5 text-[10px] font-extrabold text-white backdrop-blur-sm">
                {platforms[0] ?? "PS5"}
              </span>
            </div>

            {/* Lower Translucent Stats Panel */}
            <div className="pointer-events-none absolute inset-x-2.5 bottom-7 space-y-2">
              <div className="rounded-xl border border-violet-300/30 bg-[#0F0B1A]/80 p-3 backdrop-blur-md">
                <h3 className="line-clamp-2 text-sm font-extrabold leading-tight text-white">
                  {game.title}
                </h3>

                <div className="mt-2.5 grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-2 text-center">
                  <div className="px-1">
                    <div className="truncate text-xs font-extrabold text-white">
                      {playtime > 0 ? formatPlaytime(playtime).toUpperCase() : "—"}
                    </div>
                    <div className="text-[8px] font-bold tracking-wider text-violet-200/80">
                      TEMPO
                    </div>
                  </div>

                  <div className="px-1">
                    <div className="truncate text-xs font-extrabold text-white">
                      {trophies
                        ? `${trophies.earnedTotal}/${trophies.definedTotal}`
                        : game.completed
                        ? "ZERADO"
                        : "PEND."}
                    </div>
                    <div className="text-[8px] font-bold tracking-wider text-violet-200/80">
                      TROFÉUS
                    </div>
                  </div>

                  <div className="px-1">
                    <div className="truncate text-xs font-extrabold text-amber-300">
                      {game.rating
                        ? `${game.rating}/5 ★`
                        : trophies
                        ? `${trophies.progress}%`
                        : "—"}
                    </div>
                    <div className="text-[8px] font-bold tracking-wider text-violet-200/80">
                      {game.rating ? "NOTA" : "PROGRESSO"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer line */}
              <div className="flex items-center justify-between px-1 text-[9px] font-bold tracking-wider text-violet-100/90">
                <span className="truncate">{playerName || "ESTANTE PS"}</span>
                <span className="flex items-center gap-1.5">
                  {tier.stars ? (
                    <span className="text-amber-300">{tier.stars}</span>
                  ) : null}
                  <span className="opacity-50">|</span>
                  <span className="tabular-nums">{serialLabel}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom-Center Rarity Pill Overlapping Frame */}
        <div
          className={`pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 rounded-full border border-white/35 px-4 py-0.5 text-[9px] font-black tracking-widest shadow-md ${tier.badgeTextCss}`}
          style={{ background: tier.badgeBgCss }}
        >
          {tier.label}
        </div>
      </div>

      {/* Per-Card Action Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onSelect(game)}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#EAE4F7] bg-white px-3 text-xs font-semibold text-[#1E182E] transition-colors hover:border-violet-300 hover:bg-[#FAF8FF]"
        >
          <Eye className="h-3.5 w-3.5 text-violet-600" />
          <span>Ficha</span>
        </button>

        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#DDD3F5] bg-[#F3EEFF] px-3 text-xs font-semibold text-violet-800 transition-colors hover:bg-[#E8DFFE] disabled:opacity-50"
        >
          {downloading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          <span>{downloading ? "Gerando..." : "Baixar PNG"}</span>
        </button>
      </div>
    </div>
  );
}
