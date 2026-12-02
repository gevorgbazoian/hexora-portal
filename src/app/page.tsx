import Link from "next/link";
import {
  QrCode,
  Share2,
  ShieldCheck,
  Sparkles,
  Ticket,
  User,
  Wand2,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { HeroInteractiveCard } from "@/components/HeroInteractiveCard";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { PublicEventsShowcase } from "@/components/PublicEventsShowcase";
import { SiteFooter } from "@/components/SiteFooter";
import { listHomepageEvents, listPublicEvents } from "@/lib/db/repository";
import { getCurrentOrganizerIdServer } from "@/lib/organizer-auth";
import { getServerLocale } from "@/lib/i18n/server";
import { getDictionary, pickLocale } from "@/lib/i18n/dictionaries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [demoEvents, publicEvents, currentOrganizerId, locale] =
    await Promise.all([
      listHomepageEvents(),
      listPublicEvents(),
      getCurrentOrganizerIdServer(),
      getServerLocale(),
    ]);
  const isLoggedIn = Boolean(currentOrganizerId);
  const t = getDictionary(locale);
  const tr = (hy: string, ru: string, en: string) =>
    pickLocale(locale, hy, ru, en);

  const sampleInvitation = demoEvents.find((e) => e.mode === "invitation");
  const sampleTicket =
    publicEvents.find((e) => e.mode === "ticket_slot") ||
    demoEvents.find((e) => e.mode === "ticket_slot");

  return (
    <div className="relative min-h-screen bg-[#08090D] text-[#F5F2EB]">
      {/* Նուրբ ճարտարապետական վերին լուսավորում (առանց նեոնի) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[560px] -z-10"
        style={{
          background:
            "radial-gradient(ellipse 75% 60% at 72% 8%, rgba(219, 163, 84, 0.085) 0%, rgba(16, 19, 28, 0.25) 50%, transparent 100%)",
        }}
      />

      {/* Վերին ապակե նավիգացիոն գոտի */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#08090D]/82 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-4">
          <BrandMark />
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <a
              href="#all-events"
              className="hidden md:inline-flex min-h-[46px] items-center rounded-xl px-4 text-[16px] font-medium text-[#C3C9D6] transition-colors duration-200 hover:bg-white/[0.04] hover:text-[#F5F2EB]"
            >
              {tr("Միջոցառումներ", "Мероприятия", "Events")}
            </a>
            <LanguageSwitcher compact />
            <Link
              href="/profile"
              className={
                isLoggedIn
                  ? "inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DBA354]/45 bg-[#DBA354]/14 px-2.5 text-[12.5px] font-bold text-[#F3D192] transition hover:border-[#E8BA6B] hover:bg-[#DBA354]/22 sm:min-h-[46px] sm:gap-2 sm:px-5 sm:text-[15.5px]"
                  : "btn-secondary-dark inline-flex !min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap !rounded-xl px-2.5 !text-[12.5px] sm:!min-h-[46px] sm:!rounded-[15px] sm:px-5 sm:!text-[15.5px]"
              }
            >
              <span className="relative inline-flex shrink-0">
                <User className="h-3.5 w-3.5 text-[#E8BA6B] sm:h-4 sm:w-4" />
                {isLoggedIn && (
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#10B981] ring-1 ring-[#08090D]" />
                )}
              </span>
              <span className="sm:hidden">
                {isLoggedIn ? t.nav.profileShort : t.nav.loginShort}
              </span>
              <span className="hidden sm:inline">
                {isLoggedIn ? t.nav.myProfile : t.nav.loginRegister}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero բաժին — Օբսիդիան + Ոսկի ֆիրմային առաջին էկրան */}
        <section className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-16">
            {/* Ձախ հատված՝ հստակ հիերարխիա և շնչող տարածություն */}
            <div className="space-y-6 lg:col-span-7 lg:space-y-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#DBA354]/35 bg-[#DBA354]/[0.08] px-3 py-1.5 text-[12px] font-semibold text-[#F1CD8B] backdrop-blur-sm sm:gap-2.5 sm:px-4 sm:py-2 sm:text-[14.5px]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#E8BA6B] sm:h-4.5 sm:w-4.5" />
                <span>
                  {tr(
                    "Քո ժամը, քո տեղը, քո հրավերը՝ մեկ հպումով",
                    "Твоё время, твоё место, твоё приглашение — в один клик",
                    "Your time, your seat, your invitation — in one tap"
                  )}
                </span>
              </div>

              <div className="space-y-4">
                <h1 className="font-serif-armenian text-[33px] font-bold leading-[1.16] tracking-[-0.015em] text-[#FAF6EE] sm:text-[44px] lg:text-[48px]">
                  {t.home.heroTitleLine1}
                  <span className="text-gold-gradient mt-1 block">
                    {t.home.heroTitleLine2} {t.home.heroTitleLine3}
                  </span>
                </h1>

                <p className="max-w-xl text-[17px] leading-[1.68] text-[#B8BECB] sm:text-[18.5px]">
                  {tr(
                    "Թվային հրավիրատոմսեր, միջոցառումների ամրագրում և անհատական QR անցագրեր՝ մեկ միասնական հարթակում։ Հյուրերը հաստատում են 10 վայրկյանում՝ առանց գրանցման և բարդ քայլերի։",
                    "Цифровые приглашения, бронирование мероприятий и именные QR-пропуска на одной платформе. Гости подтверждают участие за 10 секунд — без регистрации и лишних шагов.",
                    "Digital invitations, event reservations, and personal QR passes in one unified platform. Guests RSVP in 10 seconds with zero sign-up friction."
                  )}
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/profile?create=invitation"
                  className="btn-brand inline-flex items-center justify-center gap-2 whitespace-nowrap px-5 text-[16px] sm:px-6 sm:text-[16.5px]"
                >
                  <Sparkles className="h-5 w-5 shrink-0" />
                  <span>
                    {tr(
                      "Ստեղծել հրավիրատոմս",
                      "Создать приглашение",
                      "Create Invitation"
                    )}
                  </span>
                </Link>
                <Link
                  href="/profile?create=event"
                  className="btn-secondary-dark inline-flex items-center justify-center gap-2 whitespace-nowrap px-5 text-[16px] sm:px-6 sm:text-[16.5px]"
                >
                  <Ticket className="h-5 w-5 shrink-0 text-[#E6B768]" />
                  <span>
                    {tr(
                      "Կազմակերպել իրադարձություն",
                      "Организовать мероприятие",
                      "Organize Event"
                    )}
                  </span>
                </Link>
              </div>

              {/* 3 հավասարակշռված վստահության ցուցիչներ */}
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                <div className="obsidian-subcard rounded-2xl px-4 py-3.5">
                  <p className="text-[22px] font-bold tracking-tight text-[#ECC074]">
                    {tr("10 վրկ", "10 сек", "10 sec")}
                  </p>
                  <p className="mt-1 text-[13.5px] leading-snug text-[#B4BAC8] sm:text-[14px]">
                    {tr(
                      "Հասկանալի՝ 5-ից 90 տարեկան ցանկացած հյուրի համար",
                      "Понятно любому гостю — от 5 до 90 лет",
                      "Effortless for any guest from age 5 to 90"
                    )}
                  </p>
                </div>
                <div className="obsidian-subcard rounded-2xl px-4 py-3.5">
                  <p className="text-[22px] font-bold tracking-tight text-[#5EEAD4]">
                    {tr("100% փակ", "100% приватно", "100% private")}
                  </p>
                  <p className="mt-1 text-[13.5px] leading-snug text-[#B4BAC8] sm:text-[14px]">
                    {tr(
                      "Անձնական տոները բացվում են միայն Ձեր հղումով",
                      "Личные праздники открываются только по вашей ссылке",
                      "Personal celebrations open only via your private link"
                    )}
                  </p>
                </div>
                <div className="obsidian-subcard rounded-2xl px-4 py-3.5">
                  <p className="text-[22px] font-bold tracking-tight text-[#FAF6EE]">
                    {tr("QR մուտք", "QR-вход", "QR Check-in")}
                  </p>
                  <p className="mt-1 text-[13.5px] leading-snug text-[#B4BAC8] sm:text-[14px]">
                    {tr(
                      "Սեղանի համարով և կրկնակի մուտքի պաշտպանությամբ",
                      "С номером стола и защитой от повторного входа",
                      "With table assignment and duplicate-entry protection"
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Աջ հատված՝ 10/10 մուգ ապակե ինտերակտիվ Live Card */}
            <div className="lg:col-span-5">
              <HeroInteractiveCard
                invitationSlug={sampleInvitation?.slug}
                ticketSlug={sampleTicket?.slug}
              />
            </div>
          </div>
        </section>

        {/* «Բոլոր միջոցառումները» — Հանրային (Public) միջոցառումների ցուցափեղկ և ֆիլտրեր */}
        <section
          id="all-events"
          className="border-b border-white/[0.07] py-16 sm:py-22"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-9 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[14px] font-semibold uppercase tracking-[0.14em] text-[#E6B768]">
                  {t.home.showcaseBadge}
                </p>
                <h2 className="font-serif-armenian mt-2 text-[30px] font-bold text-[#FAF6EE] sm:text-[38px]">
                  {t.home.showcaseTitle}
                </h2>
              </div>
              <p className="max-w-md text-[16px] leading-relaxed text-[#A9B0C0]">
                {tr(
                  "Այստեղ ցուցադրվում են միայն հանրային (Public) միջոցառումները։ Փակ անձնական հրավերները հասանելի են միայն իրենց հղումով։",
                  "Здесь показаны только публичные (Public) мероприятия. Личные приглашения доступны исключительно по прямой ссылке.",
                  "Only public events are listed here. Private personal invitations remain accessible solely via their direct link."
                )}
              </p>
            </div>

            <PublicEventsShowcase events={publicEvents} />
          </div>
        </section>

        {/* «Ինչպես է աշխատում» (3 քայլ) */}
        <section className="py-16 sm:py-22">
          <div className="mx-auto max-w-6xl px-5 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[14px] font-semibold uppercase tracking-[0.14em] text-[#E6B768]">
                {tr(
                  "Պարզ և անհոգ գործընթաց",
                  "Простой и удобный процесс",
                  "Simple & effortless workflow"
                )}
              </p>
              <h2 className="font-serif-armenian mt-2 text-[30px] font-bold text-[#FAF6EE] sm:text-[38px]">
                {t.home.howTitle}
              </h2>
              <p className="mt-2.5 text-[18px] text-[#A9B0C0]">
                {tr(
                  "Ամեն հյուր՝ իր տեղում, ամեն պահ՝ իր ժամին։",
                  "Каждый гость — на своём месте, каждый момент — вовремя.",
                  "Every guest in their seat, every moment right on time."
                )}
              </p>
            </div>

            <div className="mt-11 grid gap-6 md:grid-cols-3">
              <div className="obsidian-glass rounded-3xl p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E8BA6B]/40">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#DBA354]/35 bg-[#DBA354]/12 text-[#ECC074]">
                  <Wand2 className="h-7 w-7" />
                </div>
                <p className="mt-5 text-[14px] font-semibold uppercase tracking-wider text-[#E6B768]">
                  {tr("Քայլ 1", "Шаг 1", "Step 1")}
                </p>
                <h3 className="mt-1.5 text-[22px] font-bold text-[#FAF6EE]">
                  {tr("Ստեղծեք 2 րոպեում", "Создайте за 2 минуты", "Create in 2 Minutes")}
                </h3>
                <p className="mt-2 text-[16.5px] leading-relaxed text-[#A9B0C0]">
                  {tr(
                    "Ընտրեք հրավիրատոմս կամ միջոցառում, նշեք օրը, վայրը և հյուրերի քանակը։",
                    "Выберите приглашение или мероприятие, укажите дату, место и количество гостей.",
                    "Pick an invitation or event, set the date, venue, and guest capacity."
                  )}
                </p>
              </div>

              <div className="obsidian-glass rounded-3xl p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E8BA6B]/40">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#DBA354]/35 bg-[#DBA354]/12 text-[#ECC074]">
                  <Share2 className="h-7 w-7" />
                </div>
                <p className="mt-5 text-[14px] font-semibold uppercase tracking-wider text-[#E6B768]">
                  {tr("Քայլ 2", "Шаг 2", "Step 2")}
                </p>
                <h3 className="mt-1.5 text-[22px] font-bold text-[#FAF6EE]">
                  {tr("Կիսվեք հղումով", "Поделитесь ссылкой", "Share the Link")}
                </h3>
                <p className="mt-2 text-[16.5px] leading-relaxed text-[#A9B0C0]">
                  {tr(
                    "Ուղարկեք եզակի հղումը հյուրերին։ Նրանք 1 հպումով հաստատում են մասնակցությունը և ստանում իրենց անցագիրը։",
                    "Отправьте уникальную ссылку гостям. Они в 1 клик подтверждают участие и получают свой пропуск.",
                    "Send the unique link to guests. They confirm in one tap and instantly receive their pass."
                  )}
                </p>
              </div>

              <div className="obsidian-glass rounded-3xl p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E8BA6B]/40">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#DBA354]/35 bg-[#DBA354]/12 text-[#ECC074]">
                  <QrCode className="h-7 w-7" />
                </div>
                <p className="mt-5 text-[14px] font-semibold uppercase tracking-wider text-[#E6B768]">
                  {tr("Քայլ 3", "Шаг 3", "Step 3")}
                </p>
                <h3 className="mt-1.5 text-[22px] font-bold text-[#FAF6EE]">
                  {tr(
                    "Դիմավորեք QR անցագրով",
                    "Встречайте по QR-пропуску",
                    "Welcome with QR Pass"
                  )}
                </h3>
                <p className="mt-2 text-[16.5px] leading-relaxed text-[#A9B0C0]">
                  {tr(
                    "Մուտքի մոտ սկանավորեք QR կոդը հեռախոսի տեսախցիկով և ակնթարթորեն տեսեք հյուրի անունն ու սեղանի համարը։",
                    "Отсканируйте QR-код на входе камерой телефона и мгновенно увидите имя гостя и номер стола.",
                    "Scan the QR code at the entrance with your phone camera to instantly see the guest name and table."
                  )}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Ստորին գոտի */}
      <SiteFooter />
    </div>
  );
}
