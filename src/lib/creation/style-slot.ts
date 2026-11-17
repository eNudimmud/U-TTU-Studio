// Where the glossary's « Back » may return.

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
