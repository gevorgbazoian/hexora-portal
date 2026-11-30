import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata = {
  title: "Գաղտնիության քաղաքականություն — HEXORA PORTAL",
  description:
    "Ինչպես են պաշտպանվում անձնական հրավիրատոմսերը և հյուրերի տվյալները HEXORA PORTAL-ում։",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#08090D] text-[#F5F2EB] flex flex-col">
      <header className="border-b border-white/[0.07] bg-[#08090D]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <BrandMark />
          <Link
            href="/"
            className="btn-secondary-dark inline-flex items-center gap-2 px-4 text-[15.5px]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Գլխավոր էջ</span>
          </Link>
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
                Գաղտնիության քաղաքականություն
              </h1>
              <p className="text-[15px] text-slate-400">
                Ձեր ընտանեկան տոների և հյուրերի տվյալների պաշտպանությունը մեր
                առաջնահերթությունն է
              </p>
            </div>
          </div>

          <div className="space-y-6 text-[18px] leading-relaxed text-slate-200">
            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                1. Անձնական հրավիրատոմսերի լիարժեք փակ բնույթը
              </h2>
              <p>
                Բոլոր իրական անձնական հրավիրատոմսերը (հարսանիք, կնունք, ծնունդ,
                ատամհատիկ) և կազմակերպիչների միջոցառումները լռելյայն փակ են։
                Դրանք երբեք չեն ցուցադրվում հարթակի գլխավոր էջում կամ որոնման
                համակարգերում և բացվում են միայն տանտիրոջ կամ կազմակերպչի
                տրամադրած եզակի հղումով։
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                2. Հեռախոսահամարի բացակայությունը անցագրերում
              </h2>
              <p>
                Հյուրի հեռախոսահամարը կամ Telegram կոնտակտը օգտագործվում է միայն
                կազմակերպչի հետ կապ հաստատելու և վճարումը նույնականացնելու
                համար։ Անհատական QR անցագրի հանրային էջում և ներբեռնվող նկարի
                վրա հյուրի հեռախոսահամարը ԵՐԲԵՔ չի ցուցադրվում։
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                3. Կազմակերպիչների տվյալների խիստ տարանջատում
              </h2>
              <p>
                Յուրաքանչյուր տանտեր կամ կազմակերպիչ իր անձնական կաբինետում
                տեսնում է խստորեն միայն իր ստեղծած իրադարձություններն ու
                հյուրերի ցանկը։ Որևէ այլ կազմակերպիչ չունի հասանելիություն Ձեր
                միջոցառումներին, հյուրերին կամ վճարման կտրոններին։
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                4. Տվյալների հեռացում
              </h2>
              <p>
                Կազմակերպիչը ցանկացած պահի կարող է իր կաբինետից հեռացնել իր
                ստեղծած հրավիրատոմսը կամ առանձին հյուրի գրառումը՝ անմիջապես
                մաքրելով տվյալները համակարգից։
              </p>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
