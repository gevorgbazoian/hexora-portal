import { NextRequest, NextResponse } from "next/server";
import {
  authenticateOrganizer,
  getOrganizerById,
  registerOrganizer,
} from "@/lib/db/repository";
import {
  createOrganizerSessionToken,
  getCurrentOrganizerIdFromRequest,
  getOrganizerCookieOptions,
  ORGANIZER_COOKIE_NAME,
} from "@/lib/organizer-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const organizerId = getCurrentOrganizerIdFromRequest(req);
  if (!organizerId) {
    return NextResponse.json({ organizer: null });
  }
  const organizer = await getOrganizerById(organizerId);
  return NextResponse.json({ organizer });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body?.action === "register" ? "register" : "login";
    const contact = String(body?.contact || "");
    const password = String(body?.password || "");

    if (action === "register") {
      const name = String(body?.name || "");
      const rawTrack = String(body?.branch_track || body?.track || "");
      if (
        rawTrack !== "personal_celebrations" &&
        rawTrack !== "events_slots"
      ) {
        return NextResponse.json(
          { error: "Խնդրում ենք ընտրել Ձեր գործունեության ուղղությունը։" },
          { status: 400 }
        );
      }

      const organizer = await registerOrganizer({
        name,
        contact,
        branch_track: rawTrack,
        password,
      });
      const token = createOrganizerSessionToken(organizer.id);
      const res = NextResponse.json({ organizer }, { status: 201 });
      res.cookies.set({ ...getOrganizerCookieOptions(), value: token });
      return res;
    }

    const organizer = await authenticateOrganizer({ contact, password });
    if (!organizer) {
      return NextResponse.json(
        {
          error:
            "Սխալ հեռախոսահամար/էլ․ փոստ կամ գաղտնաբառ։ Ստուգեք տվյալները կամ գրանցվեք։",
        },
        { status: 401 }
      );
    }

    const token = createOrganizerSessionToken(organizer.id);
    const res = NextResponse.json({ organizer });
    res.cookies.set({ ...getOrganizerCookieOptions(), value: token });
    return res;
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : "Չհաջողվեց կատարել մուտք կամ գրանցում։";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ organizer: null });
  res.cookies.set({
    name: ORGANIZER_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
