import { NextRequest, NextResponse } from "next/server";
import {
  deleteBooking,
  SeatConflictError,
  updateBookingDecisionOrTable,
} from "@/lib/db/repository";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json(
      { error: "Մուտքը պաշտպանված է։" },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await req.json();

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
      return NextResponse.json(
        { error: "Ամրագրումը չի գտնվել։" },
        { status: 404 }
      );
    }

    return NextResponse.json({ booking: updated });
  } catch (error) {
    if (error instanceof SeatConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("PATCH /api/bookings/[id] error:", error);
    return NextResponse.json(
      { error: "Չհաջողվեց թարմացնել տվյալները։" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json(
      { error: "Մուտքը պաշտպանված է։" },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const deleted = await deleteBooking(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Ամրագրումը չի գտնվել։" },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/bookings/[id] error:", error);
    return NextResponse.json(
      { error: "Չհաջողվեց հեռացնել գրառումը։" },
      { status: 500 }
    );
  }
}
