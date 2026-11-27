import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  createSessionToken,
  isPasswordRequired,
} from "@/lib/auth";

export async function POST(request: Request) {
  if (!isPasswordRequired()) {
    return NextResponse.json({ authenticated: true, passwordRequired: false });
  }

  const body = (await request.json().catch(() => ({}))) as {
    password?: string;
  };
  const input = String(body.password ?? "");
  const expected = process.env.ADMIN_PASSWORD?.trim() ?? "";

  const inputBuf = Buffer.from(input);
  const expectedBuf = Buffer.from(expected);
  const matches =
    inputBuf.length === expectedBuf.length &&
    crypto.timingSafeEqual(inputBuf, expectedBuf);

  if (!matches) {
    return NextResponse.json({ error: "Senha incorreta." }, { status: 401 });
  }

  const response = NextResponse.json({
    authenticated: true,
    passwordRequired: true,
  });

  response.cookies.set(AUTH_COOKIE_NAME, createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
