"use client";

import {
  Dices,
  FileSpreadsheet,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Sparkles,
  Unlock,
} from "lucide-react";

interface HeaderProps {
  passwordRequired: boolean;
  authenticated: boolean;
  onOpenDraw: () => void;
  onOpenAdd: () => void;
  onOpenPsnSync: () => void;
  onOpenSheetCleanup: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export function Header({
  passwordRequired,
  authenticated,
  onOpenDraw,
  onOpenAdd,
  onOpenPsnSync,
  onOpenSheetCleanup,
  onOpenAuth,
  onLogout,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#EAE4F7] bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-500 text-white shadow-sm shadow-violet-500/25">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-[#1E182E] sm:text-xl">
              Estante PlayStation
            </h1>
            <p className="text-xs font-medium text-[#5F5675]">
              O que vou jogar hoje?
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenDraw}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-violet-500/20 transition-all hover:bg-[#6D28D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 active:scale-[0.98]"
          >
            <Dices className="h-4 w-4" />
            <span>Sortear jogo</span>
          </button>

          <button
            type="button"
            onClick={onOpenAdd}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#DDD3F5] bg-[#F3EEFF] px-3.5 py-2 text-sm font-semibold text-[#5B21B6] transition-all hover:bg-[#E8DFFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Adicionar jogo</span>
            <span className="sm:hidden">Adicionar</span>
          </button>

          <button
            type="button"
            onClick={onOpenPsnSync}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#EAE4F7] bg-white px-3.5 py-2 text-sm font-semibold text-[#1E182E] transition-all hover:border-violet-300 hover:bg-[#FAF8FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 active:scale-[0.98]"
          >
            <RefreshCw className="h-4 w-4 text-violet-600" />
            <span className="hidden md:inline">Sincronizar PSN</span>
            <span className="md:hidden">PSN</span>
          </button>

          <button
            type="button"
            onClick={onOpenSheetCleanup}
            title="Comparar com planilha e limpar jogos em massa"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#EAE4F7] bg-white px-3.5 py-2 text-sm font-semibold text-[#1E182E] transition-all hover:border-violet-300 hover:bg-[#FAF8FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 active:scale-[0.98]"
          >
            <FileSpreadsheet className="h-4 w-4 text-violet-600" />
            <span className="hidden lg:inline">Planilha</span>
          </button>

          {passwordRequired ? (
            authenticated ? (
              <button
                type="button"
                onClick={onLogout}
                title="Edição liberada — clique para bloquear"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                <Unlock className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Liberado</span>
                <LogOut className="h-3.5 w-3.5 opacity-70" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#EAE4F7] bg-white px-3 py-2 text-xs font-semibold text-[#5F5675] transition-colors hover:border-violet-300 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Entrar</span>
              </button>
            )
          ) : null}
        </div>
      </div>
    </header>
  );
}
