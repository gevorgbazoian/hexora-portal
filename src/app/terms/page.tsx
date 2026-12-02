import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SiteFooter } from "@/components/SiteFooter";
import { getServerLocale } from "@/lib/i18n/server";
import { pickLocale } from "@/lib/i18n/dictionaries";

export const metadata = {
  title: "Terms of Service — HEXORA PORTAL",
  description: "Main terms and conditions for using HEXORA PORTAL.",
};

export default async function TermsPage() {
  const locale = await getServerLocale();
  const tr = (hy: string, ru: string, en: string) =>
    pickLocale(locale, hy, ru, en);

  return (
    <div className="min-h-screen bg-[#08090D] text-[#F5F2EB] flex flex-col">
      <header className="border-b border-white/[0.07] bg-[#08090D]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-4">
          <BrandMark />
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <LanguageSwitcher compact />
            <Link
              href="/"
              className="btn-secondary-dark inline-flex !min-h-[38px] items-center gap-1.5 px-3 !text-[13px] sm:!min-h-[44px] sm:px-4 sm:!text-[15.5px]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{tr("Գլխավոր", "Главная", "Home")}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="obsidian-glass rounded-[28px] p-6 sm:p-10 space-y-7">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E89B54]/45 bg-[#E89B54]/12 text-[#E89B54]">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-serif-armenian text-[28px] font-bold text-white sm:text-[34px]">
                {tr("Օգտագործման պայմաններ", "Условия использования", "Terms of Service")}
              </h1>
              <p className="text-[15px] text-slate-400">
                {tr("HEXORA PORTAL հարթակ", "Платформа HEXORA PORTAL", "HEXORA PORTAL Platform")}
              </p>
            </div>
          </div>

          <div className="space-y-6 text-[18px] leading-relaxed text-slate-200">
            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                {tr(
                  "1. Հարթակի նշանակությունը",
                  "1. Назначение платформы",
                  "1. Purpose of the Platform"
                )}
              </h2>
              <p>
                {tr(
                  "HEXORA PORTAL-ը տրամադրում է թվային հրավիրատոմսերի ստեղծման, միջոցառումների ու ժամային սլոթերի ամրագրման և անհատական QR անցագրերի կառավարման գործիքակազմ՝ տանտերերի և միջոցառումների կազմակերպիչների համար։",
                  "HEXORA PORTAL предоставляет инструменты для создания цифровых приглашений, бронирования мероприятий и временных слотов, а также управления именными QR-пропусками.",
                  "HEXORA PORTAL provides tools for creating digital invitations, booking events and time slots, and managing personal QR entry passes for hosts and organizers."
                )}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                {tr(
                  "2. Ամրագրում և 15-րոպեանոց տեղի պահում",
                  "2. Бронирование и удержание места на 15 минут",
                  "2. Reservations & 15-Minute Seat Hold"
                )}
              </h2>
              <p>
                {tr(
                  "Վճարովի միջոցառումների և սլոթերի ամրագրման պահին ընտրված տեղը ժամանակավորապես պահվում է 15 րոպեով։ Եթե այդ ընթացքում վճարման հաստատում չի կատարվում, տեղն ավտոմատ ազատվում է այլ մասնակիցների համար։",
                  "При бронировании платных мероприятий выбранное место временно удерживается 15 минут. Если за это время оплата не подтверждена, место автоматически освобождается.",
                  "For paid events, your selected seat is temporarily held for 15 minutes. If payment confirmation is not completed in time, the seat is automatically released."
                )}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                {tr(
                  "3. Վճարումներ և կազմակերպչի պատասխանատվություն",
                  "3. Платежи и ответственность организатора",
                  "3. Payments & Organizer Responsibility"
                )}
              </h2>
              <p>
                {tr(
                  "Միջոցառումների մասնակցության վճարումներն իրականացվում են անմիջապես կազմակերպչի նշած վճարման տվյալներով (Idram կամ բանկային քարտ) և հաստատվում են տվյալ կազմակերպչի կողմից։ Միջոցառման անցկացման, ժամանակացույցի և վերադարձի պայմանների համար պատասխանատու է միջոցառման կազմակերպիչը։",
                  "Оплата участия производится напрямую по реквизитам организатора (Idram или банковская карта) и подтверждается им лично. Организатор несёт ответственность за проведение события, расписание и условия возврата.",
                  "Event payments are made directly to the organizer's provided details (Idram or bank card) and verified by the organizer. The organizer is responsible for event execution, schedule, and refund policies."
                )}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                {tr(
                  "4. Անհատական QR անցագրեր",
                  "4. Именные QR-пропуска",
                  "4. Personal QR Passes"
                )}
              </h2>
              <p>
                {tr(
                  "Յուրաքանչյուր հաստատված անցագիր ունի եզակի QR կոդ, որը մուտքի մոտ վավեր է մեկ անգամյա օգտագործման համար։ Կրկնակի մուտքի փորձերը համակարգի կողմից ավտոմատ կանխվում են։",
                  "Каждый подтверждённый пропуск имеет уникальный QR-код для однократного прохода. Повторные попытки входа автоматически блокируются системой.",
                  "Every confirmed pass includes a unique QR code valid for single entry. Duplicate entry attempts are automatically blocked by the system."
                )}
              </p>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
