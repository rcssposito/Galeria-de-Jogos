"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  GitMerge,
  Image as ImageIcon,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import {
  formatPlaytime,
  getGamePlatforms,
  getGameTrophySummary,
  hasGameStarted,
  isGameAvailable,
  normalizeGameTitle,
} from "@/lib/game-helpers";
import type { GameEdition, GameEntry, OwnershipType, Platform } from "@/lib/types";
import { GameCover } from "./GameCover";
import { TrophyIcon } from "./TrophyIcon";

interface CoverOption {
  title: string;
  coverUrl: string;
  fallbackUrl?: string;
}

interface GameDetailDrawerProps {
  game: GameEntry | null;
  allGames: GameEntry[];
  onClose: () => void;
  onPatch: (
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
  ) => Promise<boolean>;
  onDelete: (gameId: string) => Promise<boolean>;
}

const PLATFORMS: Platform[] = ["PS5", "PS4", "PS3", "PS Vita", "PS2", "PS1", "Outro"];

const OWNERSHIP_LABELS: Record<OwnershipType, string> = {
  digital: "Digital",
  fisico: "Mídia física",
  ps_plus: "PS Plus",
  manual: "Manual",
};

export function GameDetailDrawer({
  game,
  allGames,
  onClose,
  onPatch,
  onDelete,
}: GameDetailDrawerProps) {
  const [notes, setNotes] = useState("");
  const [notesDirty, setNotesDirty] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);

  const [renaming, setRenaming] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const [savingTitle, setSavingTitle] = useState(false);

  const [editingCover, setEditingCover] = useState(false);
  const [coverInput, setCoverInput] = useState("");
  const [coverOptions, setCoverOptions] = useState<CoverOption[]>([]);
  const [searchingCover, setSearchingCover] = useState(false);

  const [addingEdition, setAddingEdition] = useState(false);
  const [newPlat, setNewPlat] = useState<Platform>("PS5");
  const [newOwnership, setNewOwnership] = useState<OwnershipType>("fisico");

  const [mergeSearch, setMergeSearch] = useState("");
  const [mergingId, setMergingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (game) {
      setNotes(game.notes ?? "");
      setNotesDirty(false);
      setTitleInput(game.title);
      setRenaming(false);
      setCoverInput(game.coverUrl ?? "");
      setEditingCover(false);
      setCoverOptions([]);
      setAddingEdition(false);
      setMergeSearch("");
      setMergingId(null);
      setConfirmDelete(false);
    }
  }, [game]);

  useEffect(() => {
    if (!game) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [game, onClose]);

  if (!game) return null;

  const currentGame = game;
  const platforms = getGamePlatforms(currentGame);
  const available = isGameAvailable(currentGame);
  const started = hasGameStarted(currentGame);
  const trophies = getGameTrophySummary(currentGame);
  const otherGames = allGames
    .filter((g) => g.id !== currentGame.id && !g.hidden)
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));

  const mergeQuery = normalizeGameTitle(mergeSearch);
  const rawMergeQuery = mergeSearch.trim().toLowerCase();
  const currentTokens = normalizeGameTitle(currentGame.title)
    .split(" ")
    .filter((t) => t.length >= 4);

  const mergeCandidates = rawMergeQuery
    ? otherGames
        .filter(
          (g) =>
            g.title.toLowerCase().includes(rawMergeQuery) ||
            (mergeQuery.length > 0 && g.normalizedTitle.includes(mergeQuery))
        )
        .slice(0, 8)
    : otherGames
        .filter((g) =>
          currentTokens.some((tok) => g.normalizedTitle.includes(tok))
        )
        .slice(0, 4);

  async function handleSaveNotes() {
    setSavingNotes(true);
    const ok = await onPatch(currentGame.id, { notes });
    setSavingNotes(false);
    if (ok) setNotesDirty(false);
  }

  async function handleSearchCovers() {
    setSearchingCover(true);
    try {
      const res = await fetch(
        `/api/covers/search?q=${encodeURIComponent(currentGame.title)}`
      );
      const data = (await res.json()) as { results?: CoverOption[] };
      setCoverOptions(data.results ?? []);
    } finally {
      setSearchingCover(false);
    }
  }

  async function handleApplyCover(url: string) {
    setCoverInput(url);
    const ok = await onPatch(currentGame.id, { coverUrl: url || null });
    if (ok) setEditingCover(false);
  }

  async function handleToggleEditionAvailable(editionId: string) {
    const nextEditions = currentGame.editions.map((ed) =>
      ed.id === editionId ? { ...ed, available: !ed.available } : ed
    );
    await onPatch(currentGame.id, { editions: nextEditions });
  }

  async function handleRemoveEdition(editionId: string) {
    if (currentGame.editions.length <= 1) return;
    const nextEditions = currentGame.editions.filter(
      (ed) => ed.id !== editionId
    );
    await onPatch(currentGame.id, { editions: nextEditions });
  }

  async function handleAddEdition() {
    const nextEdition: GameEdition = {
      id: crypto.randomUUID(),
      platform: newPlat,
      ownership: newOwnership,
      available: true,
      source: "manual",
      hasStarted: false,
    };
    const ok = await onPatch(currentGame.id, {
      editions: [...currentGame.editions, nextEdition],
    });
    if (ok) setAddingEdition(false);
  }

  async function handleMerge(sourceId: string) {
    if (!sourceId || mergingId) return;
    setMergingId(sourceId);
    const ok = await onPatch(currentGame.id, { mergeFromId: sourceId });
    setMergingId(null);
    if (ok) setMergeSearch("");
  }

  async function handleSaveTitle(e?: React.FormEvent) {
    e?.preventDefault();
    const trimmed = titleInput.trim();
    if (!trimmed || trimmed === currentGame.title) {
      setTitleInput(currentGame.title);
      setRenaming(false);
      return;
    }
    setSavingTitle(true);
    const ok = await onPatch(currentGame.id, { title: trimmed });
    setSavingTitle(false);
    if (ok) setRenaming(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1E182E]/40 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Detalhes de ${currentGame.title}`}
    >
      <aside className="flex h-full w-full max-w-lg flex-col overflow-hidden border-l border-[#EAE4F7] bg-white shadow-2xl">
        {/* Top bar */}
        <div className="flex items-start justify-between gap-3 border-b border-[#EAE4F7] px-6 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {platforms.map((p) => (
                <span
                  key={p}
                  className="rounded-md bg-[#F3EEFF] px-2 py-0.5 text-[11px] font-bold text-violet-700"
                >
                  {p}
                </span>
              ))}
              {currentGame.hidden ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-white">
                  <EyeOff className="h-3 w-3" />
                  Oculto
                </span>
              ) : null}
              {!available ? (
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-600">
                  Indisponível
                </span>
              ) : null}
            </div>
            {renaming ? (
              <form
                onSubmit={handleSaveTitle}
                className="mt-1.5 flex items-center gap-1.5"
              >
                <input
                  type="text"
                  autoFocus
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.stopPropagation();
                      setTitleInput(currentGame.title);
                      setRenaming(false);
                    }
                  }}
                  aria-label="Novo nome do jogo"
                  className="h-9 min-w-0 flex-1 rounded-xl border border-violet-300 bg-[#FAF8FF] px-3 text-sm font-bold text-[#1E182E] focus:border-violet-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={savingTitle}
                  aria-label="Salvar novo nome"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#7C3AED] text-white hover:bg-[#6D28D9] disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTitleInput(currentGame.title);
                    setRenaming(false);
                  }}
                  aria-label="Cancelar renomeação"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#EAE4F7] text-[#5F5675] hover:bg-[#FAF8FF]"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="mt-1 flex items-center gap-2">
                <h2 className="truncate text-lg font-extrabold text-[#1E182E]">
                  {currentGame.title}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setTitleInput(currentGame.title);
                    setRenaming(true);
                  }}
                  title="Renomear jogo"
                  aria-label="Renomear jogo"
                  className="shrink-0 rounded-lg p-1 text-[#8E84A6] transition-colors hover:bg-[#F3EEFF] hover:text-violet-700"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar ficha"
            className="rounded-xl p-2 text-[#5F5675] hover:bg-[#FAF8FF] hover:text-[#1E182E]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Cover + Status + Rating */}
          <div className="flex gap-5">
            <div className="w-32 shrink-0 space-y-2">
              <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-[#EAE4F7] bg-[#F3EEFF] shadow-sm">
                <GameCover
                  title={currentGame.title}
                  coverUrl={currentGame.coverUrl}
                />
              </div>
              <button
                type="button"
                onClick={() => setEditingCover((v) => !v)}
                className="flex w-full items-center justify-center gap-1 rounded-xl border border-[#EAE4F7] bg-[#FAF8FF] py-1.5 text-[11px] font-semibold text-violet-700 hover:bg-[#F3EEFF]"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Trocar capa
              </button>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-4">
              {/* Manual Completed Toggle */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#5F5675]">
                  Status na estante (controle manual)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onPatch(currentGame.id, {
                      completed: !currentGame.completed,
                    })
                  }
                  className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-all ${
                    currentGame.completed
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                      : "border-[#DDD3F5] bg-[#FAF8FF] text-[#1E182E] hover:border-violet-400"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={`h-5 w-5 ${
                        currentGame.completed
                          ? "text-emerald-600"
                          : "text-[#8E84A6]"
                      }`}
                    />
                    <div>
                      <div className="text-sm font-bold">
                        {currentGame.completed ? "Zerado" : "Pendente"}
                      </div>
                      <div className="text-[11px] opacity-75">
                        {currentGame.completed
                          ? "Clique para voltar a pendente"
                          : started
                          ? "Iniciado na PSN, ainda pendente"
                          : "Nunca iniciado"}
                      </div>
                    </div>
                  </div>
                </button>
              </div>

              {/* Rating */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#5F5675]">
                  Sua nota
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (currentGame.rating ?? 0) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          onPatch(currentGame.id, {
                            rating: currentGame.rating === star ? null : star,
                          })
                        }
                        aria-label={`Avaliar com ${star} estrelas`}
                        className="rounded-lg p-1 transition-transform hover:scale-110"
                      >
                        <Star
                          className={`h-6 w-6 ${
                            active
                              ? "fill-amber-400 text-amber-500"
                              : "text-[#D4CBE8]"
                          }`}
                        />
                      </button>
                    );
                  })}
                  {currentGame.rating ? (
                    <span className="ml-2 text-xs font-bold text-[#5F5675]">
                      {currentGame.rating}/5
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {/* Cover editor */}
          {editingCover ? (
            <div className="space-y-3 rounded-2xl border border-[#EAE4F7] bg-[#FAF8FF] p-4">
              <div className="flex gap-2">
                <input
                  type="url"
                  value={coverInput}
                  onChange={(e) => setCoverInput(e.target.value)}
                  placeholder="Cole a URL da capa..."
                  className="h-10 flex-1 rounded-xl border border-[#EAE4F7] bg-white px-3 text-xs text-[#1E182E] focus:border-violet-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleApplyCover(coverInput)}
                  className="h-10 rounded-xl bg-[#7C3AED] px-3.5 text-xs font-semibold text-white hover:bg-[#6D28D9]"
                >
                  Salvar
                </button>
                <button
                  type="button"
                  onClick={handleSearchCovers}
                  disabled={searchingCover}
                  className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#DDD3F5] bg-white px-3 text-xs font-semibold text-violet-700 hover:bg-[#F3EEFF]"
                >
                  {searchingCover ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                  Buscar
                </button>
              </div>

              {coverOptions.length > 0 ? (
                <div className="grid grid-cols-4 gap-2">
                  {coverOptions.map((opt) => (
                    <button
                      key={opt.coverUrl}
                      type="button"
                      onClick={() => handleApplyCover(opt.coverUrl)}
                      className="aspect-[3/4] overflow-hidden rounded-xl border border-[#EAE4F7] hover:border-violet-500"
                    >
                      <img
                        src={opt.coverUrl}
                        alt={opt.title}
                        onError={(e) => {
                          if (
                            opt.fallbackUrl &&
                            e.currentTarget.src !== opt.fallbackUrl
                          ) {
                            e.currentTarget.src = opt.fallbackUrl;
                          }
                        }}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Trophies */}
          {trophies ? (
            <div className="space-y-2.5 rounded-2xl border border-[#EAE4F7] bg-[#FAF8FF] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#1E182E]">
                  <Trophy className="h-4 w-4 text-violet-600" />
                  Troféus PSN ({trophies.earnedTotal}/{trophies.definedTotal})
                </span>
                <span className="font-extrabold text-violet-700">
                  {trophies.progress}%
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-[#EAE4F7]">
                <div
                  className={`h-full rounded-full ${
                    trophies.hasPlatinum
                      ? "bg-gradient-to-r from-cyan-400 via-violet-500 to-fuchsia-500"
                      : "bg-[#7C3AED]"
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, trophies.progress))}%` }}
                />
              </div>

              <div className="grid grid-cols-4 gap-2 pt-0.5 text-center text-[11px]">
                <div className="rounded-xl bg-white px-2 py-2 ring-1 ring-[#EAE4F7]">
                  <TrophyIcon grade="platinum" className="mx-auto mb-1 h-7 w-7" />
                  <div className="font-extrabold text-violet-700">
                    {trophies.earned.platinum}/{trophies.defined.platinum}
                  </div>
                  <div className="text-[10px] text-[#5F5675]">Platina</div>
                </div>
                <div className="rounded-xl bg-white px-2 py-2 ring-1 ring-[#EAE4F7]">
                  <TrophyIcon grade="gold" className="mx-auto mb-1 h-7 w-7" />
                  <div className="font-extrabold text-amber-600">
                    {trophies.earned.gold}/{trophies.defined.gold}
                  </div>
                  <div className="text-[10px] text-[#5F5675]">Ouro</div>
                </div>
                <div className="rounded-xl bg-white px-2 py-2 ring-1 ring-[#EAE4F7]">
                  <TrophyIcon grade="silver" className="mx-auto mb-1 h-7 w-7" />
                  <div className="font-extrabold text-slate-600">
                    {trophies.earned.silver}/{trophies.defined.silver}
                  </div>
                  <div className="text-[10px] text-[#5F5675]">Prata</div>
                </div>
                <div className="rounded-xl bg-white px-2 py-2 ring-1 ring-[#EAE4F7]">
                  <TrophyIcon grade="bronze" className="mx-auto mb-1 h-7 w-7" />
                  <div className="font-extrabold text-amber-800">
                    {trophies.earned.bronze}/{trophies.defined.bronze}
                  </div>
                  <div className="text-[10px] text-[#5F5675]">Bronze</div>
                </div>
              </div>
            </div>
          ) : null}

          {/* Notes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="drawer-notes"
                className="text-xs font-semibold text-[#5F5675]"
              >
                Suas anotações
              </label>
              {notesDirty ? (
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  disabled={savingNotes}
                  className="rounded-lg bg-[#7C3AED] px-3 py-1 text-xs font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-50"
                >
                  {savingNotes ? "Salvando..." : "Salvar anotação"}
                </button>
              ) : null}
            </div>
            <textarea
              id="drawer-notes"
              rows={4}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setNotesDirty(true);
              }}
              placeholder="O que achou do jogo, onde parou, dicas..."
              className="w-full rounded-2xl border border-[#EAE4F7] bg-[#FAF8FF] p-3.5 text-sm text-[#1E182E] focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-200"
            />
          </div>

          {/* Editions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5F5675]">
                <Layers className="h-4 w-4 text-violet-600" />
                <span>Edições vinculadas ({currentGame.editions.length})</span>
              </div>

              <button
                type="button"
                onClick={() => setAddingEdition((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#F3EEFF] px-2.5 py-1 text-xs font-semibold text-violet-700 hover:bg-[#E8DFFE]"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar edição
              </button>
            </div>

            {addingEdition ? (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#EAE4F7] bg-[#FAF8FF] p-3">
                <select
                  value={newPlat}
                  onChange={(e) => setNewPlat(e.target.value as Platform)}
                  className="h-9 rounded-xl border border-[#EAE4F7] bg-white px-2.5 text-xs font-semibold"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <select
                  value={newOwnership}
                  onChange={(e) =>
                    setNewOwnership(e.target.value as OwnershipType)
                  }
                  className="h-9 rounded-xl border border-[#EAE4F7] bg-white px-2.5 text-xs font-semibold"
                >
                  <option value="digital">Digital</option>
                  <option value="fisico">Mídia física</option>
                  <option value="ps_plus">PS Plus</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddEdition}
                  className="h-9 rounded-xl bg-[#7C3AED] px-3 text-xs font-semibold text-white hover:bg-[#6D28D9]"
                >
                  Vincular
                </button>
              </div>
            ) : null}

            <div className="space-y-2">
              {currentGame.editions.map((ed) => (
                <div
                  key={ed.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#EAE4F7] bg-[#FAF8FF] px-3.5 py-2.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-[#1E182E] ring-1 ring-[#EAE4F7]">
                        {ed.platform}
                      </span>
                      <span className="text-xs font-semibold text-[#5F5675]">
                        {OWNERSHIP_LABELS[ed.ownership]}
                      </span>
                      <span className="text-[11px] text-[#8E84A6]">
                        • {ed.source === "psn" ? "PSN" : "Manual"}
                      </span>
                    </div>
                    {ed.editionName && ed.editionName !== currentGame.title ? (
                      <div className="truncate text-[11px] font-medium text-[#5F5675]">
                        {ed.editionName}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5F5675]">
                      {ed.hasStarted || (ed.playDurationMinutes ?? 0) > 0 ? (
                        <span className="inline-flex items-center gap-1 font-medium text-violet-700">
                          <Clock className="h-3 w-3" />
                          Iniciado{" "}
                          {ed.playDurationMinutes
                            ? `(${formatPlaytime(ed.playDurationMinutes)})`
                            : ""}
                        </span>
                      ) : (
                        <span>Nunca iniciado</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleEditionAvailable(ed.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        ed.available
                          ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                          : "bg-zinc-200 text-zinc-700 hover:bg-zinc-300"
                      }`}
                    >
                      {ed.available ? "Disponível" : "Indisponível"}
                    </button>
                    {currentGame.editions.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => handleRemoveEdition(ed.id)}
                        title="Remover esta edição (na próxima sync da PSN ela volta como ficha separada)"
                        aria-label="Remover edição"
                        className="rounded-lg p-1 text-[#8E84A6] hover:bg-rose-50 hover:text-rose-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#8E84A6]">
              Todas as edições nesta ficha contam como 1 único jogo no sorteio.
            </p>
          </div>

          {/* Merge with another entry */}
          {otherGames.length > 0 ? (
            <div className="space-y-2.5 rounded-2xl border border-[#EAE4F7] bg-[#FAF8FF] p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#5F5675]">
                <span className="inline-flex items-center gap-1.5">
                  <GitMerge className="h-3.5 w-3.5 text-violet-600" />
                  <span>Unificar com outro jogo duplicado</span>
                </span>
                {!rawMergeQuery && mergeCandidates.length > 0 ? (
                  <span className="text-[10px] font-bold text-violet-700">
                    Sugestões
                  </span>
                ) : null}
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E84A6]" />
                <input
                  type="search"
                  value={mergeSearch}
                  onChange={(e) => setMergeSearch(e.target.value)}
                  placeholder="Buscar jogo visível para absorver nesta ficha..."
                  aria-label="Buscar jogo para mesclar"
                  className="h-9 w-full rounded-xl border border-[#EAE4F7] bg-white pl-8 pr-3 text-xs text-[#1E182E] placeholder:text-[#8E84A6] focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                />
              </div>

              {mergeCandidates.length > 0 ? (
                <div className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5">
                  {mergeCandidates.map((candidate) => {
                    const candidatePlatforms = getGamePlatforms(candidate);
                    return (
                      <div
                        key={candidate.id}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-[#EAE4F7] bg-white p-2"
                      >
                        <div className="h-10 w-8 shrink-0 overflow-hidden rounded-lg border border-[#EAE4F7] bg-[#F3EEFF]">
                          <GameCover
                            title={candidate.title}
                            coverUrl={candidate.coverUrl}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-[#1E182E]">
                            {candidate.title}
                          </div>
                          <div className="mt-0.5 flex flex-wrap gap-1">
                            {candidatePlatforms.map((p) => (
                              <span
                                key={p}
                                className="rounded bg-[#F3EEFF] px-1.5 py-px text-[9px] font-bold text-violet-800"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={mergingId === candidate.id}
                          onClick={() => handleMerge(candidate.id)}
                          className="h-8 shrink-0 rounded-lg border border-[#DDD3F5] bg-[#F3EEFF] px-2.5 text-[11px] font-bold text-violet-700 hover:bg-[#E8DFFE] disabled:opacity-50"
                        >
                          {mergingId === candidate.id ? "Unindo..." : "Mesclar"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : rawMergeQuery ? (
                <p className="text-[11px] text-[#8E84A6]">
                  Nenhum jogo visível encontrado para &ldquo;{mergeSearch}&rdquo;.
                </p>
              ) : (
                <p className="text-[11px] text-[#8E84A6]">
                  Digite o nome de outro título visível da estante para unir suas edições.
                </p>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer hide & delete */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE4F7] bg-[#FAF8FF] px-6 py-3.5">
          {confirmDelete ? (
            <div className="flex w-full items-center justify-between gap-2">
              <span className="text-xs font-semibold text-rose-700">
                Remover da estante?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-xl border border-[#EAE4F7] bg-white px-3 py-1.5 text-xs font-semibold text-[#5F5675]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(currentGame.id)}
                  className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Confirmar remoção
                </button>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() =>
                  onPatch(currentGame.id, { hidden: !currentGame.hidden })
                }
                title="Jogos ocultos somem da estante e do sorteio e permanecem ocultos após sincronizar a PSN"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE4F7] bg-white px-3 py-1.5 text-xs font-semibold text-[#5F5675] transition-colors hover:border-violet-300 hover:text-violet-700"
              >
                {currentGame.hidden ? (
                  <>
                    <Eye className="h-3.5 w-3.5 text-violet-600" />
                    Mostrar na estante
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    Ocultar jogo
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remover da estante
              </button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
