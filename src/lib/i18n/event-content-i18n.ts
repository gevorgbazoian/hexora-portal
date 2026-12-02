import { ScheduleItem } from "@/types/portal";
import { Locale } from "./types";

interface LocalizedScheduleOverride {
  title: string;
  location?: string;
}

interface LocalizedEventOverride {
  title: string;
  description: string;
  location_name: string;
  dress_code?: string;
  payment_details?: string;
  schedule_items?: LocalizedScheduleOverride[];
}

const DEMO_EVENT_OVERRIDES: Record<
  string,
  Record<Exclude<Locale, "hy">, LocalizedEventOverride>
> = {
  "aram-ani-harsaniq": {
    ru: {
      title: "Свадьба Арама и Ани",
      description:
        "Дорогие родные и друзья, от всего сердца приглашаем разделить самый счастливый и светлый день нашей жизни. Ваше присутствие — главное украшение нашего праздника.",
      location_name: "Двин Холл, ул. Пароняна 40, Ереван",
      dress_code: "Вечерний классический",
      schedule_items: [
        {
          title: "Венчание — Церковь",
          location: "Церковь Святой Гаяне, Вагаршапат",
        },
        {
          title: "Свадебное торжество — Банкетный зал",
          location: "Двин Холл, ул. Пароняна 40, Ереван",
        },
      ],
    },
    en: {
      title: "Aram & Ani's Wedding",
      description:
        "Dear family and friends, we warmly invite you to share the happiest and brightest day of our lives. Your presence is the most precious gift at our celebration.",
      location_name: "Dvin Music Hall, 40 Paronyan St, Yerevan",
      dress_code: "Evening Classic",
      schedule_items: [
        {
          title: "Wedding Ceremony — Church",
          location: "Saint Gayane Church, Vagharshapat",
        },
        {
          title: "Wedding Reception — Banquet Hall",
          location: "Dvin Music Hall, 40 Paronyan St, Yerevan",
        },
      ],
    },
  },
  "kavagortsutyun-ev-gini": {
    ru: {
      title: "Вечер гончарного дела и вина",
      description:
        "Тёплая творческая встреча в сердце Еревана. Под руководством опытного мастера вы создадите собственную глиняную чашу, наслаждаясь отборным армянским вином и спокойной музыкой.",
      location_name: "Мастерская Сарьян, ул. Сарьяна 16, Ереван",
      payment_details:
        "Idram: 104829510\nКарта Ameriabank: 4052 5500 1842 9012 (Анаит М.)",
    },
    en: {
      title: "Pottery & Wine Evening",
      description:
        "A warm creative gathering in the heart of Yerevan. Guided by an experienced artisan, craft your own ceramic cup while enjoying fine Armenian wine and relaxing music.",
      location_name: "Saryan Studio, 16 Saryan St, Yerevan",
      payment_details:
        "Idram: 104829510\nAmeriabank Card: 4052 5500 1842 9012 (Anahit M.)",
    },
  },
  "jazayin-ereko-taniqum": {
    ru: {
      title: "Джазовый вечер на крыше Еревана",
      description:
        "Закрытый музыкальный вечер с ограниченным числом мест под звуки живого саксофона и вечерние огни Еревана. Бронируйте место заранее.",
      location_name: "Терраса Каскад, ул. Таманяна 10, Ереван",
      payment_details:
        "Idram: 104829510\nКарта Inecobank: 5406 8800 4120 7734 (Давид Г.)",
    },
    en: {
      title: "Rooftop Jazz Night in Yerevan",
      description:
        "An intimate limited-capacity rooftop evening with live saxophone under the evening lights of Yerevan. Reserve your seat in advance.",
      location_name: "Cascade Terrace, 10 Tamanyan St, Yerevan",
      payment_details:
        "Idram: 104829510\nInecobank Card: 5406 8800 4120 7734 (Davit G.)",
    },
  },
};

// Also map exact Armenian titles in case a demo event was cloned with another slug
const TITLE_TO_DEMO_SLUG: Record<string, string> = {
  "Արամի և Անիի Հարսանիք": "aram-ani-harsaniq",
  "Կավագործության և գինու երեկո": "kavagortsutyun-ev-gini",
  "Ջազային երեկո Երևանի տանիքում": "jazayin-ereko-taniqum",
};

