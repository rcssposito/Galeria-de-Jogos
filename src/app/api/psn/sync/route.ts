import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { syncFromPsn } from "@/lib/psn";
import { loadLibrary, saveLibrary, withLibraryLock } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function POST() {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const result = await withLibraryLock(async () => {
      const current = await loadLibrary();
      const synced = await syncFromPsn(current);
      await saveLibrary(synced.library);
      return synced;
    });
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro inesperado ao sincronizar com a PlayStation Network.";
    const isMissingToken = message.includes("PSN_NPSSO");
    return NextResponse.json(
      { error: message },
      { status: isMissingToken ? 400 : 502 }
    );
  }
}
