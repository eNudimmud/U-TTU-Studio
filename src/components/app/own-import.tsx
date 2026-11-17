"use client";

// Characters and Places on Tools: bring your own picture as a reusable character or place. It is stored
// exactly as the retired CAST and DÉCOR imports did (a cast card or a scene), so it shows in My studio and,
// once named, in the reference picker. No render, no credit, no link to StoryWeave.

import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/components/i18n/provider";
import { assetPath } from "@/lib/site";
import { useStudio } from "./studio-session";

export type OwnKind = "personnage" | "decor";

const THUMB: Record<OwnKind, string> = { personnage: "/exemples/cast-dj.webp", decor: "/exemples/decor-gare-640.webp" };
const LIBRARY: Record<OwnKind, string> = { personnage: "personnages", decor: "lieux" };

/** Words the Tools search matches for the two import cards, in every locale. */
export const OWN_IMPORT_WORDS = "importer import importieren importar upload hochladen subir photo foto image bild imagen";

export function OwnImportCard({ kind }: { kind: OwnKind }) {
  const { t } = useI18n();
  const { ready, importAssets, renameCast, renameDecor, cast, decor, media } = useStudio();
  const [done, setDone] = useState<{ id: string; name: string; saved: boolean } | null>(null);
  const [name, setName] = useState("");
  const title = t(`ownImport.${kind}`);

  async function pick(files: File[]) {
    if (!files.length) return;
    const items = await importAssets(files, kind);
    const first = items.find(item => item.kind === kind);
    if (!first) return;
    setDone({ id: first.id, name: first.name, saved: false });
    setName(first.name);
  }

  async function keep() {
    if (!done) return;
    const next = name.trim();
    if (next && next !== done.name) await (kind === "personnage" ? renameCast : renameDecor)(done.id, next);
    setDone({ ...done, name: next || done.name, saved: true });
  }

  const card = done ? (kind === "personnage" ? cast : decor).find(item => item.id === done.id) : undefined;
  const preview = card?.sheet ? media[card.sheet] : undefined;
  return <>
    <label className="u-outil-card u-own-import" data-own-import={kind} data-etat="pret" aria-disabled={!ready || undefined}>
      <span className="u-outil-thumb" aria-hidden="true"><img src={assetPath(THUMB[kind])} alt="" width={640} height={400} loading="lazy" /></span>
      <span className="u-tile-copy">
        <span className="u-outil-name">{title}</span>
        <span className="u-outil-meta"><span className="u-outil-model">{t("ownImport.model")}</span> <span className="u-outil-cost u-cost-est">{t("clair.montageMark")}</span></span>
      </span>
      <input className="sr-only" type="file" accept="image/*" multiple aria-label={title} disabled={!ready}
        onChange={event => { void pick([...(event.target.files ?? [])]); event.target.value = ""; }} />
    </label>
    {done && <NameDialog kind={kind} name={name} saved={done.saved} imported={done.name} preview={preview}
      onName={value => { setName(value); if (done.saved) setDone({ ...done, saved: false }); }}
      onKeep={() => void keep()} onClose={() => setDone(null)} />}
  </>;
}

function NameDialog({ kind, name, saved, imported, preview, onName, onKeep, onClose }: {
  kind: OwnKind; name: string; saved: boolean; imported: string; preview?: string;
  onName(value: string): void; onKeep(): void; onClose(): void;
}) {
  const { t } = useI18n();
  const titleId = useId();
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => { field.current?.focus(); field.current?.select(); }, []);
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);
  return <div className="u-confirm-layer">
    <form role="dialog" aria-modal="true" aria-labelledby={titleId} className="u-confirm u-own-name" data-own-name={kind} data-own-saved={saved ? "true" : "false"}
      onSubmit={event => { event.preventDefault(); onKeep(); }}>
      <h2 id={titleId}>{t("ownImport.title")}</h2>
      {preview && <img className="u-own-thumb" src={preview} alt="" />}
      <p role="status">{saved ? t("ownImport.saved", { name: imported }) : t("ownImport.lead", { name: imported })}</p>
      <label className="u-field">
        <span className="u-label">{t(kind === "personnage" ? "ownImport.personnageLabel" : "ownImport.decorLabel")}</span>
        <input ref={field} value={name} maxLength={40} autoComplete="off" data-own-name-field="" onChange={event => onName(event.target.value)} />
      </label>
      <span className="u-card-actions">
        {!saved && <button type="submit" className="u-primary" data-own-name-save="">{t("ownImport.save")}</button>}
        <a className="u-secondary" href={assetPath(`/mon-studio?type=${LIBRARY[kind]}`)} data-own-library="">{t("ownImport.open")}</a>
        <button type="button" className="u-link" data-own-close="" onClick={onClose}>{saved ? t("verb.close") : t("ownImport.later")}</button>
      </span>
    </form>
  </div>;
}
