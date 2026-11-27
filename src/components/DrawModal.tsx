"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Dices, RefreshCw, Sparkles, X } from "lucide-react";
import { getGamePlatforms, pickRandomGame } from "@/lib/game-helpers";
import type { GameEntry } from "@/lib/types";
import { GameCover } from "./GameCover";

export type DrawMode = "new" | "selection";

interface DrawModalProps {
  open: boolean;
  initialMode: DrawMode;
  newGamePool: GameEntry[];
  selectionPool: GameEntry[];
  onClose: () => void;
  onOpenGame: (game: GameEntry) => void;
}

export function DrawModal({
  open,
  initialMode,
  newGamePool,
  selectionPool,
  onClose,
  onOpenGame,
}: DrawModalProps) {
  const [mode, setMode] = useState<DrawMode>(initialMode);
  const [rolling, setRolling] = useState(false);
  const [displayGame, setDisplayGame] = useState<GameEntry | null>(null);
  const [winner, setWinner] = useState<GameEntry | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const finishRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activePool = mode === "new" ? newGamePool : selectionPool;

  function clearTimers() {
    if (timerRef.current) clearInterval(timerRef.current);
    if (finishRef.current) clearTimeout(finishRef.current);
    timerRef.current = null;
    finishRef.current = null;
  }

  function runDraw(pool: GameEntry[], excludeId?: string) {
    clearTimers();
    if (pool.length === 0) {
      setRolling(false);
      setDisplayGame(null);
      setWinner(null);
      return;
    }

    const chosen = pickRandomGame(pool, excludeId);
    if (!chosen) return;

    if (pool.length === 1) {
      setRolling(false);
      setDisplayGame(chosen);
      setWinner(chosen);
      return;
    }

    setRolling(true);
    setWinner(null);
    let step = 0;

    timerRef.current = setInterval(() => {
      const sample = pool[step % pool.length];
      setDisplayGame(sample);
      step += 1;
    }, 80);

    finishRef.current = setTimeout(() => {
      clearTimers();
      setRolling(false);
      setDisplayGame(chosen);
      setWinner(chosen);
    }, 640);
  }

  useEffect(() => {
    if (!open) {
      clearTimers();
      return;
    }
    setMode(initialMode);
    const pool = initialMode === "new" ? newGamePool : selectionPool;
    runDraw(pool);
    return () => clearTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialMode]);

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

  if (!open) return null;

  function handleSwitchMode(nextMode: DrawMode) {
    setMode(nextMode);
    const pool = nextMode === "new" ? newGamePool : selectionPool;
    runDraw(pool);
  }

  const shownGame = displayGame ?? winner;
  const shownPlatforms = shownGame ? getGamePlatforms(shownGame) : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E182E]/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Sorteio de jogo"
    >
      <div className="animate-float-in w-full max-w-md overflow-hidden rounded-3xl border border-[#EAE4F7] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EAE4F7] px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3EEFF] text-violet-700">
              <Dices className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#1E182E]">
                O que vamos jogar hoje?
              </h2>
              <p className="text-xs text-[#5F5675]">
                {activePool.length}{" "}
                {activePool.length === 1
                  ? "jogo elegível neste modo"
                  : "jogos elegíveis neste modo"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar sorteio"
            className="rounded-xl p-2 text-[#5F5675] hover:bg-[#FAF8FF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode switch */}
        <div className="grid grid-cols-2 gap-2 bg-[#FAF8FF] p-3">
          <button
            type="button"
            onClick={() => handleSwitchMode("new")}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
              mode === "new"
                ? "bg-[#7C3AED] text-white shadow-sm"
                : "bg-white text-[#5F5675] ring-1 ring-[#EAE4F7] hover:text-violet-700"
            }`}
          >
            Começar algo novo ({newGamePool.length})
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode("selection")}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
              mode === "selection"
                ? "bg-[#7C3AED] text-white shadow-sm"
                : "bg-white text-[#5F5675] ring-1 ring-[#EAE4F7] hover:text-violet-700"
            }`}
          >
            Desta seleção ({selectionPool.length})
          </button>
        </div>

        {/* Result Stage */}
        <div className="p-6">
          {activePool.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DDD3F5] bg-[#FAF8FF] p-6 text-center">
              <p className="text-sm font-bold text-[#1E182E]">
                Nenhum jogo disponível neste filtro
              </p>
              <p className="mt-1 text-xs text-[#5F5675]">
                {mode === "new"
                  ? "Para 'Começar algo novo', o jogo precisa estar pendente, disponível e nunca ter sido iniciado."
                  : "Ajuste a busca ou os filtros da estante para incluir jogos na seleção."}
              </p>
            </div>
          ) : shownGame ? (
            <div className="flex flex-col items-center text-center">
              <div
                className={`relative aspect-[3/4] w-48 overflow-hidden rounded-2xl border-2 shadow-xl transition-all duration-200 ${
                  rolling
                    ? "scale-95 border-violet-300 opacity-85"
                    : "scale-100 border-violet-500 shadow-violet-500/20"
                }`}
              >
                <GameCover
                  title={shownGame.title}
                  coverUrl={shownGame.coverUrl}
                />
                {!rolling ? (
                  <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#7C3AED] px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
                    <Sparkles className="h-3 w-3" />
                    Escolhido
                  </span>
                ) : null}
              </div>

              <div className="mt-4 space-y-1.5">
                <div className="flex flex-wrap justify-center gap-1.5">
                  {shownPlatforms.map((plat) => (
                    <span
                      key={plat}
                      className="rounded-md bg-[#F3EEFF] px-2 py-0.5 text-[11px] font-bold text-violet-700"
                    >
                      {plat}
                    </span>
                  ))}
                </div>
                <h3 className="text-xl font-extrabold tracking-tight text-[#1E182E]">
                  {shownGame.title}
                </h3>
                {shownGame.notes && !rolling ? (
                  <p className="line-clamp-2 text-xs text-[#5F5675]">
                    {shownGame.notes}
                  </p>
                ) : null}
              </div>

              <div className="mt-6 flex w-full gap-2.5">
                <button
                  type="button"
                  onClick={() => runDraw(activePool, winner?.id)}
                  disabled={rolling}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#DDD3F5] bg-[#FAF8FF] px-4 text-sm font-semibold text-violet-700 hover:bg-[#F3EEFF] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${rolling ? "animate-spin" : ""}`}
                  />
                  Sortear outro
                </button>
                <button
                  type="button"
                  disabled={!winner || rolling}
                  onClick={() => {
                    if (winner) {
                      onClose();
                      onOpenGame(winner);
                    }
                  }}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#7C3AED] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#6D28D9] disabled:opacity-50"
                >
                  <span>Abrir ficha</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
