"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, RefreshCw, X } from "lucide-react";
import type { PsnSyncSummary } from "@/lib/types";

interface PsnSyncModalProps {
  open: boolean;
  lastPsnSyncAt?: string;
  onClose: () => void;
  onSync: () => Promise<{ ok: boolean; summary?: PsnSyncSummary; error?: string }>;
}

export function PsnSyncModal({
  open,
  lastPsnSyncAt,
  onClose,
  onSync,
}: PsnSyncModalProps) {
  const [syncing, setSyncing] = useState(false);
  const [summary, setSummary] = useState<PsnSyncSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSummary(null);
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleRunSync() {
    setSyncing(true);
    setError(null);
    setSummary(null);
    const result = await onSync();
    setSyncing(false);
    if (result.ok && result.summary) {
      setSummary(result.summary);
    } else if (result.error) {
      setError(result.error);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E182E]/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Sincronizar biblioteca da PlayStation Network"
    >
      <div className="animate-float-in w-full max-w-lg rounded-3xl border border-[#EAE4F7] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F3EEFF] text-violet-700">
              <RefreshCw className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#1E182E]">
                Sincronizar PlayStation Network
              </h2>
              <p className="text-xs text-[#5F5675]">
                Importa jogos PS4/PS5, capas, disponibilidade e histórico
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-xl p-1.5 text-[#5F5675] hover:bg-[#FAF8FF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="rounded-2xl border border-[#EAE4F7] bg-[#FAF8FF] p-4 text-xs leading-relaxed text-[#5F5675]">
            <p className="font-semibold text-[#1E182E]">
              O que a sincronização faz:
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>
                Adiciona títulos comprados/resgatados na PSN e agrupa versões PS4
                e PS5 na mesma ficha.
              </li>
              <li>
                Cruza o histórico para saber quais você já abriu e quais nunca
                foram iniciados.
              </li>
              <li>
                Preserva seu status manual de <strong>Zerado</strong>, sua{" "}
                <strong>nota</strong>, <strong>anotações</strong> e capa
                personalizada.
              </li>
            </ul>
            {lastPsnSyncAt ? (
              <p className="mt-2.5 text-[11px] font-medium text-violet-700">
                Última sincronização:{" "}
                {new Intl.DateTimeFormat("pt-BR", {
                  dateStyle: "short",
                  timeStyle: "short",
                }).format(new Date(lastPsnSyncAt))}
              </p>
            ) : null}
          </div>

          {summary ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Sincronização concluída!
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-white/80 p-2">
                  <div className="text-base font-extrabold">{summary.added}</div>
                  <div className="text-[11px] text-emerald-700">Novos</div>
                </div>
                <div className="rounded-xl bg-white/80 p-2">
                  <div className="text-base font-extrabold">
                    {summary.updated}
                  </div>
                  <div className="text-[11px] text-emerald-700">Atualizados</div>
                </div>
                <div className="rounded-xl bg-white/80 p-2">
                  <div className="text-base font-extrabold">
                    {summary.totalGames}
                  </div>
                  <div className="text-[11px] text-emerald-700">
                    Total na estante
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
              <p className="font-semibold">{error}</p>
              {/npsso|cookie|401|auth|access code/i.test(error) ? (
                <a
                  href="https://ca.account.sony.com/api/v1/ssocookie"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-rose-900 underline"
                >
                  Abrir página do cookie NPSSO da Sony
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-[#EAE4F7] px-4 text-sm font-semibold text-[#5F5675] hover:bg-[#FAF8FF]"
            >
              Fechar
            </button>
            <button
              type="button"
              onClick={handleRunSync}
              disabled={syncing}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#7C3AED] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#6D28D9] disabled:opacity-50"
            >
              {syncing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sincronizando...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  <span>Sincronizar agora</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
