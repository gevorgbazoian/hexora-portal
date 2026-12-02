export type Locale = "hy" | "ru" | "en";

export const LOCALE_COOKIE_NAME = "hexora_locale";
export const LOCALE_STORAGE_KEY = "hexora_locale";

export const SUPPORTED_LOCALES: Array<{ code: Locale; label: string; name: string }> = [
  { code: "hy", label: "HY", name: "Հայերեն" },
  { code: "ru", label: "RU", name: "Русский" },
  { code: "en", label: "EN", name: "English" },
];

export function normalizeLocale(raw?: string | null): Locale {
  const val = (raw || "").trim().toLowerCase();
  if (val === "ru" || val.startsWith("ru-")) return "ru";
  if (val === "en" || val.startsWith("en-")) return "en";
  return "hy";
}
