import { cookies } from "next/headers";
import { LOCALE_COOKIE_NAME, Locale, normalizeLocale } from "./types";

export async function getServerLocale(): Promise<Locale> {
  try {
    const store = await cookies();
    const raw = store.get(LOCALE_COOKIE_NAME)?.value;
    return normalizeLocale(raw);
  } catch {
    return "hy";
  }
}
