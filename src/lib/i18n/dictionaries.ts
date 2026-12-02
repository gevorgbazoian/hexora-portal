import { Locale } from "./types";

export function pickLocale<T>(locale: Locale, hy: T, ru: T, en: T): T {
  if (locale === "ru") return ru;
  if (locale === "en") return en;
  return hy;
}

export interface PortalDictionary {
  brand: {
    subtitle: string;
    motto: string;
    copyright: string;
  };
  nav: {
    loginRegister: string;
    loginShort: string;
    myProfile: string;
    profileShort: string;
    home: string;
    terms: string;
    privacy: string;
    contact: string;
  };
  home: {
    heroBadge: string;
    heroTitleLine1: string;
    heroTitleLine2: string;
    heroTitleLine3: string;
    heroSubtitle: string;
    ctaCreateInvite: string;
    ctaCreateEvent: string;
    trustPersonalTitle: string;
    trustPersonalDesc: string;
    trustEventsTitle: string;
    trustEventsDesc: string;
    trustFreeTitle: string;
    trustFreeDesc: string;
    showcaseBadge: string;
    showcaseTitle: string;
    showcaseSubtitle: string;
    howBadge: string;
    howTitle: string;
    howStep1Title: string;
    howStep1Desc: string;
    howStep2Title: string;
    howStep2Desc: string;
    howStep3Title: string;
    howStep3Desc: string;
  };
  common: {
    free: string;
    paid: string;
    all: string;
    search: string;
    save: string;
    saving: string;
    cancel: string;
    close: string;
    delete: string;
    edit: string;
    back: string;
    next: string;
    loading: string;
    copied: string;
    copy: string;
    share: string;
    open: string;
    notFound: string;
    networkError: string;
  };
}

