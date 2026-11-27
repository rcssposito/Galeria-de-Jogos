import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { normalizeGameTitle } from "@/lib/game-helpers";
import { loadLibrary, saveLibrary, withLibraryLock } from "@/lib/storage";
import type {
  GameEdition,
  GameEntry,
  OwnershipType,
  Platform,
} from "@/lib/types";

interface CreateGameBody {
  title?: string;
  coverUrl?: string;
  completed?: boolean;
  rating?: number | null;
  notes?: string;
  platforms?: Platform[];
  ownership?: OwnershipType;
  available?: boolean;
  editionName?: string;
}

export async function POST(request: Request) {
  const authError = await requireAuth();
  if (authError) return authError;

  const body = (await request.json().catch(() => ({}))) as CreateGameBody;
  const title = (body.title ?? "").trim();
  if (!title) {
    return NextResponse.json(
      { error: "O nome do jogo é obrigatório." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const platforms: Platform[] =
    Array.isArray(body.platforms) && body.platforms.length > 0
      ? body.platforms
      : ["PS5"];
  const ownership: OwnershipType = body.ownership ?? "digital";
  const available = body.available ?? true;

  const editions: GameEdition[] = platforms.map((platform) => ({
    id: crypto.randomUUID(),
    platform,
    editionName: body.editionName?.trim() || undefined,
    ownership,
    available,
    source: "manual",
    hasStarted: false,
  }));

  const completed = Boolean(body.completed);
  const rating =
    typeof body.rating === "number" && body.rating >= 1 && body.rating <= 5
      ? Math.round(body.rating)
      : null;

  const newGame: GameEntry = {
    id: crypto.randomUUID(),
    title,
    normalizedTitle: normalizeGameTitle(title),
    coverUrl: body.coverUrl?.trim() || undefined,
    completed,
    completedAt: completed ? now : undefined,
    rating,
    notes: (body.notes ?? "").trim(),
    editions,
    createdAt: now,
    updatedAt: now,
  };

  const library = await withLibraryLock(async () => {
    const current = await loadLibrary();
    current.games.push(newGame);
    return saveLibrary(current);
  });

  return NextResponse.json(
    { game: newGame, library },
    { status: 201 }
  );
}
