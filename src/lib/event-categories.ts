import { EventCategory, EventMode, EventThemePreset, ScheduleItem } from "@/types/portal";

export interface EventCategoryConfig {
  id: EventCategory;
  mode: EventMode;
  label: string;
  shortLabel: string;
  titlePlaceholder: string;
  locationPlaceholder: string;
  descriptionPlaceholder: string;
  defaultTheme: EventThemePreset;
  defaultTables: number;
  defaultSeatsPerTable: number;
  defaultPriceAmd: number;
  showSchedule: boolean;
  defaultSchedule: ScheduleItem[];
  showDressCode: boolean;
  dressCodePlaceholder?: string;
  showAgeRestriction: boolean;
  defaultAgeRestriction?: string;
  showPricing: boolean;
  showHonoreeHint?: string;
}

export const PERSONAL_CATEGORIES: EventCategoryConfig[] = [
  {
    id: "wedding",
    mode: "invitation",
    label: "Հարսանիք",
    shortLabel: "Հարսանիք",
    titlePlaceholder: "Օրինակ՝ Արամի և Անիի Հարսանիք",
    locationPlaceholder: "Օրինակ՝ Դվին Հոլլ, Պարոնյան 40, Երևան",
    descriptionPlaceholder: "Սիրելի հարազատներ և ընկերներ, սրտանց հրավիրում ենք կիսելու մեր լուսավոր օրը...",
    defaultTheme: "classic_aristocratic",
    defaultTables: 15,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: true,
    defaultSchedule: [
      { time: "14:30", title: "Պսակադրություն՝ Եկեղեցի", location: "" },
      { time: "17:30", title: "Հարսանեկան հանդիսություն՝ Սրահ", location: "" },
    ],
    showDressCode: true,
    dressCodePlaceholder: "Օրինակ՝ Երեկոյան դասական (ըստ ցանկության)",
    showAgeRestriction: false,
    showPricing: false,
  },
  {
    id: "birthday_boy",
    mode: "invitation",
    label: "Ծնունդ (Տղայի)",
    shortLabel: "Ծնունդ • Տղայի",
    titlePlaceholder: "Օրինակ՝ Դավիթի ծննդյան տոնը",
    locationPlaceholder: "Օրինակ՝ Լիվինգսթոն ռեստորան, Երևան",
    descriptionPlaceholder: "Սիրով հրավիրում ենք միասին նշելու Դավիթի ծննդյան օրը...",
    defaultTheme: "evening_night",
    defaultTables: 6,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: true,
    dressCodePlaceholder: "Օրինակ՝ Smart Casual (ըստ ցանկության)",
    showAgeRestriction: false,
    showPricing: false,
  },
  {
    id: "birthday_girl",
    mode: "invitation",
    label: "Ծնունդ (Աղջկա)",
    shortLabel: "Ծնունդ • Աղջկա",
    titlePlaceholder: "Օրինակ՝ Անիի ծննդյան երեկոն",
    locationPlaceholder: "Օրինակ՝ Շերեփ ռեստորան, Ամիրյան 1, Երևան",
    descriptionPlaceholder: "Սիրով հրավիրում ենք միասին նշելու Անիի ծննդյան օրը...",
    defaultTheme: "warm_family",
    defaultTables: 6,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: true,
    dressCodePlaceholder: "Օրինակ՝ Տոնական / Cocktail (ըստ ցանկության)",
    showAgeRestriction: false,
    showPricing: false,
  },
  {
    id: "baptism",
    mode: "invitation",
    label: "Կնունք",
    shortLabel: "Կնունք",
    titlePlaceholder: "Օրինակ՝ Փոքրիկ Նարեկի Սուրբ Մկրտությունը",
    locationPlaceholder: "Օրինակ՝ Ֆլորենս ռեստորան, Բարբյուսի 64, Երևան",
    descriptionPlaceholder: "Սիրով հրավիրում ենք ներկա գտնվելու մեր փոքրիկի Սուրբ Մկրտության արարողությանը...",
    defaultTheme: "warm_family",
    defaultTables: 8,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: true,
    defaultSchedule: [
      { time: "14:00", title: "Սուրբ Մկրտություն՝ Եկեղեցի", location: "" },
      { time: "16:30", title: "Տոնական խնջույք՝ Ռեստորան", location: "" },
    ],
    showDressCode: false,
    showAgeRestriction: false,
    showPricing: false,
  },
  {
    id: "atamhatik",
    mode: "invitation",
    label: "Ատամհատիկ",
    shortLabel: "Ատամհատիկ",
    titlePlaceholder: "Օրինակ՝ Փոքրիկ Մարիամի Ատամհատիկը",
    locationPlaceholder: "Օրինակ՝ Մամա Ջան սրահ, Երևան",
    descriptionPlaceholder: "Եկեք միասին տեսնենք, թե ինչ մասնագիտություն կընտրի մեր փոքրիկը...",
    defaultTheme: "warm_family",
    defaultTables: 5,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: false,
    showAgeRestriction: false,
    showPricing: false,
  },
  {
    id: "army_party",
    mode: "invitation",
    label: "Բանակի քեֆ",
    shortLabel: "Բանակի քեֆ",
    titlePlaceholder: "Օրինակ՝ Տիգրանի բանակի ճանապարհման երեկոն",
    locationPlaceholder: "Օրինակ՝ Հրազդան սրահ, Երևան",
    descriptionPlaceholder: "Սիրելի հարազատներ և ընկերներ, հրավիրում ենք միասին ճանապարհելու բարի ծառայության...",
    defaultTheme: "classic_aristocratic",
    defaultTables: 10,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: true,
    defaultSchedule: [
      { time: "17:00", title: "Տոնական սրահ", location: "" },
    ],
    showDressCode: false,
    showAgeRestriction: false,
    showPricing: false,
  },
  {
    id: "personal_other",
    mode: "invitation",
    label: "Այլ",
    shortLabel: "Անձնական տոն",
    titlePlaceholder: "Օրինակ՝ Ընտանեկան տոնական հանդիպում",
    locationPlaceholder: "Օրինակ՝ Ռեստորանի կամ սրահի հասցեն",
    descriptionPlaceholder: "Գրեք Ձեր ջերմ հրավերի խոսքը հյուրերին...",
    defaultTheme: "classic_aristocratic",
    defaultTables: 6,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: true,
    dressCodePlaceholder: "Ըստ ցանկության",
    showAgeRestriction: false,
    showPricing: false,
  },
];

