import { NextRequest, NextResponse } from "next/server";
import { listOrganizerBookings } from "@/lib/db/repository";
import { getCurrentOrganizerIdFromRequest } from "@/lib/organizer-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const organizerId = getCurrentOrganizerIdFromRequest(req);
  if (!organizerId) {
    return NextResponse.json(
      { error: "Խնդրում ենք մուտք գործել Ձեր կազմակերպչի կաբինետ։" },
      { status: 401 }
    );
  }

  const eventId = req.nextUrl.searchParams.get("eventId") || undefined;
  const bookings = await listOrganizerBookings(organizerId, eventId);
  return NextResponse.json({ bookings });
}
