import Link from "next/link";
import { ArrowLeft, Mail, MessageCircle, Send } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SiteFooter } from "@/components/SiteFooter";
import { getServerLocale } from "@/lib/i18n/server";
import { pickLocale } from "@/lib/i18n/dictionaries";

export const metadata = {
  title: "Contact — HEXORA PORTAL",
  description: "Contact the HEXORA PORTAL team for questions and support.",
};

export default async function ContactPage() {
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
        <div className="obsidian-glass rounded-[28px] p-6 sm:p-10 space-y-8">
          <div>
            <p className="text-[15px] font-semibold uppercase tracking-wider text-[#E89B54]">
              {tr(
                "Աջակցություն և համագործակցություն",
                "Поддержка и сотрудничество",
                "Support & Partnership"
              )}
            </p>
            <h1 className="font-serif-armenian mt-1.5 text-[28px] font-bold text-white sm:text-[36px]">
              {tr("Կապ մեզ հետ", "Связаться с нами", "Contact Us")}
            </h1>
            <p className="mt-2 max-w-2xl text-[18px] text-slate-300">
              {tr(
                "Ունե՞ք հարցեր հրավիրատոմս ստեղծելու, Ձեր միջոցառման ամրագրումները կազմակերպելու կամ Telegram ծանուցումները միացնելու վերաբերյալ։ Մենք սիրով կօգնենք։",
                "Есть вопросы по созданию приглашений, настройке бронирований или подключению Telegram-уведомлений? Мы с радостью поможем.",
                "Have questions about creating invitations, managing event bookings, or enabling Telegram notifications? We'd love to help."
              )}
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
                <p className="text-[15px] text-slate-400">
                  {tr("Telegram աջակցություն", "Поддержка в Telegram", "Telegram Support")}
                </p>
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
                <p className="text-[15px] text-slate-400">
                  {tr("WhatsApp արագ կապ", "Быстрая связь в WhatsApp", "WhatsApp Direct")}
                </p>
                <p className="mt-1 text-[19px] font-bold text-white">
                  {tr("Գրել WhatsApp-ով", "Написать в WhatsApp", "Chat on WhatsApp")}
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
                <p className="text-[15px] text-slate-400">
                  {tr("Էլեկտրոնային փոստ", "Электронная почта", "Email")}
                </p>
                <p className="mt-1 text-[19px] font-bold text-white">
                  support@hexora.am
                </p>
              </div>
            </a>
          </div>

          <div className="rounded-2xl border border-[#E89B54]/30 bg-[#0B0D13]/70 p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[19px] font-bold text-white">
                {tr(
                  "Պատրա՞ստ եք ստեղծել Ձեր հրավիրատոմսը կամ միջոցառումը",
                  "Готовы создать приглашение или мероприятие?",
                  "Ready to create your invitation or event?"
                )}
              </p>
              <p className="mt-1 text-[16px] text-slate-300">
                {tr(
                  "Անցեք Ձեր անձնական պրոֆիլ և մեկնարկեք 2 րոպեում։",
                  "Откройте личный профиль и запустите за 2 минуты.",
                  "Open your personal profile and launch in 2 minutes."
                )}
              </p>
            </div>
            <Link
              href="/profile"
              className="btn-brand inline-flex items-center justify-center px-6 shrink-0"
            >
              {tr("Իմ պրոֆիլը", "Мой профиль", "My Profile")}
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
