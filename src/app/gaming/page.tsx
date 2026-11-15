import type { Metadata } from "next";
import { GamingPage } from "@/components/gaming/gaming-page";

export const metadata: Metadata = {
  title: "Gaming · U*TTU Studio",
  description: "Sprite sheets, turnarounds, multiview meshes and tileable materials. Credits tools come first.",
};

export default function Page() {
  return <GamingPage />;
}
