import {
  getGamePlaytimeMinutes,
  getGameTrophySummary,
  hasGameStarted,
} from "./game-helpers.ts";
import type { GameEntry } from "./types.ts";

export interface SheetRow {
  title: string;
  normalizedTitle: string;
  completed: boolean;
}

export interface SheetMatchResult {
  notInSheet: GameEntry[];
  matched: Array<{ game: GameEntry; row: SheetRow }>;
  matchedCompletedToSync: GameEntry[];
  onlyInSheet: SheetRow[];
}

const ROMAN_MAP: Record<string, string> = {
  ii: "2",
  iii: "3",
  iv: "4",
  v: "5",
  vi: "6",
  vii: "7",
  viii: "8",
  ix: "9",
  x: "10",
};

const STOP_WORDS = new Set([
  "the",
  "edition",
  "remastered",
  "remake",
  "definitive",
  "directors",
  "director",
  "cut",
  "goty",
  "complete",
  "ultimate",
  "standard",
  "digital",
  "anniversary",
  "collection",
  "anthology",
  "deluxe",
  "hd",
  "ps4",
  "ps5",
  "ps3",
  "vita",
  "playstation",
]);

export function normalizeForSheetMatch(title: string): string {
  const base = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[™®©]/g, "")
    .replace(/\b(ps4\s*&\s*ps5|ps5\s*&\s*ps4)\b/g, " ")
    .replace(/[:\-–—|/\\.,!?'"()[\]]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!base) return "";

  const tokens = base
    .split(" ")
    .filter((t) => t && !STOP_WORDS.has(t))
    .map((t) => {
      if (ROMAN_MAP[t]) return ROMAN_MAP[t];
      if (/^0\d+$/.test(t)) return String(Number(t));
      return t;
    });

  return tokens.join(" ");
}

function parseCompletedFlag(raw?: string): boolean {
  if (!raw) return false;
  const val = raw.trim().toLowerCase();
  return (
    val === "true" ||
    val === "verdadeiro" ||
    val === "sim" ||
    val === "1" ||
    val === "x"
  );
}

export function parseSheetText(raw: string): SheetRow[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const rows: SheetRow[] = [];
  const seen = new Set<string>();

  for (const line of lines) {
    const parts = line.includes("\t")
      ? line.split("\t")
      : line.includes(";")
      ? line.split(";")
      : [line];

    const title = (parts[0] ?? "").trim();
    if (!title) continue;

    const lower = title.toLowerCase();
    if (
      lower === "jogos" ||
      lower === "jogo" ||
      lower === "title" ||
      lower === "nome"
    ) {
      continue;
    }

    const normalizedTitle = normalizeForSheetMatch(title);
    if (!normalizedTitle || seen.has(normalizedTitle)) continue;
    seen.add(normalizedTitle);

    rows.push({
      title,
      normalizedTitle,
      completed: parseCompletedFlag(parts[1]),
    });
  }

  return rows;
}

function editDistanceLevenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 1) return 2;

  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[b.length];
}

function tokensFuzzyEqual(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length >= 5 && b.length >= 5) {
    return editDistanceLevenshtein(a, b) <= 1;
  }
  return false;
}

function tokenOverlapScore(a: string, b: string): number {
  const tokensA = a.split(" ").filter(Boolean);
  const tokensB = b.split(" ").filter(Boolean);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  let shared = 0;
  for (const ta of tokensA) {
    if (tokensB.some((tb) => tokensFuzzyEqual(ta, tb))) {
      shared += 1;
    }
  }

  return (2 * shared) / (tokensA.length + tokensB.length);
}

function titlesMatch(normGame: string, normRow: string): boolean {
  if (!normGame || !normRow) return false;
  if (normGame === normRow) return true;

  if (
    normGame.length >= 5 &&
    normRow.length >= 5 &&
    (normGame.includes(normRow) || normRow.includes(normGame))
  ) {
    const minLen = Math.min(normGame.length, normRow.length);
    const maxLen = Math.max(normGame.length, normRow.length);
    if (minLen / maxLen >= 0.52) return true;
  }

  return tokenOverlapScore(normGame, normRow) >= 0.72;
}

export function matchLibraryAgainstSheet(
  games: GameEntry[],
  rows: SheetRow[]
): SheetMatchResult {
  const visibleGames = games.filter((g) => !g.hidden);
  const preparedRows = rows.map((row) => ({
    row,
    norm: row.normalizedTitle,
  }));

  const matched: Array<{ game: GameEntry; row: SheetRow }> = [];
  const notInSheet: GameEntry[] = [];
  const matchedCompletedToSync: GameEntry[] = [];
  const matchedRowNorms = new Set<string>();

  for (const game of visibleGames) {
    const normGame = normalizeForSheetMatch(game.title);
    let bestMatch: { row: SheetRow; score: number } | null = null;

    for (const candidate of preparedRows) {
      if (normGame === candidate.norm) {
        bestMatch = { row: candidate.row, score: 1 };
        break;
      }
      if (titlesMatch(normGame, candidate.norm)) {
        const score = tokenOverlapScore(normGame, candidate.norm);
        if (!bestMatch || score > bestMatch.score) {
          bestMatch = { row: candidate.row, score };
        }
      }
    }

    if (bestMatch) {
      matched.push({ game, row: bestMatch.row });
      matchedRowNorms.add(bestMatch.row.normalizedTitle);
      if (bestMatch.row.completed && !game.completed) {
        matchedCompletedToSync.push(game);
      }
    } else {
      notInSheet.push(game);
    }
  }

  // Sort notInSheet: untouched/no-trophy games first (most likely junk/demos), played ones last
  notInSheet.sort((a, b) => {
    const aStarted = hasGameStarted(a) ? 1 : 0;
    const bStarted = hasGameStarted(b) ? 1 : 0;
    if (aStarted !== bStarted) return aStarted - bStarted;

    const aProg = getGameTrophySummary(a)?.progress ?? 0;
    const bProg = getGameTrophySummary(b)?.progress ?? 0;
    if (aProg !== bProg) return aProg - bProg;

    const aTime = getGamePlaytimeMinutes(a);
    const bTime = getGamePlaytimeMinutes(b);
    if (aTime !== bTime) return aTime - bTime;

    return a.title.localeCompare(b.title, "pt-BR");
  });

  const onlyInSheet = rows.filter(
    (row) => !matchedRowNorms.has(row.normalizedTitle)
  );

  return {
    notInSheet,
    matched,
    matchedCompletedToSync,
    onlyInSheet,
  };
}
