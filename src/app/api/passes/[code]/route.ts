import { NextRequest, NextResponse } from "next/server";
import {
  getPublicPassByCode,
  updateGuestPassDetails,
} from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const includeSeating = req.nextUrl.searchParams.get("include_seat") === "1";
    const pass = await getPublicPassByCode(code, { includeSeating });
    if (!pass) {
      return NextResponse.json(
        { error: "Անցագիրը չի գտնվել։" },
        { status: 404 }
      );
    }
    return NextResponse.json({ pass });
  } catch (error) {
    console.error("GET /api/passes/[code] error:", error);
    return NextResponse.json(
      { error: "Սխալ անցագիրը բեռնելիս։" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = await req.json().catch(() => ({}));

    const updated = await updateGuestPassDetails(code, {
      guest_name:
        typeof body.guest_name === "string" ? body.guest_name : undefined,
      guest_contact:
        typeof body.guest_contact === "string" ? body.guest_contact : undefined,
      wish_text:
        typeof body.wish_text === "string" ? body.wish_text : undefined,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Անցագիրը չի գտնվել։" },
        { status: 404 }
      );
    }

    return NextResponse.json({ pass: updated });
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : "Չհաջողվեց թարմացնել հյուրի տվյալները։";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
