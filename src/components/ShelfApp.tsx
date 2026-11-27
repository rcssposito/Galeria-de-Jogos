"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Gamepad2, Plus, RefreshCw } from "lucide-react";
import {
  filterAndSortGames,
  getGamePlatforms,
  isEligibleForNewGameDraw,
} from "@/lib/game-helpers";
import type {
  FilterState,
  GameEdition,
  GameEntry,
  LibraryData,
  Platform,
  PsnSyncSummary,
} from "@/lib/types";
import { AddGameModal, type AddGamePayload } from "./AddGameModal";
import { AuthModal } from "./AuthModal";
import { CollectibleCard } from "./CollectibleCard";
import { DrawBanner } from "./DrawBanner";
import { DrawModal, type DrawMode } from "./DrawModal";
import { FilterBar } from "./FilterBar";
import { GameCard } from "./GameCard";
import { GameDetailDrawer } from "./GameDetailDrawer";
import { Header } from "./Header";
import { PsnSyncModal } from "./PsnSyncModal";
import { SheetCleanupModal } from "./SheetCleanupModal";
import type { BulkAction } from "@/app/api/games/bulk/route";

interface ShelfAppProps {
  initialLibrary: LibraryData;
  initialPasswordRequired: boolean;
  initialAuthenticated: boolean;
}

interface ToastState {
  id: number;
  message: string;
  tone: "success" | "error";
}

