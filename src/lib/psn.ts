import crypto from "node:crypto";
import {
  normalizeGameTitle,
  parseIsoDurationToMinutes,
} from "./game-helpers.ts";
import type {
  GameEdition,
  GameEntry,
  IgnoredPsnRules,
  LibraryData,
  OwnershipType,
  Platform,
  PlayerProfile,
  PsnSyncSummary,
  TrophyCounts,
  TrophyProgress,
} from "./types.ts";

export interface PsnPurchasedItem {
  name: string;
  titleId?: string;
  conceptId?: string;
  productId?: string;
  platform?: string;
  membership?: string;
  isActive?: boolean;
  isDownloadable?: boolean;
  isPreOrder?: boolean;
  image?: { url?: string };
}

export interface PsnPlayedItem {
  name: string;
  titleId?: string;
  concept?: { id?: number | string };
  category?: string;
  playDuration?: string;
  playCount?: number;
  lastPlayedDateTime?: string;
  imageUrl?: string;
}

export interface PsnTrophyTitleItem {
  npCommunicationId?: string;
  trophyTitleName: string;
  trophyTitleIconUrl?: string;
  trophyTitlePlatform?: string;
  progress: number;
  earnedTrophies?: Partial<TrophyCounts>;
  definedTrophies?: Partial<TrophyCounts>;
  lastUpdatedDateTime?: string;
}

export function mapPsnPlatform(raw?: string): Platform {
  const val = (raw ?? "").toLowerCase();
  if (val.includes("ps5")) return "PS5";
  if (val.includes("ps4")) return "PS4";
  if (val.includes("ps3")) return "PS3";
  if (val.includes("vita")) return "PS Vita";
  if (val.includes("ps2")) return "PS2";
  if (val.includes("ps1") || val.includes("psx")) return "PS1";
  return "Outro";
}

function mapPsnOwnership(membership?: string): OwnershipType {
  const val = (membership ?? "").toUpperCase();
  if (val && val !== "NONE") return "ps_plus";
  return "digital";
}

function isIgnoredPsnItem(
  ignored: IgnoredPsnRules | undefined,
  conceptId: string | undefined,
  titleId: string | undefined,
  productId: string | undefined,
  normalizedTitle: string
): boolean {
  if (!ignored) return false;
  if (conceptId && ignored.conceptIds?.includes(conceptId)) return true;
  if (titleId && ignored.titleIds?.includes(titleId)) return true;
  if (productId && ignored.productIds?.includes(productId)) return true;
  if (normalizedTitle && ignored.normalizedTitles?.includes(normalizedTitle)) {
    return true;
  }
  return false;
}

function findGameMatch(
  games: GameEntry[],
  conceptId: string | undefined,
  titleId: string | undefined,
  productId: string | undefined,
  normalizedTitle: string
): GameEntry | undefined {
  if (conceptId) {
    const byConcept = games.find((g) =>
      g.editions.some((ed) => ed.psnConceptId && ed.psnConceptId === conceptId)
    );
    if (byConcept) return byConcept;
  }
  if (titleId) {
    const byTitleId = games.find((g) =>
      g.editions.some((ed) => ed.psnTitleId && ed.psnTitleId === titleId)
    );
    if (byTitleId) return byTitleId;
  }
  if (productId) {
    const byProductId = games.find((g) =>
      g.editions.some((ed) => ed.psnProductId && ed.psnProductId === productId)
    );
    if (byProductId) return byProductId;
  }
  if (normalizedTitle) {
    return games.find((g) => g.normalizedTitle === normalizedTitle);
  }
  return undefined;
}

function findMatchingEdition(
  game: GameEntry,
  titleId: string | undefined,
  productId: string | undefined,
  platform: Platform
): GameEdition | undefined {
  if (titleId) {
    const byTitle = game.editions.find((e) => e.psnTitleId === titleId);
    if (byTitle) return byTitle;
  }
  if (productId) {
    const byProduct = game.editions.find((e) => e.psnProductId === productId);
    if (byProduct) return byProduct;
  }
  return game.editions.find(
    (e) => e.source === "psn" && e.platform === platform && !e.psnTitleId
  );
}

