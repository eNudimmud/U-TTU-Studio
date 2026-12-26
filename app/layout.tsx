import type { Metadata } from "next";
import localFont from "next/font/local";
import "./studio.css";

const geist = localFont({
  src: "../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  weight: "100 900", display: "swap",
});

export const metadata: Metadata = {
  title: "U*TTU Studio — Atelier de création",
  description: "Composer un plan, explorer la promptothèque et lancer une image depuis ton installation.",
  icons: { icon: "/brand/icon-v3-192.png" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><body className={geist.className}>{children}</body></html>;
}
