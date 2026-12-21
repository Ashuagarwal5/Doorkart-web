import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DoorKart",
    short_name: "DoorKart",
    description: "Stationery, gifts, toys, sports, decoration and fragrances from your local DoorKart shop. Cash on Delivery.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b2147",
    icons: [
      { src: "/assets/logo-mark.png", sizes: "360x360", type: "image/png" },
      { src: "/assets/favicon-64.png", sizes: "64x64", type: "image/png" },
    ],
  };
}