/**
 * Pure merge of PSN purchased + played games into the user's library.
 * - Groups PS4/PS5 versions under a single GameEntry (via conceptId or normalizedTitle).
 * - Never overwrites manual `completed`, `completedAt`, `rating`, `notes`, or existing `coverUrl`.
 * - Updates availability and play history on the linked editions.
 */
export function mergePsnDataIntoLibrary(
  library: LibraryData,
  purchasedGames: PsnPurchasedItem[],
  playedGames: PsnPlayedItem[],
  syncedAt: string = new Date().toISOString(),
  trophyTitles: PsnTrophyTitleItem[] = []
): { library: LibraryData; summary: PsnSyncSummary } {
  const games: GameEntry[] = library.games.map((g) => ({
    ...g,
    editions: g.editions.map((e) => ({ ...e })),
  }));

  const playedByTitleId = new Map<string, PsnPlayedItem>();
  const playedByNormalizedTitle = new Map<string, PsnPlayedItem>();

  for (const played of playedGames) {
    if (played.titleId) {
      playedByTitleId.set(played.titleId, played);
    }
    const norm = normalizeGameTitle(played.name ?? "");
    if (norm && !playedByNormalizedTitle.has(norm)) {
      playedByNormalizedTitle.set(norm, played);
    }
  }

  let added = 0;
  let updated = 0;
  let editionsLinked = 0;
  const touchedGameIds = new Set<string>();
  const consumedPlayedTitleIds = new Set<string>();

  for (const item of purchasedGames) {
    if (!item.name) continue;
    const normTitle = normalizeGameTitle(item.name);
    const conceptId = item.conceptId ? String(item.conceptId) : undefined;
    if (
      isIgnoredPsnItem(
        library.ignoredPsn,
        conceptId,
        item.titleId,
        item.productId,
        normTitle
      )
    ) {
      continue;
    }
    const platform = mapPsnPlatform(item.platform);
    const available =
      item.isPreOrder === true
        ? false
        : item.isActive !== false && item.isDownloadable !== false;

    const playedMatch =
      (item.titleId ? playedByTitleId.get(item.titleId) : undefined) ??
      playedByNormalizedTitle.get(normTitle);

    if (playedMatch?.titleId) {
      consumedPlayedTitleIds.add(playedMatch.titleId);
    }

    const playDurationMinutes = playedMatch
      ? parseIsoDurationToMinutes(playedMatch.playDuration)
      : undefined;
    const hasStarted = playedMatch
      ? (playDurationMinutes ?? 0) > 0 ||
        (playedMatch.playCount ?? 0) > 0 ||
        Boolean(playedMatch.lastPlayedDateTime)
      : false;

    let entry = findGameMatch(
      games,
      conceptId,
      item.titleId,
      item.productId,
      normTitle
    );
    const imageUrl = item.image?.url || playedMatch?.imageUrl;

    if (!entry) {
      const edition: GameEdition = {
        id: crypto.randomUUID(),
        platform,
        ownership: mapPsnOwnership(item.membership),
        available,
        source: "psn",
        psnTitleId: item.titleId,
        psnConceptId: conceptId,
        psnProductId: item.productId,
        psnMembership: item.membership,
        psnImageUrl: imageUrl,
        hasStarted,
        playDurationMinutes,
        playCount: playedMatch?.playCount,
        lastPlayedAt: playedMatch?.lastPlayedDateTime,
      };
      entry = {
        id: crypto.randomUUID(),
        title: item.name,
        normalizedTitle: normTitle,
        coverUrl: imageUrl,
        completed: false,
        rating: null,
        notes: "",
        editions: [edition],
        createdAt: syncedAt,
        updatedAt: syncedAt,
      };
      games.push(entry);
      added += 1;
      editionsLinked += 1;
      touchedGameIds.add(entry.id);
    } else {
      if (!entry.coverUrl && imageUrl) {
        entry.coverUrl = imageUrl;
      }

      const existingEdition = findMatchingEdition(
        entry,
        item.titleId,
        item.productId,
        platform
      );

      if (existingEdition) {
        existingEdition.available = available;
        existingEdition.ownership = mapPsnOwnership(item.membership);
        existingEdition.psnMembership = item.membership;
        existingEdition.psnConceptId = existingEdition.psnConceptId ?? conceptId;
        existingEdition.psnProductId =
          existingEdition.psnProductId ?? item.productId;
        existingEdition.psnImageUrl = existingEdition.psnImageUrl ?? imageUrl;
        if (playedMatch) {
          existingEdition.hasStarted =
            existingEdition.hasStarted || hasStarted;
          existingEdition.playDurationMinutes = Math.max(
            existingEdition.playDurationMinutes ?? 0,
            playDurationMinutes ?? 0
          );
          existingEdition.playCount = Math.max(
            existingEdition.playCount ?? 0,
            playedMatch.playCount ?? 0
          );
          existingEdition.lastPlayedAt =
            playedMatch.lastPlayedDateTime ?? existingEdition.lastPlayedAt;
        }
      } else {
        entry.editions.push({
          id: crypto.randomUUID(),
          platform,
          ownership: mapPsnOwnership(item.membership),
          available,
          source: "psn",
          psnTitleId: item.titleId,
          psnConceptId: conceptId,
          psnProductId: item.productId,
          psnMembership: item.membership,
          psnImageUrl: imageUrl,
          hasStarted,
          playDurationMinutes,
          playCount: playedMatch?.playCount,
          lastPlayedAt: playedMatch?.lastPlayedDateTime,
        });
        editionsLinked += 1;
      }

      entry.updatedAt = syncedAt;
      if (!touchedGameIds.has(entry.id)) {
        updated += 1;
        touchedGameIds.add(entry.id);
      }
    }
  }

  // Also capture played games that weren't in purchasedGames (e.g. disc/physical games)
  for (const played of playedGames) {
    if (!played.name) continue;
    if (played.titleId && consumedPlayedTitleIds.has(played.titleId)) continue;

    const normTitle = normalizeGameTitle(played.name);
    const conceptId = played.concept?.id
      ? String(played.concept.id)
      : undefined;
    if (
      isIgnoredPsnItem(
        library.ignoredPsn,
        conceptId,
        played.titleId,
        undefined,
        normTitle
      )
    ) {
      continue;
    }
    const platform = mapPsnPlatform(played.category);
    const playDurationMinutes = parseIsoDurationToMinutes(played.playDuration);

    let entry = findGameMatch(
      games,
      conceptId,
      played.titleId,
      undefined,
      normTitle
    );

    if (!entry) {
      entry = {
        id: crypto.randomUUID(),
        title: played.name,
        normalizedTitle: normTitle,
        coverUrl: played.imageUrl,
        completed: false,
        rating: null,
        notes: "",
        editions: [
          {
            id: crypto.randomUUID(),
            platform,
            ownership: "fisico",
            available: true,
            source: "psn",
            psnTitleId: played.titleId,
            psnConceptId: conceptId,
            psnImageUrl: played.imageUrl,
            hasStarted: true,
            playDurationMinutes,
            playCount: played.playCount,
            lastPlayedAt: played.lastPlayedDateTime,
          },
        ],
        createdAt: syncedAt,
        updatedAt: syncedAt,
      };
      games.push(entry);
      added += 1;
      editionsLinked += 1;
      touchedGameIds.add(entry.id);
    } else {
      if (!entry.coverUrl && played.imageUrl) {
        entry.coverUrl = played.imageUrl;
      }
      const existingEdition = findMatchingEdition(
        entry,
        played.titleId,
        undefined,
        platform
      );
      if (existingEdition) {
        existingEdition.hasStarted = true;
        existingEdition.playDurationMinutes = Math.max(
          existingEdition.playDurationMinutes ?? 0,
          playDurationMinutes
        );
        existingEdition.playCount = Math.max(
          existingEdition.playCount ?? 0,
          played.playCount ?? 0
        );
        existingEdition.lastPlayedAt =
          played.lastPlayedDateTime ?? existingEdition.lastPlayedAt;
      } else {
        entry.editions.push({
          id: crypto.randomUUID(),
          platform,
          ownership: "fisico",
          available: true,
          source: "psn",
          psnTitleId: played.titleId,
          psnConceptId: conceptId,
          psnImageUrl: played.imageUrl,
          hasStarted: true,
          playDurationMinutes,
          playCount: played.playCount,
          lastPlayedAt: played.lastPlayedDateTime,
        });
        editionsLinked += 1;
      }
      entry.updatedAt = syncedAt;
      if (!touchedGameIds.has(entry.id)) {
        updated += 1;
        touchedGameIds.add(entry.id);
      }
    }
  }

  // Merge trophy progress & counts (including PS3 / PS Vita / disc titles)
  for (const trophy of trophyTitles) {
    if (!trophy.trophyTitleName) continue;
    const normTitle = normalizeGameTitle(trophy.trophyTitleName);
    if (
      isIgnoredPsnItem(
        library.ignoredPsn,
        undefined,
        undefined,
        undefined,
        normTitle
      )
    ) {
      continue;
    }

    const platformRaw = (trophy.trophyTitlePlatform ?? "").split(",")[0];
    const platform = mapPsnPlatform(platformRaw);
    const earned: TrophyCounts = {
      platinum: trophy.earnedTrophies?.platinum ?? 0,
      gold: trophy.earnedTrophies?.gold ?? 0,
      silver: trophy.earnedTrophies?.silver ?? 0,
      bronze: trophy.earnedTrophies?.bronze ?? 0,
    };
    const defined: TrophyCounts = {
      platinum: trophy.definedTrophies?.platinum ?? 0,
      gold: trophy.definedTrophies?.gold ?? 0,
      silver: trophy.definedTrophies?.silver ?? 0,
      bronze: trophy.definedTrophies?.bronze ?? 0,
    };
    const earnedTotal =
      earned.platinum + earned.gold + earned.silver + earned.bronze;
    const trophyStarted = trophy.progress > 0 || earnedTotal > 0;
    const autoComplete = earned.platinum > 0 || (trophy.progress ?? 0) >= 100;
    const trophyProgress: TrophyProgress = {
      npCommunicationId: trophy.npCommunicationId,
      progress: trophy.progress ?? 0,
      earned,
      defined,
      lastUpdatedAt: trophy.lastUpdatedDateTime,
    };

    let entry = trophy.npCommunicationId
      ? games.find((g) =>
          g.editions.some(
            (ed) =>
              ed.trophies?.npCommunicationId &&
              ed.trophies.npCommunicationId === trophy.npCommunicationId
          )
        )
      : undefined;

    if (!entry) {
      entry = findGameMatch(games, undefined, undefined, undefined, normTitle);
    }

    if (!entry) {
      entry = {
        id: crypto.randomUUID(),
        title: trophy.trophyTitleName,
        normalizedTitle: normTitle,
        coverUrl: trophy.trophyTitleIconUrl,
        completed: autoComplete,
        completedAt: autoComplete
          ? trophy.lastUpdatedDateTime ?? syncedAt
          : undefined,
        rating: null,
        notes: "",
        editions: [
          {
            id: crypto.randomUUID(),
            platform,
            ownership: "fisico",
            available: true,
            source: "psn",
            psnImageUrl: trophy.trophyTitleIconUrl,
            hasStarted: trophyStarted,
            trophies: trophyProgress,
          },
        ],
        createdAt: syncedAt,
        updatedAt: syncedAt,
      };
      games.push(entry);
      added += 1;
      editionsLinked += 1;
      touchedGameIds.add(entry.id);
    } else {
      if (!entry.coverUrl && trophy.trophyTitleIconUrl) {
        entry.coverUrl = trophy.trophyTitleIconUrl;
      }
      if (autoComplete && !entry.completed && !entry.completedManualOverride) {
        entry.completed = true;
        entry.completedAt =
          entry.completedAt ?? trophy.lastUpdatedDateTime ?? syncedAt;
      }

      const targetEdition =
        (trophy.npCommunicationId
          ? entry.editions.find(
              (ed) => ed.trophies?.npCommunicationId === trophy.npCommunicationId
            )
          : undefined) ??
        entry.editions.find((ed) => ed.platform === platform) ??
        entry.editions[0];

      if (targetEdition) {
        targetEdition.trophies = trophyProgress;
        if (trophyStarted) {
          targetEdition.hasStarted = true;
        }
        targetEdition.psnImageUrl =
          targetEdition.psnImageUrl ?? trophy.trophyTitleIconUrl;
      } else {
        entry.editions.push({
          id: crypto.randomUUID(),
          platform,
          ownership: "fisico",
          available: true,
          source: "psn",
          psnImageUrl: trophy.trophyTitleIconUrl,
          hasStarted: trophyStarted,
          trophies: trophyProgress,
        });
        editionsLinked += 1;
      }

      entry.updatedAt = syncedAt;
      if (!touchedGameIds.has(entry.id)) {
        updated += 1;
        touchedGameIds.add(entry.id);
      }
    }
  }

  return {
    library: {
      ...library,
      lastPsnSyncAt: syncedAt,
      games,
    },
    summary: {
      added,
      updated,
      editionsLinked,
      totalGames: games.length,
    },
  };
}

