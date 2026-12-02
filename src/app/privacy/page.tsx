import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SiteFooter } from "@/components/SiteFooter";
import { getServerLocale } from "@/lib/i18n/server";
import { pickLocale } from "@/lib/i18n/dictionaries";

export const metadata = {
  title: "Privacy Policy — HEXORA PORTAL",
  description:
    "How private invitations and guest data are protected on HEXORA PORTAL.",
};

export default async function PrivacyPage() {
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#10B981]/45 bg-[#10B981]/15 text-[#34D399]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-serif-armenian text-[28px] font-bold text-white sm:text-[34px]">
                {tr(
                  "Գաղտնիության քաղաքականություն",
                  "Политика конфиденциальности",
                  "Privacy Policy"
                )}
              </h1>
              <p className="text-[15px] text-slate-400">
                {tr(
                  "Ձեր ընտանեկան տոների և հյուրերի տվյալների պաշտպանությունը մեր առաջնահերթությունն է",
                  "Защита ваших семейных праздников и данных гостей — наш главный приоритет",
                  "Protecting your family celebrations and guest data is our top priority"
                )}
              </p>
            </div>
          </div>

          <div className="space-y-6 text-[18px] leading-relaxed text-slate-200">
            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                {tr(
                  "1. Անձնական հրավիրատոմսերի լիարժեք փակ բնույթը",
                  "1. Полная приватность личных приглашений",
                  "1. Complete Privacy of Personal Invitations"
                )}
              </h2>
              <p>
                {tr(
                  "Բոլոր իրական անձնական հրավիրատոմսերը (հարսանիք, կնունք, ծնունդ, ատամհատիկ) միշտ փակ են։ Դրանք երբեք չեն ցուցադրվում հարթակի գլխավոր էջում կամ որոնման համակարգերում և բացվում են միայն տանտիրոջ տրամադրած եզակի հղումով։",
                  "Все личные приглашения (свадьба, крестины, день рождения, атаматик) всегда закрыты. Они никогда не появляются на главной странице или в поисковиках и открываются только по прямой ссылке.",
                  "All personal invitations (weddings, baptisms, birthdays, etc.) are strictly private. They never appear on the homepage or search engines and open only via the host's direct link."
                )}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                {tr(
                  "2. Հեռախոսահամարի բացակայությունը անցագրերում",
                  "2. Телефон скрыт на пропусках",
                  "2. No Phone Numbers on QR Passes"
                )}
              </h2>
              <p>
                {tr(
                  "Հյուրի հեռախոսահամարը կամ Telegram կոնտակտը օգտագործվում է միայն կազմակերպչի հետ կապ հաստատելու և վճարումը նույնականացնելու համար։ Անհատական QR անցագրի հանրային էջում և ներբեռնվող նկարի վրա հյուրի հեռախոսահամարը ԵՐԲԵՔ չի ցուցադրվում։",
                  "Телефон или Telegram гостя используется только для связи с организатором и подтверждения оплаты. На публичной странице QR-пропуска и скачиваемом изображении номер телефона НИКОГДА не отображается.",
                  "Guest phone numbers and Telegram handles are used solely for organizer contact and payment verification. Phone numbers are NEVER displayed on public QR pass pages or downloaded pass images."
                )}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                {tr(
                  "3. Կազմակերպիչների տվյալների խիստ տարանջատում",
                  "3. Строгая изоляция данных организаторов",
                  "3. Strict Organizer Data Isolation"
                )}
              </h2>
              <p>
                {tr(
                  "Յուրաքանչյուր տանտեր կամ կազմակերպիչ իր անձնական պրոֆիլում տեսնում է խստորեն միայն իր ստեղծած իրադարձություններն ու հյուրերի ցանկը։ Որևէ այլ կազմակերպիչ չունի հասանելիություն Ձեր միջոցառումներին, հյուրերին կամ վճարման կտրոններին։",
                  "Каждый организатор видит в своём профиле исключительно собственные события и списки гостей. Другие пользователи не имеют доступа к вашим мероприятиям, гостям или чекам.",
                  "Each host sees strictly their own created events and guest lists in their profile. No other organizer can access your events, guests, or payment receipts."
                )}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                {tr("4. Տվյալների հեռացում", "4. Удаление данных", "4. Data Deletion")}
              </h2>
              <p>
                {tr(
                  "Կազմակերպիչը ցանկացած պահի կարող է իր պրոֆիլից հեռացնել իր ստեղծած հրավիրատոմսը կամ առանձին հյուրի գրառումը՝ անմիջապես մաքրելով տվյալները համակարգից։",
                  "Организатор может в любой момент удалить созданное приглашение или запись отдельного гостя — данные немедленно стираются из системы.",
                  "An organizer can delete any created invitation or individual guest entry at any time, immediately removing the data from the system."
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
