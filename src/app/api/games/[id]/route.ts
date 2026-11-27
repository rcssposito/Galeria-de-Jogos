import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { mergeGameEntries, normalizeGameTitle } from "@/lib/game-helpers";
import { loadLibrary, saveLibrary, withLibraryLock } from "@/lib/storage";
import type { GameEdition } from "@/lib/types";

interface PatchGameBody {
  title?: string;
  coverUrl?: string | null;
  completed?: boolean;
  rating?: number | null;
  notes?: string;
  hidden?: boolean;
  editions?: GameEdition[];
  mergeFromId?: string;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authError = await requireAuth();
  if (authError) return authError;

  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as PatchGameBody;

  const outcome = await withLibraryLock(async () => {
    const library = await loadLibrary();
    const targetIdx = library.games.findIndex((g) => g.id === id);
    if (targetIdx === -1) {
      return {
        status: 404 as const,
        body: { error: "Jogo não encontrado na estante." },
      };
    }

    let target = { ...library.games[targetIdx] };
    const now = new Date().toISOString();

    if (body.mergeFromId) {
      if (body.mergeFromId === id) {
        return {
          status: 400 as const,
          body: { error: "Não é possível mesclar o jogo com ele mesmo." },
        };
      }
      const sourceIdx = library.games.findIndex(
        (g) => g.id === body.mergeFromId
      );
      if (sourceIdx === -1) {
        return {
          status: 404 as const,
          body: { error: "Jogo de origem para mesclagem não encontrado." },
        };
      }
      const source = library.games[sourceIdx];
      target = mergeGameEntries(target, source);
      library.games[targetIdx] = target;
      library.games.splice(sourceIdx, 1);
      await saveLibrary(library);
      return { status: 200 as const, body: { game: target, library } };
    }

    if (typeof body.title === "string") {
      const trimmed = body.title.trim();
      if (!trimmed) {
        return {
          status: 400 as const,
          body: { error: "O título não pode ficar vazio." },
        };
      }
      target.title = trimmed;
      target.normalizedTitle = normalizeGameTitle(trimmed);
    }

    if (body.coverUrl !== undefined) {
      target.coverUrl = body.coverUrl ? body.coverUrl.trim() : undefined;
    }

    if (typeof body.completed === "boolean") {
      target.completed = body.completed;
      target.completedManualOverride = true;
      target.completedAt = body.completed
        ? target.completedAt ?? now
        : undefined;
    }

    if (body.rating !== undefined) {
      if (body.rating === null) {
        target.rating = null;
      } else if (
        typeof body.rating === "number" &&
        body.rating >= 1 &&
        body.rating <= 5
      ) {
        target.rating = Math.round(body.rating);
      }
    }

    if (typeof body.notes === "string") {
      target.notes = body.notes;
    }

    if (typeof body.hidden === "boolean") {
      target.hidden = body.hidden;
    }

    if (Array.isArray(body.editions)) {
      target.editions = body.editions;
    }

    target.updatedAt = now;
    library.games[targetIdx] = target;
    await saveLibrary(library);

    return { status: 200 as const, body: { game: target, library } };
  });

  return NextResponse.json(outcome.body, { status: outcome.status });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authError = await requireAuth();
  if (authError) return authError;

  const { id } = await context.params;
  const outcome = await withLibraryLock(async () => {
    const library = await loadLibrary();
    const idx = library.games.findIndex((g) => g.id === id);
    if (idx === -1) {
      return {
        status: 404 as const,
        body: { error: "Jogo não encontrado na estante." },
      };
    }

    const removed = library.games[idx];
    if (removed.editions.some((e) => e.source === "psn")) {
      const ignored = library.ignoredPsn ?? {
        conceptIds: [],
        titleIds: [],
        productIds: [],
        normalizedTitles: [],
      };
      const addUnique = (arr: string[], val?: string) => {
        if (val && !arr.includes(val)) arr.push(val);
      };
      for (const ed of removed.editions) {
        if (ed.source === "psn") {
          addUnique(ignored.conceptIds, ed.psnConceptId);
          addUnique(ignored.titleIds, ed.psnTitleId);
          addUnique(ignored.productIds, ed.psnProductId);
        }
      }
      addUnique(ignored.normalizedTitles, removed.normalizedTitle);
      library.ignoredPsn = ignored;
    }

    library.games.splice(idx, 1);
    await saveLibrary(library);
    return { status: 200 as const, body: { deletedId: id, library } };
  });

  return NextResponse.json(outcome.body, { status: outcome.status });
}
