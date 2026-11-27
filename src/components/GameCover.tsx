"use client";

import { useState } from "react";
import { Gamepad2 } from "lucide-react";

interface GameCoverProps {
  title: string;
  coverUrl?: string;
  className?: string;
  sizes?: string;
}

export function GameCover({ title, coverUrl, className = "" }: GameCoverProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(coverUrl && failedUrl !== coverUrl);

  if (showImage && coverUrl) {
    return (
      <img
        src={coverUrl}
        alt={`Capa de ${title}`}
        loading="lazy"
        onError={() => setFailedUrl(coverUrl)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#F3EEFF] via-[#E9DDFC] to-[#DDD0FA] p-4 text-[#2E1E59] ${className}`}
    >
      <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-violet-400/20 blur-xl" />
      <div className="pointer-events-none absolute -bottom-10 -left-8 h-32 w-32 rounded-full bg-fuchsia-300/20 blur-xl" />

      <div className="relative flex items-center justify-between">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/80 text-violet-700 shadow-sm ring-1 ring-violet-200/70">
          <Gamepad2 className="h-4 w-4" />
        </span>
      </div>

      <div className="relative mt-auto">
        <p className="line-clamp-4 text-sm font-bold leading-snug tracking-tight text-[#251847]">
          {title}
        </p>
      </div>
    </div>
  );
}
