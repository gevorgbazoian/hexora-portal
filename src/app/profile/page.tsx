import {
  getOrganizerById,
  getUserProfileSnapshot,
  listOrganizerBookings,
  listOrganizerEvents,
} from "@/lib/db/repository";
import { getCurrentOrganizerIdServer } from "@/lib/organizer-auth";
import { OrganizerWorkspaceClient } from "@/components/OrganizerWorkspaceClient";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ create?: string }>;
}) {
  const [organizerId, sp] = await Promise.all([
    getCurrentOrganizerIdServer(),
    searchParams,
  ]);

  const organizer = organizerId ? await getOrganizerById(organizerId) : null;

  const [events, bookings, profileSnapshot] = organizer
    ? await Promise.all([
        listOrganizerEvents(organizer.id),
        listOrganizerBookings(organizer.id),
        getUserProfileSnapshot({ organizerId: organizer.id }),
      ])
    : [[], [], null];

  return (
    <OrganizerWorkspaceClient
      workspaceMode="organizer"
      initialOrganizer={organizer}
      initialEvents={events}
      initialBookings={bookings}
      initialParticipations={profileSnapshot?.participations || []}
      initialCreateParam={sp?.create || null}
    />
  );
}
