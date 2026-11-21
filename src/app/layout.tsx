import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { LocaleProvider, SkipLink } from "@/components/i18n/provider";
import { preload } from "react-dom";
import { catalogHref, loadCatalog } from "@/lib/i18n/catalog";
import { NOMBRE_OUTILS } from "@/lib/outils/nombre";
import { htmlLang, type Locale } from "@/lib/i18n/config";
import { requestLocale } from "@/lib/i18n/server";
import { assetPath, siteOrigin, socialImage } from "@/lib/site";
import { HOP_CLEANUP_SCRIPT } from "@/lib/studio-origin";

/* Latin only: the four studio languages sit in that range. The variable files stay on disk; the page does not preload them ahead of the hero. */
const geist = localFont({
  src: "../../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-geist",
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
  fallback: ["system-ui", "Segoe UI", "sans-serif"],
});
const geistMono = localFont({
  src: "../../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-geist-mono",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
});

/* Instrument Serif (OFL, src/app/fonts/InstrumentSerif-OFL.txt): one display title per screen, never body text. */
const display = localFont({
  src: [
    { path: "./fonts/InstrumentSerif-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/InstrumentSerif-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

const ogLocale: Record<Locale, string> = { fr: "fr_CH", en: "en_GB", de: "de_DE", es: "es_ES" };

export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  const copy = (await loadCatalog(locale)).meta as { title: string; description: string };
  const description = copy.description.replace("{n}", String(NOMBRE_OUTILS));
  return {
    metadataBase: new URL(siteOrigin || "http://localhost:3000"),
    title: copy.title,
    description,
    applicationName: "U*TTU Studio",
    ...(siteOrigin ? { alternates: { canonical: `${siteOrigin}/` } } : {}),
    openGraph: {
      type: "website", locale: ogLocale[locale], siteName: "U*TTU Studio",
      title: copy.title, description,
      ...(siteOrigin ? { url: siteOrigin } : {}),
      images: [{ url: socialImage, width: 1200, height: 630, alt: copy.title }],
    },
    twitter: { card: "summary_large_image", title: copy.title, description, images: [socialImage] },
        appleWebApp: { capable: true, title: "U*TTU", statusBarStyle: "black-translucent" },
  };
}

export const viewport: Viewport = {
  themeColor: "#0F0F11",
  colorScheme: "dark",
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await requestLocale();
  // The browser reads its catalogue from a static file (components/i18n/provider.tsx): fetch it with the HTML.
  preload(catalogHref(locale), { as: "fetch", crossOrigin: "anonymous" });
  // suppressHydrationWarning: /studio's boot script marks <html> before React hydrates (studio-boot.ts).
  // React's dev profiler calls performance.measure with a server-component name and can
  // throw a negative timestamp in Chrome. The guard only swallows that exception.
  const measureGuard = `try{var __m=performance.measure.bind(performance);performance.measure=function(){try{return __m.apply(performance,arguments)}catch(e){if(!e||String(e.message||"").indexOf("negative time stamp")<0)throw e}}}catch(e){}`;
  return <html lang={htmlLang(locale)} className={`${geist.variable} ${geistMono.variable} ${display.variable}`} suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: measureGuard + HOP_CLEANUP_SCRIPT }} /></head>
    <body><LocaleProvider initial={locale}><SkipLink />{children}</LocaleProvider></body>
  </html>;
}
