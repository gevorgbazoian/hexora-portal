"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Ticket,
  X,
} from "lucide-react";
import { EventWithAvailability } from "@/types/portal";
import {
  getLocalizedCategoriesForMode,
  getLocalizedCategoryConfig,
} from "@/lib/i18n/categories-i18n";
import { localizeEventContent } from "@/lib/i18n/event-content-i18n";
import {
  formatAmd,
  formatArmenianDate,
  formatArmenianTime,
} from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";

type DateFilterPreset = "all" | "today" | "week" | "month" | "exact";
type PriceFilter = "all" | "free" | "paid";

const YEREVAN_OFFSET_MS = 4 * 60 * 60 * 1000;

function toYerevanYmd(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "";
  const shifted = new Date(d.getTime() + YEREVAN_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function PublicEventsShowcase({
  events,
}: {
  events: EventWithAvailability[];
}) {
  const { locale, t, tr } = useLanguage();
  const localizedEntertainmentCategories = useMemo(
    () => getLocalizedCategoriesForMode("ticket_slot", locale),
    [locale]
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [datePreset, setDatePreset] = useState<DateFilterPreset>("all");
  const [exactDate, setExactDate] = useState("");
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
  const [nowYerevanMs, setNowYerevanMs] = useState<number | null>(null);

  useEffect(() => {
    setNowYerevanMs(Date.now() + YEREVAN_OFFSET_MS);
  }, []);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    categoryFilter !== "all" ||
    datePreset !== "all" ||
    exactDate !== "" ||
    priceFilter !== "all";

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const todayDate =
      nowYerevanMs !== null ? new Date(nowYerevanMs) : null;
    const todayYmd = todayDate
      ? `${todayDate.getUTCFullYear()}-${String(todayDate.getUTCMonth() + 1).padStart(2, "0")}-${String(todayDate.getUTCDate()).padStart(2, "0")}`
      : "";

    return events.filter((ev) => {
      // Անձնական տոները (invitation) երբեք չեն ցուցադրվում հանրային ցուցափեղկում
      if (ev.mode === "invitation") return false;

      const localizedEv = localizeEventContent(ev, locale);

      // 1. Որոնում՝ անվանումով կամ վայրով (հայերենով, ռուսերենով կամ անգլերենով)
      if (q) {
        const hay = `${ev.title} ${ev.location_name} ${ev.description || ""} ${localizedEv.title} ${localizedEv.location_name} ${localizedEv.description || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      // 2. Կատեգորիայի ֆիլտր
      if (categoryFilter !== "all") {
        const catId = ev.event_category || "private_party";
        if (catId !== categoryFilter) return false;
      }

      // 3. Գնի ֆիլտր (Անվճար / Վճարովի)
      const isPaid = (ev.price_amd || 0) > 0;
      if (priceFilter === "free" && isPaid) return false;
      if (priceFilter === "paid" && !isPaid) return false;

      // 4. Ամսաթվի ֆիլտր
      if (datePreset === "exact" && exactDate) {
        if (toYerevanYmd(ev.event_date) !== exactDate) return false;
      } else if (datePreset !== "all" && todayDate) {
        const evYmd = toYerevanYmd(ev.event_date);
        if (!evYmd) return false;
        if (datePreset === "today") {
          if (evYmd !== todayYmd) return false;
        } else {
          const evMs = new Date(ev.event_date).getTime() + YEREVAN_OFFSET_MS;
          const startOfTodayMs = Date.UTC(
            todayDate.getUTCFullYear(),
            todayDate.getUTCMonth(),
            todayDate.getUTCDate()
          );
          const diffDays = (evMs - startOfTodayMs) / (24 * 60 * 60 * 1000);
          if (datePreset === "week" && (diffDays < 0 || diffDays > 7)) {
            return false;
          }
          if (datePreset === "month" && (diffDays < 0 || diffDays > 31)) {
            return false;
          }
        }
      }

      return true;
    });
  }, [events, locale, searchQuery, categoryFilter, datePreset, exactDate, priceFilter, nowYerevanMs]);

  function resetFilters() {
    setSearchQuery("");
    setCategoryFilter("all");
    setDatePreset("all");
    setExactDate("");
    setPriceFilter("all");
  }

  return (
    <div className="space-y-7">
      {/* Ֆիլտրացիոն վահանակ */}
      <div className="obsidian-glass rounded-[26px] p-4 sm:p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          {/* Անվանման և վայրի որոնում */}
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#DBA354]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr(
                "Որոնել անվանումով կամ վայրով...",
                "Поиск по названию или месту...",
                "Search by title or venue..."
              )}
              className="min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#0B0D14]/90 pl-10 pr-9 text-[15.5px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label={tr("Մաքրել որոնումը", "Очистить поиск", "Clear search")}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Կատեգորիայի ընտրիչ — միայն Միջոցառումների կատեգորիաները */}
          <div className="md:col-span-4">
            <select
              aria-label={tr("Ընտրել կատեգորիան", "Выберите категорию", "Select category")}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#0B0D14]/90 px-3.5 text-[15.5px] text-white focus:border-[#E8BA6B] focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-[#0B0D14]">
                {tr("Բոլոր կատեգորիաները", "Все категории", "All categories")}
              </option>
              {localizedEntertainmentCategories.map((cat) => (
                <option key={cat.id} value={cat.id} className="bg-[#0B0D14]">
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Անվճար / Վճարովի ընտրիչ */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/12 bg-[#0B0D14]/90 p-1 md:col-span-3">
            {(
              [
                { id: "all", label: t.common.all },
                { id: "free", label: t.common.free },
                { id: "paid", label: t.common.paid },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPriceFilter(opt.id)}
                className={`min-h-[38px] rounded-xl text-[13.5px] font-bold transition cursor-pointer ${
                  priceFilter === opt.id
                    ? "bg-gradient-to-br from-[#F0C87C] via-[#DAA04C] to-[#C28632] text-[#090A0E]"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Ամսաթվի արագ ֆիլտրեր + կոնկրետ օր + արդյունքների քանակ */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-400 mr-1">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#E8BA6B]" />
              <span>{tr("Ամսաթիվ՝", "Дата:", "Date:")}</span>
            </span>
            {(
              [
                { id: "all", label: tr("Բոլոր օրերը", "Все даты", "Any date") },
                { id: "today", label: tr("Այսօր", "Сегодня", "Today") },
                { id: "week", label: tr("Այս շաբաթ", "Эта неделя", "This week") },
                { id: "month", label: tr("Այս ամիս", "Этот месяц", "This month") },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setDatePreset(opt.id);
                  setExactDate("");
                }}
                className={`min-h-[36px] rounded-xl border px-3 text-[13px] font-semibold transition cursor-pointer ${
                  datePreset === opt.id
                    ? "border-[#E8BA6B] bg-[#DBA354]/20 text-[#F3D192]"
                    : "border-white/12 bg-[#0B0D14]/80 text-slate-300 hover:border-[#DBA354]/50"
                }`}
              >
                {opt.label}
              </button>
            ))}
            <input
              type="date"
              aria-label={tr("Ընտրել կոնկրետ ամսաթիվ", "Выбрать точную дату", "Select exact date")}
              value={exactDate}
              onChange={(e) => {
                const val = e.target.value;
                setExactDate(val);
                setDatePreset(val ? "exact" : "all");
              }}
              className={`min-h-[36px] rounded-xl border px-2.5 text-[13px] text-white focus:border-[#E8BA6B] focus:outline-none ${
                datePreset === "exact"
                  ? "border-[#E8BA6B] bg-[#DBA354]/20"
                  : "border-white/12 bg-[#0B0D14]/80"
              }`}
            />
          </div>

          <div className="flex items-center gap-3 text-[13.5px]">
            <span className="text-slate-400">
              {tr("Գտնվեց՝", "Найдено:", "Found:")}{" "}
              <strong className="text-white">{filteredEvents.length}</strong>
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-[#F3D192] hover:underline cursor-pointer"
              >
                {tr("Մաքրել ֆիլտրերը", "Сбросить фильтры", "Reset filters")}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Միջոցառումների քարտերի ցանց */}
      {filteredEvents.length === 0 ? (
        <div className="obsidian-glass rounded-3xl p-10 text-center space-y-4">
          <p className="text-[19px] font-semibold text-[#FAF6EE]">
            {hasActiveFilters
              ? tr(
                  "Ընտրված ֆիլտրերով հանրային միջոցառում չի գտնվել։",
                  "По выбранным фильтрам публичных мероприятий не найдено.",
                  "No public events match your selected filters."
                )
              : tr(
                  "Այս պահին հանրային միջոցառումներ չկան։",
                  "Сейчас нет активных публичных мероприятий.",
                  "There are no public events at the moment."
                )}
          </p>
          <p className="text-[15.5px] text-[#A9B0C0]">
            {hasActiveFilters
              ? tr(
                  "Փորձեք փոխել կատեգորիան, ամսաթիվը կամ մաքրել որոնման դաշտը։",
                  "Попробуйте изменить категорию, дату или очистить поиск.",
                  "Try changing the category, date, or clearing your search query."
                )
              : tr(
                  "Կարող եք ստեղծել Ձեր սեփական հանրային կամ փակ միջոցառումը 2 րոպեում։",
                  "Вы можете создать своё публичное или закрытое мероприятие за 2 минуты.",
                  "You can create your own public or private event in 2 minutes."
                )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="btn-brand inline-flex items-center px-6 cursor-pointer"
              >
                {tr(
                  "Ցույց տալ բոլոր միջոցառումները",
                  "Показать все мероприятия",
                  "Show all events"
                )}
              </button>
            ) : (
              <Link
                href="/profile?create=event"
                className="btn-brand inline-flex items-center px-7"
              >
                {t.home.ctaCreateEvent}
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((rawEvent) => {
            const event = localizeEventContent(rawEvent, locale);
            const isInvitation = event.mode === "invitation";
            const isSoldOut = event.remaining_count <= 0;
            const catCfg = getLocalizedCategoryConfig(
              event.event_category,
              event.mode,
              locale
            );
            const hasCover = Boolean(event.cover_image_url?.trim());

            return (
              <article
                key={event.id}
                className="obsidian-glass group relative overflow-hidden flex flex-col justify-between rounded-[26px] transition-all duration-300 hover:-translate-y-1 hover:border-[#E8BA6B]/45"
              >
                <div>
                  {/* Վերին նկար / թեմատիկ շապիկ */}
                  <div className="relative h-44 w-full overflow-hidden border-b border-white/[0.08] bg-[#0B0D14]">
                    {hasCover ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={event.cover_image_url}
                        alt={event.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full flex-col items-center justify-center px-5 text-center"
                        style={{
                          background:
                            event.theme_preset === "warm_family"
                              ? "radial-gradient(ellipse 90% 80% at 50% 15%, rgba(226, 178, 100, 0.28) 0%, rgba(20, 22, 32, 0.96) 72%)"
                              : event.theme_preset === "evening_night"
                              ? "radial-gradient(ellipse 90% 80% at 50% 15%, rgba(219, 163, 84, 0.22) 0%, rgba(11, 14, 24, 0.98) 72%)"
                              : "radial-gradient(ellipse 90% 80% at 50% 15%, rgba(243, 209, 146, 0.24) 0%, rgba(15, 18, 28, 0.96) 72%)",
                        }}
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#DBA354]/40 bg-[#DBA354]/14 text-[#F3D192]">
                          {isInvitation ? (
                            <Sparkles className="h-6 w-6" />
                          ) : (
                            <Ticket className="h-6 w-6" />
                          )}
                        </div>
                        <p className="mt-2.5 text-[12.5px] font-bold uppercase tracking-[0.14em] text-[#E8BA6B]">
                          {catCfg.shortLabel}
                        </p>
                      </div>
                    )}

                    {/* Նուրբ մուգ շերտ՝ պիտակների ընթեռնելիության համար */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08090D]/80 via-transparent to-[#08090D]/45"
                    />

                    {/* Վերին պիտակներ՝ Կատեգորիա և Մնացած տեղեր */}
                    <div className="absolute inset-x-3.5 top-3.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DBA354]/45 bg-[#0B0D14]/82 px-3 py-1 text-[12.5px] font-semibold text-[#F3D192] backdrop-blur-md">
                        {isInvitation ? (
                          <Sparkles className="h-3.5 w-3.5" />
                        ) : (
                          <Ticket className="h-3.5 w-3.5" />
                        )}
                        <span>{catCfg.shortLabel}</span>
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-[12.5px] font-bold backdrop-blur-md ${
                          isSoldOut
                            ? "border border-[#EF4444]/50 bg-[#EF4444]/25 text-[#FCA5A5]"
                            : "border border-[#10B981]/40 bg-[#0B0D14]/82 text-[#5EEAD4]"
                        }`}
                      >
                        {isSoldOut
                          ? tr("Տեղերը սպառված են", "Места закончились", "Sold out")
                          : tr(
                              `Մնացել է ${event.remaining_count} տեղ`,
                              `Осталось ${event.remaining_count} мест`,
                              `${event.remaining_count} seats left`
                            )}
                      </span>
                    </div>
                  </div>

                  {/* Մանրամասներ */}
                  <div className="p-5 sm:p-6 space-y-4">
                    <div>
                      <h3 className="font-serif-armenian text-[21px] font-bold leading-snug text-[#FAF6EE] line-clamp-2">
                        {event.title}
                      </h3>
                      {event.description && (
                        <p className="mt-1.5 line-clamp-2 text-[15px] leading-relaxed text-[#A9B0C0]">
                          {event.description}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2 rounded-2xl border border-white/[0.07] bg-[#090B11]/80 p-3.5 text-[14.5px] text-[#D4D8E2]">
                      <p className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 shrink-0 text-[#DBA354]" />
                        <span>
                          {formatArmenianDate(event.event_date, locale)} •{" "}
                          <strong className="text-[#FAF6EE]">
                            {formatArmenianTime(event.event_date)}
                          </strong>
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 shrink-0 text-[#DBA354]" />
                        <span className="line-clamp-1">
                          {event.location_name}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Գին և գործողության կոճակ */}
                <div className="px-5 pb-5 sm:px-6 sm:pb-6 space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[14.5px] text-[#98A0B3]">
                      {tr("Մասնակցություն", "Участие", "Admission")}
                    </span>
                    <span
                      className={`text-[20px] font-extrabold ${
                        isInvitation || event.price_amd <= 0
                          ? "text-[#5EEAD4]"
                          : "text-[#ECC074]"
                      }`}
                    >
                      {isInvitation
                        ? t.common.free
                        : formatAmd(event.price_amd, locale)}
                    </span>
                  </div>

                  <Link
                    href={`/e/${event.slug}`}
                    className={
                      isSoldOut
                        ? "flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/12 px-5 text-[15.5px] font-bold text-[#FCA5A5] transition hover:bg-[#EF4444]/20"
                        : "btn-brand flex w-full items-center justify-center gap-2 px-5"
                    }
                  >
                    <span>
                      {isSoldOut
                        ? tr(
                            "Գրանցումը փակ է (Դիտել)",
                            "Регистрация закрыта (Открыть)",
                            "Registration Closed (View)"
                          )
                        : isInvitation
                        ? tr(
                            "Բացել հրավիրատոմսը",
                            "Открыть приглашение",
                            "Open Invitation"
                          )
                        : tr(
                            "Դիտել և ամրագրել",
                            "Смотреть и забронировать",
                            "View & Reserve"
                          )}
                    </span>
                    <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
