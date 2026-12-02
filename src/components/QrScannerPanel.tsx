"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Keyboard,
  Phone,
  RefreshCw,
  ScanLine,
  Search,
  UserCheck,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from "lucide-react";
import { CheckInResult } from "@/lib/db/repository";
import { AdminBookingView } from "@/types/portal";
import { formatArmenianTime } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { Locale } from "@/lib/i18n/types";
import {
  localizeSeatName,
  localizeTableName,
  translateApiMessage,
} from "@/lib/i18n/translate-message";

function formatOrdinalHy(raw: string): string {
  const digits = raw.match(/\d+/)?.[0];
  if (!digits) return raw;
  return digits === "1" ? "1-ին" : `${digits}-րդ`;
}

function formatWelcomeSeatingLine(
  locale: Locale,
  tableNumber?: string | null,
  seatNumber?: string | null
): string | null {
  const cleanTable = tableNumber?.trim() || "";
  const cleanSeat = seatNumber?.trim() || "";

  if (!cleanTable) return null;

  if (locale === "ru") {
    const tLabel = localizeTableName(cleanTable, "ru");
    if (cleanSeat) {
      return `Ваше место: ${tLabel}, ${localizeSeatName(cleanSeat, "ru")}`;
    }
    return `Ваше место: ${tLabel}`;
  }

  if (locale === "en") {
    const tLabel = localizeTableName(cleanTable, "en");
    if (cleanSeat) {
      return `Your seat: ${tLabel}, ${localizeSeatName(cleanSeat, "en")}`;
    }
    return `Your seat: ${tLabel}`;
  }

  if (cleanTable && cleanSeat) {
    const tableDigits = cleanTable.match(/\d+/)?.[0];
    const tablePart = tableDigits
      ? `${formatOrdinalHy(tableDigits)} սեղան`
      : cleanTable;
    return `Ձեր տեղը՝ ${tablePart}, ${formatOrdinalHy(cleanSeat)} աթոռ`;
  }
  const tableDigits = cleanTable.match(/\d+/)?.[0];
  return tableDigits
    ? `Ձեր տեղը՝ ${formatOrdinalHy(tableDigits)} սեղան`
    : `Ձեր տեղը՝ ${cleanTable}`;
}

function playCheckInFeedback(
  status: CheckInResult["status"],
  soundEnabled: boolean
) {
  if (typeof window === "undefined") return;

  // Վիբրացիա հեռախոսի վրա
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    if (status === "valid") {
      navigator.vibrate(120);
    } else if (status === "pending") {
      navigator.vibrate(160);
    } else {
      navigator.vibrate([180, 90, 220]);
    }
  }

  if (!soundEnabled) return;

  // Կարճ ձայնային ազդանշան Web Audio API-ով (աշխատում է նաև առանց արտաքին ֆայլերի)
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (
      freq: number,
      startOffset: number,
      duration: number,
      type: OscillatorType = "sine",
      gainPeak = 0.22
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + startOffset + duration
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (status === "valid") {
      // Ջերմ ու հստակ հաստատման երկձայն ազդանշան
      playTone(880, 0, 0.13, "sine", 0.2);
      playTone(1318.5, 0.12, 0.22, "sine", 0.22);
    } else if (status === "pending") {
      playTone(520, 0, 0.2, "triangle", 0.18);
    } else {
      // Մերժված / արդեն օգտագործված զգուշացնող ցածր կրկնակի ազդանշան
      playTone(240, 0, 0.16, "sawtooth", 0.16);
      playTone(180, 0.18, 0.24, "sawtooth", 0.18);
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Չենք ընդհատում սկանավորումը, եթե բրաուզերն արգելափակի աուդիոն
  }
}

