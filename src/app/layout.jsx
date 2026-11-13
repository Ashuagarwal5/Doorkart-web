import { Suspense } from "react";
import { Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import { StoreProvider } from "@/components/store-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getCatalog } from "@/lib/store-api";
import { playStoreUrl } from "@/lib/site-config";
import { Splash } from "@/components/splash";
import { CartDrawer } from "@/components/cart-drawer";
import { productImage } from "@/lib/format";
import "./globals.css";

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const viewport = { themeColor: "#05285f" };

export const metadata = {
  title: {
    default: "Doorkart — Little Things. Beautifully Found.",
    template: "%s | Doorkart",
  },
  description:
    "Discover stationery, gifts, toys, sports, decoration and more at DoorKart. Thoughtful finds for your everyday.",
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  icons: {
    icon: [{ url: "/assets/favicon-64.png", type: "image/png", sizes: "64x64" }],
    shortcut: "/assets/favicon-64.png",
    apple: "/assets/favicon-64.png",
  },
  alternates: { canonical: "./" },
  openGraph: {
    siteName: "Doorkart",
    type: "website",
    images: ["/assets/doorkart-logo.png"],
  },
};

async function StoreShell({ children }) {
  const { categories, shop, products } = await getCatalog();
  const menuProducts = products
    .filter((p) => p.images.some((i) => i.mediaType !== "VIDEO"))
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
    .slice(0, 3)
    .map((p) => ({ id: p.id, name: p.name, slug: p.slug, image: productImage(p), categoryName: p.category.name }));
  return (
    <>
      <SiteHeader categories={categories} menuProducts={menuProducts} hasNew={products.some((p) => p.isNew)} />
      <main id="main">{children}</main>
      <SiteFooter categories={categories} shop={shop} playUrl={playStoreUrl()} />
      <CartDrawer />
    </>
  );
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${instrument.variable}`}>
      <head>
        <script
          defer
          src="https://cloud.umami.is/script.js"
          data-website-id="1c9d8c6a-5a53-4b5b-96dd-299e73f97098"
        ></script>
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "Doorkart",
              url: process.env.SITE_URL || "http://localhost:3000",
              logo: `${process.env.SITE_URL || "http://localhost:3000"}/assets/doorkart-logo.png`,
            }).replace(/</g, "\u003c"),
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
