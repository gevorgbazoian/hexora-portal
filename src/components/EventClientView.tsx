"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Heart,
  MapPin,
  Navigation,
  ShieldAlert,
  Shirt,
  Sparkles,
  Ticket,
  Timer,
  Upload,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { ArmenianOrnament } from "@/components/ArmenianOrnament";
import { PhoneInputWithCountry } from "@/components/PhoneInputWithCountry";
import { HexoraSignatureBar } from "@/components/SiteFooter";
import {
  BookingPass,
  EventWithAvailability,
  PublicPassView,
} from "@/types/portal";
import {
  buildGoogleMapsUrl,
  buildYandexMapsUrl,
  formatAmd,
  formatArmenianDateWithWeekday,
  formatArmenianTime,
} from "@/lib/format";
import { getEventTheme } from "@/lib/themes";
import { getEventCategoryConfig } from "@/lib/event-categories";
import { validateGuestContact } from "@/lib/contact-validation";

const GUEST_PROFILE_STORAGE_KEY = "hexora_guest_profile";
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
const ALLOWED_RECEIPT_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const ALLOWED_RECEIPT_EXT = /\.(jpe?g|png|webp|pdf)$/i;

interface SavedEventPassMeta {
  passCode: string;
  groupCode: string;
  guestName: string;
  guestContact: string;
  wishText?: string;
}

