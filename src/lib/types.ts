export type Platform =
  | "PS5"
  | "PS4"
  | "PS3"
  | "PS Vita"
  | "PS2"
  | "PS1"
  | "Outro";

export type OwnershipType = "digital" | "fisico" | "ps_plus" | "manual";

export interface GameEdition {
  id: string;
  platform: Platform;
  editionName?: string;
  ownership: OwnershipType;
  available: boolean;
  source: "manual" | "psn";
  psnTitleId?: string;
  psnConceptId?: string;
  psnProductId?: string;
  psnMembership?: string;
  psnImageUrl?: string;
  hasStarted?: boolean;
  playDurationMinutes?: number;
  playCount?: number;
  lastPlayedAt?: string;
}

export interface GameEntry {
  id: string;
  title: string;
  normalizedTitle: string;
  coverUrl?: string;
  completed: boolean;
  completedAt?: string;
  rating: number | null;
  notes: string;
  hidden?: boolean;
  editions: GameEdition[];
  createdAt: string;
  updatedAt: string;
}

export interface IgnoredPsnRules {
  conceptIds: string[];
  titleIds: string[];
  productIds: string[];
  normalizedTitles: string[];
}

export interface LibraryData {
  version: number;
  lastPsnSyncAt?: string;
  ignoredPsn?: IgnoredPsnRules;
  games: GameEntry[];
}

export type StatusFilter =
  | "all"
  | "pending"
  | "completed"
  | "unstarted"
  | "unavailable"
  | "hidden";

export type SortOption = "alpha" | "rating" | "recent" | "playtime";

export interface FilterState {
  search: string;
  status: StatusFilter;
  platform: "all" | Platform;
  sort: SortOption;
}

export interface PsnSyncSummary {
  added: number;
  updated: number;
  editionsLinked: number;
  totalGames: number;
}
