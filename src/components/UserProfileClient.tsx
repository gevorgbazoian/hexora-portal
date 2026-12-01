"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Ticket,
  User,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { PhoneInputWithCountry } from "@/components/PhoneInputWithCountry";
import { HexoraSignatureBar } from "@/components/SiteFooter";
import {
  AdminUserEventSummary,
  OrganizerTrack,
  PublicOrganizer,
  UserProfileSnapshot,
} from "@/types/portal";
import { validateOrganizerContactInput } from "@/lib/contact-validation";
import { formatArmenianDate, formatArmenianTime } from "@/lib/format";

const GUEST_PROFILE_STORAGE_KEY = "hexora_guest_profile";
const SAVED_MANAGE_LINKS_KEY = "hexora_saved_manage_links";
const EVENT_PASS_PREFIX = "hexora_event_pass_";

interface SavedManageLinkItem {
  id: string;
  title: string;
  slug: string;
  manage_token: string;
  manage_pin?: string;
}

interface SavedEventPassMeta {
  passCode: string;
  groupCode: string;
  guestName: string;
  guestContact: string;
  wishText?: string;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "Հ";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function readLocalPassCodes(): string[] {
  if (typeof window === "undefined") return [];
  const codes: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(EVENT_PASS_PREFIX)) continue;
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<SavedEventPassMeta>;
      if (parsed?.passCode) {
        codes.push(String(parsed.passCode).trim().toUpperCase());
      }
    }
  } catch {
    // ignore storage errors
  }
  return Array.from(new Set(codes));
}

function readLocalGuestProfile(): { guestName: string; guestContact: string } {
  if (typeof window === "undefined") {
    return { guestName: "", guestContact: "" };
  }
  try {
    const raw = window.localStorage.getItem(GUEST_PROFILE_STORAGE_KEY);
    if (!raw) return { guestName: "", guestContact: "" };
    const parsed = JSON.parse(raw) as {
      guestName?: string;
      guestContact?: string;
    };
    return {
      guestName: String(parsed?.guestName || "").trim(),
      guestContact: String(parsed?.guestContact || "").trim(),
    };
  } catch {
    return { guestName: "", guestContact: "" };
  }
}

function readLocalManageLinks(): SavedManageLinkItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_MANAGE_LINKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedManageLinkItem =>
        Boolean(item && item.slug && item.manage_token)
    );
  } catch {
    return [];
  }
}

