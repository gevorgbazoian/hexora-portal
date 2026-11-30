import { NextRequest, NextResponse } from "next/server";
import { updateBookingDecisionOrTable } from "@/lib/db/repository";
import {
  answerTelegramCallback,
  editTelegramMessageText,
} from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
    if (secret) {
      const headerSecret = req.headers.get("x-telegram-bot-api-secret-token");
      if (headerSecret !== secret) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const update = await req.json();
    const callback = update?.callback_query;

    if (!callback?.data) {
      return NextResponse.json({ ok: true });
    }

    const [action, bookingId] = String(callback.data).split(":");
    if (
      (action !== "approve" && action !== "reject") ||
      !bookingId
    ) {
      await answerTelegramCallback(callback.id, "Անվավեր գործողություն");
      return NextResponse.json({ ok: true });
    }

    const updated = await updateBookingDecisionOrTable(bookingId, {
      action,
    });

    if (!updated) {
      await answerTelegramCallback(callback.id, "Պատվերը չի գտնվել");
      return NextResponse.json({ ok: true });
    }

    const statusLine =
      action === "approve"
        ? "✅ ՀԱՍՏԱՏՎԱԾ Է — Անցագիրն ակտիվ է"
        : "❌ ՄԵՐԺՎԱԾ Է — Տեղն ազատվել է";

    await answerTelegramCallback(callback.id, statusLine);

    if (callback.message?.chat?.id && callback.message?.message_id) {
      const originalText = callback.message.text || `Պատվեր #${updated.order_code}`;
      await editTelegramMessageText(
        callback.message.chat.id,
        callback.message.message_id,
        `${originalText}\n\n━━━━━━━━━━━━━━━\n${statusLine}`
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Telegram webhook error:", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
