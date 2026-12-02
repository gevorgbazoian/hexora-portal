import { Locale } from "./types";

/**
 * Թարգմանում է սերվերի / API-ի կամ վալիդացիայի հայերեն հաղորդագրությունները RU և EN,
 * որպեսզի RU կամ EN ընտրելիս ոչ մի հայերեն սխալի տեքստ չմնա։
 */
const EXACT_MAP: Record<string, { ru: string; en: string }> = {
  "Այս տեղը հենց նոր զբաղեցվեց, ընտրեք այլ տեղ": {
    ru: "Это место только что заняли, выберите другое место.",
    en: "This seat was just taken. Please choose another seat.",
  },
  "Անցագրի կոդը դատարկ է։": {
    ru: "Код пропуска пуст.",
    en: "Pass code is empty.",
  },
  "Անցագիրը չի գտնվել համակարգում։": {
    ru: "Пропуск не найден в системе.",
    en: "Pass was not found in the system.",
  },
  "Այս անցագիրը այլ միջոցառման է պատկանում": {
    ru: "Этот пропуск относится к другому мероприятию.",
    en: "This pass belongs to another event.",
  },
  "Այս անցագիրն արդեն օգտագործված է": {
    ru: "Этот пропуск уже использован.",
    en: "This pass has already been used.",
  },
  "Անցագիրը մերժված է կամ չեղարկված": {
    ru: "Пропуск отклонён или отменён.",
    en: "This pass has been rejected or cancelled.",
  },
  "Վճարումը դեռ հաստատված չէ": {
    ru: "Оплата ещё не подтверждена.",
    en: "Payment has not been approved yet.",
  },
  "Մուտքը պաշտպանված է։ Խնդրում ենք մուտք գործել վահանակ։": {
    ru: "Доступ защищён. Пожалуйста, войдите в панель.",
    en: "Access is protected. Please sign in to the panel.",
  },
  "Սխալ մուտքի կոդ կամ գաղտնաբառ։": {
    ru: "Неверный код доступа или пароль.",
    en: "Incorrect access code or password.",
  },
  "Սխալ հեռախոսահամար/էլ․ փոստ կամ գաղտնաբառ։ Ստուգեք տվյալները կամ գրանցվեք։": {
    ru: "Неверный телефон/email или PIN-код. Проверьте данные или зарегистрируйтесь.",
    en: "Incorrect phone/email or PIN. Check your details or register.",
  },
  "Այս հեռախոսահամարով կամ էլ․ փոստով արդեն կա գրանցված կազմակերպիչ։": {
    ru: "Аккаунт с этим телефоном или email уже зарегистрирован.",
    en: "An account with this phone number or email already exists.",
  },
  "Խնդրում ենք մուտքագրել առնվազն 2 նիշից բաղկացած անուն։": {
    ru: "Пожалуйста, введите имя (не менее 2 символов).",
    en: "Please enter a name with at least 2 characters.",
  },
  "Նոր PIN կոդը պետք է կազմված լինի ճիշտ 4 թվանշանից։": {
    ru: "Новый PIN-код должен состоять ровно из 4 цифр.",
    en: "The new PIN must be exactly 4 digits.",
  },
  "Խնդրում ենք նշել ճիշտ հեռախոսահամար կամ էլ․ փոստ։": {
    ru: "Укажите корректный номер телефона или email.",
    en: "Please enter a valid phone number or email.",
  },
  "Խնդրում ենք մուտքագրել Ձեր հեռախոսահամարը կամ էլ․ փոստը։": {
    ru: "Пожалуйста, введите ваш номер телефона или email.",
    en: "Please enter your phone number or email.",
  },
  "Խնդրում ենք մուտքագրել Ձեր հեռախոսահամարը։": {
    ru: "Пожалуйста, введите ваш номер телефона.",
    en: "Please enter your phone number.",
  },
  "Խնդրում ենք մուտքագրել վավեր էլ․ փոստի հասցե (օր․՝ name@example.com)։": {
    ru: "Введите корректный email (например, name@example.com).",
    en: "Please enter a valid email address (e.g. name@example.com).",
  },
  "Խնդրում ենք մուտքագրել վավեր հեռախոսահամար (օր․՝ +374 99 123456)։": {
    ru: "Введите корректный номер телефона (например, +374 99 123456).",
    en: "Please enter a valid phone number (e.g. +374 99 123456).",
  },
  "Հայկական բջջային համարը պետք է լինի 8 թվանշան (+374-ից հետո)։": {
    ru: "Армянский номер должен содержать 8 цифр после +374.",
    en: "Armenian phone numbers must have 8 digits after +374.",
  },
  "Ռուսական համարը պետք է լինի 10 թվանշան (+7-ից հետո)։": {
    ru: "Российский номер должен содержать 10 цифр после +7.",
    en: "Russian phone numbers must have 10 digits after +7.",
  },
  "ԱՄՆ համարը պետք է լինի 10 թվանշան (+1-ից հետո)։": {
    ru: "Номер США должен содержать 10 цифр после +1.",
    en: "US phone numbers must have 10 digits after +1.",
  },
  "Խնդրում ենք լրացնել անվանումը, ամսաթիվը և վայրը։": {
    ru: "Пожалуйста, заполните название, дату и место проведения.",
    en: "Please fill in the title, date, and location.",
  },
  "Կտրոնի ֆայլը պարտադիր է։ Խնդրում ենք կցել վճարման կտրոնը։": {
    ru: "Чек об оплате обязателен. Пожалуйста, прикрепите файл чека.",
    en: "Payment receipt is required. Please attach your receipt file.",
  },
  "Կտրոնի չափը չպետք է գերազանցի 5 ՄԲ-ը։": {
    ru: "Размер файла чека не должен превышать 5 МБ.",
    en: "Receipt file size must not exceed 5 MB.",
  },
  "Թույլատրվում են միայն JPG, PNG, WebP կամ PDF ֆայլեր։": {
    ru: "Допустимы только файлы JPG, PNG, WebP или PDF.",
    en: "Only JPG, PNG, WebP, or PDF files are allowed.",
  },
  "Թույլատրվում են միայն JPG, PNG կամ WebP նկարներ։": {
    ru: "Допустимы только изображения JPG, PNG или WebP.",
    en: "Only JPG, PNG, or WebP images are allowed.",
  },
  "Նկարի չափը չպետք է գերազանցի 5 ՄԲ-ը։": {
    ru: "Размер изображения не должен превышать 5 МБ.",
    en: "Image size must not exceed 5 MB.",
  },
  "Ընտրված միջոցառման կամ ժամի ազատ տեղերը չեն բավականացնում։": {
    ru: "Недостаточно свободных мест на выбранное мероприятие или время.",
    en: "Not enough available seats left for this event or time slot.",
  },
  "Այս հրավիրատոմսը նախատեսված է միայն 1 հոգու համար (1 անցագիր)։": {
    ru: "Это приглашение рассчитано только на 1 персону (1 пропуск).",
    en: "This invitation is for 1 person only (1 pass).",
  },
  "Կառավարման հղումն անվավեր է կամ իրադարձությունը չի գտնվել։": {
    ru: "Ссылка управления недействительна или мероприятие не найдено.",
    en: "Management link is invalid or event was not found.",
  },
};

