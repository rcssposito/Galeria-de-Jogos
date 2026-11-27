import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  filterAndSortGames,
  isEligibleForNewGameDraw,
  normalizeGameTitle,
  parseIsoDurationToMinutes,
  pickRandomGame,
} from "../game-helpers.ts";
import { mergePsnDataIntoLibrary } from "../psn.ts";
import { matchLibraryAgainstSheet, parseSheetText } from "../sheet-matcher.ts";
import type { GameEntry, LibraryData } from "../types.ts";

function makeGame(overrides: Partial<GameEntry> = {}): GameEntry {
  const title = overrides.title ?? "Alan Wake 2";
  return {
    id: overrides.id ?? "game-1",
    title,
    normalizedTitle: normalizeGameTitle(title),
    completed: false,
    rating: null,
    notes: "",
    editions: [
      {
        id: "ed-1",
        platform: "PS5",
        ownership: "digital",
        available: true,
        source: "psn",
        hasStarted: false,
        playDurationMinutes: 0,
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("parseIsoDurationToMinutes", () => {
  it("parses hours, minutes, seconds and days", () => {
    assert.equal(parseIsoDurationToMinutes("PT10M"), 10);
    assert.equal(parseIsoDurationToMinutes("PT12H34M56S"), 755);
    assert.equal(parseIsoDurationToMinutes("P1DT2H"), 26 * 60);
    assert.equal(parseIsoDurationToMinutes(undefined), 0);
  });
});

describe("isEligibleForNewGameDraw", () => {
  it("accepts pending, available, unstarted games", () => {
    const game = makeGame();
    assert.equal(isEligibleForNewGameDraw(game), true);
  });

  it("rejects completed games", () => {
    const game = makeGame({ completed: true });
    assert.equal(isEligibleForNewGameDraw(game), false);
  });

  it("rejects unavailable games", () => {
    const game = makeGame({
      editions: [
        {
          id: "ed-1",
          platform: "PS5",
          ownership: "ps_plus",
          available: false,
          source: "psn",
          hasStarted: false,
        },
      ],
    });
    assert.equal(isEligibleForNewGameDraw(game), false);
  });

  it("rejects games started for 10 minutes", () => {
    const game = makeGame({
      editions: [
        {
          id: "ed-1",
          platform: "PS5",
          ownership: "digital",
          available: true,
          source: "psn",
          hasStarted: true,
          playDurationMinutes: 10,
        },
      ],
    });
    assert.equal(isEligibleForNewGameDraw(game), false);
  });
});

describe("mergePsnDataIntoLibrary", () => {
  it("groups PS4 and PS5 versions of the same game into a single entry so it enters the draw only once", () => {
    const initial: LibraryData = { version: 1, games: [] };
    const { library, summary } = mergePsnDataIntoLibrary(
      initial,
      [
        {
          name: "Elden Ring PS4 & PS5",
          titleId: "CUSA18723_00",
          conceptId: "100001",
          platform: "ps4",
          isActive: true,
          isDownloadable: true,
          image: { url: "https://example.com/elden-ps4.jpg" },
        },
        {
          name: "Elden Ring",
          titleId: "PPSA04610_00",
          conceptId: "100001",
          platform: "ps5",
          isActive: true,
          isDownloadable: true,
          image: { url: "https://example.com/elden-ps5.jpg" },
        },
      ],
      []
    );

    assert.equal(library.games.length, 1);
    assert.equal(library.games[0].editions.length, 2);
    assert.equal(summary.added, 1);
    assert.equal(isEligibleForNewGameDraw(library.games[0]), true);

    const picked = pickRandomGame(library.games);
    assert.equal(picked?.id, library.games[0].id);
  });

  it("preserves manual completed status, rating, notes, and custom cover on PSN sync", () => {
    const existing = makeGame({
      id: "manual-1",
      title: "Returnal",
      normalizedTitle: normalizeGameTitle("Returnal"),
      coverUrl: "https://custom.example/returnal.jpg",
      completed: true,
      rating: 5,
      notes: "Obra-prima!",
      editions: [
        {
          id: "ed-ps5",
          platform: "PS5",
          ownership: "digital",
          available: true,
          source: "psn",
          psnTitleId: "PPSA01284_00",
          psnConceptId: "200001",
          hasStarted: false,
        },
      ],
    });

    const { library } = mergePsnDataIntoLibrary(
      { version: 1, games: [existing] },
      [
        {
          name: "Returnal",
          titleId: "PPSA01284_00",
          conceptId: "200001",
          platform: "ps5",
          isActive: true,
          isDownloadable: true,
          image: { url: "https://psn.example/returnal.jpg" },
        },
      ],
      [
        {
          name: "Returnal",
          titleId: "PPSA01284_00",
          playDuration: "PT25H15M",
          playCount: 12,
        },
      ]
    );

    assert.equal(library.games.length, 1);
    const updated = library.games[0];
    assert.equal(updated.completed, true);
    assert.equal(updated.rating, 5);
    assert.equal(updated.notes, "Obra-prima!");
    assert.equal(updated.coverUrl, "https://custom.example/returnal.jpg");
    assert.equal(updated.editions[0].hasStarted, true);
    assert.equal(updated.editions[0].playDurationMinutes, 1515);
  });

  it("keeps a game pending if played for 10 minutes unless marked completed manually", () => {
    const { library } = mergePsnDataIntoLibrary(
      { version: 1, games: [] },
      [
        {
          name: "Control",
          titleId: "PPSA01949_00",
          conceptId: "300001",
          platform: "ps5",
          isActive: true,
          isDownloadable: true,
        },
      ],
      [
        {
          name: "Control",
          titleId: "PPSA01949_00",
          playDuration: "PT10M",
          playCount: 1,
        },
      ]
    );

    const game = library.games[0];
    assert.equal(game.completed, false);
    assert.equal(isEligibleForNewGameDraw(game), false);
    const pendingList = filterAndSortGames(library.games, {
      search: "",
      status: "pending",
      platform: "all",
      sort: "alpha",
    });
    assert.equal(pendingList.length, 1);
  });

  it("excludes hidden games from shelf & draw and preserves hidden + custom title across PSN syncs", () => {
    const hiddenGame = makeGame({
      id: "hidden-1",
      title: "Meu Nome Personalizado",
      normalizedTitle: normalizeGameTitle("Meu Nome Personalizado"),
      hidden: true,
      editions: [
        {
          id: "ed-1",
          platform: "PS5",
          ownership: "digital",
          available: true,
          source: "psn",
          psnTitleId: "PPSA99999_00",
          psnConceptId: "999999",
          hasStarted: false,
        },
      ],
    });

    assert.equal(isEligibleForNewGameDraw(hiddenGame), false);
    assert.equal(
      filterAndSortGames([hiddenGame], {
        search: "",
        status: "all",
        platform: "all",
        sort: "alpha",
      }).length,
      0
    );
    assert.equal(
      filterAndSortGames([hiddenGame], {
        search: "",
        status: "hidden",
        platform: "all",
        sort: "alpha",
      }).length,
      1
    );

    const { library } = mergePsnDataIntoLibrary(
      { version: 1, games: [hiddenGame] },
      [
        {
          name: "Original PSN Name PS5",
          titleId: "PPSA99999_00",
          conceptId: "999999",
          platform: "ps5",
          isActive: true,
          isDownloadable: true,
        },
      ],
      []
    );

    assert.equal(library.games.length, 1);
    assert.equal(library.games[0].title, "Meu Nome Personalizado");
    assert.equal(library.games[0].hidden, true);
  });

  it("never re-imports deleted PSN games listed in ignoredPsn", () => {
    const initial: LibraryData = {
      version: 1,
      ignoredPsn: {
        conceptIds: ["888888"],
        titleIds: ["PPSA88888_00"],
        productIds: [],
        normalizedTitles: ["deleted psn game"],
      },
      games: [],
    };

    const { library, summary } = mergePsnDataIntoLibrary(
      initial,
      [
        {
          name: "Deleted PSN Game",
          titleId: "PPSA88888_00",
          conceptId: "888888",
          platform: "ps5",
          isActive: true,
          isDownloadable: true,
        },
        {
          name: "Allowed Game",
          titleId: "PPSA77777_00",
          conceptId: "777777",
          platform: "ps5",
          isActive: true,
          isDownloadable: true,
        },
      ],
      [
        {
          name: "Deleted PSN Game",
          titleId: "PPSA88888_00",
          playDuration: "PT1H",
        },
      ]
    );

    assert.equal(library.games.length, 1);
    assert.equal(library.games[0].title, "Allowed Game");
    assert.equal(summary.added, 1);
    assert.deepEqual(library.ignoredPsn?.conceptIds, ["888888"]);
  });

  it("syncs PSN trophy progress, supports platinum filter and trophy sorting", () => {
    const initial: LibraryData = {
      version: 1,
      games: [
        makeGame({
          id: "g-1",
          title: "Astro Bot",
          normalizedTitle: normalizeGameTitle("Astro Bot"),
        }),
      ],
    };

    const { library } = mergePsnDataIntoLibrary(
      initial,
      [],
      [],
      "2026-11-27T18:00:00.000Z",
      [
        {
          npCommunicationId: "NPWR30001_00",
          trophyTitleName: "Astro Bot",
          trophyTitlePlatform: "PS5",
          progress: 100,
          earnedTrophies: { platinum: 1, gold: 2, silver: 10, bronze: 31 },
          definedTrophies: { platinum: 1, gold: 2, silver: 10, bronze: 31 },
        },
        {
          npCommunicationId: "NPWR10002_00",
          trophyTitleName: "Demon's Souls",
          trophyTitlePlatform: "PS3",
          progress: 42,
          earnedTrophies: { platinum: 0, gold: 1, silver: 4, bronze: 10 },
          definedTrophies: { platinum: 1, gold: 5, silver: 10, bronze: 22 },
        },
      ]
    );

    assert.equal(library.games.length, 2);
    assert.equal(library.games[0].editions[0].trophies?.progress, 100);
    assert.equal(library.games[0].editions[0].hasStarted, true);
    assert.equal(library.games[0].completed, true);
    assert.equal(library.games[1].editions[0].platform, "PS3");
    assert.equal(library.games[1].completed, false);

    const platinums = filterAndSortGames(library.games, {
      search: "",
      status: "platinum",
      platform: "all",
      sort: "trophies",
    });
    assert.equal(platinums.length, 1);
    assert.equal(platinums[0].title, "Astro Bot");

    const byTrophy = filterAndSortGames(library.games, {
      search: "",
      status: "all",
      platform: "all",
      sort: "trophies",
    });
    assert.equal(byTrophy[0].title, "Astro Bot");
    assert.equal(byTrophy[1].title, "Demon's Souls");
  });

  it("respects completedManualOverride when user unmarks a platinum or 100% game", () => {
    const manualPending = makeGame({
      id: "g-manual",
      title: "Returnal",
      normalizedTitle: normalizeGameTitle("Returnal"),
      completed: false,
      completedManualOverride: true,
    });

    const { library } = mergePsnDataIntoLibrary(
      { version: 1, games: [manualPending] },
      [],
      [],
      "2026-11-27T18:00:00.000Z",
      [
        {
          npCommunicationId: "NPWR22000_00",
          trophyTitleName: "Returnal",
          trophyTitlePlatform: "PS5",
          progress: 100,
          earnedTrophies: { platinum: 1, gold: 4, silver: 10, bronze: 16 },
          definedTrophies: { platinum: 1, gold: 4, silver: 10, bronze: 16 },
        },
      ]
    );

    assert.equal(library.games[0].completed, false);
    assert.equal(library.games[0].completedManualOverride, true);
    assert.equal(library.games[0].editions[0].trophies?.progress, 100);
  });

  it("keeps distinct games from the same PSN bundle separate even when psnProductId matches", () => {
    const { library } = mergePsnDataIntoLibrary(
      { version: 1, games: [] },
      [
        {
          name: "BioShock: The Collection",
          titleId: "CUSA03979_00",
          conceptId: "221401",
          productId: "UP1001-CUSA03979_00-BIOSHOCKCOLLECTN",
          platform: "ps4",
          isActive: true,
          isDownloadable: true,
        },
        {
          name: "Bioshock Infinite: The Complete Edition",
          titleId: "CUSA03980_00",
          conceptId: "221402",
          productId: "UP1001-CUSA03979_00-BIOSHOCKCOLLECTN",
          platform: "ps4",
          isActive: true,
          isDownloadable: true,
        },
      ],
      []
    );

    assert.equal(library.games.length, 2);
    assert.equal(library.games[0].title, "BioShock: The Collection");
    assert.equal(library.games[1].title, "Bioshock Infinite: The Complete Edition");
  });
});

describe("sheet-matcher", () => {
  it("parses Google Sheets TSV and identifies games missing from the sheet", () => {
    const rows = parseSheetText(
      "Jogos\tTerminado?\n" +
        "A Plague Tale: Innocence\tTRUE\n" +
        "Assassin's Creed 02.1 - Brotherhood\tFALSE\n" +
        "Dark Pictures - 2 - Little Hope\tFALSE\n" +
        "BioShock infinity\tFALSE\n"
    );

    assert.equal(rows.length, 4);
    assert.equal(rows[0].completed, true);

    const games: GameEntry[] = [
      makeGame({ id: "g1", title: "A Plague Tale: Innocence™", completed: false }),
      makeGame({ id: "g2", title: "Assassin's Creed® Brotherhood" }),
      makeGame({ id: "g3", title: "The Dark Pictures Anthology: Little Hope" }),
      makeGame({ id: "g4", title: "Bioshock Infinite: The Complete Edition" }),
      makeGame({ id: "g5", title: "Free Demo Chorume Beta" }),
    ];

    const result = matchLibraryAgainstSheet(games, rows);
    assert.equal(result.matched.length, 4);
    assert.equal(result.notInSheet.length, 1);
    assert.equal(result.notInSheet[0].id, "g5");
    assert.equal(result.matchedCompletedToSync.length, 1);
    assert.equal(result.matchedCompletedToSync[0].id, "g1");
  });
});
