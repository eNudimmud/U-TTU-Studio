"use client";

import { useI18n } from "@/components/i18n/provider";
import { COMFY_PRICING_URL } from "@/lib/render/connect";
import { SUBSCRIPTION_REQUIRED_MESSAGE } from "@/lib/render/subscription-required";

/** Opens Comfy's public pricing page. It does not call an API and does not send the key. */
export function LienAbonnement({ message }: { message: string }) {
  const { t } = useI18n();
  if (message !== SUBSCRIPTION_REQUIRED_MESSAGE) return null;
  return <> <a href={COMFY_PRICING_URL} target="_blank" rel="noopener noreferrer" data-comfy-reactivate="" onClick={event => event.stopPropagation()}>{t("runtimeSafe.reactivateSubscription")}</a></>;
}
