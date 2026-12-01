"use client";

import { Calendar, MapPin, ShieldAlert, Shirt, Sparkles, Ticket } from "lucide-react";
import { ArmenianOrnament } from "@/components/ArmenianOrnament";
import { EventCategory, EventMode, EventThemePreset, ScheduleItem } from "@/types/portal";
import { getEventTheme } from "@/lib/themes";
import { getEventCategoryConfig } from "@/lib/event-categories";
import { formatAmd, formatArmenianDate, formatArmenianTime } from "@/lib/format";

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
  const theme = getEventTheme(themePreset);
  const catConfig = getEventCategoryConfig(category, mode);

  const previewTitle =
    title.trim() ||
    catConfig.titlePlaceholder.replace(/^Օրինակ՝\s*/i, "");
  const previewLocation =
    locationName.trim() ||
    catConfig.locationPlaceholder.replace(/^Օրինակ՝\s*/i, "");

  const parsedDate = eventDate ? new Date(eventDate) : null;
  const validDate =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toISOString()
      : null;

  const filledSchedule = (scheduleItems || []).filter(
    (s) => s.title.trim() || s.location.trim()
  );

  const themeVisualMeta =
    themePreset === "warm_family"
      ? {
          glow: "radial-gradient(ellipse 85% 60% at 50% 0%, rgba(226, 178, 100, 0.24) 0%, transparent 72%)",
          frameStyle: "border-2 border-[#E2B264]/55",
          tag: "Մինիմալ / Ջերմ",
        }
      : themePreset === "evening_night"
      ? {
          glow: "radial-gradient(ellipse 85% 60% at 50% 0%, rgba(229, 200, 150, 0.16) 0%, rgba(30, 41, 70, 0.35) 55%, transparent 80%)",
          frameStyle: "border-2 border-[#E5C896]/50",
          tag: "Dark & Gold",
        }
      : {
          glow: "radial-gradient(ellipse 85% 60% at 50% 0%, rgba(219, 163, 84, 0.22) 0%, transparent 72%)",
          frameStyle: "border-2 border-[#DBA354]/60",
          tag: "Դասական / Էլեգանտ",
        };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wider text-[#E8BA6B]">
          <span className="h-2 w-2 rounded-full bg-[#10B981]" />
          <span>Կենդանի նախադիտում</span>
        </span>
        <span className="rounded-full border border-[#DBA354]/45 bg-[#DBA354]/14 px-2.5 py-0.5 text-[12px] font-bold text-[#F3D192]">
          {themeVisualMeta.tag}
        </span>
      </div>

      <div
        key={themePreset}
        className={`relative overflow-hidden rounded-[24px] p-5 transition-all duration-300 animate-fade-up ${theme.cardClass} ${themeVisualMeta.frameStyle}`}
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
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-semibold ${theme.badgeClass}`}
          >
            {mode === "invitation" ? (
              <Sparkles className="h-3.5 w-3.5" />
            ) : (
              <Ticket className="h-3.5 w-3.5" />
            )}
            <span>{catConfig.shortLabel}</span>
          </span>

          <h4
            className={`font-serif-armenian mt-3 text-[21px] font-bold leading-snug ${theme.headingText}`}
          >
            {previewTitle}
          </h4>

          <ArmenianOrnament color={theme.ogBorder} className="mt-2.5 scale-90" />

          {description.trim() && (
            <p
              className={`mt-2.5 line-clamp-2 text-[13.5px] leading-relaxed ${theme.bodyText}`}
            >
              {description.trim()}
            </p>
          )}
        </div>

        <div
          className={`mt-4 grid grid-cols-1 gap-2.5 rounded-2xl p-3.5 sm:grid-cols-2 ${theme.innerBox}`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${theme.iconBox}`}
            >
              <Calendar className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className={`text-[11.5px] ${theme.mutedText}`}>Օր և ժամ</p>
              <p className={`truncate text-[13.5px] font-bold ${theme.headingText}`}>
                {validDate
                  ? `${formatArmenianDate(validDate)} • ${formatArmenianTime(validDate)}`
                  : "Ամսաթիվ և ժամ"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${theme.iconBox}`}
            >
              <MapPin className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className={`text-[11.5px] ${theme.mutedText}`}>Վայրը</p>
              <p className={`truncate text-[13.5px] font-bold ${theme.headingText}`}>
                {previewLocation}
              </p>
            </div>
          </div>
        </div>

        {(dressCode?.trim() ||
          ageRestriction?.trim() ||
          (mode === "ticket_slot" && (priceAmd || 0) > 0)) && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {dressCode?.trim() && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${theme.badgeClass}`}
              >
                <Shirt className="h-3.5 w-3.5" />
                <span>Dress code՝ {dressCode.trim()}</span>
              </span>
            )}
            {ageRestriction?.trim() && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold ${theme.badgeClass}`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>{ageRestriction.trim()}</span>
              </span>
            )}
            {mode === "ticket_slot" && (priceAmd || 0) > 0 && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-extrabold ${theme.iconBox}`}
              >
                {formatAmd(priceAmd || 0)}
              </span>
            )}
          </div>
        )}

        {filledSchedule.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {filledSchedule.slice(0, 2).map((item, idx) => (
              <div
                key={idx}
                className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[12.5px] ${theme.innerBox}`}
              >
                <span className={`font-extrabold ${theme.accentText}`}>
                  {item.time || "—"}
                </span>
                <span className={`truncate font-semibold ${theme.headingText}`}>
                  {item.title || item.location}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4">
          <div className="flex min-h-[40px] w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[13.5px] font-extrabold text-[#090A0E]">
            {mode === "invitation"
              ? "Հաստատել մասնակցությունը • Ստանալ QR"
              : "Ամրագրել տեղը • Ստանալ QR"}
          </div>
        </div>
      </div>
    </div>
  );
}