export function translateApiMessage(raw: string | undefined | null, locale: Locale): string {
  const msg = (raw || "").trim();
  if (!msg || locale === "hy") return msg;

  const exact = EXACT_MAP[msg];
  if (exact) return exact[locale];

  // Դինամիկ «Բարի գալուստ, ... • Ձեր տեղը՝ ...» check-in հաղորդագրություն
  if (msg.startsWith("Բարի գալուստ")) {
    const nameMatch = msg.match(/^Բարի գալուստ,\s*([^•]+)/);
    const guestName = nameMatch?.[1]?.trim() || "";
    const hasUnassigned = msg.includes("Տեղը դեռ նշանակված չէ");
    if (locale === "ru") {
      if (hasUnassigned) {
        return `Добро пожаловать, ${guestName} • Место ещё не назначено`;
      }
      const seatPart = msg.split("Ձեր տեղը՝")[1]?.trim() || "";
      return seatPart
        ? `Добро пожаловать, ${guestName} • Ваше место: ${localizeSeatingText(seatPart, "ru")}`
        : `Добро пожаловать, ${guestName}`;
    }
    if (locale === "en") {
      if (hasUnassigned) {
        return `Welcome, ${guestName} • Seat not assigned yet`;
      }
      const seatPart = msg.split("Ձեր տեղը՝")[1]?.trim() || "";
      return seatPart
        ? `Welcome, ${guestName} • Your seat: ${localizeSeatingText(seatPart, "en")}`
        : `Welcome, ${guestName}`;
    }
  }

  if (msg.includes("արդեն օգտագործված է") || msg.includes("Արդեն մուտք")) {
    return locale === "ru"
      ? "Этот пропуск уже был использован для входа."
      : "This pass has already been used for entry.";
  }
  if (msg.includes("ազատ տեղերը") || msg.includes("սպառված")) {
    return locale === "ru"
      ? "Свободные места закончились."
      : "No available seats remaining.";
  }
  if (msg.includes("հեռախոսահամար") || msg.includes("էլ․ փոստ")) {
    return locale === "ru"
      ? "Проверьте правильность номера телефона или email."
      : "Please check your phone number or email address.";
  }
  if (msg.includes("PIN") || msg.includes("գաղտնաբառ")) {
    return locale === "ru"
      ? "Неверный 4-значный PIN-код."
      : "Invalid 4-digit PIN code.";
  }
  if (msg.includes("Կապի խնդիր")) {
    return locale === "ru"
      ? "Ошибка соединения. Попробуйте ещё раз."
      : "Connection error. Please try again.";
  }

  return msg;
}

