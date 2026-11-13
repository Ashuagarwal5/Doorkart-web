import { Suspense } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import { StoreProvider } from "@/components/store-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getCatalog } from "@/lib/store-api";
import { playStoreUrl } from "@/lib/site-config";
import { Splash } from "@/components/splash";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata = {
  title: {
    default: "DoorKart — Open the door to more.",
    template: "%s | DoorKart",
  },
  description:
    "Discover stationery, gifts, toys, sports, decoration and more at DoorKart. Thoughtful finds for your everyday.",
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  icons: {
    icon: [{ url: "/assets/favicon-64.png", type: "image/png", sizes: "64x64" }],
    shortcut: "/assets/favicon-64.png",
    apple: "/assets/favicon-64.png",
  },
  openGraph: {
    siteName: "DoorKart",
    type: "website",
    images: ["/assets/doorkart-logo.png"],
  },
};

async function StoreShell({ children }) {
  const { categories, shop } = await getCatalog();
  return (
    <>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter categories={categories} shop={shop} playUrl={playStoreUrl()} />
    </>
  );
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <head>
        <script
          defer
          src="https://cloud.umami.is/script.js"
          data-website-id="1c9d8c6a-5a53-4b5b-96dd-299e73f97098"
        ></script>
      </head>
      <body>
        <StoreProvider>
          <Suspense fallback={<Splash />}>
            <StoreShell>{children}</StoreShell>
          </Suspense>
        </StoreProvider>
      </body>
    </html>
  );
}
