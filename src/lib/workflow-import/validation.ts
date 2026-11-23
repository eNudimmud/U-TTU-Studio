/**
 * Atelier d'import, brick B7: JD's validation, between the triage and any import.
 *
 * Every Monday a sheet (« fiche de validation ») lists the retained candidates. JD ticks
 * « Importer » or « Écarter » for each one. Nothing moves to the next step without his choice:
 * no conversion, no import, no measure, no pull request. Unticked candidates stay pending and
 * come back on the next sheet; set-aside ones never come back unless their template changes.
 *
 * His choices go to a dated, append-only register (`upstream/registre.json`). The import scripts
 * call `assertValidated` and refuse any candidate whose latest decision is not « coché ».
 * Two later approvals stay separate: his written yes on an amount before any paid measure, and
 * his OK on the pull request before a merge.
 */
import { ROUTER_LICENCE, routerTwins, templateLicence } from "./licence.ts";
import { type UpstreamDiff } from "./upstream.ts";

export type CandidateKind = "template" | "router";
export type CandidatePath = "Crédits seuls" | "Abonnement Cloud + crédits";
export type Decision = "coché" | "en attente" | "écarté";

export interface Candidate {
  kind: CandidateKind;
  /** Template name or Router model id. */
  name: string;
  title: string;
  /** Job and target card: « option de <carte> » or « nouvelle carte <métier> ». */
  job: string;
  model: string;
  path: CandidatePath;
  /** Free catalogue estimate in credits; `null` until read. Never a measure. */
  estimate: number | null;
  licence: string;
  why: string;
  /** Router model that is probably the same model, with a credits-only path (B5); to check by hand. */
  twin?: string;
  /** Workflow file sha for a template, schema hash for a Router model: a set-aside candidate whose sha moves comes back. */
  sha: string | null;
}

export interface RegisterEntry {
  candidate: string;
  decision: Decision;
  /** YYYY-MM-DD, Europe/Zurich. */
  date: string;
  /** The sheet the decision came from (its date). */
  fiche: string;
  sha: string | null;
}

export interface Register { version: 1; entries: RegisterEntry[] }

export const EMPTY_REGISTER: Register = { version: 1, entries: [] };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const PENDING_TEXT = "à compléter";

export const candidateKey = (candidate: Pick<Candidate, "kind" | "name">) => `${candidate.kind}:${candidate.name}`;

export function readRegister(raw: unknown): Register {
  const value = raw as Partial<Register> | null;
  if (!value || value.version !== 1 || !Array.isArray(value.entries)) throw new Error("registre: version 1 with an entries list expected");
  for (const entry of value.entries) {
    if (typeof entry?.candidate !== "string" || !/^(template|router):\S+$/.test(entry.candidate)) throw new Error(`registre: candidate ${String(entry?.candidate)}`);
    if (entry.decision !== "coché" && entry.decision !== "en attente" && entry.decision !== "écarté") throw new Error(`registre: decision ${String(entry.decision)}`);
    if (typeof entry.date !== "string" || !DAY.test(entry.date) || typeof entry.fiche !== "string" || !DAY.test(entry.fiche)) throw new Error(`registre: date for ${entry.candidate}`);
  }
  return { version: 1, entries: value.entries.map(entry => ({ ...entry, sha: typeof entry.sha === "string" ? entry.sha : null })) };
}

/** The latest decision per candidate (entries are appended in time order). */
export function latestDecisions(register: Register): Map<string, RegisterEntry> {
  const latest = new Map<string, RegisterEntry>();
  for (const entry of register.entries) latest.set(entry.candidate, entry);
  return latest;
}

/**
 * Candidates for the next sheet: never decided, pending, or set aside before their template
 * (or Router schema) changed. Validated ones are already on their way to the import.
 */
export function sheetCandidates(candidates: readonly Candidate[], register: Register): Candidate[] {
  const latest = latestDecisions(register);
  return candidates.filter(candidate => {
    const entry = latest.get(candidateKey(candidate));
    if (!entry || entry.decision === "en attente") return true;
    if (entry.decision === "écarté") return candidate.sha !== null && entry.sha !== null && candidate.sha !== entry.sha;
    return false;
  });
}

/** Seed candidates from a B1 diff: what the record knows. Job, licence and why stay « à compléter » until the triage fills them. */
export function candidatesFromDiff(diff: UpstreamDiff, routerIds: readonly string[] = []): Candidate[] {
  const templates: Candidate[] = diff.templates.added.map(item => ({
    kind: "template", name: item.name, title: item.title, job: PENDING_TEXT,
    model: item.models.join(", ") || PENDING_TEXT,
    // Partner nodes and open weights both run on Comfy Cloud workflows: a subscription plus credits.
    path: "Abonnement Cloud + crédits", estimate: null, licence: templateLicence(item) ?? PENDING_TEXT,
    why: PENDING_TEXT, sha: item.fileSha,
    ...(routerTwins(item.name, routerIds)[0] ? { twin: routerTwins(item.name, routerIds)[0] } : {}),
  }));
  const router: Candidate[] = diff.router.added.map(item => ({
    kind: "router", name: item.id, title: item.id, job: PENDING_TEXT, model: item.id,
    path: "Crédits seuls", estimate: null, licence: ROUTER_LICENCE, why: PENDING_TEXT, sha: item.schemaSha,
  }));
  return [...templates, ...router];
}

/** What is still missing before a candidate may go on a sheet JD reads. */
export function missingFields(candidate: Candidate): string[] {
  const missing: string[] = [];
  for (const field of ["title", "job", "model", "licence", "why"] as const) {
    const value = candidate[field].trim();
    if (!value || value === PENDING_TEXT) missing.push(field);
  }
  return missing;
}

