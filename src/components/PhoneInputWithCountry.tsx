"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import {
  composeFullPhone,
  formatLocalDigitsForCountry,
  getPhoneCountryConfig,
  parsePhoneToCountryAndLocal,
  PHONE_COUNTRIES,
  PhoneCountryCode,
} from "@/lib/contact-validation";

export function PhoneInputWithCountry({
  id,
  value,
  onChange,
  required = false,
  inputClassName = "border-white/[0.14] bg-[#090B11]/90 text-[#FAF6EE] placeholder:text-[#6F778B] focus:border-[#E8BA6B]",
  compact = false,
}: {
  id?: string;
  value: string;
  onChange: (fullValue: string) => void;
  required?: boolean;
  inputClassName?: string;
  compact?: boolean;
}) {
  const { tr } = useLanguage();
  const initialParsed = parsePhoneToCountryAndLocal(value);
  const [country, setCountry] = useState<PhoneCountryCode>(
    initialParsed.country
  );
  const [localDigits, setLocalDigits] = useState<string>(
    initialParsed.localDigits
  );

  // Սինխրոնացում արտաքին value-ի փոփոխության հետ (օր․՝ localStorage ավտոլրացում)
  useEffect(() => {
    const parsed = parsePhoneToCountryAndLocal(value);
    if (!value.trim()) {
      setLocalDigits("");
      return;
    }
    const currentComposed = composeFullPhone(country, localDigits);
    if (value.trim() !== currentComposed.trim()) {
      setCountry(parsed.country);
      setLocalDigits(parsed.localDigits);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const cfg = getPhoneCountryConfig(country);
  const formattedLocal = formatLocalDigitsForCountry(localDigits, country);
  const remaining = Math.max(0, cfg.localDigitsLength - localDigits.length);

  function handleCountryChange(nextCountry: PhoneCountryCode) {
    setCountry(nextCountry);
    const nextCfg = getPhoneCountryConfig(nextCountry);
    const trimmedLocal = localDigits.slice(0, nextCfg.localDigitsLength);
    setLocalDigits(trimmedLocal);
    onChange(composeFullPhone(nextCountry, trimmedLocal));
  }

  function handleLocalChange(raw: string) {
    let digits = raw.replace(/\D/g, "");
    // Եթե տեղադրվել է ամբողջական համար կոդով, ավտոմատ կտրում ենք երկրի կոդը
    if (digits.startsWith("374") && digits.length > 8) {
      setCountry("AM");
      digits = digits.slice(3, 11);
      setLocalDigits(digits);
      onChange(composeFullPhone("AM", digits));
      return;
    }
    if (country === "AM" && digits.startsWith("0") && digits.length <= 9) {
      digits = digits.slice(1);
    }
    const clipped = digits.slice(0, cfg.localDigitsLength);
    setLocalDigits(clipped);
    onChange(composeFullPhone(country, clipped));
  }

  const heightCls = compact ? "min-h-[50px]" : "min-h-[58px]";
  const textCls = compact ? "text-[16.5px]" : "text-[18.5px]";

  const localizedCountryLabel =
    country === "AM"
      ? tr("Հայաստան", "Армения", "Armenia")
      : country === "RU"
      ? tr("Ռուսաստան", "Россия", "Russia")
      : country === "US"
      ? tr("ԱՄՆ / Կանադա", "США / Канада", "USA / Canada")
      : country === "GE"
      ? tr("Վրաստան", "Грузия", "Georgia")
      : tr("Ֆրանսիա", "Франция", "France");

  return (
    <div className="space-y-1.5">
      <div className="flex gap-2">
        <select
          aria-label={tr(
            "Երկրի հեռախոսային կոդ",
            "Телефонный код страны",
            "Country calling code"
          )}
          value={country}
          onChange={(e) =>
            handleCountryChange(e.target.value as PhoneCountryCode)
          }
          className={`${heightCls} shrink-0 rounded-2xl border-2 px-3 font-bold transition focus:outline-none cursor-pointer ${textCls} ${inputClassName}`}
        >
          {PHONE_COUNTRIES.map((c) => (
            <option
              key={c.id}
              value={c.id}
              className="bg-[#0B0D14] text-[#FAF6EE]"
            >
              {c.shortLabel}
            </option>
          ))}
        </select>

        <input
          id={id}
          type="tel"
          inputMode="numeric"
          required={required}
          value={formattedLocal}
          onChange={(e) => handleLocalChange(e.target.value)}
          placeholder={cfg.placeholder}
          className={`${heightCls} min-w-0 flex-1 rounded-2xl border-2 px-4 transition focus:outline-none ${textCls} ${inputClassName}`}
        />
      </div>

      {localDigits.length > 0 && remaining > 0 && (
        <p className="text-[13px] font-medium text-[#E8BA6B]">
          {localizedCountryLabel} •{" "}
          {tr(
            `Մնացել է լրացնել ${remaining} թվանշան`,
            `Осталось ввести цифр: ${remaining}`,
            `${remaining} more digits needed`
          )}
        </p>
      )}
    </div>
  );
}
