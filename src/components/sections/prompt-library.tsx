"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  STYLE_RECIPES,
  PROMPT_USES,
  buildStylePrompt,
  searchStyles,
  type StyleRecipe,
  type PromptUse,
} from "@/lib/sections/styles";
import type { Section } from "@/lib/sections/registry";
import { assetPath } from "@/lib/site";
import { useI18n } from "@/components/i18n/provider";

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

export default function PromptLibrary({
  section,
  onUse,
  onSave,
  onPick,
  useFor,
}: {
  section: Section;
  onUse: (style: StyleRecipe, use: PromptUse, prompt: string) => void;
  onSave: (text: string) => Promise<void>;
  /** Choosing a card writes that step's text into the field. The recipe stays open. */
  onPick?: (style: StyleRecipe, use: PromptUse, prompt: string) => void;
  /** The step the screen is on. The four texts stay available inside the recipe. */
  useFor?: PromptUse;
}) {
  const { t } = useI18n();
  const [query, setQuery] = useState(""),
    [family, setFamily] = useState("Toutes"),
    [limit, setLimit] = useState(12);
  const [selected, setSelected] = useState<StyleRecipe | null>(null),
    [use, setUse] = useState<PromptUse>(useFor ?? "shoot");
  const [setting, setSetting] = useState("");
  const [subject, setSubject] = useState(
    "a courier wearing a patched work jacket, carrying a sealed metal case",
  );
  const [message, setMessage] = useState("");
  const [baseScene, setBaseScene] = useState(false);
  useEffect(() => {
    setSelected(null);
    setFamily("Toutes");
    setQuery("");
    setLimit(12);
    setBaseScene(false);
  }, [section]);
  useEffect(() => {
    if (useFor) setUse(useFor);
  }, [useFor]);
  const label = (kind: PromptUse) =>
    kind === "motion" ? t("shell.promptMotion")
    : kind === "cast" ? t("nav.character")
    : kind === "set" ? t("nav.scene")
    : t("nav.take");
  const families = useMemo(
    () => [
      "Toutes",
      ...new Set(
        STYLE_RECIPES.filter((s) => s.section === section).map((s) => s.family),
      ),
    ],
    [section],
  );
  const results = searchStyles(section, query, family);
  const prompt = selected
    ? buildStylePrompt(selected, use, subject, setting)
    : "";
  const universe = t(section === "anime" ? "shell.anime" : "shell.cinema");
  return (
    <section className="ps-library" aria-label={t("shell.promptotheque")}>
      <div className="ps-library-search">
        <label>
          {t("shell.promptSearch")}
          <input
            type="search"
            placeholder={t("shell.promptSearchPh")}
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
            {families.map((f) => (
              <option key={f} value={f}>{f === "Toutes" ? t("shell.promptAll") : f}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="ps-section-title">
        <h2>
          {t(results.length === 1 ? "shell.promptCountOne" : "shell.promptCount", { n: String(results.length) })}
        </h2>
        <span>{(Object.keys(PROMPT_USES) as PromptUse[]).map(label).join(" · ")}</span>
      </div>
      <div className="ps-style-grid">
        {results.slice(0, limit).map((style, index) => (
          <button
            key={style.id}
            className={`ps-style-card ${selected?.id === style.id ? "selected" : ""}`}
            onClick={() => {
              setSelected(style);
              setSetting(style.setting);
              setMessage("");
              setBaseScene(false);
              onPick?.(style, use, buildStylePrompt(style, use, subject, style.setting));
            }}
            aria-pressed={selected?.id === style.id}
          >
            <img className="ps-style-shot" src={assetPath(`/promptotheque/web/${style.id}.webp`)} alt="" width={640} height={360} loading="lazy" decoding="async" onError={event => { event.currentTarget.hidden = true; }} />
            <div className="ps-style-index">
              <span>{style.family}</span>
              <small>{String(index + 1).padStart(2, "0")}</small>
            </div>
            <h3>{style.title}</h3>
            <p>{style.references[0]}</p>
            <div className="ps-style-bottom">
              <span>{t("shell.promptExplore")}</span>
              <span>→</span>
            </div>
          </button>
        ))}
      </div>
      {!results.length && (
        <p className="ps-note">
          {t("shell.promptEmpty", { section: universe })}
        </p>
      )}
      {results.length > limit && (
        <button className="ps-more" onClick={() => setLimit((n) => n + 12)}>
          {t("shell.promptMore", { n: String(Math.min(12, results.length - limit)) })}
        </button>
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
          <div className="ps-recipe-uses">
            {(Object.keys(PROMPT_USES) as PromptUse[]).map((u) => (
              <button
                key={u}
                onClick={() => setUse(u)}
                aria-pressed={use === u}
              >
                {label(u)}
              </button>
            ))}
          </div>
          {use !== "set" && use !== "motion" && (
            <label>
              {t("shell.promptSubject")}
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </label>
          )}
          {(use === "set" || use === "shoot") && (
            <label>
              {t("shell.promptPlace")}
              <input
                value={setting}
                onChange={(e) => setSetting(e.target.value)}
              />
            </label>
          )}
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
            <button
              onClick={() =>
                void onSave(`${selected.title}\n\n${prompt}`)
                  .then(() =>
                    setMessage(t("shell.promptBibleDone")),
                  )
                  .catch((e) => setMessage(e.message))
              }
            >
              {t("shell.promptBible")}
            </button>
            <button
              className="ps-primary"
              onClick={() => onUse(selected, use, prompt)}
            >
              {t("shell.promptUseIn", { step: label(use) })}
            </button>
          </div>
          {message && <p role="status">{message}</p>}
        </RecipeDialog>
      )}
      <p className="ps-editor-note">
        {t("shell.promptNote")}
      </p>
    </section>
  );
}
