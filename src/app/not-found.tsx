import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { HexoraSignatureBar } from "@/components/SiteFooter";
import { getServerLocale } from "@/lib/i18n/server";
import { pickLocale } from "@/lib/i18n/dictionaries";

export default async function NotFoundPage() {
  const locale = await getServerLocale();
  const tr = (hy: string, ru: string, en: string) =>
    pickLocale(locale, hy, ru, en);

  return (
    <div className="min-h-screen bg-[#0B0D13] px-4 py-12 flex flex-col items-center justify-center text-center">
      <div className="flex items-center gap-3">
        <BrandMark />
        <LanguageSwitcher compact />
      </div>
      <div className="mt-8 max-w-md rounded-3xl border border-white/10 bg-[#121622] p-8">
        <p className="text-[36px] font-extrabold text-[#E89B54]">404</p>
        <h1 className="font-serif-armenian mt-2 text-[26px] font-bold text-white">
          {tr("Էջը չի գտնվել", "Страница не найдена", "Page Not Found")}
        </h1>
        <p className="mt-3 text-[17px] text-slate-300">
          {tr(
            "Հնարավոր է հղումը սխալ է կամ հրավիրատոմսը հեռացվել է կազմակերպչի կողմից։",
            "Возможно, ссылка неверна или приглашение было удалено организатором.",
            "The link may be incorrect or the invitation was removed by the organizer."
          )}
        </p>
        <Link
          href="/"
          className="btn-brand mt-6 inline-flex w-full items-center justify-center px-6"
        >
          {tr(
            "Վերադառնալ գլխավոր էջ",
            "Вернуться на главную",
            "Back to Home"
          )}
        </Link>
      </div>
      <div className="mt-8 w-full max-w-md">
        <HexoraSignatureBar compact />
      </div>
    </div>
  );
}
