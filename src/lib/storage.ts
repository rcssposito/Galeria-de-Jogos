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
    const { list } = await import("@vercel/blob");
    const result = await list({
      prefix: BLOB_PATHNAME,
      ...(blob.token ? { token: blob.token } : {}),
    });
    const match = result.blobs.find((b) => b.pathname === BLOB_PATHNAME);
    if (!match) {
      return createEmptyLibrary();
    }
    const res = await fetch(match.url, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Falha ao ler biblioteca no Vercel Blob (${res.status}).`);
    }
    const parsed = (await res.json()) as Partial<LibraryData>;
    return {
      version: parsed.version ?? 1,
      lastPsnSyncAt: parsed.lastPsnSyncAt,
      ignoredPsn: parsed.ignoredPsn,
      games: Array.isArray(parsed.games) ? parsed.games : [],
    };
  }

  if (isRunningOnVercel()) {
    return createEmptyLibrary();
  }

  try {
    const raw = await fs.readFile(LOCAL_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LibraryData>;
    return {
      version: parsed.version ?? 1,
      lastPsnSyncAt: parsed.lastPsnSyncAt,
      ignoredPsn: parsed.ignoredPsn,
      games: Array.isArray(parsed.games) ? parsed.games : [],
    };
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
    ignoredPsn: data.ignoredPsn,
    games: data.games,
  };

  const blob = getBlobConfig();

  if (blob.enabled) {
    const { put } = await import("@vercel/blob");
    await put(BLOB_PATHNAME, JSON.stringify(payload, null, 2), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      ...(blob.token ? { token: blob.token } : {}),
    });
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
    await fs.writeFile(tmpPath, JSON.stringify(payload, null, 2), "utf8");
    await fs.rename(tmpPath, LOCAL_FILE_PATH);
  } catch (error) {
    await fs.unlink(tmpPath).catch(() => undefined);
    throw error;
  }
  return payload;
}
