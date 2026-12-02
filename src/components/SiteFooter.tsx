"use client";

import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { ArmenianOrnament } from "@/components/ArmenianOrnament";
import { useLanguage } from "@/components/LanguageProvider";

export function HexoraSignatureBar({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { tr } = useLanguage();
  return (
    <div
      className={`text-center ${compact ? "py-4 space-y-2" : "pt-5 space-y-3"}`}
    >
      <ArmenianOrnament color="#E89B54" />
      <p className="text-[14px] sm:text-[15px] font-semibold tracking-wide text-[#E89B54]">
        {tr(
          "HEXORA PORTAL — Հրավեր ու անցագիր • Ստեղծված է HEXORA-ի կողմից • Հայաստան",
          "HEXORA PORTAL — Приглашения и пропуска • Создано HEXORA • Армения",
          "HEXORA PORTAL — Invites & QR Pass • Created by HEXORA • Armenia"
        )}
      </p>
    </div>
  );
}

export function SiteFooter() {
  const { tr } = useLanguage();
  const currentYear = new Date(Date.now() + 4 * 60 * 60 * 1000).getUTCFullYear();

  return (
    <footer className="border-t border-white/[0.07] bg-[#06070A] py-11">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <BrandMark showSubtitleOnMobile gradientId="hexoraGoldGradFooter" />

          <nav
            aria-label={tr("Ստորին հղումներ", "Навигация внизу", "Footer links")}
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[16px] font-medium text-slate-300"
          >
            <Link href="/terms" className="transition hover:text-[#E89B54]">
              {tr(
                "Օգտագործման պայմաններ",
                "Условия использования",
                "Terms of Service"
              )}
            </Link>
            <Link href="/privacy" className="transition hover:text-[#E89B54]">
              {tr(
                "Գաղտնիության քաղաքականություն",
                "Политика конфиденциальности",
                "Privacy Policy"
              )}
            </Link>
            <Link href="/contact" className="transition hover:text-[#E89B54]">
              {tr("Կապ մեզ հետ", "Связаться с нами", "Contact Us")}
            </Link>
          </nav>
        </div>

        <HexoraSignatureBar />

        <div className="border-t border-white/10 pt-5 flex flex-col items-center justify-between gap-2 text-center text-[15px] text-slate-400 sm:flex-row sm:text-left">
          <p>
            {tr(
              "«Ամեն հյուր՝ իր տեղում, ամեն պահ՝ իր ժամին»",
              "«Каждый гость — на своём месте, каждый момент — вовремя»",
              "“Every guest in their seat, every moment right on time”"
            )}
          </p>
          <p>© {currentYear} HEXORA PORTAL</p>
        </div>
      </div>
    </footer>
  );
}
