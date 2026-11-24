"use client";

// Imported Comfy workflows: their cards, their sheet and their thumbnail.
// The picture is a flagged placeholder. Run confirms, then uses the session client.

import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { readLocaleValue, type Locale } from "@/lib/i18n/config";
import { gpuQueueEnabled } from "@/lib/gpu-queue";
import { modelesIntent, type Famille } from "@/lib/outils/catalogue";
import { cardHeading } from "@/lib/outils/tasks";
import type { FiltreGestes } from "@/lib/workflows/registre";
import { pricePhrase } from "@/lib/outils/model-label";
import { outilQuote } from "@/lib/outils/quote";
import { isStudioAppPath, STUDIO_PUBLIC } from "@/lib/studio-home";
import { assetPath } from "@/lib/site";
import { GRAPH_GAPS } from "@/lib/workflow-import/gaps.gen";
import { defaultModel, jobById, jobByWorkflow, workflowManifest, type WorkflowJob } from "@/lib/workflow-import/jobs";
import { workflowChosenLabel, workflowPriceLabel, workflowQuote } from "@/lib/workflow-import/quote";
import { selectDefault } from "@/lib/workflow-import/schema";
import { chosenFile, exclusiveFiles, fileRequired } from "@/lib/workflow-import/choice";
import { blockReason } from "@/lib/workflow-import/registry";
import type { Copy, PurposeGroup, WorkflowManifest } from "@/lib/workflow-import/schema";
import { vignette } from "@/lib/outils/vignettes";
import { CardThumb } from "./card-thumb";
import { ComfyProgress, useComfyElapsed, typicalFor, type TypicalWaitKey } from "./comfy-progress";
import { FamilyIcon } from "./studio-nav";
import { RunsMark, type RunsOn } from "./runs-mark";
import { useStudio, type ImportedStage } from "./studio-session";