export function UserProfileClient({
  initialProfile,
}: {
  initialProfile: UserProfileSnapshot;
}) {
  const [profile, setProfile] = useState<UserProfileSnapshot>(initialProfile);
  const [localName, setLocalName] = useState("");
  const [localContact, setLocalContact] = useState("");
  const [localManageLinks, setLocalManageLinks] = useState<
    SavedManageLinkItem[]
  >([]);
  const [devicePassCodes, setDevicePassCodes] = useState<string[]>([]);
  const [clientOrigin, setClientOrigin] = useState("");
  const [loading, setLoading] = useState(false);

  // Միասնական Մուտք / Գրանցում վիճակ (հեռախոսահամար + 4-նիշ PIN)
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [authName, setAuthName] = useState("");
  const [authContactMode, setAuthContactMode] = useState<"phone" | "email">(
    "phone"
  );
  const [authContact, setAuthContact] = useState("");
  const [authPin, setAuthPin] = useState("");
  const [authTrack, setAuthTrack] = useState<OrganizerTrack>(
    "personal_celebrations"
  );
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(initialProfile.name || "");
  const [editContact, setEditContact] = useState(initialProfile.contact || "");
  const [editContactMode, setEditContactMode] = useState<"phone" | "email">(
    initialProfile.contact?.includes("@") ? "email" : "phone"
  );
  const [editTelegram, setEditTelegram] = useState(
    initialProfile.organizer?.telegram_target || ""
  );
  const [editPaymentDetails, setEditPaymentDetails] = useState(
    initialProfile.organizer?.default_payment_details || ""
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  // Cross-device pass lookup state
  const [showLookup, setShowLookup] = useState(false);
  const [lookupContact, setLookupContact] = useState("");
  const [lookupName, setLookupName] = useState("");
  const [lookupOrderCode, setLookupOrderCode] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const syncFromServer = useCallback(async (codes: string[]) => {
    setLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passCodes: codes }),
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.profile) {
          setProfile(data.profile);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setClientOrigin(window.location.origin);
    const savedGuest = readLocalGuestProfile();
    const savedCodes = readLocalPassCodes();
    const savedLinks = readLocalManageLinks();
    setLocalName(savedGuest.guestName);
    setLocalContact(savedGuest.guestContact);
    setDevicePassCodes(savedCodes);
    setLocalManageLinks(savedLinks);
    if (savedGuest.guestName) setAuthName((prev) => prev || savedGuest.guestName);
    if (savedGuest.guestContact) {
      setAuthContact((prev) => prev || savedGuest.guestContact);
      if (
        savedGuest.guestContact.includes("@") &&
        !savedGuest.guestContact.startsWith("@")
      ) {
        setAuthContactMode("email");
      }
    }
    if (savedCodes.length > 0 || initialProfile.role === "organizer") {
      syncFromServer(savedCodes);
    }
  }, [initialProfile.role, syncFromServer]);

  const effectiveName = profile.name || localName || "Հյուր";
  const effectiveContact = profile.contact || localContact || "";
  const isEmailContact =
    effectiveContact.includes("@") && !effectiveContact.startsWith("@");
  const phoneForCall =
    !isEmailContact && effectiveContact && !effectiveContact.startsWith("@")
      ? effectiveContact.replace(/[^\d+]/g, "")
      : "";

  const allPassCodes = useMemo(() => {
    return Array.from(
      new Set([
        ...devicePassCodes,
        ...profile.participations.map((p) => p.pass_code.toUpperCase()),
      ])
    );
  }, [devicePassCodes, profile.participations]);

  const mergedCreatedEvents = useMemo<AdminUserEventSummary[]>(() => {
    const map = new Map<string, AdminUserEventSummary>();
    for (const ev of profile.created_events) {
      map.set(ev.slug, ev);
    }
    for (const link of localManageLinks) {
      if (!map.has(link.slug)) {
        map.set(link.slug, {
          id: link.id || link.slug,
          title: link.title || link.slug,
          slug: link.slug,
          manage_token: link.manage_token,
          manage_pin: link.manage_pin || "",
          mode: "invitation",
          created_at: "",
        });
      }
    }
    return Array.from(map.values());
  }, [profile.created_events, localManageLinks]);

  function openEditMode() {
    const startName = profile.name || localName || "";
    const startContact = profile.contact || localContact || "";
    setEditName(startName);
    setEditContact(startContact);
    setEditContactMode(
      startContact.includes("@") && !startContact.startsWith("@")
        ? "email"
        : "phone"
    );
    setEditTelegram(profile.organizer?.telegram_target || "");
    setEditPaymentDetails(profile.organizer?.default_payment_details || "");
    setSaveError(null);
    setSaveSuccess(null);
    setIsEditing(true);
  }

  async function handleCopy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // ignore
    }
  }

  function syncLocalStorageAfterEdit(nextName: string, nextContact: string) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        GUEST_PROFILE_STORAGE_KEY,
        JSON.stringify({
          guestName: nextName,
          guestContact: nextContact,
        })
      );
      for (const p of profile.participations) {
        if (!p.event_slug) continue;
        const key = `${EVENT_PASS_PREFIX}${p.event_slug}`;
        const raw = window.localStorage.getItem(key);
        const existing = raw ? JSON.parse(raw) : {};
        window.localStorage.setItem(
          key,
          JSON.stringify({
            ...existing,
            passCode: p.pass_code,
            groupCode: existing.groupCode || p.order_code,
            guestName: nextName,
            guestContact: nextContact,
          })
        );
      }
    } catch {
      // ignore storage errors
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(null);

    const trimmedName = editName.trim();
    const trimmedContact = editContact.trim();

    if (trimmedName.length < 2) {
      setSaveError("Խնդրում ենք մուտքագրել առնվազն 2 նիշից բաղկացած անուն։");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          contact: trimmedContact,
          telegram_target:
            profile.role === "organizer" ? editTelegram.trim() : undefined,
          default_payment_details:
            profile.role === "organizer"
              ? editPaymentDetails.trim()
              : undefined,
          passCodes: allPassCodes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || "Չհաջողվեց պահպանել փոփոխությունները։");
        setSaving(false);
        return;
      }

      const finalName = data.name || trimmedName;
      const finalContact = data.contact ?? trimmedContact;

      setLocalName(finalName);
      setLocalContact(finalContact);
      syncLocalStorageAfterEdit(finalName, finalContact);

      if (data.profile) {
        setProfile(data.profile);
      }
      setIsEditing(false);
      setSaveSuccess(
        "Ձեր տվյալները հաջողությամբ թարմացվեցին նաև հյուրերի ցանկում, QR անցագրերում և ադմին վահանակում։"
      );
    } catch {
      setSaveError("Կապի խնդիր։ Խնդրում ենք փորձել կրկին։");
    } finally {
      setSaving(false);
    }
  }

  async function handleProfileAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);

    if (authTab === "register" && authName.trim().length < 2) {
      setAuthError("Խնդրում ենք մուտքագրել Ձեր անուն-ազգանունը։");
      return;
    }

    const contactCheck = validateOrganizerContactInput(authContact);
    if (!contactCheck.valid) {
      setAuthError(
        contactCheck.error || "Խնդրում ենք նշել ճիշտ հեռախոսահամար կամ էլ․ փոստ։"
      );
      return;
    }

    if (!/^\d{4}$/.test(authPin.trim())) {
      setAuthError("PIN կոդը պետք է կազմված լինի ճիշտ 4 թվանշանից (օր․՝ 2580)։");
      return;
    }

    setAuthLoading(true);
    try {
      const res = await fetch("/api/organizer/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: authTab,
          name: authTab === "register" ? authName.trim() : undefined,
          contact: contactCheck.formatted,
          branch_track: authTab === "register" ? authTrack : undefined,
          password: authPin.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Սխալ տվյալներ։ Ստուգեք համարը և 4-նիշ PIN-ը։");
        return;
      }

      const org = data.organizer as PublicOrganizer;
      setAuthPin("");
      setLocalName(org.name);
      setLocalContact(org.contact);
      try {
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            GUEST_PROFILE_STORAGE_KEY,
            JSON.stringify({ guestName: org.name, guestContact: org.contact })
          );
        }
      } catch {
        // ignore
      }
      await syncFromServer(allPassCodes);
      setSaveSuccess(
        authTab === "register"
          ? "Ձեր հաշիվը ստեղծվեց․ այժմ կարող եք կառավարել Ձեր պրոֆիլն ու կաբինետը։"
          : "Բարի վերադարձ․ Դուք մուտք գործեցիք Ձեր պրոֆիլ և կաբինետ։"
      );
    } catch {
      setAuthError("Կապի խնդիր։ Խնդրում ենք փորձել կրկին։");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleProfileLogout() {
    await fetch("/api/organizer/auth", { method: "DELETE" });
    setSaveSuccess(null);
    await syncFromServer(devicePassCodes);
  }

  async function handleLookupSubmit(e: React.FormEvent) {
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
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passCodes: allPassCodes,
          lookupContact: lookupContact.trim(),
          lookupName: lookupName.trim(),
          lookupOrderCode: lookupOrderCode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.profile) {
        setLookupMessage("Որոնումը չհաջողվեց։ Փորձեք կրկին։");
        return;
      }

      const found = data.profile as UserProfileSnapshot;
      if (found.participations.length === 0) {
        setLookupMessage(
          "Այս տվյալներով գրանցված անցագիր չի գտնվել։ Ստուգեք անունը, համարը կամ կոդը։"
        );
        return;
      }

      // Պահպանում ենք գտնված անցագրերը այս սարքում
      const nextCodes = Array.from(
        new Set([
          ...allPassCodes,
          ...found.participations.map((p) => p.pass_code.toUpperCase()),
        ])
      );
      setDevicePassCodes(nextCodes);
      setProfile(found);

      if (typeof window !== "undefined") {
        try {
          if (found.name || found.contact) {
            window.localStorage.setItem(
              GUEST_PROFILE_STORAGE_KEY,
              JSON.stringify({
                guestName: found.name,
                guestContact: found.contact,
              })
            );
            setLocalName(found.name);
            setLocalContact(found.contact);
          }
          for (const p of found.participations) {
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

      setLookupMessage(
        `Գտնվեց ${found.participations.length} մասնակցություն և պահպանվեց Ձեր պրոֆիլում։`
      );
      setShowLookup(false);
    } catch {
      setLookupMessage("Կապի խնդիր։ Խնդրում ենք փորձել կրկին։");
    } finally {
      setLookupLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#08090D] text-[#F5F2EB] pb-16">
      {/* Վերին նավիգացիա */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0D13]/92 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-3.5">
          <BrandMark />
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => syncFromServer(allPassCodes)}
              disabled={loading}
              className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-xl border border-white/15 bg-[#121622] text-slate-200 hover:border-[#E8BA6B] cursor-pointer"
              title="Թարմացնել պրոֆիլը"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>
            <Link
              href="/organizer"
              className="btn-secondary-dark inline-flex !min-h-[38px] items-center gap-1.5 whitespace-nowrap !rounded-xl px-2.5 !text-[12.5px] sm:!min-h-[44px] sm:!rounded-[15px] sm:px-4 sm:!text-[15px]"
            >
              <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#E8BA6B] shrink-0" />
              <span className="sm:hidden">Կաբինետ</span>
              <span className="hidden sm:inline">Իմ կաբինետը</span>
            </Link>
            {profile.role === "organizer" && (
              <button
                type="button"
                onClick={handleProfileLogout}
                className="inline-flex h-9 sm:h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-[#121622] px-2.5 sm:px-3.5 text-[13px] font-semibold text-slate-200 hover:border-[#EF4444] hover:text-[#FCA5A5] cursor-pointer"
                title="Ելք հաշվից"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Ելք</span>
              </button>
            )}
            <Link
              href="/"
              className="hidden md:inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-[#121622] px-3.5 text-[14px] font-medium text-slate-200 hover:border-[#E8BA6B]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Գլխավոր</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 sm:pt-8 space-y-6">
        {/* Վերնագիր */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif-armenian text-[28px] font-bold text-[#FAF6EE] sm:text-[34px]">
              Իմ պրոֆիլը
            </h1>
            <p className="mt-1 text-[16px] text-slate-300">
              Ձեր տվյալները, կազմակերպած առիթները և բոլոր QR անցագրերը՝ մեկ
              տեղում։
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowLookup((v) => !v)}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#DBA354]/40 bg-[#DBA354]/10 px-4 text-[14px] font-bold text-[#F3D192] hover:bg-[#DBA354]/20 cursor-pointer"
          >
            <Search className="h-4 w-4" />
            <span>Գտնել իմ անցագրերը այլ սարքից</span>
          </button>
        </div>

        {/* Հաջողության հաղորդագրություն */}
        {saveSuccess && (
          <div className="flex items-start gap-3 rounded-2xl border border-[#10B981]/40 bg-[#10B981]/12 p-4 text-[15px] font-medium text-[#6EE7B7]">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]" />
            <span>{saveSuccess}</span>
          </div>
        )}

        {/* Միասնական Մուտք / Գրանցում քարտ՝ եթե օգտատերը դեռ մուտք գործած չէ */}
        {profile.role !== "organizer" && (
          <section className="rounded-3xl border border-[#DBA354]/40 bg-[#121622] p-5 sm:p-7 shadow-xl space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-serif-armenian text-[22px] font-bold text-[#FAF6EE]">
                  Մուտք կամ Գրանցում
                </h2>
                <p className="mt-1 text-[14.5px] text-slate-300">
                  Մուտք գործեք Ձեր հեռախոսահամարով և 4-նիշ PIN կոդով՝ տեսնելու
                  Ձեր կազմակերպած առիթները, կաբինետը և բոլոր QR անցագրերը։
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#DBA354]/25 bg-[#0B0D13] p-1 sm:w-64 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("login");
                    setAuthError(null);
                  }}
                  className={`min-h-[42px] rounded-xl text-[14.5px] font-bold transition cursor-pointer ${
                    authTab === "login"
                      ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E]"
                      : "text-slate-300 hover:text-white"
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
                  className={`min-h-[42px] rounded-xl text-[14.5px] font-bold transition cursor-pointer ${
                    authTab === "register"
                      ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E]"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Գրանցում
                </button>
              </div>
            </div>

            <form onSubmit={handleProfileAuthSubmit} className="space-y-4">
              {authTab === "register" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[14.5px] font-semibold text-slate-200">
                      Ձեր անուն-ազգանունը
                    </label>
                    <input
                      type="text"
                      required
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Օրինակ՝ Արամ Սարգսյան"
                      className="mt-1.5 min-h-[50px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[16.5px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[14.5px] font-semibold text-slate-200">
                      Ուղղություն
                    </label>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setAuthTrack("personal_celebrations")}
                        className={`min-h-[50px] rounded-2xl border px-3 text-[13.5px] font-bold transition cursor-pointer ${
                          authTrack === "personal_celebrations"
                            ? "border-[#E8BA6B] bg-[#DBA354]/20 text-[#F3D192]"
                            : "border-white/15 bg-[#0B0D13] text-slate-300"
                        }`}
                      >
                        Անձնական տոներ
                      </button>
                      <button
                        type="button"
                        onClick={() => setAuthTrack("events_slots")}
                        className={`min-h-[50px] rounded-2xl border px-3 text-[13.5px] font-bold transition cursor-pointer ${
                          authTrack === "events_slots"
                            ? "border-[#E8BA6B] bg-[#DBA354]/20 text-[#F3D192]"
                            : "border-white/15 bg-[#0B0D13] text-slate-300"
                        }`}
                      >
                        Միջոցառումներ
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-[14.5px] font-semibold text-slate-200">
                      {authContactMode === "phone"
                        ? "Հեռախոսահամար"
                        : "Էլ․ փոստ"}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthContactMode((m) =>
                          m === "phone" ? "email" : "phone"
                        );
                        setAuthContact("");
                      }}
                      className="text-[12.5px] font-semibold text-[#E8BA6B] hover:underline cursor-pointer"
                    >
                      {authContactMode === "phone"
                        ? "Էլ․ փոստով"
                        : "Հեռախոսահամարով"}
                    </button>
                  </div>
                  <div className="mt-1.5">
                    {authContactMode === "phone" ? (
                      <PhoneInputWithCountry
                        required
                        compact
                        value={authContact}
                        onChange={setAuthContact}
                      />
                    ) : (
                      <input
                        type="email"
                        required
                        value={authContact}
                        onChange={(e) => setAuthContact(e.target.value)}
                        placeholder="name@example.com"
                        className="min-h-[50px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[16.5px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[14.5px] font-semibold text-slate-200">
                    4-նիշ PIN կոդ (միայն թվանշաններ)
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    pattern="\d{4}"
                    maxLength={4}
                    required
                    value={authPin}
                    onChange={(e) =>
                      setAuthPin(e.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                    placeholder="Օրինակ՝ 2580"
                    className="mt-1.5 min-h-[50px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[19px] font-bold tracking-[0.25em] text-white placeholder:tracking-normal placeholder:font-normal placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                  />
                </div>
              </div>

              {authError && (
                <div className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3.5 text-[14.5px] text-[#FCA5A5]">
                  {authError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={authLoading}
                  className="btn-brand inline-flex min-h-[48px] items-center justify-center gap-2 px-6 text-[15px] cursor-pointer"
                >
                  {authTab === "login" ? (
                    <>
                      <KeyRound className="h-4 w-4" />
                      <span>
                        {authLoading
                          ? "Մուտք..."
                          : "Մուտք իմ պրոֆիլ և կաբինետ"}
                      </span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      <span>
                        {authLoading ? "Ստեղծվում է..." : "Գրանցվել"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Անձնական պրոֆիլի հիմնական քարտ + Edit */}
        <section className="rounded-3xl border border-[#DBA354]/30 bg-[#121622] p-5 sm:p-7 shadow-xl space-y-5">
          {!isEditing ? (
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#DBA354]/50 bg-gradient-to-br from-[#F0C87C]/25 via-[#DAA04C]/15 to-[#0B0D13] text-[22px] font-extrabold text-[#F3D192]">
                  {getInitials(effectiveName)}
                </div>

                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[22px] font-bold text-[#FAF6EE] break-words sm:text-[26px]">
                      {effectiveName}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[13px] font-bold ${
                        profile.role === "organizer"
                          ? "border border-[#DBA354]/45 bg-[#DBA354]/15 text-[#F3D192]"
                          : "border border-[#10B981]/35 bg-[#10B981]/15 text-[#34D399]"
                      }`}
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      {profile.role === "organizer"
                        ? "Կազմակերպիչ"
                        : "Հյուր / Մասնակից"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 text-[15px] text-slate-200">
                    {effectiveContact ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0B0D13] px-3 py-1.5">
                          {isEmailContact ? (
                            <Mail className="h-4 w-4 text-[#E8BA6B]" />
                          ) : (
                            <Phone className="h-4 w-4 text-[#E8BA6B]" />
                          )}
                          <span className="break-all">{effectiveContact}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy("self-contact", effectiveContact)
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-[#0B0D13] px-3 py-1.5 text-[13px] font-semibold text-slate-300 hover:border-[#E8BA6B] cursor-pointer"
                        >
                          {copiedKey === "self-contact" ? (
                            <Check className="h-3.5 w-3.5 text-[#34D399]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5 text-[#E8BA6B]" />
                          )}
                          <span>
                            {copiedKey === "self-contact"
                              ? "Պատճենված է"
                              : "Պատճենել"}
                          </span>
                        </button>
                        {phoneForCall && (
                          <a
                            href={`tel:${phoneForCall}`}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#10B981]/35 bg-[#10B981]/12 px-3 py-1.5 text-[13px] font-semibold text-[#6EE7B7] hover:bg-[#10B981]/20"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            <span>Զանգել</span>
                          </a>
                        )}
                      </>
                    ) : (
                      <p className="text-[15px] text-slate-400">
                        Կոնտակտային տվյալ դեռ լրացված չէ։ Սեղմեք «Խմբագրել»՝
                        ավելացնելու համար։
                      </p>
                    )}

                    {profile.organizer?.telegram_target && (
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0B0D13] px-3 py-1.5 text-[14px] text-slate-300">
                        <span>
                          Telegram՝ {profile.organizer.telegram_target}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {profile.role === "organizer" && (
                  <Link
                    href="/organizer"
                    className="btn-brand inline-flex min-h-[48px] items-center justify-center gap-2 px-5 text-[15px]"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Անցնել իմ կաբինետ</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={openEditMode}
                  className={`${
                    profile.role === "organizer"
                      ? "btn-secondary-dark"
                      : "btn-brand"
                  } inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 px-5 text-[15px] cursor-pointer`}
                >
                  <Edit3 className="h-4 w-4" />
                  <span>Խմբագրել տվյալները</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[20px] font-bold text-[#FAF6EE]">
                  Խմբագրել անձնական տվյալները
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setSaveError(null);
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-slate-200 hover:bg-white/20 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="rounded-2xl border border-[#DBA354]/25 bg-[#DBA354]/[0.08] px-4 py-3 text-[14px] text-[#F3D192]">
                Եթե գրանցվելիս սխալ եք գրել Ձեր անուն-ազգանունը կամ համարը,
                ուղղեք այստեղ․ փոփոխությունը ավտոմատ կթարմացվի նաև հյուրերի
                ցանկում, Ձեր QR անցագրերում և ադմին վահանակում։
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[15px] font-semibold text-slate-200">
                    Անուն Ազգանուն
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Օրինակ՝ Արամ Պետրոսյան"
                    className="mt-1.5 min-h-[50px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[17px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-[15px] font-semibold text-slate-200">
                      {editContactMode === "phone"
                        ? "Հեռախոսահամար"
                        : "Էլ․ փոստ"}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setEditContactMode((m) =>
                          m === "phone" ? "email" : "phone"
                        );
                        setEditContact("");
                      }}
                      className="text-[13px] font-semibold text-[#E8BA6B] hover:underline cursor-pointer"
                    >
                      {editContactMode === "phone"
                        ? "Փոխել էլ․ փոստի"
                        : "Փոխել հեռախոսահամարի"}
                    </button>
                  </div>
                  <div className="mt-1.5">
                    {editContactMode === "phone" ? (
                      <PhoneInputWithCountry
                        value={editContact}
                        onChange={setEditContact}
                      />
                    ) : (
                      <input
                        type="email"
                        value={editContact}
                        onChange={(e) => setEditContact(e.target.value)}
                        placeholder="name@example.com"
                        className="min-h-[50px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[17px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                      />
                    )}
                  </div>
                </div>

                {profile.role === "organizer" && (
                  <>
                    <div>
                      <label className="block text-[15px] font-semibold text-slate-200">
                        Telegram (@username կամ Chat ID)
                      </label>
                      <input
                        type="text"
                        value={editTelegram}
                        onChange={(e) => setEditTelegram(e.target.value)}
                        placeholder="@username"
                        className="mt-1.5 min-h-[50px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[15px] font-semibold text-slate-200">
                        Վճարման տվյալներ (ըստ ցանկության)
                      </label>
                      <input
                        type="text"
                        value={editPaymentDetails}
                        onChange={(e) => setEditPaymentDetails(e.target.value)}
                        placeholder="Իդրամ կամ բանկային քարտ"
                        className="mt-1.5 min-h-[50px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                      />
                    </div>
                  </>
                )}
              </div>

              {saveError && (
                <div className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3.5 text-[15px] text-[#FCA5A5]">
                  {saveError}
                </div>
              )}

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-brand inline-flex min-h-[48px] items-center justify-center gap-2 px-6 text-[15px] cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>
                    {saving ? "Պահպանվում է..." : "Պահպանել փոփոխությունները"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setSaveError(null);
                  }}
                  className="btn-secondary-dark min-h-[48px] px-5 text-[15px] cursor-pointer"
                >
                  Չեղարկել
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Այլ սարքից անցագրերի որոնում */}
        {(showLookup ||
          (profile.role === "guest" &&
            profile.participations.length === 0 &&
            mergedCreatedEvents.length === 0)) && (
          <section className="rounded-3xl border border-white/15 bg-[#121622] p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-[19px] font-bold text-white">
                Գտնել իմ գրանցումները և QR անցագրերը
              </h2>
              <p className="mt-1 text-[14px] text-slate-300">
                Եթե գրանցվել եք այլ հեռախոսից կամ բրաուզերից, մուտքագրեք Ձեր
                անցագրի կոդը կամ հեռախոսահամարն ու անունը՝ անցագրերը այստեղ
                բերելու համար։
              </p>
            </div>

            <form
              onSubmit={handleLookupSubmit}
              className="grid gap-3.5 sm:grid-cols-3"
            >
              <div>
                <label className="block text-[14px] font-semibold text-slate-300">
                  Անցագրի կոդ (օր․՝ HEX-2350)
                </label>
                <input
                  type="text"
                  value={lookupOrderCode}
                  onChange={(e) => setLookupOrderCode(e.target.value)}
                  placeholder="HEX-..."
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-white/15 bg-[#0B0D13] px-3.5 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[14px] font-semibold text-slate-300">
                  Կամ հեռախոս / էլ․ փոստ
                </label>
                <input
                  type="text"
                  value={lookupContact}
                  onChange={(e) => setLookupContact(e.target.value)}
                  placeholder="+374 99 ..."
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-white/15 bg-[#0B0D13] px-3.5 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[14px] font-semibold text-slate-300">
                  Գրանցված անունը
                </label>
                <input
                  type="text"
                  value={lookupName}
                  onChange={(e) => setLookupName(e.target.value)}
                  placeholder="Օր․՝ Արամ"
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-white/15 bg-[#0B0D13] px-3.5 text-[16px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="btn-brand inline-flex min-h-[48px] items-center gap-2 px-5 text-[15px] cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                  <span>
                    {lookupLoading ? "Որոնվում է..." : "Գտնել իմ անցագրերը"}
                  </span>
                </button>

                {profile.role !== "organizer" && (
                  <Link
                    href="/organizer"
                    className="btn-secondary-dark inline-flex min-h-[48px] items-center gap-2 px-4 text-[14px]"
                  >
                    <User className="h-4 w-4 text-[#E8BA6B]" />
                    <span>Մուտք կազմակերպչի հաշիվ</span>
                  </Link>
                )}
              </div>
            </form>

            {lookupMessage && (
              <p className="rounded-xl border border-[#DBA354]/35 bg-[#DBA354]/10 px-4 py-2.5 text-[14px] text-[#F3D192]">
                {lookupMessage}
              </p>
            )}
          </section>
        )}

        {/* ԲԱԺԻՆ 1 — ԻՄ ԿԱԶՄԱԿԵՐՊԱԾ ԱՌԻԹՆԵՐՆ ՈՒ ՄԻՋՈՑԱՌՈՒՄՆԵՐԸ */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-serif-armenian text-[22px] font-bold text-[#FAF6EE]">
              Իմ կազմակերպած առիթները ({mergedCreatedEvents.length})
            </h2>
            <Link
              href="/organizer?create=invitation"
              className="btn-brand inline-flex min-h-[46px] items-center justify-center gap-2 px-4 text-[14px]"
            >
              <Plus className="h-4 w-4" />
              <span>Ստեղծել նոր հրավեր</span>
            </Link>
          </div>

          {mergedCreatedEvents.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#121622] p-6 text-[15px] text-slate-300">
              Դուք դեռ չեք ստեղծել հրավիրատոմս կամ միջոցառում։ Կարող եք ստեղծել
              2 րոպեում՝ սեղմելով վերևի «Ստեղծել նոր հրավեր» կոճակը։
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {mergedCreatedEvents.map((ev) => {
                const guestKey = `ev-guest-${ev.id}`;
                const pinKey = `ev-pin-${ev.id}`;
                return (
                  <article
                    key={ev.id}
                    className="rounded-3xl border border-[#DBA354]/25 bg-[#121622] p-5 space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#DBA354]/35 bg-[#DBA354]/12 px-2.5 py-0.5 text-[12px] font-bold text-[#F3D192]">
                          {ev.mode === "invitation" ? (
                            <Sparkles className="h-3 w-3" />
                          ) : (
                            <Ticket className="h-3 w-3" />
                          )}
                          {ev.mode === "invitation"
                            ? "Հրավիրատոմս"
                            : "Միջոցառում"}
                        </span>
                        <h3 className="mt-2 text-[19px] font-bold text-white break-words">
                          {ev.title}
                        </h3>
                      </div>
                      <Link
                        href={`/e/${ev.slug}`}
                        target="_blank"
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/15 bg-[#0B0D13] px-3 py-2 text-[13px] font-semibold text-slate-200 hover:border-[#E8BA6B]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Բացել</span>
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(guestKey, `${clientOrigin}/e/${ev.slug}`)
                        }
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B0D13] px-3 text-[13px] font-semibold text-slate-200 hover:border-[#E8BA6B] cursor-pointer"
                      >
                        {copiedKey === guestKey ? (
                          <Check className="h-3.5 w-3.5 text-[#34D399]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#E8BA6B]" />
                        )}
                        <span>
                          {copiedKey === guestKey
                            ? "Պատճենված է"
                            : "Հյուրերի հղում"}
                        </span>
                      </button>

                      <Link
                        href={`/manage/${ev.manage_token}`}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DBA354]/40 bg-[#DBA354]/12 px-3 text-[13px] font-bold text-[#F3D192] hover:bg-[#DBA354]/20"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>Կառավարել</span>
                      </Link>

                      {ev.manage_pin && (
                        <button
                          type="button"
                          onClick={() => handleCopy(pinKey, ev.manage_pin || "")}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-white/15 bg-[#0B0D13] px-3 text-[13px] font-bold text-[#F3D192] hover:border-[#E8BA6B] cursor-pointer"
                        >
                          <span>
                            {copiedKey === pinKey
                              ? "Պատճենված է"
                              : `PIN՝ ${ev.manage_pin}`}
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* ԲԱԺԻՆ 2 — ԻՄ ՄԱՍՆԱԿՑՈՒԹՅՈՒՆՆԵՐԸ ԵՎ QR ԱՆՑԱԳՐԵՐԸ */}
        <section className="space-y-4">
          <h2 className="font-serif-armenian text-[22px] font-bold text-[#FAF6EE]">
            Իմ մասնակցությունները և QR անցագրերը (
            {profile.participations.length})
          </h2>

          {profile.participations.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#121622] p-6 text-[15px] text-slate-300">
              Այս պահին մասնակցած միջոցառումներ չկան։ Երբ հաստատեք որևէ հրավեր,
              Ձեր QR անցագիրը ավտոմատ կհայտնվի այստեղ։
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {profile.participations.map((p) => {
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
                    className="flex flex-col justify-between rounded-3xl border border-white/12 bg-[#121622] p-5 space-y-4"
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

                      <h3 className="text-[19px] font-bold text-white break-words">
                        {p.event_title}
                      </h3>

                      <div className="space-y-1 text-[14px] text-slate-300">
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
                        <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#DBA354]/35 bg-[#DBA354]/12 px-3 py-1.5 text-[13px] font-bold text-[#F3D192]">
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
                          className="btn-brand flex-1 inline-flex min-h-[44px] items-center justify-center gap-2 px-4 text-[14px]"
                        >
                          <QrCode className="h-4 w-4" />
                          <span>Բացել QR անցագիրը</span>
                        </Link>
                      )}
                      {p.event_slug && (
                        <Link
                          href={`/e/${p.event_slug}`}
                          className="btn-secondary-dark inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3.5 text-[14px]"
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
        </section>

        <div className="pt-8">
          <HexoraSignatureBar compact />
        </div>
      </main>
    </div>
  );
}
