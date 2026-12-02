"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, Search, X } from "lucide-react";
import { filterLocalVenues } from "@/lib/armenia-venues";
import { useLanguage } from "@/components/LanguageProvider";
import { Locale } from "@/lib/i18n/types";
import { localizeVenueLabel } from "@/lib/i18n/event-content-i18n";

const VENUE_CATEGORY_I18N: Record<string, { ru: string; en: string }> = {
  "Հանդիսությունների սրահ": { ru: "Банкетный зал", en: "Banquet Hall" },
  "Ռեստորան / Սրահ": { ru: "Ресторан / Зал", en: "Restaurant / Hall" },
  "Ռեստորան / Երեկո": { ru: "Ресторан / Вечер", en: "Restaurant / Lounge" },
  "Ռեստորան": { ru: "Ресторан", en: "Restaurant" },
  "Հյուրանոց / Կորպորատիվ": { ru: "Отель / Корпоратив", en: "Hotel / Corporate" },
  "Հյուրանոց / Սրահ": { ru: "Отель / Зал", en: "Hotel / Hall" },
  "Տեռասա / Երեկո": { ru: "Терраса / Вечер", en: "Terrace / Evening" },
  "Սրահ / Հյուրանոց": { ru: "Зал / Отель", en: "Hall / Hotel" },
  "Ընտանեկան ռեստորան": { ru: "Семейный ресторан", en: "Family Restaurant" },
  "Համերգասրահ": { ru: "Концертный зал", en: "Concert Hall" },
  "Վորքշոփ / Գինու երեկո": { ru: "Воркшоп / Винный вечер", en: "Workshop / Wine Evening" },
  "Ակումբ / Կենդանի երաժշտություն": { ru: "Клуб / Живая музыка", en: "Club / Live Music" },
  "Ակումբ (Club)": { ru: "Клуб", en: "Club" },
  "Եկեղեցի": { ru: "Церковь", en: "Church" },
  "Եկեղեցի / Վանք": { ru: "Церковь / Монастырь", en: "Church / Monastery" },
  "Հյուրանոց / Հանգստավայր": { ru: "Отель / Курорт", en: "Hotel / Resort" },
  "Հյուրանոց / Ռեստորան": { ru: "Отель / Ресторан", en: "Hotel / Restaurant" },
};

const VENUE_CITY_I18N: Record<string, { ru: string; en: string }> = {
  "Երևան": { ru: "Ереван", en: "Yerevan" },
  "Աբովյան": { ru: "Абовян", en: "Abovyan" },
  "Էջմիածին": { ru: "Эчмиадзин", en: "Etchmiadzin" },
  "Արագածոտն": { ru: "Арагацотн", en: "Aragatsotn" },
  "Ծաղկաձոր": { ru: "Цахкадзор", en: "Tsaghkadzor" },
  "Դիլիջան": { ru: "Дилижан", en: "Dilijan" },
  "Գյումրի": { ru: "Гюмри", en: "Gyumri" },
};

function localizeVenueSublabel(category: string, city: string, locale: Locale): string {
  if (locale === "hy") return `${category} • ${city}`;
  const cat = VENUE_CATEGORY_I18N[category]?.[locale] || category;
  const cty = VENUE_CITY_I18N[city]?.[locale] || city;
  return `${cat} • ${cty}`;
}

interface PlaceOption {
  label: string;
  sublabel: string;
  mapUrl: string;
  source: "curated" | "map";
}

