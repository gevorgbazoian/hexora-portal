import { NextRequest, NextResponse } from "next/server";
import { uploadReceiptFile } from "@/lib/db/repository";
import { getCurrentOrganizerIdFromRequest } from "@/lib/organizer-auth";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const MAX_COVER_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export async function POST(req: NextRequest) {
  const organizerId = getCurrentOrganizerIdFromRequest(req);
  const isAdmin = isAdminRequestAuthenticated(req);

  if (!organizerId && !isAdmin) {
    return NextResponse.json(
      { error: "Նկար վերբեռնելու համար մուտք գործեք Ձեր պրոֆիլ։" },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Խնդրում ենք ընտրել նկար (JPG, PNG կամ WebP)։" },
        { status: 400 }
      );
    }

    if (file.size > MAX_COVER_BYTES) {
      return NextResponse.json(
        { error: "Նկարի չափը չպետք է գերազանցի 5 ՄԲ-ը։" },
        { status: 400 }
      );
    }

    const mime = (file.type || "").toLowerCase();
    const extOk = /\.(jpe?g|png|webp)$/i.test(file.name || "");
    if (!ALLOWED_MIME.has(mime) && !extOk) {
      return NextResponse.json(
        { error: "Թույլատրվում են միայն JPG, PNG կամ WebP նկարներ։" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const url = await uploadReceiptFile(
      `cover-${file.name || "event.jpg"}`,
      Buffer.from(bytes),
      mime || "image/jpeg"
    );

    return NextResponse.json({ url }, { status: 201 });
  } catch (err) {
    console.error("POST /api/events/cover error:", err);
    return NextResponse.json(
      { error: "Չհաջողվեց վերբեռնել նկարը։ Փորձեք կրկին։" },
      { status: 500 }
    );
  }
}
