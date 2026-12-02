import { NextRequest, NextResponse } from "next/server";
import {
  deleteBooking,
  getBookingEventId,
  getEventWorkspaceByManageToken,
  SeatConflictError,
  updateBookingDecisionOrTable,
  updateEventSettings,
} from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const workspace = await getEventWorkspaceByManageToken(token);
  if (!workspace) {
    return NextResponse.json(
      { error: "Կառավարման հղումն անվավեր է կամ իրադարձությունը չի գտնվել։" },
      { status: 404 }
    );
  }
  return NextResponse.json(workspace);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const workspace = await getEventWorkspaceByManageToken(token);
  if (!workspace) {
    return NextResponse.json(
      { error: "Կառավարման հղումն անվավեր է։" },
      { status: 404 }
    );
  }

  const body = await req.json();

  // Միջոցառման կարգավորումների թարմացում (սեղաններ, տեղեր, 1 հոգանոց/բազմահյուր, ոճ, վճարման տվյալներ, Telegram)
  if (
    !body.booking_id &&
    (body.tables_count !== undefined ||
      body.table_names !== undefined ||
      body.remove_table_name !== undefined ||
      body.table_capacity !== undefined ||
      body.allow_multi_guest !== undefined ||
      body.theme_preset !== undefined ||
      body.payment_details !== undefined ||
      body.organizer_telegram !== undefined ||
      body.is_public !== undefined ||
      body.cover_image_url !== undefined)
  ) {
    await updateEventSettings(workspace.event.id, {
      tables_count:
        body.tables_count !== undefined ? Number(body.tables_count) : undefined,
      table_names: Array.isArray(body.table_names)
        ? body.table_names
        : undefined,
      remove_table_name:
        typeof body.remove_table_name === "string"
          ? body.remove_table_name
          : undefined,
      table_capacity:
        body.table_capacity !== undefined
          ? Number(body.table_capacity)
          : undefined,
      allow_multi_guest:
        body.allow_multi_guest !== undefined
          ? Boolean(body.allow_multi_guest)
          : undefined,
      theme_preset: body.theme_preset,
      payment_details:
        body.payment_details !== undefined
          ? String(body.payment_details)
          : undefined,
      organizer_telegram:
        body.organizer_telegram !== undefined
          ? String(body.organizer_telegram)
          : undefined,
      is_public:
        body.is_public !== undefined ? Boolean(body.is_public) : undefined,
      cover_image_url:
        body.cover_image_url !== undefined
          ? String(body.cover_image_url)
          : undefined,
    });
    return NextResponse.json({ ok: true });
  }

  // Հյուրի հայտի թարմացում (միայն այս կոնկրետ միջոցառման շրջանակում)
  const bookingId = String(body.booking_id || "");
  if (!bookingId) {
    return NextResponse.json({ error: "Անվավեր հարցում։" }, { status: 400 });
  }

  const bookingEventId = await getBookingEventId(bookingId);
  if (bookingEventId !== workspace.event.id) {
    return NextResponse.json(
      { error: "Այս հայտը չի պատկանում տվյալ միջոցառմանը։" },
      { status: 403 }
    );
  }

  try {
    const updated = await updateBookingDecisionOrTable(bookingId, {
      action:
        body.action === "approve" || body.action === "reject"
          ? body.action
          : undefined,
      table_number:
        body.table_number !== undefined ? body.table_number : undefined,
      seat_number:
        body.seat_number !== undefined ? body.seat_number : undefined,
    });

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
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const workspace = await getEventWorkspaceByManageToken(token);
  if (!workspace) {
    return NextResponse.json(
      { error: "Կառավարման հղումն անվավեր է։" },
      { status: 404 }
    );
  }

  const bookingId = req.nextUrl.searchParams.get("bookingId") || "";
  if (!bookingId) {
    return NextResponse.json({ error: "Անվավեր հարցում։" }, { status: 400 });
  }

  const bookingEventId = await getBookingEventId(bookingId);
  if (bookingEventId !== workspace.event.id) {
    return NextResponse.json(
      { error: "Այս հայտը չի պատկանում տվյալ միջոցառմանը։" },
      { status: 403 }
    );
  }

  await deleteBooking(bookingId);
  return NextResponse.json({ ok: true });
}
