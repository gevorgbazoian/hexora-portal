"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileImage,
  Globe,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Palette,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  ScanLine,
  Send,
  Sparkles,
  TableProperties,
  Ticket,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { QrScannerPanel } from "@/components/QrScannerPanel";
import { HexoraSignatureBar } from "@/components/SiteFooter";
import {
  AdminBookingView,
  EventMode,
  EventThemePreset,
  EventWithAvailability,
  OrganizerTrack,
  PublicOrganizer,
  ScheduleItem,
} from "@/types/portal";
import {
  formatAmd,
  formatArmenianDate,
  formatArmenianTime,
} from "@/lib/format";
import { EVENT_THEME_LIST } from "@/lib/themes";
import {
  formatPhoneLiveInput,
  validateOrganizerContactInput,
} from "@/lib/contact-validation";

type WorkspaceTab = "guests" | "tables" | "scanner" | "events";

const SAVED_MANAGE_LINKS_KEY = "hexora_saved_manage_links";

interface SavedManageLinkItem {
  id: string;
  title: string;
  slug: string;
  manage_token: string;
  manage_pin?: string;
}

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

function csvEscape(val: string | number | null | undefined): string {
  const s = String(val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

export function OrganizerWorkspaceClient({
  workspaceMode,
  initialOrganizer,
  initialEvents,
  initialBookings,
  manageToken,
}: {
  workspaceMode: "organizer" | "manage_token";
  initialOrganizer: PublicOrganizer | null;
  initialEvents: EventWithAvailability[];
  initialBookings: AdminBookingView[];
  manageToken?: string;
}) {
  const searchParams = useSearchParams();
  const initialCreateMode = parseCreateMode(searchParams.get("create"));

  // Կազմակերպչի մուտքի / գրանցման վիճակ (/organizer ռեժիմում)
  const [organizer, setOrganizer] = useState<PublicOrganizer | null>(
    initialOrganizer
  );
  const [authTab, setAuthTab] = useState<"login" | "register">(
    initialCreateMode ? "register" : "login"
  );
  const [authName, setAuthName] = useState("");
  const [authContact, setAuthContact] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authTrack, setAuthTrack] = useState<OrganizerTrack | "">(
    initialCreateMode === "invitation"
      ? "personal_celebrations"
      : initialCreateMode === "ticket_slot"
      ? "events_slots"
      : ""
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Իրադարձություններ և հյուրեր
  const [events, setEvents] = useState<EventWithAvailability[]>(initialEvents);
  const [bookings, setBookings] = useState<AdminBookingView[]>(initialBookings);
  const [activeEventId, setActiveEventId] = useState<string>(
    initialEvents[0]?.id || ""
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(
    workspaceMode === "organizer" &&
      (initialEvents.length === 0 || Boolean(initialCreateMode))
      ? "events"
      : "guests"
  );
  const [refreshing, setRefreshing] = useState(false);

  // Կիսվելու և անվանական հրավեր-հղման գործիքներ
  const [namedGuestInput, setNamedGuestInput] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [receiptModalUrl, setReceiptModalUrl] = useState<string | null>(null);

  // Սեղանների և աթոռների բաշխում + ֆիլտր
  const [tableCount, setTableCount] = useState(8);
  const [seatingFilter, setSeatingFilter] = useState<
    "all" | "assigned" | "unassigned"
  >("all");
  const [seatingError, setSeatingError] = useState<string | null>(null);
  const [seatingSavedId, setSeatingSavedId] = useState<string | null>(null);
  const [unassignedDraftTable, setUnassignedDraftTable] = useState<
    Record<string, string>
  >({});
  const [savingBookingId, setSavingBookingId] = useState<string | null>(null);
  const [savingTableCap, setSavingTableCap] = useState(false);

  // Նոր իրադարձության ստեղծման ձևաթուղթ (/organizer ռեժիմում)
  const [showCreateForm, setShowCreateForm] = useState<boolean>(
    workspaceMode === "organizer" &&
      (Boolean(initialCreateMode) || initialEvents.length === 0)
  );
  const [newMode, setNewMode] = useState<EventMode>(
    initialCreateMode ??
      (initialOrganizer?.branch_track === "events_slots"
        ? "ticket_slot"
        : "invitation")
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState(() => {
    const d = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    d.setHours(18, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [locationName, setLocationName] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [totalCapacity, setTotalCapacity] = useState(80);
  const [tableCapacityDraft, setTableCapacityDraft] = useState(10);
  const [priceAmd, setPriceAmd] = useState(0);
  const [serviceFeeAmd, setServiceFeeAmd] = useState(0);
  const [themePresetDraft, setThemePresetDraft] = useState<EventThemePreset>(
    "classic_aristocratic"
  );
  const [paymentDetails, setPaymentDetails] = useState(
    initialOrganizer?.default_payment_details || ""
  );
  const [organizerTelegramDraft, setOrganizerTelegramDraft] = useState(
    initialOrganizer?.telegram_target || ""
  );
  const [scheduleDrafts, setScheduleDrafts] = useState<ScheduleItem[]>([
    { time: "14:30", title: "Եկեղեցի", location: "" },
    { time: "17:30", title: "Սրահ", location: "" },
  ]);
  const [slotDrafts, setSlotDrafts] = useState<SlotDraft[]>([]);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [newlyCreatedEvent, setNewlyCreatedEvent] =
    useState<SavedManageLinkItem | null>(null);
  const [savedManageLinks, setSavedManageLinks] = useState<
    SavedManageLinkItem[]
  >([]);

  function persistSavedManageLink(item: SavedManageLinkItem) {
    if (typeof window === "undefined" || !item.manage_token) return;
    try {
      const raw = window.localStorage.getItem(SAVED_MANAGE_LINKS_KEY);
      const existing: SavedManageLinkItem[] = raw ? JSON.parse(raw) : [];
      const deduped = [
        item,
        ...existing.filter((x) => x.manage_token !== item.manage_token),
      ].slice(0, 12);
      window.localStorage.setItem(
        SAVED_MANAGE_LINKS_KEY,
        JSON.stringify(deduped)
      );
      setSavedManageLinks(deduped);
    } catch {
      // ignore storage errors
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(SAVED_MANAGE_LINKS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedManageLinks(parsed);
        }
      }
    } catch {
      // ignore invalid JSON
    }
  }, []);

  // Եթե բացվել է /manage/<token> հղումով, ավտոմատ պահպանում ենք localStorage-ում
  useEffect(() => {
    if (workspaceMode === "manage_token" && initialEvents[0]?.manage_token) {
      const ev = initialEvents[0];
      persistSavedManageLink({
        id: ev.id,
        title: ev.title,
        slug: ev.slug,
        manage_token: ev.manage_token,
        manage_pin: ev.manage_pin,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceMode, initialEvents[0]?.id]);

  // Ակտիվ միջոցառման և կազմակերպչի լրացուցիչ գործիքներ (առաջին էկրանը չծանրաբեռնելու համար ծալված է լռելյայն)
  const [showMoreTools, setShowMoreTools] = useState(
    initialOrganizer?.branch_track === "events_slots" &&
      (!initialOrganizer.default_payment_details ||
        !initialOrganizer.telegram_target)
  );
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(
    initialOrganizer?.branch_track === "events_slots" &&
      (!initialOrganizer.default_payment_details ||
        !initialOrganizer.telegram_target)
  );
  const [editPaymentDetails, setEditPaymentDetails] = useState(
    initialEvents[0]?.payment_details ||
      initialOrganizer?.default_payment_details ||
      ""
  );
  const [editTelegramTarget, setEditTelegramTarget] = useState(
    initialEvents[0]?.organizer_telegram ||
      initialOrganizer?.telegram_target ||
      ""
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  const activeEvent = useMemo(
    () => events.find((e) => e.id === activeEventId) || events[0] || null,
    [events, activeEventId]
  );

  const activeBookings = useMemo(() => {
    if (!activeEvent) return [];
    return bookings.filter((b) => b.event_id === activeEvent.id);
  }, [bookings, activeEvent]);

  // Սինխրոնացնում ենք ?create=event կամ ?create=invitation հղումից եկած ռեժիմը
  useEffect(() => {
    if (!initialCreateMode || workspaceMode !== "organizer") return;
    setNewMode(initialCreateMode);
    setAuthTab("register");
    setAuthTrack(
      initialCreateMode === "invitation"
        ? "personal_celebrations"
        : "events_slots"
    );
    setShowCreateForm(true);
    setActiveTab("events");
  }, [initialCreateMode, workspaceMode]);

  // Սինխրոնացնում ենք վճարման և Telegram դաշտերը ակտիվ միջոցառումը փոխելիս
  useEffect(() => {
    if (!activeEvent) return;
    setEditPaymentDetails(
      activeEvent.payment_details || organizer?.default_payment_details || ""
    );
    setEditTelegramTarget(
      activeEvent.organizer_telegram || organizer?.telegram_target || ""
    );
  }, [activeEvent, organizer?.default_payment_details, organizer?.telegram_target]);

  const refreshWorkspace = useCallback(async () => {
    setRefreshing(true);
    try {
      if (workspaceMode === "manage_token" && manageToken) {
        const res = await fetch(`/api/manage/${manageToken}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          if (data.event) {
            setEvents([data.event]);
            setActiveEventId(data.event.id);
          }
          if (data.bookings) setBookings(data.bookings);
        }
        return;
      }

      const [evRes, bkRes] = await Promise.all([
        fetch("/api/organizer/events", { cache: "no-store" }),
        fetch("/api/organizer/bookings", { cache: "no-store" }),
      ]);
      if (evRes.status === 401 || bkRes.status === 401) {
        setOrganizer(null);
        setEvents([]);
        setBookings([]);
        return;
      }
      if (evRes.ok) {
        const evData = await evRes.json();
        const nextEvents = (evData.events || []) as EventWithAvailability[];
        setEvents(nextEvents);
        setActiveEventId((prev) =>
          nextEvents.some((e) => e.id === prev) ? prev : nextEvents[0]?.id || ""
        );
      }
      if (bkRes.ok) {
        const bkData = await bkRes.json();
        if (bkData.bookings) setBookings(bkData.bookings);
      }
    } finally {
      setRefreshing(false);
    }
  }, [workspaceMode, manageToken]);

  // Կենդանի ցուցիչների ավտոմատ թարմացում յուրաքանչյուր 15 վայրկյանը մեկ
  useEffect(() => {
    if (workspaceMode === "organizer" && !organizer) return;
    const interval = setInterval(() => {
      refreshWorkspace();
    }, 15000);
    return () => clearInterval(interval);
  }, [workspaceMode, organizer, refreshWorkspace]);

  // Կենդանի վիճակագրություն ակտիվ իրադարձության համար
  const liveStats = useMemo(() => {
    const confirmedGuests = activeBookings
      .filter(
        (b) =>
          b.rsvp_status === "attending" &&
          (b.payment_status === "free" || b.payment_status === "paid")
      )
      .reduce((sum, b) => sum + b.guests_count, 0);

    const checkedInGuests = activeBookings
      .filter((b) => b.pass_status === "used")
      .reduce((sum, b) => sum + b.guests_count, 0);

    const checkedInPasses = activeBookings.filter(
      (b) => b.pass_status === "used"
    ).length;

    const pendingPayments = activeBookings.filter((b) => {
      if (b.payment_status !== "pending") return false;
      if (!b.locked_until) return true;
      return new Date(b.locked_until).getTime() > Date.now();
    }).length;

    const declinedCount = activeBookings.filter(
      (b) => b.rsvp_status === "declined"
    ).length;

    const remainingSeats = activeEvent?.remaining_count ?? 0;

    return {
      confirmedGuests,
      checkedInGuests,
      checkedInPasses,
      pendingPayments,
      declinedCount,
      remainingSeats,
    };
  }, [activeBookings, activeEvent]);

  // Սեղանների բաշխման հաշվարկ (զբաղված / ազատ տեղեր յուրաքանչյուր սեղանի համար)
  const tableDistribution = useMemo(() => {
    const seatsPerTable = activeEvent?.table_capacity || 10;
    const attendingActive = activeBookings.filter(
      (b) =>
        b.rsvp_status === "attending" &&
        b.payment_status !== "rejected" &&
        !(
          b.payment_status === "pending" &&
          b.locked_until &&
          new Date(b.locked_until).getTime() <= Date.now()
        )
    );

    const tableNamesSet = new Set<string>();
    for (let i = 1; i <= tableCount; i++) {
      tableNamesSet.add(`Սեղան № ${i}`);
    }
    for (const b of attendingActive) {
      if (b.table_number?.trim()) {
        tableNamesSet.add(b.table_number.trim());
      }
    }

    const tables = Array.from(tableNamesSet).map((label) => {
      const seated = attendingActive
        .filter((b) => (b.table_number || "").trim() === label)
        .sort((a, b) => {
          const sa = Number(a.seat_number) || 9999;
          const sb = Number(b.seat_number) || 9999;
          return sa - sb;
        });
      const occupied = seated.reduce((sum, b) => sum + b.guests_count, 0);
      return {
        label,
        guests: seated,
        occupied,
        capacity: seatsPerTable,
        free: Math.max(0, seatsPerTable - occupied),
        overfilled: occupied > seatsPerTable,
      };
    });

    const unassigned = attendingActive.filter(
      (b) => !b.table_number || !b.table_number.trim()
    );

    const assignedCount = attendingActive.filter((b) =>
      Boolean(b.table_number?.trim())
    ).length;

    return { seatsPerTable, tables, unassigned, assignedCount };
  }, [activeBookings, activeEvent, tableCount]);

  // Ֆիլտրված հյուրերի ցանկ՝ ըստ նստեցման կարգավիճակի
  const filteredGuestBookings = useMemo(() => {
    if (seatingFilter === "assigned") {
      return activeBookings.filter((b) => Boolean(b.table_number?.trim()));
    }
    if (seatingFilter === "unassigned") {
      return activeBookings.filter(
        (b) =>
          b.rsvp_status === "attending" &&
          b.payment_status !== "rejected" &&
          !b.table_number?.trim()
      );
    }
    return activeBookings;
  }, [activeBookings, seatingFilter]);

  function getOccupiedSeatsMap(
    tableName: string | null | undefined,
    excludeBookingId: string
  ): Map<string, string> {
    const map = new Map<string, string>();
    const cleanTable = tableName?.trim();
    if (!cleanTable) return map;
    for (const b of activeBookings) {
      if (
        b.id === excludeBookingId ||
        b.rsvp_status !== "attending" ||
        b.payment_status === "rejected"
      ) {
        continue;
      }
      if (
        b.payment_status === "pending" &&
        b.locked_until &&
        new Date(b.locked_until).getTime() <= Date.now()
      ) {
        continue;
      }
      if ((b.table_number || "").trim() === cleanTable && b.seat_number?.trim()) {
        map.set(b.seat_number.trim(), b.guest_name);
      }
    }
    return map;
  }

  function getOrigin(): string {
    return typeof window !== "undefined" ? window.location.origin : "";
  }

  function buildGuestUrl(customGuestName?: string): string {
    if (!activeEvent) return "";
    const base = `${getOrigin()}/e/${activeEvent.slug}`;
    if (customGuestName?.trim()) {
      return `${base}?guest=${encodeURIComponent(customGuestName.trim())}`;
    }
    return base;
  }

  function buildManageUrl(): string {
    if (!activeEvent) return "";
    return `${getOrigin()}/manage/${activeEvent.manage_token}`;
  }

  function buildShareMessage(customGuestName?: string): string {
    if (!activeEvent) return "";
    const url = buildGuestUrl(customGuestName);
    const greeting = customGuestName?.trim()
      ? `Սիրելի ${customGuestName.trim()}, սրտանց հրավիրում ենք «${activeEvent.title}» միջոցառմանը։`
      : `Սրտանց հրավիրում ենք «${activeEvent.title}» միջոցառմանը։`;
    return `${greeting}\n📅 ${formatArmenianDate(activeEvent.event_date)}, ${formatArmenianTime(activeEvent.event_date)}\n📍 ${activeEvent.location_name}\n\nԲացեք հղումը՝ հաստատելու և Ձեր QR անցագիրը ստանալու համար՝\n${url}`;
  }

  async function handleCopy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2400);
    } catch {
      // ignore
    }
  }

  function handleExportCsv() {
    if (!activeEvent) return;
    const headers = [
      "Անուն",
      "Հեռախոս / Կապ",
      "Հյուրերի քանակ",
      "Մասնակցություն",
      "Սեղան",
      "Աթոռ",
      "Ժամային սլոթ",
      "Վճարման կարգավիճակ",
      "Մուտք (QR)",
      "Պատվերի կոդ",
      "Բարեմաղթանք",
    ];

    const rows = activeBookings.map((b) => {
      const rsvpLabel = b.rsvp_status === "attending" ? "Կգա" : "Չի կարող գալ";
      const payLabel =
        b.payment_status === "paid"
          ? "Վճարված"
          : b.payment_status === "free"
          ? "Անվճար"
          : b.payment_status === "rejected"
          ? "Մերժված"
          : "Սպասման մեջ";
      const entryLabel =
        b.pass_status === "used"
          ? `Ներկա է (${b.checked_in_at ? formatArmenianTime(b.checked_in_at) : ""})`
          : b.pass_status === "active"
          ? "Սպասվում է"
          : "Ակտիվ չէ";

      return [
        b.guest_name,
        b.guest_contact,
        b.guests_count,
        rsvpLabel,
        b.table_number || "Նշանակված չէ",
        b.seat_number ? `Աթոռ № ${b.seat_number}` : "Նշանակված չէ",
        b.slot_label || "",
        payLabel,
        entryLabel,
        `#${b.order_code}`,
        b.wish_text || "",
      ]
        .map(csvEscape)
        .join(",");
    });

    // UTF-8 BOM՝ հայերեն տառերը Microsoft Excel-ում անթերի բացելու համար
    const csvContent = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `hyurer-${activeEvent.slug}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);

    if (authTab === "register" && !authTrack) {
      setAuthError("Խնդրում ենք ընտրել Ձեր գործունեության ուղղությունը։");
      return;
    }

    if (authTab === "register") {
      const contactCheck = validateOrganizerContactInput(authContact);
      if (!contactCheck.valid) {
        setAuthError(
          contactCheck.error || "Խնդրում ենք մուտքագրել ճիշտ հեռախոսահամար կամ էլ․ փոստ։"
        );
        return;
      }
    }

    setAuthLoading(true);

    try {
      const res = await fetch("/api/organizer/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: authTab,
          name: authName.trim(),
          contact: authContact.trim(),
          branch_track: authTab === "register" ? authTrack : undefined,
          password: authPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Չհաջողվեց մուտք գործել։");
        setAuthLoading(false);
        return;
      }

      const loggedInOrg = data.organizer as PublicOrganizer;
      setOrganizer(loggedInOrg);
      setNewMode(
        initialCreateMode ??
          (loggedInOrg.branch_track === "events_slots"
            ? "ticket_slot"
            : "invitation")
      );
      setAuthPassword("");
      await refreshWorkspace();
      if (authTab === "register" || initialCreateMode) {
        setShowCreateForm(true);
        setActiveTab("events");
      }
    } catch {
      setAuthError("Կապի խնդիր։ Խնդրում ենք փորձել կրկին։");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleOrganizerLogout() {
    await fetch("/api/organizer/auth", { method: "DELETE" });
    setOrganizer(null);
    setEvents([]);
    setBookings([]);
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

      const res = await fetch("/api/organizer/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: newMode,
          theme_preset: themePresetDraft,
          title: title.trim(),
          description: description.trim(),
          event_date: new Date(eventDate).toISOString(),
          location_name: locationName.trim(),
          map_url: mapUrl.trim(),
          is_public: false,
          total_capacity: Number(totalCapacity) || 80,
          table_capacity: Number(tableCapacityDraft) || 10,
          price_amd: newMode === "invitation" ? 0 : Number(priceAmd) || 0,
          service_fee_amd:
            newMode === "invitation" ? 0 : Number(serviceFeeAmd) || 0,
          payment_details: newMode === "invitation" ? "" : paymentDetails.trim(),
          organizer_telegram: organizerTelegramDraft.trim(),
          schedule_items: cleanSchedule,
          slots: cleanSlots,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error || "Չհաջողվեց ստեղծել իրադարձությունը։");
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
      await refreshWorkspace();
      if (data.event?.id) {
        const createdMeta: SavedManageLinkItem = {
          id: data.event.id,
          title: data.event.title,
          slug: data.event.slug,
          manage_token: data.event.manage_token,
          manage_pin: data.event.manage_pin,
        };
        setNewlyCreatedEvent(createdMeta);
        persistSavedManageLink(createdMeta);
        setActiveEventId(data.event.id);
        setActiveTab("guests");
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }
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
    await fetch(`/api/organizer/events/${eventId}`, { method: "DELETE" });
    await refreshWorkspace();
  }

  async function handleUpdateTableCapacity(newCap: number) {
    if (!activeEvent) return;
    setSavingTableCap(true);
    try {
      if (workspaceMode === "manage_token" && manageToken) {
        await fetch(`/api/manage/${manageToken}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ table_capacity: newCap }),
        });
      } else {
        await fetch(`/api/organizer/events/${activeEvent.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ table_capacity: newCap }),
        });
      }
      await refreshWorkspace();
    } finally {
      setSavingTableCap(false);
    }
  }

  async function handleUpdateEventTheme(themePreset: EventThemePreset) {
    if (!activeEvent) return;
    setSavingSettings(true);
    try {
      if (workspaceMode === "manage_token" && manageToken) {
        await fetch(`/api/manage/${manageToken}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ theme_preset: themePreset }),
        });
      } else {
        await fetch(`/api/organizer/events/${activeEvent.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ theme_preset: themePreset }),
        });
      }
      await refreshWorkspace();
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleSavePaymentAndTelegram(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedMsg(null);
    try {
      // Պահպանում ենք կազմակերպչի պրոֆիլում (որպեսզի հաջորդ միջոցառումներում ավտոմատ լրացվի)
      if (workspaceMode === "organizer" && organizer) {
        const profRes = await fetch("/api/organizer/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            default_payment_details: editPaymentDetails,
            telegram_target: editTelegramTarget,
          }),
        });
        if (profRes.ok) {
          const profData = await profRes.json();
          if (profData.organizer) setOrganizer(profData.organizer);
        }
        setPaymentDetails(editPaymentDetails);
        setOrganizerTelegramDraft(editTelegramTarget);
      }

      // Պահպանում ենք նաև ընթացիկ ակտիվ միջոցառման վրա
      if (activeEvent) {
        if (workspaceMode === "manage_token" && manageToken) {
          await fetch(`/api/manage/${manageToken}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              payment_details: editPaymentDetails,
              organizer_telegram: editTelegramTarget,
            }),
          });
        } else {
          await fetch(`/api/organizer/events/${activeEvent.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              payment_details: editPaymentDetails,
              organizer_telegram: editTelegramTarget,
            }),
          });
        }
        await refreshWorkspace();
      }

      setSettingsSavedMsg("Վճարման տվյալներն ու Telegram կարգավորումը պահպանված են։");
      setTimeout(() => setSettingsSavedMsg(null), 3500);
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleBookingMutation(
    bookingId: string,
    payload: {
      action?: "approve" | "reject";
      table_number?: string | null;
      seat_number?: string | null;
    }
  ) {
    setSavingBookingId(bookingId);
    setSeatingError(null);
    try {
      const res =
        workspaceMode === "manage_token" && manageToken
          ? await fetch(`/api/manage/${manageToken}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ booking_id: bookingId, ...payload }),
            })
          : await fetch(`/api/organizer/bookings/${bookingId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        setSeatingError(
          errData?.error || "Չհաջողվեց պահպանել նստեցման փոփոխությունը։"
        );
        return;
      }

      if (
        payload.table_number !== undefined ||
        payload.seat_number !== undefined
      ) {
        setSeatingSavedId(bookingId);
        setTimeout(() => {
          setSeatingSavedId((curr) => (curr === bookingId ? null : curr));
        }, 2000);
      }

      await refreshWorkspace();
    } finally {
      setSavingBookingId(null);
    }
  }

  async function handleDeleteBooking(bookingId: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Հեռացնե՞լ այս հայտը ցանկից։")
    ) {
      return;
    }
    setSavingBookingId(bookingId);
    try {
      if (workspaceMode === "manage_token" && manageToken) {
        await fetch(`/api/manage/${manageToken}?bookingId=${bookingId}`, {
          method: "DELETE",
        });
      } else {
        await fetch(`/api/organizer/bookings/${bookingId}`, {
          method: "DELETE",
        });
      }
      await refreshWorkspace();
    } finally {
      setSavingBookingId(null);
    }
  }

  // ԿԱԶՄԱԿԵՐՊՉԻ ՄՈՒՏՔ / ԳՐԱՆՑՈՒՄ (/organizer)
  if (workspaceMode === "organizer" && !organizer) {
    return (
      <div className="relative min-h-screen bg-[#08090D] px-4 py-10 flex flex-col items-center justify-center">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 h-[440px] -z-10"
          style={{
            background:
              "radial-gradient(ellipse 70% 58% at 50% 0%, rgba(219, 163, 84, 0.085) 0%, transparent 100%)",
          }}
        />
        <BrandMark />

        <div className="obsidian-glass relative overflow-hidden mt-8 w-full max-w-xl rounded-[28px] p-6 sm:p-8 animate-fade-up">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#E8BA6B]/80 to-transparent" />

          {/* Մուտք / Գրանցում փոխիչ */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#DBA354]/22 bg-[#090B11]/90 p-1.5">
            <button
              type="button"
              onClick={() => {
                setAuthTab("login");
                setAuthError(null);
              }}
              className={`min-h-[50px] rounded-xl text-[17px] font-bold transition-all duration-200 cursor-pointer ${
                authTab === "login"
                  ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.65)]"
                  : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
              }`}
            >
              Մուտք
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("register");
                setAuthError(null);
              }}
              className={`min-h-[50px] rounded-xl text-[17px] font-bold transition-all duration-200 cursor-pointer ${
                authTab === "register"
                  ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.65)]"
                  : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
              }`}
            >
              Գրանցում
            </button>
          </div>

          <h1 className="font-serif-armenian mt-6 text-[26px] font-bold text-[#FAF6EE]">
            {authTab === "login"
              ? "Իմ կաբինետը"
              : "Ստեղծել անձնական կաբինետ"}
          </h1>
          <p className="mt-1.5 text-[16.5px] leading-relaxed text-[#B8BECB]">
            {authTab === "login"
              ? "Մուտք գործեք՝ հյուրերին տեսնելու, հրավերը ուղարկելու և սեղանները նշանակելու համար։"
              : "Գրանցվեք մի քանի վայրկյանում և ստեղծեք Ձեր հրավիրատոմսը կամ միջոցառումը։"}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            {authTab === "register" && (
              <>
                {/* Պարտադիր ուղղության ընտրություն */}
                <div className="space-y-2.5">
                  <label className="block text-[16px] font-bold text-[#FAF6EE]">
                    Ընտրեք Ձեր ուղղությունը{" "}
                    <span className="text-[#E8BA6B]">*</span>
                  </label>
                  <div className="grid grid-cols-1 gap-3">
                    <button
                      type="button"
                      onClick={() => setAuthTrack("personal_celebrations")}
                      className={`rounded-2xl border-2 p-4.5 text-left transition-all duration-200 cursor-pointer ${
                        authTrack === "personal_celebrations"
                          ? "border-[#E8BA6B] bg-[#DBA354]/[0.13] text-[#FAF6EE] shadow-[inset_0_1px_0_rgba(243,209,146,0.2)]"
                          : "border-white/[0.12] bg-[#0B0D14]/85 text-[#D4D8E2] hover:border-[#DBA354]/55"
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DBA354]/35 bg-[#DBA354]/14 text-[#ECC074]">
                          <Sparkles className="h-5 w-5" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-[17px] font-bold text-[#FAF6EE]">
                            Ուղղություն Ա՝ Անձնական Տոներ և Հրավիրատոմսեր
                          </p>
                          <p className="text-[14px] leading-relaxed text-[#B8BECB]">
                            Հարսանիքի, կնունքի, ծննդյան, ատամհատիկի տանտերեր և
                            հարսանյաց կազմակերպիչներ։ Լռելյայն փակ է, երբեք չի
                            երևում գլխավոր էջում և հասանելի է միայն եզակի
                            հղումով։
                          </p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAuthTrack("events_slots")}
                      className={`rounded-2xl border-2 p-4.5 text-left transition-all duration-200 cursor-pointer ${
                        authTrack === "events_slots"
                          ? "border-[#E8BA6B] bg-[#DBA354]/[0.13] text-[#FAF6EE] shadow-[inset_0_1px_0_rgba(243,209,146,0.2)]"
                          : "border-white/[0.12] bg-[#0B0D14]/85 text-[#D4D8E2] hover:border-[#DBA354]/55"
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DBA354]/35 bg-[#DBA354]/14 text-[#ECC074]">
                          <Ticket className="h-5 w-5" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-[17px] font-bold text-[#FAF6EE]">
                            Ուղղություն Բ՝ Միջոցառումներ և Ժամային Սլոթեր
                          </p>
                          <p className="text-[14px] leading-relaxed text-[#B8BECB]">
                            Վորքշոփերի, փակ երեկոների, համերգների, ակումբների և
                            սրահների կազմակերպիչներ՝ տեղերի ամրագրմամբ և QR
                            անցագրերով։
                          </p>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[16px] font-semibold text-slate-200">
                    Ձեր անունը
                  </label>
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Օրինակ՝ Արամ Սարգսյան"
                    className="mt-1.5 min-h-[54px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[18px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-[16px] font-semibold text-slate-200">
                Հեռախոսահամար կամ էլ․ փոստ
              </label>
              <input
                type="text"
                required
                value={authContact}
                onChange={(e) =>
                  setAuthContact(formatPhoneLiveInput(e.target.value))
                }
                placeholder="Օրինակ՝ +374 91 12 34 56 կամ էլ․ փոստ"
                className="mt-1.5 min-h-[54px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[18px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[16px] font-semibold text-slate-200">
                Գաղտնաբառ կամ PIN կոդ (առնվազն 4 նիշ)
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Մուտքագրեք գաղտնաբառը կամ PIN-ը"
                className="mt-1.5 min-h-[54px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[18px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
              />
            </div>

            {authError && (
              <div className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3.5 text-[16px] text-[#FCA5A5]">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="btn-brand flex w-full items-center justify-center gap-2 cursor-pointer"
            >
              {authTab === "login" ? (
                <>
                  <KeyRound className="h-5 w-5" />
                  <span>{authLoading ? "Մուտք..." : "Մուտք կաբինետ"}</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-5 w-5" />
                  <span>
                    {authLoading ? "Ստեղծվում է..." : "Ստեղծել կաբինետ"}
                  </span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-white/10 pt-4 text-center">
            <Link
              href="/"
              className="text-[16px] font-medium text-slate-400 hover:text-white"
            >
              ← Վերադառնալ գլխավոր էջ
            </Link>
          </div>
        </div>

        {/* Պահպանված Magic Link-եր՝ առանց մուտքի անմիջապես կաբինետ վերադառնալու համար */}
        {savedManageLinks.length > 0 && (
          <div className="obsidian-glass relative overflow-hidden mt-5 w-full max-w-xl rounded-[26px] border-[#DBA354]/35 p-5 sm:p-6 space-y-3.5 animate-fade-up">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link2 className="h-5 w-5 text-[#E8BA6B]" />
                <h2 className="text-[17px] font-bold text-[#FAF6EE]">
                  Իմ պահպանված կառավարման հղումները
                </h2>
              </div>
              <span className="rounded-full border border-[#DBA354]/35 bg-[#DBA354]/12 px-2.5 py-0.5 text-[12px] font-bold text-[#F3D192]">
                Առանց մուտքի
              </span>
            </div>
            <p className="text-[14px] text-[#B8BECB]">
              Կարող եք անմիջապես բացել այս սարքից նախկինում ստեղծված կամ բացված
              միջոցառման կառավարման էջը։
            </p>
            <div className="space-y-2.5">
              {savedManageLinks.map((item) => (
                <div
                  key={item.manage_token}
                  className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/10 bg-[#0B0D14]/85 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15.5px] font-bold text-[#FAF6EE]">
                      {item.title}
                    </p>
                    {item.manage_pin && (
                      <p className="text-[13px] font-semibold text-[#ECC074]">
                        PIN կոդ՝ {item.manage_pin}
                      </p>
                    )}
                  </div>
                  <Link
                    href={`/manage/${item.manage_token}`}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#DBA354]/50 bg-[#DBA354]/15 px-3.5 text-[14.5px] font-bold text-[#F3D192] transition hover:border-[#E8BA6B] hover:bg-[#DBA354]/25"
                  >
                    <span>Բացել կաբինետը</span>
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
    <div className="no-print min-h-screen bg-[#08090D] text-[#F5F2EB] pb-16">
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
            {receiptModalUrl.toLowerCase().includes(".pdf") ? (
              <div className="space-y-3">
                <iframe
                  src={receiptModalUrl}
                  title="Վճարման PDF անդորրագիր"
                  className="h-[65vh] w-full rounded-2xl border border-white/10 bg-white"
                />
                <a
                  href={receiptModalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-brand flex w-full items-center justify-center gap-2 text-[16px]"
                >
                  <ExternalLink className="h-5 w-5" />
                  <span>Բացել PDF անդորրագիրը նոր պատուհանում</span>
                </a>
              </div>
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
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <BrandMark />
          <div className="flex items-center gap-2.5">
            {organizer && (
              <div className="hidden md:flex flex-col text-right mr-1 leading-tight">
                <span className="text-[15px] font-bold text-white">
                  {organizer.name}
                </span>
                <span className="text-[13px] text-slate-400">
                  {organizer.contact}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={refreshWorkspace}
              disabled={refreshing}
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-[#121622] text-slate-200 hover:border-[#E89B54] cursor-pointer"
              title="Թարմացնել"
            >
              <RefreshCw
                className={`h-5 w-5 ${refreshing ? "animate-spin" : ""}`}
              />
            </button>
            <Link
              href="/"
              className="hidden sm:inline-flex min-h-[48px] items-center rounded-xl border border-white/15 bg-[#121622] px-4 text-[16px] font-medium text-slate-200 hover:border-[#E89B54]"
            >
              Գլխավոր էջ
            </Link>
            {workspaceMode === "organizer" && (
              <button
                type="button"
                onClick={handleOrganizerLogout}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/15 bg-[#121622] px-4 text-[15px] font-semibold text-slate-200 hover:border-[#EF4444] hover:text-[#FCA5A5] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Ելք</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8 space-y-6">
        {/* Նոր ստեղծված միջոցառման Magic Link + PIN քարտ (անմիջապես ստեղծելուց հետո) */}
        {newlyCreatedEvent && (
          <section className="obsidian-glass relative overflow-hidden rounded-[26px] border-2 border-[#E8BA6B]/60 p-5 sm:p-6 space-y-4 animate-fade-up">
            <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-[#F0C87C] to-transparent" />
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/45 bg-[#10B981]/15 px-3.5 py-1 text-[13.5px] font-bold text-[#6EE7B7]">
                  <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
                  <span>Միջոցառումը ստեղծված է</span>
                </span>
                <h2 className="font-serif-armenian text-[22px] font-bold text-[#FAF6EE] sm:text-[26px]">
                  Պահպանեք Ձեր գաղտնի կառավարման հղումը և PIN կոդը
                </h2>
                <p className="text-[15px] text-[#C5CBD8]">
                  Այս հղումով կարող եք ցանկացած պահի մուտք գործել «
                  {newlyCreatedEvent.title}»-ի կառավարման էջ՝ նույնիսկ առանց
                  մուտքանուն/գաղտնաբառի։
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewlyCreatedEvent(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] text-[#B8BECB] hover:text-white cursor-pointer"
                aria-label="Փակել"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              <div className="md:col-span-2 rounded-2xl border border-[#DBA354]/35 bg-[#0B0D14]/90 p-4 space-y-2.5">
                <p className="text-[13.5px] font-semibold text-[#C8B898]">
                  Գաղտնի կառավարման հղում (Magic Link)
                </p>
                <p className="break-all rounded-xl border border-white/10 bg-[#111522] px-3.5 py-2.5 font-mono text-[14px] text-[#F3D192]">
                  {`${getOrigin()}/manage/${newlyCreatedEvent.manage_token}`}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `${getOrigin()}/manage/${newlyCreatedEvent.manage_token}`,
                      "new-magic-link"
                    )
                  }
                  className="btn-brand inline-flex min-h-[48px] items-center justify-center gap-2 px-5 text-[16px] cursor-pointer"
                >
                  {copiedKey === "new-magic-link" ? (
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
              </div>

              <div className="rounded-2xl border border-[#DBA354]/35 bg-[#0B0D14]/90 p-4 flex flex-col justify-between gap-2.5">
                <div>
                  <p className="text-[13.5px] font-semibold text-[#C8B898]">
                    Անհատական PIN կոդ
                  </p>
                  <p className="mt-2 text-[34px] font-extrabold tracking-[0.22em] text-[#ECC074]">
                    {newlyCreatedEvent.manage_pin || "••••"}
                  </p>
                </div>
                {newlyCreatedEvent.manage_pin && (
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        newlyCreatedEvent.manage_pin || "",
                        "new-magic-pin"
                      )
                    }
                    className="btn-secondary-dark inline-flex min-h-[44px] items-center justify-center gap-2 px-4 text-[14.5px] cursor-pointer"
                  >
                    {copiedKey === "new-magic-pin" ? (
                      <>
                        <Check className="h-4 w-4 text-[#34D399]" />
                        <span>PIN-ը պատճենված է</span>
                      </>
                    ) : (
                      <>
                        <KeyRound className="h-4 w-4 text-[#E8BA6B]" />
                        <span>Պատճենել PIN-ը</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Վերնագիր և ակտիվ իրադարձության ընտրիչ */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DBA354]/40 bg-[#DBA354]/12 px-3.5 py-1 text-[14px] font-semibold text-[#F3D192]">
              {workspaceMode === "manage_token"
                ? "Ձեր հրավերի կառավարման էջը"
                : `${organizer?.name} • ${
                    organizer?.branch_track === "events_slots"
                      ? "Միջոցառումներ և գրանցում"
                      : "Անձնական տոներ և հրավերներ"
                  }`}
            </span>
            <h1 className="font-serif-armenian mt-2 text-[28px] font-bold text-[#FAF6EE] sm:text-[34px]">
              {activeEvent ? activeEvent.title : "Ստեղծեք Ձեր առաջին հրավերը"}
            </h1>
            {activeEvent && (
              <p className="mt-1 text-[16.5px] text-[#B8BECB]">
                {formatArmenianDate(activeEvent.event_date)} •{" "}
                {formatArmenianTime(activeEvent.event_date)} •{" "}
                {activeEvent.location_name}
              </p>
            )}
          </div>

          {workspaceMode === "organizer" && (
            <div className="flex flex-wrap items-center gap-2.5">
              {events.length > 1 && (
                <select
                  value={activeEvent?.id || ""}
                  onChange={(e) => setActiveEventId(e.target.value)}
                  className="min-h-[52px] rounded-2xl border border-white/15 bg-[#10131C] px-4 text-[17px] text-[#FAF6EE] focus:border-[#E8BA6B] focus:outline-none"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveTab("events");
                  setShowCreateForm(true);
                }}
                className="btn-brand inline-flex items-center gap-2 px-5 text-[16.5px] cursor-pointer"
              >
                <Plus className="h-5 w-5" />
                <span>Նոր հրավեր ստեղծել</span>
              </button>
            </div>
          )}
        </div>

        {/* ԳԼԽԱՎՈՐ ՑՈՒՑԻՉՆԵՐ ԵՎ ՀՐԱՎԵՐԸ ՈՒՂԱՐԿԵԼՈՒ ՊԱՐԶ ԳՈՏԻ */}
        {activeEvent && (
          <>
            <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
              <div className="obsidian-subcard rounded-2xl p-5">
                <p className="text-[15px] font-medium text-[#B8BECB]">Կգան</p>
                <p className="mt-1 text-[34px] font-extrabold text-[#5EEAD4]">
                  {liveStats.confirmedGuests}
                </p>
                <p className="text-[13.5px] text-[#98A0B3]">հաստատած հյուր</p>
              </div>

              <div className="obsidian-subcard rounded-2xl p-5">
                <p className="text-[15px] font-medium text-[#B8BECB]">
                  Ազատ տեղ
                </p>
                <p className="mt-1 text-[34px] font-extrabold text-[#ECC074]">
                  {liveStats.remainingSeats}
                </p>
                <p className="text-[13.5px] text-[#98A0B3]">
                  ընդհանուր {activeEvent.total_capacity}-ից
                </p>
              </div>

              <div className="obsidian-subcard rounded-2xl border-[#10B981]/30 p-5">
                <p className="flex items-center gap-1.5 text-[15px] font-medium text-[#C5CBD8]">
                  <UserCheck className="h-4.5 w-4.5 text-[#34D399]" />
                  <span>Արդեն եկել են</span>
                </p>
                <p className="mt-1 text-[34px] font-extrabold text-[#FAF6EE]">
                  {liveStats.checkedInGuests}
                </p>
                <p className="text-[13.5px] text-[#98A0B3]">
                  մուտք գործած հյուր
                </p>
              </div>

              <div className="obsidian-subcard rounded-2xl p-5">
                <p className="text-[15px] font-medium text-[#B8BECB]">
                  {activeEvent.mode === "invitation"
                    ? "Չեն կարող գալ"
                    : "Սպասվող վճարում"}
                </p>
                <p className="mt-1 text-[34px] font-extrabold text-[#F3D192]">
                  {activeEvent.mode === "invitation"
                    ? liveStats.declinedCount
                    : liveStats.pendingPayments}
                </p>
                <p className="text-[13.5px] text-[#98A0B3]">
                  {activeEvent.mode === "invitation"
                    ? "պատասխանած հյուր"
                    : "հաստատման սպասող"}
                </p>
              </div>
            </div>

            {/* Պարզ գլխավոր գործողություններ՝ Ուղարկել հրավերը հյուրերին */}
            <section className="obsidian-glass rounded-[26px] p-5 sm:p-6 space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-[20px] font-bold text-[#FAF6EE]">
                    Ուղարկել հրավերը հյուրերին
                  </h2>
                  <p className="text-[15.5px] text-[#B8BECB]">
                    Պատճենեք հղումը կամ միանգամից ուղարկեք WhatsApp-ով։
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowMoreTools((v) => !v)}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#0B0D14]/85 px-4 text-[15px] font-semibold text-[#D4D8E2] transition hover:border-[#DBA354]/60 hover:text-[#FAF6EE] cursor-pointer"
                >
                  <span>
                    {showMoreTools
                      ? "Թաքցնել լրացուցիչը"
                      : "Լրացուցիչ (ոճ, անվանական հղում...)"}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#E8BA6B] transition-transform duration-200 ${
                      showMoreTools ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </div>

              {/* 3 պարզ գլխավոր կոճակ */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => handleCopy(buildGuestUrl(), "guest")}
                  className="btn-brand flex min-h-[56px] items-center justify-center gap-2 px-5 text-[17px] cursor-pointer"
                >
                  {copiedKey === "guest" ? (
                    <>
                      <Check className="h-5 w-5" />
                      <span>Հղումը պատճենված է</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-5 w-5" />
                      <span>Պատճենել հրավերի հղումը</span>
                    </>
                  )}
                </button>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(buildShareMessage())}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-[#10B981]/50 bg-[#10B981]/20 px-5 text-[17px] font-bold text-[#6EE7B7] transition hover:border-[#10B981] hover:bg-[#10B981]/30"
                >
                  <MessageCircle className="h-5 w-5" />
                  <span>Ուղարկել WhatsApp-ով</span>
                </a>

                <Link
                  href={`/e/${activeEvent.slug}`}
                  target="_blank"
                  className="btn-secondary-dark flex min-h-[56px] items-center justify-center gap-2 px-5 text-[17px]"
                >
                  <ExternalLink className="h-5 w-5 text-[#E8BA6B]" />
                  <span>Դիտել հրավիրատոմսը</span>
                </Link>
              </div>

              {/* Լրացուցիչ գործիքներ (բացվում է ըստ ցանկության՝ առաջին տեսքը մաքուր պահելու համար) */}
              {showMoreTools && (
                <div className="space-y-5 border-t border-white/[0.08] pt-5 animate-fade-up">
                  {/* Telegram և գաղտնի կառավարման հղում */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <a
                      href={`https://t.me/share/url?url=${encodeURIComponent(buildGuestUrl())}&text=${encodeURIComponent(buildShareMessage())}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#0B0D14]/85 px-4 text-[15.5px] font-semibold text-[#D8DCE6] transition hover:border-[#DBA354]/60 hover:text-[#FAF6EE]"
                    >
                      <Send className="h-4.5 w-4.5 text-[#60A5FA]" />
                      <span>Ուղարկել Telegram-ով</span>
                    </a>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(buildManageUrl(), "manage")}
                        className="flex-1 inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-[#DBA354]/40 bg-[#DBA354]/10 px-4 text-[15.5px] font-semibold text-[#F3D192] transition hover:bg-[#DBA354]/18 cursor-pointer"
                      >
                        {copiedKey === "manage" ? (
                          <>
                            <Check className="h-4.5 w-4.5 text-[#34D399]" />
                            <span>Հղումը պատճենված է</span>
                          </>
                        ) : (
                          <>
                            <Link2 className="h-4.5 w-4.5" />
                            <span>Պատճենել հղումը (Magic Link)</span>
                          </>
                        )}
                      </button>
                      {activeEvent.manage_pin && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(activeEvent.manage_pin || "", "manage-pin")
                          }
                          className="inline-flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0B0D14]/90 px-4 text-[15px] font-bold text-[#ECC074] hover:border-[#E8BA6B] cursor-pointer"
                          title="Պատճենել PIN կոդը"
                        >
                          <KeyRound className="h-4 w-4" />
                          <span>
                            {copiedKey === "manage-pin"
                              ? "Պատճենված է"
                              : `PIN՝ ${activeEvent.manage_pin}`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Անվանական հրավեր-հղման ստեղծում */}
                  <div className="rounded-2xl border border-white/[0.08] bg-[#0B0D14]/80 p-4">
                    <p className="text-[16px] font-bold text-[#FAF6EE]">
                      Անվանական հրավեր («Սիրելի [Անուն],» դիմելաձևով)
                    </p>
                    <div className="mt-3 flex flex-col gap-2.5 md:flex-row">
                      <input
                        type="text"
                        value={namedGuestInput}
                        onChange={(e) => setNamedGuestInput(e.target.value)}
                        placeholder="Գրեք հյուրի անունը, օր․՝ Արմեն և Գայանե"
                        className="min-h-[52px] flex-1 rounded-xl border border-white/15 bg-[#10131C] px-4 text-[17px] text-[#FAF6EE] placeholder:text-[#6F778B] focus:border-[#E8BA6B] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!namedGuestInput.trim()}
                        onClick={() =>
                          handleCopy(
                            buildGuestUrl(namedGuestInput),
                            "named-guest"
                          )
                        }
                        className="min-h-[52px] rounded-xl border border-[#DBA354]/55 bg-[#DBA354]/14 px-5 text-[16px] font-bold text-[#F3D192] hover:bg-[#DBA354]/22 disabled:opacity-45 cursor-pointer"
                      >
                        {copiedKey === "named-guest"
                          ? "Պատճենված է ✓"
                          : "Պատճենել անվանական հղումը"}
                      </button>
                      {namedGuestInput.trim() && (
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(buildShareMessage(namedGuestInput))}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-4 text-[16px] font-bold text-white hover:bg-[#059669]"
                        >
                          <MessageCircle className="h-5 w-5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Ոճի, վճարման ռեկվիզիտների և Telegram-ի կարգավորում */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[16px] font-bold text-[#FAF6EE]">
                        <Palette className="h-5 w-5 text-[#E8BA6B]" />
                        <span>Հրավիրատոմսի ոճը</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSettingsDrawer((v) => !v)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-[#0B0D14] px-4 text-[15px] font-semibold text-[#D8DCE6] hover:border-[#E8BA6B] cursor-pointer"
                      >
                        <CreditCard className="h-4 w-4 text-[#E8BA6B]" />
                        <span>
                          {showSettingsDrawer
                            ? "Թաքցնել վճարման տվյալները"
                            : "Վճարման տվյալներ և Telegram"}
                        </span>
                      </button>
                    </div>

                    {/* 3 ոճային տարբերակների 1-click փոխիչ */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {EVENT_THEME_LIST.map((t) => {
                        const selected =
                          (activeEvent.theme_preset || "classic_aristocratic") ===
                          t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            disabled={savingSettings}
                            onClick={() => handleUpdateEventTheme(t.id)}
                            className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition cursor-pointer ${
                              selected
                                ? "border-[#E8BA6B] bg-[#DBA354]/[0.14]"
                                : "border-white/10 bg-[#0B0D14]/80 hover:border-[#DBA354]/60"
                            }`}
                          >
                            <span
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 text-[14px] font-bold"
                              style={{
                                backgroundColor: t.swatchBg,
                                borderColor: t.swatchAccent,
                                color: t.swatchText,
                              }}
                            >
                              Աա
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[15px] font-bold text-[#FAF6EE]">
                                {t.name}
                              </p>
                              <p className="truncate text-[12px] text-[#98A0B3]">
                                {selected ? "Ակտիվ ոճ" : "Ընտրել"}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {showSettingsDrawer && (
                      <form
                        onSubmit={handleSavePaymentAndTelegram}
                        className="rounded-2xl border border-[#DBA354]/30 bg-[#0B0D14]/85 p-4 sm:p-5 space-y-4 animate-fade-up"
                      >
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <label className="block text-[15px] font-semibold text-[#D8DCE6]">
                              Վճարման տվյալներ (Idram կամ բանկային քարտ)
                            </label>
                            <textarea
                              rows={3}
                              value={editPaymentDetails}
                              onChange={(e) =>
                                setEditPaymentDetails(e.target.value)
                              }
                              placeholder="Օրինակ՝ Իդրամ՝ 104829510 կամ քարտի համարը և ստացողի անունը"
                              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#10131C] p-3 text-[16px] text-[#FAF6EE] placeholder:text-[#6F778B] focus:border-[#E8BA6B] focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[15px] font-semibold text-[#D8DCE6]">
                              Ձեր Telegram-ը ծանուցումների համար
                            </label>
                            <input
                              type="text"
                              value={editTelegramTarget}
                              onChange={(e) =>
                                setEditTelegramTarget(e.target.value)
                              }
                              placeholder="Օրինակ՝ 512345678 կամ @anun"
                              className="mt-1.5 min-h-[52px] w-full rounded-xl border border-white/15 bg-[#10131C] px-3.5 text-[16px] text-[#FAF6EE] placeholder:text-[#6F778B] focus:border-[#E8BA6B] focus:outline-none"
                            />
                            <p className="mt-1.5 text-[13px] text-[#98A0B3]">
                              Թվային Chat ID նշելու դեպքում վճարման հաստատման
                              հաղորդագրությունն ուղարկվում է անմիջապես Ձեզ։
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="submit"
                            disabled={savingSettings}
                            className="btn-brand px-6 text-[16px] cursor-pointer"
                          >
                            {savingSettings
                              ? "Պահպանվում է..."
                              : "Պահպանել կարգավորումները"}
                          </button>
                          {settingsSavedMsg && (
                            <span className="text-[15px] font-semibold text-[#34D399]">
                              ✓ {settingsSavedMsg}
                            </span>
                          )}
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {/* ՆԵՐԴԻՐՆԵՐ */}
        <div
          className={`grid grid-cols-1 gap-2 rounded-2xl border border-[#DBA354]/20 bg-[#10131C]/90 p-2 ${
            workspaceMode === "organizer" ? "sm:grid-cols-4" : "sm:grid-cols-3"
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab("guests")}
            className={`flex min-h-[54px] items-center justify-center gap-2 rounded-xl px-4 text-[16px] font-bold transition-all duration-200 cursor-pointer ${
              activeTab === "guests"
                ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.6)]"
                : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
            }`}
          >
            <Users className="h-5 w-5" />
            <span>Հյուրեր</span>
            {liveStats.pendingPayments > 0 && (
              <span className="rounded-full bg-[#090A0E]/85 px-2 py-0.5 text-[12px] font-extrabold text-[#F3D192]">
                {liveStats.pendingPayments}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("tables")}
            className={`flex min-h-[54px] items-center justify-center gap-2 rounded-xl px-4 text-[16px] font-bold transition-all duration-200 cursor-pointer ${
              activeTab === "tables"
                ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.6)]"
                : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
            }`}
          >
            <TableProperties className="h-5 w-5" />
            <span>Սեղան և աթոռ</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("scanner")}
            className={`flex min-h-[54px] items-center justify-center gap-2 rounded-xl px-4 text-[16px] font-bold transition-all duration-200 cursor-pointer ${
              activeTab === "scanner"
                ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.6)]"
                : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
            }`}
          >
            <ScanLine className="h-5 w-5" />
            <span>Մուտքի ստուգում</span>
          </button>

          {workspaceMode === "organizer" && (
            <button
              type="button"
              onClick={() => setActiveTab("events")}
              className={`flex min-h-[54px] items-center justify-center gap-2 rounded-xl px-4 text-[16px] font-bold transition-all duration-200 cursor-pointer ${
                activeTab === "events"
                  ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.6)]"
                  : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
              }`}
            >
              <Calendar className="h-5 w-5" />
              <span>Իմ հրավերները ({events.length})</span>
            </button>
          )}
        </div>

        {/* ՆԵՐԴԻՐ 1 — ՀՅՈՒՐԵՐ ԵՎ ՆՍՏԵՑՄԱՆ ԲԱՇԽՈՒՄ (ՍԵՂԱՆ № + ԱԹՈՌ №) */}
        {activeTab === "guests" && activeEvent && (
          <div className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-[22px] font-bold text-[#FAF6EE]">
                Հյուրերի ցանկ ({activeBookings.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  disabled={activeBookings.length === 0}
                  className="btn-secondary-dark inline-flex items-center justify-center gap-2 px-5 text-[16px] disabled:opacity-45 cursor-pointer"
                >
                  <Printer className="h-5 w-5 text-[#E8BA6B]" />
                  <span>Տպել ցուցակը</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={activeBookings.length === 0}
                  className="btn-secondary-dark inline-flex items-center justify-center gap-2 px-5 text-[16px] disabled:opacity-45 cursor-pointer"
                >
                  <Download className="h-5 w-5 text-[#E8BA6B]" />
                  <span>Ներբեռնել ցուցակը (Excel)</span>
                </button>
              </div>
            </div>

            {/* Արագ ֆիլտր՝ Բոլորը / Տեղ նշանակված / Դեռ տեղ չունեցող */}
            {activeBookings.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DBA354]/20 bg-[#10131C]/90 p-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      {
                        id: "all",
                        label: "Բոլորը",
                        count: activeBookings.length,
                      },
                      {
                        id: "assigned",
                        label: "Տեղ նշանակված",
                        count: tableDistribution.assignedCount,
                      },
                      {
                        id: "unassigned",
                        label: "Դեռ տեղ չունեցող",
                        count: tableDistribution.unassigned.length,
                      },
                    ] as const
                  ).map((tab) => {
                    const active = seatingFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSeatingFilter(tab.id)}
                        className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-[15px] font-bold transition-all duration-200 cursor-pointer ${
                          active
                            ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.45),0_6px_16px_-6px_rgba(219,163,84,0.6)]"
                            : "border border-white/[0.08] bg-[#0B0D14]/80 text-[#C3C9D6] hover:border-[#DBA354]/50 hover:text-[#FAF6EE]"
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[12.5px] font-extrabold ${
                            active
                              ? "bg-[#090A0E]/80 text-[#F3D192]"
                              : "bg-white/[0.08] text-[#B8BECB]"
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="px-2 text-[13.5px] text-[#98A0B3]">
                  Սեղանի և աթոռի համարները երևում են միայն կաբինետում և մուտքի
                  սկաներում
                </p>
              </div>
            )}

            {/* Կրկնակի նստատեղի ստուգման զգուշացում */}
            {seatingError && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#EF4444]/50 bg-[#EF4444]/14 px-5 py-3.5 text-[15.5px] font-semibold text-[#FCA5A5] animate-fade-up">
                <span>{seatingError}</span>
                <button
                  type="button"
                  onClick={() => setSeatingError(null)}
                  className="rounded-lg p-1 text-[#FCA5A5] hover:bg-white/10 cursor-pointer"
                  aria-label="Փակել"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {activeBookings.length === 0 ? (
              <div className="obsidian-glass rounded-3xl p-10 text-center text-[18px] text-[#B8BECB]">
                Դեռ պատասխանած հյուրեր չկան։ Ուղարկեք հրավերի հղումը WhatsApp-ով
                կամ Telegram-ով։
              </div>
            ) : filteredGuestBookings.length === 0 ? (
              <div className="obsidian-glass rounded-3xl p-8 text-center text-[17px] text-[#B8BECB]">
                {seatingFilter === "unassigned"
                  ? "Հիանալի է — բոլոր մասնակիցներն արդեն ունեն նշանակված տեղ։"
                  : "Այս ֆիլտրով հյուրեր չեն գտնվել։"}
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredGuestBookings.map((booking) => {
                  const isBusy = savingBookingId === booking.id;
                  const isLockExpired =
                    booking.payment_status === "pending" &&
                    booking.locked_until &&
                    new Date(booking.locked_until).getTime() <= Date.now();
                  const occupiedSeats = getOccupiedSeatsMap(
                    booking.table_number,
                    booking.id
                  );
                  const maxSeatsCount = Math.max(
                    tableDistribution.seatsPerTable,
                    Number(booking.seat_number) || 0,
                    12
                  );

                  return (
                    <article
                      key={booking.id}
                      className="obsidian-glass rounded-3xl p-5 space-y-3.5"
                    >
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[20px] font-bold text-[#FAF6EE] break-words">
                              {booking.guest_name}
                            </h3>
                            <span className="rounded-lg bg-white/[0.08] px-2.5 py-0.5 text-[14px] font-bold text-[#E8BA6B]">
                              #{booking.order_code}
                            </span>
                            <span className="rounded-lg bg-white/[0.08] px-2.5 py-0.5 text-[14px] font-semibold text-[#D4D8E2]">
                              {booking.guests_count} հյուր
                            </span>
                            {booking.table_number && (
                              <span className="rounded-lg border border-[#DBA354]/45 bg-[#DBA354]/14 px-2.5 py-0.5 text-[14px] font-bold text-[#F3D192]">
                                {booking.table_number}
                                {booking.seat_number
                                  ? ` • Աթոռ № ${booking.seat_number}`
                                  : ""}
                              </span>
                            )}
                          </div>
                          {booking.guest_contact && (
                            <p className="mt-1 text-[15px] text-[#98A0B3] break-words">
                              Կապ՝ {booking.guest_contact}
                              {booking.slot_label
                                ? ` • ${booking.slot_label}`
                                : ""}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {booking.rsvp_status === "declined" ? (
                            <span className="rounded-full bg-[#EF4444]/15 px-3.5 py-1 text-[14px] font-bold text-[#FCA5A5]">
                              Չի կարող գալ
                            </span>
                          ) : booking.pass_status === "used" ? (
                            <span className="rounded-full bg-[#10B981]/20 px-3.5 py-1 text-[14px] font-bold text-[#34D399]">
                              Ներկա է (QR սկանավորված)
                            </span>
                          ) : booking.payment_status === "rejected" ? (
                            <span className="rounded-full bg-[#EF4444]/15 px-3.5 py-1 text-[14px] font-bold text-[#FCA5A5]">
                              Մերժված է
                            </span>
                          ) : isLockExpired ? (
                            <span className="rounded-full bg-white/10 px-3.5 py-1 text-[14px] font-bold text-slate-300">
                              Ժամկետն ավարտվել է
                            </span>
                          ) : booking.payment_status === "pending" ? (
                            <span className="rounded-full bg-[#F59E0B]/20 px-3.5 py-1 text-[14px] font-bold text-[#FCD34D]">
                              Սպասում է հաստատման •{" "}
                              {formatAmd(booking.total_amount_amd)}
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#10B981]/15 px-3.5 py-1 text-[14px] font-bold text-[#34D399]">
                              Հաստատված է
                            </span>
                          )}
                        </div>
                      </div>

                      {booking.wish_text && (
                        <p className="rounded-2xl border border-[#DBA354]/22 bg-[#0B0D14]/80 p-3.5 text-[16px] italic text-[#D8DCE6]">
                          «{booking.wish_text}»
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
                        {booking.rsvp_status === "attending" ? (
                          <div className="flex flex-wrap items-center gap-2.5">
                            <select
                              disabled={isBusy}
                              value={booking.table_number || ""}
                              onChange={(e) => {
                                const nextTable = e.target.value || null;
                                const nextOccupied = getOccupiedSeatsMap(
                                  nextTable,
                                  booking.id
                                );
                                const keepSeat =
                                  nextTable &&
                                  booking.seat_number &&
                                  !nextOccupied.has(booking.seat_number)
                                    ? booking.seat_number
                                    : null;
                                handleBookingMutation(booking.id, {
                                  table_number: nextTable,
                                  seat_number: keepSeat,
                                });
                              }}
                              aria-label={`Սեղանի համար՝ ${booking.guest_name}`}
                              className="min-h-[48px] rounded-xl border border-[#DBA354]/40 bg-[#0B0D14] px-3.5 text-[15.5px] font-semibold text-[#FAF6EE] transition focus:border-[#E8BA6B] focus:outline-none"
                            >
                              <option value="">Սեղան № — ընտրել</option>
                              {tableDistribution.tables.map((t) => (
                                <option key={t.label} value={t.label}>
                                  {t.label} ({t.occupied}/{t.capacity} զբաղված)
                                </option>
                              ))}
                            </select>

                            <select
                              disabled={isBusy || !booking.table_number}
                              value={booking.seat_number || ""}
                              onChange={(e) =>
                                handleBookingMutation(booking.id, {
                                  table_number: booking.table_number,
                                  seat_number: e.target.value || null,
                                })
                              }
                              aria-label={`Աթոռի համար՝ ${booking.guest_name}`}
                              className="min-h-[48px] rounded-xl border border-[#DBA354]/40 bg-[#0B0D14] px-3.5 text-[15.5px] font-semibold text-[#FAF6EE] transition focus:border-[#E8BA6B] focus:outline-none disabled:opacity-45"
                            >
                              <option value="">
                                {booking.table_number
                                  ? "Աթոռ № — ընտրել"
                                  : "Նախ ընտրեք սեղանը"}
                              </option>
                              {booking.table_number &&
                                Array.from(
                                  { length: maxSeatsCount },
                                  (_, idx) => String(idx + 1)
                                ).map((seatStr) => {
                                  const takenBy = occupiedSeats.get(seatStr);
                                  return (
                                    <option
                                      key={seatStr}
                                      value={seatStr}
                                      disabled={Boolean(takenBy)}
                                    >
                                      {takenBy
                                        ? `Աթոռ № ${seatStr} (զբաղված՝ ${takenBy})`
                                        : `Աթոռ № ${seatStr}`}
                                    </option>
                                  );
                                })}
                            </select>

                            {seatingSavedId === booking.id && (
                              <span className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-[#34D399]">
                                <Check className="h-4 w-4" />
                                Պահպանված է
                              </span>
                            )}
                          </div>
                        ) : (
                          <span />
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          {booking.receipt_url && (
                            <button
                              type="button"
                              onClick={() =>
                                setReceiptModalUrl(booking.receipt_url)
                              }
                              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B0D13] px-3.5 text-[15px] font-semibold text-slate-200 hover:border-[#E89B54] cursor-pointer"
                            >
                              <FileImage className="h-4 w-4 text-[#E89B54]" />
                              <span>Կտրոն</span>
                            </button>
                          )}

                          {booking.payment_status === "pending" && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleBookingMutation(booking.id, {
                                    action: "approve",
                                  })
                                }
                                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#10B981] px-4 text-[15px] font-bold text-white hover:bg-[#059669] cursor-pointer"
                              >
                                <CheckCircle2 className="h-5 w-5" />
                                <span>Հաստատել</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleBookingMutation(booking.id, {
                                    action: "reject",
                                  })
                                }
                                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#EF4444] px-4 text-[15px] font-bold text-white hover:bg-[#DC2626] cursor-pointer"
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
                              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B0D13] px-3.5 text-[15px] font-semibold text-slate-200 transition hover:border-[#E8BA6B]"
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
          </div>
        )}

        {/* ՆԵՐԴԻՐ 2 — ՍԵՂԱՆՆԵՐԻ ԲԱՇԽՈՒՄ (ԶԲԱՂՎԱԾ / ԱԶԱՏ ՏԵՂԵՐԻ ՀԱՇՎԻՉՈՎ) */}
        {activeTab === "tables" && activeEvent && (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-[#121622] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-[22px] font-bold text-white">
                  Սեղանների բաշխում
                </h2>
                <p className="text-[15px] text-slate-300">
                  Տեսեք յուրաքանչյուր սեղանի զբաղված ու ազատ տեղերը և 1 հպումով
                  տեղավորեք հյուրերին։
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-[15px] font-semibold text-slate-200">
                  <span>Տեղեր մեկ սեղանում՝</span>
                  <select
                    disabled={savingTableCap}
                    value={tableDistribution.seatsPerTable}
                    onChange={(e) =>
                      handleUpdateTableCapacity(Number(e.target.value))
                    }
                    className="min-h-[46px] rounded-xl border border-white/15 bg-[#0B0D13] px-3 text-[16px] font-bold text-[#E89B54]"
                  >
                    {[4, 6, 8, 10, 12, 14, 16, 20].map((n) => (
                      <option key={n} value={n}>
                        {n} տեղ
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() => setTableCount((c) => c + 1)}
                  className="min-h-[46px] rounded-xl border border-[#E89B54]/50 bg-[#E89B54]/12 px-4 text-[15px] font-bold text-[#F5B971] hover:bg-[#E89B54]/20 cursor-pointer"
                >
                  + Ավելացնել սեղան
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  disabled={activeBookings.length === 0}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/15 bg-[#0B0D13] px-4 text-[15px] font-bold text-white hover:border-[#E89B54] disabled:opacity-45 cursor-pointer"
                >
                  <Printer className="h-4 w-4 text-[#E89B54]" />
                  <span>Տպել ըստ սեղանների</span>
                </button>
              </div>
            </div>

            {/* Կրկնակի նստատեղի ստուգման զգուշացում նաև Սեղանների բաշխում բաժնում */}
            {seatingError && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#EF4444]/50 bg-[#EF4444]/14 px-5 py-3.5 text-[15.5px] font-semibold text-[#FCA5A5] animate-fade-up">
                <span>{seatingError}</span>
                <button
                  type="button"
                  onClick={() => setSeatingError(null)}
                  className="rounded-lg p-1 text-[#FCA5A5] hover:bg-white/10 cursor-pointer"
                  aria-label="Փակել"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Չնշանակված հյուրեր՝ Սեղան № + Աթոռ № ընտրիչներով */}
            {tableDistribution.unassigned.length > 0 && (
              <div className="rounded-3xl border border-[#DBA354]/40 bg-[#DBA354]/[0.07] p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[19px] font-bold text-[#F3D192]">
                    Սեղան չունեցող հյուրեր ({tableDistribution.unassigned.length})
                  </h3>
                  <p className="text-[13.5px] text-[#B8BECB]">
                    Ընտրեք սեղանը և աթոռի համարը, կամ նստեցրեք անմիջապես ներքևի
                    սեղանների ազատ աթոռներում
                  </p>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {tableDistribution.unassigned.map((b) => {
                    const draftTable = unassignedDraftTable[b.id] || "";
                    const draftOccupied = getOccupiedSeatsMap(draftTable, b.id);
                    const seatsLimit = tableDistribution.seatsPerTable;
                    return (
                      <div
                        key={b.id}
                        className="flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-[#10131C]/95 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-[17px] font-bold text-[#FAF6EE]">
                            {b.guest_name}
                          </p>
                          <span className="shrink-0 rounded-md bg-white/[0.06] px-2 py-0.5 text-[13px] font-semibold text-[#E8BA6B]">
                            #{b.order_code}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <select
                            disabled={savingBookingId === b.id}
                            value={draftTable}
                            onChange={(e) => {
                              const nextTable = e.target.value;
                              setUnassignedDraftTable((prev) => ({
                                ...prev,
                                [b.id]: nextTable,
                              }));
                            }}
                            aria-label={`Սեղան՝ ${b.guest_name}`}
                            className="min-h-[44px] w-full rounded-xl border border-[#DBA354]/45 bg-[#08090D] px-3 text-[14.5px] font-semibold text-[#FAF6EE] focus:border-[#E8BA6B] focus:outline-none"
                          >
                            <option value="">Սեղան №...</option>
                            {tableDistribution.tables.map((t) => (
                              <option key={t.label} value={t.label}>
                                {t.label} ({t.free} ազատ)
                              </option>
                            ))}
                          </select>

                          <select
                            disabled={savingBookingId === b.id || !draftTable}
                            value=""
                            onChange={(e) => {
                              const chosenSeat = e.target.value;
                              if (!draftTable || !chosenSeat) return;
                              handleBookingMutation(b.id, {
                                table_number: draftTable,
                                seat_number: chosenSeat,
                              });
                              setUnassignedDraftTable((prev) => {
                                const next = { ...prev };
                                delete next[b.id];
                                return next;
                              });
                            }}
                            aria-label={`Աթոռ՝ ${b.guest_name}`}
                            className={`min-h-[44px] w-full rounded-xl border px-3 text-[14.5px] font-semibold transition focus:outline-none disabled:opacity-45 ${
                              draftTable
                                ? "border-[#E8BA6B] bg-[#DBA354]/14 text-[#F3D192]"
                                : "border-white/15 bg-[#08090D] text-[#98A0B3]"
                            }`}
                          >
                            <option value="">
                              {draftTable ? "Ընտրել աթոռ №..." : "Աթոռ №..."}
                            </option>
                            {draftTable &&
                              Array.from(
                                { length: seatsLimit },
                                (_, idx) => String(idx + 1)
                              ).map((seatStr) => {
                                const takenBy = draftOccupied.get(seatStr);
                                return (
                                  <option
                                    key={seatStr}
                                    value={seatStr}
                                    disabled={Boolean(takenBy)}
                                  >
                                    {takenBy
                                      ? `Աթոռ ${seatStr} — զբաղված (${takenBy})`
                                      : `Աթոռ ${seatStr} — Ազատ`}
                                  </option>
                                );
                              })}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Սեղանների քարտեր՝ կոնկրետ աթոռների սլոթերով (Աթոռ 1 — Ազատ, Աթոռ 2 — Lika...) */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {tableDistribution.tables.map((table) => {
                const fillPercent = Math.min(
                  100,
                  Math.round((table.occupied / table.capacity) * 100)
                );

                // Հյուրերի քարտեզ ըստ աթոռի համարի և աթոռ չունեցող հյուրեր տվյալ սեղանում
                const seatToGuest = new Map<string, AdminBookingView>();
                const noSeatGuests: AdminBookingView[] = [];
                for (const g of table.guests) {
                  const s = g.seat_number?.trim();
                  if (s && !seatToGuest.has(s)) {
                    seatToGuest.set(s, g);
                  } else {
                    noSeatGuests.push(g);
                  }
                }

                const highestAssignedSeat = Math.max(
                  table.capacity,
                  ...Array.from(seatToGuest.keys()).map((k) => Number(k) || 0)
                );
                const chairNumbers = Array.from(
                  { length: highestAssignedSeat },
                  (_, i) => String(i + 1)
                );

                // Ազատ աթոռների վրա արագ նստեցման թեկնածուներ (սեղան չունեցողներ + այս սեղանում աթոռ չունեցողներ)
                const seatableCandidates = [
                  ...noSeatGuests,
                  ...tableDistribution.unassigned,
                ];

                return (
                  <div
                    key={table.label}
                    className={`rounded-3xl border p-5 space-y-4 ${
                      table.overfilled
                        ? "border-[#EF4444]/60 bg-[#EF4444]/10"
                        : "obsidian-glass"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[20px] font-extrabold text-[#ECC074]">
                        {table.label}
                      </h3>
                      <span
                        className={`rounded-full px-3 py-1 text-[13px] font-bold ${
                          table.overfilled
                            ? "bg-[#EF4444]/25 text-[#FCA5A5]"
                            : table.free === 0
                            ? "bg-[#DBA354]/20 text-[#F3D192]"
                            : "bg-[#10B981]/15 text-[#5EEAD4]"
                        }`}
                      >
                        {table.overfilled
                          ? `Գերազանցված (+${table.occupied - table.capacity})`
                          : `${table.free} ազատ տեղ`}
                      </span>
                    </div>

                    {/* Զբաղված / Ընդհանուր պրոգրես գիծ */}
                    <div>
                      <div className="flex justify-between text-[13.5px] font-semibold text-[#B8BECB]">
                        <span>Զբաղված՝ {table.occupied}</span>
                        <span>Տարողություն՝ {table.capacity}</span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#08090D]">
                        <div
                          className={`h-full rounded-full transition-all ${
                            table.overfilled
                              ? "bg-[#EF4444]"
                              : fillPercent >= 90
                              ? "bg-[#DBA354]"
                              : "bg-[#10B981]"
                          }`}
                          style={{ width: `${fillPercent}%` }}
                        />
                      </div>
                    </div>

                    {/* Եթե այս սեղանում կան հյուրեր, որոնց աթոռի համարը դեռ ընտրված չէ */}
                    {noSeatGuests.length > 0 && (
                      <div className="space-y-2 rounded-2xl border border-[#DBA354]/40 bg-[#DBA354]/[0.1] p-3">
                        <p className="text-[12.5px] font-bold uppercase tracking-wider text-[#F3D192]">
                          Աթոռ ընտրված չէ ({noSeatGuests.length})
                        </p>
                        {noSeatGuests.map((g) => (
                          <div
                            key={g.id}
                            className="flex items-center justify-between gap-2 rounded-xl bg-[#08090D]/80 px-3 py-2 text-[14.5px]"
                          >
                            <span className="truncate font-bold text-[#FAF6EE]">
                              {g.guest_name}
                            </span>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <select
                                disabled={savingBookingId === g.id}
                                value=""
                                onChange={(e) => {
                                  if (!e.target.value) return;
                                  handleBookingMutation(g.id, {
                                    table_number: table.label,
                                    seat_number: e.target.value,
                                  });
                                }}
                                aria-label={`Աթոռ՝ ${g.guest_name}`}
                                className="min-h-[36px] rounded-lg border border-[#E8BA6B]/60 bg-[#10131C] px-2 text-[13px] font-bold text-[#F3D192] focus:outline-none"
                              >
                                <option value="">Աթոռ №...</option>
                                {chairNumbers.map((seatStr) => {
                                  const taken = seatToGuest.get(seatStr);
                                  return (
                                    <option
                                      key={seatStr}
                                      value={seatStr}
                                      disabled={Boolean(taken)}
                                    >
                                      {taken
                                        ? `Աթոռ ${seatStr} (${taken.guest_name})`
                                        : `Աթոռ ${seatStr}`}
                                    </option>
                                  );
                                })}
                              </select>
                              <button
                                type="button"
                                disabled={savingBookingId === g.id}
                                onClick={() =>
                                  handleBookingMutation(g.id, {
                                    table_number: null,
                                    seat_number: null,
                                  })
                                }
                                className="rounded-lg p-1 text-[#98A0B3] hover:bg-white/10 hover:text-[#EF4444] cursor-pointer"
                                title="Հանել սեղանից"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Կոնկրետ աթոռների սլոթեր՝ Աթոռ 1 — Ազատ, Աթոռ 2 — Lika ... */}
                    <ul className="space-y-1.5">
                      {chairNumbers.map((seatStr) => {
                        const occupant = seatToGuest.get(seatStr);
                        if (occupant) {
                          return (
                            <li
                              key={seatStr}
                              className="flex items-center justify-between gap-2 rounded-xl border border-[#DBA354]/30 bg-[#0B0D14]/90 px-3 py-2 text-[14.5px]"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <span className="shrink-0 rounded-md border border-[#DBA354]/45 bg-[#DBA354]/15 px-2 py-0.5 text-[12.5px] font-extrabold text-[#F3D192]">
                                  Աթոռ {seatStr}
                                </span>
                                <span className="truncate font-bold text-[#FAF6EE]">
                                  {occupant.guest_name}
                                </span>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <select
                                  disabled={savingBookingId === occupant.id}
                                  value={seatStr}
                                  onChange={(e) => {
                                    const nextSeat = e.target.value;
                                    if (!nextSeat || nextSeat === seatStr) return;
                                    handleBookingMutation(occupant.id, {
                                      table_number: table.label,
                                      seat_number: nextSeat,
                                    });
                                  }}
                                  aria-label={`Փոխել աթոռը՝ ${occupant.guest_name}`}
                                  title="Տեղափոխել այլ աթոռի"
                                  className="min-h-[32px] rounded-lg border border-white/12 bg-[#10131C] px-1.5 text-[12.5px] font-semibold text-[#C5CBD8] focus:border-[#E8BA6B] focus:outline-none"
                                >
                                  {chairNumbers.map((optSeat) => {
                                    const takenBy = seatToGuest.get(optSeat);
                                    const isSelf = optSeat === seatStr;
                                    return (
                                      <option
                                        key={optSeat}
                                        value={optSeat}
                                        disabled={!isSelf && Boolean(takenBy)}
                                      >
                                        {isSelf
                                          ? `№ ${optSeat}`
                                          : takenBy
                                          ? `№ ${optSeat} (${takenBy.guest_name})`
                                          : `→ Աթոռ ${optSeat}`}
                                      </option>
                                    );
                                  })}
                                </select>
                                <button
                                  type="button"
                                  disabled={savingBookingId === occupant.id}
                                  onClick={() =>
                                    handleBookingMutation(occupant.id, {
                                      table_number: null,
                                      seat_number: null,
                                    })
                                  }
                                  className="rounded-lg p-1 text-[#98A0B3] hover:bg-white/10 hover:text-[#EF4444] cursor-pointer"
                                  title="Ազատել աթոռը"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            </li>
                          );
                        }

                        // Ազատ աթոռի սլոթ
                        return (
                          <li
                            key={seatStr}
                            className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-white/[0.1] bg-[#08090D]/55 px-3 py-1.5 text-[14px]"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="shrink-0 rounded-md bg-white/[0.06] px-2 py-0.5 text-[12.5px] font-semibold text-[#98A0B3]">
                                Աթոռ {seatStr}
                              </span>
                              <span className="text-[13.5px] font-medium text-[#6F778B]">
                                Ազատ
                              </span>
                            </div>

                            {seatableCandidates.length > 0 && (
                              <select
                                value=""
                                onChange={(e) => {
                                  const guestId = e.target.value;
                                  if (!guestId) return;
                                  handleBookingMutation(guestId, {
                                    table_number: table.label,
                                    seat_number: seatStr,
                                  });
                                }}
                                aria-label={`Նստեցնել ${table.label}, Աթոռ ${seatStr}`}
                                className="max-w-[165px] min-h-[32px] rounded-lg border border-[#DBA354]/30 bg-[#10131C] px-2 text-[12.5px] font-semibold text-[#E8BA6B] focus:border-[#E8BA6B] focus:outline-none"
                              >
                                <option value="">+ Նստեցնել...</option>
                                {seatableCandidates.map((cand) => (
                                  <option key={cand.id} value={cand.id}>
                                    {cand.guest_name}
                                  </option>
                                ))}
                              </select>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ՆԵՐԴԻՐ 3 — ՄՈՒՏՔԻ QR ՍԿԱՆԵՐ (ԿԱՊՎԱԾ ՄԻԱՅՆ ԱՅՍ ՄԻՋՈՑԱՌՄԱՆ ՀԵՏ) */}
        {activeTab === "scanner" && activeEvent && (
          <QrScannerPanel
            eventId={activeEvent.id}
            eventTitle={activeEvent.title}
            manageToken={manageToken}
            onCheckedIn={refreshWorkspace}
          />
        )}

        {/* ՆԵՐԴԻՐ 4 — ԻՄ ԻՐԱԴԱՐՁՈՒԹՅՈՒՆՆԵՐԸ (/organizer) */}
        {activeTab === "events" && workspaceMode === "organizer" && (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-[22px] font-bold text-white">
                Իմ իրադարձությունները ({events.length})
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
                    Ստեղծելուց անմիջապես հետո կստանաք հյուրերի հղումը և գաղտնի
                    կառավարման հղումը։
                  </p>
                </div>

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

                {/* Թեմատիկ ոճի ընտրություն (3 արիստոկրատական տարբերակ) */}
                <div className="space-y-2.5">
                  <label className="flex items-center gap-2 text-[16px] font-bold text-[#E8EAF0]">
                    <Palette className="h-5 w-5 text-[#E8BA6B]" />
                    <span>Հրավիրատոմսի թեմատիկ ոճը</span>
                  </label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {EVENT_THEME_LIST.map((t) => {
                      const active = themePresetDraft === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setThemePresetDraft(t.id)}
                          className={`flex flex-col gap-2 rounded-2xl border-2 p-4 text-left transition-all duration-200 cursor-pointer ${
                            active
                              ? "border-[#E8BA6B] bg-[#DBA354]/[0.14] shadow-[inset_0_1px_0_rgba(243,209,146,0.2)]"
                              : "border-white/15 bg-[#0B0D14]/85 hover:border-[#DBA354]/55"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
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
                          </div>
                          <p className="text-[13px] leading-snug text-slate-400">
                            {t.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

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

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[15px] font-semibold text-slate-200">
                        Ընդհանուր տեղեր
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={5000}
                        value={totalCapacity}
                        onChange={(e) =>
                          setTotalCapacity(Number(e.target.value))
                        }
                        className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-3 text-[18px] text-white focus:border-[#E89B54] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[15px] font-semibold text-slate-200">
                        Տեղեր / սեղան
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={tableCapacityDraft}
                        onChange={(e) =>
                          setTableCapacityDraft(Number(e.target.value))
                        }
                        className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-3 text-[18px] text-white focus:border-[#E89B54] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[16px] font-semibold text-slate-200">
                      Վայրը / Հասցեն
                    </label>
                    <input
                      type="text"
                      required
                      value={locationName}
                      onChange={(e) => setLocationName(e.target.value)}
                      placeholder="Օրինակ՝ Դվին Հոլլ, Պարոնյան 40, Երևան"
                      className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[18px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
                    />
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

                {newMode === "invitation" && (
                  <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0B0D13]/70 p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-[17px] font-bold text-white">
                        Օրվա ժամանակացույց (Եկեղեցի, Սրահ)
                      </p>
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

                {newMode === "ticket_slot" && (
                  <div className="space-y-5 rounded-2xl border border-white/10 bg-[#0B0D13]/70 p-4 sm:p-5">
                    <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#121622] px-4 py-3 text-[15px] text-slate-300">
                      <Lock className="h-4 w-4 shrink-0 text-[#E89B54]" />
                      <span>
                        Միջոցառումը բացվում է միայն Ձեր կիսված եզակի հղումով և
                        չի ցուցադրվում հարթակի գլխավոր էջում։
                      </span>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-[16px] font-semibold text-slate-200">
                          Մասնակցության արժեք (֏, 0 = անվճար)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={priceAmd}
                          onChange={(e) => setPriceAmd(Number(e.target.value))}
                          className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#121622] px-4 text-[18px] text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[16px] font-semibold text-slate-200">
                          Սպասարկման վճար (֏)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={100}
                          value={serviceFeeAmd}
                          onChange={(e) =>
                            setServiceFeeAmd(Number(e.target.value))
                          }
                          className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#121622] px-4 text-[18px] text-white"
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
                          className="mt-1.5 w-full rounded-2xl border border-white/15 bg-[#121622] p-3.5 text-[17px] text-white placeholder:text-slate-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[16px] font-semibold text-slate-200">
                          Կազմակերպչի Telegram (Chat ID կամ @username՝ վճարման
                          ծանուցումների համար)
                        </label>
                        <input
                          type="text"
                          value={organizerTelegramDraft}
                          onChange={(e) =>
                            setOrganizerTelegramDraft(e.target.value)
                          }
                          placeholder="Օրինակ՝ 512345678 կամ @organizator"
                          className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#121622] px-4 text-[17px] text-white placeholder:text-slate-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-3 border-t border-white/10 pt-4">
                      <div className="flex items-center justify-between">
                        <p className="text-[17px] font-bold text-white">
                          Ժամային սլոթեր (ըստ անհրաժեշտության)
                        </p>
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
                            type="number"
                            min={1}
                            value={slot.capacity}
                            onChange={(e) => {
                              const next = [...slotDrafts];
                              next[idx] = {
                                ...next[idx],
                                capacity: Number(e.target.value),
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

                <div className="flex flex-wrap gap-3">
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
                  {events.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(false)}
                      className="btn-secondary-dark px-6 cursor-pointer"
                    >
                      Չեղարկել
                    </button>
                  )}
                </div>
              </form>
            )}

            {/* Կազմակերպչի սեփական իրադարձությունների քարտերը */}
            <div className="grid gap-5 md:grid-cols-2">
              {events.map((ev) => {
                const isSelected = ev.id === activeEvent?.id;
                return (
                  <article
                    key={ev.id}
                    className={`flex flex-col justify-between rounded-3xl border p-6 transition ${
                      isSelected
                        ? "border-[#E89B54] bg-[#161B2B]"
                        : "border-white/10 bg-[#121622]"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full border border-[#E89B54]/45 bg-[#E89B54]/12 px-3 py-1 text-[13px] font-semibold text-[#F5B971]">
                          {ev.mode === "invitation"
                            ? "Հրավիրատոմս"
                            : "Միջոցառում / Սլոթ"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-slate-300">
                          {ev.is_public ? (
                            <>
                              <Globe className="h-3.5 w-3.5 text-[#34D399]" />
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

                      <p className="flex items-center gap-2 text-[15px] text-slate-300">
                        <MapPin className="h-4 w-4 text-[#E89B54]" />
                        {ev.location_name}
                      </p>

                      <p className="text-[15px] text-slate-300">
                        Ամրագրված՝ <strong>{ev.reserved_count}</strong> /{" "}
                        {ev.total_capacity}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveEventId(ev.id);
                          setActiveTab("guests");
                        }}
                        className="btn-brand flex-1 px-4 text-[16px] cursor-pointer"
                      >
                        Կառավարել
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            `${getOrigin()}/manage/${ev.manage_token}`,
                            `mng-${ev.id}`
                          )
                        }
                        className="btn-secondary-dark inline-flex items-center gap-1.5 px-3.5 text-[15px] cursor-pointer"
                        title="Պատճենել գաղտնի կառավարման հղումը"
                      >
                        {copiedKey === `mng-${ev.id}` ? (
                          <Check className="h-4 w-4 text-[#10B981]" />
                        ) : (
                          <Link2 className="h-4 w-4 text-[#E89B54]" />
                        )}
                        <span>Գաղտնի հղում</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev.id)}
                        className="flex min-h-[52px] w-12 items-center justify-center rounded-2xl border border-white/10 bg-[#0B0D13] text-slate-400 hover:border-[#EF4444]/60 hover:text-[#EF4444] cursor-pointer"
                        title="Հեռացնել"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        <div className="pt-8">
          <HexoraSignatureBar compact />
        </div>
      </main>
    </div>

    {/* ՏՊԱԳՐՈՒԹՅԱՆ ՄԱՔՈՒՐ ՑՈՒՑԱԿ՝ ԸՍՏ ՍԵՂԱՆՆԵՐԻ (երևում է միայն window.print() ժամանակ) */}
    {activeEvent && (
      <section className="print-only-sheet p-2 text-black">
        <div className="border-b-2 border-black pb-3 mb-5">
          <p className="text-[12px] uppercase tracking-widest text-gray-600">
            HEXORA PORTAL • Հյուրերի և սեղանների ցուցակ
          </p>
          <h1 className="text-[24px] font-bold mt-1">{activeEvent.title}</h1>
          <p className="text-[14px] mt-1">
            {formatArmenianDate(activeEvent.event_date)} •{" "}
            {formatArmenianTime(activeEvent.event_date)} •{" "}
            {activeEvent.location_name}
          </p>
          <p className="text-[13px] mt-1 font-semibold">
            Հաստատված հյուրեր՝ {liveStats.confirmedGuests} | Փաստացի ներկա՝{" "}
            {liveStats.checkedInGuests} | Ազատ տեղեր՝ {liveStats.remainingSeats}
          </p>
        </div>

        <div className="space-y-5">
          {tableDistribution.tables
            .filter((t) => t.guests.length > 0)
            .map((table) => (
              <div
                key={table.label}
                className="print-table-block border border-gray-400 rounded-lg p-3"
              >
                <div className="flex items-center justify-between border-b border-gray-300 pb-1.5 mb-2">
                  <h2 className="text-[16px] font-bold">{table.label}</h2>
                  <span className="text-[13px] font-semibold">
                    Զբաղված՝ {table.occupied} / {table.capacity}
                  </span>
                </div>
                <table className="w-full text-left text-[13px] border-collapse">
                  <thead>
                    <tr className="border-b border-gray-300">
                      <th className="py-1 w-8">✓</th>
                      <th className="py-1 w-20">Աթոռ</th>
                      <th className="py-1">Հյուրի անունը</th>
                      <th className="py-1 w-24">Կոդ</th>
                      <th className="py-1">Կապ / Սլոթ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {table.guests.map((g) => (
                      <tr key={g.id} className="border-b border-gray-200">
                        <td className="py-1.5 font-bold">
                          {g.pass_status === "used" ? "☑" : "☐"}
                        </td>
                        <td className="py-1.5 font-bold">
                          {g.seat_number ? `№ ${g.seat_number}` : "—"}
                        </td>
                        <td className="py-1.5 font-semibold">{g.guest_name}</td>
                        <td className="py-1.5">#{g.order_code}</td>
                        <td className="py-1.5">
                          {[g.guest_contact, g.slot_label]
                            .filter(Boolean)
                            .join(" • ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}

          {tableDistribution.unassigned.length > 0 && (
            <div className="print-table-block border border-gray-400 rounded-lg p-3">
              <div className="flex items-center justify-between border-b border-gray-300 pb-1.5 mb-2">
                <h2 className="text-[16px] font-bold">
                  Սեղան չունեցող հյուրեր ({tableDistribution.unassigned.length})
                </h2>
              </div>
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="border-b border-gray-300">
                    <th className="py-1 w-8">✓</th>
                    <th className="py-1">Հյուրի անունը</th>
                    <th className="py-1 w-16">Քանակ</th>
                    <th className="py-1 w-24">Կոդ</th>
                    <th className="py-1">Կապ / Սլոթ</th>
                  </tr>
                </thead>
                <tbody>
                  {tableDistribution.unassigned.map((g) => (
                    <tr key={g.id} className="border-b border-gray-200">
                      <td className="py-1.5 font-bold">
                        {g.pass_status === "used" ? "☑" : "☐"}
                      </td>
                      <td className="py-1.5 font-semibold">{g.guest_name}</td>
                      <td className="py-1.5">{g.guests_count}</td>
                      <td className="py-1.5">#{g.order_code}</td>
                      <td className="py-1.5">
                        {[g.guest_contact, g.slot_label]
                          .filter(Boolean)
                          .join(" • ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mt-6 border-t border-gray-300 pt-2 text-center text-[11px] text-gray-600">
          HEXORA PORTAL — Հրավեր ու անցագիր • Ստեղծված է HEXORA-ի կողմից • Հայաստան
        </p>
      </section>
    )}
    </>
  );
}
