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
    tables_count:
      body.tables_count !== undefined ? Number(body.tables_count) : undefined,
    table_names: Array.isArray(body.table_names) ? body.table_names : undefined,
    remove_table_name:
      typeof body.remove_table_name === "string"
        ? body.remove_table_name
        : undefined,
    table_capacity:
      body.table_capacity !== undefined ? Number(body.table_capacity) : undefined,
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
