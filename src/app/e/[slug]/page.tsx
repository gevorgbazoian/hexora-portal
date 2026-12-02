import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEventBySlug } from "@/lib/db/repository";
import { formatArmenianDate, formatArmenianTime } from "@/lib/format";
import { getServerLocale } from "@/lib/i18n/server";
import { pickLocale } from "@/lib/i18n/dictionaries";
import { localizeEventContent } from "@/lib/i18n/event-content-i18n";
import { EventClientView } from "@/components/EventClientView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ guest?: string }>;
}): Promise<Metadata> {
  const [{ slug }, { guest }, locale] = await Promise.all([
    params,
    searchParams,
    getServerLocale(),
  ]);
  const rawEvent = await getEventBySlug(slug);

  if (!rawEvent) {
    return {
      title: pickLocale(
        locale,
        "Հրավիրատոմսը չի գտնվել — HEXORA PORTAL",
        "Приглашение не найдено — HEXORA PORTAL",
        "Invitation not found — HEXORA PORTAL"
      ),
    };
  }

  const event = localizeEventContent(rawEvent, locale);

  const dateText = `${formatArmenianDate(event.event_date, locale)}, ${formatArmenianTime(event.event_date)}`;
  const guestGreeting =
    typeof guest === "string" && guest.trim()
      ? pickLocale(
          locale,
          `Սիրելի ${guest.trim()}, `,
          `Уважаемый(ая) ${guest.trim()}, `,
          `Dear ${guest.trim()}, `
        )
      : "";
  const description = `${guestGreeting}${dateText} • ${event.location_name}`;
  const ogLocale =
    locale === "ru" ? "ru_RU" : locale === "en" ? "en_US" : "hy_AM";

  return {
    title: `${event.title} — HEXORA PORTAL`,
    description,
    robots: event.is_demo
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      title: event.title,
      description,
      type: "website",
      locale: ogLocale,
      siteName: "HEXORA PORTAL",
    },
    twitter: {
      card: "summary_large_image",
      title: event.title,
      description,
    },
  };
}

export default async function EventPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ guest?: string }>;
}) {
  const [{ slug }, { guest }] = await Promise.all([params, searchParams]);
  const event = await getEventBySlug(slug);

  if (!event) {
    notFound();
  }

  return (
    <EventClientView
      initialEvent={event}
      invitedGuestName={typeof guest === "string" ? guest : undefined}
    />
  );
}
