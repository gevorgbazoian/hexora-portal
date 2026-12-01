import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { ArmenianOrnament } from "@/components/ArmenianOrnament";

export function HexoraSignatureBar({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <div
      className={`text-center ${compact ? "py-4 space-y-2" : "pt-5 space-y-3"}`}
    >
      <ArmenianOrnament color="#E89B54" />
      <p className="text-[14px] sm:text-[15px] font-semibold tracking-wide text-[#E89B54]">
        HEXORA PORTAL — Հրավեր ու անցագիր • Ստեղծված է HEXORA-ի կողմից • Հայաստան
      </p>
    </div>
  );
}

export function SiteFooter() {
  const currentYear = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Yerevan",
    year: "numeric",
  }).format(new Date());

  return (
    <footer className="border-t border-white/[0.07] bg-[#06070A] py-11">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <BrandMark showSubtitleOnMobile gradientId="hexoraGoldGradFooter" />

          <nav
            aria-label="Ստորին հղումներ"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[16px] font-medium text-slate-300"
          >
            <Link href="/terms" className="transition hover:text-[#E89B54]">
              Օգտագործման պայմաններ
            </Link>
            <Link href="/privacy" className="transition hover:text-[#E89B54]">
              Գաղտնիության քաղաքականություն
            </Link>
            <Link href="/contact" className="transition hover:text-[#E89B54]">
              Կապ մեզ հետ
            </Link>
          </nav>
        </div>

        <HexoraSignatureBar />

        <div className="border-t border-white/10 pt-5 flex flex-col items-center justify-between gap-2 text-center text-[15px] text-slate-400 sm:flex-row sm:text-left">
          <p>«Ամեն հյուր՝ իր տեղում, ամեն պահ՝ իր ժամին»</p>
          <p>© {currentYear} HEXORA PORTAL</p>
        </div>
      </div>
    </footer>
  );
}
