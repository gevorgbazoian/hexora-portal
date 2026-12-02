"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileImage,
  Globe,
  KeyRound,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Palette,
  Phone,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Save,
  ScanLine,
  Search,
  Send,
  ShieldAlert,
  Shirt,
  Sparkles,
  TableProperties,
  Ticket,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { InvitationPreviewCard } from "@/components/InvitationPreviewCard";
import { PhoneInputWithCountry } from "@/components/PhoneInputWithCountry";
import { QrScannerPanel } from "@/components/QrScannerPanel";
import { HexoraSignatureBar } from "@/components/SiteFooter";
import { VenueAutocompleteInput } from "@/components/VenueAutocompleteInput";
import {
  AdminBookingView,
  EventCategory,
  EventMode,
  EventThemePreset,
  EventWithAvailability,
  OrganizerTrack,
  PublicOrganizer,
  ScheduleItem,
  UserProfileParticipation,
} from "@/types/portal";
import {
  formatAmd,
  formatArmenianDate,
  formatArmenianTime,
} from "@/lib/format";
import { EVENT_THEME_LIST } from "@/lib/themes";
import {
  AGE_RESTRICTION_OPTIONS,
  getCategoriesForMode,
  getEventCategoryConfig,
  sanitizePositiveIntInput,
} from "@/lib/event-categories";
import { validateOrganizerContactInput } from "@/lib/contact-validation";

type WorkspaceTab = "overview" | "guests_tables" | "scanner";

const QUICK_TIME_PRESETS = [
  "14:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
];

const SAVED_MANAGE_LINKS_KEY = "hexora_saved_manage_links";
const EVENT_PASS_PREFIX = "hexora_event_pass_";

function readDevicePassCodes(): string[] {
  if (typeof window === "undefined") return [];
  const codes: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(EVENT_PASS_PREFIX)) continue;
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as { passCode?: string };
      if (parsed?.passCode) {
        codes.push(String(parsed.passCode).trim().toUpperCase());
      }
    }
  } catch {
    // ignore storage errors
  }
  return Array.from(new Set(codes));
}

function getUserInitials(name: string): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Օ";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

interface SavedManageLinkItem {
  id: string;
  title: string;
  slug: string;
  manage_token: string;
  manage_pin?: string;
}

