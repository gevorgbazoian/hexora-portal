"use client";

import { SUPPORTED_LOCALES } from "@/lib/i18n/types";
import { useLanguage } from "./LanguageProvider";

interface LanguageSwitcherProps {
  compact?: boolean;
  className?: string;
}

export function LanguageSwitcher({
  compact = false,
  className = "",
}: LanguageSwitcherProps) {
  const { locale, setLocale } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language"
      className={`inline-flex shrink-0 items-center rounded-full border border-white/10 bg-[#10131C]/90 p-0.5 shadow-sm backdrop-blur-md ${className}`}
    >
      {SUPPORTED_LOCALES.map((item) => {
        const active = locale === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLocale(item.code)}
            aria-pressed={active}
            title={item.name}
            className={`cursor-pointer whitespace-nowrap rounded-full font-bold tracking-wider transition ${
              compact
                ? "px-1.5 py-1 text-[10px] sm:px-2 sm:text-[11px]"
                : "px-2 py-1 text-[11px] sm:px-2.5 sm:text-xs"
            } ${
              active
                ? "bg-gradient-to-b from-[#E8BA6B] to-[#DBA354] text-[#08090D] shadow-[0_0_12px_rgba(219,163,84,0.3)]"
                : "text-[#A7A39A] hover:text-[#FAF6EE]"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
