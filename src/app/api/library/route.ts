import { NextResponse } from "next/server";
import { loadLibrary } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const library = await loadLibrary();
    return NextResponse.json(library, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erro ao carregar a estante.",
      },
      { status: 500 }
    );
  }
}
