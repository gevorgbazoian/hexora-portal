import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  MapPin,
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
import { SiteFooter } from "@/components/SiteFooter";
import { listHomepageEvents } from "@/lib/db/repository";
import { getCurrentOrganizerIdServer } from "@/lib/organizer-auth";
import {
  formatAmd,
  formatArmenianDate,
  formatArmenianTime,
} from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [visibleEvents, currentOrganizerId] = await Promise.all([
    listHomepageEvents(),
    getCurrentOrganizerIdServer(),
  ]);
  const isLoggedIn = Boolean(currentOrganizerId);

  const sampleInvitation = visibleEvents.find((e) => e.mode === "invitation");
  const sampleTicket = visibleEvents.find((e) => e.mode === "ticket_slot");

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
              href="#try-now"
              className="hidden md:inline-flex min-h-[46px] items-center rounded-xl px-4 text-[16px] font-medium text-[#C3C9D6] transition-colors duration-200 hover:bg-white/[0.04] hover:text-[#F5F2EB]"
            >
              Օրինակներ
            </a>
            <Link
              href="/profile"
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DBA354]/35 bg-[#DBA354]/[0.09] px-2.5 text-[12.5px] font-semibold text-[#F3D192] transition hover:border-[#E8BA6B] hover:bg-[#DBA354]/18 sm:min-h-[46px] sm:px-4 sm:text-[15px]"
              aria-label="Իմ պրոֆիլը"
            >
              <span className="relative inline-flex shrink-0">
                <User className="h-3.5 w-3.5 text-[#E8BA6B] sm:h-4 sm:w-4" />
                {isLoggedIn && (
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#10B981] ring-1 ring-[#08090D]" />
                )}
              </span>
              <span className="sm:hidden">Պրոֆիլ</span>
              <span className="hidden sm:inline">Իմ պրոֆիլը</span>
            </Link>
            <Link
              href="/organizer"
              className="btn-secondary-dark inline-flex !min-h-[38px] items-center justify-center whitespace-nowrap !rounded-xl px-2.5 !text-[12.5px] sm:!min-h-[46px] sm:!rounded-[15px] sm:px-5 sm:!text-[15.5px]"
            >
              {isLoggedIn ? (
                <>
                  <span className="sm:hidden">Կաբինետ</span>
                  <span className="hidden sm:inline">Իմ կաբինետը</span>
                </>
              ) : (
                <>
                  <span className="sm:hidden">Մուտք</span>
                  <span className="hidden sm:inline">Մուտք / Կաբինետ</span>
                </>
              )}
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
                <span>Քո ժամը, քո տեղը, քո հրավերը՝ մեկ հպումով</span>
              </div>

              <div className="space-y-4">
                <h1 className="font-serif-armenian text-[33px] font-bold leading-[1.16] tracking-[-0.015em] text-[#FAF6EE] sm:text-[44px] lg:text-[48px]">
                  Հրավիրիր սրտանց,
                  <span className="text-gold-gradient mt-1 block">
                    կազմակերպիր անթերի
                  </span>
                </h1>

                <p className="max-w-xl text-[17px] leading-[1.68] text-[#B8BECB] sm:text-[18.5px]">
                  Թվային հրավիրատոմսեր, միջոցառումների ամրագրում և անհատական QR
                  անցագրեր՝ մեկ միասնական հարթակում։ Հյուրերը հաստատում են 10
                  վայրկյանում՝ առանց գրանցման և բարդ քայլերի։
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/organizer?create=invitation"
                  className="btn-brand inline-flex items-center justify-center gap-2 whitespace-nowrap px-5 text-[16px] sm:px-6 sm:text-[16.5px]"
                >
                  <Sparkles className="h-5 w-5 shrink-0" />
                  <span>Ստեղծել հրավիրատոմս</span>
                </Link>
                <Link
                  href="/organizer?create=event"
                  className="btn-secondary-dark inline-flex items-center justify-center gap-2 whitespace-nowrap px-5 text-[16px] sm:px-6 sm:text-[16.5px]"
                >
                  <Ticket className="h-5 w-5 shrink-0 text-[#E6B768]" />
                  <span>Կազմակերպել իրադարձություն</span>
                </Link>
              </div>

              {/* 3 հավասարակշռված վստահության ցուցիչներ */}
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                <div className="obsidian-subcard rounded-2xl px-4 py-3.5">
                  <p className="text-[22px] font-bold tracking-tight text-[#ECC074]">
                    10 վրկ
                  </p>
                  <p className="mt-1 text-[13.5px] leading-snug text-[#B4BAC8] sm:text-[14px]">
                    Հասկանալի՝ 5-ից 90 տարեկան ցանկացած հյուրի համար
                  </p>
                </div>
                <div className="obsidian-subcard rounded-2xl px-4 py-3.5">
                  <p className="text-[22px] font-bold tracking-tight text-[#5EEAD4]">
                    100% փակ
                  </p>
                  <p className="mt-1 text-[13.5px] leading-snug text-[#B4BAC8] sm:text-[14px]">
                    Անձնական տոները բացվում են միայն Ձեր հղումով
                  </p>
                </div>
                <div className="obsidian-subcard rounded-2xl px-4 py-3.5">
                  <p className="text-[22px] font-bold tracking-tight text-[#FAF6EE]">
                    QR մուտք
                  </p>
                  <p className="mt-1 text-[13.5px] leading-snug text-[#B4BAC8] sm:text-[14px]">
                    Սեղանի համարով և կրկնակի մուտքի պաշտպանությամբ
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

        {/* «Փորձիր հենց հիմա» բաժին */}
        <section
          id="try-now"
          className="border-b border-white/[0.07] py-16 sm:py-22"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-6">
            <div className="mb-11 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[14px] font-semibold uppercase tracking-[0.14em] text-[#E6B768]">
                  Ցուցադրական օրինակներ
                </p>
                <h2 className="font-serif-armenian mt-2 text-[30px] font-bold text-[#FAF6EE] sm:text-[38px]">
                  Փորձիր հենց հիմա
                </h2>
              </div>
              <p className="max-w-md text-[16.5px] leading-relaxed text-[#A9B0C0]">
                Բացեք պատրաստի ցուցադրական օրինակները՝ տեսնելու համար, թե ինչպես
                են աշխատում հրավիրատոմսերն ու ամրագրումները։ Իրական անձնական
                տոներն ու կազմակերպիչների միջոցառումներն այստեղ երբեք չեն
                ցուցադրվում։
              </p>
            </div>

            {visibleEvents.length === 0 ? (
              <div className="obsidian-glass rounded-3xl p-10 text-center">
                <p className="text-[19px] text-[#B8BECB]">
                  Ստեղծեք Ձեր առաջին հրավիրատոմսը կամ միջոցառումը Ձեր անձնական
                  կաբինետից։
                </p>
                <Link
                  href="/organizer"
                  className="btn-brand mt-6 inline-flex items-center px-7"
                >
                  Անցնել իմ կաբինետ
                </Link>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {visibleEvents.map((event) => {
                  const isInvitation = event.mode === "invitation";
                  return (
                    <article
                      key={event.id}
                      className="obsidian-glass group relative overflow-hidden flex flex-col justify-between rounded-[26px] p-6 sm:p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#E8BA6B]/45"
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#E8BA6B]/60 to-transparent opacity-70 transition-opacity duration-300 group-hover:opacity-100"
                      />
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DBA354]/35 bg-[#DBA354]/10 px-3.5 py-1 text-[13.5px] font-semibold text-[#F1CD8B]">
                            {isInvitation ? (
                              <>
                                <Sparkles className="h-4 w-4" />
                                <span>Հրավիրատոմս</span>
                              </>
                            ) : (
                              <>
                                <Ticket className="h-4 w-4" />
                                <span>Միջոցառում</span>
                              </>
                            )}
                          </span>

                          {!isInvitation && (
                            <span className="rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1 text-[13.5px] font-semibold text-[#5EEAD4]">
                              Մնացել է {event.remaining_count} տեղ
                            </span>
                          )}
                        </div>

                        <div>
                          <h3 className="font-serif-armenian text-[23px] font-bold leading-snug text-[#FAF6EE]">
                            {event.title}
                          </h3>
                          <p className="mt-2 line-clamp-2 text-[16px] leading-relaxed text-[#A9B0C0]">
                            {event.description}
                          </p>
                        </div>

                        <div className="space-y-2.5 rounded-2xl border border-white/[0.07] bg-[#090B11]/80 p-4 text-[15.5px] text-[#D4D8E2]">
                          <p className="flex items-center gap-2.5">
                            <Calendar className="h-4.5 w-4.5 shrink-0 text-[#DBA354]" />
                            <span>
                              {formatArmenianDate(event.event_date)} •{" "}
                              <strong className="text-[#FAF6EE]">
                                {formatArmenianTime(event.event_date)}
                              </strong>
                            </span>
                          </p>
                          <p className="flex items-center gap-2.5">
                            <MapPin className="h-4.5 w-4.5 shrink-0 text-[#DBA354]" />
                            <span className="line-clamp-1">
                              {event.location_name}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-6 space-y-3.5">
                        {!isInvitation && (
                          <div className="flex items-center justify-between px-1">
                            <span className="text-[15.5px] text-[#98A0B3]">
                              Մասնակցություն
                            </span>
                            <span className="text-[23px] font-extrabold text-[#ECC074]">
                              {formatAmd(event.price_amd)}
                            </span>
                          </div>
                        )}

                        <Link
                          href={`/e/${event.slug}`}
                          className="btn-brand flex w-full items-center justify-center gap-2 px-5"
                        >
                          <span>
                            {isInvitation
                              ? "Բացել հրավիրատոմսը"
                              : "Դիտել և ամրագրել"}
                          </span>
                          <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* «Ինչպես է աշխատում» (3 քայլ) */}
        <section className="py-16 sm:py-22">
          <div className="mx-auto max-w-6xl px-5 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[14px] font-semibold uppercase tracking-[0.14em] text-[#E6B768]">
                Պարզ և անհոգ գործընթաց
              </p>
              <h2 className="font-serif-armenian mt-2 text-[30px] font-bold text-[#FAF6EE] sm:text-[38px]">
                Ինչպես է աշխատում
              </h2>
              <p className="mt-2.5 text-[18px] text-[#A9B0C0]">
                Ամեն հյուր՝ իր տեղում, ամեն պահ՝ իր ժամին։
              </p>
            </div>

            <div className="mt-11 grid gap-6 md:grid-cols-3">
              <div className="obsidian-glass rounded-3xl p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E8BA6B]/40">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#DBA354]/35 bg-[#DBA354]/12 text-[#ECC074]">
                  <Wand2 className="h-7 w-7" />
                </div>
                <p className="mt-5 text-[14px] font-semibold uppercase tracking-wider text-[#E6B768]">
                  Քայլ 1
                </p>
                <h3 className="mt-1.5 text-[22px] font-bold text-[#FAF6EE]">
                  Ստեղծեք 2 րոպեում
                </h3>
                <p className="mt-2 text-[16.5px] leading-relaxed text-[#A9B0C0]">
                  Ընտրեք հրավիրատոմս կամ միջոցառում, նշեք օրը, վայրը և
                  հյուրերի քանակը։
                </p>
              </div>

              <div className="obsidian-glass rounded-3xl p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E8BA6B]/40">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#DBA354]/35 bg-[#DBA354]/12 text-[#ECC074]">
                  <Share2 className="h-7 w-7" />
                </div>
                <p className="mt-5 text-[14px] font-semibold uppercase tracking-wider text-[#E6B768]">
                  Քայլ 2
                </p>
                <h3 className="mt-1.5 text-[22px] font-bold text-[#FAF6EE]">
                  Կիսվեք հղումով
                </h3>
                <p className="mt-2 text-[16.5px] leading-relaxed text-[#A9B0C0]">
                  Ուղարկեք եզակի հղումը հյուրերին։ Նրանք 1 հպումով հաստատում են
                  մասնակցությունը և ստանում իրենց անցագիրը։
                </p>
              </div>

              <div className="obsidian-glass rounded-3xl p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E8BA6B]/40">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#DBA354]/35 bg-[#DBA354]/12 text-[#ECC074]">
                  <QrCode className="h-7 w-7" />
                </div>
                <p className="mt-5 text-[14px] font-semibold uppercase tracking-wider text-[#E6B768]">
                  Քայլ 3
                </p>
                <h3 className="mt-1.5 text-[22px] font-bold text-[#FAF6EE]">
                  Դիմավորեք QR անցագրով
                </h3>
                <p className="mt-2 text-[16.5px] leading-relaxed text-[#A9B0C0]">
                  Մուտքի մոտ սկանավորեք QR կոդը հեռախոսի տեսախցիկով և ակնթարթորեն
                  տեսեք հյուրի անունն ու սեղանի համարը։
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
