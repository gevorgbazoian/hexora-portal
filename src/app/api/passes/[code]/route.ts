import { NextRequest, NextResponse } from "next/server";
import { getPublicPassByCode } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const pass = await getPublicPassByCode(code);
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
