import { NextRequest, NextResponse } from "next/server";
import {
  deleteBooking,
  getBookingEventId,
  getEventOrganizerId,
  SeatConflictError,
  updateBookingDecisionOrTable,
} from "@/lib/db/repository";
import { getCurrentOrganizerIdFromRequest } from "@/lib/organizer-auth";

export const dynamic = "force-dynamic";

async function verifyOrganizerOwnsBooking(
  organizerId: string,
  bookingId: string
): Promise<boolean> {
  const eventId = await getBookingEventId(bookingId);
  if (!eventId) return false;
  const ownerOrgId = await getEventOrganizerId(eventId);
  return ownerOrgId === organizerId;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const organizerId = getCurrentOrganizerIdFromRequest(req);
  if (!organizerId) {
    return NextResponse.json({ error: "Մուտք գործեք կաբինետ։" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!(await verifyOrganizerOwnsBooking(organizerId, id))) {
    return NextResponse.json(
      { error: "Դուք չունեք այս հայտը կառավարելու իրավունք։" },
      { status: 403 }
    );
  }

  const body = await req.json();
  try {
    const updated = await updateBookingDecisionOrTable(id, {
      action:
        body.action === "approve" || body.action === "reject"
          ? body.action
          : undefined,
      table_number:
        body.table_number !== undefined ? body.table_number : undefined,
      seat_number:
        body.seat_number !== undefined ? body.seat_number : undefined,
    });

    if (!updated) {
      return NextResponse.json({ error: "Հայտը չի գտնվել։" }, { status: 404 });
    }
    return NextResponse.json({ booking: updated });
  } catch (err) {
    if (err instanceof SeatConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: "Չհաջողվեց պահպանել փոփոխությունը։" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const organizerId = getCurrentOrganizerIdFromRequest(req);
  if (!organizerId) {
    return NextResponse.json({ error: "Մուտք գործեք կաբինետ։" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!(await verifyOrganizerOwnsBooking(organizerId, id))) {
    return NextResponse.json(
      { error: "Դուք չունեք այս հայտը հեռացնելու իրավունք։" },
      { status: 403 }
    );
  }

  await deleteBooking(id);
  return NextResponse.json({ ok: true });
}
