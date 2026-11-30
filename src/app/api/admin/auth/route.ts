import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminCookieOptions,
  isAdminRequestAuthenticated,
  verifyAdminPasscode,
} from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return NextResponse.json({
    authenticated: isAdminRequestAuthenticated(req),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const passcode = String(body?.passcode || "");

    if (!passcode.trim()) {
      return NextResponse.json(
        { error: "Խնդրում ենք մուտքագրել մուտքի կոդը կամ գաղտնաբառը։" },
        { status: 400 }
      );
    }

    if (!verifyAdminPasscode(passcode)) {
      return NextResponse.json(
        { error: "Սխալ մուտքի կոդ կամ գաղտնաբառ։ Փորձեք կրկին։" },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken();
    const res = NextResponse.json({ authenticated: true });
    res.cookies.set({
      ...getAdminCookieOptions(),
      value: token,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Չհաջողվեց ստուգել մուտքը։" },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