interface SlotDraft {
  slot_label: string;
  capacityInput: string;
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
  initialParticipations = [],
  initialCreateParam = null,
  manageToken,
}: {
  workspaceMode: "organizer" | "manage_token";
  initialOrganizer: PublicOrganizer | null;
  initialEvents: EventWithAvailability[];
  initialBookings: AdminBookingView[];
  initialParticipations?: UserProfileParticipation[];
  initialCreateParam?: string | null;
  manageToken?: string;
}) {
  const initialCreateMode = parseCreateMode(initialCreateParam);

  // Միասնական Մուտքի / Գրանցման վիճակ
  // Միշտ սկսում ենք «Մուտք» ներդիրից, որ գրանցված օգտատիրոջը երբեք նորից չստիպի գրանցվել
  const [organizer, setOrganizer] = useState<PublicOrganizer | null>(
    initialOrganizer
  );
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [authName, setAuthName] = useState("");
  const [authContactMode, setAuthContactMode] = useState<"phone" | "email">("phone");
  const [authContact, setAuthContact] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authTrack] = useState<OrganizerTrack>(
    initialCreateMode === "ticket_slot"
      ? "events_slots"
      : "personal_celebrations"
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Միասնական պրոֆիլի բաժիններ (Իմ կազմակերպած առիթները / Իմ մասնակցությունները և QR)
  const [profileSection, setProfileSection] = useState<
    "organized" | "participations"
  >("organized");
  const [participations, setParticipations] = useState<
    UserProfileParticipation[]
  >(initialParticipations);
  const [devicePassCodes, setDevicePassCodes] = useState<string[]>([]);

  // Խմբագրել պրոֆիլը (Edit Profile + փոխել PIN)
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileEditName, setProfileEditName] = useState(
    initialOrganizer?.name || ""
  );
  const [profileEditContact, setProfileEditContact] = useState(
    initialOrganizer?.contact || ""
  );
  const [profileEditContactMode, setProfileEditContactMode] = useState<
    "phone" | "email"
  >(
    initialOrganizer?.contact?.includes("@") &&
      !initialOrganizer.contact.startsWith("@")
      ? "email"
      : "phone"
  );
  const [profileEditNewPin, setProfileEditNewPin] = useState("");
  const [profileEditConfirmPin, setProfileEditConfirmPin] = useState("");
  const [profileEditTelegram, setProfileEditTelegram] = useState(
    initialOrganizer?.telegram_target || ""
  );
  const [profileEditPayment, setProfileEditPayment] = useState(
    initialOrganizer?.default_payment_details || ""
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaveError, setProfileSaveError] = useState<string | null>(null);
  const [profileSaveSuccess, setProfileSaveSuccess] = useState<string | null>(
    null
  );

  // Այլ սարքից անցագրերի որոնում
  const [lookupOrderCode, setLookupOrderCode] = useState("");
  const [lookupContact, setLookupContact] = useState("");
  const [lookupName, setLookupName] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);

  // Իրադարձություններ և հյուրեր
  const [events, setEvents] = useState<EventWithAvailability[]>(initialEvents);
  const [bookings, setBookings] = useState<AdminBookingView[]>(initialBookings);
  const [activeEventId, setActiveEventId] = useState<string>(
    initialEvents[0]?.id || ""
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");
  const [guestsTablesView, setGuestsTablesView] = useState<"guests" | "tables">(
    "guests"
  );
  const createFormRef = useRef<HTMLFormElement | null>(null);
  const tablesBottomRef = useRef<HTMLDivElement | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  function scrollToPageBottom() {
    if (typeof window === "undefined") return;
    requestAnimationFrame(() => {
      setTimeout(() => {
        if (tablesBottomRef.current) {
          tablesBottomRef.current.scrollIntoView({
            behavior: "smooth",
            block: "end",
          });
        } else {
          window.scrollTo({
            top: document.documentElement.scrollHeight,
            behavior: "smooth",
          });
        }
      }, 90);
    });
  }

  function handleOpenTablesAndScrollBottom() {
    setActiveTab("guests_tables");
    setGuestsTablesView("tables");
    scrollToPageBottom();
  }

  async function persistEventSettings(updates: {
    tables_count?: number;
    table_names?: string[];
    remove_table_name?: string;
    table_capacity?: number;
    allow_multi_guest?: boolean;
    is_public?: boolean;
    cover_image_url?: string;
  }) {
    if (!activeEvent) return;
    if (workspaceMode === "manage_token" && manageToken) {
      await fetch(`/api/manage/${manageToken}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
    } else {
      await fetch(`/api/organizer/events/${activeEvent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
    }
    await refreshWorkspace();
  }

  function getNextTableLabel(existingNames: string[]): string {
    let maxNum = 0;
    for (const name of existingNames) {
      const m = name.match(/\d+/);
      if (m) {
        const n = Number(m[0]);
        if (n > maxNum) maxNum = n;
      }
    }
    let candidate = maxNum + 1;
    while (existingNames.includes(`Սեղան № ${candidate}`)) {
      candidate += 1;
    }
    return `Սեղան № ${candidate}`;
  }

  async function handleAddTableAndScrollBottom() {
    if (!activeEvent || savingTablesMeta) return;
    setSavingTablesMeta(true);
    try {
      const currentNames = tableDistribution.tables.map((t) => t.label);
      const nextNames = [...currentNames, getNextTableLabel(currentNames)];
      setTableCountInput(String(nextNames.length));
      await persistEventSettings({
        table_names: nextNames,
        tables_count: nextNames.length,
      });
      scrollToPageBottom();
    } finally {
      setSavingTablesMeta(false);
    }
  }

  async function handleApplyTablesCount(nextCount: number) {
    if (!activeEvent || savingTablesMeta) return;
    const clamped = Math.max(0, Math.min(100, Math.floor(nextCount)));
    setSavingTablesMeta(true);
    try {
      const currentNames = tableDistribution.tables.map((t) => t.label);
      let nextNames = [...currentNames];
      if (clamped > nextNames.length) {
        while (nextNames.length < clamped) {
          nextNames.push(getNextTableLabel(nextNames));
        }
      } else if (clamped < nextNames.length) {
        nextNames = nextNames.slice(0, clamped);
      }
      setTableCountInput(String(nextNames.length));
      await persistEventSettings({
        table_names: nextNames,
        tables_count: nextNames.length,
      });
    } finally {
      setSavingTablesMeta(false);
    }
  }

  async function handleConfirmDeleteTable() {
    if (!activeEvent || !deleteTableTarget || deletingTable) return;
    setDeletingTable(true);
    try {
      const currentNames = tableDistribution.tables.map((t) => t.label);
      const nextNames = currentNames.filter(
        (name) => name !== deleteTableTarget.label
      );
      setTableCountInput(String(nextNames.length));
      await persistEventSettings({
        remove_table_name: deleteTableTarget.label,
        table_names: nextNames,
        tables_count: nextNames.length,
      });
      setDeleteTableTarget(null);
    } finally {
      setDeletingTable(false);
    }
  }

  // Կիսվելու և անվանական հրավեր-հղման գործիքներ
  const [namedGuestInput, setNamedGuestInput] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [receiptModalUrl, setReceiptModalUrl] = useState<string | null>(null);

  // Սեղանների և աթոռների բաշխում + ֆիլտր
  const [tableCountInput, setTableCountInput] = useState<string>(
    String(
      initialEvents[0]?.table_names?.length ||
        initialEvents[0]?.tables_count ||
        Math.max(
          1,
          Math.ceil(
            (initialEvents[0]?.total_capacity || 80) /
              (initialEvents[0]?.table_capacity || 10)
          )
        )
    )
  );
  const [savingTablesMeta, setSavingTablesMeta] = useState(false);
  const [deleteTableTarget, setDeleteTableTarget] = useState<{
    label: string;
    guestsCount: number;
  } | null>(null);
  const [deletingTable, setDeletingTable] = useState(false);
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

  // Նոր իրադարձության ստեղծման 3-քայլանոց ձևաթուղթ (/organizer ռեժիմում)
  const defaultNewMode: EventMode =
    initialCreateMode ??
    (initialOrganizer?.branch_track === "events_slots"
      ? "ticket_slot"
      : "invitation");
  const [showCreateForm, setShowCreateForm] = useState<boolean>(
    workspaceMode === "organizer" &&
      (Boolean(initialCreateMode) || initialEvents.length === 0)
  );
  const [createStep, setCreateStep] = useState<1 | 2 | 3>(1);
  const [newMode, setNewMode] = useState<EventMode>(defaultNewMode);
  const [eventCategory, setEventCategory] = useState<EventCategory>(
    defaultNewMode === "invitation" ? "wedding" : "private_party"
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dressCode, setDressCode] = useState("");
  const [ageRestriction, setAgeRestriction] = useState(
    defaultNewMode === "ticket_slot" ? "18+" : ""
  );
  const [eventDatePart, setEventDatePart] = useState("");
  const [eventTimePart, setEventTimePart] = useState("18:00");
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [clientOrigin, setClientOrigin] = useState("");

  useEffect(() => {
    setNowMs(Date.now());
    setClientOrigin(window.location.origin);
    setEventDatePart((prev) => {
      if (prev) return prev;
      const d = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    });
  }, []);
  const eventDate = eventDatePart
    ? `${eventDatePart}T${eventTimePart || "18:00"}`
    : "";

  function scrollToCreateFormTop() {
    if (typeof window === "undefined") return;
    requestAnimationFrame(() => {
      setTimeout(() => {
        createFormRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 60);
    });
  }

  function goToCreateStep(step: 1 | 2 | 3) {
    setCreateError(null);
    setCreateStep(step);
    scrollToCreateFormTop();
  }

  function openCreateForm() {
    setActiveTab("overview");
    setCreateStep(1);
    setCreateError(null);
    setShowCreateForm(true);
    if (typeof window !== "undefined") {
      setTimeout(() => {
        createFormRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 120);
    }
  }
  const [locationName, setLocationName] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [tablesCountInput, setTablesCountInput] = useState("10");
  const [tableCapacityInput, setTableCapacityInput] = useState("10");
  const [totalCapacityInput, setTotalCapacityInput] = useState("100");
  const [allowMultiGuest, setAllowMultiGuest] = useState<boolean>(true);
  const [isPublicDraft, setIsPublicDraft] = useState<boolean>(false);
  const [coverImageUrlDraft, setCoverImageUrlDraft] = useState<string>("");
  const [uploadingCover, setUploadingCover] = useState<boolean>(false);
  const [coverUploadError, setCoverUploadError] = useState<string | null>(null);
  const [togglingPublic, setTogglingPublic] = useState<boolean>(false);

  async function handleCoverFileUpload(file: File | null) {
    if (!file) return;
    setCoverUploadError(null);
    if (file.size > 5 * 1024 * 1024) {
      setCoverUploadError("Նկարի չափը չպետք է գերազանցի 5 ՄԲ-ը։");
      return;
    }
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/events/cover", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setCoverUploadError(data.error || "Չհաջողվեց վերբեռնել նկարը։");
        return;
      }
      setCoverImageUrlDraft(String(data.url));
    } catch {
      setCoverUploadError("Կապի խնդիր։ Փորձեք կրկին։");
    } finally {
      setUploadingCover(false);
    }
  }
  const [priceAmdInput, setPriceAmdInput] = useState("");
  const [serviceFeeAmdInput, setServiceFeeAmdInput] = useState("");
  const [createFieldErrors, setCreateFieldErrors] = useState<
    Record<string, string>
  >({});
  const [themePresetDraft, setThemePresetDraft] = useState<EventThemePreset>(
    defaultNewMode === "invitation" ? "classic_aristocratic" : "evening_night"
  );
  const [paymentDetails, setPaymentDetails] = useState(
    initialOrganizer?.default_payment_details || ""
  );
  const [organizerTelegramDraft, setOrganizerTelegramDraft] = useState(
    initialOrganizer?.telegram_target || ""
  );
  const [scheduleDrafts, setScheduleDrafts] = useState<ScheduleItem[]>([
    { time: "14:30", title: "Պսակադրություն՝ Եկեղեցի", location: "" },
    { time: "17:30", title: "Հարսանեկան հանդիսություն՝ Սրահ", location: "" },
  ]);
  const [slotDrafts, setSlotDrafts] = useState<SlotDraft[]>([]);

  const selectedCategoryConfig = useMemo(
    () => getEventCategoryConfig(eventCategory, newMode),
    [eventCategory, newMode]
  );

  function applyCategorySelection(nextCatId: EventCategory, nextMode?: EventMode) {
    const targetMode = nextMode ?? newMode;
    const cfg = getEventCategoryConfig(nextCatId, targetMode);
    setNewMode(cfg.mode);
    setEventCategory(cfg.id);
    setThemePresetDraft(cfg.defaultTheme);
    setTablesCountInput(String(cfg.defaultTables));
    setTableCapacityInput(String(cfg.defaultSeatsPerTable));
    setTotalCapacityInput(String(cfg.defaultTables * cfg.defaultSeatsPerTable));
    setPriceAmdInput(cfg.defaultPriceAmd > 0 ? String(cfg.defaultPriceAmd) : "");
    setAgeRestriction(cfg.defaultAgeRestriction || "");
    setScheduleDrafts(cfg.defaultSchedule.map((s) => ({ ...s })));
  }

  function handleTablesCountChange(raw: string) {
    const clean = sanitizePositiveIntInput(raw, { allowZero: false, max: 500 });
    setTablesCountInput(clean);
    const t = Number(clean);
    const s = Number(tableCapacityInput);
    if (t > 0 && s > 0) {
      setTotalCapacityInput(String(t * s));
    }
  }

  function handleTableCapacityChange(raw: string) {
    const clean = sanitizePositiveIntInput(raw, { allowZero: false, max: 50 });
    setTableCapacityInput(clean);
    const t = Number(tablesCountInput);
    const s = Number(clean);
    if (t > 0 && s > 0) {
      setTotalCapacityInput(String(t * s));
    }
  }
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

  const syncParticipations = useCallback(async (codes: string[]) => {
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passCodes: codes }),
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.profile?.participations) {
          setParticipations(data.profile.participations);
        }
      }
    } catch {
      // ignore
    }
  }, []);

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

    const codes = readDevicePassCodes();
    setDevicePassCodes(codes);
    if (codes.length > 0 && workspaceMode === "organizer") {
      syncParticipations(codes);
    }
  }, [syncParticipations, workspaceMode]);

  function openProfileEdit() {
    if (!organizer) return;
    setProfileEditName(organizer.name || "");
    setProfileEditContact(organizer.contact || "");
    setProfileEditContactMode(
      organizer.contact?.includes("@") && !organizer.contact.startsWith("@")
        ? "email"
        : "phone"
    );
    setProfileEditNewPin("");
    setProfileEditConfirmPin("");
    setProfileEditTelegram(organizer.telegram_target || "");
    setProfileEditPayment(organizer.default_payment_details || "");
    setProfileSaveError(null);
    setProfileSaveSuccess(null);
    setIsEditingProfile(true);
  }

  async function handleSaveMyProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileSaveError(null);
    setProfileSaveSuccess(null);

    const trimmedName = profileEditName.trim();
    const trimmedContact = profileEditContact.trim();
    const trimmedNewPin = profileEditNewPin.trim();
    const trimmedConfirmPin = profileEditConfirmPin.trim();

    if (trimmedName.length < 2) {
      setProfileSaveError(
        "Խնդրում ենք մուտքագրել առնվազն 2 նիշից բաղկացած անուն-ազգանուն։"
      );
      return;
    }

    if (trimmedNewPin || trimmedConfirmPin) {
      if (!/^\d{4}$/.test(trimmedNewPin)) {
        setProfileSaveError(
          "Նոր PIN կոդը պետք է բաղկացած լինի ճիշտ 4 թվանշանից։"
        );
        return;
      }
      if (trimmedNewPin !== trimmedConfirmPin) {
        setProfileSaveError("Նոր PIN կոդերը չեն համընկնում։ Ստուգեք կրկին։");
        return;
      }
    }

    const allCodes = Array.from(
      new Set([
        ...devicePassCodes,
        ...participations.map((p) => p.pass_code.toUpperCase()),
      ])
    );

    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          contact: trimmedContact,
          new_pin: trimmedNewPin || undefined,
          telegram_target: profileEditTelegram.trim(),
          default_payment_details: profileEditPayment.trim(),
          passCodes: allCodes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileSaveError(
          data.error || "Չհաջողվեց պահպանել փոփոխությունները։"
        );
        return;
      }

      if (data.organizer) {
        setOrganizer(data.organizer);
        setEditTelegramTarget(data.organizer.telegram_target || "");
        setEditPaymentDetails(data.organizer.default_payment_details || "");
        try {
          if (typeof window !== "undefined") {
            window.localStorage.setItem(
              "hexora_guest_profile",
              JSON.stringify({
                guestName: data.organizer.name,
                guestContact: data.organizer.contact,
              })
            );
          }
        } catch {
          // ignore
        }
      }
      if (data.profile?.participations) {
        setParticipations(data.profile.participations);
      }

      setProfileEditNewPin("");
      setProfileEditConfirmPin("");
      setIsEditingProfile(false);
      setProfileSaveSuccess(
        trimmedNewPin
          ? "Ձեր տվյալները և 4-նիշ PIN կոդը հաջողությամբ թարմացվեցին (նաև հյուրերի ցանկում և ադմինում)։"
          : "Ձեր տվյալները հաջողությամբ թարմացվեցին (նաև հյուրերի ցանկում, QR անցագրերում և ադմինում)։"
      );
      await refreshWorkspace();
    } catch {
      setProfileSaveError("Կապի խնդիր։ Խնդրում ենք փորձել կրկին։");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleLookupMyPasses(e: React.FormEvent) {
    e.preventDefault();
    setLookupMessage(null);
    const hasOrder = lookupOrderCode.trim().length >= 4;
    const hasContactAndName =
      lookupContact.trim().length >= 5 && lookupName.trim().length >= 2;
    if (!hasOrder && !hasContactAndName) {
      setLookupMessage(
        "Մուտքագրեք կա՛մ անցագրի կոդը (օր․՝ HEX-2350), կա՛մ հեռախոսահամարը + անունը միասին։"
      );
      return;
    }

    setLookupLoading(true);
    try {
      const allCodes = Array.from(
        new Set([
          ...devicePassCodes,
          ...participations.map((p) => p.pass_code.toUpperCase()),
        ])
      );
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passCodes: allCodes,
          lookupOrderCode: lookupOrderCode.trim(),
          lookupContact: lookupContact.trim(),
          lookupName: lookupName.trim(),
        }),
      });
      const data = await res.json();
      const foundList = (data?.profile?.participations ||
        []) as UserProfileParticipation[];
      if (!res.ok || foundList.length === 0) {
        setLookupMessage(
          "Այս տվյալներով գրանցված անցագիր չի գտնվել։ Ստուգեք կոդը կամ տվյալները։"
        );
        return;
      }

      setParticipations(foundList);
      const nextCodes = Array.from(
        new Set([
          ...allCodes,
          ...foundList.map((p) => p.pass_code.toUpperCase()),
        ])
      );
      setDevicePassCodes(nextCodes);
      if (typeof window !== "undefined") {
        try {
          for (const p of foundList) {
            if (!p.event_slug) continue;
            window.localStorage.setItem(
              `${EVENT_PASS_PREFIX}${p.event_slug}`,
              JSON.stringify({
                passCode: p.pass_code,
                groupCode: p.order_code,
                guestName: p.guest_name,
                guestContact: p.guest_contact,
                wishText: p.wish_text,
              })
            );
          }
        } catch {
          // ignore
        }
      }
      setLookupMessage(`Գտնվեց ${foundList.length} մասնակցություն։`);
    } catch {
      setLookupMessage("Կապի խնդիր։ Խնդրում ենք փորձել կրկին։");
    } finally {
      setLookupLoading(false);
    }
  }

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
    applyCategorySelection(
      initialCreateMode === "invitation" ? "wedding" : "private_party",
      initialCreateMode
    );
    setCreateStep(1);
    setShowCreateForm(true);
    setActiveTab("overview");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCreateMode, workspaceMode]);

  // Սինխրոնացնում ենք վճարման, Telegram և սեղանների քանակի դաշտերը ակտիվ միջոցառումը փոխելիս
  useEffect(() => {
    if (!activeEvent) return;
    setEditPaymentDetails(
      activeEvent.payment_details || organizer?.default_payment_details || ""
    );
    setEditTelegramTarget(
      activeEvent.organizer_telegram || organizer?.telegram_target || ""
    );
    const actualTablesCount =
      activeEvent.table_names && activeEvent.table_names.length > 0
        ? activeEvent.table_names.length
        : activeEvent.tables_count !== undefined
        ? activeEvent.tables_count
        : Math.max(
            1,
            Math.ceil(
              (activeEvent.total_capacity || 80) /
                (activeEvent.table_capacity || 10)
            )
          );
    setTableCountInput(String(actualTablesCount));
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
      if (!b.locked_until || nowMs === null) return true;
      return new Date(b.locked_until).getTime() > nowMs;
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
  }, [activeBookings, activeEvent, nowMs]);

  // Սեղանների բաշխման հաշվարկ (զբաղված / ազատ տեղեր յուրաքանչյուր սեղանի համար)
  const tableDistribution = useMemo(() => {
    const seatsPerTable = activeEvent?.table_capacity || 10;
    const attendingActive = activeBookings.filter(
      (b) =>
        b.rsvp_status === "attending" &&
        b.payment_status !== "rejected" &&
        !(
          nowMs !== null &&
          b.payment_status === "pending" &&
          b.locked_until &&
          new Date(b.locked_until).getTime() <= nowMs
        )
    );

    const tableNamesSet = new Set<string>();
    const hasExplicitTableNames =
      Array.isArray(activeEvent?.table_names) &&
      activeEvent.table_names.length > 0;

    if (hasExplicitTableNames) {
      for (const name of activeEvent!.table_names!) {
        if (name.trim()) tableNamesSet.add(name.trim());
      }
    } else if (activeEvent) {
      const countFromEvent =
        activeEvent.tables_count !== undefined
          ? activeEvent.tables_count
          : Math.max(
              1,
              Math.ceil(
                (activeEvent.total_capacity || 80) /
                  (activeEvent.table_capacity || 10)
              )
            );
      for (let i = 1; i <= countFromEvent; i++) {
        tableNamesSet.add(`Սեղան № ${i}`);
      }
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
  }, [activeBookings, activeEvent, nowMs]);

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
        nowMs !== null &&
        b.payment_status === "pending" &&
        b.locked_until &&
        new Date(b.locked_until).getTime() <= nowMs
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
    return clientOrigin;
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

    if (authTab === "register" && authName.trim().length < 2) {
      setAuthError("Խնդրում ենք գրել Ձեր անուն-ազգանունը (առնվազն 2 նիշ)։");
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

    if (!authPassword.trim()) {
      setAuthError("Խնդրում ենք մուտքագրել 4-նիշ PIN կոդը (միայն թվանշաններ)։");
      return;
    }

    if (!/^\d{4}$/.test(authPassword)) {
      setAuthError(
        "PIN կոդը պետք է բաղկացած լինի ճիշտ 4 թվանշանից (օր․՝ 2580)։"
      );
      return;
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
      try {
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            "hexora_guest_profile",
            JSON.stringify({
              guestName: loggedInOrg.name,
              guestContact: loggedInOrg.contact,
            })
          );
        }
      } catch {
        // ignore storage errors
      }
      const targetMode: EventMode =
        initialCreateMode ??
        (loggedInOrg.branch_track === "events_slots"
          ? "ticket_slot"
          : "invitation");
      applyCategorySelection(
        targetMode === "invitation" ? "wedding" : "private_party",
        targetMode
      );
      setAuthPassword("");
      await Promise.all([refreshWorkspace(), syncParticipations(devicePassCodes)]);
      if (initialCreateMode) {
        setProfileSection("organized");
        setShowCreateForm(true);
        setActiveTab("overview");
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
    setIsEditingProfile(false);
    setProfileSaveSuccess(null);
    await syncParticipations(devicePassCodes);
  }

  function validateStep2Fields(): boolean {
    const errors: Record<string, string> = {};

    if (!title.trim() || title.trim().length < 2) {
      errors.title =
        "«Միջոցառման անվանումը» դաշտը պարտադիր է (առնվազն 2 տառ)։";
    }
    if (!eventDatePart.trim()) {
      errors.eventDatePart = "Ընտրեք «Ամսաթիվ» դաշտը (օր / ամիս / տարի)։";
    }
    if (!eventTimePart.trim()) {
      errors.eventTimePart = "Ընտրեք «Սկսման ժամը» դաշտը (ժամ : րոպե)։";
    }
    if (!locationName.trim() || locationName.trim().length < 2) {
      errors.locationName = "«Վայրը / Հասցեն» դաշտը պարտադիր է։";
    }
    const tablesNum = Number(tablesCountInput);
    if (!tablesCountInput.trim() || Number.isNaN(tablesNum) || tablesNum < 1) {
      errors.tablesCountInput =
        "Նշեք «Սեղանների քանակ» դաշտը (առնվազն 1 սեղան)։";
    }
    const tableCapNum = Number(tableCapacityInput);
    if (
      !tableCapacityInput.trim() ||
      Number.isNaN(tableCapNum) ||
      tableCapNum < 1 ||
      tableCapNum > 50
    ) {
      errors.tableCapacityInput =
        "Նշեք «Տեղեր մեկ սեղանում» դաշտը (1-ից 50 տեղ)։";
    }
    const totalCapNum = Number(totalCapacityInput);
    if (!totalCapacityInput.trim() || Number.isNaN(totalCapNum) || totalCapNum < 1) {
      errors.totalCapacityInput =
        "Նշեք «Ընդհանուր տեղեր» դաշտը (առնվազն 1 տեղ)։";
    }
    if (
      selectedCategoryConfig.showPricing &&
      (Number(priceAmdInput) || 0) > 0 &&
      !paymentDetails.trim()
    ) {
      errors.paymentDetails =
        "Վճարովի միջոցառման համար լրացրեք «Վճարման տվյալներ» դաշտը (Idram կամ քարտ)։";
    }

    setCreateFieldErrors(errors);
    const errorList = Object.values(errors);
    if (errorList.length > 0) {
      setCreateError(
        errorList.length === 1
          ? errorList[0]
          : `Խնդրում ենք ուղղել նշված դաշտերը (${errorList.length})՝ ${errorList.join(" ")}`
      );
      return false;
    }
    setCreateError(null);
    return true;
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);

    if (!validateStep2Fields()) {
      setCreateStep(2);
      scrollToCreateFormTop();
      return;
    }

    setCreating(true);
    try {
      const cleanSchedule = selectedCategoryConfig.showSchedule
        ? scheduleDrafts.filter((s) => s.title.trim() && s.location.trim())
        : [];
      const cleanSlots =
        newMode === "ticket_slot"
          ? slotDrafts
              .map((s) => ({
                slot_label: s.slot_label.trim(),
                capacity: Number(s.capacityInput) || 0,
              }))
              .filter((s) => s.slot_label && s.capacity > 0)
          : [];

      const parsedTotalCap = Math.max(1, Number(totalCapacityInput) || 80);
      const parsedTablesCount = Math.max(1, Math.min(200, Number(tablesCountInput) || 5));
      const parsedTableCap = Math.max(
        1,
        Math.min(50, Number(tableCapacityInput) || 10)
      );
      const parsedPriceAmd =
        newMode === "invitation" ? 0 : Math.max(0, Number(priceAmdInput) || 0);
      const parsedFeeAmd =
        newMode === "invitation"
          ? 0
          : Math.max(0, Number(serviceFeeAmdInput) || 0);

      const res = await fetch("/api/organizer/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: newMode,
          event_category: eventCategory,
          dress_code: selectedCategoryConfig.showDressCode
            ? dressCode.trim()
            : "",
          age_restriction: selectedCategoryConfig.showAgeRestriction
            ? ageRestriction.trim()
            : "",
          theme_preset: themePresetDraft,
          title: title.trim(),
          description: description.trim(),
          event_date: new Date(eventDate).toISOString(),
          location_name: locationName.trim(),
          map_url: mapUrl.trim(),
          cover_image_url: coverImageUrlDraft.trim(),
          is_public: newMode === "ticket_slot" ? isPublicDraft : false,
          total_capacity: parsedTotalCap,
          tables_count: parsedTablesCount,
          table_names: Array.from(
            { length: parsedTablesCount },
            (_, i) => `Սեղան № ${i + 1}`
          ),
          table_capacity: parsedTableCap,
          allow_multi_guest: allowMultiGuest,
          price_amd: parsedPriceAmd,
          service_fee_amd: parsedFeeAmd,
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
      setCoverImageUrlDraft("");
      setCoverUploadError(null);
      setIsPublicDraft(false);
      setDressCode("");
      setPaymentDetails("");
      setPriceAmdInput("");
      setServiceFeeAmdInput("");
      setSlotDrafts([]);
      setCreateStep(1);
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
        setActiveTab("overview");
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
              ? "Մուտք իմ պրոֆիլ"
              : "Ստեղծել անձնական պրոֆիլ"}
          </h1>
          <p className="mt-1.5 text-[16px] leading-relaxed text-[#B8BECB]">
            {authTab === "login"
              ? "Մուտք գործեք Ձեր հեռախոսահամարով և 4-նիշ PIN կոդով՝ կառավարելու Ձեր առիթները, հյուրերին և QR անցագրերը։"
              : "Գրանցվեք 10 վայրկյանում․ Ձեր բոլոր առիթներն ու QR անցագրերը կլինեն մեկ տեղում։"}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            {authTab === "register" && (
              <div>
                <label className="block text-[16px] font-semibold text-slate-200">
                  Անուն Ազգանուն
                </label>
                <input
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="Օրինակ՝ Արամ Սարգսյան"
                  className="mt-1.5 min-h-[54px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[18px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                />
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="block text-[16px] font-semibold text-slate-200">
                  {authContactMode === "phone" ? "Հեռախոսահամար" : "Էլ․ փոստ"}
                </label>
                <div className="inline-flex rounded-xl border border-white/12 bg-[#0B0D14] p-0.5 text-[13px] font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthContactMode("phone");
                      setAuthContact("");
                    }}
                    className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                      authContactMode === "phone"
                        ? "bg-[#DBA354]/22 text-[#F3D192]"
                        : "text-[#98A0B3] hover:text-white"
                    }`}
                  >
                    Հեռախոս
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthContactMode("email");
                      setAuthContact("");
                    }}
                    className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                      authContactMode === "email"
                        ? "bg-[#DBA354]/22 text-[#F3D192]"
                        : "text-[#98A0B3] hover:text-white"
                    }`}
                  >
                    Էլ․ փոստ
                  </button>
                </div>
              </div>

              {authContactMode === "phone" ? (
                <PhoneInputWithCountry
                  required
                  value={authContact}
                  onChange={setAuthContact}
                  inputClassName="border-white/15 bg-[#0B0D13] text-white placeholder:text-slate-500 focus:border-[#E8BA6B]"
                  compact
                />
              ) : (
                <input
                  type="email"
                  required
                  value={authContact}
                  onChange={(e) => setAuthContact(e.target.value)}
                  placeholder="Օրինակ՝ aram@example.com"
                  className="min-h-[54px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[18px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                />
              )}
            </div>

            <div>
              <label className="block text-[16px] font-semibold text-slate-200">
                4-նիշ PIN կոդ (միայն թվանշաններ)
              </label>
              <input
                type="password"
                inputMode="numeric"
                pattern="\d{4}"
                maxLength={4}
                required
                value={authPassword}
                onChange={(e) =>
                  setAuthPassword(e.target.value.replace(/\D/g, "").slice(0, 4))
                }
                placeholder="Օրինակ՝ 2580"
                className="mt-1.5 min-h-[54px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[20px] font-bold tracking-[0.25em] text-white placeholder:tracking-normal placeholder:font-normal placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
              />
              {authPassword.length > 0 && authPassword.length < 4 && (
                <p className="mt-1 text-[13.5px] font-semibold text-[#E8BA6B]">
                  Մնացել է լրացնել {4 - authPassword.length} թվանշան
                </p>
              )}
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
                  <span>{authLoading ? "Մուտք..." : "Մուտք իմ պրոֆիլ"}</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-5 w-5" />
                  <span>
                    {authLoading ? "Գրանցվում է..." : "Գրանցվել"}
                  </span>
                </>
              )}
            </button>

            <p className="text-center text-[14.5px] text-slate-300">
              {authTab === "login" ? (
                <>
                  Դեռ հաշիվ չունե՞ք․{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab("register");
                      setAuthError(null);
                    }}
                    className="font-bold text-[#F3D192] hover:underline cursor-pointer"
                  >
                    Գրանցվել հիմա
                  </button>
                </>
              ) : (
                <>
                  Արդեն գրանցվա՞ծ եք․{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab("login");
                      setAuthError(null);
                    }}
                    className="font-bold text-[#F3D192] hover:underline cursor-pointer"
                  >
                    Մուտք գործել
                  </button>
                </>
              )}
            </p>
          </form>

          <div className="mt-6 border-t border-white/10 pt-4 text-center text-[15px]">
            <Link
              href="/"
              className="font-medium text-slate-400 hover:text-white"
            >
              ← Վերադառնալ գլխավոր էջ
            </Link>
          </div>
        </div>

        {/* Այս սարքում պահված QR անցագրեր (առանց մուտքի արագ դիտման համար) */}
        {participations.length > 0 && (
          <div className="obsidian-glass relative overflow-hidden mt-5 w-full max-w-xl rounded-[26px] border-[#10B981]/30 p-5 sm:p-6 space-y-3.5 animate-fade-up">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-[#34D399]" />
                <h2 className="text-[17px] font-bold text-[#FAF6EE]">
                  Այս սարքում պահված իմ QR անցագրերը ({participations.length})
                </h2>
              </div>
            </div>
            <div className="space-y-2.5">
              {participations.map((p) => (
                <div
                  key={p.booking_id}
                  className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/10 bg-[#0B0D14]/85 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15.5px] font-bold text-[#FAF6EE]">
                      {p.event_title}
                    </p>
                    <p className="text-[13px] text-slate-400">
                      #{p.order_code} • {p.guest_name}
                    </p>
                  </div>
                  {p.rsvp_status === "attending" && (
                    <Link
                      href={`/p/${p.pass_code}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DBA354]/45 bg-[#DBA354]/14 px-3.5 text-[14px] font-bold text-[#F3D192] hover:bg-[#DBA354]/24"
                    >
                      <QrCode className="h-4 w-4" />
                      <span>Բացել QR</span>
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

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
      {/* Սեղանի ջնջման հաստատման պատուհան («Այո, ջնջել» / «Չեղարկել») */}
      {deleteTableTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => !deletingTable && setDeleteTableTarget(null)}
        >
          <div
            className="obsidian-glass relative w-full max-w-md overflow-hidden rounded-[26px] border-2 border-[#EF4444]/50 p-6 space-y-4 animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-[#EF4444] to-transparent" />
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-serif-armenian text-[22px] font-bold text-[#FAF6EE]">
                Ջնջե՞լ «{deleteTableTarget.label}»-ը
              </h3>
              <button
                type="button"
                disabled={deletingTable}
                onClick={() => setDeleteTableTarget(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                aria-label="Փակել"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-[15.5px] leading-relaxed text-[#C5CBD8]">
              {deleteTableTarget.guestsCount > 0
                ? `Այս սեղանում նշանակված է ${deleteTableTarget.guestsCount} հյուր։ Սեղանը ջնջելուց հետո նրանք կտեղափոխվեն «Սեղան չունեցող հյուրեր» բաժին։`
                : "Վստա՞հ եք, որ ցանկանում եք ջնջել այս սեղանը ցանկից։"}
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={deletingTable}
                onClick={() => setDeleteTableTarget(null)}
                className="btn-secondary-dark min-h-[50px] px-4 text-[16px] cursor-pointer"
              >
                Չեղարկել
              </button>
              <button
                type="button"
                disabled={deletingTable}
                onClick={handleConfirmDeleteTable}
                className="min-h-[50px] rounded-2xl bg-[#EF4444] px-4 text-[16px] font-bold text-white transition hover:bg-[#DC2626] disabled:opacity-50 cursor-pointer"
              >
                {deletingTable ? "Ջնջվում է..." : "Այո, ջնջել"}
              </button>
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
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-6 sm:py-3.5">
          <BrandMark />
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {organizer && (
              <div className="hidden md:flex flex-col text-right mr-1 leading-tight">
                <span className="text-[14.5px] font-bold text-white">
                  {organizer.name}
                </span>
                <span className="text-[12.5px] text-slate-400">
                  {organizer.contact}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                refreshWorkspace();
                if (workspaceMode === "organizer") {
                  syncParticipations(devicePassCodes);
                }
              }}
              disabled={refreshing}
              className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-xl border border-white/15 bg-[#121622] text-slate-200 hover:border-[#E89B54] cursor-pointer"
              title="Թարմացնել"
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
            {workspaceMode === "organizer" && (
              <button
                type="button"
                onClick={handleOrganizerLogout}
                className="inline-flex h-9 sm:h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-[#121622] px-2.5 sm:px-4 text-[13px] sm:text-[15px] font-semibold text-slate-200 hover:border-[#EF4444] hover:text-[#FCA5A5] cursor-pointer"
                title="Դուրս գալ"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Դուրս գալ</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8 space-y-6">
        {/* ՄԻԱՍՆԱԿԱՆ «ԻՄ ՊՐՈՖԻԼԸ» ԲԼՈԿ — Տվյալներ, Խմբագրում (Edit + PIN), Ստեղծել առիթ, Ելք */}
        {workspaceMode === "organizer" && organizer && (
          <section className="space-y-4">
            {profileSaveSuccess && (
              <div className="flex items-start gap-3 rounded-2xl border border-[#10B981]/40 bg-[#10B981]/12 p-4 text-[15px] font-medium text-[#6EE7B7]">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]" />
                <span>{profileSaveSuccess}</span>
              </div>
            )}

            <div className="rounded-[26px] border border-[#DBA354]/30 bg-[#121622] p-5 sm:p-6 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.8)]">
              {!isEditingProfile ? (
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#DBA354]/50 bg-gradient-to-br from-[#F0C87C]/25 via-[#DAA04C]/15 to-[#0B0D13] text-[20px] font-extrabold text-[#F3D192]">
                      {getUserInitials(organizer.name)}
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="font-serif-armenian text-[22px] sm:text-[26px] font-bold text-[#FAF6EE] break-words">
                          {organizer.name}
                        </h1>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/35 bg-[#10B981]/14 px-2.5 py-0.5 text-[12px] font-bold text-[#6EE7B7]">
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Իմ պրոֆիլը</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[14px] text-slate-200">
                        {organizer.contact && (
                          <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0B0D13]/90 px-3 py-1">
                            {organizer.contact.includes("@") &&
                            !organizer.contact.startsWith("@") ? (
                              <Mail className="h-3.5 w-3.5 text-[#E8BA6B]" />
                            ) : (
                              <Phone className="h-3.5 w-3.5 text-[#E8BA6B]" />
                            )}
                            <span className="break-all">
                              {organizer.contact}
                            </span>
                          </span>
                        )}
                        {organizer.telegram_target && (
                          <span className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#0B0D13]/90 px-3 py-1 text-slate-300">
                            Telegram՝ {organizer.telegram_target}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileSection("organized");
                        openCreateForm();
                      }}
                      className="btn-brand inline-flex !min-h-[46px] items-center justify-center gap-2 px-4 text-[14.5px] cursor-pointer"
                    >
                      <Plus className="h-4.5 w-4.5" />
                      <span>Ստեղծել հրավեր / միջոցառում</span>
                    </button>

                    <button
                      type="button"
                      onClick={openProfileEdit}
                      className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-[#DBA354]/35 bg-[#0B0D13] px-4 text-[14.5px] font-semibold text-[#FAF6EE] transition hover:border-[#E8BA6B] hover:bg-[#DBA354]/12 cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4 text-[#E8BA6B]" />
                      <span>Խմբագրել</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleOrganizerLogout}
                      className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-[#0B0D13] px-3.5 text-[14px] font-semibold text-slate-300 transition hover:border-[#EF4444]/60 hover:text-[#FCA5A5] cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Դուրս գալ</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSaveMyProfile} className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-serif-armenian text-[20px] font-bold text-[#FAF6EE]">
                      Խմբագրել պրոֆիլը և PIN կոդը
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditingProfile(false);
                        setProfileSaveError(null);
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-slate-200 hover:bg-white/20 cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <p className="rounded-2xl border border-[#DBA354]/25 bg-[#DBA354]/[0.08] px-4 py-2.5 text-[13.5px] text-[#F3D192]">
                    Ուղղված անունն ու հեռախոսահամարը ավտոմատ կթարմացվեն նաև
                    հյուրերի ցանկում, Ձեր QR անցագրերում և ադմին վահանակում։
                  </p>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-[14.5px] font-semibold text-slate-200">
                        Անուն Ազգանուն
                      </label>
                      <input
                        type="text"
                        required
                        value={profileEditName}
                        onChange={(e) => setProfileEditName(e.target.value)}
                        className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[16.5px] text-white focus:border-[#E8BA6B] focus:outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <label className="block text-[14.5px] font-semibold text-slate-200">
                          {profileEditContactMode === "phone"
                            ? "Հեռախոսահամար"
                            : "Էլ․ փոստ"}
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileEditContactMode((m) =>
                              m === "phone" ? "email" : "phone"
                            );
                            setProfileEditContact("");
                          }}
                          className="text-[12.5px] font-semibold text-[#E8BA6B] hover:underline cursor-pointer"
                        >
                          {profileEditContactMode === "phone"
                            ? "Փոխել էլ․ փոստի"
                            : "Փոխել հեռախոսահամարի"}
                        </button>
                      </div>
                      <div className="mt-1.5">
                        {profileEditContactMode === "phone" ? (
                          <PhoneInputWithCountry
                            compact
                            value={profileEditContact}
                            onChange={setProfileEditContact}
                          />
                        ) : (
                          <input
                            type="email"
                            value={profileEditContact}
                            onChange={(e) =>
                              setProfileEditContact(e.target.value)
                            }
                            placeholder="name@example.com"
                            className="min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[16.5px] text-white focus:border-[#E8BA6B] focus:outline-none"
                          />
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[14.5px] font-semibold text-slate-200">
                        Նոր 4-նիշ PIN կոդ (ըստ ցանկության)
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={profileEditNewPin}
                        onChange={(e) =>
                          setProfileEditNewPin(
                            e.target.value.replace(/\D/g, "").slice(0, 4)
                          )
                        }
                        placeholder="Թողեք դատարկ, եթե չեք փոխում"
                        className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[17px] tracking-widest text-white placeholder:tracking-normal placeholder:text-[14px] placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[14.5px] font-semibold text-slate-200">
                        Կրկնել նոր 4-նիշ PIN կոդը
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={profileEditConfirmPin}
                        onChange={(e) =>
                          setProfileEditConfirmPin(
                            e.target.value.replace(/\D/g, "").slice(0, 4)
                          )
                        }
                        placeholder="Հաստատեք նոր PIN-ը"
                        className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[17px] tracking-widest text-white placeholder:tracking-normal placeholder:text-[14px] placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[14.5px] font-semibold text-slate-200">
                        Telegram (ըստ ցանկության)
                      </label>
                      <input
                        type="text"
                        value={profileEditTelegram}
                        onChange={(e) => setProfileEditTelegram(e.target.value)}
                        placeholder="@username"
                        className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[14.5px] font-semibold text-slate-200">
                        Վճարման տվյալներ (ըստ ցանկության)
                      </label>
                      <input
                        type="text"
                        value={profileEditPayment}
                        onChange={(e) => setProfileEditPayment(e.target.value)}
                        placeholder="Իդրամ կամ բանկային քարտ"
                        className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                      />
                    </div>
                  </div>

                  {profileSaveError && (
                    <div className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3.5 text-[14.5px] text-[#FCA5A5]">
                      {profileSaveError}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="btn-brand inline-flex !min-h-[46px] items-center justify-center gap-2 px-5 text-[15px] cursor-pointer"
                    >
                      <Save className="h-4 w-4" />
                      <span>
                        {savingProfile
                          ? "Պահպանվում է..."
                          : "Պահպանել փոփոխությունները"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditingProfile(false);
                        setProfileSaveError(null);
                      }}
                      className="btn-secondary-dark !min-h-[46px] px-5 !text-[15px] cursor-pointer"
                    >
                      Չեղարկել
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Միասնական պրոֆիլի 2 գլխավոր բաժինները */}
            <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[#DBA354]/22 bg-[#10131C]/90 p-1.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setProfileSection("organized")}
                className={`flex min-h-[50px] items-center justify-center gap-2 rounded-xl px-4 text-[15.5px] font-bold transition cursor-pointer ${
                  profileSection === "organized"
                    ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.6)]"
                    : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
                }`}
              >
                <Sparkles className="h-4.5 w-4.5 shrink-0" />
                <span>Իմ կազմակերպած առիթները ({events.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setProfileSection("participations")}
                className={`flex min-h-[50px] items-center justify-center gap-2 rounded-xl px-4 text-[15.5px] font-bold transition cursor-pointer ${
                  profileSection === "participations"
                    ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.6)]"
                    : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
                }`}
              >
                <QrCode className="h-4.5 w-4.5 shrink-0" />
                <span>
                  Իմ մասնակցությունները և QR ({participations.length})
                </span>
              </button>
            </div>
          </section>
        )}

        {/* ԲԱԺԻՆ 2 — ԻՄ ՄԱՍՆԱԿՑՈՒԹՅՈՒՆՆԵՐԸ ԵՎ QR ԱՆՑԱԳՐԵՐԸ (Որպես հյուր) */}
        {workspaceMode === "organizer" &&
          profileSection === "participations" && (
            <section className="space-y-5">
              {participations.length === 0 ? (
                <div className="obsidian-glass rounded-3xl p-7 text-center space-y-2">
                  <p className="text-[18px] font-bold text-[#FAF6EE]">
                    Դեռ մասնակցած միջոցառումներ չկան
                  </p>
                  <p className="text-[15px] text-slate-300">
                    Երբ հաստատեք որևէ հրավիրատոմս որպես հյուր, Ձեր QR անցագիրն ու
                    սեղանի տվյալները ավտոմատ կհայտնվեն այստեղ։
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {participations.map((p) => {
                    const statusBadge =
                      p.rsvp_status === "declined"
                        ? {
                            label: "Չի կարող գալ",
                            cls: "bg-[#EF4444]/15 text-[#FCA5A5]",
                          }
                        : p.pass_status === "used"
                        ? {
                            label: "Մուտք է գործել",
                            cls: "bg-[#EF4444]/15 text-[#FCA5A5]",
                          }
                        : p.payment_status === "rejected"
                        ? {
                            label: "Մերժված",
                            cls: "bg-[#EF4444]/15 text-[#FCA5A5]",
                          }
                        : p.payment_status === "pending"
                        ? {
                            label: "Սպասում է հաստատման",
                            cls: "bg-[#F59E0B]/20 text-[#FCD34D]",
                          }
                        : {
                            label: "Ակտիվ անցագիր",
                            cls: "bg-[#10B981]/20 text-[#34D399]",
                          };

                    return (
                      <article
                        key={p.booking_id}
                        className="obsidian-glass flex flex-col justify-between rounded-3xl p-5 space-y-4"
                      >
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="rounded-lg bg-white/10 px-2.5 py-0.5 text-[13px] font-bold text-[#E8BA6B]">
                              #{p.order_code}
                            </span>
                            <span
                              className={`rounded-full px-3 py-1 text-[12px] font-bold ${statusBadge.cls}`}
                            >
                              {statusBadge.label}
                            </span>
                          </div>

                          <h3 className="font-serif-armenian text-[20px] font-bold text-white break-words">
                            {p.event_title}
                          </h3>

                          <div className="space-y-1 text-[14.5px] text-slate-300">
                            <p className="flex items-center gap-2">
                              <User className="h-4 w-4 text-[#E8BA6B]" />
                              <span>Հյուր՝ {p.guest_name}</span>
                            </p>
                            {p.event_date && (
                              <p className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-[#E8BA6B]" />
                                <span>
                                  {formatArmenianDate(p.event_date)} •{" "}
                                  {formatArmenianTime(p.event_date)}
                                </span>
                              </p>
                            )}
                            {p.event_location && (
                              <p className="flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-[#E8BA6B]" />
                                <span className="line-clamp-1">
                                  {p.event_location}
                                </span>
                              </p>
                            )}
                          </div>

                          {p.table_number && (
                            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#DBA354]/35 bg-[#DBA354]/12 px-3 py-1.5 text-[13.5px] font-bold text-[#F3D192]">
                              <span>
                                {p.table_number}
                                {p.seat_number ? ` • ${p.seat_number}` : ""}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          {p.rsvp_status === "attending" && (
                            <Link
                              href={`/p/${p.pass_code}`}
                              className="btn-brand flex-1 inline-flex !min-h-[44px] items-center justify-center gap-2 px-4 text-[14.5px]"
                            >
                              <QrCode className="h-4 w-4" />
                              <span>Բացել QR անցագիրը</span>
                            </Link>
                          )}
                          {p.event_slug && (
                            <Link
                              href={`/e/${p.event_slug}`}
                              className="btn-secondary-dark inline-flex !min-h-[44px] items-center justify-center gap-1.5 px-3.5 !text-[14px]"
                            >
                              <ExternalLink className="h-4 w-4" />
                              <span>Հրավեր</span>
                            </Link>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Այլ սարքից կամ կոդով անցագիր գտնել */}
              <div className="rounded-3xl border border-white/12 bg-[#121622] p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-[18px] font-bold text-white">
                    Գտնել անցագիր կոդով կամ այլ հեռախոսահամարով
                  </h3>
                  <p className="mt-1 text-[14px] text-slate-300">
                    Եթե գրանցվել եք այլ համարով կամ սարքից, մուտքագրեք անցագրի
                    կոդը (օր․՝ HEX-2350)՝ այն Ձեր պրոֆիլին կցելու համար։
                  </p>
                </div>

                <form
                  onSubmit={handleLookupMyPasses}
                  className="grid gap-3 sm:grid-cols-3"
                >
                  <input
                    type="text"
                    value={lookupOrderCode}
                    onChange={(e) => setLookupOrderCode(e.target.value)}
                    placeholder="Կոդ (օր․՝ HEX-2350)"
                    className="min-h-[46px] rounded-xl border border-white/15 bg-[#0B0D13] px-3.5 text-[15px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={lookupContact}
                    onChange={(e) => setLookupContact(e.target.value)}
                    placeholder="Կամ հեռախոսահամար"
                    className="min-h-[46px] rounded-xl border border-white/15 bg-[#0B0D13] px-3.5 text-[15px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={lookupName}
                    onChange={(e) => setLookupName(e.target.value)}
                    placeholder="Գրանցված անունը"
                    className="min-h-[46px] rounded-xl border border-white/15 bg-[#0B0D13] px-3.5 text-[15px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                  />
                  <div className="sm:col-span-3">
                    <button
                      type="submit"
                      disabled={lookupLoading}
                      className="btn-secondary-dark inline-flex !min-h-[44px] items-center gap-2 px-5 !text-[14.5px] cursor-pointer"
                    >
                      <Search className="h-4 w-4 text-[#E8BA6B]" />
                      <span>
                        {lookupLoading ? "Որոնվում է..." : "Գտնել անցագիրը"}
                      </span>
                    </button>
                  </div>
                </form>

                {lookupMessage && (
                  <p className="rounded-xl border border-[#DBA354]/35 bg-[#DBA354]/10 px-4 py-2.5 text-[14px] text-[#F3D192]">
                    {lookupMessage}
                  </p>
                )}
              </div>
            </section>
          )}

        {/* ԲԱԺԻՆ 1 — ԻՄ ԿԱԶՄԱԿԵՐՊԱԾ ԱՌԻԹՆԵՐԸ (Ամբողջական կառավարում, հյուրեր, սեղաններ, QR սկաներ) */}
        {(workspaceMode === "manage_token" ||
          profileSection === "organized") && (
          <>
        {/* Նոր ստեղծված միջոցառման Magic Link + PIN էկրան՝ պարզ բացատրությամբ և «Անցնել միջոցառմանը» կոճակով */}
        {newlyCreatedEvent ? (
          <section className="obsidian-glass relative mx-auto max-w-2xl overflow-hidden rounded-[28px] border-2 border-[#E8BA6B]/65 p-6 sm:p-8 space-y-5 animate-fade-up">
            <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-[#F0C87C] to-transparent" />
            <div className="space-y-2 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/45 bg-[#10B981]/15 px-4 py-1 text-[14px] font-bold text-[#6EE7B7]">
                <CheckCircle2 className="h-4.5 w-4.5 text-[#34D399]" />
                <span>Միջոցառումը պատրաստ է</span>
              </span>
              <h1 className="font-serif-armenian text-[24px] font-bold text-[#FAF6EE] sm:text-[30px]">
                Պահպանեք Ձեր կառավարման հղումն ու PIN կոդը
              </h1>
              <p className="text-[15.5px] leading-relaxed text-[#C5CBD8]">
                «<strong className="text-[#FAF6EE]">{newlyCreatedEvent.title}</strong>»
              </p>
            </div>

            {/* Պարզ բացատրություն՝ ինչ է այս հղումը */}
            <div className="rounded-2xl border border-[#DBA354]/35 bg-[#DBA354]/[0.08] p-4 text-[14.5px] leading-relaxed text-[#EDE3CF]">
              <p className="font-bold text-[#F3D192]">
                Ի՞նչ է այս հղումը և ինչու պահպանել այն
              </p>
              <p className="mt-1 text-[#D8D0C0]">
                Սա Ձեր անձնական կառավարման հղումն է։ Պահպանեք այն կամ ուղարկեք
                ինքներդ Ձեզ, որպեսզի հետո ցանկացած պահի առանց գրանցվելու բացեք
                հյուրերի ցանկը, սեղանները և QR սկաները։
              </p>
            </div>

            <div className="space-y-3.5">
              <div className="rounded-2xl border border-[#DBA354]/35 bg-[#0B0D14]/90 p-4 space-y-2.5">
                <p className="text-[14px] font-bold text-[#F3D192]">
                  1. Ձեր կառավարման հղումը (միայն Ձեզ համար)
                </p>
                <p className="break-all rounded-xl border border-white/10 bg-[#111522] px-3.5 py-2.5 font-mono text-[13.5px] text-[#F3D192]">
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
                  className="btn-secondary-dark inline-flex min-h-[48px] w-full items-center justify-center gap-2 px-5 text-[15.5px] cursor-pointer"
                >
                  {copiedKey === "new-magic-link" ? (
                    <>
                      <Check className="h-5 w-5 text-[#34D399]" />
                      <span>Կառավարման հղումը պատճենված է</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-5 w-5 text-[#E8BA6B]" />
                      <span>Պատճենել կառավարման հղումը</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#DBA354]/35 bg-[#0B0D14]/90 p-4 flex flex-col justify-between gap-2.5">
                  <div>
                    <p className="text-[14px] font-bold text-[#F3D192]">
                      2. Անհատական PIN կոդ
                    </p>
                    <p className="mt-1.5 text-[32px] font-extrabold tracking-[0.22em] text-[#ECC074]">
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

                <div className="rounded-2xl border border-white/12 bg-[#0B0D14]/90 p-4 flex flex-col justify-between gap-2.5">
                  <div>
                    <p className="text-[14px] font-bold text-[#FAF6EE]">
                      3. Հյուրերի հրավերի հղում
                    </p>
                    <p className="mt-1 text-[13px] text-[#98A0B3]">
                      Սա ուղարկում եք Ձեր հյուրերին
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        `${getOrigin()}/e/${newlyCreatedEvent.slug}`,
                        "new-guest-link"
                      )
                    }
                    className="btn-secondary-dark inline-flex min-h-[44px] items-center justify-center gap-2 px-4 text-[14.5px] cursor-pointer"
                  >
                    {copiedKey === "new-guest-link" ? (
                      <>
                        <Check className="h-4 w-4 text-[#34D399]" />
                        <span>Հյուրերի հղումը պատճենված է</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="h-4 w-4 text-[#E8BA6B]" />
                        <span>Պատճենել հյուրերի հղումը</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  const createdId = newlyCreatedEvent.id;
                  setNewlyCreatedEvent(null);
                  setActiveEventId(createdId);
                  setActiveTab("overview");
                  if (typeof window !== "undefined") {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                className="btn-brand flex min-h-[58px] w-full items-center justify-center gap-2 text-[19px] font-extrabold cursor-pointer"
              >
                <span>Անցնել միջոցառմանը</span>
                <ArrowRight className="h-5.5 w-5.5" />
              </button>
              <p className="text-[13.5px] text-[#98A0B3]">
                Սեղմեք՝ Ձեր միջոցառման կառավարման էջը բացելու համար
              </p>
            </div>
          </section>
        ) : (
        <>
        {/* Ակտիվ իրադարձության վերնագիր և ընտրիչ (առանց կրկնվող «Ստեղծել» կոճակի) */}
        {(activeEvent || workspaceMode === "manage_token") && (
          <div className="flex flex-col gap-3.5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              {workspaceMode === "manage_token" && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DBA354]/40 bg-[#DBA354]/12 px-3.5 py-1 text-[13.5px] font-semibold text-[#F3D192]">
                  Ձեր հրավերի կառավարման էջը
                </span>
              )}
              <h2 className="font-serif-armenian mt-1 text-[24px] font-bold text-[#FAF6EE] sm:text-[32px]">
                {activeEvent
                  ? activeEvent.title
                  : "Ստեղծեք Ձեր առաջին հրավերը"}
              </h2>
              {activeEvent && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-[15.5px] text-[#B8BECB]">
                  <span>
                    {formatArmenianDate(activeEvent.event_date)} •{" "}
                    {formatArmenianTime(activeEvent.event_date)} •{" "}
                    {activeEvent.location_name}
                  </span>
                  {activeEvent.mode === "ticket_slot" ? (
                    <button
                      type="button"
                      disabled={togglingPublic}
                      onClick={async () => {
                        if (!activeEvent) return;
                        setTogglingPublic(true);
                        try {
                          await persistEventSettings({
                            is_public: !activeEvent.is_public,
                          });
                        } finally {
                          setTogglingPublic(false);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-bold transition cursor-pointer disabled:opacity-50 ${
                        activeEvent.is_public
                          ? "border-[#10B981]/45 bg-[#10B981]/14 text-[#6EE7B7] hover:bg-[#10B981]/22"
                          : "border-white/15 bg-white/[0.06] text-slate-300 hover:border-[#DBA354]/55 hover:text-[#F3D192]"
                      }`}
                      title="Սեղմեք՝ Հանրային (Public) և Փակ (Private) ռեժիմները փոխելու համար"
                    >
                      {activeEvent.is_public ? (
                        <>
                          <Globe className="h-3.5 w-3.5" />
                          <span>Հանրային (Public • Գլխավոր էջում)</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>Փակ (Private • Միայն հղումով)</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[12.5px] font-bold text-slate-300">
                      <Lock className="h-3.5 w-3.5 text-[#E8BA6B]" />
                      <span>Փակ հրավեր (Միայն հղումով)</span>
                    </span>
                  )}
                </div>
              )}
            </div>

            {workspaceMode === "organizer" && events.length > 1 && (
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={activeEvent?.id || ""}
                  onChange={(e) => setActiveEventId(e.target.value)}
                  className="min-h-[48px] max-w-full rounded-2xl border border-white/15 bg-[#10131C] px-4 text-[16px] text-[#FAF6EE] focus:border-[#E8BA6B] focus:outline-none"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {/* 3 ՀՍՏԱԿ, ՉԾԱՆՐԱԲԵՌՆՎԱԾ ԲԱԺԻՆ (Ընդհանուր / Հյուրեր ու Սեղաններ / QR ստուգում) */}
        {activeEvent && (
          <nav
            aria-label="Կաբինետի բաժիններ"
            className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#DBA354]/22 bg-[#10131C]/92 p-1.5 sm:gap-2 sm:p-2"
          >
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={`flex min-h-[52px] flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-xl px-2 sm:px-4 py-1.5 text-[13px] sm:text-[16px] font-bold transition-all duration-200 cursor-pointer ${
                activeTab === "overview"
                  ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.6)]"
                  : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
              }`}
            >
              <LayoutDashboard className="h-4.5 w-4.5 shrink-0" />
              <span className="text-center leading-tight">Ընդհանուր</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("guests_tables")}
              className={`flex min-h-[52px] flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-xl px-2 sm:px-4 py-1.5 text-[13px] sm:text-[16px] font-bold transition-all duration-200 cursor-pointer ${
                activeTab === "guests_tables"
                  ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.6)]"
                  : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
              }`}
            >
              <Users className="h-4.5 w-4.5 shrink-0" />
              <span className="text-center leading-tight">
                Հյուրեր ու Սեղաններ
              </span>
              {liveStats.pendingPayments > 0 && (
                <span className="rounded-full bg-[#090A0E]/85 px-1.5 py-0.5 text-[11px] font-extrabold text-[#F3D192]">
                  {liveStats.pendingPayments}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("scanner")}
              className={`flex min-h-[52px] flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-xl px-2 sm:px-4 py-1.5 text-[13px] sm:text-[16px] font-bold transition-all duration-200 cursor-pointer ${
                activeTab === "scanner"
                  ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[inset_0_1px_0_rgba(255,248,228,0.5),0_8px_20px_-8px_rgba(219,163,84,0.6)]"
                  : "text-[#B4BAC8] hover:bg-white/[0.04] hover:text-[#FAF6EE]"
              }`}
            >
              <ScanLine className="h-4.5 w-4.5 shrink-0" />
              <span className="text-center leading-tight">QR ստուգում</span>
            </button>
          </nav>
        )}

        {/* ԲԱԺԻՆ 1 — ԸՆԴՀԱՆՈՒՐ (Հիմնական ցուցիչներ, հրավերի ուղարկում, նոր հրավերի ստեղծում) */}
        {activeTab === "overview" && activeEvent && (
          <div className="space-y-6">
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
          </div>
        )}

        {/* ԲԱԺԻՆ 2 — ՀՅՈՒՐԵՐ ՈՒ ՍԵՂԱՆՆԵՐ (2 պարզ ենթաբաժին՝ Հյուրերի ցանկ և Սեղանների բաշխում) */}
        {activeTab === "guests_tables" && activeEvent && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-[#0B0D14]/90 p-1.5">
              <button
                type="button"
                onClick={() => setGuestsTablesView("guests")}
                className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3 text-[15px] font-bold transition-all cursor-pointer ${
                  guestsTablesView === "guests"
                    ? "border border-[#DBA354]/55 bg-[#DBA354]/18 text-[#F3D192]"
                    : "text-[#98A0B3] hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <Users className="h-4.5 w-4.5" />
                <span>Հյուրերի ցանկ ({activeBookings.length})</span>
              </button>
              <button
                type="button"
                onClick={handleOpenTablesAndScrollBottom}
                className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3 text-[15px] font-bold transition-all cursor-pointer ${
                  guestsTablesView === "tables"
                    ? "border border-[#DBA354]/55 bg-[#DBA354]/18 text-[#F3D192]"
                    : "text-[#98A0B3] hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <TableProperties className="h-4.5 w-4.5" />
                <span>Սեղան ({tableDistribution.tables.length})</span>
              </button>
            </div>

            {guestsTablesView === "guests" && (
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
                    nowMs !== null &&
                    booking.payment_status === "pending" &&
                    booking.locked_until &&
                    new Date(booking.locked_until).getTime() <= nowMs;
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

            {guestsTablesView === "tables" && (
              <div className="space-y-6">
            {/* Սեղանների ընդհանուր դաշտ և «Սեղան» ավելացնելու կոճակ */}
            <div className="obsidian-glass rounded-3xl border-[#DBA354]/30 p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-[22px] font-bold text-[#FAF6EE]">
                    Սեղանների ընդհանուր դաշտ
                  </h2>
                  <p className="text-[14.5px] text-[#B8BECB]">
                    Ընդհանուր {tableDistribution.tables.length} սեղան •{" "}
                    {tableDistribution.assignedCount} հյուր տեղավորված է •{" "}
                    {tableDistribution.unassigned.length} դեռ ազատ
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleAddTableAndScrollBottom}
                    className="btn-brand inline-flex min-h-[48px] items-center gap-1.5 px-5 text-[15.5px] cursor-pointer"
                  >
                    <Plus className="h-5 w-5" />
                    <span>Սեղան (+1)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    disabled={activeBookings.length === 0}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/15 bg-[#0B0D13] px-4 text-[15px] font-bold text-white hover:border-[#E8BA6B] disabled:opacity-45 cursor-pointer"
                  >
                    <Printer className="h-4 w-4 text-[#E8BA6B]" />
                    <span>Տպել</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-3">
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0B0D14]/85 px-4 py-2.5 text-[14.5px] font-semibold text-[#D8DCE6]">
                  <span>Սեղանների քանակ</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={tableCountInput}
                      onChange={(e) => {
                        const clean = sanitizePositiveIntInput(e.target.value, {
                          allowZero: true,
                          max: 100,
                        });
                        setTableCountInput(clean);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplyTablesCount(Number(tableCountInput) || 0);
                        }
                      }}
                      className="w-16 rounded-lg border border-[#DBA354]/40 bg-[#111522] px-2 py-1 text-center text-[16px] font-extrabold text-[#ECC074] focus:border-[#E8BA6B] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingTablesMeta}
                      onClick={() =>
                        handleApplyTablesCount(Number(tableCountInput) || 0)
                      }
                      className="rounded-lg border border-[#DBA354]/50 bg-[#DBA354]/15 px-2.5 py-1.5 text-[13px] font-bold text-[#F3D192] hover:bg-[#DBA354]/25 disabled:opacity-45 cursor-pointer"
                    >
                      {savingTablesMeta ? "..." : "Պահպանել"}
                    </button>
                  </div>
                </div>

                <label className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0B0D14]/85 px-4 py-2.5 text-[14.5px] font-semibold text-[#D8DCE6]">
                  <span>Տեղեր / սեղան</span>
                  <select
                    disabled={savingTableCap}
                    value={tableDistribution.seatsPerTable}
                    onChange={(e) =>
                      handleUpdateTableCapacity(Number(e.target.value))
                    }
                    className="min-h-[38px] rounded-lg border border-white/15 bg-[#111522] px-2.5 text-[15.5px] font-bold text-[#ECC074]"
                  >
                    {[4, 6, 8, 10, 12, 14, 16, 20].map((n) => (
                      <option key={n} value={n}>
                        {n} տեղ
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0B0D14]/85 px-4 py-2.5 text-[14.5px]">
                  <span className="font-semibold text-[#98A0B3]">
                    Ընդհանուր տեղեր
                  </span>
                  <span className="text-[17px] font-extrabold text-[#5EEAD4]">
                    {tableDistribution.tables.length *
                      tableDistribution.seatsPerTable}
                  </span>
                </div>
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
                      <div className="flex items-center gap-2">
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
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTableTarget({
                              label: table.label,
                              guestsCount: table.guests.length,
                            })
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#0B0D14] text-[#98A0B3] transition hover:border-[#EF4444]/60 hover:bg-[#EF4444]/15 hover:text-[#FCA5A5] cursor-pointer"
                          title={`Ջնջել ${table.label}-ը`}
                          aria-label={`Ջնջել ${table.label}-ը`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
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
                <div ref={tablesBottomRef} className="h-1" />
              </div>
            )}
          </div>
        )}

        {/* ԲԱԺԻՆ 3 — QR ՍՏՈՒԳՈՒՄ (ԿԱՊՎԱԾ ՄԻԱՅՆ ԱՅՍ ՄԻՋՈՑԱՌՄԱՆ ՀԵՏ) */}
        {activeTab === "scanner" && activeEvent && (
          <QrScannerPanel
            eventId={activeEvent.id}
            eventTitle={activeEvent.title}
            manageToken={manageToken}
            bookings={activeBookings}
            onCheckedIn={refreshWorkspace}
          />
        )}

        {/* ՆՈՐ ՀՐԱՎԵՐԻ ՍՏԵՂԾՈՒՄ ԵՎ ԻՄ ՄՅՈՒՍ ՀՐԱՎԵՐՆԵՐԸ (ԸՆԴՀԱՆՈՒՐ ԲԱԺՆՈՒՄ) */}
        {activeTab === "overview" && workspaceMode === "organizer" && (
          <div className="space-y-6">
            {showCreateForm && (
              <form
                ref={createFormRef}
                onSubmit={handleCreateEvent}
                className="scroll-mt-24 obsidian-glass relative overflow-hidden rounded-[28px] border-[#DBA354]/40 p-5 sm:p-8 space-y-6 animate-fade-up"
              >
                <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#E8BA6B]/85 to-transparent" />

                {/* Վերնագիր և 3 պարզ քայլերի ցուցիչ */}
                <div className="space-y-4">
                  <div>
                    <h3 className="font-serif-armenian text-[24px] font-bold text-[#FAF6EE] sm:text-[26px]">
                      Ստեղծել հրավիրատոմս կամ միջոցառում
                    </h3>
                    <p className="mt-1 text-[15px] text-[#B8BECB]">
                      Ընդամենը 3 հստակ քայլ՝ առանց ավելորդ դաշտերի։
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 sm:gap-3 rounded-2xl border border-white/10 bg-[#0B0D14]/90 p-2">
                    {(
                      [
                        { step: 1 as const, num: "Քայլ 1", title: "Տեսակ և Ոճ" },
                        { step: 2 as const, num: "Քայլ 2", title: "Մանրամասներ" },
                        { step: 3 as const, num: "Քայլ 3", title: "Հղում և Պատրաստ" },
                      ]
                    ).map((s) => {
                      const active = createStep === s.step;
                      const done = createStep > s.step;
                      return (
                        <button
                          key={s.step}
                          type="button"
                          onClick={() => goToCreateStep(s.step)}
                          className={`flex min-h-[54px] flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl px-2.5 py-2 text-center transition-all cursor-pointer ${
                            active
                              ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[0_6px_16px_-6px_rgba(219,163,84,0.65)]"
                              : done
                              ? "border border-[#DBA354]/40 bg-[#DBA354]/12 text-[#F3D192]"
                              : "border border-white/[0.06] bg-white/[0.02] text-[#98A0B3] hover:bg-white/[0.05] hover:text-[#FAF6EE]"
                          }`}
                        >
                          <span
                            className={`text-[11px] sm:text-[13px] font-extrabold uppercase tracking-wide ${
                              active ? "text-[#1E1508]/85" : "text-[#E8BA6B]"
                            }`}
                          >
                            {s.num}
                          </span>
                          <span className="text-[12.5px] sm:text-[14.5px] font-bold leading-tight">
                            {s.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ՔԱՅԼ 1՝ Տեսակ և Ոճ (Իրական կենդանի նախադիտմամբ) */}
                {createStep === 1 && (
                  <div className="space-y-6 animate-fade-up">
                    {/* 2 հիմնական ուղղություն */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => applyCategorySelection("wedding", "invitation")}
                        className={`flex min-h-[72px] items-center gap-3.5 rounded-2xl border-2 px-5 py-3 text-left transition-all cursor-pointer ${
                          newMode === "invitation"
                            ? "border-[#F0C87C] bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[0_10px_24px_-10px_rgba(219,163,84,0.65)]"
                            : "border-white/15 bg-[#0B0D14]/85 text-[#D8DCE6] hover:border-[#DBA354]/60"
                        }`}
                      >
                        <Sparkles className="h-6 w-6 shrink-0" />
                        <div>
                          <p className="text-[17.5px] font-bold">Անձնական տոներ</p>
                          <p className="text-[13.5px] opacity-85">
                            Հարսանիք, ծնունդ, կնունք, ատամհատիկ, բանակի քեֆ
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          applyCategorySelection("private_party", "ticket_slot")
                        }
                        className={`flex min-h-[72px] items-center gap-3.5 rounded-2xl border-2 px-5 py-3 text-left transition-all cursor-pointer ${
                          newMode === "ticket_slot"
                            ? "border-[#F0C87C] bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E] shadow-[0_10px_24px_-10px_rgba(219,163,84,0.65)]"
                            : "border-white/15 bg-[#0B0D14]/85 text-[#D8DCE6] hover:border-[#DBA354]/60"
                        }`}
                      >
                        <Ticket className="h-6 w-6 shrink-0" />
                        <div>
                          <p className="text-[17.5px] font-bold">
                            Հանրային / Ժամանցային միջոցառումներ
                          </p>
                          <p className="text-[13.5px] opacity-85">
                            Private Party, Club, Կորպորատիվ, Համերգ/Շոու
                          </p>
                        </div>
                      </button>
                    </div>

                    {/* Կատեգորիայի ընտրություն ըստ ուղղության */}
                    <div className="space-y-2.5">
                      <label className="block text-[15.5px] font-bold text-[#FAF6EE]">
                        Ընտրեք միջոցառման տեսակը
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {getCategoriesForMode(newMode).map((cat) => {
                          const active = eventCategory === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => applyCategorySelection(cat.id, newMode)}
                              className={`min-h-[44px] rounded-xl border-2 px-4 text-[15px] font-bold transition-all cursor-pointer ${
                                active
                                  ? "border-[#E8BA6B] bg-[#DBA354]/20 text-[#F3D192]"
                                  : "border-white/12 bg-[#0B0D14]/85 text-[#C5CBD8] hover:border-[#DBA354]/50 hover:text-white"
                              }`}
                            >
                              {cat.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 3 վիզուալ շաբլոն՝ հստակ «Ընտրված է» նշանով + Անմիջապես տեսանելի կենդանի նախադիտում */}
                    <div className="space-y-4">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="flex items-center gap-2 text-[15.5px] font-bold text-[#FAF6EE]">
                            <Palette className="h-5 w-5 text-[#E8BA6B]" />
                            <span>Ընտրեք ոճը (փոփոխությունը երևում է ներքևում)</span>
                          </label>
                        </div>
                        <div className="grid grid-cols-3 gap-2 sm:gap-3">
                          {EVENT_THEME_LIST.map((t) => {
                            const active = themePresetDraft === t.id;
                            const shortName =
                              t.id === "classic_aristocratic"
                                ? "Դասական"
                                : t.id === "warm_family"
                                ? "Մինիմալ / Ջերմ"
                                : "Dark & Gold";
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setThemePresetDraft(t.id)}
                                className={`relative flex flex-col items-center justify-between gap-2 rounded-2xl border-2 p-2.5 sm:p-3.5 text-center transition-all cursor-pointer ${
                                  active
                                    ? "border-[#F0C87C] bg-[#DBA354]/[0.16] ring-2 ring-[#E8BA6B]/35 shadow-[0_8px_22px_-8px_rgba(219,163,84,0.65)]"
                                    : "border-white/12 bg-[#0B0D14]/85 hover:border-[#DBA354]/55"
                                }`}
                              >
                                {/* Վիզուալ մինի-քարտ */}
                                <div
                                  className="relative flex h-12 sm:h-14 w-full flex-col items-center justify-center overflow-hidden rounded-xl border"
                                  style={{
                                    backgroundColor: t.swatchBg,
                                    borderColor: t.swatchAccent,
                                  }}
                                >
                                  <span
                                    className="absolute inset-x-0 top-0 h-[3px]"
                                    style={{ backgroundColor: t.swatchAccent }}
                                  />
                                  <span
                                    className="font-serif-armenian text-[15px] sm:text-[17px] font-bold"
                                    style={{ color: t.swatchText }}
                                  >
                                    Աա
                                  </span>
                                  <span
                                    className="mt-0.5 h-[2px] w-7 rounded-full"
                                    style={{ backgroundColor: t.swatchAccent }}
                                  />
                                </div>

                                <p className="text-[12.5px] sm:text-[14.5px] font-bold leading-tight text-[#FAF6EE]">
                                  {shortName}
                                </p>

                                {active ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#F0C87C] to-[#DAA04C] px-2.5 py-0.5 text-[11px] sm:text-[12px] font-extrabold text-[#090A0E]">
                                    <Check className="h-3 w-3 shrink-0" />
                                    <span>Ընտրված է</span>
                                  </span>
                                ) : (
                                  <span className="text-[11px] sm:text-[12px] font-semibold text-[#8E96A8]">
                                    Ընտրել
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <InvitationPreviewCard
                        mode={newMode}
                        category={eventCategory}
                        themePreset={themePresetDraft}
                        title={title}
                        eventDate={eventDate}
                        locationName={locationName}
                        description={description}
                        dressCode={
                          selectedCategoryConfig.showDressCode ? dressCode : ""
                        }
                        ageRestriction={
                          selectedCategoryConfig.showAgeRestriction
                            ? ageRestriction
                            : ""
                        }
                        priceAmd={Number(priceAmdInput) || 0}
                        scheduleItems={
                          selectedCategoryConfig.showSchedule
                            ? scheduleDrafts
                            : []
                        }
                      />
                    </div>

                    <div className="flex flex-wrap justify-between gap-3 border-t border-white/10 pt-4">
                      {events.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setShowCreateForm(false)}
                          className="btn-secondary-dark px-5 cursor-pointer"
                        >
                          Չեղարկել
                        </button>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={() => goToCreateStep(2)}
                        className="btn-brand inline-flex items-center gap-2 px-7 cursor-pointer"
                      >
                        <span>Հաջորդ քայլ՝ Մանրամասներ</span>
                        <ArrowRight className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* ՔԱՅԼ 2՝ Մանրամասներ և Տեղեր (Դինամիկ դաշտեր ըստ ընտրված տեսակի + 0-ի ավտոմատ մաքրում) */}
                {createStep === 2 && (
                  <div className="space-y-5 animate-fade-up">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="block text-[15.5px] font-semibold text-[#E8EAF0]">
                          Միջոցառման անվանումը *
                        </label>
                        <input
                          type="text"
                          required
                          value={title}
                          onChange={(e) => {
                            setTitle(e.target.value);
                            if (createFieldErrors.title) {
                              setCreateFieldErrors((p) => ({ ...p, title: "" }));
                            }
                          }}
                          placeholder={selectedCategoryConfig.titlePlaceholder}
                          className={`mt-1.5 min-h-[52px] w-full rounded-2xl border bg-[#0B0D14] px-4 text-[17.5px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none ${
                            createFieldErrors.title
                              ? "border-[#EF4444]"
                              : "border-white/15"
                          }`}
                        />
                        {createFieldErrors.title && (
                          <p className="mt-1.5 text-[13.5px] font-semibold text-[#FCA5A5]">
                            {createFieldErrors.title}
                          </p>
                        )}
                      </div>

                      {/* Ամսաթիվ և Ժամ՝ հստակ տարանջատված մոբայլի համար + արագ ժամի ընտրություն */}
                      <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2 rounded-2xl border border-[#DBA354]/25 bg-[#0B0D14]/80 p-4">
                        <div className="space-y-1.5">
                          <label className="flex items-center gap-1.5 text-[15px] font-bold text-[#FAF6EE]">
                            <Calendar className="h-4.5 w-4.5 text-[#E8BA6B]" />
                            <span>Ամսաթիվ (Օր / Ամիս / Տարի) *</span>
                          </label>
                          <input
                            type="date"
                            required
                            value={eventDatePart}
                            onChange={(e) => {
                              setEventDatePart(e.target.value);
                              if (createFieldErrors.eventDatePart) {
                                setCreateFieldErrors((p) => ({
                                  ...p,
                                  eventDatePart: "",
                                }));
                              }
                            }}
                            className={`min-h-[52px] w-full rounded-xl border bg-[#111522] px-4 text-[17px] font-semibold text-white focus:border-[#E8BA6B] focus:outline-none ${
                              createFieldErrors.eventDatePart
                                ? "border-[#EF4444]"
                                : "border-white/15"
                            }`}
                          />
                          {createFieldErrors.eventDatePart ? (
                            <p className="text-[13.5px] font-semibold text-[#FCA5A5]">
                              {createFieldErrors.eventDatePart}
                            </p>
                          ) : (
                            eventDate && (
                              <p className="text-[13px] font-semibold text-[#ECC074]">
                                Ընտրված օր՝ {formatArmenianDate(eventDate)}
                              </p>
                            )
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <label className="flex items-center gap-1.5 text-[15px] font-bold text-[#FAF6EE]">
                            <Clock className="h-4.5 w-4.5 text-[#E8BA6B]" />
                            <span>Սկսման ժամը (Ժամ : Րոպե) *</span>
                          </label>
                          <input
                            type="time"
                            required
                            value={eventTimePart}
                            onChange={(e) => {
                              setEventTimePart(e.target.value);
                              if (createFieldErrors.eventTimePart) {
                                setCreateFieldErrors((p) => ({
                                  ...p,
                                  eventTimePart: "",
                                }));
                              }
                            }}
                            className={`min-h-[52px] w-full rounded-xl border bg-[#111522] px-4 text-[17px] font-semibold text-white focus:border-[#E8BA6B] focus:outline-none ${
                              createFieldErrors.eventTimePart
                                ? "border-[#EF4444]"
                                : "border-white/15"
                            }`}
                          />
                          {createFieldErrors.eventTimePart && (
                            <p className="text-[13.5px] font-semibold text-[#FCA5A5]">
                              {createFieldErrors.eventTimePart}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {QUICK_TIME_PRESETS.map((preset) => {
                              const active = eventTimePart === preset;
                              return (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => {
                                    setEventTimePart(preset);
                                    if (createFieldErrors.eventTimePart) {
                                      setCreateFieldErrors((p) => ({
                                        ...p,
                                        eventTimePart: "",
                                      }));
                                    }
                                  }}
                                  className={`min-h-[34px] rounded-lg px-2.5 text-[13px] font-bold transition cursor-pointer ${
                                    active
                                      ? "bg-[#E8BA6B] text-[#090A0E]"
                                      : "border border-white/12 bg-[#111522] text-[#C5CBD8] hover:border-[#DBA354]/60 hover:text-white"
                                  }`}
                                >
                                  {preset}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[15.5px] font-semibold text-[#E8EAF0]">
                          Վայրը / Հասցեն * (որոնեք կամ գրեք ձեռքով)
                        </label>
                        <VenueAutocompleteInput
                          required
                          value={locationName}
                          onChange={(val) => {
                            setLocationName(val);
                            if (createFieldErrors.locationName) {
                              setCreateFieldErrors((p) => ({
                                ...p,
                                locationName: "",
                              }));
                            }
                          }}
                          onSelectMapUrl={(url) => {
                            if (!mapUrl.trim()) {
                              setMapUrl(url);
                            }
                          }}
                          placeholder={selectedCategoryConfig.locationPlaceholder}
                          hasError={Boolean(createFieldErrors.locationName)}
                        />
                        {createFieldErrors.locationName && (
                          <p className="mt-1.5 text-[13.5px] font-semibold text-[#FCA5A5]">
                            {createFieldErrors.locationName}
                          </p>
                        )}
                      </div>

                      {/* 1 հոգանոց vs 1-ից ավելի անցագիր */}
                      <div className="sm:col-span-2 space-y-2 rounded-2xl border border-[#DBA354]/25 bg-[#0B0D14]/80 p-4">
                        <label className="block text-[15px] font-bold text-[#FAF6EE]">
                          Անցագրերի քանակը մեկ հրավերով
                        </label>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => setAllowMultiGuest(false)}
                            className={`rounded-xl border-2 p-3.5 text-left transition cursor-pointer ${
                              !allowMultiGuest
                                ? "border-[#F0C87C] bg-[#DBA354]/18 text-[#FAF6EE]"
                                : "border-white/12 bg-[#111522] text-[#C5CBD8] hover:border-[#DBA354]/50"
                            }`}
                          >
                            <p className="text-[15.5px] font-bold">
                              1 հոգանոց (միայն 1 անցագիր)
                            </p>
                            <p className="mt-0.5 text-[13px] text-[#B8BECB]">
                              Հյուրը չի կարող կողքին այլ մարդ կամ +1 ավելացնել
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => setAllowMultiGuest(true)}
                            className={`rounded-xl border-2 p-3.5 text-left transition cursor-pointer ${
                              allowMultiGuest
                                ? "border-[#F0C87C] bg-[#DBA354]/18 text-[#FAF6EE]"
                                : "border-white/12 bg-[#111522] text-[#C5CBD8] hover:border-[#DBA354]/50"
                            }`}
                          >
                            <p className="text-[15.5px] font-bold">
                              1-ից ավելի անցագիր (+1 / ընտանիքով)
                            </p>
                            <p className="mt-0.5 text-[13px] text-[#B8BECB]">
                              Հյուրը կարող է գրանցել նաև իր ընտանիքը կամ ընկերներին
                            </p>
                          </button>
                        </div>
                      </div>

                      {/* Հասանելիություն՝ Private (Փակ) vs Public (միայն Միջոցառումների համար) + Նկար */}
                      <div className="sm:col-span-2 space-y-3 rounded-2xl border border-[#DBA354]/25 bg-[#0B0D14]/80 p-4">
                        {newMode === "ticket_slot" ? (
                          <>
                            <label className="block text-[15px] font-bold text-[#FAF6EE]">
                              Հասանելիություն (Public / Private)
                            </label>
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              <button
                                type="button"
                                onClick={() => setIsPublicDraft(false)}
                                className={`rounded-xl border-2 p-3.5 text-left transition cursor-pointer ${
                                  !isPublicDraft
                                    ? "border-[#F0C87C] bg-[#DBA354]/18 text-[#FAF6EE]"
                                    : "border-white/12 bg-[#111522] text-[#C5CBD8] hover:border-[#DBA354]/50"
                                }`}
                              >
                                <p className="flex items-center gap-1.5 text-[15.5px] font-bold">
                                  <Lock className="h-4 w-4 text-[#E8BA6B]" />
                                  <span>Փակ (Private)</span>
                                </p>
                                <p className="mt-0.5 text-[13px] text-[#B8BECB]">
                                  Միայն Ձեր ուղարկած հղումով (չի երևում գլխավոր էջում)
                                </p>
                              </button>

                              <button
                                type="button"
                                onClick={() => setIsPublicDraft(true)}
                                className={`rounded-xl border-2 p-3.5 text-left transition cursor-pointer ${
                                  isPublicDraft
                                    ? "border-[#10B981] bg-[#10B981]/16 text-[#FAF6EE]"
                                    : "border-white/12 bg-[#111522] text-[#C5CBD8] hover:border-[#DBA354]/50"
                                }`}
                              >
                                <p className="flex items-center gap-1.5 text-[15.5px] font-bold">
                                  <Globe className="h-4 w-4 text-[#34D399]" />
                                  <span>Հանրային (Public)</span>
                                </p>
                                <p className="mt-0.5 text-[13px] text-[#B8BECB]">
                                  Ցուցադրվում է գլխավոր էջի «Բոլոր միջոցառումները» բաժնում
                                </p>
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#121622] px-3.5 py-2.5 text-[14px] text-[#D8DCE6]">
                            <Lock className="h-4 w-4 shrink-0 text-[#E8BA6B]" />
                            <span>
                              Անձնական տոները միշտ <strong>փակ են</strong> և
                              հասանելի են միայն Ձեր ուղարկած հղումով։
                            </span>
                          </div>
                        )}

                        {/* Միջոցառման նկար (Cover photo, ըստ ցանկության) */}
                        <div className="pt-1 space-y-2 border-t border-white/[0.08]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[14px] font-semibold text-[#D8DCE6]">
                              Միջոցառման նկար / շապիկ (ըստ ցանկության, մինչև 5 ՄԲ)
                            </span>
                            {coverImageUrlDraft && (
                              <button
                                type="button"
                                onClick={() => setCoverImageUrlDraft("")}
                                className="text-[13px] font-semibold text-[#FCA5A5] hover:underline cursor-pointer"
                              >
                                Հեռացնել նկարը
                              </button>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <label className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DBA354]/45 bg-[#121622] px-4 text-[14px] font-bold text-[#F3D192] transition hover:bg-[#DBA354]/15 cursor-pointer">
                              <FileImage className="h-4 w-4" />
                              <span>
                                {uploadingCover
                                  ? "Վերբեռնվում է..."
                                  : coverImageUrlDraft
                                  ? "Փոխել նկարը"
                                  : "Ընտրել նկար"}
                              </span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                disabled={uploadingCover}
                                onChange={(e) =>
                                  handleCoverFileUpload(
                                    e.target.files?.[0] || null
                                  )
                                }
                                className="hidden"
                              />
                            </label>
                            {coverImageUrlDraft && (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={coverImageUrlDraft}
                                alt="Նախադիտում"
                                className="h-14 w-24 rounded-xl border border-[#DBA354]/40 object-cover"
                              />
                            )}
                          </div>

                          {coverUploadError && (
                            <p className="text-[13.5px] font-semibold text-[#FCA5A5]">
                              {coverUploadError}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Սեղանների քանակ / Տեղեր մեկ սեղանում / Ընդհանուր տեղեր — առանց առաջատար 0-ների */}
                      <div className="sm:col-span-2 grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-2xl border border-[#DBA354]/25 bg-[#0B0D14]/80 p-4">
                        <div>
                          <label className="block text-[14.5px] font-semibold text-[#D8DCE6]">
                            Սեղանների քանակ
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={tablesCountInput}
                            onChange={(e) => {
                              handleTablesCountChange(e.target.value);
                              if (createFieldErrors.tablesCountInput) {
                                setCreateFieldErrors((p) => ({
                                  ...p,
                                  tablesCountInput: "",
                                }));
                              }
                            }}
                            placeholder="10"
                            className={`mt-1.5 min-h-[50px] w-full rounded-xl border bg-[#111522] px-3.5 text-[18px] font-bold text-[#FAF6EE] focus:border-[#E8BA6B] focus:outline-none ${
                              createFieldErrors.tablesCountInput
                                ? "border-[#EF4444]"
                                : "border-white/15"
                            }`}
                          />
                          {createFieldErrors.tablesCountInput && (
                            <p className="mt-1 text-[12.5px] font-semibold text-[#FCA5A5]">
                              {createFieldErrors.tablesCountInput}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-[14.5px] font-semibold text-[#D8DCE6]">
                            Տեղեր մեկ սեղանում
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={tableCapacityInput}
                            onChange={(e) => {
                              handleTableCapacityChange(e.target.value);
                              if (createFieldErrors.tableCapacityInput) {
                                setCreateFieldErrors((p) => ({
                                  ...p,
                                  tableCapacityInput: "",
                                }));
                              }
                            }}
                            placeholder="10"
                            className={`mt-1.5 min-h-[50px] w-full rounded-xl border bg-[#111522] px-3.5 text-[18px] font-bold text-[#FAF6EE] focus:border-[#E8BA6B] focus:outline-none ${
                              createFieldErrors.tableCapacityInput
                                ? "border-[#EF4444]"
                                : "border-white/15"
                            }`}
                          />
                          {createFieldErrors.tableCapacityInput && (
                            <p className="mt-1 text-[12.5px] font-semibold text-[#FCA5A5]">
                              {createFieldErrors.tableCapacityInput}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-[14.5px] font-semibold text-[#D8DCE6]">
                            Ընդհանուր տեղեր
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={totalCapacityInput}
                            onChange={(e) => {
                              setTotalCapacityInput(
                                sanitizePositiveIntInput(e.target.value, {
                                  allowZero: false,
                                  max: 5000,
                                })
                              );
                              if (createFieldErrors.totalCapacityInput) {
                                setCreateFieldErrors((p) => ({
                                  ...p,
                                  totalCapacityInput: "",
                                }));
                              }
                            }}
                            placeholder="100"
                            className={`mt-1.5 min-h-[50px] w-full rounded-xl border bg-[#111522] px-3.5 text-[18px] font-extrabold text-[#ECC074] focus:border-[#E8BA6B] focus:outline-none ${
                              createFieldErrors.totalCapacityInput
                                ? "border-[#EF4444]"
                                : "border-[#DBA354]/45"
                            }`}
                          />
                          {createFieldErrors.totalCapacityInput && (
                            <p className="mt-1 text-[12.5px] font-semibold text-[#FCA5A5]">
                              {createFieldErrors.totalCapacityInput}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Դինամիկ դաշտեր՝ Dress code և Տարիքային սահմանափակում */}
                      {selectedCategoryConfig.showDressCode && (
                        <div>
                          <label className="flex items-center gap-1.5 text-[15.5px] font-semibold text-[#E8EAF0]">
                            <Shirt className="h-4 w-4 text-[#E8BA6B]" />
                            <span>Dress code</span>
                          </label>
                          <input
                            type="text"
                            value={dressCode}
                            onChange={(e) => setDressCode(e.target.value)}
                            placeholder={
                              selectedCategoryConfig.dressCodePlaceholder ||
                              "Օրինակ՝ Smart Casual"
                            }
                            className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#0B0D14] px-4 text-[16.5px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                          />
                        </div>
                      )}

                      {selectedCategoryConfig.showAgeRestriction && (
                        <div>
                          <label className="flex items-center gap-1.5 text-[15.5px] font-semibold text-[#E8EAF0]">
                            <ShieldAlert className="h-4 w-4 text-[#E8BA6B]" />
                            <span>Տարիքային սահմանափակում</span>
                          </label>
                          <select
                            value={ageRestriction}
                            onChange={(e) => setAgeRestriction(e.target.value)}
                            className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-white/15 bg-[#0B0D14] px-4 text-[16.5px] font-semibold text-white focus:border-[#E8BA6B] focus:outline-none"
                          >
                            {AGE_RESTRICTION_OPTIONS.map((opt) => (
                              <option
                                key={opt.value || "none"}
                                value={opt.value}
                                className="bg-[#0B0D14] text-white"
                              >
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Քարտեզի հղում */}
                      <div className="sm:col-span-2">
                        <label className="block text-[15px] font-semibold text-[#D8DCE6]">
                          Քարտեզի հղում (ըստ ցանկության)
                        </label>
                        <input
                          type="url"
                          value={mapUrl}
                          onChange={(e) => setMapUrl(e.target.value)}
                          placeholder="https://maps.google.com/..."
                          className="mt-1.5 min-h-[50px] w-full rounded-2xl border border-white/15 bg-[#0B0D14] px-4 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                        />
                      </div>

                      {/* Տոմսի արժեք և վճարման տվյալներ (միայն վճարովի/ժամանցային տեսակների համար) */}
                      {selectedCategoryConfig.showPricing && (
                        <div className="sm:col-span-2 space-y-4 rounded-2xl border border-white/10 bg-[#0B0D14]/80 p-4">
                          <div className="grid gap-3.5 sm:grid-cols-2">
                            <div>
                              <label className="block text-[15px] font-semibold text-[#E8EAF0]">
                                Տոմսի արժեք (֏, դատարկ = անվճար)
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={priceAmdInput}
                                onChange={(e) =>
                                  setPriceAmdInput(
                                    sanitizePositiveIntInput(e.target.value, {
                                      allowZero: true,
                                      max: 5000000,
                                    })
                                  )
                                }
                                placeholder="0 (Անվճար)"
                                className="mt-1.5 min-h-[50px] w-full rounded-xl border border-white/15 bg-[#111522] px-4 text-[17.5px] font-bold text-[#FAF6EE] placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[15px] font-semibold text-[#E8EAF0]">
                                Սպասարկման վճար (֏, ըստ ցանկության)
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={serviceFeeAmdInput}
                                onChange={(e) =>
                                  setServiceFeeAmdInput(
                                    sanitizePositiveIntInput(e.target.value, {
                                      allowZero: true,
                                      max: 500000,
                                    })
                                  )
                                }
                                placeholder="0"
                                className="mt-1.5 min-h-[50px] w-full rounded-xl border border-white/15 bg-[#111522] px-4 text-[17.5px] font-bold text-[#FAF6EE] placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                              />
                            </div>
                          </div>

                          {(Number(priceAmdInput) || 0) > 0 && (
                            <div>
                              <label className="block text-[15px] font-semibold text-[#E8EAF0]">
                                Վճարման տվյալներ (Idram կամ բանկային քարտ)
                              </label>
                              <textarea
                                rows={2}
                                value={paymentDetails}
                                onChange={(e) => {
                                  setPaymentDetails(e.target.value);
                                  if (createFieldErrors.paymentDetails) {
                                    setCreateFieldErrors((p) => ({
                                      ...p,
                                      paymentDetails: "",
                                    }));
                                  }
                                }}
                                placeholder="Օրինակ՝ Իդրամ՝ 104829510 կամ քարտի համարը և ստացողի անունը"
                                className={`mt-1.5 w-full rounded-xl border bg-[#111522] p-3.5 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none ${
                                  createFieldErrors.paymentDetails
                                    ? "border-[#EF4444]"
                                    : "border-white/15"
                                }`}
                              />
                              {createFieldErrors.paymentDetails && (
                                <p className="mt-1 text-[13px] font-semibold text-[#FCA5A5]">
                                  {createFieldErrors.paymentDetails}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Օրվա ժամանակացույց (Եկեղեցի, Սրահ — միայն համապատասխան կատեգորիաների համար) */}
                      {selectedCategoryConfig.showSchedule && (
                        <div className="sm:col-span-2 space-y-3 rounded-2xl border border-white/10 bg-[#0B0D14]/80 p-4">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[16px] font-bold text-[#FAF6EE]">
                              Օրվա ժամանակացույց (Եկեղեցի, Ռեստորան / Սրահ)
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setScheduleDrafts((prev) => [
                                  ...prev,
                                  { time: "19:00", title: "", location: "" },
                                ])
                              }
                              className="rounded-xl border border-[#DBA354]/50 px-3 py-1.5 text-[14px] font-semibold text-[#F3D192] hover:bg-[#DBA354]/12 cursor-pointer"
                            >
                              + Ավելացնել
                            </button>
                          </div>
                          {scheduleDrafts.map((item, idx) => (
                            <div
                              key={idx}
                              className="grid gap-2 sm:grid-cols-12 items-center"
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
                                className="min-h-[46px] rounded-xl border border-white/15 bg-[#111522] px-3 text-[15.5px] text-white sm:col-span-2"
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
                                className="min-h-[46px] rounded-xl border border-white/15 bg-[#111522] px-3 text-[15.5px] text-white sm:col-span-4"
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
                                placeholder="Հասցեն"
                                className="min-h-[46px] rounded-xl border border-white/15 bg-[#111522] px-3 text-[15.5px] text-white sm:col-span-5"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setScheduleDrafts((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  )
                                }
                                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-[#EF4444] cursor-pointer"
                              >
                                <Trash2 className="h-4.5 w-4.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Հրավերի տեքստ + Պատրաստի տեքստերի օրինակներ ըստ առիթի */}
                      <div className="sm:col-span-2 space-y-2.5">
                        <label className="block text-[15.5px] font-bold text-[#FAF6EE]">
                          Հրավերի տեքստ՝ ուղղված հյուրերին (ըստ ցանկության)
                        </label>

                        {selectedCategoryConfig.organizerInviteTemplates.length >
                          0 && (
                          <div className="space-y-1.5">
                            <p className="text-[13px] font-semibold text-[#C8B898]">
                              Պատրաստի տեքստեր «{selectedCategoryConfig.shortLabel}»-ի
                              համար (սեղմեք՝ ավտոմատ տեղադրելու համար)
                            </p>
                            <div className="flex flex-col gap-2">
                              {selectedCategoryConfig.organizerInviteTemplates.map(
                                (tpl, idx) => {
                                  const selected =
                                    description.trim() === tpl.trim();
                                  return (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() => setDescription(tpl)}
                                      className={`rounded-xl border px-3.5 py-2.5 text-left text-[14px] leading-snug transition cursor-pointer ${
                                        selected
                                          ? "border-[#E8BA6B] bg-[#DBA354]/20 font-semibold text-[#FAF6EE]"
                                          : "border-white/12 bg-[#0B0D14]/85 text-[#C5CBD8] hover:border-[#DBA354]/55 hover:text-white"
                                      }`}
                                    >
                                      «{tpl}»
                                    </button>
                                  );
                                }
                              )}
                            </div>
                          </div>
                        )}

                        <textarea
                          rows={3}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder={selectedCategoryConfig.descriptionPlaceholder}
                          className="w-full rounded-2xl border border-white/15 bg-[#0B0D14] p-3.5 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap justify-between gap-3 border-t border-white/10 pt-4">
                      <button
                        type="button"
                        onClick={() => goToCreateStep(1)}
                        className="btn-secondary-dark inline-flex items-center gap-2 px-5 cursor-pointer"
                      >
                        <ArrowLeft className="h-4.5 w-4.5" />
                        <span>Նախորդ էջ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!validateStep2Fields()) return;
                          goToCreateStep(3);
                        }}
                        className="btn-brand inline-flex items-center gap-2 px-7 cursor-pointer"
                      >
                        <span>Հաջորդ քայլ՝ Գաղտնիություն</span>
                        <ArrowRight className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* ՔԱՅԼ 3՝ Գաղտնիություն և Հղում */}
                {createStep === 3 && (
                  <div className="space-y-5 animate-fade-up">
                    <div className="rounded-2xl border border-[#DBA354]/35 bg-[#0B0D14]/85 p-5 space-y-3">
                      <div className="flex items-center gap-2.5 text-[#F3D192]">
                        <Lock className="h-5 w-5 shrink-0" />
                        <p className="text-[16.5px] font-bold">
                          Գաղտնիություն և եզակի հղումներ
                        </p>
                      </div>
                      <p className="text-[14.5px] leading-relaxed text-[#C5CBD8]">
                        Ստեղծելուն պես կստանաք <strong>հյուրերի եզակի հղումը</strong> և{" "}
                        <strong>գաղտնի կառավարման հղումը (Magic Link + PIN)</strong>։
                        Միջոցառումը փակ է և չի երևում կայքի գլխավոր էջում։
                      </p>

                      {/* Ամփոփում 1 հայացքով */}
                      <div className="grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-4 text-[13.5px]">
                        <div className="rounded-xl border border-white/10 bg-[#111522] p-3">
                          <p className="text-[#98A0B3]">Տեսակ</p>
                          <p className="mt-0.5 font-bold text-[#FAF6EE]">
                            {selectedCategoryConfig.shortLabel}
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-[#111522] p-3">
                          <p className="text-[#98A0B3]">Տեղեր</p>
                          <p className="mt-0.5 font-bold text-[#ECC074]">
                            {Number(totalCapacityInput) || 80} տեղ
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-[#111522] p-3">
                          <p className="text-[#98A0B3]">Սեղան / աթոռ</p>
                          <p className="mt-0.5 font-bold text-[#FAF6EE]">
                            {Number(tablesCountInput) || 10} ×{" "}
                            {Number(tableCapacityInput) || 10}
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-[#111522] p-3">
                          <p className="text-[#98A0B3]">Մուտք / Անցագիր</p>
                          <p className="mt-0.5 font-bold text-[#6EE7B7]">
                            {newMode === "ticket_slot" &&
                            (Number(priceAmdInput) || 0) > 0
                              ? formatAmd(Number(priceAmdInput))
                              : "Անվճար"}{" "}
                            • {allowMultiGuest ? "+1 / Խմբով" : "1 հոգանոց"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Ըստ ցանկության՝ Telegram ծանուցում և ժամային սլոթեր */}
                    <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0B0D14]/75 p-4">
                      <div>
                        <label className="block text-[15px] font-semibold text-[#E8EAF0]">
                          Telegram ծանուցումների համար (ըստ ցանկության)
                        </label>
                        <input
                          type="text"
                          value={organizerTelegramDraft}
                          onChange={(e) =>
                            setOrganizerTelegramDraft(e.target.value)
                          }
                          placeholder="Օրինակ՝ 512345678 կամ @organizator"
                          className="mt-1.5 min-h-[50px] w-full rounded-xl border border-white/15 bg-[#111522] px-4 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                        />
                      </div>

                      {newMode === "ticket_slot" && (
                        <div className="space-y-2.5 border-t border-white/10 pt-3.5">
                          <div className="flex items-center justify-between">
                            <p className="text-[15.5px] font-bold text-[#FAF6EE]">
                              Ժամային սլոթեր (ըստ ցանկության)
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setSlotDrafts((prev) => [
                                  ...prev,
                                  {
                                    slot_label: "19:00 - 21:00",
                                    capacityInput: "20",
                                  },
                                ])
                              }
                              className="rounded-xl border border-[#DBA354]/50 px-3 py-1.5 text-[14px] font-semibold text-[#F3D192] hover:bg-[#DBA354]/12 cursor-pointer"
                            >
                              + Ավելացնել ժամ
                            </button>
                          </div>
                          {slotDrafts.map((slot, idx) => (
                            <div
                              key={idx}
                              className="grid gap-2 sm:grid-cols-12 items-center"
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
                                placeholder="Օր․՝ 19:00 - 21:00"
                                className="min-h-[46px] rounded-xl border border-white/15 bg-[#111522] px-3 text-[15.5px] text-white sm:col-span-7"
                              />
                              <input
                                type="text"
                                inputMode="numeric"
                                value={slot.capacityInput}
                                onChange={(e) => {
                                  const next = [...slotDrafts];
                                  next[idx] = {
                                    ...next[idx],
                                    capacityInput: sanitizePositiveIntInput(
                                      e.target.value,
                                      { allowZero: false, max: 2000 }
                                    ),
                                  };
                                  setSlotDrafts(next);
                                }}
                                placeholder="Տեղերի քանակ"
                                className="min-h-[46px] rounded-xl border border-white/15 bg-[#111522] px-3 text-[15.5px] font-bold text-white sm:col-span-4"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setSlotDrafts((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  )
                                }
                                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-[#EF4444] cursor-pointer"
                              >
                                <Trash2 className="h-4.5 w-4.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap justify-between gap-3 border-t border-white/10 pt-4">
                      <button
                        type="button"
                        onClick={() => goToCreateStep(2)}
                        className="btn-secondary-dark inline-flex items-center gap-2 px-5 cursor-pointer"
                      >
                        <ArrowLeft className="h-4.5 w-4.5" />
                        <span>Նախորդ էջ</span>
                      </button>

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
                    </div>
                  </div>
                )}

                {createError && (
                  <p className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-4 text-[15.5px] font-semibold text-[#FCA5A5]">
                    {createError}
                  </p>
                )}
              </form>
            )}

            {/* Կազմակերպչի սեփական իրադարձությունների կոմպակտ ցանկը */}
            {events.length > 0 && (
              <div className="space-y-3.5 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[19px] font-bold text-[#FAF6EE]">
                    Իմ հրավերները ({events.length})
                  </h2>
                  {!showCreateForm && (
                    <button
                      type="button"
                      onClick={openCreateForm}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#DBA354]/45 bg-[#DBA354]/12 px-4 text-[14.5px] font-bold text-[#F3D192] hover:bg-[#DBA354]/20 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Ստեղծել նոր հրավեր</span>
                    </button>
                  )}
                </div>
                <div className="grid gap-4 md:grid-cols-2">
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
                        <span className="rounded-full border border-[#DBA354]/45 bg-[#DBA354]/12 px-3 py-1 text-[13px] font-semibold text-[#F3D192]">
                          {getEventCategoryConfig(ev.event_category, ev.mode).label}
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
                          setActiveTab("overview");
                          if (typeof window !== "undefined") {
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }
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
          </div>
        )}
        </>
        )}
          </>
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
