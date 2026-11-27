"use client";

import { useEffect, useState } from "react";
import { Image as ImageIcon, Loader2, Search, Star, X } from "lucide-react";
import type { OwnershipType, Platform } from "@/lib/types";
import { GameCover } from "./GameCover";

interface CoverOption {
  title: string;
  coverUrl: string;
  fallbackUrl?: string;
  source: string;
}

export interface AddGamePayload {
  title: string;
  coverUrl?: string;
  platforms: Platform[];
  ownership: OwnershipType;
  available: boolean;
  completed: boolean;
  rating: number | null;
  notes: string;
}

interface AddGameModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: AddGamePayload) => Promise<boolean>;
}

const PLATFORMS: Platform[] = ["PS5", "PS4", "PS3", "PS Vita", "PS2", "PS1", "Outro"];

const OWNERSHIP_OPTIONS: Array<{ value: OwnershipType; label: string }> = [
  { value: "digital", label: "Digital" },
  { value: "fisico", label: "Mídia física" },
  { value: "ps_plus", label: "PS Plus" },
];

export function AddGameModal({ open, onClose, onSubmit }: AddGameModalProps) {
  const [title, setTitle] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [platforms, setPlatforms] = useState<Platform[]>(["PS5"]);
  const [ownership, setOwnership] = useState<OwnershipType>("digital");
  const [available, setAvailable] = useState(true);
  const [completed, setCompleted] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [coverOptions, setCoverOptions] = useState<CoverOption[]>([]);
  const [searchingCover, setSearchingCover] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  function togglePlatform(plat: Platform) {
    setPlatforms((prev) => {
      if (prev.includes(plat)) {
        return prev.length > 1 ? prev.filter((p) => p !== plat) : prev;
      }
      return [...prev, plat];
    });
  }

  async function handleSearchCovers() {
    const q = title.trim();
    if (q.length < 2) {
      setError("Digite pelo menos 2 letras do nome do jogo para buscar a capa.");
      return;
    }
    setError(null);
    setSearchingCover(true);
    try {
      const res = await fetch(
        `/api/covers/search?q=${encodeURIComponent(q)}`
      );
      const data = (await res.json()) as { results?: CoverOption[] };
      setCoverOptions(data.results ?? []);
      if ((data.results ?? []).length === 0) {
        setError("Nenhuma capa encontrada automaticamente. Você pode colar uma URL manual.");
      }
    } catch {
      setError("Não foi possível buscar capas agora.");
    } finally {
      setSearchingCover(false);
    }
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Informe o nome do jogo.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const ok = await onSubmit({
        title: title.trim(),
        coverUrl: coverUrl.trim() || undefined,
        platforms,
        ownership,
        available,
        completed,
        rating,
        notes: notes.trim(),
      });
      if (ok) {
        setTitle("");
        setCoverUrl("");
        setPlatforms(["PS5"]);
        setOwnership("digital");
        setAvailable(true);
        setCompleted(false);
        setRating(null);
        setNotes("");
        setCoverOptions([]);
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E182E]/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Adicionar jogo à estante"
    >
      <div className="animate-float-in flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#EAE4F7] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EAE4F7] px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-[#1E182E]">
              Adicionar jogo
            </h2>
            <p className="text-xs text-[#5F5675]">
              Cadastre manualmente e vincule as edições que você possui
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-xl p-2 text-[#5F5675] hover:bg-[#FAF8FF] hover:text-[#1E182E]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleFormSubmit}
          className="flex-1 space-y-5 overflow-y-auto p-6"
        >
          <div className="grid gap-5 sm:grid-cols-[136px_1fr]">
            <div className="mx-auto w-32 sm:mx-0 sm:w-full">
              <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-[#EAE4F7] bg-[#F3EEFF] shadow-sm">
                <GameCover title={title || "Novo Jogo"} coverUrl={coverUrl} />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="add-game-title"
                  className="mb-1.5 block text-xs font-semibold text-[#1E182E]"
                >
                  Nome do jogo
                </label>
                <div className="flex gap-2">
                  <input
                    id="add-game-title"
                    type="text"
                    required
                    autoFocus
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Astro Bot, Returnal, Bloodborne..."
                    className="h-11 flex-1 rounded-xl border border-[#EAE4F7] bg-[#FAF8FF] px-3.5 text-sm text-[#1E182E] focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-200"
                  />
                  <button
                    type="button"
                    onClick={handleSearchCovers}
                    disabled={searchingCover}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#DDD3F5] bg-[#F3EEFF] px-3.5 text-xs font-semibold text-violet-700 hover:bg-[#E8DFFE] disabled:opacity-50"
                  >
                    {searchingCover ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    <span>Buscar capa</span>
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="add-game-cover"
                  className="mb-1.5 block text-xs font-semibold text-[#1E182E]"
                >
                  URL da capa (opcional)
                </label>
                <div className="relative">
                  <ImageIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E84A6]" />
                  <input
                    id="add-game-cover"
                    type="url"
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-10 w-full rounded-xl border border-[#EAE4F7] bg-[#FAF8FF] pl-9 pr-3 text-xs text-[#1E182E] focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-200"
                  />
                </div>
              </div>
            </div>
          </div>

          {coverOptions.length > 0 ? (
            <div className="space-y-2 rounded-2xl border border-[#EAE4F7] bg-[#FAF8FF] p-3">
              <div className="text-xs font-semibold text-[#5F5675]">
                Capas encontradas — clique para escolher:
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {coverOptions.map((opt) => {
                  const selected = coverUrl === opt.coverUrl || coverUrl === opt.fallbackUrl;
                  return (
                    <button
                      key={opt.coverUrl}
                      type="button"
                      onClick={() => setCoverUrl(opt.coverUrl)}
                      title={opt.title}
                      className={`group relative aspect-[3/4] overflow-hidden rounded-xl border-2 transition-all ${
                        selected
                          ? "border-[#7C3AED] ring-2 ring-violet-300"
                          : "border-transparent hover:border-violet-300"
                      }`}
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
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#1E182E]">
              Plataformas que você possui (pode marcar mais de uma)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORMS.map((plat) => {
                const active = platforms.includes(plat);
                return (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => togglePlatform(plat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? "bg-[#7C3AED] text-white shadow-sm"
                        : "bg-[#FAF8FF] text-[#5F5675] ring-1 ring-[#EAE4F7] hover:bg-[#F3EEFF]"
                    }`}
                  >
                    {plat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="add-game-ownership"
                className="mb-1.5 block text-xs font-semibold text-[#1E182E]"
              >
                Formato / Licença
              </label>
              <select
                id="add-game-ownership"
                value={ownership}
                onChange={(e) => setOwnership(e.target.value as OwnershipType)}
                className="h-10 w-full rounded-xl border border-[#EAE4F7] bg-[#FAF8FF] px-3 text-sm text-[#1E182E] focus:border-violet-400 focus:bg-white focus:outline-none"
              >
                {OWNERSHIP_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-4 pb-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#1E182E]">
                <input
                  type="checkbox"
                  checked={available}
                  onChange={(e) => setAvailable(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#7C3AED]"
                />
                Disponível para jogar
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#1E182E]">
                <input
                  type="checkbox"
                  checked={completed}
                  onChange={(e) => setCompleted(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#7C3AED]"
                />
                Já zerei
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="mb-1 block text-xs font-semibold text-[#1E182E]">
                Sua nota (opcional)
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (rating ?? 0) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(rating === star ? null : star)}
                      aria-label={`Nota ${star}`}
                      className="rounded-lg p-1 hover:bg-[#FAF8FF]"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          active
                            ? "fill-amber-400 text-amber-500"
                            : "text-[#D4CBE8]"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="add-game-notes"
              className="mb-1.5 block text-xs font-semibold text-[#1E182E]"
            >
              Anotações
            </label>
            <textarea
              id="add-game-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Impressões, onde parou, por que quer jogar..."
              className="w-full rounded-xl border border-[#EAE4F7] bg-[#FAF8FF] p-3 text-sm text-[#1E182E] focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-200"
            />
          </div>

          {error ? (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-[#EAE4F7] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-[#EAE4F7] px-4 text-sm font-semibold text-[#5F5675] hover:bg-[#FAF8FF]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-xl bg-[#7C3AED] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#6D28D9] disabled:opacity-50"
            >
              {submitting ? "Salvando..." : "Salvar na estante"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