function getEventPassStorageKey(slug: string): string {
  return `hexora_event_pass_${slug}`;
}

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

  // Վերադարձող հյուրի պահպանված անցագրի և խմբագրման վիճակներ (localStorage)
  const [savedPass, setSavedPass] = useState<PublicPassView | null>(null);
  const [savedPassQr, setSavedPassQr] = useState<string>("");
  const [savedContactLocal, setSavedContactLocal] = useState<string>("");
  const [registeringNewGuest, setRegisteringNewGuest] = useState(false);
  const [editingPass, setEditingPass] = useState(false);
  const [editName, setEditName] = useState("");
  const [editContact, setEditContact] = useState("");
  const [editWish, setEditWish] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editFeedback, setEditFeedback] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const allowMultiGuest = event.allow_multi_guest !== false;
  const guestsCount = !allowMultiGuest
    ? 1
    : guestsPreset === 4
    ? extraGuestsCount
    : guestsPreset;
  const isInvitation = event.mode === "invitation";

  function persistGuestProfile(name: string, contact: string) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        GUEST_PROFILE_STORAGE_KEY,
        JSON.stringify({
          guestName: name.trim(),
          guestContact: contact.trim(),
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }

  function persistEventPass(meta: SavedEventPassMeta) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        getEventPassStorageKey(event.slug),
        JSON.stringify(meta)
      );
    } catch {
      // ignore storage quota errors
    }
  }

  // Ավտոմատ բեռնում ենք հյուրի պրոֆիլը և այս միջոցառման արդեն ստեղծված անցագիրը
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const rawProfile = window.localStorage.getItem(GUEST_PROFILE_STORAGE_KEY);
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile) as {
          guestName?: string;
          guestContact?: string;
        };
        if (!invitedGuestName?.trim() && parsed.guestName) {
          setGuestName((prev) => prev || parsed.guestName || "");
        }
        if (parsed.guestContact) {
          setGuestContact((prev) => prev || parsed.guestContact || "");
        }
      }
    } catch {
      // ignore invalid JSON
    }

    let cancelled = false;
    async function loadSavedPass() {
      try {
        const rawPass = window.localStorage.getItem(
          getEventPassStorageKey(event.slug)
        );
        if (!rawPass) return;
        const parsed = JSON.parse(rawPass) as SavedEventPassMeta;
        if (!parsed?.passCode) return;

        setSavedContactLocal(parsed.guestContact || "");

        const res = await fetch(
          `/api/passes/${encodeURIComponent(parsed.passCode)}?include_seat=1`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        const passData = data?.pass as PublicPassView | undefined;
        if (
          !passData ||
          passData.rsvp_status === "declined" ||
          passData.payment_status === "rejected"
        ) {
          return;
        }
        if (!cancelled) {
          setSavedPass(passData);
          setEditName(passData.guest_name);
          setEditContact(parsed.guestContact || "");
          setEditWish(passData.wish_text || "");
        }
      } catch {
        // ignore network/storage errors
      }
    }

    loadSavedPass();
    return () => {
      cancelled = true;
    };
  }, [event.slug, invitedGuestName]);

  // Գեներացնում ենք վերադարձող հյուրի QR պատկերը
  useEffect(() => {
    if (!savedPass?.pass_code) {
      setSavedPassQr("");
      return;
    }
    let cancelled = false;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const payload = origin
      ? `${origin}/p/${savedPass.pass_code}?single=1`
      : savedPass.pass_code;
    QRCode.toDataURL(payload, {
      width: 480,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#111827", light: "#FFFFFF" },
    })
      .then((url) => {
        if (!cancelled) setSavedPassQr(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [savedPass?.pass_code]);

  async function handleSavePassEdits(e: React.FormEvent) {
    e.preventDefault();
    if (!savedPass) return;
    setEditError(null);
    setEditFeedback(null);

    if (editName.trim().length < 2) {
      setEditError("Խնդրում ենք մուտքագրել առնվազն 2 նիշից բաղկացած անուն։");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(
        `/api/passes/${encodeURIComponent(savedPass.pass_code)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            guest_name: editName.trim(),
            guest_contact: editContact.trim(),
            wish_text: editWish.trim(),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "Չհաջողվեց պահպանել փոփոխությունները։");
        setSavingEdit(false);
        return;
      }
      if (data.pass) {
        setSavedPass(data.pass);
        setSavedContactLocal(editContact.trim());
        persistGuestProfile(editName.trim(), editContact.trim());
        persistEventPass({
          passCode: data.pass.pass_code,
          groupCode: data.pass.group_code,
          guestName: data.pass.guest_name,
          guestContact: editContact.trim(),
          wishText: data.pass.wish_text || "",
        });
      }
      setEditingPass(false);
      setEditFeedback("Ձեր տվյալները հաջողությամբ թարմացվեցին։");
      setTimeout(() => setEditFeedback(null), 3500);
    } catch {
      setEditError("Կապի խնդիր։ Խնդրում ենք փորձել կրկին։");
    } finally {
      setSavingEdit(false);
    }
  }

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
    setErrorMsg(null);
    const file = e.target.files?.[0] || null;
    if (!file) {
      setReceiptFile(null);
      setReceiptPreview(null);
      return;
    }

    if (file.size > MAX_RECEIPT_BYTES) {
      setErrorMsg("Անդորրագրի ֆայլի չափը չպետք է գերազանցի 5 ՄԲ-ը։");
      setReceiptFile(null);
      setReceiptPreview(null);
      e.target.value = "";
      return;
    }

    const mime = (file.type || "").toLowerCase();
    const validType =
      ALLOWED_RECEIPT_MIME.has(mime) || ALLOWED_RECEIPT_EXT.test(file.name || "");
    if (!validType) {
      setErrorMsg(
        "Թույլատրվում են միայն JPG, PNG, WEBP նկարներ կամ PDF անդորրագիր։"
      );
      setReceiptFile(null);
      setReceiptPreview(null);
      e.target.value = "";
      return;
    }

    setReceiptFile(file);
    if (file.type.startsWith("image/")) {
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
            rsvpStatus === "declined" || !allowMultiGuest
              ? []
              : Array.from(
                  { length: Math.max(0, guestsCount - 1) },
                  (_, idx) => (companionNames[idx] || "").trim()
                ),
          guest_contact: guestContact.trim(),
          guests_count: rsvpStatus === "declined" || !allowMultiGuest ? 1 : guestsCount,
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

      // Պահպանում ենք հյուրի անունն ու հեռախոսահամարը localStorage-ում՝ հաջորդ բացման համար
      persistGuestProfile(guestName.trim(), guestContact.trim());

      // Եթե հյուրը չի կարող գալ հրավիրատոմսին
      if (isInvitation && rsvpStatus === "declined") {
        setDeclinedDone(true);
        setSubmitting(false);
        return;
      }

      // Պահպանում ենք այս միջոցառման QR անցագիրը localStorage-ում՝ կրկին բացելիս անմիջապես ցուցադրելու համար
      persistEventPass({
        passCode: createdBooking.pass_code,
        groupCode:
          data.group_code || createdBooking.group_code || createdBooking.order_code,
        guestName: createdBooking.guest_name,
        guestContact: guestContact.trim(),
        wishText: wishText.trim(),
      });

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

    if (!receiptFile) {
      setErrorMsg(
        "Վճարովի միջոցառման համար պարտադիր է կցել վճարման անդորրագիրը (JPG, PNG կամ PDF՝ մինչև 5 ՄԲ)։"
      );
      return;
    }

    setConfirmingPay(true);

    try {
      const formData = new FormData();
      formData.append("receipt", receiptFile);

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

      persistEventPass({
        passCode: pendingPayment.booking.pass_code,
        groupCode: pendingPayment.groupCode,
        guestName: pendingPayment.booking.guest_name,
        guestContact: guestContact.trim(),
        wishText: wishText.trim(),
      });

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

            {/* Կտրոն կցելու պարտադիր դաշտ */}
            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-[17px] font-bold text-[#FAF6EE]">
                  Կցել վճարման անդորրագիրը
                </label>
                <span className="rounded-full border border-[#DBA354]/45 bg-[#DBA354]/14 px-3 py-0.5 text-[13px] font-bold text-[#F3D192]">
                  Պարտադիր • մինչև 5 ՄԲ
                </span>
              </div>
              <label className="mt-2.5 flex min-h-[116px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DBA354]/45 bg-[#0B0D14]/75 p-5 text-center transition hover:border-[#E8BA6B]/80 hover:bg-[#DBA354]/[0.06]">
                <Upload className="h-8 w-8 text-[#ECC074]" />
                <span className="mt-2 text-[17px] font-semibold text-[#FAF6EE]">
                  {receiptFile
                    ? receiptFile.name
                    : "Սեղմեք՝ անդորրագրի նկարը կամ PDF-ը ընտրելու համար"}
                </span>
                <span className="mt-1 text-[14px] text-[#98A0B3]">
                  JPG, PNG, WEBP կամ PDF • Առանց կտրոնի հնարավոր չէ հաստատել
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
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
              disabled={confirmingPay || secondsLeft === 0 || !receiptFile}
              className="btn-brand mt-6 flex w-full items-center justify-center gap-2 px-6 text-[19px] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="h-6 w-6" />
              <span>
                {confirmingPay
                  ? "Ուղարկվում է..."
                  : receiptFile
                  ? "Վճարել եմ • Ուղարկել հաստատման"
                  : "Նախ կցեք վճարման անդորրագիրը"}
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
  const categoryConfig = getEventCategoryConfig(
    event.event_category,
    event.mode
  );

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
                  <span>{categoryConfig.label}</span>
                </>
              ) : (
                <>
                  <Ticket className="h-4 w-4" />
                  <span>{categoryConfig.label}</span>
                </>
              )}
            </div>

            <h1
              className={`font-serif-armenian mt-4 text-[30px] font-bold leading-tight sm:text-[38px] ${theme.headingText}`}
            >
              {event.title}
            </h1>

            <ArmenianOrnament color={theme.ogBorder} className="mt-4" />

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[13.5px] font-bold ${theme.badgeClass}`}
              >
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {allowMultiGuest
                    ? "Թույլատրվում է 1-ից ավելի անցագիր (+1 / ընտանիքով)"
                    : "1 հոգանոց հրավեր (միայն 1 անցագիր)"}
                </span>
              </span>
              {event.dress_code?.trim() && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[13.5px] font-semibold ${theme.badgeClass}`}
                >
                  <Shirt className="h-3.5 w-3.5 shrink-0" />
                  <span>Dress code՝ {event.dress_code.trim()}</span>
                </span>
              )}
              {event.age_restriction?.trim() && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[13.5px] font-bold ${theme.badgeClass}`}
                >
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                  <span>Տարիք՝ {event.age_restriction.trim()}</span>
                </span>
              )}
            </div>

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

          {/* Միջոցառման նկար (եթե վերբեռնված է) */}
          {event.cover_image_url?.trim() && (
            <div className="mt-5 overflow-hidden rounded-2xl border border-[#DBA354]/30 bg-[#0B0D14]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={event.cover_image_url}
                alt={event.title}
                className="max-h-[340px] w-full object-cover"
              />
            </div>
          )}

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

          {/* ՎԵՐԱԴԱՐՁՈՂ ՀՅՈՒՐԻ ԱՐԴԵՆ ԳԵՆԵՐԱՑՎԱԾ QR ԱՆՑԱԳԻՐԸ ԿԱՄ ԳՐԱՆՑՄԱՆ ՁԵՎԱԹՈՒՂԹԸ */}
          {savedPass && !registeringNewGuest ? (
            <div className={`mt-7 space-y-5 border-t pt-6 ${theme.dividerClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/45 bg-[#10B981]/15 px-4 py-1.5 text-[14.5px] font-bold text-[#6EE7B7]">
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#34D399]" />
                  <span>
                    {savedPass.pass_status === "used"
                      ? "Անցագիրն օգտագործված է"
                      : savedPass.pass_status === "active"
                      ? "Ձեր QR անցագիրն ակտիվ է"
                      : "Սպասում է հաստատման"}
                  </span>
                </span>
                <span className="text-[14.5px] font-bold text-[#ECC074]">
                  #{savedPass.order_code}
                </span>
              </div>

              <div className="rounded-3xl border border-[#DBA354]/35 bg-[#0B0D14]/88 p-5 sm:p-6 space-y-5 text-center">
                <div>
                  <p className="text-[14px] font-medium text-[#98A0B3]">
                    Գրանցված հյուր
                  </p>
                  <h2 className="font-serif-armenian mt-1 text-[26px] font-bold text-[#FAF6EE]">
                    {savedPass.guest_name}
                  </h2>
                  {savedPass.group_size > 1 && (
                    <p className="mt-1 text-[14.5px] text-[#C5CBD8]">
                      Խմբային պատվեր՝ {savedPass.group_size} հյուր (յուրաքանչյուրն
                      իր անհատական QR-ով)
                    </p>
                  )}
                </div>

                {/* Կենդանի QR պատկեր */}
                <div className="flex flex-col items-center">
                  <div className="rounded-3xl border border-[#E8BA6B]/55 bg-[#F6F1E7] p-3.5 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.75)]">
                    {savedPassQr ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={savedPassQr}
                        alt={`QR անցագիր ${savedPass.pass_code}`}
                        className="h-48 w-48 rounded-xl sm:h-56 sm:w-56"
                      />
                    ) : (
                      <div className="flex h-48 w-48 items-center justify-center text-[15px] text-[#6B7280]">
                        Պատրաստվում է...
                      </div>
                    )}
                  </div>
                </div>

                {/* Սեղանի / տեղի տվյալներ */}
                <div className="rounded-2xl border border-[#DBA354]/35 bg-[#DBA354]/[0.09] px-4 py-3.5">
                  <p className="text-[13.5px] font-semibold text-[#C8B898]">
                    Ձեր սեղանն ու տեղը
                  </p>
                  {savedPass.table_number ? (
                    <p className="mt-1 text-[20px] font-extrabold text-[#F3D192]">
                      {savedPass.table_number}
                      {savedPass.seat_number
                        ? ` • Աթոռ № ${savedPass.seat_number}`
                        : ""}
                    </p>
                  ) : (
                    <p className="mt-1 text-[15.5px] font-semibold text-[#E8DEC9]">
                      Տեղը դեռ նշանակված չէ • Կնշանակվի կազմակերպչի կողմից
                    </p>
                  )}
                  {savedPass.slot_label && (
                    <p className="mt-1 text-[14px] text-[#B8BECB]">
                      Ընտրված ժամ՝ {savedPass.slot_label}
                    </p>
                  )}
                </div>

                {editFeedback && (
                  <div className="rounded-2xl border border-[#10B981]/40 bg-[#10B981]/14 px-4 py-3 text-[15px] font-semibold text-[#6EE7B7]">
                    {editFeedback}
                  </div>
                )}

                {/* Տվյալների խմբագրման ներկառուցված ձևաթուղթ */}
                {editingPass ? (
                  <form
                    onSubmit={handleSavePassEdits}
                    className="space-y-3.5 rounded-2xl border border-white/12 bg-[#11141E] p-4 text-left"
                  >
                    <p className="text-[16px] font-bold text-[#FAF6EE]">
                      Խմբագրել Ձեր տվյալները
                    </p>
                    <div>
                      <label className="block text-[14px] font-semibold text-[#C5CBD8]">
                        Անուն և ազգանուն
                      </label>
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className={`mt-1.5 min-h-[50px] w-full rounded-xl border-2 px-3.5 text-[17px] focus:outline-none ${theme.inputClass}`}
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[14px] font-semibold text-[#C5CBD8]">
                        Հեռախոսահամար
                      </label>
                      <PhoneInputWithCountry
                        value={editContact}
                        onChange={setEditContact}
                        inputClassName={theme.inputClass}
                        compact
                      />
                    </div>
                    {isInvitation && (
                      <div>
                        <label className="block text-[14px] font-semibold text-[#C5CBD8]">
                          Բարեմաղթանք
                        </label>
                        <textarea
                          rows={2}
                          value={editWish}
                          onChange={(e) => setEditWish(e.target.value)}
                          className={`mt-1.5 w-full rounded-xl border-2 p-3 text-[16px] focus:outline-none ${theme.inputClass}`}
                        />
                      </div>
                    )}
                    {editError && (
                      <p className="text-[14.5px] font-semibold text-[#FCA5A5]">
                        {editError}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <button
                        type="submit"
                        disabled={savingEdit}
                        className="btn-brand flex-1 min-h-[48px] px-4 text-[16px] cursor-pointer"
                      >
                        {savingEdit ? "Պահպանվում է..." : "Պահպանել փոփոխությունը"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPass(false);
                          setEditError(null);
                        }}
                        className="btn-secondary-dark min-h-[48px] px-4 text-[15.5px] cursor-pointer"
                      >
                        Չեղարկել
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3 pt-1">
                    <Link
                      href={`/p/${savedPass.pass_code}`}
                      className="btn-brand flex min-h-[56px] w-full items-center justify-center gap-2 px-5 text-[18px]"
                    >
                      <ExternalLink className="h-5 w-5" />
                      <span>Բացել և պահպանել անցագիրը</span>
                    </Link>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditName(savedPass.guest_name);
                          setEditContact(savedContactLocal);
                          setEditWish(savedPass.wish_text || "");
                          setEditingPass(true);
                        }}
                        className="btn-secondary-dark inline-flex min-h-[52px] items-center justify-center gap-2 px-4 text-[15.5px] cursor-pointer"
                      >
                        <Edit3 className="h-4.5 w-4.5 text-[#E8BA6B]" />
                        <span>Խմբագրել տվյալները</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRegisteringNewGuest(true);
                          setGuestName("");
                          setCompanionNames([]);
                          setGuestsPreset(1);
                          setWishText("");
                          setErrorMsg(null);
                        }}
                        className="btn-secondary-dark inline-flex min-h-[52px] items-center justify-center gap-2 px-4 text-[15.5px] cursor-pointer"
                      >
                        <UserPlus className="h-4.5 w-4.5 text-[#E8BA6B]" />
                        <span>Նոր հյուր գրանցել</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Viral Loop CTA վերադարձող հյուրի քարտի տակ */}
              <div className="rounded-2xl border border-[#DBA354]/30 bg-[#DBA354]/[0.06] p-4.5 text-center space-y-2.5">
                <p className="text-[15px] font-semibold text-[#E8DEC9]">
                  Պլանավորո՞ւմ եք Ձեր միջոցառումը կամ տոնը
                </p>
                <Link
                  href="/profile?create=invitation"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#DBA354]/50 bg-[#DBA354]/14 px-5 text-[15.5px] font-bold text-[#F3D192] transition hover:border-[#E8BA6B] hover:bg-[#DBA354]/22"
                >
                  <span>Ստեղծիր քո միջոցառումը Hexora-ով</span>
                  <ArrowRight className="h-4.5 w-4.5" />
                </Link>
              </div>
            </div>
          ) : event.remaining_count <= 0 ? (
            <div className="mt-7 space-y-5">
              {savedPass && registeringNewGuest && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DBA354]/35 bg-[#DBA354]/[0.08] px-4 py-3">
                  <span className="text-[14.5px] font-semibold text-[#F3D192]">
                    Ձեր անձնական անցագիրը պահպանված է այս սարքում
                  </span>
                  <button
                    type="button"
                    onClick={() => setRegisteringNewGuest(false)}
                    className="text-[14.5px] font-bold text-[#ECC074] underline underline-offset-4 cursor-pointer"
                  >
                    Տեսնել իմ QR անցագիրը
                  </button>
                </div>
              )}

              <div className="rounded-3xl border-2 border-[#EF4444]/40 bg-[#EF4444]/10 p-6 sm:p-8 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#EF4444]/45 bg-[#EF4444]/15 text-[#FCA5A5]">
                  <XCircle className="h-7 w-7" />
                </div>
                <h2 className="font-serif-armenian text-[24px] font-bold text-[#FAF6EE]">
                  Տեղերը սպառված են • Գրանցումը փակ է
                </h2>
                <p className="mx-auto max-w-md text-[15.5px] leading-relaxed text-[#D8DCE6]">
                  Այս միջոցառման բոլոր տեղերն արդեն զբաղված են, և նոր գրանցումն
                  ավտոմատ փակվել է։ Եթե արդեն գրանցվել եք, կարող եք բացել Ձեր
                  QR անցագիրը «Իմ պրոֆիլը» բաժնից։
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/profile"
                    className="btn-secondary-dark inline-flex !min-h-[46px] items-center gap-2 px-5 !text-[15px]"
                  >
                    <span>Իմ պրոֆիլը և անցագրերը</span>
                  </Link>
                  <Link
                    href="/#all-events"
                    className="btn-brand inline-flex !min-h-[46px] items-center gap-2 px-5 text-[15px]"
                  >
                    <span>Տեսնել այլ միջոցառումներ</span>
                    <ArrowRight className="h-4.5 w-4.5" />
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitBooking} className="mt-7 space-y-6">
              {savedPass && registeringNewGuest && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DBA354]/35 bg-[#DBA354]/[0.08] px-4 py-3">
                  <span className="text-[14.5px] font-semibold text-[#F3D192]">
                    Գրանցում եք նոր հյուրի (Ձեր անցագիրը պահպանված է)
                  </span>
                  <button
                    type="button"
                    onClick={() => setRegisteringNewGuest(false)}
                    className="text-[14.5px] font-bold text-[#ECC074] underline underline-offset-4 cursor-pointer"
                  >
                    Տեսնել իմ QR անցագիրը
                  </button>
                </div>
              )}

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
                  {(!isInvitation || rsvpStatus === "attending") && allowMultiGuest
                    ? "Քանի հոգով եք գալու և Ձեր անունները"
                    : "Ձեր անունը և ազգանունը"}
                </p>
              </div>

              {/* 1 հոգանոց հրավերի հստակ տեղեկացում կամ ընտանիքով (+1 / +2) ընտրություն */}
              {(!isInvitation || rsvpStatus === "attending") && !allowMultiGuest && (
                <div className={`rounded-2xl px-4 py-3 text-[15px] font-semibold ${theme.innerBox}`}>
                  <span className={theme.accentText}>1 հոգանոց հրավեր․</span>{" "}
                  <span className={theme.bodyText}>
                    այս հրավիրատոմսով հնարավոր է ստանալ միայն 1 անհատական QR անցագիր։
                  </span>
                </div>
              )}

              {(!isInvitation || rsvpStatus === "attending") && allowMultiGuest && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      className={`flex items-center gap-2 text-[16.5px] font-semibold ${theme.bodyText}`}
                    >
                      <Users className={`h-5 w-5 ${theme.accentText}`} />
                      <span>
                        {isInvitation
                          ? "Ընտանիքով կամ խմբով գրանցում"
                          : "Քանի՞ տեղ եք ամրագրում"}
                      </span>
                    </label>
                    <span
                      className={`rounded-full px-3 py-0.5 text-[13px] font-bold ${theme.badgeClass}`}
                    >
                      {guestsCount} {guestsCount === 1 ? "տեղ • 1 QR" : `տեղ • ${guestsCount} QR`}
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {(
                      [
                        { num: 1 as const, main: "1 հյուր", sub: "Միայն ես" },
                        { num: 2 as const, main: "+1 հյուր", sub: "Ընդամենը 2" },
                        { num: 3 as const, main: "+2 հյուր", sub: "Ընդամենը 3" },
                        { num: 4 as const, main: "+3 և ավելի", sub: "Ընտանիք / խումբ" },
                      ]
                    ).map((opt) => {
                      const active = guestsPreset === opt.num;
                      return (
                        <button
                          key={opt.num}
                          type="button"
                          onClick={() => {
                            setGuestsPreset(opt.num);
                            if (opt.num === 4 && extraGuestsCount < 4) {
                              setExtraGuestsCount(4);
                            }
                          }}
                          className={`flex min-h-[64px] flex-col items-center justify-center rounded-2xl border-2 px-2 py-2 transition-all duration-200 cursor-pointer ${
                            active
                              ? "border-[#F0C87C] bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.65)]"
                              : theme.secondaryBtn
                          }`}
                        >
                          <span className="text-[18px] font-extrabold leading-tight">
                            {opt.main}
                          </span>
                          <span
                            className={`mt-0.5 text-[12px] font-semibold ${
                              active ? "text-[#1E160A]" : theme.mutedText
                            }`}
                          >
                            {opt.sub}
                          </span>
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
                allowMultiGuest &&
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
                  className={`mb-2 block text-[17px] font-bold ${theme.headingText}`}
                >
                  {isInvitation
                    ? "Հեռախոսահամար (պարտադիր չէ)"
                    : "Հեռախոսահամար"}
                </label>
                <PhoneInputWithCountry
                  id="guest-contact"
                  required={!isInvitation}
                  value={guestContact}
                  onChange={setGuestContact}
                  inputClassName={theme.inputClass}
                />
                <p className={`mt-1.5 text-[14.5px] ${theme.mutedText}`}>
                  Հեռախոսահամարը տեսնում է միայն կազմակերպիչը և այն չի երևում
                  անցագրի վրա։
                </p>
              </div>

              {/* Բարեմաղթանք / նշում կազմակերպչին՝ պատրաստի տեքստերի 1-հպումով ընտրությամբ */}
              <div className="space-y-2.5">
                <label
                  htmlFor="wish-text"
                  className={`block text-[17px] font-bold ${theme.headingText}`}
                >
                  {isInvitation
                    ? "Ջերմ բարեմաղթանք (պարտադիր չէ)"
                    : "Հաղորդագրություն կազմակերպչին (պարտադիր չէ)"}
                </label>

                {categoryConfig.guestWishTemplates.length > 0 && (
                  <div className="space-y-1.5">
                    <p className={`text-[13.5px] font-semibold ${theme.mutedText}`}>
                      Պատրաստի տեքստեր (սեղմեք՝ ավտոմատ տեղադրելու համար)
                    </p>
                    <div className="flex flex-col gap-2">
                      {categoryConfig.guestWishTemplates.map((tpl, idx) => {
                        const selected = wishText.trim() === tpl.trim();
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setWishText(tpl)}
                            className={`rounded-xl border px-3.5 py-2.5 text-left text-[14.5px] leading-snug transition cursor-pointer ${
                              selected
                                ? "border-[#E8BA6B] bg-[#DBA354]/20 font-semibold text-[#FAF6EE]"
                                : "border-white/12 bg-[#0B0D14]/75 text-[#C5CBD8] hover:border-[#DBA354]/55 hover:text-white"
                            }`}
                          >
                            «{tpl}»
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <textarea
                  id="wish-text"
                  rows={3}
                  value={wishText}
                  onChange={(e) => setWishText(e.target.value)}
                  placeholder={
                    isInvitation
                      ? "Ընտրեք պատրաստի տեքստ կամ գրեք Ձեր ջերմ մաղթանքը..."
                      : "Ընտրեք պատրաստի նշում կամ գրեք Ձեր հաղորդագրությունը..."
                  }
                  className={`w-full rounded-2xl border-2 p-4 text-[17.5px] transition focus:outline-none ${theme.inputClass}`}
                />
              </div>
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
          )}
        </article>

        <HexoraSignatureBar compact />
      </div>
    </div>
  );
}
