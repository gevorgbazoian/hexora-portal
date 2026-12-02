"use client";

import { Calendar, MapPin, ShieldAlert, Shirt, Sparkles, Ticket } from "lucide-react";
import { ArmenianOrnament } from "@/components/ArmenianOrnament";
import { EventCategory, EventMode, EventThemePreset, ScheduleItem } from "@/types/portal";
import { getEventTheme } from "@/lib/themes";
import { getLocalizedCategoryConfig } from "@/lib/i18n/categories-i18n";
import { formatAmd, formatArmenianDate, formatArmenianTime } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";

export function InvitationPreviewCard({
  mode,
  category,
  themePreset,
  title,
  eventDate,
  locationName,
  description,
  dressCode,
  ageRestriction,
  priceAmd,
  scheduleItems,
}: {
  mode: EventMode;
  category: EventCategory;
  themePreset: EventThemePreset;
  title: string;
  eventDate: string;
  locationName: string;
  description: string;
  dressCode?: string;
  ageRestriction?: string;
  priceAmd?: number;
  scheduleItems?: ScheduleItem[];
}) {
  const { locale, tr } = useLanguage();
  const theme = getEventTheme(themePreset);
  const catConfig = getLocalizedCategoryConfig(category, mode, locale);

  const previewTitle =
    title.trim() ||
    catConfig.titlePlaceholder.replace(/^(Օրինակ՝|Например:|e\.g\.)\s*/i, "");
  const previewLocation =
    locationName.trim() ||
    catConfig.locationPlaceholder.replace(/^(Օրինակ՝|Например:|e\.g\.)\s*/i, "");

  const normalizedEventDate =
    eventDate && !/[zZ]|[+-]\d{2}:\d{2}$/.test(eventDate)
      ? `${eventDate}+04:00`
      : eventDate;
  const parsedDate = normalizedEventDate ? new Date(normalizedEventDate) : null;
  const validDate =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toISOString()
      : null;

  const filledScheduleCount = (scheduleItems || []).filter(
    (s) => s.title.trim() || s.location.trim()
  ).length;

  const themeVisualMeta =
    themePreset === "warm_family"
      ? {
          glow: "radial-gradient(ellipse 85% 65% at 50% 0%, rgba(226, 178, 100, 0.24) 0%, transparent 72%)",
          frameStyle: "border-2 border-[#E2B264]/55",
          tag: tr("Մինիմալ / Ջերմ", "Минимал / Тёплый", "Minimal / Warm"),
        }
      : themePreset === "evening_night"
      ? {
          glow: "radial-gradient(ellipse 85% 65% at 50% 0%, rgba(229, 200, 150, 0.16) 0%, rgba(30, 41, 70, 0.35) 55%, transparent 80%)",
          frameStyle: "border-2 border-[#E5C896]/50",
          tag: "Dark & Gold",
        }
      : {
          glow: "radial-gradient(ellipse 85% 65% at 50% 0%, rgba(219, 163, 84, 0.22) 0%, transparent 72%)",
          frameStyle: "border-2 border-[#DBA354]/60",
          tag: tr("Դասական / Էլեգանտ", "Классика / Элегант", "Classic / Elegant"),
        };

  return (
    <div
      aria-label={tr(
        "Ընտրված ոճի օրինակ",
        "Пример выбранного стиля",
        "Selected style preview"
      )}
      className="pointer-events-none select-none space-y-1.5"
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="text-[12px] font-bold uppercase tracking-wider text-[#E8BA6B]">
          {tr("Ոճի օրինակ (նկար)", "Пример стиля", "Style Preview")}
        </span>
        <span className="rounded-full border border-[#DBA354]/45 bg-[#DBA354]/14 px-2.5 py-0.5 text-[11.5px] font-bold text-[#F3D192]">
          {themeVisualMeta.tag}
        </span>
      </div>

      {/* Կոմպակտ, զուտ տեսողական նկար-օրինակ՝ առանց ներսի կոճակների */}
      <div
        key={themePreset}
        className={`relative overflow-hidden rounded-2xl px-4 py-3.5 transition-all duration-300 animate-fade-up ${theme.cardClass} ${themeVisualMeta.frameStyle}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: themeVisualMeta.glow }}
        />
        <div
          className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${theme.topBarGradient}`}
        />

        <div className="text-center">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${theme.badgeClass}`}
          >
            {mode === "invitation" ? (
              <Sparkles className="h-3 w-3" />
            ) : (
              <Ticket className="h-3 w-3" />
            )}
            <span>{catConfig.shortLabel}</span>
          </span>

          <h4
            className={`font-serif-armenian mt-2 truncate text-[17.5px] sm:text-[19px] font-bold leading-snug ${theme.headingText}`}
          >
            {previewTitle}
          </h4>

          <ArmenianOrnament color={theme.ogBorder} className="mt-1.5 scale-75" />

          {description.trim() && (
            <p
              className={`mt-1 line-clamp-1 text-[12px] ${theme.bodyText}`}
            >
              {description.trim()}
            </p>
          )}
        </div>

        <div
          className={`mt-2.5 grid grid-cols-2 gap-2 rounded-xl px-3 py-2 ${theme.innerBox}`}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <Calendar className={`h-3.5 w-3.5 shrink-0 ${theme.accentText}`} />
            <p className={`truncate text-[12px] font-semibold ${theme.headingText}`}>
              {validDate
                ? `${formatArmenianDate(validDate, locale)} • ${formatArmenianTime(validDate)}`
                : tr("Ամսաթիվ և ժամ", "Дата и время", "Date & Time")}
            </p>
          </div>

          <div className="flex min-w-0 items-center gap-1.5">
            <MapPin className={`h-3.5 w-3.5 shrink-0 ${theme.accentText}`} />
            <p className={`truncate text-[12px] font-semibold ${theme.headingText}`}>
              {previewLocation}
            </p>
          </div>
        </div>

        {(dressCode?.trim() ||
          ageRestriction?.trim() ||
          (mode === "ticket_slot" && (priceAmd || 0) > 0) ||
          filledScheduleCount > 0) && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
            {dressCode?.trim() && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${theme.badgeClass}`}
              >
                <Shirt className="h-3 w-3" />
                <span>{dressCode.trim()}</span>
              </span>
            )}
            {ageRestriction?.trim() && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${theme.badgeClass}`}
              >
                <ShieldAlert className="h-3 w-3" />
                <span>{ageRestriction.trim()}</span>
              </span>
            )}
            {mode === "ticket_slot" && (priceAmd || 0) > 0 && (
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-extrabold ${theme.iconBox}`}
              >
                {formatAmd(priceAmd || 0, locale)}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
