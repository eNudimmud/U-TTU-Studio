"use client";

// Quick shelves and StoryWeave actions for imported Comfy workflows.
// The picture is a flagged placeholder. A run stays closed until a real graph is wired.

import { useId } from "react";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { readLocaleValue, type Locale } from "@/lib/i18n/config";
import { gpuQueueEnabled } from "@/lib/gpu-queue";
import { assetPath } from "@/lib/site";
import { isStudioAppPath, STUDIO_PUBLIC } from "@/lib/studio-home";
import { WORKFLOWS } from "@/lib/workflow-import/catalog.gen";
import { workflowPriceLabel } from "@/lib/workflow-import/quote";
import { blockReason, subscriptionWorkflows, workflowsInGroup } from "@/lib/workflow-import/registry";
import type { Copy, PurposeGroup, WorkflowManifest } from "@/lib/workflow-import/schema";
import { useStudio } from "./studio-session";

const SHELVES: readonly PurposeGroup[] = ["gaming", "edit", "cinema", "finish", "video", "sound", "3d", "story"];

const UI: Record<Locale, {
  groups: Record<PurposeGroup, string>;
  note: string;
  subTitle: string;
  subLead: string;
  placeholder: string;
  cpu: string;
  llm: string;
  run: string;
  back: string;
  consent: string;
  blocked: Record<string, string>;
}> = {
  en: {
    groups: { gaming: "Gaming", edit: "Edit", cinema: "Cinema", finish: "Finish", video: "Video", sound: "Sound", "3d": "3D", story: "Story" },
    note: "Pictures are placeholders, not results.",
    subTitle: "Comfy subscription",
    subLead: "This workflow needs a Comfy GPU subscription. It is not priced in credits.",
    placeholder: "Placeholder, not a result",
    cpu: "runs on the CPU. This stays a credits tool.",
    llm: "The language-model step is not in this figure.",
    run: "Run",
    back: "All tools",
    consent: "I may use this voice.",
    blocked: {
      unwired: "The official graph is not in the studio yet. Nothing is sent.",
      "custom-nodes": "This workflow needs custom nodes the studio does not run yet.",
      subscription: "This needs a Comfy GPU subscription.",
      "no-quote": "No credit estimate is declared, so a paid run stays closed.",
      missing: "A required field is empty.",
      consent: "Confirm that you may use this voice.",
      "open-weights": "This partner workflow is off in the open-weights build.",
      confirm: "Confirm the estimate before a run.",
    },
  },
  fr: {
    groups: { gaming: "Jeu", edit: "Retouche", cinema: "Cinéma", finish: "Finition", video: "Vidéo", sound: "Son", "3d": "3D", story: "Récit" },
    note: "Les images sont des emplacements, pas des résultats.",
    subTitle: "Abonnement Comfy",
    subLead: "Ce workflow demande un abonnement GPU Comfy. Il n'a pas de prix en crédits.",
    placeholder: "Emplacement, pas un résultat",
    cpu: "tourne sur le CPU. L'outil reste en crédits.",
    llm: "L'étape de modèle de langue n'est pas dans ce chiffre.",
    run: "Lancer",
    back: "Tous les outils",
    consent: "J'ai le droit d'utiliser cette voix.",
    blocked: {
      unwired: "Le graphe officiel n'est pas encore dans le studio. Rien n'est envoyé.",
      "custom-nodes": "Ce workflow demande des nœuds personnalisés que le studio ne lance pas encore.",
      subscription: "Ceci demande un abonnement GPU Comfy.",
      "no-quote": "Aucune estimation de crédits n'est déclarée, donc un lancement payant reste fermé.",
      missing: "Un champ requis est vide.",
      consent: "Confirme que tu peux utiliser cette voix.",
      "open-weights": "Ce workflow partenaire est fermé dans la version poids ouverts.",
      confirm: "Confirme l'estimation avant un lancement.",
    },
  },
  de: {
    groups: { gaming: "Spiel", edit: "Bearbeiten", cinema: "Kino", finish: "Abschluss", video: "Video", sound: "Ton", "3d": "3D", story: "Geschichte" },
    note: "Die Bilder sind Platzhalter, keine Ergebnisse.",
    subTitle: "Comfy-Abo",
    subLead: "Dieser Workflow braucht ein Comfy-GPU-Abo. Er hat keinen Credit-Preis.",
    placeholder: "Platzhalter, kein Ergebnis",
    cpu: "läuft auf der CPU. Das Werkzeug bleibt ein Credit-Werkzeug.",
    llm: "Der Sprachmodell-Schritt ist nicht in dieser Zahl.",
    run: "Starten",
    back: "Alle Werkzeuge",
    consent: "Ich darf diese Stimme verwenden.",
    blocked: {
      unwired: "Der offizielle Graph ist noch nicht im Studio. Es wird nichts gesendet.",
      "custom-nodes": "Dieser Workflow braucht eigene Nodes, die das Studio noch nicht ausführt.",
      subscription: "Dafür braucht es ein Comfy-GPU-Abo.",
      "no-quote": "Es ist keine Credit-Schätzung angegeben, deshalb bleibt ein bezahlter Lauf geschlossen.",
      missing: "Ein Pflichtfeld ist leer.",
      consent: "Bestätige, dass du diese Stimme verwenden darfst.",
      "open-weights": "Dieser Partner-Workflow ist in der Open-Weights-Fassung geschlossen.",
      confirm: "Bestätige die Schätzung vor einem Lauf.",
    },
  },
  es: {
    groups: { gaming: "Juego", edit: "Retoque", cinema: "Cine", finish: "Acabado", video: "Vídeo", sound: "Sonido", "3d": "3D", story: "Relato" },
    note: "Las imágenes son marcadores, no resultados.",
    subTitle: "Suscripción Comfy",
    subLead: "Este flujo necesita una suscripción GPU de Comfy. No tiene precio en créditos.",
    placeholder: "Marcador, no es un resultado",
    cpu: "corre en la CPU. La herramienta sigue siendo de créditos.",
    llm: "El paso del modelo de lenguaje no está en esta cifra.",
    run: "Lanzar",
    back: "Todas las herramientas",
    consent: "Puedo usar esta voz.",
    blocked: {
      unwired: "El grafo oficial aún no está en el estudio. No se envía nada.",
      "custom-nodes": "Este flujo necesita nodos propios que el estudio todavía no ejecuta.",
      subscription: "Esto necesita una suscripción GPU de Comfy.",
      "no-quote": "No hay una estimación de créditos declarada, así que un lanzamiento de pago sigue cerrado.",
      missing: "Un campo obligatorio está vacío.",
      consent: "Confirma que puedes usar esta voz.",
      "open-weights": "Este flujo de partner está cerrado en la versión de pesos abiertos.",
      confirm: "Confirma la estimación antes de un lanzamiento.",
    },
  },
};

