import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getEventWorkspaceByManageToken } from "@/lib/db/repository";
import { OrganizerWorkspaceClient } from "@/components/OrganizerWorkspaceClient";

export const dynamic = "force-dynamic";

export default async function ManageEventByTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const workspace = await getEventWorkspaceByManageToken(token);

  if (!workspace) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#08090D] flex items-center justify-center text-[18px] text-[#C5CBD8]">
          Բեռնվում է կառավարման էջը...
        </div>
      }
    >
      <OrganizerWorkspaceClient
        workspaceMode="manage_token"
        initialOrganizer={null}
        initialEvents={[workspace.event]}
        initialBookings={workspace.bookings}
        manageToken={token}
      />
    </Suspense>
  );
}
