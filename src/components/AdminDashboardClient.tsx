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
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/components/LanguageProvider";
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
import { getLocalizedThemes } from "@/lib/i18n/categories-i18n";
import {
  localizeSeatName,
  localizeTableName,
  translateApiMessage,
} from "@/lib/i18n/translate-message";
import {
  localizeEventLocation,
  localizeEventTitle,
} from "@/lib/i18n/event-content-i18n";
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
  const { locale, tr } = useLanguage();
  const localizedThemes = useMemo(() => getLocalizedThemes(locale), [locale]);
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
  const [scheduleDrafts, setScheduleDrafts] = useState<ScheduleItem[]>(() => [
    { time: "14:30", title: tr("Եկեղեցի", "Церковь", "Church"), location: "" },
    { time: "17:30", title: tr("Սրահ", "Зал", "Hall"), location: "" },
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
        setAuthError(
          translateApiMessage(data.error, locale) ||
            tr(
              "Սխալ մուտքի կոդ կամ գաղտնաբառ։",
              "Неверный код доступа или пароль.",
              "Incorrect passcode or password."
            )
        );
        setAuthLoading(false);
        return;
      }

      setPasscodeInput("");
      setAuthenticated(true);
      await refreshAll();
    } catch {
      setAuthError(
        tr(
          "Կապի խնդիր։ Խնդրում ենք փորձել կրկին։",
          "Ошибка соединения. Пожалуйста, попробуйте снова.",
          "Connection error. Please try again."
        )
      );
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
      setCreateError(
        tr(
          "Խնդրում ենք լրացնել անվանումը, ամսաթիվը և վայրը։",
          "Пожалуйста, укажите название, дату и место.",
          "Please enter title, date, and venue."
        )
      );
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
        setCreateError(
          translateApiMessage(data.error, locale) ||
            tr("Չհաջողվեց ստեղծել։", "Не удалось создать.", "Failed to create.")
        );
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
      setCreateError(
        tr(
          "Կապի խնդիր։ Փորձեք կրկին։",
          "Ошибка соединения. Попробуйте снова.",
          "Connection error. Please try again."
        )
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteEvent(eventId: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        tr(
          "Վստա՞հ եք, որ ցանկանում եք հեռացնել այս իրադարձությունը։",
          "Вы уверены, что хотите удалить это мероприятие?",
          "Are you sure you want to delete this event?"
        )
      )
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
      !window.confirm(
        tr(
          "Հեռացնե՞լ այս հայտը հյուրերի ցանկից։",
          "Удалить эту запись из списка гостей?",
          "Remove this booking from the guest list?"
        )
      )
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
      setEditUserError(
        tr(
          "Խնդրում ենք գրել առնվազն 2 նիշից բաղկացած անուն։",
          "Пожалуйста, введите имя (минимум 2 символа).",
          "Please enter a name with at least 2 characters."
        )
      );
      return;
    }

    const trimmedPin = editUserNewPin.trim();
    if (trimmedPin && !/^\d{4}$/.test(trimmedPin)) {
      setEditUserError(
        tr(
          "Նոր PIN կոդը պետք է կազմված լինի ճիշտ 4 թվանշանից։",
          "Новый PIN-код должен состоять ровно из 4 цифр.",
          "The new PIN must be exactly 4 digits."
        )
      );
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
        setEditUserError(
          translateApiMessage(data.error, locale) ||
            tr(
              "Չհաջողվեց պահպանել փոփոխությունները։",
              "Не удалось сохранить изменения.",
              "Failed to save changes."
            )
        );
        return;
      }

      setEditingUserTarget(null);
      setUserActionNotice(
        tr(
          `«${trimmedName}» օգտատիրոջ տվյալները հաջողությամբ թարմացվեցին նաև պրոֆիլում, հյուրերի ցանկում և QR անցագրերում։`,
          `Данные пользователя «${trimmedName}» обновлены в профиле, списках гостей и QR-пропусках.`,
          `User "${trimmedName}" was updated across profile, guest lists, and QR passes.`
        )
      );
      await refreshAll();
    } catch {
      setEditUserError(
        tr(
          "Կապի խնդիր։ Խնդրում ենք փորձել կրկին։",
          "Ошибка соединения. Пожалуйста, попробуйте снова.",
          "Connection error. Please try again."
        )
      );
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
        setDeleteUserError(
          translateApiMessage(data.error, locale) ||
            tr(
              "Չհաջողվեց ջնջել օգտատիրոջը։",
              "Не удалось удалить пользователя.",
              "Failed to delete user."
            )
        );
        return;
      }

      if (selectedUserProfileId === deleteUserTarget.id) {
        setSelectedUserProfileId(null);
      }
      setDeleteUserTarget(null);
      setUserActionNotice(
        tr(
          `«${deletedName}» օգտատերը հաջողությամբ հեռացվեց։`,
          `Пользователь «${deletedName}» успешно удалён.`,
          `User "${deletedName}" has been deleted.`
        )
      );
      await refreshAll();
    } catch {
      setDeleteUserError(
        tr(
          "Կապի խնդիր։ Խնդրում ենք փորձել կրկին։",
          "Ошибка соединения. Пожалуйста, попробуйте снова.",
          "Connection error. Please try again."
        )
      );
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
      tr("Դեր", "Роль", "Role"),
      tr("Անուն", "Имя", "Name"),
      tr("Հեռախոսահամար", "Телефон", "Phone"),
      tr("Էլ․ փոստ", "Эл. почта", "Email"),
      "Telegram",
      tr("Ուղղություն", "Направление", "Track"),
      tr("Ստեղծած միջոցառումներ (Հղում / PIN)", "Созданные события (Ссылка / PIN)", "Organized Events (Link / PIN)"),
      tr("Մասնակցություններ", "Участия", "Participations"),
      tr("Գրանցման ամսաթիվ", "Дата регистрации", "Registered At"),
    ];

    const rows = filteredUsers.map((u) => {
      const roleLabel =
        u.role === "organizer"
          ? tr("Կազմակերպիչ", "Организатор", "Organizer")
          : tr("Հյուր / Մասնակից", "Гость / Участник", "Guest");
      const trackLabel =
        u.branch_track === "personal_celebrations"
          ? tr("Անձնական տոներ", "Личные праздники", "Personal Celebrations")
          : u.branch_track === "events_slots"
          ? tr("Միջոցառումներ", "Мероприятия", "Events")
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
              p.table_number ? ` • ${localizeTableName(p.table_number, locale)}` : ""
            }${p.seat_number ? ` / ${localizeSeatName(p.seat_number, locale)}` : ""})`
        )
        .join(" | ");
      const registeredAt = u.created_at
        ? `${formatArmenianDate(u.created_at, locale)} ${formatArmenianTime(u.created_at)}`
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
        <div className="flex w-full max-w-md items-center justify-between gap-2">
          <BrandMark />
          <LanguageSwitcher compact />
        </div>
        <div className="mt-7 w-full max-w-md rounded-3xl border border-[#E89B54]/35 bg-[#121622] p-7 sm:p-8 shadow-2xl animate-fade-up">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E89B54]/45 bg-[#E89B54]/15 text-[#E89B54]">
            <KeyRound className="h-7 w-7" />
          </div>

          <h1 className="font-serif-armenian mt-5 text-[28px] font-bold text-white">
            {tr("Ադմին մուտք", "Вход администратора", "Admin Access")}
          </h1>
          <p className="mt-2 text-[17px] text-slate-300">
            {tr(
              "Այս բաժինը պաշտպանված է։ Մուտքագրեք ադմինի գաղտնաբառը կամ PIN կոդը՝ հարթակի վահանակը բացելու համար։",
              "Этот раздел защищён. Введите пароль или PIN-код администратора для входа в панель.",
              "This section is protected. Enter the admin passcode or PIN to unlock the dashboard."
            )}
          </p>

          <form onSubmit={handleUnlockSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-passcode"
                className="block text-[16px] font-semibold text-slate-200"
              >
                {tr("Մուտքի կոդ կամ գաղտնաբառ", "Код доступа или пароль", "Passcode or Password")}
              </label>
              <input
                id="admin-passcode"
                type="password"
                required
                autoFocus
                autoComplete="current-password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder={tr("Մուտքագրեք մուտքի կոդը", "Введите код доступа", "Enter passcode")}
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
              <span>
                {authLoading
                  ? tr("Ստուգվում է...", "Проверка...", "Verifying...")
                  : tr("Բացել վահանակը", "Открыть панель", "Unlock Dashboard")}
              </span>
            </button>
          </form>

          <div className="mt-6 border-t border-white/10 pt-4 text-center">
            <Link
              href="/"
              className="text-[16px] font-medium text-slate-400 transition hover:text-white"
            >
              ← {tr("Վերադառնալ գլխավոր էջ", "Вернуться на главную", "Back to Home")}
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
                  {tr("Խմբագրել օգտատիրոջը", "Редактировать пользователя", "Edit User")}
                </h3>
                <p className="mt-1 text-[13.5px] text-slate-400">
                  {tr(
                    "Փոփոխությունը անմիջապես կթարմացվի պրոֆիլում, հյուրերի ցանկում և QR անցագրերում։",
                    "Изменения сразу обновятся в профиле, списках гостей и QR-пропусках.",
                    "Changes will immediately sync to their profile, guest lists, and QR passes."
                  )}
                </p>
              </div>
              <button
                type="button"
                disabled={savingUserEdit}
                onClick={() => setEditingUserTarget(null)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                aria-label={tr("Փակել", "Закрыть", "Close")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-[14.5px] font-semibold text-slate-200">
                  {tr("Անուն Ազգանուն", "Имя и фамилия", "Full Name")}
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
                  {tr("Հեռախոսահամար կամ էլ․ փոստ", "Телефон или эл. почта", "Phone or Email")}
                </label>
                <input
                  type="text"
                  value={editUserContact}
                  onChange={(e) => setEditUserContact(e.target.value)}
                  placeholder="+374 99 123456 / name@example.com"
                  className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[16.5px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[14.5px] font-semibold text-slate-200">
                  {tr(
                    "Telegram (@username կամ Chat ID, ըստ ցանկության)",
                    "Telegram (@username или Chat ID, необязательно)",
                    "Telegram (@username or Chat ID, optional)"
                  )}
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
                    {tr(
                      "Նոր 4-նիշ PIN կոդ (ըստ ցանկության)",
                      "Новый 4-значный PIN (необязательно)",
                      "New 4-Digit PIN (optional)"
                    )}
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
                    placeholder={tr(
                      "Թողեք դատարկ, եթե չեք փոխում",
                      "Оставьте пустым, если не меняете",
                      "Leave blank to keep current"
                    )}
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
                {tr("Չեղարկել", "Отмена", "Cancel")}
              </button>
              <button
                type="submit"
                disabled={savingUserEdit}
                className="btn-brand inline-flex !min-h-[48px] items-center justify-center gap-2 px-4 text-[15px] cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>
                  {savingUserEdit
                    ? tr("Պահպանվում է...", "Сохранение...", "Saving...")
                    : tr("Պահպանել", "Сохранить", "Save")}
                </span>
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
                {tr(
                  `Ջնջե՞լ «${deleteUserTarget.name}» օգտատիրոջը`,
                  `Удалить пользователя «${deleteUserTarget.name}»?`,
                  `Delete user "${deleteUserTarget.name}"?`
                )}
              </h3>
              <button
                type="button"
                disabled={deletingUser}
                onClick={() => setDeleteUserTarget(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                aria-label={tr("Փակել", "Закрыть", "Close")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-[15px] leading-relaxed text-slate-300">
              {deleteUserTarget.role === "organizer"
                ? tr(
                    "Այս գործողությունը կհեռացնի կազմակերպչի հաշիվը համակարգից և հնարավոր չէ հետ վերադարձնել։",
                    "Это действие безвозвратно удалит аккаунт организатора из системы.",
                    "This action will permanently remove the organizer account from the system."
                  )
                : tr(
                    `Կջնջվեն այս հյուրի բոլոր ${deleteUserTarget.participations.length} գրանցումները և QR անցագրերը։`,
                    `Будут удалены все записи (${deleteUserTarget.participations.length}) и QR-пропуска этого гостя.`,
                    `All ${deleteUserTarget.participations.length} registration(s) and QR passes of this guest will be deleted.`
                  )}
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
                    {tr(
                      `Ջնջել նաև այս կազմակերպչի ստեղծած ${deleteUserTarget.events.length} միջոցառում(ներ)ը և դրանց հյուրերի հայտերը (տեստային տվյալների լրիվ մաքրում)։`,
                      `Также удалить ${deleteUserTarget.events.length} событий этого организатора и их записи гостей (полная очистка).`,
                      `Also delete this organizer's ${deleteUserTarget.events.length} event(s) and their guest bookings (full cleanup).`
                    )}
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
                {tr("Չեղարկել", "Отмена", "Cancel")}
              </button>
              <button
                type="button"
                disabled={deletingUser}
                onClick={handleConfirmDeleteUser}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-[#EF4444] px-4 text-[15px] font-bold text-white transition hover:bg-[#DC2626] disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                <span>
                  {deletingUser
                    ? tr("Ջնջվում է...", "Удаление...", "Deleting...")
                    : tr("Այո, ջնջել", "Да, удалить", "Yes, Delete")}
                </span>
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
                  {(selectedUserProfile.name || "U")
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
                        ? tr("Կազմակերպիչ", "Организатор", "Organizer")
                        : tr("Հյուր / Մասնակից", "Гость / Участник", "Guest")}
                    </span>
                    {selectedUserProfile.branch_track && (
                      <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[12px] font-semibold text-slate-300">
                        {selectedUserProfile.branch_track ===
                        "personal_celebrations"
                          ? tr("Անձնական տոներ", "Личные праздники", "Personal Celebrations")
                          : tr("Միջոցառումներ", "Мероприятия", "Events")}
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-slate-400">
                    {tr("Գրանցվել է՝", "Зарегистрирован:", "Registered:")}{" "}
                    <span className="font-semibold text-slate-200">
                      {selectedUserProfile.created_at
                        ? `${formatArmenianDate(
                            selectedUserProfile.created_at,
                            locale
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
                  title={tr("Խմբագրել օգտատիրոջը", "Редактировать", "Edit user")}
                >
                  <Edit3 className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {tr("Խմբագրել", "Изменить", "Edit")}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openDeleteUserModal(selectedUserProfile)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 px-3 text-[13.5px] font-bold text-[#FCA5A5] hover:bg-[#EF4444]/22 cursor-pointer"
                  title={tr("Ջնջել օգտատիրոջը", "Удалить", "Delete user")}
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {tr("Ջնջել", "Удалить", "Delete")}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedUserProfileId(null)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                  aria-label={tr("Փակել պրոֆիլը", "Закрыть профиль", "Close profile")}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Կապի տվյալներ */}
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
                    {tr("Կապի տվյալներ", "Контактные данные", "Contact Details")}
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
                            <span>{tr("Զանգել", "Позвонить", "Call")}</span>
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
                              ? tr("Պատճենված է", "Скопировано", "Copied")
                              : tr("Պատճենել", "Копировать", "Copy")}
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
                          <span>{tr("Գրել", "Написать", "Email")}</span>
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
                              ? tr("Պատճենված է", "Скопировано", "Copied")
                              : tr("Պատճենել", "Копировать", "Copy")}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {selectedUserProfile.telegram_target && (
                    <p className="text-[14px] text-slate-300">
                      Telegram:{" "}
                      <strong className="text-white">
                        {selectedUserProfile.telegram_target}
                      </strong>
                    </p>
                  )}

                  {!modalPhone &&
                    !selectedUserProfile.email &&
                    !selectedUserProfile.telegram_target && (
                      <p className="text-[14px] text-slate-400">
                        {tr("Կապի տվյալ նշված չէ։", "Контакт не указан.", "No contact provided.")}
                      </p>
                    )}
                </div>
              );
            })()}

            {/* Կազմակերպած բոլոր միջոցառումները */}
            <div className="space-y-2.5">
              <p className="text-[13px] font-bold uppercase tracking-wider text-[#E8BA6B]">
                {tr("Կազմակերպած միջոցառումներ", "Организованные события", "Organized Events")} ({selectedUserProfile.events.length})
              </p>
              {selectedUserProfile.events.length === 0 ? (
                <p className="rounded-2xl border border-white/10 bg-[#0B0D13]/60 px-4 py-3 text-[14px] text-slate-400">
                  {tr("Կազմակերպած միջոցառումներ չունի։", "Нет созданных событий.", "No organized events.")}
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
                                ? tr("Հրավիրատոմս", "Приглашение", "Invitation")
                                : tr("Միջոցառում / Սլոթ", "Мероприятие / Слот", "Event / Slot")}{" "}
                              • /e/{ev.slug}
                            </p>
                          </div>
                          <Link
                            href={`/e/${ev.slug}`}
                            target="_blank"
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-[13px] font-semibold text-slate-200 hover:border-[#E8BA6B]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>{tr("Բացել", "Открыть", "Open")}</span>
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
                                ? tr("Պատճենված է", "Скопировано", "Copied")
                                : tr("Հյուրերի հղում", "Ссылка для гостей", "Guest Link")}
                            </span>
                          </button>

                          <Link
                            href={`/manage/${ev.manage_token}`}
                            target="_blank"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#121622] px-2.5 py-1.5 text-[13px] font-semibold text-slate-200 hover:border-[#E8BA6B]"
                          >
                            <KeyRound className="h-3.5 w-3.5 text-[#E8BA6B]" />
                            <span>{tr("Կառավարել", "Управлять", "Manage")}</span>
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
                                ? tr("Պատճենված է", "Скопировано", "Copied")
                                : tr("Պատճենել գաղտնի հղումը", "Копировать Magic Link", "Copy Magic Link")}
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
                                  ? tr("PIN պատճենված է", "PIN скопирован", "PIN copied")
                                  : `PIN: ${ev.manage_pin}`}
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
                {tr("Մասնակցություններ", "Участия", "Participations")} ({selectedUserProfile.participations.length})
              </p>
              {selectedUserProfile.participations.length === 0 ? (
                <p className="rounded-2xl border border-white/10 bg-[#0B0D13]/60 px-4 py-3 text-[14px] text-slate-400">
                  {tr("Մասնակցություններ չունի։", "Нет участий.", "No participations.")}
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
                          {localizeEventTitle(
                            { slug: p.event_slug, title: p.event_title },
                            locale
                          )}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[13px] text-slate-400">
                          <span className="font-bold text-[#E8BA6B]">
                            #{p.order_code}
                          </span>
                          {p.table_number && (
                            <span>
                              • {localizeTableName(p.table_number, locale)}
                              {p.seat_number
                                ? ` / ${localizeSeatName(p.seat_number, locale)}`
                                : ""}
                            </span>
                          )}
                          <span>
                            •{" "}
                            {p.rsvp_status === "declined"
                              ? tr("Չի կարող գալ", "Не придёт", "Declined")
                              : p.pass_status === "used"
                              ? tr("Մուտք է գործել", "Вошёл", "Checked In")
                              : p.payment_status === "pending"
                              ? tr("Սպասում է վճարման", "Ожидает оплаты", "Pending Payment")
                              : p.payment_status === "rejected"
                              ? tr("Մերժված", "Отклонён", "Rejected")
                              : tr("Հաստատված", "Подтверждён", "Confirmed")}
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
                          <span>{tr("Բացել QR", "Открыть QR", "Open QR")}</span>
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
                {tr("Վճարման կտրոն", "Чек об оплате", "Payment Receipt")}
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
                {tr(
                  "Բացել փաստաթուղթը նոր պատուհանում",
                  "Открыть документ в новом окне",
                  "Open Document in New Tab"
                )}
              </a>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={receiptModalUrl}
                alt={tr("Վճարման կտրոն", "Чек об оплате", "Payment receipt")}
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
            <LanguageSwitcher compact />
            <button
              type="button"
              onClick={refreshAll}
              disabled={refreshing}
              className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-xl border border-white/15 bg-[#121622] text-slate-200 hover:border-[#E89B54] cursor-pointer"
              title={tr("Թարմացնել տվյալները", "Обновить данные", "Refresh data")}
            >
              <RefreshCw
                className={`h-4 w-4 sm:h-5 sm:w-5 ${refreshing ? "animate-spin" : ""}`}
              />
            </button>
            <Link
              href="/"
              className="hidden sm:inline-flex min-h-[44px] items-center rounded-xl border border-white/15 bg-[#121622] px-4 text-[15px] font-medium text-slate-200 hover:border-[#E89B54]"
            >
              {tr("Գլխավոր էջ", "Главная", "Home")}
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex h-9 sm:h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-[#121622] px-3 sm:px-4 text-[13.5px] sm:text-[15px] font-semibold text-slate-200 hover:border-[#EF4444] hover:text-[#FCA5A5] cursor-pointer"
              title={tr("Փակել վահանակը և դուրս գալ", "Выйти из панели", "Sign out")}
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{tr("Ելք", "Выход", "Sign Out")}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
        {/* Վահանակի վերնագիր և կապի կարգավիճակ */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif-armenian text-[28px] font-bold text-white sm:text-[34px]">
              {tr("Ադմինի վահանակ", "Панель администратора", "Admin Dashboard")}
            </h1>
            <p className="mt-1 text-[17px] text-slate-300">
              {tr(
                "Ստեղծեք հրավիրատոմսեր, կառավարեք օգտատերերին, նշանակեք սեղաններ, հաստատեք վճարումները և ստուգեք QR անցագրերը։",
                "Создавайте события, управляйте пользователями, назначайте столы, подтверждайте оплаты и проверяйте QR-пропуска.",
                "Create events, manage users, assign tables, approve payments, and verify QR passes."
              )}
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
              {supabaseEnabled
                ? tr("Ամպային բազա՝ միացված", "Облачная БД: подключена", "Cloud DB: Connected")
                : tr("Տեղային պահոց", "Локальное хранилище", "Local Storage")}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${
                telegramEnabled
                  ? "bg-[#10B981]/15 text-[#34D399]"
                  : "bg-white/10 text-slate-300"
              }`}
            >
              {telegramEnabled
                ? tr("Telegram ծանուցումներ՝ միացված", "Telegram: подключён", "Telegram: Connected")
                : tr("Telegram՝ կարգավորված չէ", "Telegram: не настроен", "Telegram: Not Configured")}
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
            <span>{tr("Իրադարձություններ", "Мероприятия", "Events")}</span>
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
            <span>{tr("Հյուրեր և Սեղաններ", "Гости и столы", "Guests & Tables")}</span>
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
            <span>{tr("Օգտատերեր", "Пользователи", "Users")}</span>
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
            <span>{tr("Մուտքի Ստուգում (QR)", "QR-проверка", "QR Check-in")}</span>
          </button>
        </div>

        {/* ՆԵՐԴԻՐ 1 — ԻՄ ԻՐԱԴԱՐՁՈՒԹՅՈՒՆՆԵՐԸ */}
        {activeTab === "events" && (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-[22px] font-bold text-white">
                {tr("Իրադարձություններ", "Мероприятия", "Events")} ({events.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateForm((v) => !v)}
                className="btn-brand inline-flex items-center justify-center gap-2 px-6 cursor-pointer"
              >
                <Plus className="h-5 w-5" />
                <span>
                  {showCreateForm
                    ? tr("Փակել ձևաթուղթը", "Закрыть форму", "Close Form")
                    : tr(
                        "Ստեղծել նոր հրավեր / միջոցառում",
                        "Создать приглашение / событие",
                        "Create Invite / Event"
                      )}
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
                    {tr(
                      "Նոր հրավիրատոմս կամ միջոցառում",
                      "Новое приглашение или мероприятие",
                      "New Invitation or Event"
                    )}
                  </h3>
                  <p className="mt-1 text-[16px] text-slate-300">
                    {tr(
                      "Ընտրեք ռեժիմը և լրացրեք հիմնական տվյալները 2 րոպեում։",
                      "Выберите формат и заполните основные данные за 2 минуты.",
                      "Select the mode and fill in the main details in 2 minutes."
                    )}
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
                        {tr("Անձնական հրավիրատոմս", "Личное приглашение", "Personal Invitation")}
                      </p>
                      <p className="text-[14px] opacity-85">
                        {tr(
                          "Հարսանիք, կնունք, ծնունդ • Միշտ փակ (միայն հղումով)",
                          "Свадьба, крестины, ДР • Всегда закрыто (по ссылке)",
                          "Wedding, baptism, birthday • Always private"
                        )}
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
                        {tr("Միջոցառում / Ժամային սլոթ", "Мероприятие / Слоты", "Event / Time Slot")}
                      </p>
                      <p className="text-[14px] opacity-85">
                        {tr(
                          "Վորքշոփ, երեկո, տեղերի ամրագրում և վճարում",
                          "Воркшоп, вечер, бронирование мест и оплата",
                          "Workshop, show, seat reservation & payment"
                        )}
                      </p>
                    </div>
                  </button>
                </div>

                {/* Թեմատիկ ոճի ընտրություն */}
                <div className="space-y-2.5">
                  <label className="block text-[16px] font-semibold text-slate-200">
                    {tr("Հրավիրատոմսի թեմատիկ ոճը", "Стиль оформления", "Visual Theme")}
                  </label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {localizedThemes.map((t) => (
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
                          {tr("Աա", "Аа", "Aa")}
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
                      {tr("Անվանումը", "Название", "Title")}
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={
                        newMode === "invitation"
                          ? tr(
                              "Օրինակ՝ Դավիթի և Մարիամի Հարսանիք",
                              "Например: Свадьба Давида и Мариам",
                              "e.g. Davit & Mariam's Wedding"
                            )
                          : tr(
                              "Օրինակ՝ Գինու համտեսի երեկո",
                              "Например: Вечер дегустации вина",
                              "e.g. Wine Tasting Evening"
                            )
                      }
                      className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[18px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[16px] font-semibold text-slate-200">
                      {tr("Ամսաթիվ և ժամ", "Дата и время", "Date & Time")}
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
                      {tr("Տեղերի ընդհանուր քանակ", "Общее кол-во мест", "Total Capacity")}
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
                      {tr("Վայրը / Հասցեն", "Место / Адрес", "Venue / Address")}
                    </label>
                    <div className="mt-1.5">
                      <VenueAutocompleteInput
                        required
                        value={locationName}
                        onChange={setLocationName}
                        onSelectMapUrl={(url) => {
                          if (!mapUrl.trim()) setMapUrl(url);
                        }}
                        placeholder={tr(
                          "Որոնեք սրահ կամ հասցե (օր․՝ Դվին Հոլլ, Պարոնյան 40)...",
                          "Найдите зал или адрес (например, Dvin Hall, Ереван)...",
                          "Search venue or address (e.g. Dvin Hall, Yerevan)..."
                        )}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[16px] font-semibold text-slate-200">
                      {tr("Քարտեզի հղում (ըստ ցանկության)", "Ссылка на карту (необязательно)", "Map Link (optional)")}
                    </label>
                    <input
                      type="url"
                      value={mapUrl}
                      onChange={(e) => setMapUrl(e.target.value)}
                      placeholder="https://maps.google.com/..."
                      className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[18px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[16px] font-semibold text-slate-200">
                      {tr("Նկարագրություն / Ջերմ ուղերձ հյուրերին", "Описание / Приветствие для гостей", "Description / Welcome Message")}
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={tr(
                        "Գրեք հրավերի տեքստը կամ միջոցառման մանրամասները...",
                        "Напишите текст приглашения или детали мероприятия...",
                        "Write your invitation message or event details..."
                      )}
                      className="mt-1.5 w-full rounded-2xl border border-white/15 bg-[#0B0D13] p-4 text-[17px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Ռեժիմ Ա՝ Ժամանակացույց */}
                {newMode === "invitation" && (
                  <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0B0D13]/70 p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[17px] font-bold text-white">
                          {tr("Օրվա ժամանակացույց (ըստ ցանկության)", "Программа дня (необязательно)", "Event Schedule (optional)")}
                        </p>
                        <p className="text-[14px] text-slate-400">
                          {tr(
                            "Օրինակ՝ Եկեղեցի և Սրահ՝ յուրաքանչյուրն իր քարտեզի կոճակով",
                            "Например: Церковь и Зал — у каждого своя кнопка карты",
                            "e.g. Church and Banquet Hall — each with its own map link"
                          )}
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
                        {tr("+ Ավելացնել կետ", "+ Добавить пункт", "+ Add Item")}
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
                          placeholder={tr("Եկեղեցի կամ Սրահ", "Церковь или Зал", "Church or Hall")}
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
                          placeholder={tr("Վայրի հասցեն", "Адрес места", "Venue address")}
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
                        {tr(
                          "Իրադարձությունը հասանելի է միայն իր եզակի հղումով և չի ցուցադրվում գլխավոր էջի ցանկում։",
                          "По умолчанию мероприятие доступно только по прямой ссылке.",
                          "By default, this event is private and accessible only via its direct link."
                        )}
                      </span>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-[16px] font-semibold text-slate-200">
                          {tr("Մասնակցության արժեք (֏, 0 = անվճար)", "Стоимость (AMD, 0 = бесплатно)", "Price (AMD, 0 = free)")}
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
                          placeholder={tr("0 (Անվճար)", "0 (Бесплатно)", "0 (Free)")}
                          className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#121622] px-4 text-[18px] text-white focus:border-[#E89B54] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[16px] font-semibold text-slate-200">
                          {tr("Սպասարկման վճար (֏, ըստ ցանկության)", "Сервисный сбор (AMD, необязательно)", "Service Fee (AMD, optional)")}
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
                          {tr("Վճարման տվյալներ (Idram կամ բանկային քարտ)", "Реквизиты оплаты (Idram или карта)", "Payment Details (Idram or Card)")}
                        </label>
                        <textarea
                          rows={2}
                          value={paymentDetails}
                          onChange={(e) => setPaymentDetails(e.target.value)}
                          placeholder={tr(
                            "Օրինակ՝ Իդրամ՝ 104829510 կամ քարտի համարը և ստացողի անունը",
                            "Например: Idram 104829510 или номер карты и получатель",
                            "e.g. Idram 104829510 or card number and recipient"
                          )}
                          className="mt-1.5 w-full rounded-2xl border border-white/15 bg-[#121622] p-3.5 text-[17px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Ժամային սլոթեր */}
                    <div className="space-y-3 border-t border-white/10 pt-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[17px] font-bold text-white">
                            {tr("Ժամային սլոթեր (ըստ անհրաժեշտության)", "Временные слоты (необязательно)", "Time Slots (optional)")}
                          </p>
                          <p className="text-[14px] text-slate-400">
                            {tr(
                              "Օրինակ՝ 18:00 - 19:30 (12 տեղ), 20:00 - 21:30 (12 տեղ)",
                              "Например: 18:00 - 19:30 (12 мест), 20:00 - 21:30 (12 мест)",
                              "e.g. 18:00 - 19:30 (12 seats), 20:00 - 21:30 (12 seats)"
                            )}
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
                          {tr("+ Ավելացնել սլոթ", "+ Добавить слот", "+ Add Slot")}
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
                            placeholder="18:00 - 19:30"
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
                            placeholder={tr("Տեղերի քանակ", "Кол-во мест", "Seats")}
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
                      ? tr("Ստեղծվում է...", "Создание...", "Creating...")
                      : newMode === "invitation"
                      ? tr("Ստեղծել հրավիրատոմսը", "Создать приглашение", "Create Invitation")
                      : tr("Ստեղծել միջոցառումը", "Создать мероприятие", "Create Event")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="btn-secondary-dark px-6 cursor-pointer"
                  >
                    {tr("Չեղարկել", "Отмена", "Cancel")}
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
                          ? tr("Հրավիրատոմս", "Приглашение", "Invitation")
                          : tr("Միջոցառում / Սլոթ", "Мероприятие / Слот", "Event / Slot")}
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
                            {tr("Հանրային", "Публичное", "Public")}
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            {tr("Փակ (միայն հղումով)", "Закрытое (по ссылке)", "Private (link only)")}
                          </>
                        )}
                      </span>
                    </div>

                    <h3 className="font-serif-armenian text-[22px] font-bold text-white">
                      {localizeEventTitle(ev, locale)}
                    </h3>

                    <div className="space-y-1.5 text-[16px] text-slate-300">
                      <p className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-[#E89B54]" />
                        <span>
                          {formatArmenianDate(ev.event_date, locale)} •{" "}
                          {formatArmenianTime(ev.event_date)}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-[#E89B54]" />
                        <span className="line-clamp-1">
                          {localizeEventLocation(ev, locale)}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#0B0D13]/80 px-4 py-3 text-[15px]">
                      <span className="text-slate-300">
                        {tr("Ամրագրված՝", "Забронировано:", "Reserved:")}{" "}
                        <strong className="text-white">
                          {ev.reserved_count}
                        </strong>{" "}
                        / {ev.total_capacity}
                      </span>
                      <span className="font-bold text-[#E89B54]">
                        {ev.mode === "invitation"
                          ? tr("Անվճար", "Бесплатно", "Free")
                          : formatAmd(ev.price_amd, locale)}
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
                          <span>{tr("Հղումը պատճենված է", "Скопировано", "Link Copied")}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-5 w-5" />
                          <span>{tr("Պատճենել հղումը", "Копировать ссылку", "Copy Link")}</span>
                        </>
                      )}
                    </button>

                    <Link
                      href={`/e/${ev.slug}`}
                      target="_blank"
                      className="btn-secondary-dark inline-flex items-center justify-center gap-1.5 px-4 text-[16px]"
                      title={tr("Բացել հրավերի էջը", "Открыть страницу", "Open event page")}
                    >
                      <ExternalLink className="h-5 w-5" />
                      <span>{tr("Բացել", "Открыть", "Open")}</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleCopyManageLink(ev)}
                      className="btn-secondary-dark inline-flex items-center justify-center gap-1.5 px-3.5 text-[15px] cursor-pointer"
                      title={tr("Պատճենել գաղտնի կառավարման հղումը", "Копировать Magic Link", "Copy Magic Link")}
                    >
                      {copiedManageId === ev.id ? (
                        <>
                          <Check className="h-4 w-4 text-[#10B981]" />
                          <span>{tr("Պատճենված է", "Скопировано", "Copied")}</span>
                        </>
                      ) : (
                        <>
                          <KeyRound className="h-4 w-4 text-[#E89B54]" />
                          <span>{tr("Գաղտնի հղում", "Magic Link", "Magic Link")}</span>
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
                      title={tr("Տեսնել հյուրերին", "Показать гостей", "View guests")}
                    >
                      <Users className="h-5 w-5 text-[#E89B54]" />
                    </button>

                    {!ev.is_demo && (
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev.id)}
                        className="flex min-h-[52px] w-12 items-center justify-center rounded-2xl border border-white/10 bg-[#0B0D13] text-slate-400 hover:border-[#EF4444]/60 hover:text-[#EF4444] cursor-pointer"
                        title={tr("Հեռացնել", "Удалить", "Delete")}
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
                <p className="text-[14px] text-slate-400">
                  {tr("Հաստատված հյուրեր", "Подтверждено гостей", "Confirmed Guests")}
                </p>
                <p className="mt-1 text-[32px] font-extrabold text-[#10B981]">
                  {stats.confirmedGuests}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#121622] p-5">
                <p className="text-[14px] text-slate-400">
                  {tr("Սպասվող վճարումներ", "Ожидает оплаты", "Pending Payments")}
                </p>
                <p className="mt-1 text-[32px] font-extrabold text-[#F59E0B]">
                  {stats.pendingPayments}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#121622] p-5">
                <p className="text-[14px] text-slate-400">
                  {tr("Մուտք գործածներ", "Вошедшие гости", "Checked In")}
                </p>
                <p className="mt-1 text-[32px] font-extrabold text-white">
                  {stats.checkedInGuests}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#121622] p-5">
                <p className="text-[14px] text-slate-400">
                  {tr("Ազատ տեղեր", "Свободно мест", "Seats Left")}
                </p>
                <p className="mt-1 text-[32px] font-extrabold text-[#E89B54]">
                  {stats.remainingSeats}
                </p>
              </div>
            </div>

            {/* Ֆիլտր ըստ իրադարձության */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-[22px] font-bold text-white">
                {tr("Հյուրերի ցանկ", "Список гостей", "Guest List")} ({filteredBookings.length})
              </h2>
              <select
                value={selectedEventFilter}
                onChange={(e) => setSelectedEventFilter(e.target.value)}
                className="min-h-[52px] rounded-2xl border border-white/15 bg-[#121622] px-4 text-[17px] text-white focus:border-[#E89B54] focus:outline-none"
              >
                <option value="all">
                  {tr("Բոլոր իրադարձությունները", "Все мероприятия", "All Events")}
                </option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-[#121622] p-10 text-center text-[18px] text-slate-300">
                {tr(
                  "Դեռ գրանցված հյուրեր չկան։ Կիսվեք հղումով՝ առաջին հյուրերին ստանալու համար։",
                  "Зарегистрированных гостей пока нет. Поделитесь ссылкой события.",
                  "No registered guests yet. Share the event link to start collecting RSVPs."
                )}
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
                              {tr(
                                `${booking.guests_count} հյուր`,
                                `${booking.guests_count} гость`,
                                `${booking.guests_count} guest`
                              )}
                            </span>
                          </div>

                          <p className="text-[15px] text-slate-300">
                            {localizeEventTitle(
                              {
                                slug: booking.event_slug,
                                title: booking.event_title,
                              },
                              locale
                            )}
                            {booking.slot_label ? ` • ${booking.slot_label}` : ""}
                          </p>

                          {booking.guest_contact && (
                            <p className="text-[15px] text-slate-400 break-words">
                              {tr("Կապ՝", "Контакт:", "Contact:")} {booking.guest_contact}
                            </p>
                          )}
                        </div>

                        {/* Կարգավիճակի պիտակներ */}
                        <div className="flex flex-wrap items-center gap-2">
                          {booking.rsvp_status === "declined" ? (
                            <span className="rounded-full bg-[#EF4444]/15 px-3.5 py-1.5 text-[14px] font-bold text-[#FCA5A5]">
                              {tr("Չի կարող գալ", "Не придёт", "Declined")}
                            </span>
                          ) : booking.pass_status === "used" ? (
                            <span className="rounded-full bg-[#EF4444]/15 px-3.5 py-1.5 text-[14px] font-bold text-[#FCA5A5]">
                              {tr("Մուտք է գործել", "Вошёл", "Checked In")}
                            </span>
                          ) : booking.payment_status === "rejected" ? (
                            <span className="rounded-full bg-[#EF4444]/15 px-3.5 py-1.5 text-[14px] font-bold text-[#FCA5A5]">
                              {tr("Վճարումը մերժված է", "Оплата отклонена", "Payment Rejected")}
                            </span>
                          ) : isLockExpired ? (
                            <span className="rounded-full bg-white/10 px-3.5 py-1.5 text-[14px] font-bold text-slate-300">
                              {tr("Ժամկետն ավարտվել է • տեղն ազատված է", "Срок истёк • место свободно", "Expired • seat released")}
                            </span>
                          ) : booking.payment_status === "pending" ? (
                            <span className="rounded-full bg-[#F59E0B]/20 px-3.5 py-1.5 text-[14px] font-bold text-[#FCD34D]">
                              {tr("Սպասում է հաստատման", "Ожидает подтверждения", "Pending Approval")} •{" "}
                              {formatAmd(booking.total_amount_amd, locale)}
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#10B981]/20 px-3.5 py-1.5 text-[14px] font-bold text-[#34D399]">
                              {tr("Ակտիվ անցագիր", "Активный пропуск", "Active Pass")}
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
                              placeholder={tr("Սեղան № 7", "Стол № 7", "Table #7")}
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
                              {tr("Նշանակել սեղան", "Назначить стол", "Assign Table")}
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
                              <span>{tr("Տեսնել կտրոնը", "Показать чек", "View Receipt")}</span>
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
                                <span>{tr("Հաստատել", "Подтвердить", "Approve")}</span>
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
                                <span>{tr("Մերժել", "Отклонить", "Reject")}</span>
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
                              <span>{tr("Անցագիր", "Пропуск", "Pass")}</span>
                              <Eye className="h-4 w-4 opacity-70" />
                            </Link>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteBooking(booking.id)}
                            className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-[#0B0D13] text-slate-400 hover:border-[#EF4444]/60 hover:text-[#EF4444] cursor-pointer"
                            title={tr("Հեռացնել հայտը", "Удалить запись", "Delete booking")}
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
                <option key={i + 1} value={localizeTableName(`Սեղան № ${i + 1}`, locale)} />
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
                  {tr("Ընդհանուր օգտատերեր", "Всего пользователей", "Total Users")}
                </p>
                <p className="mt-1 text-[32px] font-extrabold text-[#FAF6EE]">
                  {userStats.total}
                </p>
              </div>
              <div className="rounded-2xl border border-[#DBA354]/25 bg-[#121622] p-5">
                <p className="text-[14px] text-slate-400">
                  {tr("Կազմակերպիչներ", "Организаторы", "Organizers")}
                </p>
                <p className="mt-1 text-[32px] font-extrabold text-[#E8BA6B]">
                  {userStats.organizers}
                </p>
              </div>
              <div className="rounded-2xl border border-[#10B981]/25 bg-[#121622] p-5">
                <p className="text-[14px] text-slate-400">
                  {tr("Հյուրեր / Մասնակիցներ", "Гости / Участники", "Guests / Attendees")}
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
                    placeholder={tr(
                      "Որոնել անունով, հեռախոսով, էլ․ փոստով, միջոցառումով կամ PIN-ով...",
                      "Поиск по имени, телефону, email, событию или PIN...",
                      "Search by name, phone, email, event, or PIN..."
                    )}
                    className="min-h-[50px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] pl-11 pr-10 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                  />
                  {userSearch && (
                    <button
                      type="button"
                      onClick={() => setUserSearch("")}
                      className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                      aria-label={tr("Մաքրել որոնումը", "Очистить поиск", "Clear search")}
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
                  <span>
                    {tr("Ներբեռնել ցուցակը (Excel)", "Экспорт в Excel (CSV)", "Export List (Excel)")}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      {
                        id: "all",
                        label: `${tr("Բոլորը", "Все", "All")} (${userStats.total})`,
                      },
                      {
                        id: "organizer",
                        label: `${tr("Կազմակերպիչներ", "Организаторы", "Organizers")} (${userStats.organizers})`,
                      },
                      {
                        id: "guest",
                        label: `${tr("Հյուրեր", "Гости", "Guests")} (${userStats.guests})`,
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
                  {tr("Ցուցադրված՝", "Показано:", "Showing:")}{" "}
                  <strong className="text-white">{filteredUsers.length}</strong>{" "}
                  {tr("օգտատեր", "польз.", "users")}
                </p>
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-[#121622] p-10 text-center text-[17px] text-slate-300">
                {tr(
                  "Որոնման արդյունքներով օգտատեր չի գտնվել։",
                  "По вашему запросу пользователи не найдены.",
                  "No users match your search query."
                )}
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
                                ? tr("Կազմակերպիչ", "Организатор", "Organizer")
                                : tr("Հյուր / Մասնակից", "Гость / Участник", "Guest")}
                            </span>
                            {user.branch_track && (
                              <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[12px] font-semibold text-slate-300">
                                {user.branch_track === "personal_celebrations"
                                  ? tr("Անձնական տոներ", "Личные праздники", "Personal Celebrations")
                                  : tr("Միջոցառումներ", "Мероприятия", "Events")}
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
                                    title={tr("Զանգել", "Позвонить", "Call")}
                                  >
                                    {tr("Զանգել", "Позвонить", "Call")}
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
                                  title={tr("Պատճենել հեռախոսահամարը", "Копировать номер", "Copy phone")}
                                >
                                  {copiedUserKey === cardPhoneCopyKey ? (
                                    <Check className="h-3 w-3 text-[#34D399]" />
                                  ) : (
                                    <Copy className="h-3 w-3 text-[#E8BA6B]" />
                                  )}
                                  <span>
                                    {copiedUserKey === cardPhoneCopyKey
                                      ? tr("Պատճենված", "Скопировано", "Copied")
                                      : tr("Պատճենել", "Копировать", "Copy")}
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
                                <span>Telegram: {user.telegram_target}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end shrink-0">
                          <div className="text-[13px] text-slate-400 sm:text-right">
                            <p>{tr("Գրանցման ամսաթիվ", "Дата регистрации", "Registered")}</p>
                            <p className="mt-0.5 font-semibold text-slate-200">
                              {user.created_at
                                ? `${formatArmenianDate(
                                    user.created_at,
                                    locale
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
                              <span>{tr("Պրոֆիլ", "Профиль", "Profile")}</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditUserModal(user);
                              }}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B0D13] px-3 text-[13.5px] font-semibold text-slate-200 hover:border-[#E8BA6B] hover:text-[#F3D192] cursor-pointer"
                              title={tr("Խմբագրել օգտատիրոջ տվյալները", "Редактировать данные", "Edit user")}
                            >
                              <Edit3 className="h-4 w-4 text-[#E8BA6B]" />
                              <span>{tr("Խմբագրել", "Изменить", "Edit")}</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDeleteUserModal(user);
                              }}
                              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 px-3 text-[13.5px] font-semibold text-[#FCA5A5] hover:bg-[#EF4444]/22 cursor-pointer"
                              title={tr("Ջնջել օգտատիրոջը", "Удалить пользователя", "Delete user")}
                            >
                              <Trash2 className="h-4 w-4" />
                              <span className="hidden sm:inline">
                                {tr("Ջնջել", "Удалить", "Delete")}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Հակիրճ ամփոփում՝ քանի միջոցառում և մասնակցություն ունի */}
                      <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-[13.5px]">
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B0D13]/90 px-3 py-1.5 text-slate-300">
                          <Calendar className="h-4 w-4 text-[#E8BA6B]" />
                          <span>
                            {tr("Կազմակերպած միջոցառումներ՝", "Организовано событий:", "Organized events:")}{" "}
                            <strong className="text-white">
                              {user.events.length}
                            </strong>
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B0D13]/90 px-3 py-1.5 text-slate-300">
                          <QrCode className="h-4 w-4 text-[#34D399]" />
                          <span>
                            {tr("Մասնակցություններ՝", "Участий:", "Participations:")}{" "}
                            <strong className="text-white">
                              {user.participations.length}
                            </strong>
                          </span>
                        </span>
                        <span className="ml-auto hidden sm:inline text-[12.5px] text-slate-400 group-hover:text-[#F3D192]">
                          {tr(
                            "Սեղմեք՝ ամբողջական պրոֆիլը բացելու համար →",
                            "Нажмите, чтобы открыть полный профиль →",
                            "Click to open full profile →"
                          )}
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
