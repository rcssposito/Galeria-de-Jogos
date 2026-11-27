"use client";

import { useId } from "react";

export type TrophyGrade = "platinum" | "gold" | "silver" | "bronze";

interface TrophyIconProps {
  grade: TrophyGrade;
  className?: string;
  title?: string;
}

const GRADE_STYLES: Record<
  TrophyGrade,
  {
    cupLight: string;
    cupMid: string;
    cupDark: string;
    rim: string;
    baseLight: string;
    baseDark: string;
    sparkle?: string;
    label: string;
  }
> = {
  platinum: {
    cupLight: "#E0F2FE",
    cupMid: "#8B5CF6",
    cupDark: "#38BDF8",
    rim: "#F5F3FF",
    baseLight: "#3B2D63",
    baseDark: "#1E1638",
    sparkle: "#FFFFFF",
    label: "Platina",
  },
  gold: {
    cupLight: "#FEF08A",
    cupMid: "#F59E0B",
    cupDark: "#B45309",
    rim: "#FEF9C3",
    baseLight: "#451A03",
    baseDark: "#271002",
    label: "Ouro",
  },
  silver: {
    cupLight: "#F8FAFC",
    cupMid: "#94A3B8",
    cupDark: "#475569",
    rim: "#FFFFFF",
    baseLight: "#334155",
    baseDark: "#1E293B",
    label: "Prata",
  },
  bronze: {
    cupLight: "#FDBA74",
    cupMid: "#C2410C",
    cupDark: "#7C2D12",
    rim: "#FFEDD5",
    baseLight: "#431407",
    baseDark: "#270C04",
    label: "Bronze",
  },
};

export function TrophyIcon({
  grade,
  className = "h-5 w-5",
  title,
}: TrophyIconProps) {
  const uid = useId().replace(/:/g, "");
  const palette = GRADE_STYLES[grade];
  const cupGradId = `cup-${grade}-${uid}`;
  const baseGradId = `base-${grade}-${uid}`;

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={title ?? palette.label}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id={cupGradId} x1="6" y1="3" x2="26" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.cupLight} />
          <stop offset="50%" stopColor={palette.cupMid} />
          <stop offset="100%" stopColor={palette.cupDark} />
        </linearGradient>
        <linearGradient id={baseGradId} x1="10" y1="23" x2="22" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.baseLight} />
          <stop offset="100%" stopColor={palette.baseDark} />
        </linearGradient>
      </defs>

      {/* Handles */}
      <path
        d="M9 7H5.5C4.4 7 3.5 7.9 3.5 9V10.5C3.5 13 5.4 15 7.9 15H9.5"
        stroke={`url(#${cupGradId})`}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M23 7H26.5C27.6 7 28.5 7.9 28.5 9V10.5C28.5 13 26.6 15 24.1 15H22.5"
        stroke={`url(#${cupGradId})`}
        strokeWidth="2.1"
        strokeLinecap="round"
      />

      {/* Cup body */}
      <path
        d="M8.5 4.5H23.5V12.2C23.5 16.7 20.2 20.2 16 20.2C11.8 20.2 8.5 16.7 8.5 12.2V4.5Z"
        fill={`url(#${cupGradId})`}
      />
      {/* Top rim highlight */}
      <rect x="7.5" y="3.5" width="17" height="2.4" rx="1.2" fill={palette.rim} />

      {/* Center shine */}
      <path
        d="M12.2 7.5C12.2 7.5 11.7 13.5 13.8 16.8"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Platinum star glint */}
      {grade === "platinum" && palette.sparkle ? (
        <path
          d="M16 8.2L16.9 10.6L19.3 11.5L16.9 12.4L16 14.8L15.1 12.4L12.7 11.5L15.1 10.6L16 8.2Z"
          fill={palette.sparkle}
        />
      ) : null}

      {/* Stem & Pedestal */}
      <rect x="14.2" y="19.6" width="3.6" height="4.2" fill={`url(#${cupGradId})`} />
      <path
        d="M10.5 23.8H21.5L23 28.2C23.2 28.8 22.8 29.4 22.1 29.4H9.9C9.2 29.4 8.8 28.8 9 28.2L10.5 23.8Z"
        fill={`url(#${baseGradId})`}
      />
      <rect x="11.5" y="25.4" width="9" height="1.4" rx="0.7" fill="rgba(255,255,255,0.22)" />
    </svg>
  );
}
