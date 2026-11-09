"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  STYLE_RECIPES,
  PROMPT_USES,
  searchStyles,
  styleInstruction,
  type StyleRecipe,
  type PromptUse,
} from "@/lib/sections/styles";
import type { Section } from "@/lib/sections/registry";
import { FRAMING_FAMILIES, framingCameraLine, framingInstruction, isFramingFamily, searchFraming, type FramingCard, type FramingFamily, type FramingUse } from "@/lib/sections/framing";
import { assetPath } from "@/lib/site";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { FramingDetail, FramingShot } from "@/components/framing/framing-parts";

const ALL = "all";
type Shelf = "framing" | "styles";

function RecipeDialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="ps-recipe"
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      {children}
    </dialog>
  );
}

export type LibraryPick = "framing" | "style";

/**
 * target "steps": the legacy studio, where a card goes to a step and to the bible.
 * target "bar": the in-studio sheet, where a card fills the camera or style slot of the bar.
 */
export default function PromptLibrary({
  section,
  onUse,
  onSave,
  target = "steps",
}: {
  section: Section;
  onUse: (card: { title: string }, use: PromptUse, prompt: string, kind: LibraryPick) => void;
  onSave?: (text: string) => Promise<void>;
  target?: "steps" | "bar";
}) {
  const bar = target === "bar";
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const [shelf, setShelf] = useState<Shelf>("framing");
  const [shot, setShot] = useState<FramingCard | null>(null);
  const [shotUse, setShotUse] = useState<FramingUse>("shoot");
  const [query, setQuery] = useState(""),
    [family, setFamily] = useState(ALL),
    [limit, setLimit] = useState(12);
  const [selected, setSelected] = useState<StyleRecipe | null>(null),
    [use, setUse] = useState<PromptUse>("shoot");
  const [message, setMessage] = useState("");
  const [baseScene, setBaseScene] = useState(false);
  useEffect(() => {
    setSelected(null);
    setShot(null);
    setFamily(ALL);
    setQuery("");
    setLimit(12);
    setBaseScene(false);
  }, [section]);
  const label = (kind: PromptUse) =>
    kind === "motion" ? t("shell.promptMotion")
    : kind === "cast" ? t("nav.character")
    : kind === "set" ? t("nav.scene")
    : t("nav.take");
  const families = useMemo(
    () => [
      ALL,
      ...new Set(
        STYLE_RECIPES.filter((s) => s.section === section).map((s) => s.family),
      ),
    ],
    [section],
  );
  const framing = shelf === "framing";
  const results = framing ? [] : searchStyles(section, query, family === ALL ? "Toutes" : family);
  const shots = framing ? searchFraming(query, isFramingFamily(family) ? family : ALL) : [];
  const count = framing ? shots.length : results.length;
  const prompt = selected ? styleInstruction(selected) : "";
  const universe = t(section === "anime" ? "shell.anime" : "shell.cinema");
  const pickShelf = (next: Shelf) => {
    setShelf(next);
    setFamily(ALL);
    setQuery("");
    setLimit(12);
    setSelected(null);
    setShot(null);
  };
  const shotLabel = (kind: FramingUse) => t(kind === "motion" ? "framing.useMotion" : "framing.usePlan");
  return (
    <section className="ps-library" aria-label={t("shell.promptotheque")} data-prompt-library-shelf={shelf}>
      <div className="ps-library-shelf fr-shelf" role="group" aria-label={t("framing.category")}>
        <button type="button" data-library-shelf="framing" aria-pressed={framing} onClick={() => pickShelf("framing")}>{t("framing.tab")}</button>
        <button type="button" data-library-shelf="styles" aria-pressed={!framing} onClick={() => pickShelf("styles")}>{t("framing.styles", { universe })}</button>
      </div>
      <div className="ps-library-search">
        <label>
          {t(framing ? "framing.search" : "shell.promptSearch")}
          <input
            type="search"
            placeholder={t(framing ? "framing.searchPh" : "shell.promptSearchPh")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(12);
            }}
          />
        </label>
        <label>
          {t("shell.promptFamily")}
          <select
            value={family}
            onChange={(e) => {
              setFamily(e.target.value);
              setLimit(12);
            }}
          >
            {framing
              ? [ALL, ...FRAMING_FAMILIES].map((f) => (
                <option key={f} value={f}>{f === ALL ? t("shell.promptAll") : t(`framing.family.${f as FramingFamily}`)}</option>
              ))
              : families.map((f) => (
                <option key={f} value={f}>{f === ALL ? t("shell.promptAll") : f}</option>
              ))}
          </select>
        </label>
      </div>
      <div className="ps-section-title">
        <h2>
          {t(framing ? (count === 1 ? "framing.countOne" : "framing.count") : (count === 1 ? "shell.promptCountOne" : "shell.promptCount"), { n: String(count) })}
        </h2>
        <span>{framing ? t("framing.uses") : bar ? t("shell.useInBar") : (Object.keys(PROMPT_USES) as PromptUse[]).map(label).join(" · ")}</span>
      </div>
      {framing && <div className="ps-style-grid" data-framing-grid="">
        {shots.slice(0, limit).map((card, index) => (
          <button
            key={card.id}
            type="button"
            className={`ps-style-card fr-hover ${shot?.id === card.id ? "selected" : ""}`}
            data-framing-card={card.id}
            onClick={() => { setShot(card); setShotUse(card.uses[0]); setMessage(""); }}
            aria-pressed={shot?.id === card.id}
          >
            <FramingShot card={card} />
            <div className="ps-style-index">
              <span>{t(`framing.family.${card.family}`)}</span>
              <small>{String(index + 1).padStart(2, "0")}</small>
            </div>
            <h3>{card.terms[locale]}</h3>
            <p>{t(`framing.def.${card.id}`)}</p>
            <div className="ps-style-bottom">
              <span>{t("framing.details")}</span>
              <span>→</span>
            </div>
          </button>
        ))}
      </div>}
      {!framing && <div className="ps-style-grid">
        {results.slice(0, limit).map((style, index) => (
          <button
            key={style.id}
            className={`ps-style-card ${selected?.id === style.id ? "selected" : ""}`}
            onClick={() => {
              setSelected(style);
              setMessage("");
              setBaseScene(false);
            }}
            aria-pressed={selected?.id === style.id}
          >
            <img className="ps-style-shot" src={assetPath(`/promptotheque/web/${style.id}.webp`)} alt="" width={640} height={360} loading="lazy" decoding="async" onError={event => { event.currentTarget.hidden = true; }} />
            <div className="ps-style-index">
              <span>{style.family}</span>
              <small>{String(index + 1).padStart(2, "0")}</small>
            </div>
            <h3>{style.title}</h3>
            <p>{style.family}</p>
            <div className="ps-style-bottom">
              <span>{t("shell.promptExplore")}</span>
              <span>→</span>
            </div>
          </button>
        ))}
      </div>}
      {!count && (
        <p className="ps-note">
          {framing ? t("framing.empty") : t("shell.promptEmpty", { section: universe })}
        </p>
      )}
      {count > limit && (
        <button className="ps-more" onClick={() => setLimit((n) => n + 12)}>
          {t("shell.promptMore", { n: String(Math.min(12, count - limit)) })}
        </button>
      )}
      {shot && (
        <FramingDetail card={shot} close={() => setShot(null)}>
          {(variant) => {
            const text = bar ? framingCameraLine(shot, variant ?? undefined) : framingInstruction(shot, variant ?? undefined);
            const title = variant ? variant.label[locale] : shot.terms[locale];
            return <>
              <div className="fr-actions fr-uses" role="group" aria-label={t("framing.uses")}>
                {shot.uses.map((u) => (
                  <button key={u} type="button" data-framing-use={u} aria-pressed={shotUse === u} onClick={() => setShotUse(u)}>
                    {shotLabel(u)}
                  </button>
                ))}
              </div>
              <div className="fr-actions">
                {onSave && <button type="button" onClick={() => void onSave(`${title}\n\n${text}`).then(() => setMessage(t("shell.promptBibleDone"))).catch((e) => setMessage(e.message))}>
                  {t("shell.promptBible")}
                </button>}
                <button type="button" className="fr-primary" data-framing-use-go="" onClick={() => onUse({ title }, shotUse, text, "framing")}>
                  {bar ? t("shell.useInBar") : t("shell.promptUseIn", { step: shotLabel(shotUse) })}
                </button>
              </div>
              {bar && <p className="fr-status" data-framing-bar-hint="">{t("framing.barHint")}</p>}
              {message && <p role="status" className="fr-status">{message}</p>}
            </>;
          }}
        </FramingDetail>
      )}
      {selected && (
        <RecipeDialog title={selected.title} close={() => setSelected(null)}>
          <div className="ps-dialog-head">
            <div>
              <p className="ps-eyebrow">
                {selected.family.toUpperCase()} · {universe}
              </p>
              <h2>{selected.title}</h2>
            </div>
            <button
              aria-label={t("shell.promptCloseRecipe")}
              onClick={() => setSelected(null)}
            >
              ×
            </button>
          </div>
          <p className="ps-recipe-refs">
            {t("shell.promptRefs")}:{" "}
            {[
              ...new Map(
                selected.references.map((r) => [r.toLocaleLowerCase(), r]),
              ).values(),
            ].join(" · ")}
          </p>
          <figure className="ps-shot-compare">
            <img src={assetPath(baseScene ? "/promptotheque/web/_base.webp" : `/promptotheque/web/${selected.id}.webp`)} alt="" width={1280} height={720} />
            <button type="button" aria-pressed={baseScene} onClick={() => setBaseScene(value => !value)}>{t("shell.promptCompare")}</button>
          </figure>
          {!bar && <div className="ps-recipe-uses">
            {(Object.keys(PROMPT_USES) as PromptUse[]).map((u) => (
              <button
                key={u}
                onClick={() => setUse(u)}
                aria-pressed={use === u}
              >
                {label(u)}
              </button>
            ))}
          </div>}
          <label>
            {t("shell.promptReady")}
            <textarea readOnly rows={10} value={prompt} />
          </label>
          <div className="ps-actions">
            <button
              onClick={() =>
                void navigator.clipboard
                  .writeText(prompt)
                  .then(() => setMessage(t("shell.promptCopied")))
                  .catch(() =>
                    setMessage(t("shell.promptCopyFail")),
                  )
              }
            >
              {t("shell.promptCopy")}
            </button>
            {onSave && <button
              onClick={() =>
                void onSave(`${selected.title}\n\n${prompt}`)
                  .then(() =>
                    setMessage(t("shell.promptBibleDone")),
                  )
                  .catch((e) => setMessage(e.message))
              }
            >
              {t("shell.promptBible")}
            </button>}
            <button
              className="ps-primary"
              data-style-use-go=""
              onClick={() => onUse(selected, bar ? "shoot" : use, prompt, "style")}
            >
              {bar ? t("shell.useInBar") : t("shell.promptUseIn", { step: label(use) })}
            </button>
          </div>
          {message && <p role="status">{message}</p>}
        </RecipeDialog>
      )}
      {(!bar || !framing) && <p className="ps-editor-note">
        {t("shell.promptNote")}
      </p>}
    </section>
  );
}
