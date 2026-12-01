/**
 * Հեռախոսահամարի, էլ․ փոստի և Telegram անվան ճշգրիտ վալիդացիա ու գեղեցիկ ֆորմատավորում
 */

export interface ContactValidationResult {
  valid: boolean;
  formatted: string;
  kind?: "phone" | "telegram" | "email" | "empty";
  error?: string;
}

export type PhoneCountryCode = "AM" | "RU" | "US";

export interface PhoneCountryConfig {
  id: PhoneCountryCode;
  dialCode: string; // "+374" | "+7" | "+1"
  digitsPrefix: string; // "374" | "7" | "1"
  label: string;
  shortLabel: string;
  localDigitsLength: number; // 8 for AM, 10 for RU & US
  placeholder: string;
}

export const PHONE_COUNTRIES: PhoneCountryConfig[] = [
  {
    id: "AM",
    dialCode: "+374",
    digitsPrefix: "374",
    label: "Հայաստան (+374)",
    shortLabel: "+374 (AM)",
    localDigitsLength: 8,
    placeholder: "91 12 34 56",
  },
  {
    id: "RU",
    dialCode: "+7",
    digitsPrefix: "7",
    label: "Ռուսաստան (+7)",
    shortLabel: "+7 (RU)",
    localDigitsLength: 10,
    placeholder: "916 123 45 67",
  },
  {
    id: "US",
    dialCode: "+1",
    digitsPrefix: "1",
    label: "ԱՄՆ (+1)",
    shortLabel: "+1 (US)",
    localDigitsLength: 10,
    placeholder: "818 555 0199",
  },
];

export function getPhoneCountryConfig(
  code: PhoneCountryCode
): PhoneCountryConfig {
  return PHONE_COUNTRIES.find((c) => c.id === code) ?? PHONE_COUNTRIES[0];
}

export function formatLocalDigitsForCountry(
  localDigitsRaw: string,
  country: PhoneCountryCode
): string {
  const cfg = getPhoneCountryConfig(country);
  let digits = localDigitsRaw.replace(/\D/g, "");

  // Եթե Հայաստանի դեպքում օգտատերը գրել է «091...» (9 նիշ), հեռացնում ենք առաջին 0-ն
  if (country === "AM" && digits.startsWith("0") && digits.length <= 9) {
    digits = digits.slice(1);
  }
  digits = digits.slice(0, cfg.localDigitsLength);

  if (country === "AM") {
    return [
      digits.slice(0, 2),
      digits.slice(2, 4),
      digits.slice(4, 6),
      digits.slice(6, 8),
    ]
      .filter(Boolean)
      .join(" ");
  }

  if (country === "RU") {
    return [
      digits.slice(0, 3),
      digits.slice(3, 6),
      digits.slice(6, 8),
      digits.slice(8, 10),
    ]
      .filter(Boolean)
      .join(" ");
  }

  // US: XXX XXX XXXX
  return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 10)]
    .filter(Boolean)
    .join(" ");
}

export function parsePhoneToCountryAndLocal(raw: string): {
  country: PhoneCountryCode;
  localDigits: string;
} {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) {
    return { country: "AM", localDigits: "" };
  }
  if (digits.startsWith("374")) {
    return { country: "AM", localDigits: digits.slice(3, 11) };
  }
  if (digits.startsWith("0") && digits.length <= 9) {
    return { country: "AM", localDigits: digits.slice(1, 9) };
  }
  if (trimmed.startsWith("+7") || (digits.startsWith("7") && digits.length >= 10)) {
    return { country: "RU", localDigits: digits.slice(1, 11) };
  }
  if (trimmed.startsWith("+1") || (digits.startsWith("1") && digits.length >= 10)) {
    return { country: "US", localDigits: digits.slice(1, 11) };
  }
  return { country: "AM", localDigits: digits.slice(0, 8) };
}