function say(copy: Copy, locale: Locale): string {
  return copy[locale];
}

function openImported(id: string) {
  const hash = `#outils/${id}`;
  if (isStudioAppPath(window.location.pathname)) {
    const url = `${window.location.pathname}${window.location.search}${hash}`;
    if (window.location.hash !== hash) window.history.pushState(null, "", url);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    return;
  }
  window.location.assign(assetPath(`${STUDIO_PUBLIC}${hash}`));
}

function Thumb({ manifest, alt }: { manifest: WorkflowManifest; alt: string }) {
  return <span className="u-outil-thumb">
    <img src={assetPath(manifest.thumbnail)} alt={alt} width={640} height={400} data-thumb-placeholder="" />
  </span>;
}

function ImportCard({ manifest, locale, mark }: { manifest: WorkflowManifest; locale: Locale; mark?: string }) {
  const copy = UI[locale];
  const price = manifest.billing === "gpu" ? null : workflowPriceLabel(manifest, {}, locale);
  const subscription = mark ?? (manifest.billing === "gpu" ? copy.subTitle : null);
  return <button type="button" className="u-outil-card u-import-card" data-import-outil={manifest.billing === "gpu" ? undefined : manifest.id} data-import-subscription={manifest.billing === "gpu" ? manifest.id : undefined} data-thumb-placeholder="" onClick={() => openImported(manifest.id)}>
    <Thumb manifest={manifest} alt={copy.placeholder} />
    <span className="u-tile-copy">
      <span className="u-outil-name">{say(manifest.title, locale)}</span>
      <span className="u-outil-meta">
        <span className="u-outil-model">{manifest.model}</span>
        {price ? <span className="u-outil-cost u-cost-est">{price}</span> : null}
        {subscription ? <span className="u-outil-cost">{subscription}</span> : null}
      </span>
      {manifest.billing === "mixed" && manifest.localCpu.length > 0 ? <span className="u-import-cpu">{manifest.localCpu.join(", ")} {copy.cpu}</span> : null}
    </span>
  </button>;
}

/** Partner and mixed quick tools. Hidden on an open-weights home, outside the counted catalogue. */
export function ImportedQuickTools() {
  const { outilsFiltre } = useStudio();
  const { locale } = useLocaleSwitch();
  if (outilsFiltre.openWeightsOnly) return null;
  const lang = readLocaleValue(locale);
  const copy = UI[lang];
  const shelves = SHELVES.map(group => ({ group, items: workflowsInGroup(group, WORKFLOWS) })).filter(shelf => shelf.items.length > 0);
  if (shelves.length === 0) return null;
  return <div className="u-import-space" data-import-space="">
    <p className="u-import-note" data-import-note="">{copy.note}</p>
    {shelves.map(shelf => <section key={shelf.group} className="u-outils-family u-shelf" data-import-group={shelf.group} aria-labelledby={`u-import-${shelf.group}`}>
      <div className="u-family-head">
        <h2 id={`u-import-${shelf.group}`}>{copy.groups[shelf.group]} <span className="u-family-n">{shelf.items.length}</span></h2>
      </div>
      <div className="u-outils-row">
        {shelf.items.map(item => <ImportCard key={item.id} manifest={item} locale={lang} />)}
      </div>
    </section>)}
  </div>;
}