const UI: Record<Locale, {
  groups: Record<PurposeGroup, string>;
  note: string;
  placeholder: string;
  models: string;
  drop: string;
  cpu: string;
  llm: string;
  run: string;
  back: string;
  consent: string;
  done: string;
  blocked: Record<string, string>;
}> = {
  en: {
    groups: { gaming: "Gaming", edit: "Edit", cinema: "Cinema", finish: "Finish", video: "Video", sound: "Sound", "3d": "3D", story: "Story" },
    note: "Pictures are placeholders, not results.",
    placeholder: "Placeholder, not a result",
    models: "{n} models",
    drop: "Drop a file, or choose one",
    cpu: "runs on the CPU. This stays a credits tool.",
    llm: "The language-model step is not in this figure.",
    run: "Run",
    back: "All tools",
    consent: "I may use this voice.",
    done: "Saved in this project.",
    blocked: {
      unwired: "This official graph is missing a required input. Nothing is sent.",
      "custom-nodes": "This workflow needs custom nodes the studio does not run yet.",
      subscription: "This model runs on Comfy Cloud GPUs: it needs an active Comfy Cloud subscription, and its GPU time is billed in credits. Nothing was spent.",
      "cloud-queue": "This model needs an active Comfy Cloud subscription on top of credits. This account has none, so nothing was spent.",
      "cloud-check": "Comfy did not answer the account check. Nothing was sent; try again.",
      "no-quote": "No credit estimate is declared, so a paid run stays closed.",
      missing: "A required field is empty.",
      consent: "Confirm that you may use this voice.",
      "open-weights": "This partner workflow is off in the open-weights build.",
      confirm: "Confirm the estimate before a run.",
      link: "Link a Comfy key first. Nothing was sent.",
      balance: "The credit balance could not be read. Nothing was sent.",
      ceiling: "The balance does not cover this estimate. Nothing was sent.",
      empty: "Comfy returned an empty file.",
      follow: "The job was sent, and the file did not come back to this page.",
      upload: "The file did not upload. Nothing was submitted.",
      refused: "Comfy refused this run. Nothing was spent.",
      auth: "Comfy refused the sign-in. Sign in again; nothing was spent.",
      error: "The run stopped on this page. Nothing was spent unless Comfy took the job.",
    },
  },
  fr: {
    groups: { gaming: "Jeu", edit: "Retouche", cinema: "Cinéma", finish: "Finition", video: "Vidéo", sound: "Son", "3d": "3D", story: "Récit" },
    note: "Les images sont des emplacements, pas des résultats.",
    placeholder: "Emplacement, pas un résultat",
    models: "{n} modèles",
    drop: "Dépose un fichier, ou choisis-en un",
    cpu: "tourne sur le CPU. L'outil reste en crédits.",
    llm: "L'étape de modèle de langue n'est pas dans ce chiffre.",
    run: "Lancer",
    back: "Tous les outils",
    consent: "J'ai le droit d'utiliser cette voix.",
    done: "Enregistré dans ce projet.",
    blocked: {
      unwired: "Il manque une entrée requise à ce graphe officiel. Rien n'est envoyé.",
      "custom-nodes": "Ce flux demande des nœuds personnalisés que le studio ne lance pas encore.",
      subscription: "Ce modèle tourne sur les GPU de Comfy Cloud : il demande un abonnement Comfy Cloud actif, et son temps GPU se paie en crédits. Rien n'a été dépensé.",
      "cloud-queue": "Ce modèle demande un abonnement Comfy Cloud actif en plus des crédits. Ce compte n'en a pas, donc rien n'a été dépensé.",
      "cloud-check": "Comfy n'a pas répondu à la vérification du compte. Rien n'a été envoyé ; réessaie.",
      "no-quote": "Aucune estimation de crédits n'est déclarée, donc un lancement payant reste fermé.",
      missing: "Un champ requis est vide.",
      consent: "Confirme que tu peux utiliser cette voix.",
      "open-weights": "Ce flux partenaire est fermé dans la version poids ouverts.",
      confirm: "Confirme l'estimation avant un lancement.",
      link: "Relie d'abord une clé Comfy. Rien n'a été envoyé.",
      balance: "Le solde de crédits n'a pas pu être lu. Rien n'a été envoyé.",
      ceiling: "Le solde ne couvre pas cette estimation. Rien n'a été envoyé.",
      empty: "Comfy a renvoyé un fichier vide.",
      follow: "Le travail a été envoyé, et le fichier n'est pas revenu sur cette page.",
      upload: "Le fichier n'a pas été envoyé. Rien n'a été lancé.",
      refused: "Comfy a refusé ce lancement. Rien n'a été dépensé.",
      auth: "Comfy a refusé la connexion. Reconnecte-toi ; rien n'a été dépensé.",
      error: "Le lancement s'est arrêté sur cette page. Rien n'est dépensé sauf si Comfy a pris la demande.",
    },
  },
  de: {
    groups: { gaming: "Spiel", edit: "Bearbeiten", cinema: "Kino", finish: "Abschluss", video: "Video", sound: "Ton", "3d": "3D", story: "Geschichte" },
    note: "Die Bilder sind Platzhalter, keine Ergebnisse.",
    placeholder: "Platzhalter, kein Ergebnis",
    models: "{n} Modelle",
    drop: "Datei ablegen oder auswählen",
    cpu: "läuft auf der CPU. Das Werkzeug bleibt ein Credit-Werkzeug.",
    llm: "Der Sprachmodell-Schritt ist nicht in dieser Zahl.",
    run: "Starten",
    back: "Alle Werkzeuge",
    consent: "Ich darf diese Stimme verwenden.",
    done: "In diesem Projekt gespeichert.",
    blocked: {
      unwired: "Diesem offiziellen Graph fehlt eine nötige Eingabe. Es wird nichts gesendet.",
      "custom-nodes": "Dieser Workflow braucht eigene Nodes, die das Studio noch nicht ausführt.",
      subscription: "Dieses Modell läuft auf Comfy-Cloud-GPUs: Es braucht ein aktives Comfy-Cloud-Abo, und seine GPU-Zeit wird in Credits abgerechnet. Es wurde nichts ausgegeben.",
      "cloud-queue": "Dieses Modell braucht zusätzlich zu den Credits ein aktives Comfy-Cloud-Abo. Dieses Konto hat keins, also wurde nichts ausgegeben.",
      "cloud-check": "Comfy hat auf die Kontoprüfung nicht geantwortet. Es wurde nichts gesendet; versuch es noch einmal.",
      "no-quote": "Es ist keine Credit-Schätzung angegeben, deshalb bleibt ein bezahlter Lauf geschlossen.",
      missing: "Ein Pflichtfeld ist leer.",
      consent: "Bestätige, dass du diese Stimme verwenden darfst.",
      "open-weights": "Dieser Partner-Workflow ist in der Open-Weights-Fassung geschlossen.",
      confirm: "Bestätige die Schätzung vor einem Lauf.",
      link: "Verbinde zuerst einen Comfy-Schlüssel. Es wurde nichts gesendet.",
      balance: "Das Credit-Guthaben konnte nicht gelesen werden. Es wurde nichts gesendet.",
      ceiling: "Das Guthaben deckt diese Schätzung nicht. Es wurde nichts gesendet.",
      empty: "Comfy hat eine leere Datei zurückgegeben.",
      follow: "Der Auftrag wurde gesendet, und die Datei kam nicht auf diese Seite zurück.",
      upload: "Die Datei wurde nicht hochgeladen. Es wurde nichts gestartet.",
      refused: "Comfy hat diesen Lauf abgelehnt. Es wurde nichts ausgegeben.",
      auth: "Comfy hat die Anmeldung abgelehnt. Melde dich neu an; es wurde nichts ausgegeben.",
      error: "Der Lauf hat auf dieser Seite angehalten. Ausgegeben wird nur, wenn Comfy den Auftrag angenommen hat.",
    },
  },
  es: {
    groups: { gaming: "Juego", edit: "Retoque", cinema: "Cine", finish: "Acabado", video: "Vídeo", sound: "Sonido", "3d": "3D", story: "Relato" },
    note: "Las imágenes son marcadores, no resultados.",
    placeholder: "Marcador, no es un resultado",
    models: "{n} modelos",
    drop: "Suelta un archivo o elige uno",
    cpu: "corre en la CPU. La herramienta sigue siendo de créditos.",
    llm: "El paso del modelo de lenguaje no está en esta cifra.",
    run: "Lanzar",
    back: "Todas las herramientas",
    consent: "Puedo usar esta voz.",
    done: "Guardado en este proyecto.",
    blocked: {
      unwired: "A este grafo oficial le falta una entrada obligatoria. No se envía nada.",
      "custom-nodes": "Este flujo necesita nodos propios que el estudio todavía no ejecuta.",
      subscription: "Este modelo funciona en las GPU de Comfy Cloud: necesita una suscripción activa a Comfy Cloud, y su tiempo de GPU se cobra en créditos. No se ha gastado nada.",
      "cloud-queue": "Este modelo necesita una suscripción activa a Comfy Cloud además de los créditos. Esta cuenta no la tiene, así que no se ha gastado nada.",
      "cloud-check": "Comfy no respondió a la comprobación de la cuenta. No se ha enviado nada; inténtalo de nuevo.",
      "no-quote": "No hay una estimación de créditos declarada, así que un lanzamiento de pago sigue cerrado.",
      missing: "Un campo obligatorio está vacío.",
      consent: "Confirma que puedes usar esta voz.",
      "open-weights": "Este flujo de partner está cerrado en la versión de pesos abiertos.",
      confirm: "Confirma la estimación antes de un lanzamiento.",
      link: "Enlaza primero una clave de Comfy. No se envió nada.",
      balance: "No se pudo leer el saldo de créditos. No se envió nada.",
      ceiling: "El saldo no cubre esta estimación. No se envió nada.",
      empty: "Comfy devolvió un archivo vacío.",
      follow: "El trabajo se envió y el archivo no volvió a esta página.",
      upload: "El archivo no se subió. No se lanzó nada.",
      refused: "Comfy rechazó este lanzamiento. No se gastó nada.",
      auth: "Comfy rechazó la conexión. Vuelve a conectarte; no se gastó nada.",
      error: "El lanzamiento se detuvo en esta página. Solo se gasta si Comfy aceptó el trabajo.",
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

const FAM: Record<PurposeGroup, Famille> = {
  gaming: "3d", edit: "retoucher", cinema: "creer", finish: "retoucher", video: "video", sound: "son", "3d": "3d", story: "video",
};

/** A job with a finished thumbnail shows it like any tool card; the others keep the family glyph. */
export function JobThumb({ id, group }: { id: string; group: PurposeGroup }) {
  if (vignette(id)) return <CardThumb id={id} fam={FAM[group]} />;
  return <span className="u-outil-thumb u-job-thumb" aria-hidden="true"><FamilyIcon fam={FAM[group]} /></span>;
}

const WAIT: Record<WorkflowManifest["output"], TypicalWaitKey> = { image: "image", video: "video", audio: "son", mesh: "mesh" };

interface Choice {
  id: string;
  kind: "workflow" | "catalogue";
  name: string;
  price: string | null;
  credits: number;
  /** Credits alone (Router), or a Comfy Cloud subscription and credits. Null for a GPU workflow. */
  runs: RunsOn | null;
}

function workflowCredits(manifest: WorkflowManifest, values: Record<string, unknown>): number {
  return workflowQuote(manifest, values)?.high ?? Number.POSITIVE_INFINITY;
}

function choicesFor(job: WorkflowJob, locale: Locale, values: Record<string, unknown>, catalogueIntent: string | null, filtre: FiltreGestes): Choice[] {
  const workflows = job.models.flatMap(id => {
    const manifest = workflowManifest(id);
    return manifest ? [manifest] : [];
  });
  const catalogue = catalogueIntent ? modelesIntent(catalogueIntent, filtre) : [];
  const rows: Choice[] = [
    ...workflows.map(manifest => ({
      id: manifest.id,
      kind: "workflow" as const,
      name: manifest.model,
      price: manifest.billing === "gpu" ? null : workflowPriceLabel(manifest, {}, locale),
      credits: manifest.billing === "gpu" ? Number.POSITIVE_INFINITY : workflowCredits(manifest, values),
      runs: manifest.billing === "gpu" ? null : "cloud" as const,
    })),
    ...catalogue.map(outil => {
      const quote = outilQuote(outil, { seconds: 5, mesh: "objet" });
      return {
        id: outil.id,
        kind: "catalogue" as const,
        name: outil.id,
        price: quote ? pricePhrase(quote.credits, "run", locale) : null,
        credits: quote?.credits ?? Number.POSITIVE_INFINITY,
        runs: "credits" as const,
      };
    }),
  ];
  // Router models (credits alone) first, then Cloud workflows, then GPU ones; cheapest first in each.
  const group = (row: Choice) => row.runs === "credits" ? 0 : row.runs === "cloud" ? 1 : 2;
  return job.intent ? [...rows].sort((a, b) => group(a) - group(b) || a.credits - b.credits || a.name.localeCompare(b.name)) : rows;
}

function ModelChoices({ job, current, locale, values, catalogueIntent, filtre, onWorkflow, onCatalogue }: {
  job: WorkflowJob;
  current: string;
  locale: Locale;
  values: Record<string, unknown>;
  catalogueIntent: string | null;
  filtre: FiltreGestes;
  onWorkflow(id: string): void;
  onCatalogue?(id: string): void;
}) {
  const { t } = useI18n();
  const copy = UI[locale];
  const rows = choicesFor(job, locale, values, catalogueIntent, filtre);
  if (rows.length < 2) return null;
  return <div className="u-tool-step u-model-card" data-tool-step="modele">
    <span className="u-label">{t("outils.model")}</span>
    <div className="u-model-list" role="radiogroup" aria-label={t("outils.model")} data-model-menu="">
      {rows.map(row => <button key={row.id} type="button" role="radio" className="u-model-row" aria-checked={row.id === current} data-model={row.id} onClick={() => row.kind === "catalogue" ? onCatalogue?.(row.id) : onWorkflow(row.id)}>
        <span className="u-model-copy"><span className="u-model-name">{row.kind === "catalogue" ? catalogueName(t, row.id) : row.name}</span>{row.runs ? <RunsMark on={row.runs} /> : null}</span>
        <span className="u-model-side">
          {row.price ? <span className="u-model-price">{row.price}</span> : null}
          {row.id === current ? <span className="u-model-check" aria-hidden="true">✓</span> : null}
        </span>
      </button>)}
    </div>
  </div>;
}

function catalogueName(t: (key: string) => string, id: string): string {
  const named = t(`outils.modelName.${id}`);
  if (named !== `outils.modelName.${id}`) return named;
  const title = t(`outils.t.${id}.title`);
  return title === `outils.t.${id}.title` ? id : title;
}

function JobCard({ job, locale }: { job: WorkflowJob; locale: Locale }) {
  const id = defaultModel(job);
  const manifest = workflowManifest(id);
  const price = manifest && manifest.billing !== "gpu" ? workflowPriceLabel(manifest, {}, locale) : null;
  return <button type="button" className="u-outil-card u-import-card" data-import-outil={job.gpu ? undefined : job.id} data-import-subscription={job.gpu ? job.id : undefined} data-import-models={job.models.length} onClick={() => openImported(job.id)}>
    <JobThumb id={job.id} group={job.group} />
    <span className="u-tile-copy">
      <span className="u-outil-name">{say(job.title, locale)}</span>
      <span className="u-outil-meta">
        <span className="u-outil-model">{manifest?.model}</span>
        {price ? <span className="u-outil-cost u-cost-est">{price}</span> : null}
        {price ? <RunsMark on="cloud" /> : null}
      </span>
    </span>
  </button>;
}

/** One card per job. The parent passes none on an open-weights build. */
export function JobCards({ jobs }: { jobs: readonly WorkflowJob[] }) {
  const { locale } = useLocaleSwitch();
  if (jobs.length === 0) return null;
  const lang = readLocaleValue(locale);
  return <>{jobs.map(job => <JobCard key={job.id} job={job} locale={lang} />)}</>;
}

function defaultsOf(manifest: WorkflowManifest): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const input of manifest.inputs) {
    if (input.kind === "number") values[input.key] = input.defaultValue;
    if (input.kind === "select") values[input.key] = selectDefault(input);
  }
  return values;
}

function readForm(form: HTMLFormElement, manifest: WorkflowManifest): { values: Record<string, unknown>; files: Record<string, File[]>; consent: boolean } {
  const data = new FormData(form);
  const values: Record<string, unknown> = {};
  const files: Record<string, File[]> = {};
  for (const input of manifest.inputs) {
    if (input.kind === "file") {
      files[input.key] = data.getAll(input.key).filter((item): item is File => item instanceof File && item.size > 0);
      continue;
    }
    if (input.kind === "number") {
      const raw = data.get(input.key);
      values[input.key] = raw === null || raw === "" ? input.defaultValue : Number(raw);
      continue;
    }
    if (input.kind === "toggle") {
      values[input.key] = data.get(input.key) != null;
      continue;
    }
    if (input.kind === "select" || input.kind === "text" || input.kind === "textarea") {
      const raw = data.get(input.key);
      values[input.key] = typeof raw === "string" ? raw : "";
    }
  }
  return { values, files, consent: data.get("consent") != null };
}

function formMissing(manifest: WorkflowManifest, values: Record<string, unknown>, files: Record<string, File[]>): boolean {
  for (const input of manifest.inputs) {
    if (input.kind === "file") {
      if (!fileRequired(manifest, input.key, values)) continue;
      const slots = (manifest.slots ?? []).filter(slot => slot.key === input.key).length;
      if ((files[input.key]?.length ?? 0) !== slots) return true;
      continue;
    }
    if (input.kind === "toggle" || !("required" in input) || !input.required) continue;
    if (input.kind === "text" || input.kind === "textarea") {
      if (typeof values[input.key] !== "string" || !String(values[input.key]).trim()) return true;
      continue;
    }
    if (input.kind !== "number") continue;
    const amount = values[input.key];
    if (typeof amount !== "number" || amount < input.min || amount > input.max) return true;
  }
  return false;
}

function shownInputs(manifest: WorkflowManifest, values: Record<string, unknown>) {
  const exclusive = exclusiveFiles(manifest);
  const chosen = chosenFile(manifest, values);
  if (!exclusive || !chosen) return manifest.inputs;
  return manifest.inputs.filter(input => input.kind !== "file" || !exclusive.files.includes(input.key) || input.key === chosen);
}

function guideFor(manifest: WorkflowManifest, values: Record<string, unknown>, onPick: (value: string) => void) {
  const exclusive = exclusiveFiles(manifest);
  if (!exclusive) return undefined;
  const chosen = chosenFile(manifest, values) ?? exclusive.files[0];
  return { key: exclusive.key, value: chosen, onPick };
}

function sheetReason(manifest: WorkflowManifest): string | null {
  if (manifest.billing === "gpu") return "subscription";
  const blocked = blockReason(manifest, { gpuQueue: gpuQueueEnabled() });
  if (blocked) return blocked;
  if ((GRAPH_GAPS[manifest.id] ?? []).length > 0) return "unwired";
  const exclusive = exclusiveFiles(manifest);
  const unplaced = manifest.inputs.some(input => {
    if (input.kind === "toggle" || input.kind === "number" || !("required" in input) || !input.required) return false;
    if (exclusive && input.kind === "select" && input.key === exclusive.key) return false;
    return (manifest.slots ?? []).every(slot => slot.key !== input.key);
  });
  return unplaced ? "unwired" : null;
}

function FileDrop({ control, locale, busy }: { control: Extract<WorkflowManifest["inputs"][number], { kind: "file" }>; locale: Locale; busy: boolean }) {
  const copy = UI[locale];
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(null);
  const want = control.media === "image" || control.media === "video" || control.media === "audio" ? control.media : "application";
  function take(list: FileList | File[] | null | undefined) {
    const node = input.current;
    if (!node || !list) return;
    const accepted = [...list].filter(file => want === "application" || (file.type || file.name).startsWith(want === "audio" ? "audio" : want));
    if (accepted.length === 0) return;
    const bag = new DataTransfer();
    for (const file of accepted.slice(0, control.max ?? 1)) bag.items.add(file);
    node.files = bag.files;
    node.dispatchEvent(new Event("input", { bubbles: true }));
    const first = bag.files[0];
    setPreview(first ? { url: URL.createObjectURL(first), name: bag.files.length > 1 ? `${first.name} +${bag.files.length - 1}` : first.name } : null);
  }
  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    if (!busy) take(event.dataTransfer.files);
  }
  const accept = want === "application" ? undefined : `${want}/*`;
  return <div className="u-outil-input" data-outil-input={control.key} data-over={over ? "" : undefined} onDragOver={event => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
    <span className="u-label" id={id}>{say(control.label, locale)}</span>
    {preview && <div className="u-outil-preview">
      {want === "image" ? <img src={preview.url} alt="" /> : want === "video" ? <video src={preview.url} muted playsInline controls preload="metadata" /> : want === "audio" ? <audio src={preview.url} controls /> : null}
      <span className="u-small">{preview.name}</span>
    </div>}
    <div className="u-outil-input-actions">
      <label className="u-chip u-file-chip" data-outil-file={control.key}>
        <span>{preview ? copy.drop : copy.drop}</span>
        <input ref={input} name={control.key} data-import-input={control.key} type="file" accept={accept} multiple={control.max !== undefined && control.max > 1} disabled={busy} aria-labelledby={id} onChange={event => take(event.target.files)} />
      </label>
    </div>
  </div>;
}

function GuidePick({ control, locale, value, busy, whyId, onPick }: {
  control: Extract<WorkflowManifest["inputs"][number], { kind: "select" }>;
  locale: Locale;
  value: string;
  busy: boolean;
  whyId: string;
  onPick(value: string): void;
}) {
  const labelId = useId();
  return <div className="u-field u-tool-step" data-guide="">
    <span className="u-label" id={labelId}>{say(control.label, locale)}</span>
    <div className="u-guide-picks" role="radiogroup" aria-labelledby={labelId}>
      {control.options.map(option => <button key={option.value} type="button" role="radio" className="u-chip u-guide-pick" aria-checked={value === option.value} data-guide-option={option.value} disabled={busy} aria-describedby={whyId} onClick={() => onPick(option.value)}>{say(option.label, locale)}</button>)}
    </div>
    <input type="hidden" name={control.key} value={value} data-import-input={control.key} />
  </div>;
}

function ChipRow({ control, locale, value, busy, whyId, onPick }: {
  control: Extract<WorkflowManifest["inputs"][number], { kind: "select" }>;
  locale: Locale;
  value: string;
  busy: boolean;
  whyId: string;
  onPick(value: string): void;
}) {
  const label = say(control.label, locale);
  return <div className="u-field" data-import-chips={control.key}>
    <span className="u-label">{label}</span>
    <div className="u-guide-picks" role="group" aria-label={label}>
      {control.options.map(option => <button key={option.value} type="button" className="u-chip" aria-pressed={value === option.value} data-import-choice={`${control.key}:${option.value}`} disabled={busy} aria-describedby={whyId} onClick={() => onPick(option.value)}>{say(option.label, locale)}</button>)}
    </div>
    <input type="hidden" name={control.key} value={value} data-import-input={control.key} />
  </div>;
}

function Field({ control, locale, busy, whyId, guide, chip }: {
  control: WorkflowManifest["inputs"][number];
  locale: Locale;
  busy: boolean;
  whyId: string;
  guide?: { key: string; value: string; onPick(value: string): void };
  chip?: { value: string; onPick(value: string): void };
}) {
  const id = useId();
  const label = say(control.label, locale);
  if (control.kind === "textarea" || control.kind === "text") {
    return <label className="u-field u-tool-step" data-tool-step="consigne" htmlFor={id}><span className="u-label">{label}</span>{control.kind === "textarea" ? <textarea id={id} name={control.key} data-import-input={control.key} rows={4} /> : <input id={id} name={control.key} data-import-input={control.key} type="text" />}</label>;
  }
  if (control.kind === "number") {
    return <label className="u-field u-tool-step" htmlFor={id}><span className="u-label">{label}</span><input id={id} name={control.key} data-import-input={control.key} type="number" min={control.min} max={control.max} step={control.step ?? 1} defaultValue={control.defaultValue} /></label>;
  }
  if (control.kind === "select") {
    if (guide && control.key === guide.key) return <GuidePick control={control} locale={locale} value={guide.value} busy={busy} whyId={whyId} onPick={guide.onPick} />;
    if (control.chips && chip) return <ChipRow control={control} locale={locale} value={chip.value} busy={busy} whyId={whyId} onPick={chip.onPick} />;
    return <label className="u-field u-tool-step" htmlFor={id}><span className="u-label">{label}</span>
      <select id={id} name={control.key} data-import-input={control.key} defaultValue={selectDefault(control)}>
        {control.options.map(option => <option key={option.value} value={option.value}>{say(option.label, locale)}</option>)}
      </select>
    </label>;
  }
  if (control.kind === "toggle") {
    return <label className="u-import-field u-import-check"><input name={control.key} data-import-input={control.key} type="checkbox" /><span>{label}</span></label>;
  }
  if (control.kind !== "file") return null;
  return <FileDrop control={control} locale={locale} busy={busy} />;
}

export function ImportedSheet({ job, selected, onBack, embedded = false, onCatalogue }: {
  job: WorkflowJob;
  selected: string;
  onBack?: () => void;
  embedded?: boolean;
  onCatalogue?(id: string): void;
}) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const { runImported, cloudQueue, connected, outilsFiltre } = useStudio();
  const lang = readLocaleValue(locale);
  const copy = UI[lang];
  const [current, setCurrent] = useState(selected);
  const manifest = workflowManifest(current) ?? workflowManifest(defaultModel(job));
  const [amounts, setAmounts] = useState<Record<string, unknown>>(() => manifest ? defaultsOf(manifest) : {});
  useEffect(() => { if (manifest) setAmounts(defaultsOf(manifest)); }, [current, manifest]);
  const whyId = useId();
  const askId = useId();
  const titleId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<ImportedStage | null>(null);
  const elapsed = useComfyElapsed(stage !== null);
  const statusRef = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  if (!manifest) return null;
  const model = manifest;
  const reason = sheetReason(model);
  const price = model.billing === "gpu" ? null : workflowChosenLabel(model, amounts, lang);
  const card = cardHeading(job.intent ?? job.id, lang);
  const title = card?.title ?? (job.intent ? t(`outils.t.${job.intent}.title`) : say(job.title, lang));
  const line = card?.line ?? (job.intent ? t(`outils.t.${job.intent}.line`) : say(job.line, lang));
  const quote = workflowQuote(model, draft);
  const ceiling = quote ? (workflowChosenLabel(model, draft, lang) ?? pricePhrase(quote.high, "run", lang)) : null;

  async function press() {
    if (reason || busy) return;
    const form = formRef.current;
    if (!form) return;
    const read = readForm(form, model);
    if (formMissing(model, read.values, read.files)) {
      setNotice(copy.blocked.missing);
      return;
    }
    const audio = model.inputs.some(input => input.kind === "file" && input.media === "audio" && (read.files[input.key]?.length ?? 0) > 0);
    if (model.consent && audio && !read.consent) {
      setNotice(copy.blocked.consent);
      return;
    }
    setNotice(null);
    // Comfy Cloud queues every imported graph. Ask first, so a closed queue never reaches the confirm.
    // A visitor with no linked account is not asked: the run says "link a Comfy key first" instead.
    if (connected) {
      setBusy(true);
      const queue = await cloudQueue().catch(() => "retry" as const);
      setBusy(false);
      if (queue !== "subscribed") {
        setNotice(copy.blocked[queue === "closed" ? "cloud-queue" : "cloud-check"]);
        return;
      }
    }
    setDraft(read.values);
    setAsk(true);
  }

  async function launch() {
    const form = formRef.current;
    if (!form || reason || busy) return;
    const read = readForm(form, model);
    setAsk(false);
    setBusy(true);
    setStage("envoi");
    setNotice(null);
    try {
      const { WORKFLOW_GRAPHS } = await import("@/lib/workflow-import/graphs.gen");
      const result = await runImported({
        manifest: model,
        graph: WORKFLOW_GRAPHS[model.id] ?? null,
        values: read.values,
        files: read.files,
        confirmed: true,
        consent: read.consent,
        onStage: setStage,
      });
      if (!result.ok) {
        const line = copy.blocked[result.code] ?? result.code;
        setNotice(result.detail ? `${line} (${result.detail})` : line);
        return;
      }
      setPreview(result.url);
      setNotice(copy.done);
    } catch {
      // A failure must never look like nothing happened (18.11: a refused run stayed silent).
      setNotice(copy.blocked.error);
    } finally {
      setStage(null);
      setBusy(false);
    }
  }

  // The wait line and the outcome sit under Run, under the bottom bar on a phone: bring them into view.
  useEffect(() => {
    if (stage === "envoi" || notice) statusRef.current?.scrollIntoView?.({ block: "center", behavior: "smooth" });
  }, [stage, notice]);

  const panel = <section className="u-tool-panel" data-tool-panel={model.id} data-import-job={job.id} data-import-block={reason ?? "open"} aria-labelledby={titleId}>
    <header className="u-tool-head">
      <h1 id={titleId} tabIndex={-1}>{title}</h1>
    </header>
    <p className="u-small">{line}</p>
    {model.billing === "mixed" && model.localCpu.length > 0 ? <p className="u-import-cpu" data-import-cpu="">{model.localCpu.join(", ")} {copy.cpu}</p> : null}
    <ModelChoices job={job} current={model.id} locale={lang} values={amounts} filtre={outilsFiltre} catalogueIntent={embedded ? job.intent ?? null : null} onWorkflow={id => { setCurrent(id); setAsk(false); setNotice(null); setPreview(null); }} onCatalogue={onCatalogue} />
    <p className="u-small"><span className="u-outil-model">{model.model}</span>{price ? <> · <span className="u-outil-cost u-cost-est" data-import-price="">{price}</span></> : null} · <span data-import-subscription-mark=""><RunsMark on="cloud" /></span></p>
    {model.price.source === "estimate_credits" && model.price.llmExtra ? <p data-import-llm="">{copy.llm}</p> : null}
    {model.warning === "seedance-faces" ? <p data-seedance-faces="">{t("outils.seedanceFaces")}</p> : null}
    <form key={model.id} ref={formRef} className="u-import-fields" onSubmit={event => event.preventDefault()} onInput={() => {
      const form = formRef.current;
      if (form) setAmounts(readForm(form, model).values);
    }}>
      {shownInputs(model, amounts).map(control => <Field key={control.key} control={control} locale={lang} busy={busy} whyId={whyId} guide={guideFor(model, amounts, value => {
        const key = exclusiveFiles(model)?.key;
        if (!key) return;
        setAmounts(current => ({ ...current, [key]: value }));
      })} chip={control.kind === "select" && control.chips ? {
        value: String(amounts[control.key] ?? selectDefault(control)),
        onPick: value => setAmounts(current => ({ ...current, [control.key]: value })),
      } : undefined} />)}
      {model.consent ? <label className="u-import-field u-import-check"><input name="consent" data-import-consent="" type="checkbox" /><span>{copy.consent}</span></label> : null}
    </form>
    <button type="button" className="u-primary u-import-run" data-import-run="" disabled={reason !== null || busy} aria-busy={busy || undefined} aria-describedby={whyId} onClick={press}>{copy.run}</button>
    <div ref={statusRef} data-import-status="">
      {stage ? <ComfyProgress label={t(`barre.fil.stage.${stage}`)} elapsedSec={elapsed} typicalSec={typicalFor(WAIT[model.output])} note={t("finaliser.keepOpen")} marker="import" /> : null}
      <p id={whyId} className="u-why" data-import-why="" role="status">{notice ?? (reason ? copy.blocked[reason] : null)}</p>
    </div>
    {preview && model.output === "image" ? <img className="u-import-result" data-import-result="" src={preview} alt="" /> : null}
    {preview && model.output === "video" ? <video className="u-import-result" data-import-result="" src={preview} controls /> : null}
    {preview && model.output === "audio" ? <audio data-import-result="" src={preview} controls /> : null}
    {ask && ceiling ? <div className="u-confirm-layer">
      <div role="dialog" aria-modal="true" aria-labelledby={askId} className="u-confirm" data-tool-ask="">
        <h2 id={askId}>{t("outils.confirmTitle")}</h2>
        <p data-tool-quote="">{ceiling}</p>
        <p>{t("outils.confirmNote")}</p>
        <div className="u-confirm-actions">
          <button type="button" className="u-primary" data-tool-confirm="" onClick={() => void launch()}>{t("outils.confirmYes")}</button>
          <button type="button" className="u-link" data-tool-cancel="" onClick={() => setAsk(false)}>{t("outils.confirmNo")}</button>
        </div>
      </div>
    </div> : null}
  </section>;

  if (embedded) return panel;
  return <div className="u-outils-work" data-outils-tool={job.id}>
    <button type="button" className="u-secondary u-outils-back" data-outils-back="" data-import-back="" onClick={onBack}>{`← ${copy.back}`}</button>
    {panel}
  </div>;
}

export function openImportedJob(id: string): { job: WorkflowJob; selected: string } | null {
  const job = jobById(id) ?? jobByWorkflow(id);
  if (!job) return null;
  const selected = job.models.includes(id) ? id : defaultModel(job);
  return { job, selected };
}
