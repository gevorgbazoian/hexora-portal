import { getCurrentOrganizerIdServer } from "@/lib/organizer-auth";
import { getUserProfileSnapshot } from "@/lib/db/repository";
import { UserProfileClient } from "@/components/UserProfileClient";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const organizerId = await getCurrentOrganizerIdServer();
  const initialProfile = await getUserProfileSnapshot({ organizerId });

  return <UserProfileClient initialProfile={initialProfile} />;
}
