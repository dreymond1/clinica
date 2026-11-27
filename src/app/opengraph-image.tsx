import { ImageResponse } from "next/og";
import { dentistFullName, site } from "@/config/site";

export const alt = `${site.name} — consultório odontológico`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Imagem de compartilhamento (WhatsApp, Instagram, Facebook). Gerada a partir do config. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #FAFAF7 0%, #D5F5EE 100%)",
          color: "#0B2530",
          fontFamily: "serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 72, height: 72, borderRadius: 20, background: "#0F766E", display: "flex" }} />
          <div style={{ fontSize: 44 }}>{site.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 68, lineHeight: 1.1, maxWidth: 950 }}>Odontologia com cuidado e acolhimento</div>
          <div style={{ fontSize: 30, color: "#0F766E", fontFamily: "sans-serif" }}>
            {`${site.address.neighborhood}, ${site.address.city} · Agende sua avaliação`}
          </div>
        </div>
        <div style={{ fontSize: 24, fontFamily: "sans-serif", color: "#2C4651" }}>
          {`Responsável técnico: ${dentistFullName()} — ${site.dentist.cro}`}
        </div>
      </div>
    ),
    size,
  );
}
