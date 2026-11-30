/**
 * Հեռախոսահամարի, էլ․ փոստի և Telegram անվան ճշգրիտ վալիդացիա ու գեղեցիկ ֆորմատավորում
 */

export interface ContactValidationResult {
  valid: boolean;
  formatted: string;
  kind?: "phone" | "telegram" | "email" | "empty";
  error?: string;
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

  // Միջազգային E.164 ֆորմատ (առնվազն 10, առավելագույնը 15 թվանշան, պարտադիր «+» կամ 10+ նիշ)
  if (digits.length >= 10 && digits.length <= 15 && !digits.startsWith("0")) {
    // Խմբավորում ենք ընթեռնելի տեսքով
    if (digits.length === 11 && (digits.startsWith("1") || digits.startsWith("7"))) {
      return `+${digits[0]} ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9, 11)}`;
    }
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