export const ENTERTAINMENT_CATEGORIES: EventCategoryConfig[] = [
  {
    id: "private_party",
    mode: "ticket_slot",
    label: "Փակ երեկո (Private Party)",
    shortLabel: "Private Party",
    titlePlaceholder: "Օրինակ՝ Փակ երեկո Երևանի տանիքում",
    locationPlaceholder: "Օրինակ՝ Կասկադ Տեռասա, Թամանյան 10, Երևան",
    descriptionPlaceholder: "Սահմանափակ տեղերով փակ երեկո՝ կենդանի երաժշտությամբ և հատուկ մթնոլորտով...",
    defaultTheme: "evening_night",
    defaultTables: 6,
    defaultSeatsPerTable: 6,
    defaultPriceAmd: 10000,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: true,
    dressCodePlaceholder: "Օրինակ՝ All Black / Evening Chic",
    showAgeRestriction: true,
    defaultAgeRestriction: "18+",
    showPricing: true,
  },
  {
    id: "club",
    mode: "ticket_slot",
    label: "Ակումբային (Club)",
    shortLabel: "Club Night",
    titlePlaceholder: "Օրինակ՝ Midnight Gold • DJ Night",
    locationPlaceholder: "Օրինակ՝ Ակումբի անունը և հասցեն, Երևան",
    descriptionPlaceholder: "Գիշերային DJ սեթ, VIP սեղաններ և արագ QR մուտք...",
    defaultTheme: "evening_night",
    defaultTables: 10,
    defaultSeatsPerTable: 6,
    defaultPriceAmd: 8000,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: true,
    dressCodePlaceholder: "Օրինակ՝ Smart / Face Control",
    showAgeRestriction: true,
    defaultAgeRestriction: "21+",
    showPricing: true,
  },
  {
    id: "corporate",
    mode: "ticket_slot",
    label: "Կորպորատիվ",
    shortLabel: "Կորպորատիվ",
    titlePlaceholder: "Օրինակ՝ Տարեվերջյան կորպորատիվ երեկո",
    locationPlaceholder: "Օրինակ՝ Ալեքսանդր հյուրանոց, Աբովյան 3/4, Երևան",
    descriptionPlaceholder: "Թիմային հանդիպում, մրցանակաբաշխություն և տոնական ընթրիք...",
    defaultTheme: "classic_aristocratic",
    defaultTables: 10,
    defaultSeatsPerTable: 8,
    defaultPriceAmd: 0,
    showSchedule: true,
    defaultSchedule: [
      { time: "18:30", title: "Հյուրերի ընդունելություն", location: "" },
      { time: "19:30", title: "Հիմնական ծրագիր", location: "" },
    ],
    showDressCode: true,
    dressCodePlaceholder: "Օրինակ՝ Business Casual / Cocktail",
    showAgeRestriction: false,
    showPricing: true,
  },
  {
    id: "concert_show",
    mode: "ticket_slot",
    label: "Համերգ / Շոու",
    shortLabel: "Համերգ / Շոու",
    titlePlaceholder: "Օրինակ՝ Կենդանի ջազ համերգ",
    locationPlaceholder: "Օրինակ՝ Արամ Խաչատրյան համերգասրահ, Երևան",
    descriptionPlaceholder: "Ամրագրեք Ձեր տոմսը նախապես և մուտք գործեք արագ QR անցագրով...",
    defaultTheme: "evening_night",
    defaultTables: 12,
    defaultSeatsPerTable: 4,
    defaultPriceAmd: 12000,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: false,
    showAgeRestriction: true,
    defaultAgeRestriction: "16+",
    showPricing: true,
  },
  {
    id: "event_other",
    mode: "ticket_slot",
    label: "Այլ",
    shortLabel: "Միջոցառում",
    titlePlaceholder: "Օրինակ՝ Կավագործության և գինու երեկո",
    locationPlaceholder: "Օրինակ՝ Սարյան 16, Երևան",
    descriptionPlaceholder: "Միջոցառման հակիրճ նկարագրություն...",
    defaultTheme: "warm_family",
    defaultTables: 4,
    defaultSeatsPerTable: 6,
    defaultPriceAmd: 0,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: true,
    dressCodePlaceholder: "Ըստ ցանկության",
    showAgeRestriction: true,
    defaultAgeRestriction: "",
    showPricing: true,
  },
];

