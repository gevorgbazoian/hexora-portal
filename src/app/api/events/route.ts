import { NextRequest, NextResponse } from "next/server";
import {
  createEvent,
  listAdminEvents,
  listHomepageEvents,
  listPublicEvents,
} from "@/lib/db/repository";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const scope = req.nextUrl.searchParams.get("scope");
    if (scope === "admin") {
      if (!isAdminRequestAuthenticated(req)) {
        return NextResponse.json(
          { error: "Մուտքը պաշտպանված է։ Խնդրում ենք մուտք գործել վահանակ։" },
          { status: 401 }
        );
      }
      const ownerId = req.nextUrl.searchParams.get("ownerId");
      const events = await listAdminEvents(ownerId);
      return NextResponse.json({ events });
    }

    if (scope === "public") {
      const events = await listPublicEvents();
      return NextResponse.json({ events });
    }

    // Գլխավոր էջի համար՝ միայն հանրային և ցուցադրական օրինակները
    const events = await listHomepageEvents();
    return NextResponse.json({ events });
  } catch (error) {
    console.error("GET /api/events error:", error);
    return NextResponse.json(
      { error: "Չհաջողվեց բեռնել իրադարձությունները։" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json(
      { error: "Մուտքը պաշտպանված է։ Խնդրում ենք մուտք գործել վահանակ։" },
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
      owner_id: body.owner_id || null,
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
    console.error("POST /api/events error:", error);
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
