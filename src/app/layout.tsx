import { Suspense, type ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { StoreProvider } from "@/components/store-provider";
import { PathSync, SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getCatalog } from "@/lib/store-api";
import { playStoreUrl } from "@/lib/site-config";
import { CartDrawer } from "@/components/cart-drawer";
import { BagNotice } from "@/components/bag-notice";
import { ShopInfoProvider } from "@/components/shop-info";
import { SiteSchema } from "@/components/site-schema";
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
      { url: "/assets/favicon-64.png", type: "image/png", sizes: "64x64" },
    ],
    shortcut: "/assets/favicon-64.png",
    apple: "/assets/favicon-64.png",
  },
  alternates: { canonical: "./" },
  // The default share image is src/app/opengraph-image.tsx; product pages use their own photo.
  openGraph: { siteName: "DoorKart", type: "website", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
};

async function StoreShell({ children }: { children: ReactNode }) {
  const { categories, shop, products } = await getCatalog();
  return (
    <ShopInfoProvider shop={shop}>
      <SiteSchema shop={shop} />
      <SiteHeader
        categories={categories}
        shop={shop}
        hasNew={products.some((p) => p.isNew)}
        hasFeatured={products.some((p) => p.isFeatured)}
      />
      <main id="main">{children}</main>
      <SiteFooter categories={categories} shop={shop} playUrl={playStoreUrl()} />
      <CartDrawer />
      <BagNotice />
      {/* After the page content, so its Suspense reveal never holds back anything visible. */}
      <Suspense fallback={null}>
        <PathSync />
      </Suspense>
    </ShopInfoProvider>
  );
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-scroll-behavior: globals.css sets smooth scrolling for in-page links; with this attribute Next.js switches it
    // off during route changes, so a new page starts at the top at once instead of scrolling there (Next 16 default).
    <html lang="en" className={`${jakarta.variable} ${inter.variable}`} data-scroll-behavior="smooth">
      <body>
        {/* Privacy-friendly analytics (no cookies), loaded after the page is idle so it never delays it. */}
        <Script src="https://cloud.umami.is/script.js" data-website-id="1c9d8c6a-5a53-4b5b-96dd-299e73f97098" strategy="lazyOnload" />
        <StoreProvider>
          {/* The shell only reads the cached catalogue, so it is part of the prerendered HTML. No Suspense fallback
              here: a fallback would be sent first and the real header/footer revealed later by script. */}
          <StoreShell>{children}</StoreShell>
        </StoreProvider>
      </body>
    </html>
  );
}
