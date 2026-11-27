import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "estante_session";
const SESSION_PAYLOAD = "estante-admin-v1";

export function isPasswordRequired(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD?.trim());
}

function getSigningSecret(): string {
  return (
    process.env.SESSION_SECRET?.trim() ||
    process.env.ADMIN_PASSWORD?.trim() ||
    "local-dev-secret"
  );
}

export function createSessionToken(): string {
  const hmac = crypto
    .createHmac("sha256", getSigningSecret())
    .update(SESSION_PAYLOAD)
    .digest("hex");
  return `${SESSION_PAYLOAD}.${hmac}`;
}

export function verifySessionToken(token?: string): boolean {
  if (!token) return false;
  const expected = createSessionToken();
  const tokenBuf = Buffer.from(token);
  const expectedBuf = Buffer.from(expected);
  if (tokenBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(tokenBuf, expectedBuf);
}

export async function isAuthenticatedRequest(): Promise<boolean> {
  if (!isPasswordRequired()) return true;
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireAuth(): Promise<NextResponse | null> {
  const ok = await isAuthenticatedRequest();
  if (ok) return null;
  return NextResponse.json(
    { error: "Autenticação necessária para alterar a estante." },
    { status: 401 }
  );
}

export const AUTH_COOKIE_NAME = SESSION_COOKIE_NAME;
