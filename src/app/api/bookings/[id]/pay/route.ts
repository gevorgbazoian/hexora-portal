import { NextRequest, NextResponse } from "next/server";
import {
  markBookingPaymentSubmitted,
  resolveOrganizerTelegramTarget,
  uploadReceiptFile,
} from "@/lib/db/repository";
import { sendPaymentNotificationToTelegram } from "@/lib/telegram";

export const dynamic = "force-dynamic";

const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
const ALLOWED_RECEIPT_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const ALLOWED_RECEIPT_EXT = /\.(jpe?g|png|webp|pdf)$/i;

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const contentType = req.headers.get("content-type") || "";
    let receiptUrl: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("receipt");
      if (!file || !(file instanceof File) || file.size === 0) {
        return NextResponse.json(
          {
            error:
              "Վճարովի միջոցառման համար պարտադիր է կցել վճարման անդորրագիրը (JPG, PNG կամ PDF՝ մինչև 5 ՄԲ)։",
          },
          { status: 400 }
        );
      }

      if (file.size > MAX_RECEIPT_BYTES) {
        return NextResponse.json(
          { error: "Անդորրագրի ֆայլի չափը չպետք է գերազանցի 5 ՄԲ-ը։" },
          { status: 400 }
        );
      }

      const mime = (file.type || "").toLowerCase();
      const validMime =
        ALLOWED_RECEIPT_MIME.has(mime) || ALLOWED_RECEIPT_EXT.test(file.name || "");
      if (!validMime) {
        return NextResponse.json(
          {
            error:
              "Թույլատրվում են միայն JPG, PNG, WEBP նկարներ կամ PDF անդորրագիր։",
          },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      receiptUrl = await uploadReceiptFile(
        file.name || "receipt.jpg",
        buffer,
        mime || "image/jpeg"
      );
    } else {
      const body = await req.json().catch(() => ({}));
      receiptUrl =
        typeof body.receipt_url === "string" && body.receipt_url.trim()
          ? body.receipt_url.trim()
          : null;
      if (!receiptUrl) {
        return NextResponse.json(
          {
            error:
              "Վճարովի միջոցառման համար պարտադիր է կցել վճարման անդորրագիրը (JPG, PNG կամ PDF՝ մինչև 5 ՄԲ)։",
          },
          { status: 400 }
        );
      }
    }

    const submitted = await markBookingPaymentSubmitted(id, receiptUrl);
    if (!submitted) {
      return NextResponse.json(
        { error: "Պատվերը չի գտնվել։" },
        { status: 404 }
      );
    }

    // Ուղարկում ենք ակնթարթային ծանուցում տվյալ կազմակերպչի Telegram-ին (կամ ընդհանուր բոտին)
    const organizerTelegramTarget = await resolveOrganizerTelegramTarget(
      submitted.event
    );
    const telegramResult = await sendPaymentNotificationToTelegram({
      bookingId: submitted.booking.id,
      orderCode: submitted.groupCode,
      eventTitle: submitted.event.title,
      guestName: submitted.booking.guest_name.replace(
        /\s*•\s*Հյուր\s+\d+\/\d+$/,
        ""
      ),
      guestContact: submitted.booking.guest_contact,
      guestsCount: submitted.groupSize,
      totalAmountAmd: submitted.totalAmountAmd,
      receiptUrl: submitted.booking.receipt_url,
      slotLabel: submitted.slotLabel,
      organizerTelegramTarget,
    });

    return NextResponse.json({
      booking: submitted.booking,
      pass_code: submitted.booking.pass_code,
      telegram_sent: telegramResult.sent,
    });
  } catch (error) {
    console.error("POST /api/bookings/[id]/pay error:", error);
    const msg =
      error instanceof Error
        ? error.message
        : "Չհաջողվեց ուղարկել վճարման հաստատումը։";
    const isCapacityError = msg.includes("15 րոպեանոց");
    const isValidationError = msg.includes("պարտադիր է կցել");
    return NextResponse.json(
      { error: msg },
      { status: isCapacityError ? 409 : isValidationError ? 400 : 500 }
    );
  }
}
