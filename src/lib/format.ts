import type { Locale } from "@/lib/i18n/types";

const MONTHS_BY_LOCALE: Record<Locale, string[]> = {
  hy: [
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
  ],
  ru: [
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря",
  ],
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
};

const WEEKDAYS_BY_LOCALE: Record<Locale, string[]> = {
  hy: [
    "Կիրակի",
    "Երկուշաբթի",
    "Երեքշաբթի",
    "Չորեքշաբթի",
    "Հինգշաբթի",
    "Ուրբաթ",
    "Շաբաթ",
  ],
  ru: [
    "Воскресенье",
    "Понедельник",
    "Вторник",
    "Среда",
    "Четверг",
    "Пятница",
    "Суббота",
  ],
  en: [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ],
};

// Հայաստանը (Asia/Yerevan) մշտապես UTC+4 է՝ առանց ամառային/ձմեռային ժամի անցման։
// Մաքուր մաթեմատիկական UTC+4 հաշվարկը բացառում է Node.js և բրաուզերների Intl ICU տարբերությունները (0 hydration սխալ)։
const YEREVAN_OFFSET_MS = 4 * 60 * 60 * 1000;

function getYerevanParts(isoDate: string) {
  if (!isoDate || typeof isoDate !== "string") return null;
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;
  const shifted = new Date(date.getTime() + YEREVAN_OFFSET_MS);
  return {
    day: shifted.getUTCDate(),
    monthIndex: shifted.getUTCMonth(),
    year: shifted.getUTCFullYear(),
    weekdayIndex: shifted.getUTCDay(),
    hour: String(shifted.getUTCHours()).padStart(2, "0"),
    minute: String(shifted.getUTCMinutes()).padStart(2, "0"),
  };
}

export function formatArmenianDate(
  isoDate: string,
  locale: Locale = "hy"
): string {
  const p = getYerevanParts(isoDate);
  if (!p) return isoDate;
  const month = MONTHS_BY_LOCALE[locale]?.[p.monthIndex] ?? "";
  if (locale === "ru") {
    return `${p.day} ${month} ${p.year}`;
  }
  return `${month} ${p.day}, ${p.year}`;
}

export function formatArmenianDateWithWeekday(
  isoDate: string,
  locale: Locale = "hy"
): string {
  const p = getYerevanParts(isoDate);
  if (!p) return isoDate;
  const weekday = WEEKDAYS_BY_LOCALE[locale]?.[p.weekdayIndex] ?? "";
  const formattedDate = formatArmenianDate(isoDate, locale);
  return `${weekday}, ${formattedDate}`;
}

export function formatArmenianTime(isoDate: string): string {
  const p = getYerevanParts(isoDate);
  if (!p) return "";
  return `${p.hour}:${p.minute}`;
}

// Մաքուր թվերի ձևավորում՝ առանց Intl տարբերությունների (0 Hydration սխալ բոլոր բրաուզերներում)
export function formatAmd(amount: number, locale: Locale = "hy"): string {
  if (!amount || amount <= 0) {
    if (locale === "ru") return "Бесплатно";
    if (locale === "en") return "Free";
    return "Անվճար";
  }
  const rounded = Math.round(amount).toString();
  const formatted = rounded.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return locale === "en" ? `${formatted} AMD` : `${formatted} ֏`;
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
