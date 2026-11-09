// The bar keeps the visitor's sentence, a camera line and a style treatment in three slots.
// Applying a camera or a style never replaces the sentence.

export const BARRE_STYLE_KEY = "u-ttu-barre-style";
/** A camera line picked in the prompt library while no bar was on screen: { name, text, mode }. */
export const BARRE_CAMERA_KEY = "u-ttu-barre-camera";
/** The prompt library fills a slot of the bar on screen with this event. */
export const BARRE_SLOT_EVENT = "u-ttu-barre-slot";

export type BarreCamera = { name: string; text: string };
export type BarreSlot =
  | { slot: "camera"; name: string; text: string; mode: "image" | "video" }
  | { slot: "style"; name: string; text: string };

/** Accepts only a well-formed camera slot (from storage or an event). */
export function readCameraSlot(value: unknown): (BarreCamera & { mode: "image" | "video" }) | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (typeof v.text !== "string" || !v.text.trim() || typeof v.name !== "string") return null;
  return { name: v.name.slice(0, 80), text: v.text.slice(0, 1200), mode: v.mode === "video" ? "video" : "image" };
}

/** User sentence first, then the camera line, then the style. Empty or repeated parts are left out. */
export function composeCreation(user: string, style: string, camera = ""): string {
  const subject = user.trim();
  const extras = [camera, style].map(part => part.trim()).filter(part => part && !subject.includes(part));
  return [subject, ...extras].filter(Boolean).join("\n\n");
}

/** Glossary "Back" may return only to a studio page on this origin. */
export function safeStudioReturn(from: string | null): string {
  if (!from) return "/studio";
  let decoded = from;
  try { decoded = decodeURIComponent(from); } catch { return "/studio"; }
  if (!decoded.startsWith("/") || decoded.startsWith("//") || decoded.includes("\\") || decoded.includes("://")) return "/studio";
  const path = decoded.split(/[?#]/)[0];
  if (path !== "/studio" && path !== "/studio/legacy" && path !== "/mon-studio") return "/studio";
  return decoded;
}
