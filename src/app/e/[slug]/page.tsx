import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEventBySlug } from "@/lib/db/repository";
import { formatArmenianDate, formatArmenianTime } from "@/lib/format";
import { EventClientView } from "@/components/EventClientView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ guest?: string }>;
}): Promise<Metadata> {
  const [{ slug }, { guest }] = await Promise.all([params, searchParams]);
  const event = await getEventBySlug(slug);

  if (!event) {
    return {
      title: "Հրավիրատոմսը չի գտնվել — HEXORA PORTAL",
    };
  }

  const dateText = `${formatArmenianDate(event.event_date)}, ${formatArmenianTime(event.event_date)}`;
  const guestGreeting =
    typeof guest === "string" && guest.trim()
      ? `Սիրելի ${guest.trim()}, `
      : "";
  const description = `${guestGreeting}${dateText} • ${event.location_name}`;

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
      locale: "hy_AM",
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
