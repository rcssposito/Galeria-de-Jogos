"use client";

import { ArrowUpDown, LayoutGrid, Search, Sparkles, X } from "lucide-react";
import type { FilterState, Platform, SortOption, StatusFilter } from "@/lib/types";

interface FilterBarProps {
  filters: FilterState;
  availablePlatforms: Platform[];
  totalMatched: number;
  hiddenCount: number;
  viewMode: "shelf" | "cards";
  onViewModeChange: (mode: "shelf" | "cards") => void;
  onChange: (next: FilterState) => void;
}

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "pending", label: "Pendentes" },
  { value: "completed", label: "Zerados" },
  { value: "unstarted", label: "Nunca iniciados" },
  { value: "platinum", label: "Platinados" },
  { value: "unavailable", label: "Indisponíveis" },
];

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: "alpha", label: "Ordem A–Z" },
  { value: "rating", label: "Melhor nota" },
  { value: "recent", label: "Mais recentes" },
  { value: "playtime", label: "Mais jogados" },
  { value: "trophies", label: "Troféus (%)" },
];

export function FilterBar({
  filters,
  availablePlatforms,
  totalMatched,
  hiddenCount,
  viewMode,
  onViewModeChange,
  onChange,
}: FilterBarProps) {
  const platformChoices: Array<"all" | Platform> = [
    "all",
    ...availablePlatforms,
  ];

  const hasActiveFilters =
    filters.search.trim() !== "" ||
    filters.status !== "all" ||
    filters.platform !== "all";

  return (
    <div className="space-y-3 rounded-2xl border border-[#EAE4F7] bg-white p-4 shadow-sm shadow-violet-950/[0.02]">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F5675]" />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Buscar título ou anotação..."
            aria-label="Buscar título na estante"
            className="h-11 w-full rounded-xl border border-[#EAE4F7] bg-[#FAF8FF] pl-10 pr-9 text-sm text-[#1E182E] placeholder:text-[#8E84A6] focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-200"
          />
          {filters.search ? (
            <button
              type="button"
              onClick={() => onChange({ ...filters, search: "" })}
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#5F5675] hover:bg-violet-100 hover:text-violet-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Modo de visualização"
            className="inline-flex h-11 items-center rounded-xl border border-[#EAE4F7] bg-[#FAF8FF] p-1"
          >
            <button
              type="button"
              onClick={() => onViewModeChange("shelf")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all ${
                viewMode === "shelf"
                  ? "bg-white text-[#1E182E] shadow-sm ring-1 ring-[#EAE4F7]"
                  : "text-[#5F5675] hover:text-violet-700"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Estante</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("cards")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all ${
                viewMode === "cards"
                  ? "bg-[#7C3AED] text-white shadow-sm"
                  : "text-[#5F5675] hover:text-violet-700"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Cards</span>
            </button>
          </div>

          <div className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#5F5675]" />
            <select
              value={filters.sort}
              onChange={(e) =>
                onChange({ ...filters, sort: e.target.value as SortOption })
              }
              aria-label="Ordenar jogos"
              className="h-11 rounded-xl border border-[#EAE4F7] bg-[#FAF8FF] pl-9 pr-8 text-sm font-medium text-[#1E182E] focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-200"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...filters,
                  search: "",
                  status: "all",
                  platform: "all",
                })
              }
              className="h-11 rounded-xl border border-[#EAE4F7] px-3 text-xs font-semibold text-violet-700 transition-colors hover:bg-[#F3EEFF]"
            >
              Limpar
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_OPTIONS.map((opt) => {
            const active = filters.status === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ ...filters, status: opt.value })}
                className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  active
                    ? "bg-[#7C3AED] text-white shadow-sm shadow-violet-500/20"
                    : "bg-[#FAF8FF] text-[#5F5675] ring-1 ring-[#EAE4F7] hover:bg-[#F3EEFF] hover:text-violet-700"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
          {hiddenCount > 0 || filters.status === "hidden" ? (
            <button
              type="button"
              onClick={() => onChange({ ...filters, status: "hidden" })}
              className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                filters.status === "hidden"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "bg-[#FAF8FF] text-[#5F5675] ring-1 ring-[#EAE4F7] hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              Ocultos ({hiddenCount})
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {platformChoices.map((plat) => {
            const active = filters.platform === plat;
            return (
              <button
                key={plat}
                type="button"
                onClick={() => onChange({ ...filters, platform: plat })}
                className={`min-h-[34px] rounded-full px-3 py-1 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  active
                    ? "bg-[#EDE9FE] text-violet-800 ring-1 ring-violet-400"
                    : "bg-white text-[#5F5675] ring-1 ring-[#EAE4F7] hover:bg-[#FAF8FF] hover:text-violet-700"
                }`}
              >
                {plat === "all" ? "Todas plataformas" : plat}
              </button>
            );
          })}

          <span className="ml-1 text-xs font-medium text-[#8E84A6]">
            ({totalMatched})
          </span>
        </div>
      </div>
    </div>
  );
}
