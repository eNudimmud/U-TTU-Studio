// Comfy Cloud can answer 402 with a subscription code while the balance
// still shows credits. The visitor sentence is fixed: no provider body,
// no prompt, no key.

/** Codes that mean the Cloud subscription is off. The dotted form is the one the API sends. */
const SUBSCRIPTION_REQUIRED_TYPES = new Set([
  "subscription_required", "api.subscription_required",
  "payment_required", "api.payment_required",
]);

export function isSubscriptionRequiredType(raw: string): boolean {
  return SUBSCRIPTION_REQUIRED_TYPES.has(raw.trim().toLowerCase());
}

/** French source line. phrase.ts maps it. The wording stays identical in fail.ts and the screens. */
export const SUBSCRIPTION_REQUIRED_MESSAGE =
  "Ton abonnement Comfy Cloud est inactif, même si des crédits s\u2019affichent. Comfy refuse le rendu tant qu\u2019il n\u2019est pas réactivé.";

/** Anime and Cinema GPU workflows. One neutral line. No plan, no buy button, no standard-model fallback. */
export const UNIVERSE_SUBSCRIPTION_MESSAGE =
  "Cinéma et Anime utilisent des modèles GPU dédiés, réservés à un abonnement Comfy. Dans Outils, les modèles « Crédits seuls » fonctionnent avec des crédits seulement.";

/** 402 insufficient_credits: the balance is too low. A plan is not the cause. */
export const INSUFFICIENT_CREDITS_MESSAGE =
  "Tes crédits Comfy ne couvrent pas ce rendu. Ce n'est pas un abonnement : recharge le compte, puis réessaie.";
