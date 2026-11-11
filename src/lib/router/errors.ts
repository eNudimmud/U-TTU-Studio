// Router HTTP failures the studio can say in one sentence. French source lines;
// phrase.ts maps them. No provider body, no prompt, no key.

export const FILE_TOO_LARGE = "Ce fichier est trop lourd pour un envoi par crédits. Rien n’a été envoyé.";
/** 403 not_enabled: the model is not on Router. This is not a signed-out session. */
export const NOT_ENABLED_MESSAGE = "Ce modèle n’est pas encore au routeur. Rien n’a été envoyé.";
/** The provider refused the picture or the prompt. Nothing was charged. */
export const CONTENT_POLICY_MESSAGE = "Le fournisseur a refusé ce contenu.";

/** A short provider code from the header or a JSON body. Empty when none was sent. */
export function providerType(payload: unknown, header = ""): string {
  if (header.trim()) return header.trim().toLowerCase();
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return "";
  const row = payload as Record<string, unknown>;
  const nested = row.error && typeof row.error === "object" && !Array.isArray(row.error)
    ? row.error as Record<string, unknown> : null;
  const candidate = row.error_type ?? row.code ?? nested?.type ?? nested?.code;
  return typeof candidate === "string" ? candidate.trim().toLowerCase() : "";
}

export async function readErrorType(response: Response): Promise<string> {
  const header = response.headers.get("x-comfy-error-type") ?? "";
  if (header.trim()) return providerType(null, header);
  try {
    return providerType(await response.clone().json());
  } catch {
    return "";
  }
}

/** A failure the studio names itself. Null leaves the caller’s other status map in charge. */
export function routerHttpFailure(status: number, errorType: string): { code: "invalid"; message: string } | null {
  const type = errorType.trim().toLowerCase();
  if (status === 413 || type === "payload_too_large" || type === "function_payload_too_large") {
    return { code: "invalid", message: FILE_TOO_LARGE };
  }
  if (type === "not_enabled") return { code: "invalid", message: NOT_ENABLED_MESSAGE };
  if (type === "content_policy_violation") return { code: "invalid", message: CONTENT_POLICY_MESSAGE };
  return null;
}