export function ShelfApp({
  initialLibrary,
  initialPasswordRequired,
  initialAuthenticated,
}: ShelfAppProps) {
  const [library, setLibrary] = useState<LibraryData>(initialLibrary);
  const [passwordRequired] = useState(initialPasswordRequired);
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);

  const [filters, setFilters] = useState<FilterState>({
    search: "",
    status: "all",
    platform: "all",
    sort: "alpha",
  });
  const [viewMode, setViewMode] = useState<"shelf" | "cards">("shelf");

  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [psnModalOpen, setPsnModalOpen] = useState(false);
  const [sheetModalOpen, setSheetModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [drawState, setDrawState] = useState<{
    open: boolean;
    mode: DrawMode;
  }>({ open: false, mode: "new" });
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback(
    (message: string, tone: "success" | "error" = "success") => {
      setToast({ id: Date.now(), message, tone });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const ensureAuthorized = useCallback((): boolean => {
    if (passwordRequired && !authenticated) {
      setAuthModalOpen(true);
      return false;
    }
    return true;
  }, [passwordRequired, authenticated]);

  const visibleGames = useMemo(
    () => library.games.filter((g) => !g.hidden),
    [library.games]
  );

  const hiddenCount = library.games.length - visibleGames.length;

  const availablePlatforms = useMemo(() => {
    const set = new Set<Platform>();
    for (const game of visibleGames) {
      for (const plat of getGamePlatforms(game)) {
        set.add(plat);
      }
    }
    const order: Platform[] = [
      "PS5",
      "PS4",
      "PS3",
      "PS Vita",
      "PS2",
      "PS1",
      "Outro",
    ];
    return order.filter((p) => set.has(p));
  }, [visibleGames]);

  const filteredGames = useMemo(
    () => filterAndSortGames(library.games, filters),
    [library.games, filters]
  );

  const newGamePool = useMemo(
    () => library.games.filter(isEligibleForNewGameDraw),
    [library.games]
  );

  const completedCount = useMemo(
    () => visibleGames.filter((g) => g.completed).length,
    [visibleGames]
  );

  const pendingCount = visibleGames.length - completedCount;

  const selectedGame = useMemo(
    () => library.games.find((g) => g.id === selectedGameId) ?? null,
    [library.games, selectedGameId]
  );

  async function handleAddGame(payload: AddGamePayload): Promise<boolean> {
    if (!ensureAuthorized()) return false;

    const res = await fetch("/api/games", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.status === 401) {
      setAuthenticated(false);
      setAuthModalOpen(true);
      return false;
    }

    const data = (await res.json().catch(() => ({}))) as {
      library?: LibraryData;
      game?: GameEntry;
      error?: string;
    };

    if (!res.ok || !data.library) {
      notify(data.error ?? "Erro ao adicionar jogo.", "error");
      return false;
    }

    setLibrary(data.library);
    notify(`${data.game?.title ?? "Jogo"} adicionado à estante!`);
    return true;
  }

  async function handlePatchGame(
    gameId: string,
    patch: {
      title?: string;
      coverUrl?: string | null;
      completed?: boolean;
      rating?: number | null;
      notes?: string;
      hidden?: boolean;
      editions?: GameEdition[];
      mergeFromId?: string;
    }
  ): Promise<boolean> {
    if (!ensureAuthorized()) return false;

    const previous = library;
    if (!patch.mergeFromId) {
      setLibrary((curr) => ({
        ...curr,
        games: curr.games.map((g) => {
          if (g.id !== gameId) return g;
          return {
            ...g,
            ...(patch.title !== undefined ? { title: patch.title } : {}),
            ...(patch.coverUrl !== undefined
              ? { coverUrl: patch.coverUrl ?? undefined }
              : {}),
            ...(patch.completed !== undefined
              ? { completed: patch.completed }
              : {}),
            ...(patch.rating !== undefined ? { rating: patch.rating } : {}),
            ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
            ...(patch.hidden !== undefined ? { hidden: patch.hidden } : {}),
            ...(patch.editions !== undefined
              ? { editions: patch.editions }
              : {}),
          };
        }),
      }));
    }

    try {
      const res = await fetch(`/api/games/${encodeURIComponent(gameId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });

      if (res.status === 401) {
        setLibrary(previous);
        setAuthenticated(false);
        setAuthModalOpen(true);
        return false;
      }

      const data = (await res.json().catch(() => ({}))) as {
        library?: LibraryData;
        error?: string;
      };

      if (!res.ok || !data.library) {
        setLibrary(previous);
        notify(data.error ?? "Não foi possível salvar a alteração.", "error");
        return false;
      }

      setLibrary(data.library);
      if (patch.mergeFromId) {
        notify("Fichas unificadas com sucesso!");
      } else if (patch.hidden === true) {
        setSelectedGameId(null);
        notify("Jogo ocultado da estante (mantido oculto em novos syncs).");
      } else if (patch.hidden === false) {
        notify("Jogo visível novamente na estante.");
      } else if (patch.title !== undefined) {
        notify("Nome do jogo atualizado!");
      }
      return true;
    } catch {
      setLibrary(previous);
      notify("Erro de conexão ao salvar alteração.", "error");
      return false;
    }
  }

  async function handleDeleteGame(gameId: string): Promise<boolean> {
    if (!ensureAuthorized()) return false;

    const res = await fetch(`/api/games/${encodeURIComponent(gameId)}`, {
      method: "DELETE",
    });

    if (res.status === 401) {
      setAuthenticated(false);
      setAuthModalOpen(true);
      return false;
    }

    const data = (await res.json().catch(() => ({}))) as {
      library?: LibraryData;
      error?: string;
    };

    if (!res.ok || !data.library) {
      notify(data.error ?? "Erro ao remover jogo.", "error");
      return false;
    }

    setSelectedGameId(null);
    setLibrary(data.library);
    notify("Jogo removido da estante.");
    return true;
  }

  async function handlePsnSync(): Promise<{
    ok: boolean;
    summary?: PsnSyncSummary;
    error?: string;
  }> {
    if (!ensureAuthorized()) {
      return { ok: false, error: "Desbloqueie a estante para sincronizar." };
    }

    try {
      const res = await fetch("/api/psn/sync", { method: "POST" });
      if (res.status === 401) {
        setAuthenticated(false);
        setAuthModalOpen(true);
        return { ok: false, error: "Autenticação necessária." };
      }
      const data = (await res.json().catch(() => ({}))) as {
        library?: LibraryData;
        summary?: PsnSyncSummary;
        error?: string;
      };
      if (!res.ok || !data.library) {
        return {
          ok: false,
          error: data.error ?? "Erro ao sincronizar com a PSN.",
        };
      }
      setLibrary(data.library);
      notify(
        `PSN sincronizada: ${data.summary?.added ?? 0} novos, ${
          data.summary?.updated ?? 0
        } atualizados.`
      );
      return { ok: true, summary: data.summary };
    } catch {
      return { ok: false, error: "Erro de rede ao conectar com a API da PSN." };
    }
  }

  async function handleBulkAction(
    action: BulkAction,
    ids: string[]
  ): Promise<boolean> {
    if (!ensureAuthorized()) return false;

    try {
      const res = await fetch("/api/games/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ids }),
      });

      if (res.status === 401) {
        setAuthenticated(false);
        setAuthModalOpen(true);
        return false;
      }

      const data = (await res.json().catch(() => ({}))) as {
        library?: LibraryData;
        affected?: number;
        error?: string;
      };

      if (!res.ok || !data.library) {
        notify(data.error ?? "Erro na ação em massa.", "error");
        return false;
      }

      setLibrary(data.library);
      const n = data.affected ?? ids.length;
      if (action === "hide") {
        notify(`${n} ${n === 1 ? "jogo ocultado" : "jogos ocultados"} da estante.`);
      } else if (action === "delete") {
        notify(`${n} ${n === 1 ? "jogo removido e bloqueado" : "jogos removidos e bloqueados"}.`);
      } else if (action === "mark_completed") {
        notify(`${n} ${n === 1 ? "jogo marcado" : "jogos marcados"} como Zerado!`);
      }
      return true;
    } catch {
      notify("Erro de conexão ao executar ação em massa.", "error");
      return false;
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
    notify("Edição bloqueada.");
  }

  return (
    <div className="min-h-screen bg-[#FAF8FF] pb-16">
      <Header
        passwordRequired={passwordRequired}
        authenticated={authenticated}
        onOpenDraw={() => setDrawState({ open: true, mode: "new" })}
        onOpenAdd={() => {
          if (ensureAuthorized()) setAddModalOpen(true);
        }}
        onOpenPsnSync={() => {
          if (ensureAuthorized()) setPsnModalOpen(true);
        }}
        onOpenSheetCleanup={() => {
          if (ensureAuthorized()) setSheetModalOpen(true);
        }}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        <DrawBanner
          totalGames={visibleGames.length}
          pendingCount={pendingCount}
          completedCount={completedCount}
          newGameEligibleCount={newGamePool.length}
          currentSelectionCount={filteredGames.length}
          lastPsnSyncAt={library.lastPsnSyncAt}
          playerProfile={library.playerProfile}
          onDrawNewGame={() => setDrawState({ open: true, mode: "new" })}
          onDrawFromSelection={() =>
            setDrawState({ open: true, mode: "selection" })
          }
        />

        <FilterBar
          filters={filters}
          availablePlatforms={availablePlatforms}
          totalMatched={filteredGames.length}
          hiddenCount={hiddenCount}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onChange={setFilters}
        />

        {library.games.length === 0 ? (
          <section className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#D6C9F5] bg-white px-6 py-16 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#F3EEFF] text-violet-700">
              <Gamepad2 className="h-8 w-8" />
            </span>
            <h2 className="mt-4 text-lg font-extrabold text-[#1E182E]">
              Sua estante ainda está vazia
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-[#5F5675]">
              Comece adicionando seus jogos pelo nome ou importe sua biblioteca
              digital e histórico direto da PlayStation Network.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (ensureAuthorized()) setAddModalOpen(true);
                }}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#7C3AED] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#6D28D9]"
              >
                <Plus className="h-4 w-4" />
                Adicionar primeiro jogo
              </button>
              <button
                type="button"
                onClick={() => {
                  if (ensureAuthorized()) setPsnModalOpen(true);
                }}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#DDD3F5] bg-[#FAF8FF] px-5 text-sm font-semibold text-violet-700 hover:bg-[#F3EEFF]"
              >
                <RefreshCw className="h-4 w-4" />
                Sincronizar PSN
              </button>
            </div>
          </section>
        ) : filteredGames.length === 0 ? (
          <section className="rounded-3xl border border-[#EAE4F7] bg-white px-6 py-12 text-center">
            <p className="text-base font-bold text-[#1E182E]">
              Nenhum jogo encontrado com esses filtros
            </p>
            <p className="mt-1 text-sm text-[#5F5675]">
              Tente limpar a busca ou escolher outra plataforma/status.
            </p>
          </section>
        ) : viewMode === "cards" ? (
          <section
            aria-label="Coleção de cards colecionáveis"
            className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {filteredGames.map((game, idx) => (
              <CollectibleCard
                key={game.id}
                game={game}
                serialNumber={idx + 1}
                playerName={library.playerProfile?.onlineId}
                onSelect={(g) => setSelectedGameId(g.id)}
                onNotify={notify}
              />
            ))}
          </section>
        ) : (
          <section
            aria-label="Coleção de capas"
            className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
          >
            {filteredGames.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                onSelect={(g) => setSelectedGameId(g.id)}
              />
            ))}
          </section>
        )}
      </main>

      <GameDetailDrawer
        game={selectedGame}
        allGames={library.games}
        onClose={() => setSelectedGameId(null)}
        onPatch={handlePatchGame}
        onDelete={handleDeleteGame}
      />

      <AddGameModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSubmit={handleAddGame}
      />

      <DrawModal
        open={drawState.open}
        initialMode={drawState.mode}
        newGamePool={newGamePool}
        selectionPool={filteredGames}
        onClose={() => setDrawState((s) => ({ ...s, open: false }))}
        onOpenGame={(g) => setSelectedGameId(g.id)}
      />

      <PsnSyncModal
        open={psnModalOpen}
        lastPsnSyncAt={library.lastPsnSyncAt}
        onClose={() => setPsnModalOpen(false)}
        onSync={handlePsnSync}
      />

      <SheetCleanupModal
        open={sheetModalOpen}
        games={library.games}
        onClose={() => setSheetModalOpen(false)}
        onBulkAction={handleBulkAction}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          setAuthenticated(true);
          setAuthModalOpen(false);
          notify("Edição desbloqueada!");
        }}
      />

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 rounded-2xl px-4 py-3 text-sm font-semibold shadow-lg ${
            toast.tone === "error"
              ? "bg-rose-600 text-white"
              : "bg-[#1E182E] text-white"
          }`}
        >
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
