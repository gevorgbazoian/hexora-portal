import { NextRequest, NextResponse } from "next/server";
import {
  markBookingPaymentSubmitted,
  resolveOrganizerTelegramTarget,
  uploadReceiptFile,
} from "@/lib/db/repository";
import { sendPaymentNotificationToTelegram } from "@/lib/telegram";

export const dynamic = "force-dynamic";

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
      if (file && file instanceof File && file.size > 0) {
        if (file.size > 10 * 1024 * 1024) {
          return NextResponse.json(
            { error: "Կտրոնի ֆայլի չափը չպետք է գերազանցի 10 ՄԲ-ը։" },
            { status: 400 }
          );
        }
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        receiptUrl = await uploadReceiptFile(
          file.name || "receipt.jpg",
          buffer,
          file.type || "image/jpeg"
        );
      }
    } else {
      const body = await req.json().catch(() => ({}));
      receiptUrl = body.receipt_url || null;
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
      guestName: submitted.booking.guest_name.replace(/\s*•\s*Հյուր\s+\d+\/\d+$/, ""),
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
    return NextResponse.json(
      { error: msg },
      { status: isCapacityError ? 409 : 500 }
    );
  }
}