export const ALL_EVENT_CATEGORIES: EventCategoryConfig[] = [
  ...PERSONAL_CATEGORIES,
  ...ENTERTAINMENT_CATEGORIES,
];

export const AGE_RESTRICTION_OPTIONS = [
  { value: "", label: "Առանց սահմանափակման" },
  { value: "16+", label: "16+" },
  { value: "18+", label: "18+" },
  { value: "21+", label: "21+" },
];

export function getCategoriesForMode(mode: EventMode): EventCategoryConfig[] {
  return mode === "invitation" ? PERSONAL_CATEGORIES : ENTERTAINMENT_CATEGORIES;
}

export function getEventCategoryConfig(
  category?: EventCategory | string | null,
  fallbackMode: EventMode = "invitation"
): EventCategoryConfig {
  const found = ALL_EVENT_CATEGORIES.find((c) => c.id === category);
  if (found) return found;
  return fallbackMode === "invitation"
    ? PERSONAL_CATEGORIES[0]
    : ENTERTAINMENT_CATEGORIES[0];
}

export function sanitizeEventCategory(
  raw: unknown,
  mode: EventMode
): EventCategory {
  if (typeof raw === "string") {
    const found = ALL_EVENT_CATEGORIES.find((c) => c.id === raw);
    if (found) return found.id;
  }
  return mode === "invitation" ? "wedding" : "private_party";
}

/**
 * Թվային դաշտի մաքրում՝ 0-ի ավտոմատ հեռացմամբ (բացառում է «05», «012» տեսքը)
 */
export function sanitizePositiveIntInput(
  raw: string,
  options?: { allowZero?: boolean; max?: number }
): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  // Հեռացնում ենք առաջատար զրոները («05» → «5», «000» → «0»)
  const stripped = digits.replace(/^0+(?=\d)/, "");
  if (!options?.allowZero && stripped === "0") {
    return "";
  }
  const num = Number(stripped);
  if (options?.max !== undefined && num > options.max) {
    return String(options.max);
  }
  return stripped;
}
