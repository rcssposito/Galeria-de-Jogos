import {
  getGameTrophySummary,
  hasGamePlatinum,
  hasGameStarted,
} from "./game-helpers.ts";
import type { GameEntry } from "./types.ts";

export type CardTier =
  | "legendary"
  | "ultra_rare"
  | "rare"
  | "uncommon"
  | "common";

export interface CardTierInfo {
  tier: CardTier;
  label: string;
  stageLabel: string;
  stars: string;
  accentHex: string;
  frameStops: [string, string, string];
  frameGradientCss: string;
  badgeBgCss: string;
  badgeTextCss: string;
  pillTextHex: string;
  pillStops: [string, string];
  isHolo: boolean;
}

export function getCardTierInfo(game: GameEntry): CardTierInfo {
  const trophies = getGameTrophySummary(game);
  const platinum = hasGamePlatinum(game);
  const started = hasGameStarted(game);

  if (platinum && trophies?.progress === 100) {
    return {
      tier: "legendary",
      label: "LENDÁRIO",
      stageLabel: "100% COMPLETO",
      stars: "★ ★ ★",
      accentHex: "#A855F7",
      frameStops: ["#2E1065", "#7C3AED", "#22D3EE"],
      frameGradientCss:
        "linear-gradient(135deg, #27223B 0%, #7C3AED 38%, #22D3EE 68%, #1E1B2E 100%)",
      badgeBgCss: "linear-gradient(90deg, #4C1D95 0%, #7C3AED 55%, #0891B2 100%)",
      badgeTextCss: "text-white",
      pillTextHex: "#FFFFFF",
      pillStops: ["#5B21B6", "#0E7490"],
      isHolo: true,
    };
  }

  if (platinum) {
    return {
      tier: "ultra_rare",
      label: "PLATINA",
      stageLabel: "PLATINADO",
      stars: "★ ★",
      accentHex: "#F59E0B",
      frameStops: ["#78350F", "#FBBF24", "#B45309"],
      frameGradientCss:
        "linear-gradient(135deg, #78350F 0%, #FDE68A 32%, #D97706 65%, #78350F 100%)",
      badgeBgCss: "linear-gradient(90deg, #92400E 0%, #F59E0B 50%, #B45309 100%)",
      badgeTextCss: "text-[#1F1203]",
      pillTextHex: "#1F1203",
      pillStops: ["#FDE68A", "#D97706"],
      isHolo: true,
    };
  }

  if (game.completed) {
    return {
      tier: "rare",
      label: "ZERADO",
      stageLabel: "ZERADO",
      stars: "★",
      accentHex: "#C4B5FD",
      frameStops: ["#4C1D95", "#DDD6FE", "#6D28D9"],
      frameGradientCss:
        "linear-gradient(135deg, #4C1D95 0%, #E9D5FF 42%, #8B5CF6 75%, #3B0764 100%)",
      badgeBgCss: "linear-gradient(90deg, #6D28D9 0%, #C4B5FD 50%, #7C3AED 100%)",
      badgeTextCss: "text-[#1E103C]",
      pillTextHex: "#1E103C",
      pillStops: ["#DDD6FE", "#A78BFA"],
      isHolo: true,
    };
  }

  if (started) {
    return {
      tier: "uncommon",
      label: "EM JOGO",
      stageLabel: "EM PROGRESSO",
      stars: "◆",
      accentHex: "#CD7F32",
      frameStops: ["#431407", "#D97706", "#7C2D12"],
      frameGradientCss:
        "linear-gradient(135deg, #431407 0%, #FDBA74 40%, #9A3412 75%, #431407 100%)",
      badgeBgCss: "linear-gradient(90deg, #7C2D12 0%, #EA580C 50%, #9A3412 100%)",
      badgeTextCss: "text-white",
      pillTextHex: "#FFFFFF",
      pillStops: ["#C2410C", "#7C2D12"],
      isHolo: false,
    };
  }

  return {
    tier: "common",
    label: "NA ESTANTE",
    stageLabel: "NOVO",
    stars: "",
    accentHex: "#94A3B8",
    frameStops: ["#334155", "#94A3B8", "#475569"],
    frameGradientCss:
      "linear-gradient(135deg, #334155 0%, #CBD5E1 45%, #475569 100%)",
    badgeBgCss: "linear-gradient(90deg, #334155 0%, #64748B 50%, #334155 100%)",
    badgeTextCss: "text-white",
    pillTextHex: "#FFFFFF",
    pillStops: ["#64748B", "#334155"],
    isHolo: false,
  };
}
