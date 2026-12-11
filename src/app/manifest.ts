import type { MetadataRoute } from "next";

/** Lets phones install Yorsys to the home screen (needed on iPhone for pop-up notifications). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Yorsys",
    short_name: "Yorsys",
    description: "Yorsys — group operations: POS, PMS, Accounting, HR",
    start_url: "/",
    display: "standalone",
    background_color: "#0b1a14",
    theme_color: "#1b3a34",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
