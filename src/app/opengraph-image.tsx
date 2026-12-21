import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// The default picture shown when a DoorKart page is shared (WhatsApp, Facebook, search results).
// It uses the original logo artwork unchanged, on the brand blue.
export const alt = "DoorKart: stationery, gifts, toys and more, with Cash on Delivery";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const logo = await readFile(join(process.cwd(), "public/assets/doorkart-logo-horizontal.png"));
const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#0A4FC4", gap: 44 }}>
        <div style={{ display: "flex", background: "#ffffff", borderRadius: 28, padding: "36px 56px" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={760} height={144} alt="" />
        </div>
        <div style={{ display: "flex", color: "#ffffff", fontSize: 44, fontWeight: 700 }}>Stationery · Gifts · Toys · Decor · Fragrances</div>
        <div style={{ display: "flex", color: "#0B2147", background: "#FF6A13", borderRadius: 999, padding: "12px 32px", fontSize: 32, fontWeight: 700 }}>Cash on Delivery from your local shop</div>
      </div>
    ),
    { ...size },
  );
}
