import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// imaginea care apare cand cineva da share la link: o captura din joc, titlul si regula
export const alt = "SEEK & HIDE: hide-and-seek horror in your browser";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const photo = await readFile(join(process.cwd(), "public/site/loc-acasa.jpg"));
  const src = `data:image/jpeg;base64,${photo.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ position: "relative", display: "flex", width: "100%", height: "100%", background: "#0a0a0a" }}>
        {/* captura mutata spre dreapta, ca Paznicul sa stea langa text, nu sub el */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" width={1010} height={630} style={{ position: "absolute", top: 0, left: 470, objectFit: "cover", opacity: 0.8 }} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            background: "linear-gradient(90deg, rgba(10,10,10,0.95) 0%, rgba(10,10,10,0.7) 55%, rgba(10,10,10,0.2) 100%)",
          }}
        />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 80px", gap: 22 }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 8, color: "#ffb347", textTransform: "uppercase" }}>
            Hide-and-seek horror · 1 vs 3
          </div>
          <div style={{ display: "flex", fontSize: 128, fontWeight: 800, letterSpacing: 4, color: "#ebe6da", lineHeight: 1 }}>
            SEEK<span style={{ color: "#dc2626", margin: "0 18px" }}>&amp;</span>HIDE
          </div>
          <div style={{ display: "flex", fontSize: 34, color: "rgba(235,230,218,0.8)", maxWidth: 760, lineHeight: 1.3 }}>
            One of you hunts with a lantern. Three of you hide. If he finds you, you disappear.
          </div>
          <div style={{ display: "flex", marginTop: 12, fontSize: 20, letterSpacing: 6, color: "rgba(235,230,218,0.5)", textTransform: "uppercase" }}>
            Free · In your browser · No download
          </div>
        </div>
      </div>
    ),
    size,
  );
}
