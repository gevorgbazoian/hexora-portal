import Link from "next/link";
import { ArrowLeft, Mail, MessageCircle, Send } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata = {
  title: "Կապ մեզ հետ — HEXORA PORTAL",
  description: "Կապ հաստատեք HEXORA PORTAL-ի թիմի հետ՝ հարցերի և աջակցության համար։",
};

export default function ContactPage() {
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
        <div className="obsidian-glass rounded-[28px] p-6 sm:p-10 space-y-8">
          <div>
            <p className="text-[15px] font-semibold uppercase tracking-wider text-[#E89B54]">
              Աջակցություն և համագործակցություն
            </p>
            <h1 className="font-serif-armenian mt-1.5 text-[28px] font-bold text-white sm:text-[36px]">
              Կապ մեզ հետ
            </h1>
            <p className="mt-2 max-w-2xl text-[18px] text-slate-300">
              Ունե՞ք հարցեր հրավիրատոմս ստեղծելու, Ձեր միջոցառման ամրագրումները
              կազմակերպելու կամ Telegram ծանուցումները միացնելու վերաբերյալ։ Մենք
              սիրով կօգնենք։
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <a
              href="https://t.me/hexora_portal"
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B0D13] p-6 transition hover:border-[#E89B54]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2563EB]/20 text-[#60A5FA]">
                <Send className="h-6 w-6" />
              </div>
              <div className="mt-5">
                <p className="text-[15px] text-slate-400">Telegram աջակցություն</p>
                <p className="mt-1 text-[19px] font-bold text-white">
                  @hexora_portal
                </p>
              </div>
            </a>

            <a
              href="https://wa.me/37400000000"
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B0D13] p-6 transition hover:border-[#E89B54]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#10B981]/20 text-[#34D399]">
                <MessageCircle className="h-6 w-6" />
              </div>
              <div className="mt-5">
                <p className="text-[15px] text-slate-400">WhatsApp արագ կապ</p>
                <p className="mt-1 text-[19px] font-bold text-white">
                  Գրել WhatsApp-ով
                </p>
              </div>
            </a>

            <a
              href="mailto:support@hexora.am"
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B0D13] p-6 transition hover:border-[#E89B54]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E89B54]/20 text-[#E89B54]">
                <Mail className="h-6 w-6" />
              </div>
              <div className="mt-5">
                <p className="text-[15px] text-slate-400">Էլեկտրոնային փոստ</p>
                <p className="mt-1 text-[19px] font-bold text-white">
                  support@hexora.am
                </p>
              </div>
            </a>
          </div>

          <div className="rounded-2xl border border-[#E89B54]/30 bg-[#0B0D13]/70 p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[19px] font-bold text-white">
                Պատրա՞ստ եք ստեղծել Ձեր հրավիրատոմսը կամ միջոցառումը
              </p>
              <p className="mt-1 text-[16px] text-slate-300">
                Անցեք Ձեր անձնական կաբինետ և մեկնարկեք 2 րոպեում։
              </p>
            </div>
            <Link
              href="/organizer"
              className="btn-brand inline-flex items-center justify-center px-6 shrink-0"
            >
              Իմ կաբինետը
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