const credits = (value: number) => (Math.round(value * 100) / 100).toLocaleString("fr-CH", { maximumFractionDigits: 2 }).replace(/\u2019|'/g, " ");

export function priceLine(estimate: number | null): string {
  return estimate === null || !Number.isFinite(estimate) || estimate < 0
    ? "estimation gratuite à lire (rien n'est dépensé)"
    : `≈ ${credits(estimate)} crédits estimés (estimation gratuite, pas une mesure)`;
}

const FR_WEEKDAY = new Intl.DateTimeFormat("fr-CH", { weekday: "long", timeZone: "UTC" });
/** « lundi 23.11.2026 » from « 2026-11-23 ». */
export function frenchDay(date: string): string {
  const [year, month, day] = date.split("-");
  return `${FR_WEEKDAY.format(new Date(`${date}T00:00:00Z`))} ${day}.${month}.${year}`;
}

/** The Monday sheet, in French. One section per candidate with two boxes; no box ticked means pending. */
export function ficheMarkdown(date: string, candidates: readonly Candidate[], register: Register): string {
  if (!DAY.test(date)) throw new Error(`fiche date ${date}`);
  const listed = sheetCandidates(candidates, register);
  const incomplete = listed.filter(candidate => missingFields(candidate).length);
  if (incomplete.length) throw new Error(`fiche: missing fields for ${incomplete.map(candidate => `${candidateKey(candidate)} (${missingFields(candidate).join(", ")})`).join("; ")}`);
  const pending = latestDecisions(register);
  const lines = [
    `# Fiche de validation — ${frenchDay(date)}`,
    "",
    `<!-- fiche:${date} -->`,
    "",
    "Coche « Importer » pour chaque candidat à importer, ou « Écarter ». Sans coche, le candidat reste en attente et revient lundi prochain. Rien n'est converti, importé, mesuré ni proposé en PR sans ton choix.",
    "",
  ];
  if (!listed.length) return [...lines, "Aucun candidat cette semaine.", ""].join("\n");
  listed.forEach((candidate, index) => {
    const before = pending.get(candidateKey(candidate));
    lines.push(
      `## ${index + 1}. \`${candidateKey(candidate)}\` — ${candidate.title}`,
      "",
      `- Métier / carte visée : ${candidate.job}`,
      `- Modèle : ${candidate.model}`,
      `- Chemin : ${candidate.path}`,
      `- Prix : ${priceLine(candidate.estimate)}`,
      `- Licence : ${candidate.licence}`,
      ...(candidate.twin ? [`- Jumeau Router : \`${candidate.twin}\` (même modèle probable en crédits seuls, à vérifier)`] : []),
      `- Pourquoi utile : ${candidate.why}`,
      ...(before ? [`- Déjà vu : ${before.decision} le ${before.date}${before.decision === "écarté" ? " (le template a changé depuis)" : ""}`] : []),
      `<!-- sha:${candidate.sha ?? ""} -->`,
      "- [ ] Importer",
      "- [ ] Écarter",
      "",
    );
  });
  return lines.join("\n");
}

export interface SheetChoice { candidate: string; decision: Decision; sha: string | null }

/** JD's ticks, read back from the sheet. Both boxes ticked is an error, not a guess. */
export function readFiche(markdown: string): { fiche: string; choices: SheetChoice[] } {
  const fiche = /<!-- fiche:(\d{4}-\d{2}-\d{2}) -->/.exec(markdown)?.[1];
  if (!fiche) throw new Error("fiche: no <!-- fiche:YYYY-MM-DD --> marker");
  const choices: SheetChoice[] = [];
  for (const section of markdown.split(/^## /m).slice(1)) {
    const candidate = /^\d+\.\s+`((?:template|router):[^`\s]+)`/.exec(section)?.[1];
    if (!candidate) continue;
    const ticked = (label: string) => new RegExp(`^- \\[[xX]\\] ${label}\\s*$`, "m").test(section);
    const importIt = ticked("Importer");
    const setAside = ticked("Écarter");
    if (importIt && setAside) throw new Error(`fiche: ${candidate} has both boxes ticked`);
    const sha = /<!-- sha:([^ ]*) -->/.exec(section)?.[1] || null;
    choices.push({ candidate, decision: importIt ? "coché" : setAside ? "écarté" : "en attente", sha });
  }
  return { fiche, choices };
}

/** Append JD's choices, dated. The register is never rewritten: history stays. */
export function applyFiche(register: Register, sheet: { fiche: string; choices: readonly SheetChoice[] }, date: string): Register {
  if (!DAY.test(date)) throw new Error(`date ${date}`);
  if (register.entries.some(entry => entry.fiche === sheet.fiche)) throw new Error(`fiche ${sheet.fiche} is already in the register`);
  return { version: 1, entries: [...register.entries, ...sheet.choices.map(choice => ({ candidate: choice.candidate, decision: choice.decision, date, fiche: sheet.fiche, sha: choice.sha }))] };
}

export class NotValidatedError extends Error {}

/** The lock: refuse anything JD did not tick. Called by every import script before any write or fetch. */
export function assertValidated(register: Register, candidate: Pick<Candidate, "kind" | "name">): RegisterEntry {
  const key = candidateKey(candidate);
  const entry = latestDecisions(register).get(key);
  if (!entry || entry.decision !== "coché") {
    throw new NotValidatedError(`${key} n'est pas coché par JD (${entry ? `${entry.decision} le ${entry.date}` : "absent du registre"}) : rien n'est importé.`);
  }
  return entry;
}
