import fs from "fs";
import path from "path";
import { ImageResponse } from "next/og";
import { getEventBySlug } from "@/lib/db/repository";
import { formatArmenianDate, formatArmenianTime } from "@/lib/format";
import { getEventTheme } from "@/lib/themes";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function loadArmenianFont(): Buffer {
  return fs.readFileSync(
    path.join(process.cwd(), "src/assets/fonts/armenian-og.ttf")
  );
}

export default async function EventOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  const fontData = loadArmenianFont();

  const theme = getEventTheme(event?.theme_preset);
  const title = event?.title || "HEXORA PORTAL";
  const dateLine = event
    ? `${formatArmenianDate(event.event_date)} • ${formatArmenianTime(event.event_date)}`
    : "Թվային հրավիրատոմս և QR անցագիր";
  const locationLine = event?.location_name || "";
  const modeBadge =
    event?.mode === "ticket_slot"
      ? "Միջոցառման ամրագրում"
      : "Տոնական հրավիրատոմս";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.ogBg,
          padding: "36px",
          fontFamily: "HexoraArmenian",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: theme.ogCardBg,
            border: `3px solid ${theme.ogBorder}`,
            borderRadius: "32px",
            padding: "48px 60px",
          }}
        >
          {/* Վերին պիտակներ */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                padding: "10px 24px",
                borderRadius: "999px",
                border: `2px solid ${theme.ogBorder}`,
                color: theme.ogAccent,
                fontSize: "24px",
              }}
            >
              {modeBadge}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "24px",
                color: theme.ogMuted,
                letterSpacing: "2px",
              }}
            >
              HEXORA PORTAL
            </div>
          </div>

          {/* Միջոցառման վերնագիր */}
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div
              style={{
                display: "flex",
                fontSize: title.length > 34 ? "50px" : "60px",
                lineHeight: 1.2,
                color: theme.ogInk,
              }}
            >
              {title}
            </div>

            <div
              style={{
                display: "flex",
                fontSize: "30px",
                color: theme.ogAccent,
              }}
            >
              {dateLine}
            </div>

            {locationLine ? (
              <div
                style={{
                  display: "flex",
                  fontSize: "26px",
                  color: theme.ogMuted,
                }}
              >
                {locationLine}
              </div>
            ) : null}
          </div>

          {/* Ստորին կոչ */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: "19px",
                color: theme.ogAccent,
              }}
            >
              HEXORA PORTAL — Հրավեր ու անցագիր • Ստեղծված է HEXORA-ի կողմից • Հայաստան
            </div>
            <div
              style={{
                display: "flex",
                padding: "14px 30px",
                borderRadius: "16px",
                background:
                  "linear-gradient(135deg, #F3D192 0%, #DBA354 55%, #C08430 100%)",
                color: "#090A0E",
                fontSize: "24px",
              }}
            >
              Բացել և ստանալ QR անցագիր
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: "HexoraArmenian",
          data: fontData,
          style: "normal",
          weight: 700,
        },
      ],
    }
  );
}
