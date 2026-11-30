import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata = {
  title: "Օգտագործման պայմաններ — HEXORA PORTAL",
  description: "HEXORA PORTAL հարթակի օգտագործման հիմնական պայմաններն ու կանոնները։",
};

export default function TermsPage() {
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E89B54]/45 bg-[#E89B54]/12 text-[#E89B54]">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-serif-armenian text-[28px] font-bold text-white sm:text-[34px]">
                Օգտագործման պայմաններ
              </h1>
              <p className="text-[15px] text-slate-400">HEXORA PORTAL հարթակ</p>
            </div>
          </div>

          <div className="space-y-6 text-[18px] leading-relaxed text-slate-200">
            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                1. Հարթակի նշանակությունը
              </h2>
              <p>
                HEXORA PORTAL-ը տրամադրում է թվային հրավիրատոմսերի ստեղծման,
                միջոցառումների ու ժամային սլոթերի ամրագրման և անհատական QR
                անցագրերի կառավարման գործիքակազմ՝ տանտերերի և միջոցառումների
                կազմակերպիչների համար։
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                2. Ամրագրում և 15-րոպեանոց տեղի պահում
              </h2>
              <p>
                Վճարովի միջոցառումների և սլոթերի ամրագրման պահին ընտրված տեղը
                ժամանակավորապես պահվում է 15 րոպեով։ Եթե այդ ընթացքում վճարման
                հաստատում չի կատարվում, տեղն ավտոմատ ազատվում է այլ մասնակիցների
                համար։
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                3. Վճարումներ և կազմակերպչի պատասխանատվություն
              </h2>
              <p>
                Միջոցառումների մասնակցության վճարումներն իրականացվում են
                անմիջապես կազմակերպչի նշած վճարման տվյալներով (Idram կամ
                բանկային քարտ) և հաստատվում են տվյալ կազմակերպչի կողմից։
                Միջոցառման անցկացման, ժամանակացույցի և վերադարձի պայմանների
                համար պատասխանատու է միջոցառման կազմակերպիչը։
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[21px] font-bold text-[#E89B54]">
                4. Անհատական QR անցագրեր
              </h2>
              <p>
                Յուրաքանչյուր հաստատված անցագիր ունի եզակի QR կոդ, որը մուտքի
                մոտ վավեր է մեկ անգամյա օգտագործման համար։ Կրկնակի մուտքի
                փորձերը համակարգի կողմից ավտոմատ կանխվում են։
              </p>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
