import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getEventWorkspaceByManageToken } from "@/lib/db/repository";
import { getServerLocale } from "@/lib/i18n/server";
import { pickLocale } from "@/lib/i18n/dictionaries";
import { OrganizerWorkspaceClient } from "@/components/OrganizerWorkspaceClient";

export const dynamic = "force-dynamic";

export default async function ManageEventByTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const [{ token }, locale] = await Promise.all([params, getServerLocale()]);
  const workspace = await getEventWorkspaceByManageToken(token);

  if (!workspace) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#08090D] flex items-center justify-center text-[18px] text-[#C5CBD8]">
          {pickLocale(
            locale,
            "Բեռնվում է կառավարման էջը...",
            "Загрузка страницы управления...",
            "Loading management workspace..."
          )}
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
