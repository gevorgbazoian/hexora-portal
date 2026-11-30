"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Heart,
  MapPin,
  Navigation,
  Sparkles,
  Ticket,
  Timer,
  Upload,
  Users,
  XCircle,
} from "lucide-react";
import { ArmenianOrnament } from "@/components/ArmenianOrnament";
import { HexoraSignatureBar } from "@/components/SiteFooter";
import { BookingPass, EventWithAvailability } from "@/types/portal";
import {
  buildGoogleMapsUrl,
  buildYandexMapsUrl,
  formatAmd,
  formatArmenianDateWithWeekday,
  formatArmenianTime,
} from "@/lib/format";
import { getEventTheme } from "@/lib/themes";
import {
  formatPhoneLiveInput,
  validateGuestContact,
} from "@/lib/contact-validation";

interface PendingPaymentState {
  booking: BookingPass;
  groupCode: string;
  passesCount: number;
  totalAmountAmd: number;
  slotLabel: string | null;
}

export function EventClientView({
  initialEvent,
  invitedGuestName,
}: {
  initialEvent: EventWithAvailability;
  invitedGuestName?: string;
}) {
  const router = useRouter();
  const [event, setEvent] = useState<EventWithAvailability>(initialEvent);

  // Ընդհանուր դաշտեր
  const [rsvpStatus, setRsvpStatus] = useState<"attending" | "declined">(
    "attending"
  );
  const [guestName, setGuestName] = useState(invitedGuestName?.trim() || "");
  const [companionNames, setCompanionNames] = useState<string[]>([]);
  const [guestContact, setGuestContact] = useState("");
  const [guestsPreset, setGuestsPreset] = useState<1 | 2 | 3 | 4>(1);
  const [extraGuestsCount, setExtraGuestsCount] = useState(4);
  const [wishText, setWishText] = useState("");

  // Տոմս / Սլոթ ռեժիմի դաշտեր
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(
    initialEvent.slots.find((s) => s.remaining_count > 0)?.id ??
      initialEvent.slots[0]?.id ??
      null
  );

  // Վիճակներ
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [declinedDone, setDeclinedDone] = useState(false);

  // Վճարման քայլի վիճակ
  const [pendingPayment, setPendingPayment] =
    useState<PendingPaymentState | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(15 * 60);
  const [copiedDetails, setCopiedDetails] = useState(false);
  const [copiedOrder, setCopiedOrder] = useState(false);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [confirmingPay, setConfirmingPay] = useState(false);

  const guestsCount = guestsPreset === 4 ? extraGuestsCount : guestsPreset;
  const isInvitation = event.mode === "invitation";

  function handleCompanionNameChange(companionIndex: number, value: string) {
    setCompanionNames((prev) => {
      const next = [...prev];
      while (next.length <= companionIndex) next.push("");
      next[companionIndex] = value;
      return next;
    });
  }

  const selectedSlot = useMemo(
    () => event.slots.find((s) => s.id === selectedSlotId) || null,
    [event.slots, selectedSlotId]
  );

  const availableSeatsForSelection = selectedSlot
    ? selectedSlot.remaining_count
    : event.remaining_count;

  const estimatedTotalAmd =
    !isInvitation && event.price_amd > 0
      ? event.price_amd * guestsCount + (event.service_fee_amd || 0)
      : 0;

  // Կենդանի հետհաշվարկ մինչև միջոցառումը (հիդրատացիայի անվտանգությամբ)
  const [countdown, setCountdown] = useState<{
    days: number;
    hours: number;
    minutes: number;
    started: boolean;
  } | null>(null);

  useEffect(() => {
    const computeCountdown = () => {
      const targetMs = new Date(event.event_date).getTime();
      const diffMs = targetMs - Date.now();
      if (Number.isNaN(targetMs) || diffMs <= 0) {
        setCountdown({ days: 0, hours: 0, minutes: 0, started: true });
        return;
      }
      const totalMinutes = Math.floor(diffMs / 60000);
      const days = Math.floor(totalMinutes / (60 * 24));
      const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
      const minutes = totalMinutes % 60;
      setCountdown({ days, hours, minutes, started: false });
    };

    computeCountdown();
    const timer = setInterval(computeCountdown, 30000);
    return () => clearInterval(timer);
  }, [event.event_date]);

  function handleDownloadCalendarIcs() {
    const startDate = new Date(event.event_date);
    if (Number.isNaN(startDate.getTime())) return;
    const endDate = new Date(startDate.getTime() + 3 * 60 * 60 * 1000);

    const toIcsUtc = (d: Date) =>
      d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

    const esc = (s: string) =>
      s
        .replace(/\\/g, "\\\\")
        .replace(/;/g, "\\;")
        .replace(/,/g, "\\,")
        .replace(/\r?\n/g, "\\n");

    const pageUrl =
      typeof window !== "undefined" ? window.location.href : "";
    const descriptionText = [
      event.description,
      pageUrl ? `Հրավիրատոմսի հղում՝ ${pageUrl}` : "",
      "HEXORA PORTAL — Հրավեր ու անցագիր • Ստեղծված է HEXORA-ի կողմից • Հայաստան",
    ]
      .filter(Boolean)
      .join("\n\n");

    const icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Hexora Creative Laboratory//HEXORA PORTAL//HY",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${event.id}@hexora.am`,
      `DTSTAMP:${toIcsUtc(new Date())}`,
      `DTSTART:${toIcsUtc(startDate)}`,
      `DTEND:${toIcsUtc(endDate)}`,
      `SUMMARY:${esc(event.title)}`,
      `LOCATION:${esc(event.location_name)}`,
      `DESCRIPTION:${esc(descriptionText)}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT2H",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(event.title)}`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([icsLines], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${event.slug}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // Կենդանի տեղերի հաշվիչի թարմացում յուրաքանչյուր 15 վայրկյանը մեկ
  useEffect(() => {
    if (isInvitation || pendingPayment) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/events/${event.slug}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          if (data.event) setEvent(data.event);
        }
      } catch {
        // Չենք ընդհատում օգտատիրոջ գործողությունը
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [event.slug, isInvitation, pendingPayment]);

  // 15-րոպեանոց սառեցման հետհաշվարկ
  useEffect(() => {
    if (!pendingPayment?.booking.locked_until) return;

    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor(
          (new Date(pendingPayment.booking.locked_until!).getTime() -
            Date.now()) /
            1000
        )
      );
      setSecondsLeft(diff);
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [pendingPayment]);

  const formattedCountdown = useMemo(() => {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }, [secondsLeft]);

  async function handleCopyText(text: string, type: "details" | "order") {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "details") {
        setCopiedDetails(true);
        setTimeout(() => setCopiedDetails(false), 2500);
      } else {
        setCopiedOrder(true);
        setTimeout(() => setCopiedOrder(false), 2500);
      }
    } catch {
      // Fallback
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    setReceiptFile(file);
    if (file && file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setReceiptPreview(url);
    } else {
      setReceiptPreview(null);
    }
  }

  async function handleSubmitBooking(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!guestName.trim() || guestName.trim().length < 2) {
      setErrorMsg("Խնդրում ենք գրել Ձեր անունը և ազգանունը։");
      return;
    }

    const contactCheck = validateGuestContact(guestContact, {
      required: !isInvitation && rsvpStatus === "attending",
    });
    if (!contactCheck.valid) {
      setErrorMsg(
        contactCheck.error || "Խնդրում ենք մուտքագրել ճիշտ հեռախոսահամար։"
      );
      return;
    }

    if (!isInvitation && event.slots.length > 0 && !selectedSlotId) {
      setErrorMsg("Խնդրում ենք ընտրել ժամային սլոթը։");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_slug: event.slug,
          slot_id: isInvitation ? null : selectedSlotId,
          guest_name: guestName.trim(),
          companion_names:
            rsvpStatus === "declined"
              ? []
              : Array.from(
                  { length: Math.max(0, guestsCount - 1) },
                  (_, idx) => (companionNames[idx] || "").trim()
                ),
          guest_contact: guestContact.trim(),
          guests_count: rsvpStatus === "declined" ? 1 : guestsCount,
          rsvp_status: isInvitation ? rsvpStatus : "attending",
          wish_text: wishText.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Չհաջողվեց ավարտել գործողությունը։");
        setSubmitting(false);
        return;
      }

      if (data.event) {
        setEvent(data.event);
      }

      const createdBooking = data.booking as BookingPass;

      // Եթե հյուրը չի կարող գալ հրավիրատոմսին
      if (isInvitation && rsvpStatus === "declined") {
        setDeclinedDone(true);
        setSubmitting(false);
        return;
      }

      // Եթե վճարովի միջոցառում է՝ անցնում ենք վճարման քայլին (15 րոպե պահումով)
      if (createdBooking.payment_status === "pending" && data.total_amount_amd > 0) {
        setPendingPayment({
          booking: createdBooking,
          groupCode: data.group_code || createdBooking.group_code || createdBooking.order_code,
          passesCount: Array.isArray(data.passes) ? data.passes.length : guestsCount,
          totalAmountAmd: data.total_amount_amd,
          slotLabel: selectedSlot?.slot_label || null,
        });
        setSubmitting(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      // Անվճար կամ հրավիրատոմս՝ անմիջապես բացում ենք անհատական QR անցագիրը
      router.push(`/p/${createdBooking.pass_code}`);
    } catch {
      setErrorMsg("Կապի խնդիր։ Խնդրում ենք փորձել կրկին։");
      setSubmitting(false);
    }
  }

  async function handleConfirmPayment() {
    if (!pendingPayment) return;
    setErrorMsg(null);
    setConfirmingPay(true);

    try {
      const formData = new FormData();
      if (receiptFile) {
        formData.append("receipt", receiptFile);
      }

      const res = await fetch(
        `/api/bookings/${pendingPayment.booking.id}/pay`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Չհաջողվեց ուղարկել վճարման տվյալները։");
        setConfirmingPay(false);
        return;
      }

      router.push(`/p/${pendingPayment.booking.pass_code}`);
    } catch {
      setErrorMsg("Կապի խնդիր։ Խնդրում ենք փորձել կրկին։");
      setConfirmingPay(false);
    }
  }

  // ՎՃԱՐՄԱՆ ՔԱՅԼ (Եթե վճարովի միջոցառում է)
  if (pendingPayment) {
    return (
      <div className="relative min-h-screen bg-[#08090D] px-4 py-8 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 h-[420px] -z-10"
          style={{
            background:
              "radial-gradient(ellipse 70% 60% at 50% 0%, rgba(219, 163, 84, 0.09) 0%, transparent 100%)",
          }}
        />
        <div className="mx-auto max-w-xl">
          <div className="obsidian-glass relative overflow-hidden rounded-[28px] p-6 sm:p-8 animate-fade-up">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#E8BA6B]/85 to-transparent" />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#DBA354]/40 bg-[#DBA354]/14 px-4 py-1.5 text-[15px] font-bold text-[#F3D192]">
                <Timer className="h-5 w-5 text-[#E8BA6B]" />
                Տեղը պահված է՝ {formattedCountdown}
              </span>
              <span className="text-[15px] font-medium text-[#98A0B3]">
                Քայլ 2 / 2 • Վճարում
              </span>
            </div>

            <h1 className="font-serif-armenian mt-5 text-[28px] font-bold text-[#FAF6EE] sm:text-[32px]">
              Ավարտեք վճարումը
            </h1>
            <p className="mt-1.5 text-[17px] leading-relaxed text-[#B8BECB]">
              Ձեր տեղը ժամանակավորապես պահված է 15 րոպեով։ Կատարեք փոխանցումը,
              կցեք կտրոնը և սեղմեք «Վճարել եմ»։
            </p>

            {/* Պատվերի կոդ և գումար */}
            <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#DBA354]/28 bg-[#0B0D14]/85 p-5 sm:grid-cols-2">
              <div>
                <p className="text-[14px] font-medium text-[#98A0B3]">
                  Պատվերի կոդ
                </p>
                <div className="mt-1.5 flex items-center gap-2.5">
                  <span className="text-[28px] font-extrabold tracking-wide text-[#FAF6EE]">
                    #{pendingPayment.groupCode}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(`#${pendingPayment.groupCode}`, "order")
                    }
                    className="rounded-xl border border-white/15 bg-white/[0.04] p-2.5 text-[#D8DCE6] transition hover:border-[#E8BA6B]/60 hover:text-[#FAF6EE] cursor-pointer"
                    title="Պատճենել կոդը"
                  >
                    {copiedOrder ? (
                      <Check className="h-4 w-4 text-[#34D399]" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="border-t border-[#DBA354]/20 pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                <p className="text-[14px] font-medium text-[#98A0B3]">
                  Վճարման գումար ({pendingPayment.passesCount} անցագիր)
                </p>
                <p className="mt-1 text-[30px] font-extrabold text-[#ECC074]">
                  {formatAmd(pendingPayment.totalAmountAmd)}
                </p>
                {pendingPayment.slotLabel && (
                  <p className="mt-0.5 text-[14px] text-[#B8BECB]">
                    Ժամ՝ {pendingPayment.slotLabel}
                  </p>
                )}
              </div>
            </div>

            {/* Idram / քարտային ռեկվիզիտներ */}
            <div className="mt-5 rounded-2xl border border-white/[0.1] bg-[#0B0D14]/85 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <p className="text-[16px] font-bold text-[#FAF6EE]">
                  Վճարման տվյալներ (Idram կամ քարտ)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      event.payment_details || "Idram / քարտային տվյալներ",
                      "details"
                    )
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DBA354]/45 bg-[#DBA354]/14 px-3.5 text-[15px] font-semibold text-[#F3D192] transition hover:border-[#E8BA6B] hover:bg-[#DBA354]/22 cursor-pointer"
                >
                  {copiedDetails ? (
                    <>
                      <Check className="h-4 w-4 text-[#34D399]" />
                      Պատճենված է
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Պատճենել
                    </>
                  )}
                </button>
              </div>
              <pre className="mt-3.5 whitespace-pre-wrap rounded-xl border border-white/[0.07] bg-[#121622]/90 p-4 font-sans text-[18px] font-semibold leading-relaxed text-[#FAF6EE]">
                {event.payment_details ||
                  "Կազմակերպիչը վճարման տվյալները դեռ չի լրացրել։"}
              </pre>
              <p className="mt-2.5 text-[14px] text-[#98A0B3]">
                Փոխանցման նպատակի դաշտում ցանկալի է նշել՝{" "}
                <strong className="text-[#ECC074]">
                  #{pendingPayment.groupCode}
                </strong>
              </p>
            </div>

            {/* Կտրոն կցելու դաշտ */}
            <div className="mt-5">
              <label className="block text-[17px] font-bold text-[#FAF6EE]">
                Կցել վճարման կտրոնը (նկար կամ փաստաթուղթ)
              </label>
              <label className="mt-2.5 flex min-h-[116px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DBA354]/45 bg-[#0B0D14]/75 p-5 text-center transition hover:border-[#E8BA6B]/80 hover:bg-[#DBA354]/[0.06]">
                <Upload className="h-8 w-8 text-[#ECC074]" />
                <span className="mt-2 text-[17px] font-semibold text-[#FAF6EE]">
                  {receiptFile
                    ? receiptFile.name
                    : "Սեղմեք՝ կտրոնի նկարը ընտրելու համար"}
                </span>
                <span className="mt-1 text-[14px] text-[#98A0B3]">
                  Հեռախոսի սքրինշոթ կամ բանկային կտրոն
                </span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {receiptPreview && (
                <div className="mt-3 overflow-hidden rounded-2xl border border-white/15 bg-[#0B0D14] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={receiptPreview}
                    alt="Վճարման կտրոնի նախադիտում"
                    className="max-h-56 w-full rounded-xl object-contain"
                  />
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="mt-4 rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/12 p-4 text-[16px] font-semibold text-[#FCA5A5]">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              onClick={handleConfirmPayment}
              disabled={confirmingPay || secondsLeft === 0}
              className="btn-brand mt-6 flex w-full items-center justify-center gap-2 px-6 text-[19px] cursor-pointer"
            >
              <CheckCircle2 className="h-6 w-6" />
              <span>
                {confirmingPay ? "Ուղարկվում է..." : "Վճարել եմ"}
              </span>
            </button>

            {secondsLeft === 0 && (
              <p className="mt-3 text-center text-[16px] font-semibold text-[#FCA5A5]">
                15 րոպեն ավարտվեց։ Խնդրում ենք թարմացնել էջը և նորից ընտրել
                տեղը։
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Եթե հյուրը նշել է «Ցավոք չեմ կարողանա»
  if (declinedDone) {
    return (
      <div className="relative min-h-screen bg-[#08090D] px-4 py-12 flex items-center justify-center">
        <div className="obsidian-glass relative overflow-hidden max-w-lg w-full rounded-[28px] p-8 text-center animate-fade-up">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#E8BA6B]/85 to-transparent" />
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#DBA354]/40 bg-[#DBA354]/15 text-[#ECC074]">
            <Heart className="h-8 w-8" />
          </div>
          <h1 className="font-serif-armenian mt-5 text-[28px] font-bold text-[#FAF6EE]">
            Շնորհակալություն տեղեկացնելու համար
          </h1>
          <p className="mt-3 text-[18px] leading-relaxed text-[#B8BECB]">
            Ձեր պատասխանը և բարեմաղթանքը փոխանցվել են տանտերերին։ Հուսով ենք՝
            շուտով կհանդիպենք այլ գեղեցիկ առիթով։
          </p>
          <Link
            href="/"
            className="btn-brand mt-7 inline-flex items-center justify-center px-7"
          >
            Վերադառնալ գլխավոր էջ
          </Link>
        </div>
      </div>
    );
  }

  const scheduleItems =
    event.schedule_items && event.schedule_items.length > 0
      ? event.schedule_items
      : [];

  const theme = getEventTheme(event.theme_preset);

  return (
    <div className={`relative min-h-screen px-4 py-6 sm:py-10 ${theme.pageBg}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[480px] -z-10"
        style={{
          background:
            "radial-gradient(ellipse 75% 58% at 50% 0%, rgba(219, 163, 84, 0.085) 0%, transparent 100%)",
        }}
      />
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Նուրբ վերին հղում (միայն ցուցադրական օրինակների համար, իսկ իրական հրավերների ու միջոցառումների վրա մնում է մաքուր) */}
        {event.is_demo && (
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-[16px] font-medium text-[#C3C9D6] transition hover:bg-white/[0.05] hover:text-[#FAF6EE]"
            >
              <ArrowLeft className="h-5 w-5" />
              <span>Գլխավոր էջ</span>
            </Link>
            <span className="text-[14px] font-semibold tracking-[0.06em] text-[#E6B768]">
              HEXORA PORTAL
            </span>
          </div>
        )}

        {/* Հիմնական Թեմատիկ Քարտ (Դասական Արիստոկրատական / Ջերմ Ընտանեկան / Երեկոյան Գիշերային) */}
        <article
          className={`relative overflow-hidden rounded-[28px] p-6 sm:p-9 animate-fade-up ${theme.cardClass}`}
        >
          {/* Վերին ոսկեգույն/շամպայն նուրբ լուսային գիծ */}
          <div
            className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${theme.topBarGradient}`}
          />

          {/* Վերնագրի հատված */}
          <div className="text-center">
            <div
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[15px] font-semibold ${theme.badgeClass}`}
            >
              {isInvitation ? (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Տոնական հրավիրատոմս</span>
                </>
              ) : (
                <>
                  <Ticket className="h-4 w-4" />
                  <span>Միջոցառման ամրագրում</span>
                </>
              )}
            </div>

            <h1
              className={`font-serif-armenian mt-4 text-[30px] font-bold leading-tight sm:text-[38px] ${theme.headingText}`}
            >
              {event.title}
            </h1>

            <ArmenianOrnament color={theme.ogBorder} className="mt-4" />

            {invitedGuestName?.trim() && (
              <p
                className={`font-serif-armenian mt-3 text-[23px] font-semibold ${theme.accentText}`}
              >
                {`Սիրելի ${invitedGuestName.trim()},`}
              </p>
            )}

            {event.description && (
              <p
                className={`mx-auto mt-4 max-w-xl text-[18px] leading-relaxed ${theme.bodyText}`}
              >
                {event.description}
              </p>
            )}
          </div>

          {/* Կենդանի հետհաշվարկ և «Ավելացնել օրացույցում» (.ics) */}
          <div
            className={`mt-7 flex flex-col items-center justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:px-6 ${theme.innerBox}`}
          >
            <div className="min-w-0 text-center sm:text-left">
              <p className={`text-[14px] font-medium ${theme.mutedText}`}>
                {countdown?.started
                  ? "Օրվա կարգավիճակ"
                  : "Միջոցառմանը մնաց"}
              </p>
              <p
                className={`mt-1 text-[19px] sm:text-[21px] font-extrabold ${theme.accentText}`}
              >
                {!countdown
                  ? `${formatArmenianDateWithWeekday(event.event_date)}`
                  : countdown.started
                  ? "Միջոցառումն արդեն սկսվել է"
                  : `${countdown.days} օր, ${countdown.hours} ժամ, ${countdown.minutes} րոպե`}
              </p>
            </div>

            <button
              type="button"
              onClick={handleDownloadCalendarIcs}
              className={`inline-flex min-h-[50px] w-full shrink-0 whitespace-nowrap sm:w-auto items-center justify-center gap-2 rounded-xl px-4.5 text-[15.5px] font-bold transition cursor-pointer ${theme.mapPrimaryBtn}`}
            >
              <CalendarPlus className={`h-5 w-5 shrink-0 ${theme.accentText}`} />
              <span>Ավելացնել օրացույցում</span>
            </button>
          </div>

          {/* Օր, ժամ և վայր */}
          <div
            className={`mt-5 grid gap-5 rounded-2xl p-5 sm:grid-cols-2 sm:p-6 ${theme.innerBox}`}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${theme.iconBox}`}
              >
                <Calendar className="h-6 w-6" />
              </div>
              <div>
                <p className={`text-[14px] font-medium ${theme.mutedText}`}>
                  Օրը և ժամը
                </p>
                <p className={`mt-0.5 text-[19px] font-bold ${theme.headingText}`}>
                  {formatArmenianDateWithWeekday(event.event_date)}
                </p>
                <p className={`mt-0.5 text-[24px] font-extrabold ${theme.accentText}`}>
                  {formatArmenianTime(event.event_date)}
                </p>
              </div>
            </div>

            <div
              className={`flex items-start gap-3.5 border-t pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 ${theme.dividerClass}`}
            >
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${theme.iconBox}`}
              >
                <MapPin className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className={`text-[14px] font-medium ${theme.mutedText}`}>
                  Վայրը
                </p>
                <p className={`mt-0.5 text-[18px] font-bold ${theme.headingText}`}>
                  {event.location_name}
                </p>
                {!isInvitation && (
                  <p
                    className={`mt-1.5 text-[22px] font-extrabold ${theme.accentText}`}
                  >
                    {formatAmd(event.price_amd)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Ժամանակացույց (Եկեղեցի, Սրահ)՝ մեծ «Բացել քարտեզով» կոճակներով */}
          {isInvitation && scheduleItems.length > 0 ? (
            <div className="mt-6 space-y-3.5">
              <h2 className={`text-[20px] font-bold ${theme.headingText}`}>
                Օրվա ժամանակացույցը
              </h2>
              <div className="space-y-3.5">
                {scheduleItems.map((item, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl p-5 sm:p-5.5 ${theme.innerBox}`}
                  >
                    <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <span
                          className={`inline-block rounded-xl px-3.5 py-1 text-[21px] font-extrabold ${theme.iconBox}`}
                        >
                          {item.time}
                        </span>
                        <h3
                          className={`mt-2.5 text-[20px] font-bold ${theme.headingText}`}
                        >
                          {item.title}
                        </h3>
                        <p className={`mt-0.5 text-[16px] ${theme.bodyText}`}>
                          {item.location}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2.5 sm:flex-nowrap">
                        <a
                          href={buildGoogleMapsUrl(item.location, item.map_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex min-h-[48px] flex-1 whitespace-nowrap sm:flex-none items-center justify-center gap-2 rounded-xl px-4 text-[15.5px] font-bold transition ${theme.mapPrimaryBtn}`}
                        >
                          <Navigation className={`h-4.5 w-4.5 shrink-0 ${theme.accentText}`} />
                          <span>Google քարտեզ</span>
                        </a>
                        <a
                          href={buildYandexMapsUrl(item.location)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex min-h-[48px] flex-1 whitespace-nowrap sm:flex-none items-center justify-center gap-2 rounded-xl px-4 text-[15.5px] font-semibold transition ${theme.mapSecondaryBtn}`}
                        >
                          <MapPin className={`h-4.5 w-4.5 shrink-0 ${theme.mutedText}`} />
                          <span>Yandex</span>
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <a
                href={buildGoogleMapsUrl(event.location_name, event.map_url)}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-5 text-[17px] font-bold transition ${theme.mapPrimaryBtn}`}
              >
                <Navigation className={`h-5 w-5 ${theme.accentText}`} />
                <span>Բացել քարտեզով (Google)</span>
              </a>
              <a
                href={buildYandexMapsUrl(event.location_name)}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-5 text-[17px] font-semibold transition ${theme.mapSecondaryBtn}`}
              >
                <MapPin className={`h-5 w-5 ${theme.mutedText}`} />
                <span>Բացել Yandex քարտեզով</span>
              </a>
            </div>
          )}

          {/* Կենդանի հաշվիչ Տոմս / Սլոթ ռեժիմի համար */}
          {!isInvitation && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#10B981]/35 bg-[#10B981]/10 px-5 py-4 text-[#6EE7B7]">
              <div className="flex items-center gap-3">
                <span className="h-3 w-3 rounded-full bg-[#10B981]" />
                <span className="text-[18px] font-bold">
                  Մնացել է{" "}
                  <span className="text-[26px] font-extrabold text-[#A7F3D0]">
                    {availableSeatsForSelection}
                  </span>{" "}
                  տեղ
                </span>
              </div>
              {event.price_amd > 0 && (
                <span className="text-[15px] font-medium text-[#A7F3D0]/85">
                  Ամրագրելիս տեղը պահվում է 15 րոպեով
                </span>
              )}
            </div>
          )}

          {/* Ձևաթուղթ (3 պարզ քայլ՝ առանց գրանցման) */}
          <form onSubmit={handleSubmitBooking} className="mt-7 space-y-6">
            <div className={`border-t pt-6 ${theme.dividerClass}`}>
              <h2
                className={`font-serif-armenian text-[25px] font-bold sm:text-[27px] ${theme.headingText}`}
              >
                {isInvitation
                  ? "Հաստատեք Ձեր մասնակցությունը"
                  : "Ամրագրեք Ձեր տեղը"}
              </h2>
              <p className={`mt-1 text-[16.5px] ${theme.bodyText}`}>
                Ընդամենը 3 պարզ քայլ՝ առանց գրանցման և բարդ գործողությունների։
              </p>
            </div>

            {/* ՔԱՅԼ 1՝ Մասնակցություն կամ հարմար ժամի ընտրություն */}
            {isInvitation ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[14px] font-extrabold ${theme.iconBox}`}
                  >
                    1
                  </span>
                  <p className={`text-[18.5px] font-bold ${theme.headingText}`}>
                    Գալո՞ւ եք տոնին
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setRsvpStatus("attending")}
                    className={`flex min-h-[60px] items-center justify-center gap-2.5 rounded-2xl border-2 px-5 text-[19px] font-bold transition-all duration-200 cursor-pointer ${
                      rsvpStatus === "attending"
                        ? "border-[#F0C87C] bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_10px_24px_-10px_rgba(219,163,84,0.65)]"
                        : theme.secondaryBtn
                    }`}
                  >
                    <CheckCircle2 className="h-6 w-6 shrink-0" />
                    <span>Կգամ սիրով</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRsvpStatus("declined")}
                    className={`flex min-h-[60px] items-center justify-center gap-2.5 rounded-2xl border-2 px-5 text-[19px] font-bold transition-all duration-200 cursor-pointer ${
                      rsvpStatus === "declined"
                        ? "border-[#EF4444] bg-[#EF4444]/90 text-white shadow-md"
                        : theme.secondaryBtn
                    }`}
                  >
                    <XCircle className="h-6 w-6 shrink-0" />
                    <span>Ցավոք չեմ կարողանա</span>
                  </button>
                </div>
              </div>
            ) : event.slots.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[14px] font-extrabold ${theme.iconBox}`}
                  >
                    1
                  </span>
                  <label
                    className={`block text-[18.5px] font-bold ${theme.headingText}`}
                  >
                    Ընտրեք հարմար ժամը
                  </label>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {event.slots.map((slot) => {
                    const isSelected = selectedSlotId === slot.id;
                    const isFull = slot.remaining_count <= 0;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={isFull}
                        onClick={() => setSelectedSlotId(slot.id)}
                        className={`flex min-h-[76px] flex-col items-start justify-center rounded-2xl border-2 px-5 py-3.5 text-left transition-all duration-200 cursor-pointer ${
                          isFull
                            ? "cursor-not-allowed border-white/10 opacity-40"
                            : isSelected
                            ? "border-[#F0C87C] bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_10px_24px_-10px_rgba(219,163,84,0.65)]"
                            : theme.slotIdleBtn
                        }`}
                      >
                        <span className="flex items-center gap-2 text-[20px] font-extrabold">
                          <Clock className="h-5 w-5 shrink-0" />
                          {slot.slot_label}
                        </span>
                        <span
                          className={`mt-1 text-[15px] font-semibold ${
                            isSelected ? "text-[#1E160A]" : theme.mutedText
                          }`}
                        >
                          {isFull
                            ? "Ազատ տեղ չկա"
                            : `Մնացել է ${slot.remaining_count} տեղ`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* ՔԱՅԼ 2՝ Քանի հոգով եք գալու և անունները */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[14px] font-extrabold ${theme.iconBox}`}
                >
                  {isInvitation || event.slots.length > 0 ? "2" : "1"}
                </span>
                <p className={`text-[18.5px] font-bold ${theme.headingText}`}>
                  {!isInvitation || rsvpStatus === "attending"
                    ? "Քանի հոգով եք գալու և Ձեր անունները"
                    : "Ձեր անունը և ազգանունը"}
                </p>
              </div>

              {/* Հյուրերի քանակ (1, 2, 3, 4+) */}
              {(!isInvitation || rsvpStatus === "attending") && (
                <div>
                  <label
                    className={`flex items-center gap-2 text-[16.5px] font-semibold ${theme.bodyText}`}
                  >
                    <Users className={`h-5 w-5 ${theme.accentText}`} />
                    <span>
                      {isInvitation ? "Քանի՞ հյուր եք գալու" : "Քանի՞ տեղ եք ուզում"}
                    </span>
                  </label>
                  <div className="mt-2.5 grid grid-cols-4 gap-3">
                    {([1, 2, 3, 4] as const).map((num) => {
                      const active = guestsPreset === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => {
                            setGuestsPreset(num);
                            if (num === 4 && extraGuestsCount < 4) {
                              setExtraGuestsCount(4);
                            }
                          }}
                          className={`min-h-[60px] rounded-2xl border-2 text-[22px] font-extrabold transition-all duration-200 cursor-pointer ${
                            active
                              ? "border-[#F0C87C] bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.65)]"
                              : theme.secondaryBtn
                          }`}
                        >
                          {num === 4 ? "4+" : num}
                        </button>
                      );
                    })}
                  </div>

                  {guestsPreset === 4 && (
                    <div
                      className={`mt-3.5 flex items-center justify-between rounded-2xl px-5 py-3.5 ${theme.innerBox}`}
                    >
                      <span
                        className={`text-[17px] font-semibold ${theme.headingText}`}
                      >
                        Ընտրեք հյուրերի քանակը
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setExtraGuestsCount((c) => Math.max(4, c - 1))
                          }
                          className={`flex h-12 w-12 items-center justify-center rounded-xl border text-[24px] font-bold transition cursor-pointer ${theme.secondaryBtn}`}
                        >
                          −
                        </button>
                        <span
                          className={`min-w-[36px] text-center text-[25px] font-extrabold ${theme.accentText}`}
                        >
                          {extraGuestsCount}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setExtraGuestsCount((c) => Math.min(20, c + 1))
                          }
                          className={`flex h-12 w-12 items-center justify-center rounded-xl border text-[24px] font-bold transition cursor-pointer ${theme.secondaryBtn}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Հյուր 1-ի անունը */}
              <div>
                <label
                  htmlFor="guest-name"
                  className={`block text-[17px] font-bold ${theme.headingText}`}
                >
                  {(!isInvitation || rsvpStatus === "attending") &&
                  guestsCount > 1
                    ? "1-ին հյուր (Ձեր անունը և ազգանունը)"
                    : "Ձեր անունը և ազգանունը"}
                </label>
                <input
                  id="guest-name"
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Օրինակ՝ Արմեն Սարգսյան"
                  className={`mt-2 min-h-[58px] w-full rounded-2xl border-2 px-4 text-[19px] transition focus:outline-none ${theme.inputClass}`}
                />
              </div>

              {/* Մնացած հյուրերի անունները՝ յուրաքանչյուրին իր անվանական QR անցագրի համար */}
              {(!isInvitation || rsvpStatus === "attending") &&
                guestsCount > 1 && (
                  <div
                    className={`space-y-3.5 rounded-2xl p-4.5 sm:p-5 animate-fade-up ${theme.innerBox}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className={`text-[17px] font-bold ${theme.headingText}`}>
                        Ձեզ հետ եկողների անունները
                      </p>
                      <span
                        className={`rounded-full px-3 py-0.5 text-[13px] font-semibold ${theme.badgeClass}`}
                      >
                        Ամեն հյուր՝ իր անցագրով
                      </span>
                    </div>
                    <p className={`text-[14.5px] leading-relaxed ${theme.mutedText}`}>
                      Գրեք մնացած հյուրերի անունները, որպեսզի ամեն մեկը ստանա իր
                      անունով անցագիրը։
                    </p>

                    <div className="space-y-3">
                      {Array.from({ length: guestsCount - 1 }, (_, idx) => {
                        const guestNum = idx + 2;
                        const placeholderSamples = [
                          "Օրինակ՝ Անի Սարգսյան",
                          "Օրինակ՝ Դավիթ Սարգսյան",
                          "Օրինակ՝ Մարիամ Սարգսյան",
                        ];
                        return (
                          <div key={guestNum}>
                            <label
                              htmlFor={`companion-guest-${guestNum}`}
                              className={`flex items-center gap-2 text-[15.5px] font-semibold ${theme.bodyText}`}
                            >
                              <span
                                className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-[13px] font-extrabold ${theme.iconBox}`}
                              >
                                {guestNum}
                              </span>
                              <span>{guestNum}-րդ հյուրի անունը</span>
                            </label>
                            <input
                              id={`companion-guest-${guestNum}`}
                              type="text"
                              value={companionNames[idx] || ""}
                              onChange={(e) =>
                                handleCompanionNameChange(idx, e.target.value)
                              }
                              placeholder={
                                placeholderSamples[idx] ||
                                `${guestNum}-րդ հյուրի անունը և ազգանունը`
                              }
                              className={`mt-1.5 min-h-[54px] w-full rounded-2xl border-2 px-4 text-[18px] transition focus:outline-none ${theme.inputClass}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
            </div>

            {/* ՔԱՅԼ 3՝ Հեռախոսահամար և բարեմաղթանք */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[14px] font-extrabold ${theme.iconBox}`}
                >
                  {isInvitation || event.slots.length > 0 ? "3" : "2"}
                </span>
                <p className={`text-[18.5px] font-bold ${theme.headingText}`}>
                  {isInvitation
                    ? "Հեռախոսահամար և բարեմաղթանք (ըստ ցանկության)"
                    : "Ձեր հեռախոսահամարը"}
                </p>
              </div>

              <div>
                <label
                  htmlFor="guest-contact"
                  className={`block text-[17px] font-bold ${theme.headingText}`}
                >
                  {isInvitation
                    ? "Հեռախոսահամար (պարտադիր չէ)"
                    : "Հեռախոսահամար"}
                </label>
                <input
                  id="guest-contact"
                  type="text"
                  inputMode="tel"
                  required={!isInvitation}
                  value={guestContact}
                  onChange={(e) =>
                    setGuestContact(formatPhoneLiveInput(e.target.value))
                  }
                  placeholder="Օրինակ՝ +374 91 12 34 56"
                  className={`mt-2 min-h-[58px] w-full rounded-2xl border-2 px-4 text-[19px] transition focus:outline-none ${theme.inputClass}`}
                />
                <p className={`mt-1.5 text-[14.5px] ${theme.mutedText}`}>
                  Հեռախոսահամարը տեսնում է միայն կազմակերպիչը և այն չի երևում
                  անցագրի վրա։
                </p>
              </div>

              {/* Բարեմաղթանքի դաշտ (Հրավիրատոմսի ռեժիմում) */}
              {isInvitation && (
                <div>
                  <label
                    htmlFor="wish-text"
                    className={`block text-[17px] font-bold ${theme.headingText}`}
                  >
                    Ջերմ բարեմաղթանք (պարտադիր չէ)
                  </label>
                  <textarea
                  id="wish-text"
                  rows={3}
                  value={wishText}
                  onChange={(e) => setWishText(e.target.value)}
                  placeholder="Գրեք Ձեր ջերմ մաղթանքը..."
                  className={`mt-2 w-full rounded-2xl border-2 p-4 text-[18px] transition focus:outline-none ${theme.inputClass}`}
                />
              </div>
            )}
            </div>

            {/* Վճարման նախնական ամփոփում Տոմս / Սլոթ ռեժիմի համար */}
            {!isInvitation && event.price_amd > 0 && (
              <div
                className={`flex items-center justify-between gap-4 rounded-2xl px-5 py-4.5 ${theme.innerBox}`}
              >
                <div>
                  <p className={`text-[15px] ${theme.bodyText}`}>
                    Ընդհանուր գումար
                  </p>
                  {event.service_fee_amd > 0 && (
                    <p className={`text-[13px] ${theme.mutedText}`}>
                      Ներառյալ սպասարկման վճար՝ {formatAmd(event.service_fee_amd)}
                    </p>
                  )}
                </div>
                <p className={`text-[28px] font-extrabold ${theme.accentText}`}>
                  {formatAmd(estimatedTotalAmd)}
                </p>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/12 p-4 text-[17px] font-semibold text-[#FCA5A5]">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={
                submitting ||
                (!isInvitation && availableSeatsForSelection < guestsCount)
              }
              className="btn-brand flex w-full items-center justify-center gap-2.5 px-6 text-[19px] cursor-pointer"
            >
              {submitting ? (
                <span>Խնդրում ենք սպասել...</span>
              ) : isInvitation ? (
                rsvpStatus === "attending" ? (
                  <span>Հաստատել և ստանալ անցագիր</span>
                ) : (
                  <span>Ուղարկել պատասխանը</span>
                )
              ) : availableSeatsForSelection < guestsCount ? (
                <span>Բավարար ազատ տեղ չկա</span>
              ) : event.price_amd > 0 ? (
                <span>Ամրագրել տեղը (15 րոպե պահումով)</span>
              ) : (
                <span>Ամրագրել և ստանալ անցագիր</span>
              )}
            </button>
          </form>
        </article>

        <HexoraSignatureBar compact />
      </div>
    </div>
  );
}