/** GPU workflows only. No credit figure. */
export function ImportedSubscription() {
  const { locale } = useLocaleSwitch();
  const lang = readLocaleValue(locale);
  const items = subscriptionWorkflows(WORKFLOWS);
  if (items.length === 0) return null;
  const copy = UI[lang];
  return <section className="u-import-space u-import-sub" data-import-subscription-space="" aria-labelledby="u-import-sub-title">
    <h2 id="u-import-sub-title" className="u-clair-title">{copy.subTitle}</h2>
    <p className="u-clair-lead">{copy.subLead}</p>
    <p className="u-import-note">{copy.note}</p>
    <div className="u-outils-row">
      {items.map(item => <ImportCard key={item.id} manifest={item} locale={lang} mark={copy.subTitle} />)}
    </div>
  </section>;
}

function Field({ control, locale }: { control: WorkflowManifest["inputs"][number]; locale: Locale }) {
  const id = useId();
  const label = say(control.label, locale);
  if (control.kind === "textarea") {
    return <label className="u-import-field" htmlFor={id}><span>{label}</span><textarea id={id} name={control.key} data-import-input={control.key} rows={4} /></label>;
  }
  if (control.kind === "text") {
    return <label className="u-import-field" htmlFor={id}><span>{label}</span><input id={id} name={control.key} data-import-input={control.key} type="text" /></label>;
  }
  if (control.kind === "number") {
    return <label className="u-import-field" htmlFor={id}><span>{label}</span><input id={id} name={control.key} data-import-input={control.key} type="number" min={control.min} max={control.max} step={control.step ?? 1} defaultValue={control.defaultValue} /></label>;
  }
  if (control.kind === "select") {
    return <label className="u-import-field" htmlFor={id}><span>{label}</span>
      <select id={id} name={control.key} data-import-input={control.key} defaultValue={control.options[0]?.value}>
        {control.options.map(option => <option key={option.value} value={option.value}>{say(option.label, locale)}</option>)}
      </select>
    </label>;
  }
  if (control.kind === "toggle") {
    return <label className="u-import-field u-import-check"><input name={control.key} data-import-input={control.key} type="checkbox" /><span>{label}</span></label>;
  }
  if (control.kind !== "file") return null;
  const accept = control.media === "image" ? "image/*" : control.media === "video" ? "video/*" : control.media === "audio" ? "audio/*" : undefined;
  return <label className="u-import-field" htmlFor={id}><span>{label}</span><input id={id} name={control.key} data-import-input={control.key} type="file" accept={accept} multiple={control.max !== undefined && control.max > 1} /></label>;
}

/** The sheet for one imported workflow. The run button stays off while the graph is unwired. */
export function ImportedSheet({ manifest, onBack }: { manifest: WorkflowManifest; onBack: () => void }) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const lang = readLocaleValue(locale);
  const copy = UI[lang];
  const reason = blockReason(manifest, { gpuQueue: gpuQueueEnabled() });
  const price = manifest.billing === "gpu" ? null : workflowPriceLabel(manifest, {}, lang);
  const whyId = useId();
  return <section className="u-import-sheet" data-tool-panel={manifest.id} data-import-block={reason ?? "open"} aria-labelledby={`u-import-title-${manifest.id}`}>
    <button type="button" className="u-import-back" data-import-back="" onClick={onBack}>{copy.back}</button>
    <Thumb manifest={manifest} alt={copy.placeholder} />
    <h2 id={`u-import-title-${manifest.id}`}>{say(manifest.title, lang)}</h2>
    <p className="u-import-line">{say(manifest.line, lang)}</p>
    <p className="u-import-model"><span className="u-outil-model">{manifest.model}</span>{price ? <> <span className="u-outil-cost u-cost-est" data-import-price="">{price}</span></> : null}{manifest.billing === "gpu" ? <> <span className="u-outil-cost" data-import-subscription-mark="">{copy.subTitle}</span></> : null}</p>
    {manifest.billing === "mixed" && manifest.localCpu.length > 0 ? <p className="u-import-cpu" data-import-cpu="">{manifest.localCpu.join(", ")} {copy.cpu}</p> : null}
    {manifest.price.source === "estimate_credits" && manifest.price.llmExtra ? <p data-import-llm="">{copy.llm}</p> : null}
    {manifest.warning === "seedance-faces" ? <p data-seedance-faces="">{t("outils.seedanceFaces")}</p> : null}
    <div className="u-import-fields">
      {manifest.inputs.map(control => <Field key={control.key} control={control} locale={lang} />)}
      {manifest.consent ? <label className="u-import-field u-import-check"><input type="checkbox" data-import-consent="" /><span>{copy.consent}</span></label> : null}
    </div>
    <button type="button" className="u-import-run" data-import-run="" disabled={reason !== null} aria-describedby={whyId}>{copy.run}</button>
    <p id={whyId} className="u-why" data-import-why="">{reason ? copy.blocked[reason] : copy.note}</p>
  </section>;
}