// Localized labels for all curated Armenia venues in armenia-venues.ts
const VENUE_FULL_LABEL_I18N: Record<string, { ru: string; en: string }> = {
  "Դվին Հոլլ, Պարոնյան 40, Երևան": {
    ru: "Двин Холл, ул. Пароняна 40, Ереван",
    en: "Dvin Music Hall, 40 Paronyan St, Yerevan",
  },
  "Փարավոն համալիր, Երևան-Աբովյան մայրուղի": {
    ru: "Комплекс Фараон, трасса Ереван–Абовян",
    en: "Pharaoh Complex, Yerevan–Abovyan Highway",
  },
  "Ֆլորենս ռեստորան, Բարբյուսի 64, Երևան": {
    ru: "Ресторан Флоренс, ул. Барбюса 64, Ереван",
    en: "Florence Restaurant, 64 Barbusse St, Yerevan",
  },
  "Լիվինգսթոն ռեստորան, Ծիծեռնակաբերդի խճուղի 1, Երևան": {
    ru: "Ресторан Ливингстон, Цицернакабердское ш. 1, Ереван",
    en: "Livingston Restaurant, 1 Tsitsernakaberd Hwy, Yerevan",
  },
  "Շերեփ ռեստորան, Ամիրյան 1, Երևան": {
    ru: "Ресторан Шереп, ул. Амиряна 1, Ереван",
    en: "Sherep Restaurant, 1 Amiryan St, Yerevan",
  },
  "Լավաշ ռեստորան, Թումանյան 21, Երևան": {
    ru: "Ресторан Лаваш, ул. Туманяна 21, Ереван",
    en: "Lavash Restaurant, 21 Tumanyan St, Yerevan",
  },
  "Ալեքսանդր հյուրանոց, Աբովյան 3/4, Երևան": {
    ru: "Отель The Alexander, ул. Абовяна 3/4, Ереван",
    en: "The Alexander Hotel, 3/4 Abovyan St, Yerevan",
  },
  "Արմենիա Մարիոթ հյուրանոց, Ամիրյան 1, Երևան": {
    ru: "Отель Armenia Marriott, ул. Амиряна 1, Ереван",
    en: "Armenia Marriott Hotel, 1 Amiryan St, Yerevan",
  },
  "Կասկադ Տեռասա, Թամանյան 10, Երևան": {
    ru: "Терраса Каскад, ул. Таманяна 10, Ереван",
    en: "Cascade Terrace, 10 Tamanyan St, Yerevan",
  },
  "Ռենեսանս Հոլլ, Մյասնիկյան պողոտա, Երևան": {
    ru: "Ренессанс Холл, пр. Мясникяна, Ереван",
    en: "Renaissance Hall, Myasnikyan Ave, Yerevan",
  },
  "Բելաջիո ռեստորան, Մյասնիկյան 2, Երևան": {
    ru: "Ресторан Белладжио, пр. Мясникяна 2, Ереван",
    en: "Bellagio Restaurant, 2 Myasnikyan Ave, Yerevan",
  },
  "Վահագնի ռեստորան, Վահագնի թաղամաս, Երևան": {
    ru: "Ресторан Ваагни, квартал Ваагни, Ереван",
    en: "Vahakni Restaurant, Vahakni District, Yerevan",
  },
  "Արարատ Հոլլ, Երևան": {
    ru: "Арарат Холл, Ереван",
    en: "Ararat Hall, Yerevan",
  },
  "Հրազդան սրահ, Ձորափի 72, Երևան": {
    ru: "Зал Раздан, ул. Дзорапи 72, Ереван",
    en: "Hrazdan Hall, 72 Dzorapi St, Yerevan",
  },
  "Մորենա սրահ, Աշտարակի խճուղի, Երևան": {
    ru: "Зал Морена, Аштаракское ш., Ереван",
    en: "Morena Hall, Ashtarak Hwy, Yerevan",
  },
  "Կովկաս պանդոկ / սրահ, Աշտարակի խճուղի, Երևան": {
    ru: "Таверна / Зал Кавказ, Аштаракское ш., Ереван",
    en: "Caucasus Tavern & Hall, Ashtarak Hwy, Yerevan",
  },
  "Պանդոկ Երևան, Տերյան 91, Երևան": {
    ru: "Таверна Ереван, ул. Теряна 91, Ереван",
    en: "Tavern Yerevan, 91 Teryan St, Yerevan",
  },
  "Մամա Ջան ռեստորան, Երևան": {
    ru: "Ресторан Мама Джан, Ереван",
    en: "Mama Jan Restaurant, Yerevan",
  },
  "Արամ Խաչատրյան համերգասրահ, Մաշտոցի 46, Երևան": {
    ru: "Концертный зал им. Арама Хачатуряна, пр. Маштоца 46, Ереван",
    en: "Aram Khachaturian Concert Hall, 46 Mashtots Ave, Yerevan",
  },
  "Կարեն Դեմիրճյան համալիր, Երևան": {
    ru: "СКК им. Карена Демирчяна, Ереван",
    en: "Karen Demirchyan Complex, Yerevan",
  },
  "Սարյան Արվեստանոց, Սարյան 16, Երևան": {
    ru: "Мастерская Сарьян, ул. Сарьяна 16, Ереван",
    en: "Saryan Studio, 16 Saryan St, Yerevan",
  },
  "Մեցցո ակումբ, Իսահակյան 28, Երևան": {
    ru: "Клуб Mezzo, ул. Исаакяна 28, Ереван",
    en: "Mezzo Classic House Club, 28 Isahakyan St, Yerevan",
  },
  "Պապարացցի ակումբ, Աբովյան 3, Երևան": {
    ru: "Клуб Paparazzi, ул. Абовяна 3, Ереван",
    en: "Paparazzi Club, 3 Abovyan St, Yerevan",
  },
  "Սուրբ Գայանե եկեղեցի, Վաղարշապատ": {
    ru: "Церковь Святой Гаяне, Вагаршапат",
    en: "Saint Gayane Church, Vagharshapat",
  },
  "Սուրբ Հռիփսիմե եկեղեցի, Վաղարշապատ": {
    ru: "Церковь Святой Рипсиме, Вагаршапат",
    en: "Saint Hripsime Church, Vagharshapat",
  },
  "Սուրբ Գրիգոր Լուսավորիչ եկեղեցի, Երևան": {
    ru: "Собор Святого Григория Просветителя, Ереван",
    en: "Saint Gregory the Illuminator Cathedral, Yerevan",
  },
  "Սուրբ Սարգիս եկեղեցի, Իսրայելյան 21, Երևան": {
    ru: "Церковь Святого Саркиса, ул. Исраеляна 21, Ереван",
    en: "Saint Sarkis Church, 21 Israelyan St, Yerevan",
  },
  "Սաղմոսավանք, Արագածոտնի մարզ": {
    ru: "Сагмосаванк, Арагацотнская область",
    en: "Saghmosavank Monastery, Aragatsotn",
  },
  "Գոլդեն Փելես հյուրանոց, Ծաղկաձոր": {
    ru: "Отель Golden Palace, Цахкадзор",
    en: "Golden Palace Hotel, Tsaghkadzor",
  },
  "Թուֆենկյան Հին Դիլիջան, Դիլիջան": {
    ru: "Tufenkian Old Dilijan, Дилижан",
    en: "Tufenkian Old Dilijan, Dilijan",
  },
  "Իմպերիալ սրահ, Գյումրի": {
    ru: "Зал Империал, Гюмри",
    en: "Imperial Palace Hall, Gyumri",
  },
};

