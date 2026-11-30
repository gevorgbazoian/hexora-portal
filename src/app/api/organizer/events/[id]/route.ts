import { NextRequest, NextResponse } from "next/server";
import {
  deleteEvent,
  getEventOrganizerId,
  updateEventSettings,
} from "@/lib/db/repository";
import { getCurrentOrganizerIdFromRequest } from "@/lib/organizer-auth";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const organizerId = getCurrentOrganizerIdFromRequest(req);
  if (!organizerId) {
    return NextResponse.json({ error: "Մուտք գործեք կաբինետ։" }, { status: 401 });
  }

  const { id } = await context.params;
  const ownerOrgId = await getEventOrganizerId(id);
  if (ownerOrgId !== organizerId) {
    return NextResponse.json(
      { error: "Դուք չունեք այս իրադարձությունը խմբագրելու իրավունք։" },
      { status: 403 }
    );
  }

  const body = await req.json();
  await updateEventSettings(id, {
    table_capacity:
      body.table_capacity !== undefined ? Number(body.table_capacity) : undefined,
    theme_preset: body.theme_preset,
    payment_details:
      body.payment_details !== undefined
        ? String(body.payment_details)
        : undefined,
    organizer_telegram:
      body.organizer_telegram !== undefined
        ? String(body.organizer_telegram)
        : undefined,
  });
  return NextResponse.json({ ok: true });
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
  const ownerOrgId = await getEventOrganizerId(id);
  if (ownerOrgId !== organizerId) {
    return NextResponse.json(
      { error: "Դուք չունեք այս իրադարձությունը հեռացնելու իրավունք։" },
      { status: 403 }
    );
  }

  await deleteEvent(id);
  return NextResponse.json({ ok: true });
}
