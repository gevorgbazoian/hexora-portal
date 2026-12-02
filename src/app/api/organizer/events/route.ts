import { NextRequest, NextResponse } from "next/server";
import { createEvent, listOrganizerEvents } from "@/lib/db/repository";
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

  const events = await listOrganizerEvents(organizerId);
  return NextResponse.json({ events });
}

export async function POST(req: NextRequest) {
  const organizerId = getCurrentOrganizerIdFromRequest(req);
  if (!organizerId) {
    return NextResponse.json(
      { error: "Խնդրում ենք մուտք գործել Ձեր կազմակերպչի կաբինետ։" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    if (!body.title?.trim() || !body.location_name?.trim() || !body.event_date) {
      return NextResponse.json(
        { error: "Խնդրում ենք լրացնել անվանումը, ամսաթիվը և վայրը։" },
        { status: 400 }
      );
    }

    const mode = body.mode === "ticket_slot" ? "ticket_slot" : "invitation";
    const event = await createEvent({
      organizer_id: organizerId,
      mode,
      event_category: body.event_category,
      dress_code: body.dress_code || "",
      age_restriction: body.age_restriction || "",
      theme_preset: body.theme_preset,
      title: body.title,
      description: body.description || "",
      event_date: body.event_date,
      location_name: body.location_name,
      map_url: body.map_url || "",
      cover_image_url:
        typeof body.cover_image_url === "string"
          ? body.cover_image_url.trim()
          : "",
      is_public: Boolean(body.is_public),
      total_capacity: Number(body.total_capacity) || 80,
      tables_count:
        body.tables_count !== undefined ? Number(body.tables_count) : undefined,
      table_names: Array.isArray(body.table_names) ? body.table_names : undefined,
      table_capacity: Number(body.table_capacity) || 10,
      allow_multi_guest:
        body.allow_multi_guest !== undefined
          ? Boolean(body.allow_multi_guest)
          : true,
      price_amd: Number(body.price_amd) || 0,
      service_fee_amd: Number(body.service_fee_amd) || 0,
      payment_details: body.payment_details || "",
      organizer_telegram: body.organizer_telegram || "",
      schedule_items: Array.isArray(body.schedule_items)
        ? body.schedule_items
        : [],
      slots: Array.isArray(body.slots) ? body.slots : [],
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Չհաջողվեց ստեղծել իրադարձությունը։",
      },
      { status: 500 }
    );
  }
}
