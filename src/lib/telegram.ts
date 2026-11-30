import { formatAmd } from "./format";

export function isTelegramConfigured(): boolean {
  return Boolean(
    process.env.TELEGRAM_BOT_TOKEN?.trim() &&
      process.env.TELEGRAM_ORGANIZER_CHAT_ID?.trim()
  );
}

export interface PaymentTelegramPayload {
  bookingId: string;
  orderCode: string;
  eventTitle: string;
  guestName: string;
  guestContact: string;
  guestsCount: number;
  totalAmountAmd: number;
  receiptUrl: string | null;
  slotLabel: string | null;
  organizerTelegramTarget?: string;
}

export async function sendPaymentNotificationToTelegram(
  payload: PaymentTelegramPayload
): Promise<{ sent: boolean; targetChatId?: string; message?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const rawOrganizerTarget = payload.organizerTelegramTarget?.trim() || "";
  const isNumericChatId = /^-?\d+$/.test(rawOrganizerTarget);

  // Եթե կազմակերպիչը նշել է իր թվային Telegram Chat ID-ն, ուղարկում ենք անմիջապես նրան,
  // հակառակ դեպքում՝ ընդհանուր կազմակերպչի chat ID-ին՝ նշելով կազմակերպչի @username-ը
  const chatId = isNumericChatId
    ? rawOrganizerTarget
    : process.env.TELEGRAM_ORGANIZER_CHAT_ID?.trim() || "";

  if (!token || !chatId) {
    return {
      sent: false,
      targetChatId: chatId || undefined,
      message: "Telegram բոտը կարգավորված չէ",
    };
  }

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
    "http://localhost:3000";

  const fullReceiptUrl =
    payload.receiptUrl && payload.receiptUrl.startsWith("/")
      ? `${appUrl}${payload.receiptUrl}`
      : payload.receiptUrl;

  const lines = [
    `🔔 Նոր պատվեր #${payload.orderCode}`,
    `━━━━━━━━━━━━━━━`,
    `📌 Միջոցառում՝ ${payload.eventTitle}`,
    rawOrganizerTarget && !isNumericChatId
      ? `🏷️ Կազմակերպիչ՝ ${rawOrganizerTarget}`
      : null,
    payload.slotLabel ? `🕒 Ժամ՝ ${payload.slotLabel}` : null,
    `👤 Անուն՝ ${payload.guestName}`,
    payload.guestContact ? `📞 Կապ՝ ${payload.guestContact}` : null,
    `👥 Քանակ՝ ${payload.guestsCount}`,
    `💳 Գումար՝ ${formatAmd(payload.totalAmountAmd)}`,
    fullReceiptUrl ? `🧾 Կտրոն՝ ${fullReceiptUrl}` : `🧾 Կտրոն՝ կցված չէ`,
  ]
    .filter(Boolean)
    .join("\n");

  const replyMarkup = {
    inline_keyboard: [
      [
        {
          text: "✅ Հաստատել",
          callback_data: `approve:${payload.bookingId}`,
        },
        {
          text: "❌ Մերժել",
          callback_data: `reject:${payload.bookingId}`,
        },
      ],
    ],
  };

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: lines,
          reply_markup: replyMarkup,
          disable_web_page_preview: false,
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      console.error("Telegram sendMessage failed:", errText);
      return { sent: false, message: errText };
    }

    return { sent: true };
  } catch (error) {
    console.error("Telegram notification error:", error);
    return { sent: false, message: String(error) };
  }
}

export async function answerTelegramCallback(
  callbackQueryId: string,
  text: string
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return;

  await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      callback_query_id: callbackQueryId,
      text,
      show_alert: false,
    }),
  });
}

export async function editTelegramMessageText(
  chatId: number | string,
  messageId: number,
  newText: string
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return;

  await fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      message_id: messageId,
      text: newText,
    }),
  });
}
