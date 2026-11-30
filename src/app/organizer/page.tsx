import { Suspense } from "react";
import {
  getOrganizerById,
  listOrganizerBookings,
  listOrganizerEvents,
} from "@/lib/db/repository";
import { getCurrentOrganizerIdServer } from "@/lib/organizer-auth";
import { OrganizerWorkspaceClient } from "@/components/OrganizerWorkspaceClient";

export const dynamic = "force-dynamic";

export default async function OrganizerPage() {
  const organizerId = await getCurrentOrganizerIdServer();
  const organizer = organizerId ? await getOrganizerById(organizerId) : null;

  // Տվյալների խիստ տարանջատում․ կազմակերպիչը տեսնում է ՄԻԱՅՆ իր սեփական իրադարձությունները
  const [events, bookings] = organizer
    ? await Promise.all([
        listOrganizerEvents(organizer.id),
        listOrganizerBookings(organizer.id),
      ])
    : [[], []];

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#08090D] flex items-center justify-center text-[18px] text-[#C5CBD8]">
          Բեռնվում է կազմակերպչի կաբինետը...
        </div>
      }
    >
      <OrganizerWorkspaceClient
        workspaceMode="organizer"
        initialOrganizer={organizer}
        initialEvents={events}
        initialBookings={bookings}
      />
    </Suspense>
  );
}