export function QrScannerPanel({
  onCheckedIn,
  eventId,
  eventTitle,
  manageToken,
  bookings = [],
}: {
  onCheckedIn?: () => void;
  eventId?: string;
  eventTitle?: string;
  manageToken?: string;
  bookings?: AdminBookingView[];
}) {
  const { locale, tr } = useLanguage();
  const scannerContainerId = "hexora-qr-reader";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scannerRef = useRef<any>(null);
  const cameraBoxRef = useRef<HTMLDivElement | null>(null);
  const processingRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [manualCode, setManualCode] = useState("");
  const [guestLookupQuery, setGuestLookupQuery] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [recentScans, setRecentScans] = useState<CheckInResult[]>([]);

  // Մուտքի մոտ հյուրի արագ որոնում անունով, հեռախոսահամարով կամ պատվերի կոդով
  const matchedGuests = useMemo(() => {
    const raw = guestLookupQuery.trim().toLowerCase();
    if (!raw || bookings.length === 0) return [];
    const digits = raw.replace(/\D/g, "");
    const strippedArmeniaDigits = digits.startsWith("0")
      ? digits.slice(1)
      : digits.startsWith("374")
      ? digits.slice(3)
      : digits;
    const tokens = raw.split(/\s+/).filter(Boolean);

    return bookings
      .filter((b) => b.rsvp_status === "attending" && b.payment_status !== "rejected")
      .filter((b) => {
        const hay = `${b.guest_name} ${b.guest_contact || ""} ${b.order_code} ${b.table_number || ""}`.toLowerCase();
        if (hay.includes(raw)) return true;
        if (digits.length >= 3) {
          const contactDigits = (b.guest_contact || "").replace(/\D/g, "");
          if (
            contactDigits.includes(digits) ||
            (strippedArmeniaDigits.length >= 3 &&
              contactDigits.includes(strippedArmeniaDigits))
          ) {
            return true;
          }
        }
        return tokens.every((t) => hay.includes(t));
      })
      .slice(0, 12);
  }, [bookings, guestLookupQuery]);

  const stopCamera = useCallback(async () => {
    try {
      if (scannerRef.current) {
        const state = scannerRef.current.getState?.();
        if (state === 2 || state === 3) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear?.();
        scannerRef.current = null;
      }
    } catch {
      // Ignore cleanup errors
    } finally {
      setCameraActive(false);
    }
  }, []);

  const verifyCode = useCallback(
    async (rawCode: string) => {
      if (!rawCode.trim() || processingRef.current) return;
      processingRef.current = true;
      setVerifying(true);

      try {
        const res = await fetch("/api/passes/checkin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: rawCode.trim(),
            event_id: eventId || undefined,
            manage_token: manageToken || undefined,
          }),
        });

        const data = (await res.json()) as CheckInResult;
        playCheckInFeedback(data.status, soundEnabled);
        setResult(data);
        setRecentScans((prev) => [data, ...prev].slice(0, 6));
        if (data.status === "valid" && onCheckedIn) {
          onCheckedIn();
        }
      } catch {
        playCheckInFeedback("not_found", soundEnabled);
        setResult({
          status: "not_found",
          message: tr(
            "Կապի խնդիր։ Խնդրում ենք փորձել կրկին։",
            "Ошибка соединения. Пожалуйста, попробуйте снова.",
            "Connection error. Please try again."
          ),
        });
      } finally {
        setVerifying(false);
      }
    },
    [eventId, manageToken, onCheckedIn, soundEnabled, tr]
  );

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setResult(null);
    processingRef.current = false;

    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      await stopCamera();

      const scanner = new Html5Qrcode(scannerContainerId);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1,
        },
        async (decodedText: string) => {
          if (processingRef.current) return;
          await verifyCode(decodedText);
        },
        () => {
          // Կադրում QR դեռ չի գտնվել — նորմալ է
        }
      );

      setCameraActive(true);
      if (typeof window !== "undefined") {
        requestAnimationFrame(() => {
          setTimeout(() => {
            cameraBoxRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });
          }, 120);
        });
      }
    } catch (err) {
      console.error("Camera start error:", err);
      setCameraError(
        tr(
          "Չհաջողվեց միացնել տեսախցիկը։ Ստուգեք տեսախցիկի թույլտվությունը կամ մուտքագրեք անցագրի կոդը ձեռքով։",
          "Не удалось включить камеру. Проверьте разрешение камеры или введите код вручную.",
          "Could not start the camera. Check camera permissions or enter the pass code manually."
        )
      );
      setCameraActive(false);
    }
  }, [stopCamera, tr, verifyCode]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  function handleNextGuest() {
    setResult(null);
    setManualCode("");
    processingRef.current = false;
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manualCode.trim()) return;
    processingRef.current = false;
    await verifyCode(manualCode);
  }

  return (
    <div className="space-y-6">
      {/* Ամբողջ էկրանով բարձր հակադրության Օբսիդիան + Ոսկի ողջույնի / նախազգուշացման քարտ */}
      {result && (() => {
        const isValid = result.status === "valid";
        const isAlreadyUsed = result.status === "already_used";
        const isPending = result.status === "pending";
        const seatingLine = formatWelcomeSeatingLine(
          locale,
          result.table_number,
          result.seat_number
        );

        return (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#08090D]/95 p-4 sm:p-6 backdrop-blur-xl animate-fade-up">
            {/* Նուրբ շրջապատող լուսավորում ըստ Anti-Fraud 3 վիճակների (Կանաչ / Դեղին-Կարմիր / Կարմիր) */}
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 -z-10"
              style={{
                background: isValid
                  ? "radial-gradient(ellipse 65% 50% at 50% 30%, rgba(16, 185, 129, 0.22) 0%, rgba(219, 163, 84, 0.1) 50%, transparent 80%)"
                  : isAlreadyUsed
                  ? "radial-gradient(ellipse 65% 50% at 50% 30%, rgba(245, 158, 11, 0.22) 0%, rgba(239, 68, 68, 0.14) 55%, transparent 80%)"
                  : "radial-gradient(ellipse 65% 50% at 50% 30%, rgba(239, 68, 68, 0.24) 0%, transparent 75%)",
              }}
            />

            <div
              className={`relative w-full max-w-lg overflow-hidden rounded-[30px] p-6 sm:p-8 text-center shadow-[0_32px_90px_-20px_rgba(0,0,0,0.9)] ${
                isValid
                  ? "obsidian-glass border-2 border-[#10B981]/75"
                  : isAlreadyUsed
                  ? "border-2 border-[#F59E0B]/75 bg-gradient-to-b from-[#21160D] via-[#1B100E] to-[#12090B]"
                  : "border-2 border-[#EF4444]/75 bg-gradient-to-b from-[#1F0E12] to-[#12080B]"
              }`}
            >
              <div
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${
                  isValid
                    ? "from-transparent via-[#10B981] to-transparent"
                    : isAlreadyUsed
                    ? "from-transparent via-[#F59E0B] to-[#EF4444]"
                    : "from-transparent via-[#EF4444] to-transparent"
                }`}
              />

              {/* Կարգավիճակի պիտակ (Կանաչ / Դեղին-Կարմիր / Կարմիր) */}
              <div className="flex justify-center">
                {isValid ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/55 bg-[#10B981]/18 px-4 py-1.5 text-[14.5px] font-bold uppercase tracking-wider text-[#6EE7B7]">
                    <CheckCircle2 className="h-4.5 w-4.5 text-[#34D399]" />
                    <span>
                      {tr(
                        "Վավեր է • Առաջին մուտք",
                        "Действителен • Первый вход",
                        "Valid • First Entry"
                      )}
                    </span>
                  </span>
                ) : isAlreadyUsed ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#F59E0B]/60 bg-gradient-to-r from-[#F59E0B]/20 to-[#EF4444]/20 px-4 py-1.5 text-[14.5px] font-bold uppercase tracking-wider text-[#FCD34D]">
                    <AlertTriangle className="h-4.5 w-4.5 text-[#FBBF24]" />
                    <span>
                      {tr("Արդեն օգտագործված է", "Уже использован", "Already Used")}
                    </span>
                  </span>
                ) : isPending ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#EF4444]/60 bg-[#EF4444]/20 px-4 py-1.5 text-[14.5px] font-bold uppercase tracking-wider text-[#FCA5A5]">
                    <Clock className="h-4.5 w-4.5 text-[#F87171]" />
                    <span>
                      {tr(
                        "Անվավեր • Վճարումը հաստատված չէ",
                        "Недействителен • Оплата не подтверждена",
                        "Invalid • Payment Not Approved"
                      )}
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#EF4444]/60 bg-[#EF4444]/20 px-4 py-1.5 text-[14.5px] font-bold uppercase tracking-wider text-[#FCA5A5]">
                    <XCircle className="h-4.5 w-4.5 text-[#F87171]" />
                    <span>
                      {tr(
                        "Անվավեր կամ չգտնված QR",
                        "Недействительный или ненайденный QR",
                        "Invalid or Not Found QR"
                      )}
                    </span>
                  </span>
                )}
              </div>

              {/* Գլխավոր ողջույն / հաղորդագրություն */}
              {isValid && result.guest_name ? (
                <div className="mt-6 space-y-5">
                  <h2 className="font-serif-armenian text-[30px] font-bold leading-snug text-[#FAF6EE] sm:text-[36px]">
                    {tr(
                      `Բարի գալուստ, ${result.guest_name}`,
                      `Добро пожаловать, ${result.guest_name}`,
                      `Welcome, ${result.guest_name}`
                    )}
                  </h2>

                  {seatingLine ? (
                    <div className="rounded-2xl border border-[#E8BA6B]/50 bg-[#DBA354]/[0.13] px-5 py-5 shadow-[inset_0_1px_0_rgba(243,209,146,0.22)]">
                      <p className="text-[24px] font-extrabold leading-snug text-[#F3D192] sm:text-[28px]">
                        {seatingLine}
                      </p>
                      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2.5 text-[15.5px] font-bold">
                        {result.table_number && (
                          <span className="rounded-full border border-[#E8BA6B]/50 bg-[#08090D]/80 px-4 py-1.5 text-[#F5D69B]">
                            {localizeTableName(result.table_number, locale)}
                            {result.seat_number
                              ? ` • ${localizeSeatName(result.seat_number, locale)}`
                              : ` • ${tr("Աթոռը նշանակված չէ", "Место не назначено", "Seat not assigned")}`}
                          </span>
                        )}
                        {result.slot_label && (
                          <span className="rounded-full border border-white/15 bg-[#08090D]/75 px-3.5 py-1.5 text-[#C5CBD8]">
                            {result.slot_label}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-white/12 bg-[#0B0D14]/80 px-5 py-4">
                      <p className="text-[16px] font-medium text-[#B8BECB]">
                        {tr(
                          "Տեղը դեռ նշանակված չէ • Կազմակերպիչը կարող է նշանակել սեղանն ու աթոռը կաբինետից",
                          "Место ещё не назначено • Организатор может назначить стол и стул в профиле",
                          "Seat not yet assigned • Organizer can assign a table and seat from their workspace"
                        )}
                      </p>
                    </div>
                  )}

                  {result.checked_in_at && (
                    <div className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/35 bg-[#10B981]/12 px-4 py-1.5 text-[15px] font-bold text-[#6EE7B7]">
                      <Clock className="h-4 w-4 text-[#34D399]" />
                      <span>
                        {tr("Մուտքի ժամը՝", "Время входа:", "Check-in time:")}{" "}
                        {formatArmenianTime(result.checked_in_at)}
                      </span>
                    </div>
                  )}

                  {result.event_title && (
                    <p className="text-[15.5px] font-medium text-[#98A0B3]">
                      {result.event_title}
                      {result.order_code ? ` • #${result.order_code}` : ""}
                    </p>
                  )}
                </div>
              ) : isAlreadyUsed ? (
                <div className="mt-6 space-y-4">
                  <h2 className="font-serif-armenian text-[28px] font-bold leading-snug text-[#FAF6EE] sm:text-[32px]">
                    {tr(
                      "Կրկնակի մուտքի փորձ",
                      "Попытка повторного входа",
                      "Duplicate Entry Attempt"
                    )}
                  </h2>

                  <div className="rounded-2xl border border-[#F59E0B]/45 bg-[#0B0D14]/85 p-5 space-y-2.5">
                    {result.guest_name && (
                      <p className="text-[24px] font-extrabold text-[#FAF6EE]">
                        {result.guest_name}
                      </p>
                    )}
                    {result.checked_in_at ? (
                      <p className="text-[18px] font-bold text-[#FCD34D]">
                        {tr(
                          `Արդեն մուտք է գործել ${formatArmenianTime(result.checked_in_at)}-ին`,
                          `Уже вошёл в ${formatArmenianTime(result.checked_in_at)}`,
                          `Already checked in at ${formatArmenianTime(result.checked_in_at)}`
                        )}
                      </p>
                    ) : (
                      <p className="text-[17px] font-bold text-[#FCA5A5]">
                        {tr(
                          "Այս QR անցագիրն արդեն սկանավորվել է",
                          "Этот QR-пропуск уже был отсканирован",
                          "This QR pass has already been scanned"
                        )}
                      </p>
                    )}
                    {(result.table_number || result.seat_number) && (
                      <p className="pt-1 text-[16px] font-semibold text-[#ECC074]">
                        {[
                          result.table_number
                            ? localizeTableName(result.table_number, locale)
                            : null,
                          result.seat_number
                            ? localizeSeatName(result.seat_number, locale)
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                    )}
                    {result.order_code && (
                      <p className="text-[14px] text-[#98A0B3]">
                        {tr("Անցագիր՝", "Пропуск:", "Pass:")} #{result.order_code}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  <h2 className="font-serif-armenian text-[28px] font-bold leading-snug text-[#FAF6EE] sm:text-[32px]">
                    {translateApiMessage(result.message, locale)}
                  </h2>
                  <p className="text-[16px] font-semibold text-[#FCA5A5]">
                    {isPending
                      ? tr(
                          "Կազմակերպիչը դեռ չի հաստատել վճարումը • Մուտքն արգելված է",
                          "Организатор ещё не подтвердил оплату • Вход запрещён",
                          "Payment has not been approved yet • Entry denied"
                        )
                      : tr(
                          "Մուտքն արգելված է • Ստուգեք QR կոդը",
                          "Вход запрещён • Проверьте QR-код",
                          "Entry denied • Check the QR code"
                        )}
                  </p>
                  {result.guest_name && (
                    <div className="rounded-2xl border border-[#EF4444]/35 bg-[#0B0D14]/80 p-4 space-y-1">
                      <p className="text-[22px] font-bold text-[#FAF6EE]">
                        {result.guest_name}
                      </p>
                      {result.event_title && (
                        <p className="text-[15.5px] text-[#B8BECB]">
                          {result.event_title}
                        </p>
                      )}
                      {result.order_code && (
                        <p className="text-[14px] text-[#98A0B3]">
                          #{result.order_code}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleNextGuest}
                className="btn-brand mt-7 flex min-h-[58px] w-full items-center justify-center gap-2.5 px-8 text-[18.5px] cursor-pointer"
              >
                <RefreshCw className="h-5 w-5" />
                <span>
                  {tr(
                    "Սկանավորել հաջորդ հյուրին",
                    "Сканировать следующего гостя",
                    "Scan Next Guest"
                  )}
                </span>
              </button>
            </div>
          </div>
        );
      })()}

      {/* Տեսախցիկով QR սկաներ */}
      <div className="rounded-3xl border border-white/10 bg-[#121622] p-5 sm:p-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2.5 text-[22px] font-bold text-white">
              <ScanLine className="h-6 w-6 text-[#E89B54]" />
              <span>
                {tr(
                  "Մուտքի արագ QR ստուգում",
                  "Быстрая QR-проверка входа",
                  "Fast QR Door Check-in"
                )}
              </span>
            </h2>
            <p className="mt-1 text-[16px] text-slate-300">
              {eventTitle
                ? tr(
                    `Կապված է միայն «${eventTitle}» միջոցառման հետ։`,
                    `Привязано только к мероприятию «${eventTitle}».`,
                    `Locked to event "${eventTitle}".`
                  )
                : tr(
                    "Ուղղեք հեռախոսի տեսախցիկը հյուրի անցագրի QR կոդի վրա։",
                    "Наведите камеру телефона на QR-код пропуска гостя.",
                    "Point your phone camera at the guest's QR pass."
                  )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[15px] font-semibold text-slate-200 hover:border-[#E89B54] cursor-pointer"
              title={tr(
                "Միացնել կամ անջատել սկաների ձայնը",
                "Включить или выключить звук сканера",
                "Toggle scanner sound"
              )}
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-5 w-5 text-[#10B981]" />
                  <span>{tr("Ձայն՝ միացված", "Звук: вкл", "Sound: On")}</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-5 w-5 text-slate-400" />
                  <span>{tr("Ձայն՝ անջատված", "Звук: выкл", "Sound: Off")}</span>
                </>
              )}
            </button>

            {!cameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                className="btn-brand inline-flex items-center justify-center gap-2 px-6 cursor-pointer"
              >
                <Camera className="h-5 w-5" />
                <span>
                  {tr("Միացնել տեսախցիկը", "Включить камеру", "Start Camera")}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#EF4444]/50 bg-[#EF4444]/15 px-5 text-[17px] font-semibold text-[#FCA5A5] hover:bg-[#EF4444]/25 cursor-pointer"
              >
                <CameraOff className="h-5 w-5" />
                <span>
                  {tr("Անջատել տեսախցիկը", "Выключить камеру", "Stop Camera")}
                </span>
              </button>
            )}
          </div>
        </div>

        <div
          ref={cameraBoxRef}
          className="scroll-mt-24 mt-5 overflow-hidden rounded-2xl border border-[#DBA354]/35 bg-[#0B0D13]"
        >
          <div
            id={scannerContainerId}
            className={`mx-auto w-full max-w-[420px] ${
              cameraActive ? "min-h-[280px]" : "min-h-0"
            }`}
          />
          {!cameraActive && (
            <button
              type="button"
              onClick={startCamera}
              className="group flex w-full flex-col items-center justify-center px-6 py-10 text-center transition hover:bg-[#DBA354]/[0.06] cursor-pointer"
              aria-label={tr("Միացնել տեսախցիկը", "Включить камеру", "Start camera")}
            >
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-[#E8BA6B]/60 bg-[#DBA354]/14 text-[#F3D192] shadow-[0_10px_28px_-10px_rgba(219,163,84,0.6)] transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
                <Camera className="h-9 w-9" />
              </div>
              <p className="mt-4 text-[18.5px] font-bold text-[#FAF6EE]">
                {tr(
                  "Սեղմեք տեսախցիկի վրա՝ սկանավորելու համար",
                  "Нажмите на камеру, чтобы начать сканирование",
                  "Tap the camera icon to start scanning"
                )}
              </p>
              <p className="mt-1 max-w-sm text-[15px] text-[#98A0B3]">
                {tr(
                  "Կարող եք սեղմել այս իքոնի կամ վերևի «Միացնել տեսախցիկը» կոճակի վրա։",
                  "Вы можете нажать на эту иконку или кнопку «Включить камеру» выше.",
                  "Tap here or use the Start Camera button above."
                )}
              </p>
            </button>
          )}
        </div>

        {cameraError && (
          <div className="mt-4 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-[16px] text-[#FCD34D]">
            {cameraError}
          </div>
        )}
      </div>

      {/* Հյուրի արագ որոնում անունով կամ հեռախոսահամարով (եթե QR-ը ձեռքի տակ չէ) */}
      {bookings.length > 0 && (
        <div className="rounded-3xl border border-[#DBA354]/28 bg-[#121622] p-5 sm:p-7 space-y-4">
          <div>
            <h3 className="flex items-center gap-2 text-[20px] font-bold text-white">
              <Search className="h-5 w-5 text-[#E8BA6B]" />
              <span>
                {tr(
                  "Արագ որոնում անունով կամ հեռախոսահամարով",
                  "Быстрый поиск по имени или телефону",
                  "Quick Search by Name or Phone"
                )}
              </span>
            </h3>
            <p className="mt-1 text-[14.5px] text-slate-400">
              {tr(
                "Եթե հյուրը չունի QR կոդը իր հետ, գրեք նրա անունը կամ հեռախոսահամարը և 1 սեղմումով նշեք մուտքը։",
                "Если у гостя нет QR-кода под рукой, введите имя или номер телефона и отметьте вход в 1 клик.",
                "If a guest doesn't have their QR handy, search by name or phone and check them in with 1 tap."
              )}
            </p>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#DBA354]" />
            <input
              type="text"
              value={guestLookupQuery}
              onChange={(e) => setGuestLookupQuery(e.target.value)}
              placeholder={tr(
                "Գրեք հյուրի անունը կամ հեռախոսահամարը (օր․՝ Արամ կամ 99 12 34)...",
                "Введите имя гостя или телефон (например, Арам или 99 12 34)...",
                "Enter guest name or phone (e.g. Aram or 99 12 34)..."
              )}
              className="min-h-[54px] w-full rounded-2xl border border-white/15 bg-[#0B0D13] pl-11 pr-10 text-[17px] text-white placeholder:text-slate-500 focus:border-[#E8BA6B] focus:outline-none"
            />
            {guestLookupQuery && (
              <button
                type="button"
                onClick={() => setGuestLookupQuery("")}
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label={tr("Մաքրել որոնումը", "Очистить поиск", "Clear search")}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {guestLookupQuery.trim().length > 0 && (
            <div className="space-y-2.5">
              {matchedGuests.length === 0 ? (
                <p className="rounded-2xl border border-white/10 bg-[#0B0D13]/80 px-4 py-3 text-[15px] text-slate-400">
                  {tr(
                    "Այս տվյալներով հաստատված հյուր չի գտնվել։",
                    "Подтверждённых гостей по этому запросу не найдено.",
                    "No confirmed guest found for this query."
                  )}
                </p>
              ) : (
                matchedGuests.map((bk) => {
                  const alreadyIn = bk.pass_status === "used";
                  const isPending = bk.payment_status === "pending";
                  return (
                    <div
                      key={bk.id}
                      className="flex flex-col gap-3 rounded-2xl border border-white/12 bg-[#0B0D13]/90 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[18px] font-bold text-white break-words">
                            {bk.guest_name}
                          </p>
                          <span className="rounded-lg bg-white/10 px-2 py-0.5 text-[13px] font-bold text-[#E8BA6B]">
                            #{bk.order_code}
                          </span>
                          {bk.table_number && (
                            <span className="rounded-lg border border-[#DBA354]/35 bg-[#DBA354]/14 px-2.5 py-0.5 text-[13px] font-bold text-[#F3D192]">
                              {localizeTableName(bk.table_number, locale)}
                              {bk.seat_number
                                ? ` • ${localizeSeatName(bk.seat_number, locale)}`
                                : ""}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[14px] text-slate-400">
                          {bk.guest_contact && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3.5 w-3.5 text-[#E8BA6B]" />
                              {bk.guest_contact}
                            </span>
                          )}
                          {alreadyIn && bk.checked_in_at && (
                            <span className="text-[#FCA5A5]">
                              {tr("Մուտք է գործել՝", "Вошёл в", "Checked in:")}{" "}
                              {formatArmenianTime(bk.checked_in_at)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0">
                        {alreadyIn ? (
                          <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 px-4 text-[14px] font-bold text-[#FCA5A5]">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                              {tr("Արդեն ներկա է", "Уже внутри", "Already In")}
                            </span>
                          </span>
                        ) : isPending ? (
                          <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-4 text-[14px] font-bold text-[#FCD34D]">
                            <Clock className="h-4 w-4" />
                            <span>
                              {tr(
                                "Վճարումը սպասման մեջ է",
                                "Оплата на проверке",
                                "Payment Pending"
                              )}
                            </span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={verifying}
                            onClick={() => verifyCode(bk.pass_code)}
                            className="btn-brand inline-flex !min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 px-5 text-[15px] cursor-pointer"
                          >
                            <UserCheck className="h-4.5 w-4.5" />
                            <span>
                              {tr("Նշել մուտքը", "Отметить вход", "Check In")}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* Կոդով ձեռքով ստուգում */}
      <div className="rounded-3xl border border-white/10 bg-[#121622] p-5 sm:p-7">
        <h3 className="flex items-center gap-2 text-[20px] font-bold text-white">
          <Keyboard className="h-5 w-5 text-[#E89B54]" />
          <span>
            {tr(
              "Ստուգել պատվերի կամ անցագրի կոդով",
              "Проверить по коду заказа или пропуска",
              "Verify by Booking or Pass Code"
            )}
          </span>
        </h3>
        <form
          onSubmit={handleManualSubmit}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder={tr(
              "Մուտքագրեք պատվերի կոդը, օր․՝ HEX-1007",
              "Введите код заказа, например HEX-1007",
              "Enter booking code, e.g. HEX-1007"
            )}
            className="min-h-[54px] flex-1 rounded-2xl border border-white/15 bg-[#0B0D13] px-4 text-[19px] text-white placeholder:text-slate-500 focus:border-[#E89B54] focus:outline-none"
          />
          <button
            type="submit"
            disabled={verifying || !manualCode.trim()}
            className="btn-brand px-7 cursor-pointer"
          >
            {verifying
              ? tr("Ստուգվում է...", "Проверка...", "Checking...")
              : tr("Ստուգել մուտքը", "Проверить вход", "Verify Entry")}
          </button>
        </form>
      </div>

      {/* Վերջին սկանավորումների պատմություն */}
      {recentScans.length > 0 && (
        <div className="rounded-3xl border border-white/10 bg-[#121622] p-5 sm:p-6">
          <h3 className="text-[18px] font-bold text-white">
            {tr("Վերջին ստուգումները", "Последние проверки", "Recent Scans")}
          </h3>
          <div className="mt-3 space-y-2.5">
            {recentScans.map((scan, idx) => (
              <div
                key={idx}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0B0D13]/80 px-4 py-3"
              >
                <div>
                  <p className="text-[17px] font-bold text-white">
                    {scan.guest_name ||
                      tr("Անհայտ կոդ", "Неизвестный код", "Unknown Code")}
                  </p>
                  <p className="text-[14px] text-slate-400">
                    {translateApiMessage(scan.message, locale)}
                    {scan.order_code ? ` • #${scan.order_code}` : ""}
                    {scan.status === "already_used" && scan.checked_in_at
                      ? ` • ${tr("Մուտք՝", "Вход:", "In:")} ${formatArmenianTime(scan.checked_in_at)}`
                      : ""}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3.5 py-1 text-[14px] font-bold ${
                    scan.status === "valid"
                      ? "bg-[#10B981]/20 text-[#34D399]"
                      : scan.status === "pending"
                      ? "bg-[#F59E0B]/20 text-[#FCD34D]"
                      : "bg-[#EF4444]/20 text-[#FCA5A5]"
                  }`}
                >
                  {scan.status === "valid"
                    ? tr("Մուտքը թույլատրված է", "Вход разрешён", "Allowed")
                    : scan.status === "already_used"
                    ? tr("Արդեն օգտագործված", "Уже использован", "Already Used")
                    : scan.status === "pending"
                    ? tr("Սպասման մեջ", "На проверке", "Pending")
                    : tr("Մերժված / Չի գտնվել", "Отклонён / Не найден", "Rejected / Not Found")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