function pickBestAvatar(
  avatars?: Array<{ size?: string; url?: string }>
): string | undefined {
  if (!Array.isArray(avatars) || avatars.length === 0) return undefined;
  const preferredOrder = ["xl", "l", "m", "s"];
  for (const size of preferredOrder) {
    const match = avatars.find(
      (a) => a.size?.toLowerCase() === size && Boolean(a.url)
    );
    if (match?.url) return match.url;
  }
  return avatars.find((a) => Boolean(a.url))?.url;
}

export async function syncFromPsn(
  library: LibraryData
): Promise<{ library: LibraryData; summary: PsnSyncSummary }> {
  const npsso = process.env.PSN_NPSSO?.trim();
  if (!npsso) {
    throw new Error(
      "PSN_NPSSO não configurado. Faça login na Sony em https://ca.account.sony.com/api/v1/ssocookie para obter o código npsso e adicione em .env.local (ou nas variáveis da Vercel)."
    );
  }

  const psn = await import("psn-api");
  const accessCode = await psn.exchangeNpssoForAccessCode(npsso);
  const auth = await psn.exchangeAccessCodeForAuthTokens(accessCode);

  let playerProfile: PlayerProfile | undefined = library.playerProfile;
  try {
    const trophySummary = await psn.getUserTrophyProfileSummary(auth, "me");
    const accountId = trophySummary?.accountId;
    if (accountId) {
      const accountProfile = await psn
        .getProfileFromAccountId(auth, accountId)
        .catch(() => null);
      playerProfile = {
        accountId,
        onlineId:
          accountProfile?.onlineId ??
          library.playerProfile?.onlineId ??
          "Jogador PSN",
        avatarUrl:
          pickBestAvatar(accountProfile?.avatars) ??
          library.playerProfile?.avatarUrl,
        aboutMe: accountProfile?.aboutMe || undefined,
        isPlus: accountProfile?.isPlus,
        trophyLevel: trophySummary.trophyLevel,
        trophyLevelProgress: trophySummary.progress,
        trophyTier: trophySummary.tier,
        earnedTrophies: trophySummary.earnedTrophies,
      };
    }
  } catch {
    // Keep previous playerProfile if profile endpoints fail
  }

  const purchasedGames: PsnPurchasedItem[] = [];
  let start = 0;
  const pageSize = 100;
  while (true) {
    const resp = await psn.getPurchasedGames(auth, {
      platform: ["ps4", "ps5"],
      size: pageSize,
      start,
    });
    const batch = (resp?.data?.purchasedTitlesRetrieve?.games ??
      []) as PsnPurchasedItem[];
    purchasedGames.push(...batch);
    start += batch.length;
    if (batch.length < pageSize) {
      break;
    }
  }

  const playedGames: PsnPlayedItem[] = [];
  let offset = 0;
  while (true) {
    const resp = await psn.getUserPlayedGames(auth, "me", {
      limit: 100,
      offset,
    });
    const batch = (resp?.titles ?? []) as PsnPlayedItem[];
    playedGames.push(...batch);
    if (batch.length < 100 || !resp?.nextOffset) {
      break;
    }
    offset = resp.nextOffset;
  }

  const trophyTitles: PsnTrophyTitleItem[] = [];
  let trophyOffset = 0;
  while (true) {
    const resp = await psn.getUserTitles(auth, "me", {
      limit: 800,
      offset: trophyOffset,
    });
    const batch = (resp?.trophyTitles ?? []) as PsnTrophyTitleItem[];
    trophyTitles.push(...batch);
    if (batch.length < 800 || !resp?.nextOffset) {
      break;
    }
    trophyOffset = resp.nextOffset;
  }

  const merged = mergePsnDataIntoLibrary(
    library,
    purchasedGames,
    playedGames,
    new Date().toISOString(),
    trophyTitles
  );

  return {
    ...merged,
    library: {
      ...merged.library,
      playerProfile,
    },
  };
}
