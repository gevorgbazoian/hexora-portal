"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  QrCode,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";

import { useLanguage } from "@/components/LanguageProvider";

export function HeroInteractiveCard({
  invitationSlug,
  ticketSlug,
}: {
  invitationSlug?: string;
  ticketSlug?: string;
}) {
  const { tr } = useLanguage();
  const [mode, setMode] = useState<"invitation" | "ticket_slot">("invitation");
  const [previewSlot, setPreviewSlot] = useState<0 | 1>(0);

  return (
    <div className="relative w-full max-w-[472px] mx-auto">
      {/* Նուրբ օբսիդիան-ոսկեգույն շրջապատող լուսավորում (առանց նեոնային աղմուկի) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 -z-10 rounded-[40px] opacity-85"
        style={{
          background:
            "radial-gradient(ellipse at 50% 28%, rgba(219, 163, 84, 0.14) 0%, rgba(219, 163, 84, 0.03) 48%, transparent 74%)",
        }}
      />

      {/* Ռեժիմների փոխիչ — մուգ օբսիդիան + ոսկեգույն ակտիվ կոճակ */}
      <div
        className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-[#DBA354]/22 bg-[#10131C]/90 p-1.5 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
        role="tablist"
        aria-label={tr("Ռեժիմի ընտրություն", "Выбор режима", "Select mode")}
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "invitation"}
          onClick={() => setMode("invitation")}
          className={`flex min-h-[50px] items-center justify-center gap-2 rounded-xl px-3.5 text-[16px] font-bold transition-all duration-200 cursor-pointer ${
            mode === "invitation"
              ? "bg-gradient-to-br from-[#ECC074] via-[#D69B46] to-[#BE822F] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.65)]"
              : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#F5F2EB]"
          }`}
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>{tr("Հրավիրատոմս", "Приглашение", "Invitation")}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "ticket_slot"}
          onClick={() => setMode("ticket_slot")}
          className={`flex min-h-[50px] items-center justify-center gap-2 rounded-xl px-3.5 text-[16px] font-bold transition-all duration-200 cursor-pointer ${
            mode === "ticket_slot"
              ? "bg-gradient-to-br from-[#ECC074] via-[#D69B46] to-[#BE822F] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.65)]"
              : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#F5F2EB]"
          }`}
        >
          <Ticket className="h-4 w-4 shrink-0" />
          <span>{tr("Միջոցառում", "Мероприятие", "Event")}</span>
        </button>
      </div>

      {/* Մուգ օբսիդիանային ապակե պրեմիում քարտ՝ սահուն միաձուլված ֆոնին */}
      <div className="obsidian-glass relative overflow-hidden rounded-[26px] p-6 sm:p-7 transition-all duration-300 hover:border-[#E8BA6B]/40">
        {/* Նուրբ ոսկեգույն վերին լուսային եզրագիծ */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#E8BA6B]/80 to-transparent"
        />

        {mode === "invitation" ? (
          <div key="invitation" className="space-y-5 animate-panel-swap">
            {/* Վերին պիտակներ */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DBA354]/35 bg-[#DBA354]/10 px-3.5 py-1 text-[13.5px] font-semibold text-[#F1CD8B]">
                {tr("Անձնական հրավեր", "Личное приглашение", "Personal Invite")}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1 text-[13.5px] font-semibold text-[#5EEAD4]">
                <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                {tr("Ակտիվ անցագիր", "Активный пропуск", "Active Pass")}
              </span>
            </div>

            {/* Վերնագիր */}
            <div className="space-y-1.5">
              <p className="text-[14.5px] font-medium tracking-wide text-[#A6AEBF]">
                {tr("Սրտանց հրավիրում ենք", "От всего сердца приглашаем", "Warmly inviting you to")}
              </p>
              <h3 className="font-serif-armenian text-[26px] sm:text-[28px] font-bold leading-[1.24] text-[#FAF6EE]">
                {tr("Արամի և Անիի Հարսանիք", "Свадьба Арама и Ани", "Aram & Ani's Wedding")}
              </h3>
            </div>

            {/* Ժամ և Սեղան՝ երկու հավասարակշռված բլոկ */}
            <div className="grid grid-cols-2 gap-4 rounded-2xl border border-white/[0.08] bg-[#0B0D14]/75 p-4.5">
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-[13.5px] font-medium text-[#98A0B3]">
                  <Calendar className="h-4 w-4 text-[#DBA354]" />
                  <span>{tr("Ամսաթիվ և ժամ", "Дата и время", "Date & Time")}</span>
                </p>
                <p className="text-[24px] font-bold tracking-tight text-[#FAF6EE]">
                  17:30
                </p>
                <p className="text-[14px] text-[#B4BAC8]">
                  {tr("Դվին Հոլլ", "Двин Холл", "Dvin Hall")}
                </p>
              </div>

              <div className="space-y-1 border-l border-[#DBA354]/20 pl-4">
                <p className="text-[13.5px] font-medium text-[#98A0B3]">
                  {tr("Ձեր սեղանը", "Ваш стол", "Your Table")}
                </p>
                <p className="text-[23px] font-bold tracking-tight text-[#ECC074]">
                  {tr("Սեղան № 7", "Стол № 7", "Table #7")}
                </p>
                <p className="flex items-center gap-1.5 text-[14px] text-[#B4BAC8]">
                  <Users className="h-4 w-4 text-[#DBA354]/85" />
                  <span>{tr("2 հյուր", "2 гостя", "2 guests")}</span>
                </p>
              </div>
            </div>

            {/* Տոմսային նուրբ բաժանարար գիծ */}
            <div className="relative flex items-center py-0.5" aria-hidden="true">
              <div className="w-full border-t border-dashed border-[#DBA354]/28" />
            </div>

            {/* QR Անցագրի բլոկ */}
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#DBA354]/22 bg-[#0B0D14]/80 p-4">
              <div className="min-w-0 space-y-1">
                <p className="text-[13.5px] font-medium text-[#98A0B3]">
                  {tr("Մուտքի անհատական QR", "Именной QR-пропуск", "Personal Entry QR")}
                </p>
                <p className="truncate text-[19px] font-bold text-[#FAF6EE]">
                  {tr("Արմեն Սարգսյան", "Армен Саргсян", "Armen Sargsyan")}
                </p>
                <p className="text-[14px] text-[#B4BAC8]">
                  {tr("Առանց գրանցման՝ 1 հպումով", "Без регистрации — в 1 клик", "No sign-up — in 1 tap")}
                </p>
              </div>

              {/* Տաք փղոսկրագույն շրջանակված QR բլոկ՝ տեսախցիկով ակնթարթային սկանի համար */}
              <div className="flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-2xl border border-[#E8BA6B]/55 bg-[#F6F1E7] p-2 text-[#11131A] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.6)]">
                <QrCode className="h-14 w-14 stroke-[1.75]" />
              </div>
            </div>

            {invitationSlug && (
              <Link
                href={`/e/${invitationSlug}`}
                className="btn-brand flex w-full items-center justify-center gap-2 px-5"
              >
                <span>
                  {tr("Փորձել հրավիրատոմսը", "Открыть пример приглашения", "Try Sample Invitation")}
                </span>
                <ArrowRight className="h-5 w-5" />
              </Link>
            )}
          </div>
        ) : (
          <div key="ticket_slot" className="space-y-5 animate-panel-swap">
            {/* Վերին պիտակներ */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DBA354]/35 bg-[#DBA354]/10 px-3.5 py-1 text-[13.5px] font-semibold text-[#F1CD8B]">
                {tr("Միջոցառում և ժամեր", "Мероприятие и слоты", "Event & Time Slots")}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1 text-[13.5px] font-semibold text-[#5EEAD4]">
                {tr("Մնացել է 10 տեղ", "Осталось 10 мест", "10 seats left")}
              </span>
            </div>

            {/* Վերնագիր և վայր */}
            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 text-[14.5px] font-medium text-[#A6AEBF]">
                <MapPin className="h-4 w-4 shrink-0 text-[#DBA354]" />
                <span>
                  {tr("Սարյան Արվեստանոց, Երևան", "Арт-студия на Сарьяна, Ереван", "Saryan Art Studio, Yerevan")}
                </span>
              </p>
              <h3 className="font-serif-armenian text-[25px] sm:text-[27px] font-bold leading-[1.24] text-[#FAF6EE]">
                {tr("Կավագործության և գինու երեկո", "Вечер керамики и вина", "Pottery & Wine Evening")}
              </h3>
            </div>

            {/* Ինտերակտիվ ժամերի ընտրություն */}
            <div className="space-y-2.5">
              <p className="text-[14px] font-medium text-[#98A0B3]">
                {tr("Ընտրեք հարմար ժամը", "Выберите удобное время", "Choose a convenient slot")}
              </p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "18:00 - 19:30", seats: tr("5 ազատ տեղ", "5 свободных мест", "5 seats left") },
                  { label: "20:00 - 21:30", seats: tr("5 ազատ տեղ", "5 свободных мест", "5 seats left") },
                ].map((slot, idx) => {
                  const active = previewSlot === idx;
                  return (
                    <button
                      key={slot.label}
                      type="button"
                      onClick={() => setPreviewSlot(idx as 0 | 1)}
                      className={`rounded-2xl border px-3.5 py-3 text-center transition-all duration-200 cursor-pointer ${
                        active
                          ? "border-[#E8BA6B] bg-[#DBA354]/14 shadow-[inset_0_1px_0_rgba(243,209,146,0.25)]"
                          : "border-white/10 bg-[#0B0D14]/70 hover:border-[#DBA354]/40 hover:bg-white/[0.04]"
                      }`}
                    >
                      <p
                        className={`flex items-center justify-center gap-1.5 text-[16px] font-bold ${
                          active ? "text-[#F6DCAA]" : "text-[#E6E8EE]"
                        }`}
                      >
                        <Clock className="h-4 w-4 shrink-0 text-[#DBA354]" />
                        <span>{slot.label}</span>
                      </p>
                      <p
                        className={`mt-1 text-[13px] font-medium ${
                          active ? "text-[#ECC074]" : "text-[#98A0B3]"
                        }`}
                      >
                        {active ? tr("Ընտրված է", "Выбрано", "Selected") : slot.seats}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Տոմսային նուրբ բաժանարար գիծ */}
            <div className="relative flex items-center py-0.5" aria-hidden="true">
              <div className="w-full border-t border-dashed border-[#DBA354]/28" />
            </div>

            {/* Պատվերի կոդ և արժեք */}
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#DBA354]/22 bg-[#0B0D14]/80 px-4.5 py-4">
              <div>
                <p className="text-[13.5px] font-medium text-[#98A0B3]">
                  {tr("Պատվերի կոդ", "Код брони", "Booking Code")}
                </p>
                <p className="mt-0.5 text-[23px] font-bold tracking-wide text-[#FAF6EE]">
                  #HEX-1042
                </p>
              </div>
              <div className="text-right">
                <p className="text-[13.5px] font-medium text-[#98A0B3]">
                  {tr("Մասնակցություն", "Участие", "Entry Fee")}
                </p>
                <p className="mt-0.5 text-[24px] font-extrabold text-[#ECC074]">
                  {tr("12,000 ֏", "12,000 AMD", "12,000 AMD")}
                </p>
              </div>
            </div>

            {ticketSlug && (
              <Link
                href={`/e/${ticketSlug}`}
                className="btn-brand flex w-full items-center justify-center gap-2 px-5"
              >
                <span>
                  {tr("Ամրագրել տեղը հիմա", "Забронировать место", "Reserve Seat Now")}
                </span>
                <ArrowRight className="h-5 w-5" />
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