export function VenueAutocompleteInput({
  value,
  onChange,
  onSelectMapUrl,
  placeholder,
  hasError = false,
  required = false,
}: {
  value: string;
  onChange: (nextVal: string) => void;
  onSelectMapUrl?: (mapUrl: string) => void;
  placeholder?: string;
  hasError?: boolean;
  required?: boolean;
}) {
  const { locale, tr } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<PlaceOption[]>(() =>
    filterLocalVenues("").map((v) => ({
      label: localizeVenueLabel(v.fullLabel, locale),
      sublabel: localizeVenueSublabel(v.category, v.city, locale),
      mapUrl: v.mapUrl,
      source: "curated",
    }))
  );

  // Փակել բացված ցանկը դրսում սեղմելիս
  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Ակնթարթային տեղական ֆիլտր + debounced կենդանի հասցեների որոնում
  useEffect(() => {
    const localImmediate: PlaceOption[] = filterLocalVenues(value).map((v) => ({
      label: localizeVenueLabel(v.fullLabel, locale),
      sublabel: localizeVenueSublabel(v.category, v.city, locale),
      mapUrl: v.mapUrl,
      source: "curated",
    }));
    setOptions(localImmediate);

    const q = value.trim();
    if (!open || q.length < 3) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/places/search?q=${encodeURIComponent(q)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data.results)) {
          setOptions(data.results);
        }
      } catch {
        // մնում են տեղական արդյունքները
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value, open, locale]);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-4 h-4.5 w-4.5 text-[#E8BA6B]" />
        <input
          type="text"
          required={required}
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={
            placeholder ||
            tr(
              "Որոնեք սրահ, ռեստորան կամ գրեք հասցեն ձեռքով...",
              "Найдите зал, ресторан или введите адрес вручную...",
              "Search a hall, restaurant, or type address manually..."
            )
          }
          className={`mt-1.5 min-h-[52px] w-full rounded-2xl border bg-[#0B0D14] pl-11 pr-10 text-[17px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none ${
            hasError ? "border-[#EF4444]" : "border-white/15"
          }`}
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setOpen(true);
            }}
            aria-label={tr("Մաքրել վայրը", "Очистить место", "Clear venue")}
            className="absolute right-3 top-1/2 -translate-y-1/2 mt-0.5 rounded-lg p-1 text-[#98A0B3] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-40 mt-1.5 max-h-64 overflow-y-auto rounded-2xl border border-[#DBA354]/45 bg-[#0F131F] p-1.5 shadow-[0_20px_50px_-14px_rgba(0,0,0,0.9)]">
          <div className="flex items-center justify-between px-3 py-1.5 text-[12px] font-semibold text-[#98A0B3]">
            <span>
              {value.trim()
                ? tr(
                    "Համընկնող սրահներ և հասցեներ",
                    "Подходящие залы и адреса",
                    "Matching venues & addresses"
                  )
                : tr(
                    "Հայտնի սրահներ և վայրեր (կամ գրեք ձեռքով)",
                    "Популярные залы и места (или введите вручную)",
                    "Popular venues (or type manually)"
                  )}
            </span>
            {loading && (
              <span className="text-[#E8BA6B]">
                {tr("Որոնվում է...", "Поиск...", "Searching...")}
              </span>
            )}
          </div>

          {options.length > 0 ? (
            <div className="space-y-1">
              {options.map((opt, idx) => (
                <button
                  key={`${opt.label}-${idx}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(opt.label);
                    if (onSelectMapUrl && opt.mapUrl) {
                      onSelectMapUrl(opt.mapUrl);
                    }
                    setOpen(false);
                  }}
                  className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition hover:bg-[#DBA354]/14 cursor-pointer"
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E8BA6B]" />
                  <div className="min-w-0">
                    <p className="truncate text-[14.5px] font-bold text-[#FAF6EE]">
                      {opt.label}
                    </p>
                    <p className="truncate text-[12px] text-[#98A0B3]">
                      {opt.sublabel}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="px-3 py-3 text-[13.5px] text-[#B8BECB]">
              {tr(
                "Այս անվանումը ցանկում չկա — կարող եք ազատ պահել Ձեր գրած հասցեն։",
                "Этого названия нет в списке — вы можете оставить введённый адрес.",
                "Not in our list — feel free to keep the address you typed."
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
