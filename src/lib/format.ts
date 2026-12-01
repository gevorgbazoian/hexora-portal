const ARMENIAN_MONTHS = [
  "Հունվարի",
  "Փետրվարի",
  "Մարտի",
  "Ապրիլի",
  "Մայիսի",
  "Հունիսի",
  "Հուլիսի",
  "Օգոստոսի",
  "Սեպտեմբերի",
  "Հոկտեմբերի",
  "Նոյեմբերի",
  "Դեկտեմբերի",
];

const ARMENIAN_WEEKDAYS = [
  "Կիրակի",
  "Երկուշաբթի",
  "Երեքշաբթի",
  "Չորեքշաբթի",
  "Հինգշաբթի",
  "Ուրբաթ",
  "Շաբաթ",
];

const YEREVAN_DATE_PARTS = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Yerevan",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function getYerevanParts(isoDate: string) {
  if (!isoDate || typeof isoDate !== "string") return null;
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;
  const parts = YEREVAN_DATE_PARTS.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const hour = map.hour === "24" ? "00" : (map.hour || "00").padStart(2, "0");
  const minute = (map.minute || "00").padStart(2, "0");
  return {
    day: Number(map.day),
    monthIndex: Number(map.month) - 1,
    year: Number(map.year),
    weekdayIndex: WEEKDAY_INDEX[map.weekday] ?? 0,
    hour,
    minute,
  };
}

export function formatArmenianDate(isoDate: string): string {
  const p = getYerevanParts(isoDate);
  if (!p) return isoDate;
  const month = ARMENIAN_MONTHS[p.monthIndex] ?? "";
  return `${month} ${p.day}, ${p.year}`;
}

export function formatArmenianDateWithWeekday(isoDate: string): string {
  const p = getYerevanParts(isoDate);
  if (!p) return isoDate;
  const weekday = ARMENIAN_WEEKDAYS[p.weekdayIndex] ?? "";
  const month = ARMENIAN_MONTHS[p.monthIndex] ?? "";
  return `${weekday}, ${month} ${p.day}, ${p.year}`;
}

export function formatArmenianTime(isoDate: string): string {
  const p = getYerevanParts(isoDate);
  if (!p) return "";
  return `${p.hour}:${p.minute}`;
}

// Ֆիքսված լոկալ (en-US)՝ որպեսզի Node.js սերվերի և բրաուզերի թվերի ձևավորումը միշտ 100% համընկնի (առանց Hydration սխալի)
const AMD_NUMBER_FORMATTER = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

export function formatAmd(amount: number): string {
  if (!amount || amount <= 0) return "Անվճար";
  return `${AMD_NUMBER_FORMATTER.format(Math.round(amount))} ֏`;
}

export function buildGoogleMapsUrl(locationName: string, mapUrl?: string): string {
  if (mapUrl && mapUrl.trim().startsWith("http")) {
    return mapUrl.trim();
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationName)}`;
}

export function buildYandexMapsUrl(locationName: string): string {
  return `https://yandex.com/maps/?text=${encodeURIComponent(locationName)}`;
}

const ARMENIAN_TRANSLIT: Record<string, string> = {
  ա: "a", բ: "b", գ: "g", դ: "d", ե: "e", զ: "z", է: "e", ը: "y", թ: "t",
  ժ: "zh", ի: "i", լ: "l", խ: "kh", ծ: "ts", կ: "k", հ: "h", ձ: "dz", ղ: "gh",
  ճ: "ch", մ: "m", յ: "y", ն: "n", շ: "sh", ո: "o", չ: "ch", պ: "p", ջ: "j",
  ռ: "r", ս: "s", վ: "v", տ: "t", ր: "r", ց: "c", ու: "u", ւ: "v", փ: "p",
  ք: "q", և: "ev", օ: "o", ֆ: "f",
};

export function createCleanSlug(title: string): string {
  const lower = title.toLowerCase().trim();
  let transliterated = "";
  for (let i = 0; i < lower.length; i++) {
    const pair = lower.slice(i, i + 2);
    if (pair === "ու") {
      transliterated += "u";
      i++;
      continue;
    }
    const ch = lower[i];
    transliterated += ARMENIAN_TRANSLIT[ch] ?? ch;
  }

  const base = transliterated
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "hexora-event"}-${suffix}`;
}

export function generateOrderCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `HEX-${num}`;
}

export function generatePassCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "HP";
  for (let i = 0; i < 8; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function isBookingHoldingSeat(booking: {
  rsvp_status: string;
  payment_status: string;
  locked_until: string | null;
}): boolean {
  if (booking.rsvp_status !== "attending") return false;
  if (booking.payment_status === "paid" || booking.payment_status === "free") {
    return true;
  }
  if (booking.payment_status === "pending" && booking.locked_until) {
    return new Date(booking.locked_until).getTime() > Date.now();
  }
  return false;
}
