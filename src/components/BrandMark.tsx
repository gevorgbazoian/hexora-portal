"use client";

import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";

export function BrandMark({
  href = "/",
  showSubtitleOnMobile = false,
  gradientId = "hexoraGoldGrad",
}: {
  href?: string;
  showSubtitleOnMobile?: boolean;
  gradientId?: string;
}) {
  const { t } = useLanguage();

  return (
    <Link
      href={href}
      className="inline-flex shrink-0 items-center gap-2 sm:gap-3.5 group"
    >
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DBA354]/45 bg-[#121520] shadow-[inset_0_1px_0_rgba(243,209,146,0.2)] transition-all duration-200 group-hover:scale-[1.04] group-hover:border-[#F3D192]/70 sm:h-11 sm:w-11 sm:rounded-xl"
        aria-hidden="true"
      >
        <svg
          className="h-[18px] w-[18px] sm:h-6 sm:w-6"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 2.4L20.2 7.1V16.9L12 21.6L3.8 16.9V7.1L12 2.4Z"
            stroke="#E8BA6B"
            strokeWidth="1.65"
          />
          <path
            d="M12 6.8L16.3 9.25V14.75L12 17.2L7.7 14.75V9.25L12 6.8Z"
            fill={`url(#${gradientId})`}
          />
          <defs>
            <linearGradient
              id={gradientId}
              x1="7.7"
              y1="6.8"
              x2="16.3"
              y2="17.2"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#F5D69B" />
              <stop offset="0.55" stopColor="#DBA354" />
              <stop offset="1" stopColor="#AE7425" />
            </linearGradient>
          </defs>
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span className="whitespace-nowrap text-[13.5px] font-bold tracking-[0.03em] text-[#F5F2EB] sm:text-[19px] sm:tracking-[0.04em]">
          HEXORA <span className="text-[#E6B768]">PORTAL</span>
        </span>
        <span
          className={`${
            showSubtitleOnMobile ? "block" : "hidden sm:block"
          } whitespace-nowrap text-[10.5px] font-medium text-[#98A0B3] sm:text-[12.5px]`}
        >
          {t.brand.subtitle}
        </span>
      </span>
    </Link>
  );
}
