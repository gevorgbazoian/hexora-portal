"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  MessageCircle,
  Navigation,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { ArmenianOrnament } from "@/components/ArmenianOrnament";
import { HexoraSignatureBar } from "@/components/SiteFooter";
import { PublicPassItem, PublicPassView } from "@/types/portal";
import {
  buildGoogleMapsUrl,
  buildYandexMapsUrl,
  formatArmenianDate,
  formatArmenianTime,
} from "@/lib/format";

function getStatusInfo(item: PublicPassItem, nowMs: number | null) {
  if (item.payment_status === "rejected" || item.rsvp_status === "declined") {
    return {
      label: "Մերժված անցագիր",
      bg: "border border-[#EF4444]/35 bg-[#EF4444]/14",
      text: "text-[#FCA5A5]",
      icon: XCircle,
      canvasColor: "#FCA5A5",
    };
  }
  if (item.pass_status === "used") {
    return {
      label: "Օգտագործված է",
      bg: "border border-[#EF4444]/35 bg-[#EF4444]/14",
      text: "text-[#FCA5A5]",
      icon: AlertCircle,
      canvasColor: "#FCA5A5",
    };
  }
  if (item.pass_status === "active") {
    return {
      label: "Ակտիվ անցագիր",
      bg: "border border-[#10B981]/35 bg-[#10B981]/14",
      text: "text-[#5EEAD4]",
      icon: CheckCircle2,
      canvasColor: "#5EEAD4",
    };
  }
  const isExpired =
    nowMs !== null &&
    item.payment_status === "pending" &&
    item.locked_until &&
    new Date(item.locked_until).getTime() <= nowMs;
  if (isExpired) {
    return {
      label: "Ամրագրման ժամանակը լրացել է",
      bg: "border border-[#EF4444]/35 bg-[#EF4444]/14",
      text: "text-[#FCA5A5]",
      icon: XCircle,
      canvasColor: "#FCA5A5",
    };
  }
  return {
    label: "Սպասում է հաստատման",
    bg: "border border-[#DBA354]/40 bg-[#DBA354]/14",
    text: "text-[#F3D192]",
    icon: Clock,
    canvasColor: "#F3D192",
  };
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function PassCardClient({
  initialPass,
  singleOnly = false,
}: {
  initialPass: PublicPassView;
  singleOnly?: boolean;
}) {
  const [pass, setPass] = useState<PublicPassView>(initialPass);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [savingCode, setSavingCode] = useState<string | null>(null);
  const [sharedCode, setSharedCode] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [clientOrigin, setClientOrigin] = useState("");

  useEffect(() => {
    setNowMs(Date.now());
    setClientOrigin(window.location.origin);
  }, []);

  const visiblePasses: PublicPassItem[] = singleOnly
    ? [pass]
    : pass.sibling_passes && pass.sibling_passes.length > 0
    ? pass.sibling_passes
    : [pass];

  const hasMultiplePasses =
    (pass.sibling_passes?.length || 1) > 1 && !singleOnly;

  // Գեներացնում ենք առանձին, բարձր որակի QR կոդ յուրաքանչյուր հյուրի անցագրի համար
  useEffect(() => {
    let cancelled = false;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";

    Promise.all(
      visiblePasses.map(async (item) => {
        const payload = origin
          ? `${origin}/p/${item.pass_code}?single=1`
          : item.pass_code;
        const dataUrl = await QRCode.toDataURL(payload, {
          width: 560,
          margin: 2,
          errorCorrectionLevel: "M",
          color: { dark: "#111827", light: "#FFFFFF" },
        });
        return [item.pass_code, dataUrl] as const;
      })
    )
      .then((entries) => {
        if (!cancelled) {
          setQrMap(Object.fromEntries(entries));
        }
      })
      .catch((err) => console.error("QR generation error:", err));

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pass.pass_code, pass.sibling_passes?.length, singleOnly]);

  // Ավտոմատ թարմացում յուրաքանչյուր 6 վրկ-ը մեկ՝ սեղանի կամ վճարման կարգավիճակի կենդանի թարմացման համար
  useEffect(() => {
    const allFinished = visiblePasses.every(
      (p) => p.pass_status === "used" || p.payment_status === "rejected"
    );
    if (allFinished) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/passes/${pass.pass_code}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          if (data.pass) setPass(data.pass);
        }
      } catch {
        // Ignore transient network hiccups
      }
    }, 6000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pass.pass_code]);

  async function handleDownloadPng(item: PublicPassItem) {
    const qrDataUrl = qrMap[item.pass_code];
    if (!qrDataUrl) return;
    setSavingCode(item.pass_code);

    try {
      const statusInfo = getStatusInfo(item, Date.now());
      const width = 900;
      const height = 1420;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Մուգ օբսիդիանային ֆոն
      ctx.fillStyle = "#08090D";
      ctx.fillRect(0, 0, width, height);

      // Քարտի մակերևույթ
      ctx.fillStyle = "#11141E";
      ctx.fillRect(24, 24, width - 48, height - 48);

      // Ազնիվ ոսկեգույն շրջանակ
      ctx.strokeStyle = "#DBA354";
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, width - 48, height - 48);

      const topGrad = ctx.createLinearGradient(24, 0, width - 24, 0);
      topGrad.addColorStop(0, "rgba(219,163,84,0.15)");
      topGrad.addColorStop(0.5, "#F0C87C");
      topGrad.addColorStop(1, "rgba(219,163,84,0.15)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(24, 24, width - 48, 8);

      ctx.textAlign = "center";
      ctx.fillStyle = "#E8BA6B";
      ctx.font = "700 25px 'Noto Sans Armenian', Arial, sans-serif";
      ctx.fillText("HEXORA PORTAL • ԱՆՀԱՏԱԿԱՆ ԱՆՑԱԳԻՐ", width / 2, 100);

      ctx.fillStyle = statusInfo.canvasColor;
      ctx.font = "700 27px 'Noto Sans Armenian', Arial, sans-serif";
      ctx.fillText(`●  ${statusInfo.label}`, width / 2, 150);

      ctx.fillStyle = "#FAF6EE";
      ctx.font = "700 42px 'Noto Serif Armenian', Georgia, serif";
      const titleLines = wrapCanvasText(ctx, pass.event.title, width - 140);
      let y = 225;
      for (const line of titleLines.slice(0, 2)) {
        ctx.fillText(line, width / 2, y);
        y += 54;
      }

      const qrImg = new Image();
      qrImg.src = qrDataUrl;
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error("QR load error"));
      });

      const qrSize = 420;
      const qrX = (width - qrSize) / 2;
      const qrY = y + 18;

      // Միայն QR-ի տակ՝ տաք փղոսկրագույն բարձր հակադրության դաշտ
      ctx.fillStyle = "#F6F1E7";
      ctx.fillRect(qrX - 22, qrY - 22, qrSize + 44, qrSize + 44);
      ctx.strokeStyle = "#DBA354";
      ctx.lineWidth = 3;
      ctx.strokeRect(qrX - 22, qrY - 22, qrSize + 44, qrSize + 44);
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      let infoY = qrY + qrSize + 74;
      ctx.fillStyle = "#98A0B3";
      ctx.font = "600 24px 'Noto Sans Armenian', Arial, sans-serif";
      ctx.fillText(
        `Կոդ՝ #${item.order_code}   •   ${item.pass_code}`,
        width / 2,
        infoY
      );

      infoY += 68;
      ctx.fillStyle = "#FAF6EE";
      ctx.font = "700 38px 'Noto Sans Armenian', Arial, sans-serif";
      ctx.fillText(item.guest_name, width / 2, infoY);

      infoY += 46;
      ctx.fillStyle = "#B8BECB";
      ctx.font = "600 26px 'Noto Sans Armenian', Arial, sans-serif";
      const subtitleText = `1 հյուր (անհատական մուտք)${item.slot_label ? `  •  ${item.slot_label}` : ""}`;
      ctx.fillText(subtitleText, width / 2, infoY);

      infoY += 68;
      ctx.fillStyle = "rgba(219, 163, 84, 0.12)";
      ctx.fillRect(110, infoY - 40, width - 220, 62);
      ctx.strokeStyle = "rgba(219, 163, 84, 0.5)";
      ctx.lineWidth = 2;
      ctx.strokeRect(110, infoY - 40, width - 220, 62);
      ctx.fillStyle = "#F3D192";
      ctx.font = "600 22px 'Noto Sans Armenian', Arial, sans-serif";
      ctx.fillText(
        "Տեղը և սեղանը կհաղորդվեն մուտքի մոտ՝ սկանավորելիս",
        width / 2,
        infoY - 2
      );

      infoY += 76;
      ctx.fillStyle = "#FAF6EE";
      ctx.font = "700 32px 'Noto Sans Armenian', Arial, sans-serif";
      ctx.fillText(
        `${formatArmenianDate(pass.event.event_date)} • ${formatArmenianTime(pass.event.event_date)}`,
        width / 2,
        infoY
      );

      infoY += 46;
      ctx.fillStyle = "#B8BECB";
      ctx.font = "500 26px 'Noto Sans Armenian', Arial, sans-serif";
      const locLines = wrapCanvasText(
        ctx,
        pass.event.location_name,
        width - 140
      );
      for (const line of locLines.slice(0, 2)) {
        ctx.fillText(line, width / 2, infoY);
        infoY += 36;
      }

      ctx.fillStyle = "#E6B768";
      ctx.font = "600 22px 'Noto Sans Armenian', Arial, sans-serif";
      ctx.fillText(
        "Հաստատված է HEXORA-ի կողմից • Ստեղծված է Հայաստանում",
        width / 2,
        height - 54
      );

      const pngUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = pngUrl;
      link.download = `hexora-pass-${item.order_code}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setSavingCode(null);
    }
  }

  function buildIndividualPassUrl(item: PublicPassItem): string {
    return `${clientOrigin}/p/${item.pass_code}?single=1`;
  }

  function buildShareText(item: PublicPassItem): string {
    const url = buildIndividualPassUrl(item);
    return `Ձեր անհատական QR անցագիրը՝ «${pass.event.title}» (${item.guest_name})\n📅 ${formatArmenianDate(pass.event.event_date)}, ${formatArmenianTime(pass.event.event_date)}\n📍 ${pass.event.location_name}\n\nԲացեք մուտքի մոտ ցուցադրելու համար՝\n${url}`;
  }

  async function handleShareGuestPass(item: PublicPassItem) {
    const url = buildIndividualPassUrl(item);
    const text = buildShareText(item);

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${pass.event.title} — ${item.guest_name}`,
          text,
          url,
        });
        return;
      } catch {
        // Օգտատերը չեղարկեց կամ անցնում ենք պատճենման
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setSharedCode(item.pass_code);
      setTimeout(() => setSharedCode(null), 2600);
    } catch {
      // fallback
    }
  }

  return (
    <div className="relative min-h-screen bg-[#08090D] px-4 py-6 sm:py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[440px] -z-10"
        style={{
          background:
            "radial-gradient(ellipse 75% 58% at 50% 0%, rgba(219, 163, 84, 0.09) 0%, transparent 100%)",
        }}
      />
      <div className="mx-auto max-w-lg space-y-6">
        {/* Հստակ, պարզ ուղեցույց՝ անցագիրը պահելու համար */}
        {hasMultiplePasses ? (
          <div className="obsidian-glass rounded-3xl p-5 text-center space-y-2.5 animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/40 bg-[#10B981]/14 px-4 py-1 text-[14.5px] font-bold text-[#6EE7B7]">
              <CheckCircle2 className="h-4.5 w-4.5 text-[#34D399]" />
              <span>
                Պատրաստ է • {visiblePasses.length} հյուրի անցագրերը
              </span>
            </span>
            <p className="text-[16.5px] leading-relaxed text-[#C5CBD8]">
              Ամեն հյուր ունի իր QR անցագիրը։ Սեղմեք «Պահպանել» կամ ուղարկեք
              Ձեր հետ եկողներին, որպեսզի մուտքի մոտ արագ ցույց տաք։
            </p>
          </div>
        ) : (
          <div className="obsidian-glass rounded-3xl px-5 py-4 text-center space-y-1.5 animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/40 bg-[#10B981]/14 px-4 py-1 text-[14.5px] font-bold text-[#6EE7B7]">
              <CheckCircle2 className="h-4.5 w-4.5 text-[#34D399]" />
              <span>Պատրաստ է • Ձեր QR անցագիրը</span>
            </span>
            <p className="text-[15.5px] text-[#C5CBD8]">
              Սեղմեք «Պահպանել», որպեսզի մուտքի մոտ հեշտությամբ ցույց տաք
              հեռախոսից։
            </p>
          </div>
        )}

        {/* Յուրաքանչյուր հյուրի առանձին մուգ օբսիդիանային ապակե QR անցագրի քարտը */}
        {visiblePasses.map((item) => {
          const statusInfo = getStatusInfo(item, nowMs);
          const StatusIcon = statusInfo.icon;
          const qrDataUrl = qrMap[item.pass_code] || "";

          return (
            <article
              key={item.id}
              className="obsidian-glass relative overflow-hidden rounded-[28px] p-6 sm:p-8 animate-fade-up"
            >
              <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#E8BA6B]/85 to-transparent" />

              {/* Վերին պիտակ և կարգավիճակ */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <span className="rounded-full border border-[#DBA354]/35 bg-[#DBA354]/10 px-3.5 py-1 text-[14px] font-bold tracking-wide text-[#F1CD8B]">
                  {item.group_size > 1
                    ? `Հյուր ${item.guest_index} / ${item.group_size}`
                    : "Ձեր անցագիրը"}
                </span>
                <span
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[14.5px] font-bold ${statusInfo.bg} ${statusInfo.text}`}
                >
                  <StatusIcon className="h-4 w-4 shrink-0" />
                  <span>{statusInfo.label}</span>
                </span>
              </div>

              {/* Միջոցառման վերնագիր */}
              <h1 className="font-serif-armenian mt-5 text-center text-[27px] font-bold leading-snug text-[#FAF6EE] sm:text-[32px]">
                {pass.event.title}
              </h1>

              {/* Կենտրոնում մեծ QR կոդ՝ տաք փղոսկրագույն շրջանակված դաշտում՝ ակնթարթային սկանի համար */}
              <div className="mt-6 flex flex-col items-center">
                <div className="rounded-3xl border border-[#E8BA6B]/55 bg-[#F6F1E7] p-4 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.75)]">
                  {qrDataUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={qrDataUrl}
                      alt={`QR անցագիր ${item.pass_code}`}
                      className={`h-56 w-56 rounded-xl sm:h-64 sm:w-64 ${
                        item.pass_status === "used" ||
                        item.payment_status === "rejected"
                          ? "opacity-40 grayscale"
                          : ""
                      }`}
                    />
                  ) : (
                    <div className="flex h-56 w-56 items-center justify-center text-[16px] text-[#6B7280]">
                      Պատրաստվում է...
                    </div>
                  )}
                </div>

                <p className="mt-4 text-[22px] font-extrabold tracking-wider text-[#FAF6EE]">
                  #{item.order_code}
                </p>
                <p className="mt-1 text-[15px] font-medium text-[#B8BECB]">
                  Ցույց տվեք այս QR կոդը մուտքի մոտ
                </p>
              </div>

              {/* Սպասման ծանուցում */}
              {item.pass_status === "pending" &&
                item.payment_status === "pending" && (
                  <div className="mt-5 rounded-2xl border border-[#DBA354]/40 bg-[#DBA354]/12 p-4 text-center">
                    <p className="text-[17px] font-bold text-[#F3D192]">
                      Ձեր վճարումը ստուգվում է կազմակերպչի կողմից
                    </p>
                    <p className="mt-1 text-[15px] text-[#C5CBD8]">
                      Հաստատվելուն պես անցագիրն ավտոմատ կդառնա կանաչ՝ «Ակտիվ
                      անցագիր»։
                    </p>
                  </div>
                )}

              {/* Տոմսային նուրբ բաժանարար գիծ */}
              <div className="my-6 border-t border-dashed border-[#DBA354]/28" />

              {/* Հյուրի և սեղանի տվյալներ (ԱՌԱՆՑ հեռախոսահամարի) */}
              <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0B0D14]/82 p-5">
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[#98A0B3]">
                      Հյուր
                    </p>
                    <p className="mt-0.5 text-[21px] font-bold text-[#FAF6EE] break-words">
                      {item.guest_name}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[14px] font-medium text-[#98A0B3]">
                      Մուտք
                    </p>
                    <p className="mt-0.5 flex items-center justify-end gap-1.5 text-[20px] font-extrabold text-[#FAF6EE]">
                      <Users className="h-5 w-5 text-[#DBA354]" />
                      <span>1 հյուր</span>
                    </p>
                  </div>
                </div>

                {/* Մուտքի նստեցման մասին նուրբ տեղեկացում (սեղան/աթոռը չի ցուցադրվում հյուրի QR էջում) */}
                <div className="rounded-2xl border border-[#DBA354]/28 bg-[#DBA354]/[0.07] px-4 py-3 text-center">
                  <p className="text-[14.5px] font-medium leading-relaxed text-[#E6D4B3]">
                    Ձեր սեղանի և աթոռի համարը կհաղորդվի մուտքի մոտ՝ QR-ը
                    սկանավորելիս
                  </p>
                </div>

                {/* Օր/ժամ և վայր */}
                <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5">
                    <Calendar className="mt-1 h-5 w-5 shrink-0 text-[#DBA354]" />
                    <div>
                      <p className="text-[14px] text-[#98A0B3]">Օր և ժամ</p>
                      <p className="text-[17px] font-bold text-[#FAF6EE]">
                        {formatArmenianDate(pass.event.event_date)}
                      </p>
                      <p className="text-[24px] font-extrabold text-[#ECC074]">
                        {item.slot_label ||
                          formatArmenianTime(pass.event.event_date)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 border-t border-white/[0.08] pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                    <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#DBA354]" />
                    <div className="min-w-0">
                      <p className="text-[14px] text-[#98A0B3]">Վայր</p>
                      <p className="text-[17px] font-bold text-[#FAF6EE] break-words">
                        {pass.event.location_name}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Յուրաքանչյուր անցագրի «Պահպանել» և «Ուղարկել հյուրին» կոճակները */}
              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={() => handleDownloadPng(item)}
                  disabled={!qrDataUrl || savingCode === item.pass_code}
                  className="btn-brand flex min-h-[60px] w-full items-center justify-center gap-2.5 px-5 text-[19px] cursor-pointer"
                >
                  <Download className="h-6 w-6 shrink-0" />
                  <span>
                    {savingCode === item.pass_code
                      ? "Պահպանվում է..."
                      : "Պահպանել հեռախոսում"}
                  </span>
                </button>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleShareGuestPass(item)}
                    className="btn-secondary-dark inline-flex items-center justify-center gap-2 px-4 text-[16px] cursor-pointer"
                  >
                    {sharedCode === item.pass_code ? (
                      <>
                        <Check className="h-5 w-5 text-[#34D399]" />
                        <span>Հղումը պատճենված է</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-5 w-5 text-[#E8BA6B]" />
                        <span>Ուղարկել հյուրին</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(buildShareText(item))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-[#10B981]/45 bg-[#10B981]/18 px-4 text-[16px] font-bold text-[#6EE7B7] transition hover:border-[#10B981] hover:bg-[#10B981]/28"
                  >
                    <MessageCircle className="h-5 w-5" />
                    <span>WhatsApp-ով</span>
                  </a>
                </div>
              </div>

              {/* Պաշտպանիչ կնիք անցագրի ներքևում */}
              <div className="mt-6 border-t border-[#DBA354]/22 pt-4 text-center space-y-2">
                <ArmenianOrnament color="#DBA354" />
                <p className="inline-flex items-center justify-center gap-1.5 text-[14px] font-semibold text-[#E6B768]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#DBA354]" />
                  <span>Հաստատված է HEXORA-ի կողմից • Ստեղծված է Հայաստանում</span>
                </p>
              </div>
            </article>
          );
        })}

        {/* Քարտեզի ընդհանուր կոճակներ */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <a
            href={buildGoogleMapsUrl(
              pass.event.location_name,
              pass.event.map_url
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary-dark inline-flex items-center justify-center gap-2 px-5 text-[17px]"
          >
            <Navigation className="h-5 w-5 text-[#E8BA6B]" />
            <span>Բացել քարտեզը</span>
          </a>

          <a
            href={buildYandexMapsUrl(pass.event.location_name)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary-dark inline-flex items-center justify-center gap-2 px-5 text-[17px]"
          >
            <MapPin className="h-5 w-5 text-[#B8BECB]" />
            <span>Yandex քարտեզ</span>
          </a>
        </div>

        {singleOnly && (pass.sibling_passes?.length || 1) > 1 && (
          <div className="text-center">
            <Link
              href={`/p/${pass.pass_code}`}
              className="text-[16px] font-medium text-[#ECC074] hover:underline"
            >
              Տեսնել պատվերի բոլոր {pass.sibling_passes.length} անցագրերը
            </Link>
          </div>
        )}

        {/* Հյուրի անձնական պրոֆիլ և տվյալների խմբագրում */}
        <div className="flex justify-center">
          <Link
            href="/profile"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#DBA354]/35 bg-[#DBA354]/10 px-5 text-[15.5px] font-bold text-[#F3D192] transition hover:border-[#E8BA6B] hover:bg-[#DBA354]/18"
          >
            <Users className="h-4.5 w-4.5 text-[#E8BA6B]" />
            <span>Իմ պրոֆիլը • բոլոր անցագրերը և խմբագրում</span>
          </Link>
        </div>

        {/* Viral Loop — Հյուրից → Կազմակերպիչ */}
        <section className="obsidian-glass relative overflow-hidden rounded-[26px] border-[#DBA354]/35 p-6 text-center space-y-3.5 animate-fade-up">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#E8BA6B]/80 to-transparent" />
          <div className="inline-flex items-center gap-2 rounded-full border border-[#DBA354]/35 bg-[#DBA354]/12 px-3.5 py-1 text-[13.5px] font-semibold text-[#F3D192]">
            <Sparkles className="h-4 w-4 text-[#E8BA6B]" />
            <span>HEXORA PORTAL</span>
          </div>
          <h2 className="font-serif-armenian text-[22px] font-bold text-[#FAF6EE]">
            Պլանավորո՞ւմ եք Ձեր միջոցառումը կամ տոնը
          </h2>
          <p className="text-[15.5px] leading-relaxed text-[#B8BECB]">
            Ստեղծեք գեղեցիկ հրավիրատոմս կամ անվանական QR անցագրեր 2 րոպեում՝
            առանց բարդ քայլերի։
          </p>
          <Link
            href="/organizer?create=invitation"
            className="btn-brand inline-flex min-h-[54px] w-full items-center justify-center gap-2 px-6 text-[17px]"
          >
            <span>Ստեղծիր քո միջոցառումը Hexora-ով</span>
            <ArrowRight className="h-5 w-5 shrink-0" />
          </Link>
        </section>

        <HexoraSignatureBar compact />
      </div>
    </div>
  );
}
