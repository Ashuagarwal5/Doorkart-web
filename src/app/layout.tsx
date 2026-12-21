import { Suspense, type ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { StoreProvider } from "@/components/store-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getCatalog } from "@/lib/store-api";
import { playStoreUrl } from "@/lib/site-config";
import { Splash } from "@/components/splash";
import { CartDrawer } from "@/components/cart-drawer";
import { ShopInfoProvider } from "@/components/shop-info";
import "./globals.css";

// Headings: Plus Jakarta Sans 700/800. Body: Inter 400/500. Self-hosted by next/font.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const siteUrl = process.env.SITE_URL || "http://localhost:3000";

export const viewport: Viewport = { themeColor: "#0B2147" };

export const metadata: Metadata = {
  title: {
    default: "DoorKart — Little things that make life better",
    template: "%s | DoorKart",
  },
  description:
    "Discover stationery, gifts, toys, sports, decoration and fragrances at DoorKart, your local shop. Cash on Delivery available.",
  metadataBase: new URL(siteUrl),
  icons: {
    icon: [
      { url: "/assets/doorkart-mark.svg", type: "image/svg+xml" },
      { url: "/assets/favicon-64.png", type: "image/png", sizes: "64x64" },
    ],
    shortcut: "/assets/favicon-64.png",
    apple: "/assets/favicon-64.png",
  },
  alternates: { canonical: "./" },
  openGraph: {
    siteName: "DoorKart",
    type: "website",
    images: ["/assets/doorkart-logo.png"],
  },
};

async function StoreShell({ children }: { children: ReactNode }) {
  const { categories, shop, products } = await getCatalog();
  return (
    <ShopInfoProvider shop={shop}>
      <SiteHeader
        categories={categories}
        shop={shop}
        hasNew={products.some((p) => p.isNew)}
        hasFeatured={products.some((p) => p.isFeatured)}
      />
      <main id="main">{children}</main>
      <SiteFooter categories={categories} shop={shop} playUrl={playStoreUrl()} />
      <CartDrawer />
    </ShopInfoProvider>
  );
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${inter.variable}`}>
      <head>
        <script defer src="https://cloud.umami.is/script.js" data-website-id="1c9d8c6a-5a53-4b5b-96dd-299e73f97098"></script>
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "DoorKart",
              url: siteUrl,
              logo: `${siteUrl}/assets/doorkart-logo.png`,
            }).replace(/</g, "\\u003c"),
          }}
        />
        <StoreProvider>
          <Suspense fallback={<Splash />}>
            <StoreShell>{children}</StoreShell>
          </Suspense>
        </StoreProvider>
      </body>
    </html>
  );
}