const DICTIONARIES: Record<Locale, PortalDictionary> = {
  hy: {
    brand: {
      subtitle: "Թվային հրավեր և անցագիր",
      motto: "Հրավիրիր սրտանց • Կազմակերպիր անթերի",
      copyright: "© HEXORA PORTAL • Հայաստան",
    },
    nav: {
      loginRegister: "Մուտք / Գրանցում",
      loginShort: "Մուտք",
      myProfile: "Իմ պրոֆիլը",
      profileShort: "Պրոֆիլ",
      home: "Գլխավոր",
      terms: "Պայմաններ",
      privacy: "Գաղտնիություն",
      contact: "Կապ",
    },
    home: {
      heroBadge: "Թվային հրավերներ և միջոցառումներ",
      heroTitleLine1: "Հրավիրիր սրտանց,",
      heroTitleLine2: "կազմակերպիր",
      heroTitleLine3: "անթերի",
      heroSubtitle:
        "Ստեղծիր անձնական հրավիրատոմս (հարսանիք, ծնունդ, կնունք) կամ միջոցառում մեկ րոպեում։ Յուրաքանչյուր հյուր ստանում է իր անհատական QR անցագիրը։",
      ctaCreateInvite: "Ստեղծել հրավեր",
      ctaCreateEvent: "Ստեղծել միջոցառում",
      trustPersonalTitle: "Անձնական տոներ",
      trustPersonalDesc: "Հարսանիք, ծնունդ, կնունք, ատամհատիկ • Միայն հղումով",
      trustEventsTitle: "Միջոցառումներ",
      trustEventsDesc: "Համերգ, կոնֆերանս, մաֆիա, երեկույթ • Սահմանափակ տեղեր",
      trustFreeTitle: "Անհատական QR անցագիր",
      trustFreeDesc: "Մեկ սկանով մուտքի ստուգում և հյուրերի սեղանների կառավարում",
      showcaseBadge: "Հանրային միջոցառումներ",
      showcaseTitle: "Բոլոր միջոցառումները",
      showcaseSubtitle:
        "Գտիր առաջիկա համերգները, սեմինարները, խաղային երեկոներն ու հանրային իրադարձությունները և ամրագրիր տեղդ մեկ րոպեում։",
      howBadge: "Պարզ՝ ընդամենը 3 քայլով",
      howTitle: "Ինչպես է աշխատում HEXORA-ն",
      howStep1Title: "1. Ստեղծիր 1 րոպեում",
      howStep1Desc:
        "Ընտրիր ձևաչափը, լրացրու ամսաթիվն ու վայրը և ստացիր պատրաստի թվային հրավիրատոմս կամ միջոցառման էջ։",
      howStep2Title: "2. Կիսվիր հղումով",
      howStep2Desc:
        "Ուղարկիր հղումը WhatsApp-ով, Telegram-ով կամ Instagram-ով։ Հյուրը հաստատում է մասնակցությունը և ստանում անհատական QR անցագիր։",
      howStep3Title: "3. Կառավարիր մուտքն ու սեղանները",
      howStep3Desc:
        "Տեսիր բոլոր հաստատված հյուրերին, բաշխիր սեղաններն ու ստուգիր մուտքը QR սկաներով՝ առանց թղթի ու խառնաշփոթի։",
    },
    common: {
      free: "Անվճար",
      paid: "Վճարովի",
      all: "Բոլորը",
      search: "Որոնել",
      save: "Պահպանել",
      saving: "Պահպանվում է...",
      cancel: "Չեղարկել",
      close: "Փակել",
      delete: "Ջնջել",
      edit: "Խմբագրել",
      back: "Հետ",
      next: "Հաջորդը",
      loading: "Բեռնվում է...",
      copied: "Պատճենված է",
      copy: "Պատճենել",
      share: "Կիսվել",
      open: "Բացել",
      notFound: "Չի գտնվել",
      networkError: "Ցանցային սխալ։ Խնդրում ենք կրկին փորձել։",
    },
  },
  ru: {
    brand: {
      subtitle: "Цифровые приглашения и QR",
      motto: "Приглашай от души • Организуй безупречно",
      copyright: "© HEXORA PORTAL • Армения",
    },
    nav: {
      loginRegister: "Вход / Регистрация",
      loginShort: "Вход",
      myProfile: "Мой профиль",
      profileShort: "Профиль",
      home: "Главная",
      terms: "Условия",
      privacy: "Конфиденциальность",
      contact: "Контакты",
    },
    home: {
      heroBadge: "Цифровые приглашения и мероприятия",
      heroTitleLine1: "Приглашай от души,",
      heroTitleLine2: "организуй",
      heroTitleLine3: "безупречно",
      heroSubtitle:
        "Создайте личное приглашение (свадьба, день рождения, крестины) или публичное мероприятие за минуту. Каждый гость получает именной QR-пропуск.",
      ctaCreateInvite: "Создать приглашение",
      ctaCreateEvent: "Создать мероприятие",
      trustPersonalTitle: "Личные праздники",
      trustPersonalDesc: "Свадьба, ДР, крестины, атаматик • Только по ссылке",
      trustEventsTitle: "Мероприятия",
      trustEventsDesc: "Концерты, конференции, мафия, вечеринки • Контроль мест",
      trustFreeTitle: "Именной QR-пропуск",
      trustFreeDesc: "Мгновенная проверка входа сканером и рассадка по столам",
      showcaseBadge: "Публичные мероприятия",
      showcaseTitle: "Все мероприятия",
      showcaseSubtitle:
        "Найдите ближайшие концерты, семинары, игровые вечера и открытые события и забронируйте место за минуту.",
      howBadge: "Просто — всего за 3 шага",
      howTitle: "Как работает HEXORA",
      howStep1Title: "1. Создайте за 1 минуту",
      howStep1Desc:
        "Выберите формат, укажите дату и место — и получите готовое цифровое приглашение или страницу события.",
      howStep2Title: "2. Поделитесь ссылкой",
      howStep2Desc:
        "Отправьте ссылку в WhatsApp, Telegram или Instagram. Гость подтверждает участие и сразу получает именной QR-пропуск.",
      howStep3Title: "3. Управляйте входом и столами",
      howStep3Desc:
        "Отслеживайте гостей, распределяйте рассадку и проверяйте вход QR-сканером — без бумажных списков и путаницы.",
    },
    common: {
      free: "Бесплатно",
      paid: "Платно",
      all: "Все",
      search: "Поиск",
      save: "Сохранить",
      saving: "Сохранение...",
      cancel: "Отмена",
      close: "Закрыть",
      delete: "Удалить",
      edit: "Редактировать",
      back: "Назад",
      next: "Далее",
      loading: "Загрузка...",
      copied: "Скопировано",
      copy: "Копировать",
      share: "Поделиться",
      open: "Открыть",
      notFound: "Не найдено",
      networkError: "Ошибка сети. Пожалуйста, попробуйте снова.",
    },
  },
  en: {
    brand: {
      subtitle: "Digital Invites & QR Pass",
      motto: "Invite from the heart • Organize flawlessly",
      copyright: "© HEXORA PORTAL • Armenia",
    },
    nav: {
      loginRegister: "Sign In / Sign Up",
      loginShort: "Sign In",
      myProfile: "My Profile",
      profileShort: "Profile",
      home: "Home",
      terms: "Terms",
      privacy: "Privacy",
      contact: "Contact",
    },
    home: {
      heroBadge: "Digital Invitations & Events",
      heroTitleLine1: "Invite from the heart,",
      heroTitleLine2: "organize",
      heroTitleLine3: "flawlessly",
      heroSubtitle:
        "Create a personal invitation (wedding, birthday, baptism) or public event in one minute. Every guest receives a personal QR pass.",
      ctaCreateInvite: "Create Invitation",
      ctaCreateEvent: "Create Event",
      trustPersonalTitle: "Personal Celebrations",
      trustPersonalDesc: "Wedding, birthday, baptism • Private link only",
      trustEventsTitle: "Public Events",
      trustEventsDesc: "Concerts, conferences, mafia, parties • Limited seats",
      trustFreeTitle: "Personal QR Pass",
      trustFreeDesc: "One-scan door check-in and effortless table seating management",
      showcaseBadge: "Public Events",
      showcaseTitle: "All Events",
      showcaseSubtitle:
        "Discover upcoming concerts, workshops, game nights, and public events — reserve your seat in under a minute.",
      howBadge: "Simple — just 3 steps",
      howTitle: "How HEXORA Works",
      howStep1Title: "1. Create in 1 Minute",
      howStep1Desc:
        "Pick a format, enter date and venue, and get a polished digital invitation or event registration page.",
      howStep2Title: "2. Share the Link",
      howStep2Desc:
        "Send the link via WhatsApp, Telegram, or Instagram. Guests confirm attendance and instantly receive a personal QR pass.",
      howStep3Title: "3. Manage Check-in & Tables",
      howStep3Desc:
        "Track confirmed guests, assign tables and seats, and scan passes at the door — no spreadsheets or confusion.",
    },
    common: {
      free: "Free",
      paid: "Paid",
      all: "All",
      search: "Search",
      save: "Save",
      saving: "Saving...",
      cancel: "Cancel",
      close: "Close",
      delete: "Delete",
      edit: "Edit",
      back: "Back",
      next: "Next",
      loading: "Loading...",
      copied: "Copied",
      copy: "Copy",
      share: "Share",
      open: "Open",
      notFound: "Not found",
      networkError: "Network error. Please try again.",
    },
  },
};

export function getDictionary(locale: Locale): PortalDictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES.hy;
}