export function composeFullPhone(
  country: PhoneCountryCode,
  localDigitsRaw: string
): string {
  const formattedLocal = formatLocalDigitsForCountry(localDigitsRaw, country);
  if (!formattedLocal) return "";
  const cfg = getPhoneCountryConfig(country);
  return `${cfg.dialCode} ${formattedLocal}`;
}

export function validatePhoneForCountry(
  country: PhoneCountryCode,
  localDigitsRaw: string,
  options: { required: boolean }
): ContactValidationResult {
  const cfg = getPhoneCountryConfig(country);
  let digits = localDigitsRaw.replace(/\D/g, "");
  if (country === "AM" && digits.startsWith("0") && digits.length === 9) {
    digits = digits.slice(1);
  }
  if (!digits) {
    if (options.required) {
      return {
        valid: false,
        formatted: "",
        error: `Խնդրում ենք մուտքագրել Ձեր հեռախոսահամարը (${cfg.dialCode} ${cfg.placeholder})։`,
      };
    }
    return { valid: true, formatted: "", kind: "empty" };
  }

  if (digits.length !== cfg.localDigitsLength) {
    return {
      valid: false,
      formatted: composeFullPhone(country, digits),
      error: `${cfg.label} համարը պետք է բաղկացած լինի ${cfg.localDigitsLength} թվանշանից (օր․՝ ${cfg.dialCode} ${cfg.placeholder})։`,
    };
  }

  if (country === "AM" && digits[0] === "0") {
    return {
      valid: false,
      formatted: composeFullPhone(country, digits),
      error: "Հայկական հեռախոսահամարը +374-ից հետո չի կարող սկսվել 0-ով (օր․՝ +374 91 12 34 56)։",
    };
  }

  return {
    valid: true,
    formatted: composeFullPhone(country, digits),
    kind: "phone",
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TELEGRAM_RE = /^@[a-zA-Z][a-zA-Z0-9_]{3,31}$/;

/**
 * Ֆորմատավորում է հայկական (+374 XX XX XX XX) կամ միջազգային հեռախոսահամարը
 */
export function formatPhoneNumber(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s\-().]/g, "");
  if (!cleaned) return null;

  // Թույլատրում ենք միայն թվեր և սկզբում ըստ ցանկության «+» նշան
  if (!/^\+?\d+$/.test(cleaned)) {
    return null;
  }

  const hasPlus = cleaned.startsWith("+");
  const digits = hasPlus ? cleaned.slice(1) : cleaned;

  // Հայկական տեղական ֆորմատ՝ 0XXXXXXXX (9 նիշ, օր․՝ 091123456)
  if (!hasPlus && digits.length === 9 && digits.startsWith("0") && digits[1] !== "0") {
    const local = digits.slice(1); // 8 թվանշան
    return `+374 ${local.slice(0, 2)} ${local.slice(2, 4)} ${local.slice(4, 6)} ${local.slice(6, 8)}`;
  }

  // Հայկական միջազգային ֆորմատ՝ +374XXXXXXXX կամ 374XXXXXXXX (11 նիշ)
  if (digits.length === 11 && digits.startsWith("374") && digits[3] !== "0") {
    const local = digits.slice(3); // 8 թվանշան
    return `+374 ${local.slice(0, 2)} ${local.slice(2, 4)} ${local.slice(4, 6)} ${local.slice(6, 8)}`;
  }

  // Ռուսական (+7) և ԱՄՆ (+1)՝ ճիշտ 10 տեղական թվանշան (ընդհանուր 11 նիշ)
  if (digits.length === 11 && digits.startsWith("7")) {
    return `+7 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9, 11)}`;
  }
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+1 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 11)}`;
  }

  // Բացառում ենք թերի +374, +7, +1 համարները
  if (digits.startsWith("374") || digits.startsWith("7") || digits.startsWith("1")) {
    return null;
  }

  // Այլ միջազգային E.164 ֆորմատ (առնվազն 10, առավելագույնը 15 թվանշան)
  if (digits.length >= 10 && digits.length <= 15 && !digits.startsWith("0")) {
    const groups = digits.match(/.{1,3}/g) || [digits];
    return `+${groups.join(" ")}`;
  }

  return null;
}

/**
 * Վալիդացիա հյուրի հայտի կոնտակտի համար (հեռախոսահամար կամ @telegram)
 */
export function validateGuestContact(
  raw: string,
  options: { required: boolean }
): ContactValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    if (options.required) {
      return {
        valid: false,
        formatted: "",
        error:
          "Խնդրում ենք նշել Ձեր հեռախոսահամարը (օր․՝ +374 91 12 34 56) կամ Telegram անունը (@anun)։",
      };
    }
    return { valid: true, formatted: "", kind: "empty" };
  }

  if (trimmed.startsWith("@")) {
    if (TELEGRAM_RE.test(trimmed)) {
      return { valid: true, formatted: trimmed, kind: "telegram" };
    }
    return {
      valid: false,
      formatted: trimmed,
      error:
        "Telegram անունը պետք է սկսվի @-ով և պարունակի առնվազն 5 լատինատառ կամ թվանշան (օր․՝ @armen_s)։",
    };
  }

  const formattedPhone = formatPhoneNumber(trimmed);
  if (formattedPhone) {
    return { valid: true, formatted: formattedPhone, kind: "phone" };
  }

  return {
    valid: false,
    formatted: trimmed,
    error:
      "Խնդրում ենք մուտքագրել ամբողջական հեռախոսահամար (օր․՝ +374 91 12 34 56 կամ 091 12 34 56) կամ Telegram (@anun)։",
  };
}

/**
 * Վալիդացիա կազմակերպչի գրանցման կոնտակտի համար (հեռախոսահամար կամ էլ․ փոստ)
 */
export function validateOrganizerContactInput(
  raw: string
): ContactValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      formatted: "",
      error:
        "Խնդրում ենք մուտքագրել Ձեր հեռախոսահամարը (օր․՝ +374 91 12 34 56) կամ էլ․ փոստը։",
    };
  }

  if (trimmed.includes("@")) {
    if (EMAIL_RE.test(trimmed)) {
      return {
        valid: true,
        formatted: trimmed.toLowerCase(),
        kind: "email",
      };
    }
    return {
      valid: false,
      formatted: trimmed,
      error: "Խնդրում ենք մուտքագրել վավեր էլ․ փոստի հասցե։",
    };
  }

  const formattedPhone = formatPhoneNumber(trimmed);
  if (formattedPhone) {
    return { valid: true, formatted: formattedPhone, kind: "phone" };
  }

  return {
    valid: false,
    formatted: trimmed,
    error:
      "Խնդրում ենք մուտքագրել ամբողջական հեռախոսահամար (օր․՝ +374 91 12 34 56 կամ 091 12 34 56) կամ էլ․ փոստ։",
  };
}

/**
 * Ինպուտում տպելիս հայկական համարի մեղմ ավտոմատ ֆորմատավորում
 */
export function formatPhoneLiveInput(value: string): string {
  const trimmed = value.trimStart();
  // Եթե էլ․ փոստ կամ Telegram է, չենք միջամտում
  if (trimmed.startsWith("@") || /[a-zA-Z@]/.test(trimmed)) {
    return value;
  }
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return hasPlus ? "+" : "";

  // 0XX XX XX XX
  if (!hasPlus && digits.startsWith("0") && digits.length <= 9) {
    const p1 = digits.slice(0, 3);
    const p2 = digits.slice(3, 5);
    const p3 = digits.slice(5, 7);
    const p4 = digits.slice(7, 9);
    return [p1, p2, p3, p4].filter(Boolean).join(" ");
  }

  // +374 XX XX XX XX
  if (digits.startsWith("374") && digits.length <= 11) {
    const local = digits.slice(3);
    const p1 = local.slice(0, 2);
    const p2 = local.slice(2, 4);
    const p3 = local.slice(4, 6);
    const p4 = local.slice(6, 8);
    return ["+374", p1, p2, p3, p4].filter(Boolean).join(" ");
  }

  return value;
}