export function localizeTableName(raw: string | null | undefined, locale: Locale): string {
  const clean = (raw || "").trim();
  if (!clean || locale === "hy") return clean;
  const m = clean.match(/^Սեղան\s*№?\s*(\d+)$/i);
  if (m) {
    return locale === "ru" ? `Стол № ${m[1]}` : `Table #${m[1]}`;
  }
  return clean;
}

export function localizeSeatName(raw: string | null | undefined, locale: Locale): string {
  const clean = (raw || "").trim();
  if (!clean) return "";
  const digits = clean.match(/\d+/)?.[0];
  if (locale === "hy") {
    return digits ? `Աթոռ № ${digits}` : clean;
  }
  if (locale === "ru") {
    return digits ? `Место № ${digits}` : clean;
  }
  return digits ? `Seat #${digits}` : clean;
}

export function localizeSeatingText(raw: string, locale: Locale): string {
  if (locale === "hy") return raw;
  return raw
    .replace(/(\d+)-?(?:ին|րդ)\s*սեղան/gi, (_, n) =>
      locale === "ru" ? `Стол № ${n}` : `Table #${n}`
    )
    .replace(/(\d+)-?(?:ին|րդ)\s*աթոռ/gi, (_, n) =>
      locale === "ru" ? `Место № ${n}` : `Seat #${n}`
    )
    .replace(/Սեղան\s*№?\s*(\d+)/gi, (_, n) =>
      locale === "ru" ? `Стол № ${n}` : `Table #${n}`
    )
    .replace(/Աթոռ\s*№?\s*(\d+)/gi, (_, n) =>
      locale === "ru" ? `Место № ${n}` : `Seat #${n}`
    );
}
