import { NextResponse } from "next/server";
import { isAuthenticatedRequest, isPasswordRequired } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const passwordRequired = isPasswordRequired();
  const authenticated = await isAuthenticatedRequest();
  return NextResponse.json({ passwordRequired, authenticated });
}
