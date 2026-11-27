export type Platform =
  | "PS5"
  | "PS4"
  | "PS3"
  | "PS Vita"
  | "PS2"
  | "PS1"
  | "Outro";

export type OwnershipType = "digital" | "fisico" | "ps_plus" | "manual";

export interface TrophyCounts {
  platinum: number;
  gold: number;
  silver: number;
  bronze: number;
}

export interface TrophyProgress {
  npCommunicationId?: string;
  progress: number;
  earned: TrophyCounts;
  defined: TrophyCounts;
  lastUpdatedAt?: string;
}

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
  trophies?: TrophyProgress;
}

export interface GameEntry {
  id: string;
  title: string;
  normalizedTitle: string;
  coverUrl?: string;
  completed: boolean;
  completedAt?: string;
  completedManualOverride?: boolean;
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

export interface PlayerProfile {
  accountId: string;
  onlineId: string;
  avatarUrl?: string;
  aboutMe?: string;
  isPlus?: boolean;
  trophyLevel?: string;
  trophyLevelProgress?: number;
  trophyTier?: number;
  earnedTrophies?: TrophyCounts;
}

export interface LibraryData {
  version: number;
  lastPsnSyncAt?: string;
  playerProfile?: PlayerProfile;
  ignoredPsn?: IgnoredPsnRules;
  games: GameEntry[];
}

export type StatusFilter =
  | "all"
  | "pending"
  | "completed"
  | "unstarted"
  | "platinum"
  | "unavailable"
  | "hidden";

export type SortOption = "alpha" | "rating" | "recent" | "playtime" | "trophies";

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
