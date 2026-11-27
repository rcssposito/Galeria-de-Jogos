import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { LibraryData } from "./types.ts";

const BLOB_PATHNAME = "estante-ps/library.json";
const LOCAL_FILE_PATH = path.join(process.cwd(), "data", "library.json");

const globalForStorage = globalThis as typeof globalThis & {
  __estanteLibraryQueue?: Promise<unknown>;
};

function createEmptyLibrary(): LibraryData {
  return {
    version: 1,
    games: [],
  };
}

function getBlobConfig(): { enabled: boolean; token?: string } {
  const direct = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (direct) {
    return { enabled: true, token: direct };
  }

  // Support custom-prefixed Vercel Blob env vars (e.g. MYSTORE_READ_WRITE_TOKEN)
  for (const [key, value] of Object.entries(process.env)) {
    if (
      key.endsWith("_READ_WRITE_TOKEN") &&
      typeof value === "string" &&
      value.trim().startsWith("vercel_blob_rw_")
    ) {
      return { enabled: true, token: value.trim() };
    }
  }

  // Support Vercel OIDC Blob auth when BLOB_STORE_ID is configured
  if (process.env.BLOB_STORE_ID?.trim()) {
    return { enabled: true };
  }

  return { enabled: false };
}

function isRunningOnVercel(): boolean {
  return Boolean(process.env.VERCEL);
}

function isAccessModeMismatch(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return /cannot use private access|public store/i.test(msg);
}

function parseLibraryPayload(raw: string): LibraryData {
  const parsed = JSON.parse(raw) as Partial<LibraryData>;
  return {
    version: parsed.version ?? 1,
    lastPsnSyncAt: parsed.lastPsnSyncAt,
    playerProfile: parsed.playerProfile,
    ignoredPsn: parsed.ignoredPsn,
    games: Array.isArray(parsed.games) ? parsed.games : [],
  };
}

/**
 * Serializes read-modify-write operations on the library in memory
 * so concurrent requests never overwrite or corrupt data/library.json.
 */
export function withLibraryLock<T>(fn: () => Promise<T>): Promise<T> {
  const prev = globalForStorage.__estanteLibraryQueue ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(fn);
  globalForStorage.__estanteLibraryQueue = next.catch(() => undefined);
  return next;
}

export async function loadLibrary(): Promise<LibraryData> {
  const blob = getBlobConfig();

  if (blob.enabled) {
    const { get } = await import("@vercel/blob");
    const readWithAccess = async (access: "private" | "public") => {
      const result = await get(BLOB_PATHNAME, {
        access,
        useCache: false,
        ...(blob.token ? { token: blob.token } : {}),
      });
      if (!result || !result.stream) {
        return createEmptyLibrary();
      }
      const text = await new Response(result.stream).text();
      return parseLibraryPayload(text);
    };

    try {
      return await readWithAccess("private");
    } catch (error) {
      if (isAccessModeMismatch(error)) {
        return await readWithAccess("public");
      }
      throw error;
    }
  }

  if (isRunningOnVercel()) {
    return createEmptyLibrary();
  }

  try {
    const raw = await fs.readFile(LOCAL_FILE_PATH, "utf8");
    return parseLibraryPayload(raw);
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
      return createEmptyLibrary();
    }
    throw err;
  }
}

export async function saveLibrary(data: LibraryData): Promise<LibraryData> {
  const payload: LibraryData = {
    version: data.version ?? 1,
    lastPsnSyncAt: data.lastPsnSyncAt,
    playerProfile: data.playerProfile,
    ignoredPsn: data.ignoredPsn,
    games: data.games,
  };

  const serialized = JSON.stringify(payload, null, 2);
  const blob = getBlobConfig();

  if (blob.enabled) {
    const { put } = await import("@vercel/blob");
    const writeWithAccess = async (access: "private" | "public") => {
      await put(BLOB_PATHNAME, serialized, {
        access,
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json",
        ...(blob.token ? { token: blob.token } : {}),
      });
    };

    try {
      await writeWithAccess("private");
    } catch (error) {
      if (isAccessModeMismatch(error)) {
        await writeWithAccess("public");
      } else {
        throw error;
      }
    }
    return payload;
  }

  if (isRunningOnVercel()) {
    throw new Error(
      "Vercel Blob não detectado neste deploy. No painel da Vercel, abra Storage → seu Blob Store → Projects → Connect Project (marque Production) e faça Redeploy. Variáveis aceitas: BLOB_READ_WRITE_TOKEN, *_READ_WRITE_TOKEN ou BLOB_STORE_ID."
    );
  }

  const dir = path.dirname(LOCAL_FILE_PATH);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = path.join(dir, `library.${crypto.randomUUID()}.tmp`);
  try {
    await fs.writeFile(tmpPath, serialized, "utf8");
    await fs.rename(tmpPath, LOCAL_FILE_PATH);
  } catch (error) {
    await fs.unlink(tmpPath).catch(() => undefined);
    throw error;
  }
  return payload;
}