const DRESS_CODE_I18N: Record<string, { ru: string; en: string }> = {
  "Երեկոյան դասական": {
    ru: "Вечерний классический",
    en: "Evening Classic",
  },
  "Սպիտակ / Պաստելային": {
    ru: "Белый / Пастельный",
    en: "White / Pastel",
  },
  "Կոկտեյլային": {
    ru: "Коктейльный",
    en: "Cocktail Attire",
  },
  "Ազատ / Smart Casual": {
    ru: "Свободный / Smart Casual",
    en: "Smart Casual",
  },
};

function findDemoOverride(
  slug: string | null | undefined,
  title: string | null | undefined,
  locale: Locale
): LocalizedEventOverride | null {
  if (locale === "hy") return null;
  const cleanSlug = (slug || "").trim();
  if (cleanSlug && DEMO_EVENT_OVERRIDES[cleanSlug]) {
    return DEMO_EVENT_OVERRIDES[cleanSlug][locale];
  }
  const cleanTitle = (title || "").trim();
  const mappedSlug = cleanTitle ? TITLE_TO_DEMO_SLUG[cleanTitle] : undefined;
  if (mappedSlug && DEMO_EVENT_OVERRIDES[mappedSlug]) {
    return DEMO_EVENT_OVERRIDES[mappedSlug][locale];
  }
  return null;
}

