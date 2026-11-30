import fs from "fs";
import path from "path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "HEXORA PORTAL — Հրավիրիր սրտանց, կազմակերպիր անթերի";

function loadArmenianFont(): Buffer {
  return fs.readFileSync(
    path.join(process.cwd(), "src/assets/fonts/armenian-og.ttf")
  );
}

export default async function OpenGraphImage() {
  const fontData = loadArmenianFont();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#08090D",
          padding: "56px 68px",
          fontFamily: "HexoraArmenian",
          position: "relative",
        }}
      >
        {/* Ծիրանագույն-ոսկեգույն շրջանակ */}
        <div
          style={{
            position: "absolute",
            inset: "22px",
            border: "2px solid rgba(232, 155, 84, 0.55)",
            borderRadius: "28px",
            display: "flex",
          }}
        />

        {/* Վերին բրենդային պիտակ */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "54px",
                height: "54px",
                borderRadius: "14px",
                border: "2px solid #E89B54",
                backgroundColor: "#141826",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2.5L20 7.1V16.9L12 21.5L4 16.9V7.1L12 2.5Z"
                  stroke="#E89B54"
                  strokeWidth="2"
                />
                <path
                  d="M12 6.8L16.2 9.2V14.8L12 17.2L7.8 14.8V9.2L12 6.8Z"
                  fill="#DBA354"
                />
              </svg>
            </div>
            <div style={{ display: "flex", fontSize: "30px", color: "#FFFFFF" }}>
              HEXORA{" "}
              <span style={{ color: "#E89B54", marginLeft: "10px" }}>
                PORTAL
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 24px",
              borderRadius: "999px",
              border: "1.5px solid rgba(232, 155, 84, 0.6)",
              backgroundColor: "rgba(232, 155, 84, 0.14)",
              color: "#F5B971",
              fontSize: "22px",
            }}
          >
            Թվային հրավեր և QR անցագիր
          </div>
        </div>

        {/* Հիմնական կարգախոս */}
        <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "62px",
              lineHeight: 1.18,
              color: "#FFFFFF",
            }}
          >
            <span>Հրավիրիր սրտանց,</span>
            <span style={{ color: "#E89B54" }}>կազմակերպիր անթերի</span>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "28px",
              lineHeight: 1.45,
              color: "#CBD5E1",
              maxWidth: "960px",
            }}
          >
            Թվային հրավիրատոմսեր, միջոցառումների ամրագրում և անհատական QR
            անցագրեր՝ մեկ միասնական հարթակում
          </div>
        </div>

        {/* Ստորին գոտի */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", fontSize: "20px", color: "#E89B54" }}>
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
            Առանց գրանցման՝ 10 վայրկյանում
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
