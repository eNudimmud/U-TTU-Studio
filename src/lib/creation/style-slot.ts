// The bar keeps the visitor's sentence and a style treatment in two slots.
// Applying a style never replaces the sentence.

export const BARRE_STYLE_KEY = "u-ttu-barre-style";

/** User sentence first. A style is appended, and an empty side is left out. */
export function composeCreation(user: string, style: string): string {
  const subject = user.trim();
  const look = style.trim();
  if (!look || subject.includes(look)) return subject;
  if (!subject) return look;
  return `${subject}\n\n${look}`;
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