export function localizeVenueLabel(
  locationName: string | null | undefined,
  locale: Locale
): string {
  const raw = (locationName || "").trim();
  if (!raw || locale === "hy") return raw;
  return VENUE_FULL_LABEL_I18N[raw]?.[locale] || raw;
}

export function localizeDressCode(
  dressCode: string | null | undefined,
  locale: Locale
): string {
  const raw = (dressCode || "").trim();
  if (!raw || locale === "hy") return raw;
  return DRESS_CODE_I18N[raw]?.[locale] || raw;
}

export function localizeEventTitle(
  event: { slug?: string | null; title?: string | null },
  locale: Locale
): string {
  const raw = (event.title || "").trim();
  if (locale === "hy") return raw;
  const ov = findDemoOverride(event.slug, event.title, locale);
  return ov?.title || raw;
}

export function localizeEventDescription(
  event: {
    slug?: string | null;
    title?: string | null;
    description?: string | null;
  },
  locale: Locale
): string {
  const raw = (event.description || "").trim();
  if (locale === "hy") return raw;
  const ov = findDemoOverride(event.slug, event.title, locale);
  return ov?.description || raw;
}

export function localizeEventLocation(
  event: {
    slug?: string | null;
    title?: string | null;
    location_name?: string | null;
  },
  locale: Locale
): string {
  const raw = (event.location_name || "").trim();
  if (locale === "hy") return raw;
  const ov = findDemoOverride(event.slug, event.title, locale);
  if (ov?.location_name) return ov.location_name;
  return localizeVenueLabel(raw, locale);
}

export function localizeEventPaymentDetails(
  event: {
    slug?: string | null;
    title?: string | null;
    payment_details?: string | null;
  },
  locale: Locale
): string {
  const raw = (event.payment_details || "").trim();
  if (locale === "hy") return raw;
  const ov = findDemoOverride(event.slug, event.title, locale);
  return ov?.payment_details || raw;
}

export function localizeEventSchedule(
  event: {
    slug?: string | null;
    title?: string | null;
    schedule_items?: ScheduleItem[] | null;
  },
  locale: Locale
): ScheduleItem[] {
  const items = Array.isArray(event.schedule_items) ? event.schedule_items : [];
  if (locale === "hy" || items.length === 0) return items;
  const ov = findDemoOverride(event.slug, event.title, locale);
  return items.map((item, idx) => {
    const ovItem = ov?.schedule_items?.[idx];
    return {
      ...item,
      title: ovItem?.title || item.title,
      location:
        ovItem?.location ||
        (item.location ? localizeVenueLabel(item.location, locale) : item.location),
    };
  });
}

export function localizeEventContent<
  T extends {
    slug?: string | null;
    title: string;
    description?: string | null;
    location_name: string;
    dress_code?: string | null;
    payment_details?: string | null;
    schedule_items?: ScheduleItem[] | null;
  },
>(event: T, locale: Locale): T {
  if (locale === "hy") return event;
  const ov = findDemoOverride(event.slug, event.title, locale);
  return {
    ...event,
    title: ov?.title || event.title,
    description:
      ov?.description ?? (event.description ?? ""),
    location_name:
      ov?.location_name || localizeVenueLabel(event.location_name, locale),
    dress_code:
      ov?.dress_code ??
      (event.dress_code ? localizeDressCode(event.dress_code, locale) : event.dress_code),
    payment_details: ov?.payment_details ?? event.payment_details,
    schedule_items: event.schedule_items
      ? localizeEventSchedule(event, locale)
      : event.schedule_items,
  };
}
