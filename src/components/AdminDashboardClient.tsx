"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileImage,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { QrScannerPanel } from "@/components/QrScannerPanel";
import { HexoraSignatureBar } from "@/components/SiteFooter";
import { VenueAutocompleteInput } from "@/components/VenueAutocompleteInput";
import {
  AdminBookingView,
  AdminUserRecord,
  EventMode,
  EventThemePreset,
  EventWithAvailability,
  ScheduleItem,
} from "@/types/portal";
import { EVENT_THEME_LIST } from "@/lib/themes";
import { sanitizePositiveIntInput } from "@/lib/event-categories";
import {
  formatAmd,
  formatArmenianDate,
  formatArmenianTime,
} from "@/lib/format";

type AdminTab = "events" | "guests" | "users" | "scanner";

interface SlotDraft {
  slot_label: string;
  capacity: number;
}

function parseCreateMode(param: string | null): EventMode | null {
  if (!param) return null;
  if (param === "invitation") return "invitation";
  if (param === "event" || param === "slot" || param === "ticket_slot") {
    return "ticket_slot";
  }
  return null;
}

export function AdminDashboardClient({
  initialAuthenticated,
  initialEvents,
  initialBookings,
  initialUsers,
  supabaseEnabled,
  telegramEnabled,
}: {
  initialAuthenticated: boolean;
  initialEvents: EventWithAvailability[];
  initialBookings: AdminBookingView[];
  initialUsers: AdminUserRecord[];
  supabaseEnabled: boolean;
  telegramEnabled: boolean;
}) {
  const searchParams = useSearchParams();
  const initialCreateMode = parseCreateMode(searchParams.get("create"));

  // Պաշտպանված մուտքի վիճակ (PIN կամ գաղտնաբառ՝ .env-ից)
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Հիմնական վահանակի վիճակներ
  const [activeTab, setActiveTab] = useState<AdminTab>("events");
  const [events, setEvents] = useState<EventWithAvailability[]>(initialEvents);
  const [bookings, setBookings] = useState<AdminBookingView[]>(initialBookings);
  const [users, setUsers] = useState<AdminUserRecord[]>(initialUsers);
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<
    "all" | "organizer" | "guest"
  >("all");
  const [copiedUserKey, setCopiedUserKey] = useState<string | null>(null);
  const [selectedUserProfileId, setSelectedUserProfileId] = useState<
    string | null
  >(null);
  const [editingUserTarget, setEditingUserTarget] =
    useState<AdminUserRecord | null>(null);
  const [editUserName, setEditUserName] = useState("");
  const [editUserContact, setEditUserContact] = useState("");
  const [editUserTelegram, setEditUserTelegram] = useState("");
  const [editUserNewPin, setEditUserNewPin] = useState("");
  const [savingUserEdit, setSavingUserEdit] = useState(false);
  const [editUserError, setEditUserError] = useState<string | null>(null);
  const [deleteUserTarget, setDeleteUserTarget] =
    useState<AdminUserRecord | null>(null);
  const [deleteUserWithEvents, setDeleteUserWithEvents] = useState(true);
  const [deletingUser, setDeletingUser] = useState(false);
  const [deleteUserError, setDeleteUserError] = useState<string | null>(null);
  const [userActionNotice, setUserActionNotice] = useState<string | null>(null);
  const [selectedEventFilter, setSelectedEventFilter] = useState<string>("all");
  const [refreshing, setRefreshing] = useState(false);
  const [copiedEventId, setCopiedEventId] = useState<string | null>(null);
  const [copiedManageId, setCopiedManageId] = useState<string | null>(null);
  const [receiptModalUrl, setReceiptModalUrl] = useState<string | null>(null);

  // Սեղանի համարի խմբագրման քարտեզ
  const [tableDrafts, setTableDrafts] = useState<Record<string, string>>({});
  const [savingBookingId, setSavingBookingId] = useState<string | null>(null);

  // Նոր իրադարձության ստեղծման ձևաթուղթ
  const [showCreateForm, setShowCreateForm] = useState<boolean>(
    Boolean(initialCreateMode)
  );
  const [newMode, setNewMode] = useState<EventMode>(
    initialCreateMode ?? "invitation"
  );
  const [themePreset, setThemePreset] = useState<EventThemePreset>(
    "classic_aristocratic"
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [clientOrigin, setClientOrigin] = useState("");

  useEffect(() => {
    setNowMs(Date.now());
    setClientOrigin(window.location.origin);
    setEventDate((prev) => {
      if (prev) return prev;
      const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      d.setHours(18, 0, 0, 0);
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    });
  }, []);
  const [locationName, setLocationName] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [totalCapacity, setTotalCapacity] = useState(80);
  const [priceAmd, setPriceAmd] = useState(0);
  const [serviceFeeAmd, setServiceFeeAmd] = useState(0);
  const [paymentDetails, setPaymentDetails] = useState("");
  const [scheduleDrafts, setScheduleDrafts] = useState<ScheduleItem[]>([
    { time: "14:30", title: "Եկեղեցի", location: "" },
    { time: "17:30", title: "Սրահ", location: "" },
  ]);
  const [slotDrafts, setSlotDrafts] = useState<SlotDraft[]>([]);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [evRes, bkRes, usRes] = await Promise.all([
        fetch("/api/events?scope=admin", { cache: "no-store" }),
        fetch("/api/bookings", { cache: "no-store" }),
        fetch("/api/admin/users", { cache: "no-store" }),
      ]);
      if (
        evRes.status === 401 ||
        bkRes.status === 401 ||
        usRes.status === 401
      ) {
        setAuthenticated(false);
        setEvents([]);
        setBookings([]);
        setUsers([]);
        return;
      }
      if (evRes.ok) {
        const evData = await evRes.json();
        if (evData.events) setEvents(evData.events);
      }
      if (bkRes.ok) {
        const bkData = await bkRes.json();
        if (bkData.bookings) setBookings(bkData.bookings);
      }
      if (usRes.ok) {
        const usData = await usRes.json();
        if (usData.users) setUsers(usData.users);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  async function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcodeInput }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Սխալ մուտքի կոդ կամ գաղտնաբառ։");
        setAuthLoading(false);
        return;
      }

      setPasscodeInput("");
      setAuthenticated(true);
      await refreshAll();
    } catch {
      setAuthError("Կապի խնդիր։ Խնդրում ենք փորձել կրկին։");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setEvents([]);
    setBookings([]);
    setUsers([]);
  }

  async function handleCopyEventLink(event: EventWithAvailability) {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/e/${event.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedEventId(event.id);
      setTimeout(() => setCopiedEventId(null), 2500);
    } catch {
      // ignore
    }
  }

  async function handleCopyManageLink(event: EventWithAvailability) {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/manage/${event.manage_token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedManageId(event.id);
      setTimeout(() => setCopiedManageId(null), 2500);
    } catch {
      // ignore
    }
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);

    if (!title.trim() || !locationName.trim() || !eventDate) {
      setCreateError("Խնդրում ենք լրացնել անվանումը, ամսաթիվը և վայրը։");
      return;
    }

    setCreating(true);
    try {
      const cleanSchedule =
        newMode === "invitation"
          ? scheduleDrafts.filter((s) => s.title.trim() && s.location.trim())
          : [];

      const cleanSlots =
        newMode === "ticket_slot"
          ? slotDrafts.filter((s) => s.slot_label.trim() && s.capacity > 0)
          : [];

      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: newMode,
          theme_preset: themePreset,
          title: title.trim(),
          description: description.trim(),
          event_date: new Date(eventDate).toISOString(),
          location_name: locationName.trim(),
          map_url: mapUrl.trim(),
          is_public: newMode === "invitation" ? false : isPublic,
          total_capacity: Number(totalCapacity) || 80,
          price_amd: newMode === "invitation" ? 0 : Number(priceAmd) || 0,
          service_fee_amd:
            newMode === "invitation" ? 0 : Number(serviceFeeAmd) || 0,
          payment_details: newMode === "invitation" ? "" : paymentDetails.trim(),
          schedule_items: cleanSchedule,
          slots: cleanSlots,
        }),
      });

      const data = await res.json();
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        setCreateError(data.error || "Չհաջողվեց ստեղծել։");
        setCreating(false);
        return;
      }

      setTitle("");
      setDescription("");
      setLocationName("");
      setMapUrl("");
      setPaymentDetails("");
      setPriceAmd(0);
      setServiceFeeAmd(0);
      setSlotDrafts([]);
      setShowCreateForm(false);
      await refreshAll();
    } catch {
      setCreateError("Կապի խնդիր։ Փորձեք կրկին։");
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteEvent(eventId: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Վստա՞հ եք, որ ցանկանում եք հեռացնել այս իրադարձությունը։")
    ) {
      return;
    }
    const res = await fetch(`/api/events/${eventId}`, { method: "DELETE" });
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    await refreshAll();
  }

  async function handlePaymentDecision(
    bookingId: string,
    action: "approve" | "reject"
  ) {
    setSavingBookingId(bookingId);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (res.ok) {
        await refreshAll();
      }
    } finally {
      setSavingBookingId(null);
    }
  }

  async function handleSaveTable(bookingId: string, value: string) {
    setSavingBookingId(bookingId);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table_number: value }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (res.ok) {
        await refreshAll();
      }
    } finally {
      setSavingBookingId(null);
    }
  }

  async function handleDeleteBooking(bookingId: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Հեռացնե՞լ այս հայտը հյուրերի ցանկից։")
    ) {
      return;
    }
    setSavingBookingId(bookingId);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (res.ok) {
        await refreshAll();
      }
    } finally {
      setSavingBookingId(null);
    }
  }

  const filteredBookings = useMemo(() => {
    if (selectedEventFilter === "all") return bookings;
    return bookings.filter((b) => b.event_id === selectedEventFilter);
  }, [bookings, selectedEventFilter]);

  const stats = useMemo(() => {
    const attending = filteredBookings.filter(
      (b) => b.rsvp_status === "attending" && b.payment_status !== "rejected"
    );
    const confirmedGuests = attending
      .filter((b) => b.payment_status === "free" || b.payment_status === "paid")
      .reduce((sum, b) => sum + b.guests_count, 0);
    const pendingPayments = filteredBookings.filter((b) => {
      if (b.payment_status !== "pending") return false;
      if (!b.locked_until || nowMs === null) return true;
      return new Date(b.locked_until).getTime() > nowMs;
    }).length;
    const checkedInGuests = filteredBookings
      .filter((b) => b.pass_status === "used")
      .reduce((sum, b) => sum + b.guests_count, 0);
    const remainingSeats =
      selectedEventFilter === "all"
        ? events.reduce((sum, e) => sum + e.remaining_count, 0)
        : events.find((e) => e.id === selectedEventFilter)?.remaining_count ?? 0;

    return {
      confirmedGuests,
      pendingPayments,
      checkedInGuests,
      remainingSeats,
    };
  }, [filteredBookings, events, selectedEventFilter, nowMs]);

  const userStats = useMemo(() => {
    const organizers = users.filter((u) => u.role === "organizer").length;
    const guests = users.filter((u) => u.role === "guest").length;
    return {
      total: users.length,
      organizers,
      guests,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const rawQ = userSearch.trim().toLowerCase();
    const qDigits = rawQ.replace(/\D/g, "");
    const qTokens = rawQ.split(/\s+/).filter(Boolean);

    return users.filter((u) => {
      if (userRoleFilter !== "all" && u.role !== userRoleFilter) return false;
      if (!rawQ) return true;

      const textParts = [
        u.name,
        u.phone,
        u.email,
        u.contact,
        u.telegram_target || "",
        ...u.events.flatMap((ev) => [ev.title, ev.slug, ev.manage_pin || ""]),
        ...u.participations.flatMap((p) => [p.event_title, p.order_code]),
      ];
      const haystack = textParts.join(" ").toLowerCase();

      // Թվանշանային որոնում հեռախոսահամարի համար (օր․՝ 099123456, +37499123456, 99123456)
      if (qDigits.length >= 3) {
        const phoneDigits = `${u.phone} ${u.contact}`.replace(/\D/g, "");
        const strippedArmeniaQuery = qDigits.startsWith("0")
          ? qDigits.slice(1)
          : qDigits.startsWith("374")
          ? qDigits.slice(3)
          : qDigits;
        if (
          phoneDigits.includes(qDigits) ||
          (strippedArmeniaQuery.length >= 3 &&
            phoneDigits.includes(strippedArmeniaQuery))
        ) {
          return true;
        }
      }

      if (haystack.includes(rawQ)) return true;
      // Անուն + ազգանուն կամ մի քանի բառով որոնում (ցանկացած հերթականությամբ)
      return qTokens.every((token) => haystack.includes(token));
    });
  }, [users, userSearch, userRoleFilter]);

  const selectedUserProfile = useMemo(
    () =>
      selectedUserProfileId
        ? users.find((u) => u.id === selectedUserProfileId) || null
        : null,
    [users, selectedUserProfileId]
  );

  useEffect(() => {
    if (!selectedUserProfileId && !editingUserTarget && !deleteUserTarget) {
      return;
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (deleteUserTarget && !deletingUser) setDeleteUserTarget(null);
        else if (editingUserTarget && !savingUserEdit) setEditingUserTarget(null);
        else if (selectedUserProfileId) setSelectedUserProfileId(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    selectedUserProfileId,
    editingUserTarget,
    deleteUserTarget,
    deletingUser,
    savingUserEdit,
  ]);

  function openEditUserModal(user: AdminUserRecord) {
    setEditingUserTarget(user);
    setEditUserName(user.name || "");
    setEditUserContact(user.phone || user.email || user.contact || "");
    setEditUserTelegram(user.telegram_target || "");
    setEditUserNewPin("");
    setEditUserError(null);
    setUserActionNotice(null);
  }

  async function handleSubmitEditUser(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUserTarget) return;
    setEditUserError(null);

    const trimmedName = editUserName.trim();
    if (trimmedName.length < 2) {
      setEditUserError("Խնդրում ենք գրել առնվազն 2 նիշից բաղկացած անուն։");
      return;
    }

    const trimmedPin = editUserNewPin.trim();
    if (trimmedPin && !/^\d{4}$/.test(trimmedPin)) {
      setEditUserError("Նոր PIN կոդը պետք է կազմված լինի ճիշտ 4 թվանշանից։");
      return;
    }

    setSavingUserEdit(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: editingUserTarget.id,
          role: editingUserTarget.role,
          bookingIds: editingUserTarget.participations.map((p) => p.booking_id),
          name: trimmedName,
          contact: editUserContact.trim(),
          telegram_target: editUserTelegram.trim(),
          new_pin:
            editingUserTarget.role === "organizer" && trimmedPin
              ? trimmedPin
              : undefined,
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        setEditUserError(data.error || "Չհաջողվեց պահպանել փոփոխությունները։");
        return;
      }

      setEditingUserTarget(null);
      setUserActionNotice(
        `«${trimmedName}» օգտատիրոջ տվյալները հաջողությամբ թարմացվեցին նաև պրոֆիլում, հյուրերի ցանկում և QR անցագրերում։`
      );
      await refreshAll();
    } catch {
      setEditUserError("Կապի խնդիր։ Խնդրում ենք փորձել կրկին։");
    } finally {
      setSavingUserEdit(false);
    }
  }

  function openDeleteUserModal(user: AdminUserRecord) {
    setDeleteUserTarget(user);
    setDeleteUserWithEvents(user.events.length > 0);
    setDeleteUserError(null);
    setUserActionNotice(null);
  }

  async function handleConfirmDeleteUser() {
    if (!deleteUserTarget || deletingUser) return;
    setDeleteUserError(null);
    setDeletingUser(true);
    try {
      const deletedName = deleteUserTarget.name;
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: deleteUserTarget.id,
          role: deleteUserTarget.role,
          bookingIds: deleteUserTarget.participations.map((p) => p.booking_id),
          deleteEvents:
            deleteUserTarget.role === "organizer" && deleteUserWithEvents,
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        setDeleteUserError(data.error || "Չհաջողվեց ջնջել օգտատիրոջը։");
        return;
      }

      if (selectedUserProfileId === deleteUserTarget.id) {
        setSelectedUserProfileId(null);
      }
      setDeleteUserTarget(null);
      setUserActionNotice(`«${deletedName}» օգտատերը հաջողությամբ հեռացվեց։`);
      await refreshAll();
    } catch {
      setDeleteUserError("Կապի խնդիր։ Խնդրում ենք փորձել կրկին։");
    } finally {
      setDeletingUser(false);
    }
  }

  async function handleCopyUserValue(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedUserKey(key);
      setTimeout(() => setCopiedUserKey(null), 2200);
    } catch {
      // ignore
    }
  }

  function handleExportUsersCsv() {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const escapeCell = (val: string) =>
      `"${String(val || "").replace(/"/g, '""')}"`;

    const headers = [
      "Դեր",
      "Անուն",
      "Հեռախոսահամար",
      "Էլ․ փոստ",
      "Telegram",
      "Ուղղություն",
      "Ստեղծած միջոցառումներ (Հղում / PIN)",
      "Մասնակցություններ",
      "Գրանցման ամսաթիվ",
    ];

    const rows = filteredUsers.map((u) => {
      const roleLabel =
        u.role === "organizer" ? "Կազմակերպիչ" : "Հյուր / Մասնակից";
      const trackLabel =
        u.branch_track === "personal_celebrations"
          ? "Անձնական տոներ"
          : u.branch_track === "events_slots"
          ? "Միջոցառումներ"
          : "";
      const eventsText = u.events
        .map(
          (ev) =>
            `${ev.title} (${origin}/e/${ev.slug}${
              ev.manage_pin ? ` • PIN: ${ev.manage_pin}` : ""
            })`
        )
        .join(" | ");
      const participationsText = u.participations
        .map(
          (p) =>
            `${p.event_title} (#${p.order_code}${
              p.table_number ? ` • ${p.table_number}` : ""
            }${p.seat_number ? ` / ${p.seat_number}` : ""})`
        )
        .join(" | ");
      const registeredAt = u.created_at
        ? `${formatArmenianDate(u.created_at)} ${formatArmenianTime(u.created_at)}`
        : "";

      return [
        roleLabel,
        u.name,
        u.phone || (!u.email ? u.contact : ""),
        u.email,
        u.telegram_target || "",
        trackLabel,
        eventsText,
        participationsText,
        registeredAt,
      ]
        .map(escapeCell)
        .join(",");
    });

    const csv = "\uFEFF" + [headers.map(escapeCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hexora-users-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ԿԱԶՄԱԿԵՐՊՉԻ ՊԱՇՏՊԱՆՎԱԾ ՄՈՒՏՔ (Փակ է կողմնակի այցելուների համար)
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#08090D] px-4 py-12 flex flex-col items-center justify-center">
        <BrandMark />
        <div className="mt-8 w-full max-w-md rounded-3xl border border-[#E89B54]/35 bg-[#121622] p-7 sm:p-8 shadow-2xl animate-fade-up">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E89B54]/45 bg-[#E89B54]/15 text-[#E89B54]">
            <KeyRound className="h-7 w-7" />
          </div>

          <h1 className="font-serif-armenian mt-5 text-[28px] font-bold text-white">
            Կազմակերպչի մուտք
          </h1>
          <p className="mt-2 text-[17px] text-slate-300">
            Այս բաժինը պաշտպանված է։ Մուտքագրեք կազմակերպչի գաղտնաբառը կամ PIN
            կոդը՝ հյուրերի ցանկը, վճարումները և QR սկաները բացելու համար։
          </p>

          <form onSubmit={handleUnlockSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-passcode"
                className="block text-[16px] font-semibold text-slate-200"
              >
                Մուտքի կոդ կամ գաղտնաբառ
              </label>
              <input
                id="admin-passcode"
                type="password"
                required
                autoFocus
                autoComplete="current-password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Մուտքագրեք կազմակերպչի կոդը"
                className="mt-2 min-h-[56px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[20px] tracking-widest text-white placeholder:tracking-normal placeholder:text-[17px] placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
              />
            </div>

            {authError && (
              <div className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3.5 text-[16px] font-medium text-[#FCA5A5]">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="btn-brand flex w-full items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="h-5 w-5" />
              <span>{authLoading ? "Ստուգվում է..." : "Բացել վահանակը"}</span>
            </button>
          </form>

          <div className="mt-6 border-t border-white/10 pt-4 text-center">
            <Link
              href="/"
              className="text-[16px] font-medium text-slate-400 transition hover:text-white"
            >
              ← Վերադառնալ գլխավոր էջ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#08090D] text-[#F5F2EB] pb-16">
      {/* Օգտատիրոջ խմբագրման պատուհան (Edit User) */}
      {editingUserTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-sm"
          onClick={() => !savingUserEdit && setEditingUserTarget(null)}
        >
          <form
            onSubmit={handleSubmitEditUser}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#DBA354]/45 bg-[#121622] p-5 sm:p-7 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif-armenian text-[22px] font-bold text-[#FAF6EE]">
                  Խմբագրել օգտատիրոջը
                </h3>
                <p className="mt-1 text-[13.5px] text-slate-400">
                  Փոփոխությունը անմիջապես կթարմացվի պրոֆիլում, հյուրերի ցանկում
                  և QR անցագրերում։
                </p>
              </div>
              <button
                type="button"
                disabled={savingUserEdit}
                onClick={() => setEditingUserTarget(null)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                aria-label="Փակել"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-[14.5px] font-semibold text-slate-200">
                  Անուն Ազգանուն
                </label>
                <input
                  type="text"
                  required
                  value={editUserName}
                  onChange={(e) => setEditUserName(e.target.value)}
                  className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[16.5px] text-white focus:border-[#E8BA6B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[14.5px] font-semibold text-slate-200">
                  Հեռախոսահամար կամ էլ․ փոստ
                </label>
                <input
                  type="text"
                  value={editUserContact}
                  onChange={(e) => setEditUserContact(e.target.value)}
                  placeholder="+374 99 123456 կամ name@example.com"
                  className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[16.5px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[14.5px] font-semibold text-slate-200">
                  Telegram (@username կամ Chat ID, ըստ ցանկության)
                </label>
                <input
                  type="text"
                  value={editUserTelegram}
                  onChange={(e) => setEditUserTelegram(e.target.value)}
                  placeholder="@username"
                  className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                />
              </div>

              {editingUserTarget.role === "organizer" && (
                <div>
                  <label className="block text-[14.5px] font-semibold text-slate-200">
                    Նոր 4-նիշ PIN կոդ (ըստ ցանկության)
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={editUserNewPin}
                    onChange={(e) =>
                      setEditUserNewPin(
                        e.target.value.replace(/\D/g, "").slice(0, 4)
                      )
                    }
                    placeholder="Թողեք դատարկ, եթե չեք փոխում"
                    className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[17px] tracking-widest text-white placeholder:tracking-normal placeholder:text-[14px] placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                  />
                </div>
              )}
            </div>

            {editUserError && (
              <div className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3.5 text-[14.5px] text-[#FCA5A5]">
                {editUserError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={savingUserEdit}
                onClick={() => setEditingUserTarget(null)}
                className="btn-secondary-dark !min-h-[48px] px-4 !text-[15px] cursor-pointer"
              >
                Չեղարկել
              </button>
              <button
                type="submit"
                disabled={savingUserEdit}
                className="btn-brand inline-flex !min-h-[48px] items-center justify-center gap-2 px-4 text-[15px] cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>{savingUserEdit ? "Պահպանվում է..." : "Պահպանել"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Օգտատիրոջ ջնջման հաստատման պատուհան (Confirm Delete Modal) */}
      {deleteUserTarget && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-sm"
          onClick={() => !deletingUser && setDeleteUserTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl border-2 border-[#EF4444]/50 bg-[#121622] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-serif-armenian text-[22px] font-bold text-[#FAF6EE]">
                Ջնջե՞լ «{deleteUserTarget.name}» օգտատիրոջը
              </h3>
              <button
                type="button"
                disabled={deletingUser}
                onClick={() => setDeleteUserTarget(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                aria-label="Փակել"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-[15px] leading-relaxed text-slate-300">
              {deleteUserTarget.role === "organizer"
                ? "Այս գործողությունը կհեռացնի կազմակերպչի հաշիվը համակարգից և հնարավոր չէ հետ վերադարձնել։"
                : `Կջնջվեն այս հյուրի բոլոր ${deleteUserTarget.participations.length} գրանցումները և QR անցագրերը։`}
            </p>

            {deleteUserTarget.role === "organizer" &&
              deleteUserTarget.events.length > 0 && (
                <label className="flex items-start gap-3 rounded-2xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-3.5 text-[14px] text-[#FECACA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deleteUserWithEvents}
                    onChange={(e) => setDeleteUserWithEvents(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#EF4444] cursor-pointer"
                  />
                  <span>
                    Ջնջել նաև այս կազմակերպչի ստեղծած{" "}
                    <strong>{deleteUserTarget.events.length}</strong>{" "}
                    միջոցառում(ներ)ը և դրանց հյուրերի հայտերը (տեստային տվյալների
                    լրիվ մաքրում)։
                  </span>
                </label>
              )}

            {deleteUserError && (
              <div className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-[14px] text-[#FCA5A5]">
                {deleteUserError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={deletingUser}
                onClick={() => setDeleteUserTarget(null)}
                className="btn-secondary-dark !min-h-[48px] px-4 !text-[15px] cursor-pointer"
              >
                Չեղարկել
              </button>
              <button
                type="button"
                disabled={deletingUser}
                onClick={handleConfirmDeleteUser}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-[#EF4444] px-4 text-[15px] font-bold text-white transition hover:bg-[#DC2626] disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                <span>{deletingUser ? "Ջնջվում է..." : "Այո, ջնջել"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Օգտատիրոջ ամբողջական պրոֆիլի պատուհան */}
      {selectedUserProfile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-sm"
          onClick={() => setSelectedUserProfileId(null)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#DBA354]/40 bg-[#121622] p-5 sm:p-7 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Պրոֆիլի վերնագիր */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#DBA354]/45 bg-gradient-to-br from-[#F0C87C]/25 via-[#DAA04C]/15 to-[#0B0D13] text-[20px] font-extrabold text-[#F3D192]">
                  {(selectedUserProfile.name || "Օ")
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0] || "")
                    .join("")
                    .toUpperCase()}
                </div>
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[22px] font-bold text-[#FAF6EE] break-words">
                      {selectedUserProfile.name}
                    </h3>
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-0.5 text-[12px] font-bold ${
                        selectedUserProfile.role === "organizer"
                          ? "border border-[#DBA354]/45 bg-[#DBA354]/15 text-[#F3D192]"
                          : "border border-[#10B981]/35 bg-[#10B981]/15 text-[#34D399]"
                      }`}
                    >
                      {selectedUserProfile.role === "organizer"
                        ? "Կազմակերպիչ"
                        : "Հյուր / Մասնակից"}
                    </span>
                    {selectedUserProfile.branch_track && (
                      <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[12px] font-semibold text-slate-300">
                        {selectedUserProfile.branch_track ===
                        "personal_celebrations"
                          ? "Անձնական տոներ"
                          : "Միջոցառումներ"}
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-slate-400">
                    Գրանցվել է՝{" "}
                    <span className="font-semibold text-slate-200">
                      {selectedUserProfile.created_at
                        ? `${formatArmenianDate(
                            selectedUserProfile.created_at
                          )} • ${formatArmenianTime(
                            selectedUserProfile.created_at
                          )}`
                        : "—"}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditUserModal(selectedUserProfile)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DBA354]/45 bg-[#DBA354]/14 px-3 text-[13.5px] font-bold text-[#F3D192] hover:bg-[#DBA354]/25 cursor-pointer"
                  title="Խմբագրել օգտատիրոջը"
                >
                  <Edit3 className="h-4 w-4" />
                  <span className="hidden sm:inline">Խմբագրել</span>
                </button>
                <button
                  type="button"
                  onClick={() => openDeleteUserModal(selectedUserProfile)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 px-3 text-[13.5px] font-bold text-[#FCA5A5] hover:bg-[#EF4444]/22 cursor-pointer"
                  title="Ջնջել օգտատիրոջը"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Ջնջել</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedUserProfileId(null)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                  aria-label="Փակել պրոֆիլը"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Կապի տվյալներ՝ զանգելու և պատճենելու կոճակներով */}
            {(() => {
              const modalPhone =
                selectedUserProfile.phone ||
                (!selectedUserProfile.email ? selectedUserProfile.contact : "");
              const modalDial = modalPhone.replace(/[^\d+]/g, "");
              const phoneCopyKey = `modal-phone-${selectedUserProfile.id}`;
              const emailCopyKey = `modal-email-${selectedUserProfile.id}`;

              return (
                <div className="rounded-2xl border border-white/10 bg-[#0B0D13]/90 p-4 space-y-3">
                  <p className="text-[12px] font-bold uppercase tracking-wider text-[#E8BA6B]">
                    Կապի տվյալներ
                  </p>

                  {modalPhone && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-[16px] font-semibold text-white break-all">
                        <Phone className="h-4 w-4 text-[#E8BA6B]" />
                        {modalPhone}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {modalDial && (
                          <a
                            href={`tel:${modalDial}`}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#10B981]/40 bg-[#10B981]/15 px-3 text-[13px] font-bold text-[#6EE7B7] hover:bg-[#10B981]/25"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            <span>Զանգել</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyUserValue(phoneCopyKey, modalPhone)
                          }
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#121622] px-3 text-[13px] font-semibold text-slate-200 hover:border-[#E8BA6B] cursor-pointer"
                        >
                          {copiedUserKey === phoneCopyKey ? (
                            <Check className="h-3.5 w-3.5 text-[#34D399]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5 text-[#E8BA6B]" />
                          )}
                          <span>
                            {copiedUserKey === phoneCopyKey
                              ? "Պատճենված է"
                              : "Պատճենել"}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {selectedUserProfile.email && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-[15px] text-slate-200 break-all">
                        <Mail className="h-4 w-4 text-[#E8BA6B]" />
                        {selectedUserProfile.email}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`mailto:${selectedUserProfile.email}`}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-white/15 bg-[#121622] px-3 text-[13px] font-semibold text-slate-200 hover:border-[#E8BA6B]"
                        >
                          <Mail className="h-3.5 w-3.5 text-[#E8BA6B]" />
                          <span>Գրել</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyUserValue(
                              emailCopyKey,
                              selectedUserProfile.email
                            )
                          }
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-white/15 bg-[#121622] px-3 text-[13px] font-semibold text-slate-200 hover:border-[#E8BA6B] cursor-pointer"
                        >
                          {copiedUserKey === emailCopyKey ? (
                            <Check className="h-3.5 w-3.5 text-[#34D399]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5 text-[#E8BA6B]" />
                          )}
                          <span>
                            {copiedUserKey === emailCopyKey
                              ? "Պատճենված է"
                              : "Պատճենել"}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {selectedUserProfile.telegram_target && (
                    <p className="text-[14px] text-slate-300">
                      Telegram՝{" "}
                      <strong className="text-white">
                        {selectedUserProfile.telegram_target}
                      </strong>
                    </p>
                  )}

                  {!modalPhone &&
                    !selectedUserProfile.email &&
                    !selectedUserProfile.telegram_target && (
                      <p className="text-[14px] text-slate-400">
                        Կապի տվյալ նշված չէ։
                      </p>
                    )}
                </div>
              );
            })()}

            {/* Կազմակերպած բոլոր միջոցառումները */}
            <div className="space-y-2.5">
              <p className="text-[13px] font-bold uppercase tracking-wider text-[#E8BA6B]">
                Կազմակերպած միջոցառումներ ({selectedUserProfile.events.length})
              </p>
              {selectedUserProfile.events.length === 0 ? (
                <p className="rounded-2xl border border-white/10 bg-[#0B0D13]/60 px-4 py-3 text-[14px] text-slate-400">
                  Կազմակերպած միջոցառումներ չունի։
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedUserProfile.events.map((ev) => {
                    const guestKey = `modal-guest-${ev.id}`;
                    const manageKey = `modal-manage-${ev.id}`;
                    const pinKey = `modal-pin-${ev.id}`;

                    return (
                      <div
                        key={ev.id}
                        className="rounded-2xl border border-[#DBA354]/25 bg-[#0B0D13]/90 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[16px] font-bold text-white break-words">
                              {ev.title}
                            </p>
                            <p className="text-[13px] text-slate-400">
                              {ev.mode === "invitation"
                                ? "Հրավիրատոմս"
                                : "Միջոցառում / Սլոթ"}{" "}
                              • /e/{ev.slug}
                            </p>
                          </div>
                          <Link
                            href={`/e/${ev.slug}`}
                            target="_blank"
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-[13px] font-semibold text-slate-200 hover:border-[#E8BA6B]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Բացել</span>
                          </Link>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyUserValue(
                                guestKey,
                                `${clientOrigin}/e/${ev.slug}`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#121622] px-2.5 py-1.5 text-[13px] font-semibold text-slate-200 hover:border-[#E8BA6B] cursor-pointer"
                          >
                            {copiedUserKey === guestKey ? (
                              <Check className="h-3.5 w-3.5 text-[#34D399]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-[#E8BA6B]" />
                            )}
                            <span>
                              {copiedUserKey === guestKey
                                ? "Պատճենված է"
                                : "Հյուրերի հղում"}
                            </span>
                          </button>

                          <Link
                            href={`/manage/${ev.manage_token}`}
                            target="_blank"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#121622] px-2.5 py-1.5 text-[13px] font-semibold text-slate-200 hover:border-[#E8BA6B]"
                          >
                            <KeyRound className="h-3.5 w-3.5 text-[#E8BA6B]" />
                            <span>Կառավարել</span>
                          </Link>

                          <button
                            type="button"
                            onClick={() =>
                              handleCopyUserValue(
                                manageKey,
                                `${clientOrigin}/manage/${ev.manage_token}`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#121622] px-2.5 py-1.5 text-[13px] font-semibold text-slate-200 hover:border-[#E8BA6B] cursor-pointer"
                          >
                            {copiedUserKey === manageKey ? (
                              <Check className="h-3.5 w-3.5 text-[#34D399]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-[#E8BA6B]" />
                            )}
                            <span>
                              {copiedUserKey === manageKey
                                ? "Պատճենված է"
                                : "Պատճենել գաղտնի հղումը"}
                            </span>
                          </button>

                          {ev.manage_pin && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyUserValue(pinKey, ev.manage_pin || "")
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[#DBA354]/40 bg-[#DBA354]/12 px-2.5 py-1.5 text-[13px] font-bold text-[#F3D192] hover:bg-[#DBA354]/20 cursor-pointer"
                            >
                              <span>
                                {copiedUserKey === pinKey
                                  ? "PIN պատճենված է"
                                  : `PIN՝ ${ev.manage_pin}`}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Բոլոր մասնակցությունները */}
            <div className="space-y-2.5">
              <p className="text-[13px] font-bold uppercase tracking-wider text-[#34D399]">
                Մասնակցություններ ({selectedUserProfile.participations.length})
              </p>
              {selectedUserProfile.participations.length === 0 ? (
                <p className="rounded-2xl border border-white/10 bg-[#0B0D13]/60 px-4 py-3 text-[14px] text-slate-400">
                  Մասնակցություններ չունի։
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedUserProfile.participations.map((p) => (
                    <div
                      key={p.booking_id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0B0D13]/90 px-4 py-3 text-[14px]"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white break-words">
                          {p.event_title}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[13px] text-slate-400">
                          <span className="font-bold text-[#E8BA6B]">
                            #{p.order_code}
                          </span>
                          {p.table_number && (
                            <span>
                              • {p.table_number}
                              {p.seat_number ? ` / ${p.seat_number}` : ""}
                            </span>
                          )}
                          <span>
                            •{" "}
                            {p.rsvp_status === "declined"
                              ? "Չի կարող գալ"
                              : p.pass_status === "used"
                              ? "Մուտք է գործել"
                              : p.payment_status === "pending"
                              ? "Սպասում է վճարման"
                              : p.payment_status === "rejected"
                              ? "Մերժված"
                              : "Հաստատված"}
                          </span>
                        </div>
                      </div>

                      {p.rsvp_status === "attending" && (
                        <Link
                          href={`/p/${p.pass_code}`}
                          target="_blank"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#121622] px-3 py-1.5 text-[13px] font-semibold text-slate-200 hover:border-[#E8BA6B]"
                        >
                          <QrCode className="h-3.5 w-3.5 text-[#E8BA6B]" />
                          <span>Բացել QR</span>
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Կտրոնի նախադիտման պատուհան */}
      {receiptModalUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setReceiptModalUrl(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-xl overflow-auto rounded-3xl border border-white/15 bg-[#121622] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-[20px] font-bold text-white">
                Վճարման կտրոն
              </h3>
              <button
                type="button"
                onClick={() => setReceiptModalUrl(null)}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            {receiptModalUrl.toLowerCase().endsWith(".pdf") ? (
              <a
                href={receiptModalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-brand flex w-full items-center justify-center"
              >
                Բացել փաստաթուղթը նոր պատուհանում
              </a>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={receiptModalUrl}
                alt="Վճարման կտրոն"
                className="max-h-[70vh] w-full rounded-2xl object-contain bg-black/40"
              />
            )}
          </div>
        </div>
      )}

      {/* Վերին գոտի */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0D13]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-6 sm:py-3.5">
          <BrandMark />
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={refreshAll}
              disabled={refreshing}
              className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-xl border border-white/15 bg-[#121622] text-slate-200 hover:border-[#E89B54] cursor-pointer"
              title="Թարմացնել տվյալները"
            >
              <RefreshCw
                className={`h-4 w-4 sm:h-5 sm:w-5 ${refreshing ? "animate-spin" : ""}`}
              />
            </button>
            <Link
              href="/"
              className="hidden sm:inline-flex min-h-[44px] items-center rounded-xl border border-white/15 bg-[#121622] px-4 text-[15px] font-medium text-slate-200 hover:border-[#E89B54]"
            >
              Գլխավոր էջ
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex h-9 sm:h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-[#121622] px-3 sm:px-4 text-[13.5px] sm:text-[15px] font-semibold text-slate-200 hover:border-[#EF4444] hover:text-[#FCA5A5] cursor-pointer"
              title="Փակել վահանակը և դուրս գալ"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Ելք</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
        {/* Վահանակի վերնագիր և կապի կարգավիճակ */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif-armenian text-[28px] font-bold text-white sm:text-[34px]">
              Կազմակերպչի վահանակ
            </h1>
            <p className="mt-1 text-[17px] text-slate-300">
              Ստեղծեք հրավիրատոմսեր, նշանակեք սեղաններ, հաստատեք վճարումները և
              ստուգեք մուտքի QR անցագրերը։
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${
                supabaseEnabled
                  ? "bg-[#10B981]/15 text-[#34D399]"
                  : "bg-white/10 text-slate-300"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              {supabaseEnabled ? "Ամպային բազա՝ միացված" : "Տեղային պահոց"}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${
                telegramEnabled
                  ? "bg-[#10B981]/15 text-[#34D399]"
                  : "bg-white/10 text-slate-300"
              }`}
            >
              {telegramEnabled
                ? "Telegram ծանուցումներ՝ միացված"
                : "Telegram՝ կարգավորված չէ"}
            </span>
          </div>
        </div>

        {/* 4 Հիմնական ներդիրներ */}
        <div className="mb-7 grid grid-cols-1 gap-2.5 rounded-2xl border border-[#DBA354]/20 bg-[#10131C]/90 p-2 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => setActiveTab("events")}
            className={`flex min-h-[54px] items-center justify-center gap-2 rounded-xl px-3.5 text-[16px] font-bold transition-all duration-200 cursor-pointer ${
              activeTab === "events"
                ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.6)]"
                : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
            }`}
          >
            <Calendar className="h-5 w-5 shrink-0" />
            <span>Իրադարձություններ</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("guests")}
            className={`flex min-h-[54px] items-center justify-center gap-2 rounded-xl px-3.5 text-[16px] font-bold transition-all duration-200 cursor-pointer ${
              activeTab === "guests"
                ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.6)]"
                : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
            }`}
          >
            <Users className="h-5 w-5 shrink-0" />
            <span>Հյուրեր և Սեղաններ</span>
            {stats.pendingPayments > 0 && (
              <span className="rounded-full bg-[#090A0E]/85 px-2.5 py-0.5 text-[13px] font-extrabold text-[#F3D192]">
                {stats.pendingPayments}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`flex min-h-[54px] items-center justify-center gap-2 rounded-xl px-3.5 text-[16px] font-bold transition-all duration-200 cursor-pointer ${
              activeTab === "users"
                ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.6)]"
                : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
            }`}
          >
            <UserCheck className="h-5 w-5 shrink-0" />
            <span>Օգտատերեր</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[13px] font-extrabold ${
                activeTab === "users"
                  ? "bg-[#090A0E]/85 text-[#F3D192]"
                  : "bg-white/10 text-[#F3D192]"
              }`}
            >
              {users.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("scanner")}
            className={`flex min-h-[54px] items-center justify-center gap-2 rounded-xl px-3.5 text-[16px] font-bold transition-all duration-200 cursor-pointer ${
              activeTab === "scanner"
                ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.6)]"
                : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
            }`}
          >
            <ScanLine className="h-5 w-5 shrink-0" />
            <span>Մուտքի Ստուգում (QR)</span>
          </button>
        </div>

        {/* ՆԵՐԴԻՐ 1 — ԻՄ ԻՐԱԴԱՐՁՈՒԹՅՈՒՆՆԵՐԸ */}
        {activeTab === "events" && (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-[22px] font-bold text-white">
                Իրադարձություններ ({events.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateForm((v) => !v)}
                className="btn-brand inline-flex items-center justify-center gap-2 px-6 cursor-pointer"
              >
                <Plus className="h-5 w-5" />
                <span>
                  {showCreateForm
                    ? "Փակել ձևաթուղթը"
                    : "Ստեղծել նոր հրավեր / միջոցառում"}
                </span>
              </button>
            </div>

            {/* Նոր իրադարձության ստեղծման ձևաթուղթ */}
            {showCreateForm && (
              <form
                onSubmit={handleCreateEvent}
                className="rounded-3xl border border-[#E89B54]/45 bg-[#121622] p-6 sm:p-8 space-y-6 animate-fade-up"
              >
                <div>
                  <h3 className="font-serif-armenian text-[24px] font-bold text-white">
                    Նոր հրավիրատոմս կամ միջոցառում
                  </h3>
                  <p className="mt-1 text-[16px] text-slate-300">
                    Ընտրեք ռեժիմը և լրացրեք հիմնական տվյալները 2 րոպեում։
                  </p>
                </div>

                {/* Ռեժիմի ընտրություն */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewMode("invitation");
                      setIsPublic(false);
                    }}
                    className={`flex min-h-[76px] items-center gap-3.5 rounded-2xl border-2 px-5 py-3.5 text-left transition-all duration-200 cursor-pointer ${
                      newMode === "invitation"
                        ? "border-[#F0C87C] bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_10px_24px_-10px_rgba(219,163,84,0.65)]"
                        : "border-white/15 bg-[#0B0D14]/85 text-[#D8DCE6] hover:border-[#DBA354]/60"
                    }`}
                  >
                    <Sparkles className="h-6 w-6 shrink-0" />
                    <div>
                      <p className="text-[18px] font-bold">
                        Անձնական հրավիրատոմս
                      </p>
                      <p className="text-[14px] opacity-85">
                        Հարսանիք, կնունք, ծնունդ • Միշտ փակ (միայն հղումով)
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewMode("ticket_slot")}
                    className={`flex min-h-[76px] items-center gap-3.5 rounded-2xl border-2 px-5 py-3.5 text-left transition-all duration-200 cursor-pointer ${
                      newMode === "ticket_slot"
                        ? "border-[#F0C87C] bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_10px_24px_-10px_rgba(219,163,84,0.65)]"
                        : "border-white/15 bg-[#0B0D14]/85 text-[#D8DCE6] hover:border-[#DBA354]/60"
                    }`}
                  >
                    <Ticket className="h-6 w-6 shrink-0" />
                    <div>
                      <p className="text-[18px] font-bold">
                        Միջոցառում / Ժամային սլոթ
                      </p>
                      <p className="text-[14px] opacity-85">
                        Վորքշոփ, երեկո, տեղերի ամրագրում և վճարում
                      </p>
                    </div>
                  </button>
                </div>

                {/* Թեմատիկ ոճի ընտրություն */}
                <div className="space-y-2.5">
                  <label className="block text-[16px] font-semibold text-slate-200">
                    Հրավիրատոմսի թեմատիկ ոճը
                  </label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {EVENT_THEME_LIST.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setThemePreset(t.id)}
                        className={`flex items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition-all duration-200 cursor-pointer ${
                          themePreset === t.id
                            ? "border-[#E8BA6B] bg-[#DBA354]/[0.14]"
                            : "border-white/15 bg-[#0B0D14]/85 hover:border-[#DBA354]/60"
                        }`}
                      >
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 text-[14px] font-bold"
                          style={{
                            backgroundColor: t.swatchBg,
                            borderColor: t.swatchAccent,
                            color: t.swatchText,
                          }}
                        >
                          Աա
                        </span>
                        <span className="text-[15px] font-bold text-white">
                          {t.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Հիմնական դաշտեր */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-[16px] font-semibold text-slate-200">
                      Անվանումը
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={
                        newMode === "invitation"
                          ? "Օրինակ՝ Դավիթի և Մարիամի Հարսանիք"
                          : "Օրինակ՝ Գինու համտեսի երեկո"
                      }
                      className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[18px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[16px] font-semibold text-slate-200">
                      Ամսաթիվ և ժամ
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[18px] text-white focus:border-[#E89B54] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[16px] font-semibold text-slate-200">
                      Տեղերի ընդհանուր քանակ
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={totalCapacity === 0 ? "" : String(totalCapacity)}
                      onChange={(e) => {
                        const clean = sanitizePositiveIntInput(e.target.value, {
                          allowZero: false,
                          max: 5000,
                        });
                        setTotalCapacity(clean ? Number(clean) : 0);
                      }}
                      placeholder="80"
                      className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[18px] text-white focus:border-[#E89B54] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[16px] font-semibold text-slate-200">
                      Վայրը / Հասցեն
                    </label>
                    <div className="mt-1.5">
                      <VenueAutocompleteInput
                        required
                        value={locationName}
                        onChange={setLocationName}
                        onSelectMapUrl={(url) => {
                          if (!mapUrl.trim()) setMapUrl(url);
                        }}
                        placeholder="Որոնեք սրահ կամ հասցե (օր․՝ Դվին Հոլլ, Պարոնյան 40)..."
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[16px] font-semibold text-slate-200">
                      Քարտեզի հղում (ըստ ցանկության)
                    </label>
                    <input
                      type="url"
                      value={mapUrl}
                      onChange={(e) => setMapUrl(e.target.value)}
                      placeholder="Քարտեզի հղումը (ըստ ցանկության)"
                      className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[18px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[16px] font-semibold text-slate-200">
                      Նկարագրություն / Ջերմ ուղերձ հյուրերին
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Գրեք հրավերի տեքստը կամ միջոցառման մանրամասները..."
                      className="mt-1.5 w-full rounded-2xl border border-white/15 bg-[#0B0D13] p-4 text-[17px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Ռեժիմ Ա՝ Ժամանակացույց (Եկեղեցի, Սրահ) */}
                {newMode === "invitation" && (
                  <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0B0D13]/70 p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[17px] font-bold text-white">
                          Օրվա ժամանակացույց (ըստ ցանկության)
                        </p>
                        <p className="text-[14px] text-slate-400">
                          Օրինակ՝ Եկեղեցի և Սրահ՝ յուրաքանչյուրն իր քարտեզի
                          կոճակով
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setScheduleDrafts((prev) => [
                            ...prev,
                            { time: "19:00", title: "", location: "" },
                          ])
                        }
                        className="rounded-xl border border-[#E89B54]/50 px-3.5 py-2 text-[15px] font-semibold text-[#E89B54] hover:bg-[#E89B54]/10 cursor-pointer"
                      >
                        + Ավելացնել կետ
                      </button>
                    </div>

                    {scheduleDrafts.map((item, idx) => (
                      <div
                        key={idx}
                        className="grid gap-2.5 sm:grid-cols-12 items-center"
                      >
                        <input
                          type="text"
                          value={item.time}
                          onChange={(e) => {
                            const next = [...scheduleDrafts];
                            next[idx] = { ...next[idx], time: e.target.value };
                            setScheduleDrafts(next);
                          }}
                          placeholder="14:30"
                          className="min-h-[48px] rounded-xl border border-white/15 bg-[#121622] px-3 text-[16px] text-white sm:col-span-2"
                        />
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => {
                            const next = [...scheduleDrafts];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setScheduleDrafts(next);
                          }}
                          placeholder="Եկեղեցի կամ Սրահ"
                          className="min-h-[48px] rounded-xl border border-white/15 bg-[#121622] px-3 text-[16px] text-white sm:col-span-4"
                        />
                        <input
                          type="text"
                          value={item.location}
                          onChange={(e) => {
                            const next = [...scheduleDrafts];
                            next[idx] = {
                              ...next[idx],
                              location: e.target.value,
                            };
                            setScheduleDrafts(next);
                          }}
                          placeholder="Վայրի հասցեն"
                          className="min-h-[48px] rounded-xl border border-white/15 bg-[#121622] px-3 text-[16px] text-white sm:col-span-5"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setScheduleDrafts((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-[#EF4444] cursor-pointer"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Ռեժիմ Բ՝ Գին, Վճարման տվյալներ և Ժամային սլոթեր */}
                {newMode === "ticket_slot" && (
                  <div className="space-y-5 rounded-2xl border border-white/10 bg-[#0B0D13]/70 p-4 sm:p-5">
                    <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#121622] px-4 py-3 text-[15px] text-slate-300">
                      <Lock className="h-4 w-4 shrink-0 text-[#E89B54]" />
                      <span>
                        Իրադարձությունը հասանելի է միայն իր եզակի հղումով և չի
                        ցուցադրվում գլխավոր էջի ցանկում։
                      </span>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-[16px] font-semibold text-slate-200">
                          Մասնակցության արժեք (֏, 0 = անվճար)
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={priceAmd === 0 ? "" : String(priceAmd)}
                          onChange={(e) => {
                            const clean = sanitizePositiveIntInput(e.target.value, {
                              allowZero: true,
                              max: 5000000,
                            });
                            setPriceAmd(clean ? Number(clean) : 0);
                          }}
                          placeholder="0 (Անվճար)"
                          className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#121622] px-4 text-[18px] text-white focus:border-[#E89B54] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[16px] font-semibold text-slate-200">
                          Սպասարկման վճար (֏, ըստ ցանկության)
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={serviceFeeAmd === 0 ? "" : String(serviceFeeAmd)}
                          onChange={(e) => {
                            const clean = sanitizePositiveIntInput(e.target.value, {
                              allowZero: true,
                              max: 500000,
                            });
                            setServiceFeeAmd(clean ? Number(clean) : 0);
                          }}
                          placeholder="0"
                          className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#121622] px-4 text-[18px] text-white focus:border-[#E89B54] focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[16px] font-semibold text-slate-200">
                          Վճարման տվյալներ (Idram կամ բանկային քարտ)
                        </label>
                        <textarea
                          rows={2}
                          value={paymentDetails}
                          onChange={(e) => setPaymentDetails(e.target.value)}
                          placeholder="Օրինակ՝ Իդրամ՝ 104829510 կամ քարտի համարը և ստացողի անունը"
                          className="mt-1.5 w-full rounded-2xl border border-white/15 bg-[#121622] p-3.5 text-[17px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Ժամային սլոթեր */}
                    <div className="space-y-3 border-t border-white/10 pt-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[17px] font-bold text-white">
                            Ժամային սլոթեր (ըստ անհրաժեշտության)
                          </p>
                          <p className="text-[14px] text-slate-400">
                            Օրինակ՝ 18:00 - 19:30 (12 տեղ), 20:00 - 21:30 (12
                            տեղ)
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setSlotDrafts((prev) => [
                              ...prev,
                              { slot_label: "18:00 - 19:30", capacity: 12 },
                            ])
                          }
                          className="rounded-xl border border-[#E89B54]/50 px-3.5 py-2 text-[15px] font-semibold text-[#E89B54] hover:bg-[#E89B54]/10 cursor-pointer"
                        >
                          + Ավելացնել սլոթ
                        </button>
                      </div>

                      {slotDrafts.map((slot, idx) => (
                        <div
                          key={idx}
                          className="grid gap-2.5 sm:grid-cols-12 items-center"
                        >
                          <input
                            type="text"
                            value={slot.slot_label}
                            onChange={(e) => {
                              const next = [...slotDrafts];
                              next[idx] = {
                                ...next[idx],
                                slot_label: e.target.value,
                              };
                              setSlotDrafts(next);
                            }}
                            placeholder="Օր․՝ 18:00 - 19:30"
                            className="min-h-[48px] rounded-xl border border-white/15 bg-[#121622] px-3 text-[16px] text-white sm:col-span-7"
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            value={slot.capacity === 0 ? "" : String(slot.capacity)}
                            onChange={(e) => {
                              const clean = sanitizePositiveIntInput(
                                e.target.value,
                                { allowZero: false, max: 2000 }
                              );
                              const next = [...slotDrafts];
                              next[idx] = {
                                ...next[idx],
                                capacity: clean ? Number(clean) : 0,
                              };
                              setSlotDrafts(next);
                            }}
                            placeholder="Տեղերի քանակ"
                            className="min-h-[48px] rounded-xl border border-white/15 bg-[#121622] px-3 text-[16px] text-white sm:col-span-4"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setSlotDrafts((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-[#EF4444] cursor-pointer"
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {createError && (
                  <p className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-4 text-[16px] text-[#FCA5A5]">
                    {createError}
                  </p>
                )}

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="submit"
                    disabled={creating}
                    className="btn-brand px-8 cursor-pointer"
                  >
                    {creating
                      ? "Ստեղծվում է..."
                      : newMode === "invitation"
                      ? "Ստեղծել հրավիրատոմսը"
                      : "Ստեղծել միջոցառումը"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="btn-secondary-dark px-6 cursor-pointer"
                  >
                    Չեղարկել
                  </button>
                </div>
              </form>
            )}

            {/* Իրադարձությունների ցանկ */}
            <div className="grid gap-5 md:grid-cols-2">
              {events.map((ev) => (
                <article
                  key={ev.id}
                  className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#121622] p-6"
                >
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[14px] font-semibold ${
                          ev.mode === "invitation"
                            ? "border border-[#DBA354]/45 bg-[#DBA354]/14 text-[#F3D192]"
                            : "border border-[#E5C896]/35 bg-white/[0.06] text-[#E5C896]"
                        }`}
                      >
                        {ev.mode === "invitation"
                          ? "Հրավիրատոմս"
                          : "Միջոցառում / Սլոթ"}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold ${
                          ev.is_public
                            ? "bg-[#10B981]/15 text-[#34D399]"
                            : "bg-white/10 text-slate-300"
                        }`}
                      >
                        {ev.is_public ? (
                          <>
                            <Globe className="h-3.5 w-3.5" />
                            Հանրային
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            Փակ (միայն հղումով)
                          </>
                        )}
                      </span>
                    </div>

                    <h3 className="font-serif-armenian text-[22px] font-bold text-white">
                      {ev.title}
                    </h3>

                    <div className="space-y-1.5 text-[16px] text-slate-300">
                      <p className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-[#E89B54]" />
                        <span>
                          {formatArmenianDate(ev.event_date)} •{" "}
                          {formatArmenianTime(ev.event_date)}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-[#E89B54]" />
                        <span className="line-clamp-1">{ev.location_name}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#0B0D13]/80 px-4 py-3 text-[15px]">
                      <span className="text-slate-300">
                        Ամրագրված՝{" "}
                        <strong className="text-white">
                          {ev.reserved_count}
                        </strong>{" "}
                        / {ev.total_capacity}
                      </span>
                      <span className="font-bold text-[#E89B54]">
                        {ev.mode === "invitation"
                          ? "Անվճար"
                          : formatAmd(ev.price_amd)}
                      </span>
                    </div>
                  </div>

                  {/* 1 սեղմումով հղման պատճենում և գործողություններ */}
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleCopyEventLink(ev)}
                      className="btn-brand flex-1 inline-flex items-center justify-center gap-2 px-4 text-[16px] cursor-pointer"
                    >
                      {copiedEventId === ev.id ? (
                        <>
                          <Check className="h-5 w-5" />
                          <span>Հղումը պատճենված է</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-5 w-5" />
                          <span>Պատճենել հղումը</span>
                        </>
                      )}
                    </button>

                    <Link
                      href={`/e/${ev.slug}`}
                      target="_blank"
                      className="btn-secondary-dark inline-flex items-center justify-center gap-1.5 px-4 text-[16px]"
                      title="Բացել հրավերի էջը"
                    >
                      <ExternalLink className="h-5 w-5" />
                      <span>Բացել</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleCopyManageLink(ev)}
                      className="btn-secondary-dark inline-flex items-center justify-center gap-1.5 px-3.5 text-[15px] cursor-pointer"
                      title="Պատճենել տանտիրոջ գաղտնի կառավարման հղումը"
                    >
                      {copiedManageId === ev.id ? (
                        <>
                          <Check className="h-4 w-4 text-[#10B981]" />
                          <span>Պատճենված է</span>
                        </>
                      ) : (
                        <>
                          <KeyRound className="h-4 w-4 text-[#E89B54]" />
                          <span>Գաղտնի հղում</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEventFilter(ev.id);
                        setActiveTab("guests");
                      }}
                      className="btn-secondary-dark inline-flex items-center justify-center px-3.5 cursor-pointer"
                      title="Տեսնել հյուրերին"
                    >
                      <Users className="h-5 w-5 text-[#E89B54]" />
                    </button>

                    {!ev.is_demo && (
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev.id)}
                        className="flex min-h-[52px] w-12 items-center justify-center rounded-2xl border border-white/10 bg-[#0B0D13] text-slate-400 hover:border-[#EF4444]/60 hover:text-[#EF4444] cursor-pointer"
                        title="Հեռացնել"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* ՆԵՐԴԻՐ 2 — ՀՅՈՒՐԵՐ ԵՎ ՍԵՂԱՆՆԵՐ */}
        {activeTab === "guests" && (
          <div className="space-y-6">
            {/* Ընդհանուր վիճակագրություն */}
            <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-[#121622] p-5">
                <p className="text-[14px] text-slate-400">Հաստատված հյուրեր</p>
                <p className="mt-1 text-[32px] font-extrabold text-[#10B981]">
                  {stats.confirmedGuests}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#121622] p-5">
                <p className="text-[14px] text-slate-400">Սպասվող վճարումներ</p>
                <p className="mt-1 text-[32px] font-extrabold text-[#F59E0B]">
                  {stats.pendingPayments}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#121622] p-5">
                <p className="text-[14px] text-slate-400">Մուտք գործածներ</p>
                <p className="mt-1 text-[32px] font-extrabold text-white">
                  {stats.checkedInGuests}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#121622] p-5">
                <p className="text-[14px] text-slate-400">Ազատ տեղեր</p>
                <p className="mt-1 text-[32px] font-extrabold text-[#E89B54]">
                  {stats.remainingSeats}
                </p>
              </div>
            </div>

            {/* Ֆիլտր ըստ իրադարձության */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-[22px] font-bold text-white">
                Հյուրերի ցանկ ({filteredBookings.length})
              </h2>
              <select
                value={selectedEventFilter}
                onChange={(e) => setSelectedEventFilter(e.target.value)}
                className="min-h-[52px] rounded-2xl border border-white/15 bg-[#121622] px-4 text-[17px] text-white focus:border-[#E89B54] focus:outline-none"
              >
                <option value="all">Բոլոր իրադարձությունները</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-[#121622] p-10 text-center text-[18px] text-slate-300">
                Դեռ գրանցված հյուրեր չկան։ Կիսվեք հղումով՝ առաջին հյուրերին
                ստանալու համար։
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBookings.map((booking) => {
                  const tableValue =
                    tableDrafts[booking.id] ?? booking.table_number ?? "";
                  const isBusy = savingBookingId === booking.id;
                  const isLockExpired =
                    nowMs !== null &&
                    booking.payment_status === "pending" &&
                    booking.locked_until &&
                    new Date(booking.locked_until).getTime() <= nowMs;

                  return (
                    <article
                      key={booking.id}
                      className="rounded-3xl border border-white/10 bg-[#121622] p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[21px] font-bold text-white break-words">
                              {booking.guest_name}
                            </h3>
                            <span className="rounded-lg bg-white/10 px-2.5 py-0.5 text-[14px] font-bold text-[#E89B54]">
                              #{booking.order_code}
                            </span>
                            <span className="rounded-lg bg-white/10 px-2.5 py-0.5 text-[14px] font-semibold text-slate-200">
                              {booking.guests_count} հյուր
                            </span>
                          </div>

                          <p className="text-[15px] text-slate-300">
                            {booking.event_title}
                            {booking.slot_label ? ` • ${booking.slot_label}` : ""}
                          </p>

                          {booking.guest_contact && (
                            <p className="text-[15px] text-slate-400 break-words">
                              Կապ՝ {booking.guest_contact}
                            </p>
                          )}
                        </div>

                        {/* Կարգավիճակի պիտակներ */}
                        <div className="flex flex-wrap items-center gap-2">
                          {booking.rsvp_status === "declined" ? (
                            <span className="rounded-full bg-[#EF4444]/15 px-3.5 py-1.5 text-[14px] font-bold text-[#FCA5A5]">
                              Չի կարող գալ
                            </span>
                          ) : booking.pass_status === "used" ? (
                            <span className="rounded-full bg-[#EF4444]/15 px-3.5 py-1.5 text-[14px] font-bold text-[#FCA5A5]">
                              Մուտք է գործել
                            </span>
                          ) : booking.payment_status === "rejected" ? (
                            <span className="rounded-full bg-[#EF4444]/15 px-3.5 py-1.5 text-[14px] font-bold text-[#FCA5A5]">
                              Վճարումը մերժված է
                            </span>
                          ) : isLockExpired ? (
                            <span className="rounded-full bg-white/10 px-3.5 py-1.5 text-[14px] font-bold text-slate-300">
                              Ժամկետն ավարտվել է • տեղն ազատված է
                            </span>
                          ) : booking.payment_status === "pending" ? (
                            <span className="rounded-full bg-[#F59E0B]/20 px-3.5 py-1.5 text-[14px] font-bold text-[#FCD34D]">
                              Սպասում է հաստատման •{" "}
                              {formatAmd(booking.total_amount_amd)}
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#10B981]/20 px-3.5 py-1.5 text-[14px] font-bold text-[#34D399]">
                              Ակտիվ անցագիր
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Բարեմաղթանք */}
                      {booking.wish_text && (
                        <div className="rounded-2xl border border-[#E89B54]/25 bg-[#0B0D13]/70 p-3.5 text-[16px] italic text-slate-200">
                          «{booking.wish_text}»
                        </div>
                      )}

                      {/* Սեղանի նշանակում + Վճարման 1-click հաստատում/մերժում + Անցագրի հղում */}
                      <div className="flex flex-col gap-3 border-t border-white/10 pt-4 lg:flex-row lg:items-center lg:justify-between">
                        {/* Սեղանի նշանակում */}
                        {booking.rsvp_status === "attending" && (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              list="hexora-table-options"
                              value={tableValue}
                              onChange={(e) =>
                                setTableDrafts((prev) => ({
                                  ...prev,
                                  [booking.id]: e.target.value,
                                }))
                              }
                              placeholder="Սեղան № 7"
                              className="min-h-[48px] w-48 rounded-xl border border-white/15 bg-[#0B0D13] px-3.5 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleSaveTable(booking.id, tableValue)
                              }
                              className="min-h-[48px] rounded-xl border border-[#E89B54]/50 bg-[#E89B54]/15 px-4 text-[15px] font-bold text-[#F5B971] hover:bg-[#E89B54]/25 cursor-pointer"
                            >
                              Նշանակել սեղան
                            </button>
                          </div>
                        )}

                        {/* Վճարման հաստատում / մերժում, կտրոն և հեռացում */}
                        <div className="flex flex-wrap items-center gap-2">
                          {booking.receipt_url && (
                            <button
                              type="button"
                              onClick={() =>
                                setReceiptModalUrl(booking.receipt_url)
                              }
                              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B0D13] px-4 text-[15px] font-semibold text-slate-200 hover:border-[#E89B54] cursor-pointer"
                            >
                              <FileImage className="h-4 w-4 text-[#E89B54]" />
                              <span>Տեսնել կտրոնը</span>
                            </button>
                          )}

                          {booking.payment_status === "pending" && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handlePaymentDecision(booking.id, "approve")
                                }
                                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#10B981] px-4 text-[16px] font-bold text-white hover:bg-[#059669] cursor-pointer"
                              >
                                <CheckCircle2 className="h-5 w-5" />
                                <span>Հաստատել</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handlePaymentDecision(booking.id, "reject")
                                }
                                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#EF4444] px-4 text-[16px] font-bold text-white hover:bg-[#DC2626] cursor-pointer"
                              >
                                <XCircle className="h-5 w-5" />
                                <span>Մերժել</span>
                              </button>
                            </>
                          )}

                          {booking.rsvp_status === "attending" && (
                            <Link
                              href={`/p/${booking.pass_code}`}
                              target="_blank"
                              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B0D13] px-4 text-[15px] font-semibold text-slate-200 transition hover:border-[#E8BA6B]"
                            >
                              <QrCode className="h-4 w-4 text-[#E8BA6B]" />
                              <span>Անցագիր</span>
                              <Eye className="h-4 w-4 opacity-70" />
                            </Link>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteBooking(booking.id)}
                            className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-[#0B0D13] text-slate-400 hover:border-[#EF4444]/60 hover:text-[#EF4444] cursor-pointer"
                            title="Հեռացնել հայտը"
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Արագ առաջարկվող սեղանների ցանկ */}
            <datalist id="hexora-table-options">
              {Array.from({ length: 20 }, (_, i) => (
                <option key={i + 1} value={`Սեղան № ${i + 1}`} />
              ))}
            </datalist>
          </div>
        )}

        {/* ՆԵՐԴԻՐ 3 — ՀԱՐԹԱԿԻ ԲՈԼՈՐ ԳՐԱՆՑՎԱԾ ՕԳՏԱՏԵՐԵՐԸ ԵՎ ԿԱԶՄԱԿԵՐՊԻՉՆԵՐԸ */}
        {activeTab === "users" && (
          <div className="space-y-6">
            {userActionNotice && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#10B981]/40 bg-[#10B981]/12 px-4 py-3 text-[14.5px] font-medium text-[#6EE7B7]">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#34D399]" />
                  <span>{userActionNotice}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setUserActionNotice(null)}
                  className="text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Ամփոփ ցուցանիշներ */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#DBA354]/25 bg-[#121622] p-5">
                <p className="text-[14px] text-slate-400">
                  Ընդհանուր օգտատերեր
                </p>
                <p className="mt-1 text-[32px] font-extrabold text-[#FAF6EE]">
                  {userStats.total}
                </p>
              </div>
              <div className="rounded-2xl border border-[#DBA354]/25 bg-[#121622] p-5">
                <p className="text-[14px] text-slate-400">Կազմակերպիչներ</p>
                <p className="mt-1 text-[32px] font-extrabold text-[#E8BA6B]">
                  {userStats.organizers}
                </p>
              </div>
              <div className="rounded-2xl border border-[#10B981]/25 bg-[#121622] p-5">
                <p className="text-[14px] text-slate-400">
                  Հյուրեր / Մասնակիցներ
                </p>
                <p className="mt-1 text-[32px] font-extrabold text-[#34D399]">
                  {userStats.guests}
                </p>
              </div>
            </div>

            {/* Որոնում, դերի ֆիլտր և Excel արտահանում */}
            <div className="rounded-3xl border border-white/10 bg-[#121622] p-4 sm:p-5 space-y-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#DBA354]" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Որոնել անունով, հեռախոսով, էլ․ փոստով, միջոցառումով կամ PIN-ով..."
                    className="min-h-[50px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] pl-11 pr-10 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                  />
                  {userSearch && (
                    <button
                      type="button"
                      onClick={() => setUserSearch("")}
                      className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                      aria-label="Մաքրել որոնումը"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleExportUsersCsv}
                  disabled={filteredUsers.length === 0}
                  className="btn-brand inline-flex min-h-[50px] items-center justify-center gap-2 px-5 text-[15px] cursor-pointer disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  <span>Ներբեռնել ցուցակը (Excel)</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      {
                        id: "all",
                        label: `Բոլորը (${userStats.total})`,
                      },
                      {
                        id: "organizer",
                        label: `Կազմակերպիչներ (${userStats.organizers})`,
                      },
                      {
                        id: "guest",
                        label: `Հյուրեր (${userStats.guests})`,
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setUserRoleFilter(item.id)}
                      className={`min-h-[42px] rounded-xl border px-4 text-[14px] font-bold transition cursor-pointer ${
                        userRoleFilter === item.id
                          ? "border-[#E8BA6B] bg-[#DBA354]/20 text-[#F3D192]"
                          : "border-white/15 bg-[#0B0D13] text-slate-300 hover:border-[#DBA354]/50"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <p className="text-[14px] text-slate-400">
                  Ցուցադրված՝{" "}
                  <strong className="text-white">{filteredUsers.length}</strong>{" "}
                  օգտատեր
                </p>
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-[#121622] p-10 text-center text-[17px] text-slate-300">
                Որոնման արդյունքներով օգտատեր չի գտնվել։
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredUsers.map((user) => {
                  const isOrganizer = user.role === "organizer";
                  const phoneDisplay =
                    user.phone || (!user.email ? user.contact : "");
                  const dialNumber = phoneDisplay.replace(/[^\d+]/g, "");
                  const cardPhoneCopyKey = `card-phone-${user.id}`;

                  return (
                    <article
                      key={user.id}
                      onClick={() => setSelectedUserProfileId(user.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedUserProfileId(user.id);
                        }
                      }}
                      className="group rounded-3xl border border-white/10 bg-[#121622] p-5 sm:p-6 space-y-4 transition hover:border-[#DBA354]/55 hover:bg-[#151A28] cursor-pointer focus:outline-none focus:border-[#E8BA6B]"
                    >
                      {/* Վերնագիր՝ անուն, դեր, ուղղություն, գրանցման ամսաթիվ */}
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[20px] font-bold text-[#FAF6EE] group-hover:text-[#F3D192] transition-colors break-words">
                              {user.name}
                            </h3>
                            <span
                              className={`inline-flex items-center rounded-full px-3 py-1 text-[13px] font-bold ${
                                isOrganizer
                                  ? "border border-[#DBA354]/45 bg-[#DBA354]/15 text-[#F3D192]"
                                  : "border border-[#10B981]/35 bg-[#10B981]/15 text-[#34D399]"
                              }`}
                            >
                              {isOrganizer
                                ? "Կազմակերպիչ"
                                : "Հյուր / Մասնակից"}
                            </span>
                            {user.branch_track && (
                              <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[12px] font-semibold text-slate-300">
                                {user.branch_track === "personal_celebrations"
                                  ? "Անձնական տոներ"
                                  : "Միջոցառումներ"}
                              </span>
                            )}
                          </div>

                          {/* Կոնտակտային տվյալներ + արագ զանգ / պատճենում */}
                          <div className="flex flex-wrap items-center gap-2 text-[14.5px] text-slate-200">
                            {phoneDisplay && (
                              <div
                                className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-[#0B0D13] px-3 py-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Phone className="h-4 w-4 text-[#E8BA6B]" />
                                <span className="break-all font-medium">
                                  {phoneDisplay}
                                </span>
                                {dialNumber && (
                                  <a
                                    href={`tel:${dialNumber}`}
                                    className="ml-1 inline-flex items-center rounded-lg bg-[#10B981]/15 px-2 py-0.5 text-[12px] font-bold text-[#6EE7B7] hover:bg-[#10B981]/25"
                                    title="Զանգել"
                                  >
                                    Զանգել
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyUserValue(
                                      cardPhoneCopyKey,
                                      phoneDisplay
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-0.5 text-[12px] font-semibold text-slate-200 hover:bg-white/20 cursor-pointer"
                                  title="Պատճենել հեռախոսահամարը"
                                >
                                  {copiedUserKey === cardPhoneCopyKey ? (
                                    <Check className="h-3 w-3 text-[#34D399]" />
                                  ) : (
                                    <Copy className="h-3 w-3 text-[#E8BA6B]" />
                                  )}
                                  <span>
                                    {copiedUserKey === cardPhoneCopyKey
                                      ? "Պատճենված"
                                      : "Պատճենել"}
                                  </span>
                                </button>
                              </div>
                            )}
                            {user.email && (
                              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0B0D13] px-3 py-1.5">
                                <Mail className="h-4 w-4 text-[#E8BA6B]" />
                                <span className="break-all">{user.email}</span>
                              </span>
                            )}
                            {user.telegram_target && (
                              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0B0D13] px-3 py-1.5 text-slate-300">
                                <span>Telegram՝ {user.telegram_target}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end shrink-0">
                          <div className="text-[13px] text-slate-400 sm:text-right">
                            <p>Գրանցման ամսաթիվ</p>
                            <p className="mt-0.5 font-semibold text-slate-200">
                              {user.created_at
                                ? `${formatArmenianDate(
                                    user.created_at
                                  )} • ${formatArmenianTime(user.created_at)}`
                                : "—"}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedUserProfileId(user.id);
                              }}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DBA354]/45 bg-[#DBA354]/14 px-3 text-[13.5px] font-bold text-[#F3D192] hover:bg-[#DBA354]/25 cursor-pointer"
                            >
                              <Eye className="h-4 w-4" />
                              <span>Պրոֆիլ</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditUserModal(user);
                              }}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B0D13] px-3 text-[13.5px] font-semibold text-slate-200 hover:border-[#E8BA6B] hover:text-[#F3D192] cursor-pointer"
                              title="Խմբագրել օգտատիրոջ տվյալները"
                            >
                              <Edit3 className="h-4 w-4 text-[#E8BA6B]" />
                              <span>Խմբագրել</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDeleteUserModal(user);
                              }}
                              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 px-3 text-[13.5px] font-semibold text-[#FCA5A5] hover:bg-[#EF4444]/22 cursor-pointer"
                              title="Ջնջել օգտատիրոջը"
                            >
                              <Trash2 className="h-4 w-4" />
                              <span className="hidden sm:inline">Ջնջել</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Հակիրճ ամփոփում՝ քանի միջոցառում և մասնակցություն ունի */}
                      <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-[13.5px]">
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B0D13]/90 px-3 py-1.5 text-slate-300">
                          <Calendar className="h-4 w-4 text-[#E8BA6B]" />
                          <span>
                            Կազմակերպած միջոցառումներ՝{" "}
                            <strong className="text-white">
                              {user.events.length}
                            </strong>
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B0D13]/90 px-3 py-1.5 text-slate-300">
                          <QrCode className="h-4 w-4 text-[#34D399]" />
                          <span>
                            Մասնակցություններ՝{" "}
                            <strong className="text-white">
                              {user.participations.length}
                            </strong>
                          </span>
                        </span>
                        <span className="ml-auto hidden sm:inline text-[12.5px] text-slate-400 group-hover:text-[#F3D192]">
                          Սեղմեք՝ ամբողջական պրոֆիլը բացելու համար →
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ՆԵՐԴԻՐ 4 — ՄՈՒՏՔԻ ՍՏՈՒԳՈՒՄ (QR ՍԿԱՆԵՐ) */}
        {activeTab === "scanner" && (
          <QrScannerPanel
            onCheckedIn={refreshAll}
            bookings={filteredBookings}
          />
        )}

        <div className="pt-10">
          <HexoraSignatureBar compact />
        </div>
      </main>
    </div>
  );
}
