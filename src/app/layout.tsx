import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, Inter, Noto_Sans_Lao } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";
import "./glass.css"; // forest + frosted-glass theme (same as Yorsys Desktop / POS)

// Same font stack as the prototype
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500", "600"] });
const notoLao = Noto_Sans_Lao({ variable: "--font-lao", subsets: ["lao", "latin"] });

export const metadata: Metadata = {
  title: "Yorsys",
  description: "Yorsys — group operations: POS, PMS, Accounting, HR",
  appleWebApp: { capable: true, title: "Yorsys", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0c1e16" };

const THEME_BOOT = `try{var m=localStorage.getItem("yorsys.theme");if(m!=="day"&&m!=="night"){var h=new Date().getHours();m=h>=6&&h<18?"day":"night"}document.documentElement.dataset.theme=m}catch(e){document.documentElement.dataset.theme="day"}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${fraunces.variable} ${plexMono.variable} ${notoLao.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* day or night sky before the first paint: the saved choice, else by the clock (06:00–18:00 = day) */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
