import { Suspense } from "react";
import {
  listAdminBookings,
  listAdminEvents,
  listAdminUsers,
} from "@/lib/db/repository";
import { isAdminServerAuthenticated } from "@/lib/admin-auth";
import { isSupabaseConfigured } from "@/lib/supabase";
import { isPostgresConfigured } from "@/lib/db/postgres";
import { isTelegramConfigured } from "@/lib/telegram";
import { getServerLocale } from "@/lib/i18n/server";
import { pickLocale } from "@/lib/i18n/dictionaries";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [authenticated, locale] = await Promise.all([
    isAdminServerAuthenticated(),
    getServerLocale(),
  ]);

  // Անվտանգություն․ մինչև մուտքի հաստատումը հյուրերի ցանկն ու փակ հրավերները երբեք չեն ուղարկվում բրաուզեր
  const [events, bookings, users] = authenticated
    ? await Promise.all([
        listAdminEvents(),
        listAdminBookings(),
        listAdminUsers(),
      ])
    : [[], [], []];

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#08090D] flex items-center justify-center text-[18px] text-[#C5CBD8]">
          {pickLocale(
            locale,
            "Բեռնվում է ադմին վահանակը...",
            "Загрузка панели администратора...",
            "Loading admin dashboard..."
          )}
        </div>
      }
    >
      <AdminDashboardClient
        initialAuthenticated={authenticated}
        initialEvents={events}
        initialBookings={bookings}
        initialUsers={users}
        supabaseEnabled={isPostgresConfigured() || isSupabaseConfigured()}
        telegramEnabled={isTelegramConfigured()}
      />
    </Suspense>
  );
}
