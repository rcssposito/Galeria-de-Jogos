import type {
  FilterState,
  GameEdition,
  GameEntry,
  Platform,
} from "./types.ts";

const PLATFORM_ORDER: Platform[] = [
  "PS5",
  "PS4",
  "PS3",
  "PS Vita",
  "PS2",
  "PS1",
  "Outro",
];

/**
 * Normalizes a game title for matching and grouping editions (e.g. PS4 & PS5).
 * Strips accents, trademark symbols, platform suffixes, and extra whitespace.
 */
export function normalizeGameTitle(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[™®©]/g, "")
    .replace(/\b(ps4\s*&\s*ps5|ps5\s*&\s*ps4|ps4|ps5|playstation\s*[1-5]?)\b/gi, " ")
    .replace(/\b(standard|digital|deluxe|ultimate|complete|goty|game of the year)?\s*edition\b/gi, " ")
    .replace(/[:\-–—|/\\.,!?'"()[\]]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Parses an ISO-8601 duration string (e.g., "PT12H34M56S", "PT45M", "P1DT2H")
 * into rounded integer minutes.
 */
export function parseIsoDurationToMinutes(duration?: string): number {
  if (!duration || typeof duration !== "string") return 0;
  const match = duration.match(
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i
  );
  if (!match) return 0;

  const days = Number(match[1] ?? 0);
  const hours = Number(match[2] ?? 0);
  const minutes = Number(match[3] ?? 0);
  const seconds = Number(match[4] ?? 0);

  return Math.round(days * 24 * 60 + hours * 60 + minutes + seconds / 60);
}

/**
 * Formats play duration in minutes into a human-friendly pt-BR label.
 */
export function formatPlaytime(minutes: number): string {
  if (!minutes || minutes <= 0) return "0 min";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`;
}

/**
 * A game is considered available if it has no editions recorded (manual fallback)
 * or at least one edition marked as available.
 */
export function isGameAvailable(game: GameEntry): boolean {
  if (game.editions.length === 0) return true;
  return game.editions.some((ed) => ed.available);
}

/**
 * A game is considered started if any linked edition has been opened or has playtime/playCount.
 */
export function hasGameStarted(game: GameEntry): boolean {
  return game.editions.some(
    (ed) =>
      ed.hasStarted === true ||
      (ed.playDurationMinutes ?? 0) > 0 ||
      (ed.playCount ?? 0) > 0
  );
}

export function getGamePlaytimeMinutes(game: GameEntry): number {
  return game.editions.reduce(
    (sum, ed) => sum + (ed.playDurationMinutes ?? 0),
    0
  );
}

export function getGamePlatforms(game: GameEntry): Platform[] {
  const seen = new Set<Platform>();
  for (const ed of game.editions) {
    seen.add(ed.platform);
  }
  return PLATFORM_ORDER.filter((p) => seen.has(p));
}

/**
 * Eligibility for "Quero começar algo novo":
 * - Must be pending (!completed)
 * - Must be available (at least one available edition)
 * - Must never have been started according to PSN / play history
 */
export function isEligibleForNewGameDraw(game: GameEntry): boolean {
  return (
    !game.hidden &&
    !game.completed &&
    isGameAvailable(game) &&
    !hasGameStarted(game)
  );
}

export function filterAndSortGames(
  games: GameEntry[],
  filters: FilterState
): GameEntry[] {
  const query = normalizeGameTitle(filters.search);
  const rawQuery = filters.search.trim().toLowerCase();

  const filtered = games.filter((game) => {
    const isHidden = Boolean(game.hidden);
    if (filters.status === "hidden") {
      if (!isHidden) return false;
    } else if (isHidden) {
      return false;
    }

    if (rawQuery) {
      const matchesRaw = game.title.toLowerCase().includes(rawQuery);
      const matchesNorm =
        query.length > 0 && game.normalizedTitle.includes(query);
      const matchesNotes = game.notes.toLowerCase().includes(rawQuery);
      if (!matchesRaw && !matchesNorm && !matchesNotes) {
        return false;
      }
    }

    if (filters.platform !== "all") {
      const platforms = getGamePlatforms(game);
      if (!platforms.includes(filters.platform)) return false;
    }

    switch (filters.status) {
      case "pending":
        if (game.completed) return false;
        break;
      case "completed":
        if (!game.completed) return false;
        break;
      case "unstarted":
        if (!isEligibleForNewGameDraw(game)) return false;
        break;
      case "unavailable":
        if (isGameAvailable(game)) return false;
        break;
      case "hidden":
      case "all":
      default:
        break;
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sort) {
      case "rating": {
        const ra = a.rating ?? -1;
        const rb = b.rating ?? -1;
        if (rb !== ra) return rb - ra;
        return a.title.localeCompare(b.title, "pt-BR");
      }
      case "recent": {
        return b.updatedAt.localeCompare(a.updatedAt);
      }
      case "playtime": {
        const pa = getGamePlaytimeMinutes(a);
        const pb = getGamePlaytimeMinutes(b);
        if (pb !== pa) return pb - pa;
        return a.title.localeCompare(b.title, "pt-BR");
      }
      case "alpha":
      default:
        return a.title.localeCompare(b.title, "pt-BR");
    }
  });

  return sorted;
}

/**
 * Picks a random game from a pool of GameEntry items.
 * Each GameEntry represents one logical game (even with multiple PS4/PS5 editions).
 * Avoids repeating `excludeId` when the pool has more than 1 entry.
 */
export function pickRandomGame(
  pool: GameEntry[],
  excludeId?: string,
  rng: () => number = Math.random
): GameEntry | null {
  if (pool.length === 0) return null;
  const candidates =
    excludeId && pool.length > 1
      ? pool.filter((g) => g.id !== excludeId)
      : pool;
  const index = Math.floor(rng() * candidates.length);
  return candidates[Math.min(index, candidates.length - 1)] ?? null;
}

function isSameEdition(a: GameEdition, b: GameEdition): boolean {
  if (a.psnTitleId && b.psnTitleId && a.psnTitleId === b.psnTitleId) {
    return true;
  }
  if (a.psnProductId && b.psnProductId && a.psnProductId === b.psnProductId) {
    return true;
  }
  return (
    a.source === "manual" &&
    b.source === "manual" &&
    a.platform === b.platform &&
    a.ownership === b.ownership
  );
}

/**
 * Merges `source` GameEntry into `target` GameEntry (e.g. linking PS4 & PS5 copies into one shelf entry).
 */
export function mergeGameEntries(
  target: GameEntry,
  source: GameEntry
): GameEntry {
  const mergedEditions = [...target.editions];
  for (const ed of source.editions) {
    if (!mergedEditions.some((existing) => isSameEdition(existing, ed))) {
      mergedEditions.push(ed);
    }
  }

  const combinedNotes = [target.notes.trim(), source.notes.trim()]
    .filter(Boolean)
    .filter((note, idx, arr) => arr.indexOf(note) === idx)
    .join("\n\n");

  const completed = target.completed || source.completed;

  return {
    ...target,
    coverUrl: target.coverUrl || source.coverUrl,
    completed,
    completedAt: completed
      ? target.completedAt ?? source.completedAt ?? new Date().toISOString()
      : undefined,
    rating: target.rating ?? source.rating,
    notes: combinedNotes,
    editions: mergedEditions,
    updatedAt: new Date().toISOString(),
  };
}
