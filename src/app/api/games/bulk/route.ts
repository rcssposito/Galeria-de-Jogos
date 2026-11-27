import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { loadLibrary, saveLibrary, withLibraryLock } from "@/lib/storage";

export type BulkAction = "hide" | "unhide" | "delete" | "mark_completed";

interface BulkBody {
  action?: BulkAction;
  ids?: string[];
}

export async function POST(request: Request) {
  const authError = await requireAuth();
  if (authError) return authError;

  const body = (await request.json().catch(() => ({}))) as BulkBody;
  const action = body.action;
  const ids = Array.isArray(body.ids)
    ? body.ids.filter((id): id is string => typeof id === "string" && id.length > 0)
    : [];

  if (
    action !== "hide" &&
    action !== "unhide" &&
    action !== "delete" &&
    action !== "mark_completed"
  ) {
    return NextResponse.json(
      { error: "Ação em massa inválida." },
      { status: 400 }
    );
  }

  if (ids.length === 0) {
    return NextResponse.json(
      { error: "Selecione pelo menos um jogo." },
      { status: 400 }
    );
  }

  const targetIds = new Set(ids);

  const outcome = await withLibraryLock(async () => {
    const library = await loadLibrary();
    const now = new Date().toISOString();
    let affected = 0;

    if (action === "delete") {
      const ignored = library.ignoredPsn ?? {
        conceptIds: [],
        titleIds: [],
        productIds: [],
        normalizedTitles: [],
      };
      const addUnique = (arr: string[], val?: string) => {
        if (val && !arr.includes(val)) arr.push(val);
      };

      const remaining = [];
      for (const game of library.games) {
        if (!targetIds.has(game.id)) {
          remaining.push(game);
          continue;
        }
        affected += 1;
        if (game.editions.some((e) => e.source === "psn")) {
          for (const ed of game.editions) {
            if (ed.source === "psn") {
              addUnique(ignored.conceptIds, ed.psnConceptId);
              addUnique(ignored.titleIds, ed.psnTitleId);
              addUnique(ignored.productIds, ed.psnProductId);
            }
          }
          addUnique(ignored.normalizedTitles, game.normalizedTitle);
        }
      }

      library.games = remaining;
      library.ignoredPsn = ignored;
    } else {
      for (const game of library.games) {
        if (!targetIds.has(game.id)) continue;
        affected += 1;

        if (action === "hide") {
          game.hidden = true;
        } else if (action === "unhide") {
          game.hidden = false;
        } else if (action === "mark_completed") {
          game.completed = true;
          game.completedManualOverride = true;
          game.completedAt = game.completedAt ?? now;
        }
        game.updatedAt = now;
      }
    }

    await saveLibrary(library);
    return { library, affected };
  });

  return NextResponse.json(outcome);
}
