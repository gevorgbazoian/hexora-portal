import { Suspense } from "react";
import { listAdminBookings, listAdminEvents } from "@/lib/db/repository";
import { isAdminServerAuthenticated } from "@/lib/admin-auth";
import { isSupabaseConfigured } from "@/lib/supabase";
import { isPostgresConfigured } from "@/lib/db/postgres";
import { isTelegramConfigured } from "@/lib/telegram";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authenticated = await isAdminServerAuthenticated();

  // Անվտանգություն․ մինչև մուտքի հաստատումը հյուրերի ցանկն ու փակ հրավերները երբեք չեն ուղարկվում բրաուզեր
  const [events, bookings] = authenticated
    ? await Promise.all([listAdminEvents(), listAdminBookings()])
    : [[], []];

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#08090D] flex items-center justify-center text-[18px] text-[#C5CBD8]">
          Բեռնվում է կազմակերպչի վահանակը...
        </div>
      }
    >
      <AdminDashboardClient
        initialAuthenticated={authenticated}
        initialEvents={events}
        initialBookings={bookings}
        supabaseEnabled={isPostgresConfigured() || isSupabaseConfigured()}
        telegramEnabled={isTelegramConfigured()}
      />
    </Suspense>
  );
}
