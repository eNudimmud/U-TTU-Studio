"use client";

import { useI18n } from "@/components/i18n/provider";
import {
  GLOSSARY_CATEGORIES,
  GLOSSARY_CATEGORY_LABEL,
  type GlossaryCategory,
} from "@/lib/sections/prompt-filters";

/** The three prompt-library filters, shared by /glossary and the in-studio sheet. */
export function LibraryCategoryTabs({
  value,
  onChange,
  className,
}: {
  value: GlossaryCategory;
  onChange: (next: GlossaryCategory) => void;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <div className={className} role="group" aria-label={t("framing.category")}>
      {GLOSSARY_CATEGORIES.map(id => (
        <button
          key={id}
          type="button"
          data-glossary-cat={id}
          data-library-shelf={id}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          {t(GLOSSARY_CATEGORY_LABEL[id])}
        </button>
      ))}
    </div>
  );
}
