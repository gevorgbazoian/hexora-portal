import { NextRequest, NextResponse } from "next/server";
import { deleteEvent, getEventBySlug } from "@/lib/db/repository";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const event = await getEventBySlug(slug);
    if (!event) {
      return NextResponse.json(
        { error: "Հրավիրատոմսը կամ միջոցառումը չի գտնվել։" },
        { status: 404 }
      );
    }
    return NextResponse.json({ event });
  } catch (error) {
    console.error("GET /api/events/[slug] error:", error);
    return NextResponse.json(
      { error: "Սխալ տվյալները բեռնելիս։" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json(
      { error: "Մուտքը պաշտպանված է։" },
      { status: 401 }
    );
  }

  try {
    const { slug: id } = await context.params;
    await deleteEvent(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/events/[slug] error:", error);
    return NextResponse.json(
      { error: "Չհաջողվեց հեռացնել իրադարձությունը։" },
      { status: 500 }
    );
  }
}
