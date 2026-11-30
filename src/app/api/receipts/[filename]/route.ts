import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import {
  getLocalReceiptFilePath,
  getLocalReceiptMemoryBuffer,
} from "@/lib/db/local-store";
import {
  getPostgresReceiptFile,
  isPostgresConfigured,
} from "@/lib/db/postgres";

export const dynamic = "force-dynamic";

const MIME_MAP: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;

  if (isPostgresConfigured()) {
    const pgFile = await getPostgresReceiptFile(filename);
    if (pgFile) {
      return new NextResponse(new Uint8Array(pgFile.buffer), {
        status: 200,
        headers: {
          "Content-Type": pgFile.contentType,
          "Cache-Control": "private, max-age=3600",
        },
      });
    }
  }

  const ext = path.extname(filename).toLowerCase();
  const contentType = MIME_MAP[ext] || "application/octet-stream";

  const filePath = getLocalReceiptFilePath(filename);
  if (filePath) {
    const fileBuffer = fs.readFileSync(filePath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  }

  const memBuffer = getLocalReceiptMemoryBuffer(filename);
  if (memBuffer) {
    return new NextResponse(new Uint8Array(memBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  }

  return NextResponse.json({ error: "Ֆայլը չի գտնվել։" }, { status: 404 });
}
