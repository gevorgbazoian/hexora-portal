import { NextRequest, NextResponse } from "next/server";
import {
  createBooking,
  listAdminBookings,
  SeatConflictError,
} from "@/lib/db/repository";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json(
      { error: "Մուտքը պաշտպանված է։ Խնդրում ենք մուտք գործել վահանակ։" },
      { status: 401 }
    );
  }

  try {
    const eventId = req.nextUrl.searchParams.get("eventId") || undefined;
    const bookings = await listAdminBookings(eventId);
    return NextResponse.json({ bookings });
  } catch (error) {
    console.error("GET /api/bookings error:", error);
    return NextResponse.json(
      { error: "Չհաջողվեց բեռնել հյուրերի ցանկը։" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body.event_slug || !body.guest_name?.trim()) {
      return NextResponse.json(
        { error: "Խնդրում ենք նշել Ձեր անունը։" },
        { status: 400 }
      );
    }

    const result = await createBooking({
      event_slug: String(body.event_slug),
      slot_id: body.slot_id || null,
      guest_name: String(body.guest_name),
      companion_names: Array.isArray(body.companion_names)
        ? body.companion_names.map((name: unknown) => String(name || "").trim())
        : [],
      guest_contact: String(body.guest_contact || ""),
      guests_count: Number(body.guests_count) || 1,
      rsvp_status: body.rsvp_status === "declined" ? "declined" : "attending",
      wish_text: String(body.wish_text || ""),
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof SeatConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    const msg =
      error instanceof Error
        ? error.message
        : "Չհաջողվեց ավարտել ամրագրումը։";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
