import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export interface CoverSearchResult {
  title: string;
  coverUrl: string;
  fallbackUrl?: string;
  source: string;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim();

  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const rawgKey = process.env.RAWG_API_KEY?.trim();

  if (rawgKey) {
    try {
      const url = new URL("https://api.rawg.io/api/games");
      url.searchParams.set("key", rawgKey);
      url.searchParams.set("search", query);
      url.searchParams.set("page_size", "8");
      url.searchParams.set("platforms", "187,18,16,19"); // PS5, PS4, PS3, PS Vita

      const res = await fetch(url.toString(), { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          results?: Array<{ name?: string; background_image?: string | null }>;
        };
        const results: CoverSearchResult[] = (data.results ?? [])
          .filter((item) => item.name && item.background_image)
          .slice(0, 8)
          .map((item) => ({
            title: item.name as string,
            coverUrl: item.background_image as string,
            source: "RAWG",
          }));
        if (results.length > 0) {
          return NextResponse.json({ results });
        }
      }
    } catch {
      // Fallback below
    }
  }

  try {
    const steamUrl = new URL("https://store.steampowered.com/api/storesearch/");
    steamUrl.searchParams.set("term", query);
    steamUrl.searchParams.set("l", "english");
    steamUrl.searchParams.set("cc", "US");

    const res = await fetch(steamUrl.toString(), { cache: "no-store" });
    if (!res.ok) {
      return NextResponse.json({ results: [] });
    }
    const data = (await res.json()) as {
      items?: Array<{ id: number; name: string; tiny_image?: string }>;
    };

    const results: CoverSearchResult[] = (data.items ?? [])
      .slice(0, 8)
      .map((item) => ({
        title: item.name,
        coverUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${item.id}/library_600x900_2x.jpg`,
        fallbackUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${item.id}/header.jpg`,
        source: "Catálogo",
      }));

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
