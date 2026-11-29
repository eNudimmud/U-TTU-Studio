// The volume step asks a text client for the scene JSON and nothing else.
// The studio's live Router chat is a different route and stays untouched.
// This call would be billed on the visitor's own account, and this step has
// no measured credit figure of its own, so the live call stays off.
// Tests hand the model output in through the stub header. Nothing is fetched.

/** Raw model text. Empty when the live call is off and no stub was provided. */
export function volumeModelText(request: Request): string {
  const key = "VOLUMES_TEXT_STUB";
  if (process.env[key] !== "1") return "";
  const raw = request.headers.get("x-volume-fixture") ?? "";
  if (!raw) return "";
  // Headers are Latin-1. The fixture travels as base64 so accents survive.
  try {
    return Buffer.from(raw, "base64").toString("utf8");
  } catch {
    return "";
  }
}
