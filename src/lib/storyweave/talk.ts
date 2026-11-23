// A line to Uttu is either a film request or a conversation. A greeting or a question
// is not a storyboard job: sending it through prepareIntent spends nothing only when
// the preparation happens to fail, and the screen then hides the real code.

const fold = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

/**
 * An order to write or change the board, in the four languages of the studio.
 * Checked before the greeting and the question, so « Salut, ajoute un plan » stays a film.
 */
const ORDER = /\b(?:ajoute|ajouter|ajout|ecris|ecrire|raconte|raconter|cree|creer|fais|faire|prepare|preparer|change|changer|modifie|modifier|raccourcis|raccourcir|allonge|allonger|supprime|supprimer|enleve|enlever|retire|retirer|tourne|tourner|filme|filmer|rends|rendre|mets|mettre|remplace|remplacer|add|write|create|make|shorten|rewrite|shoot|replace|remove|delete|schreib\w*|erzahl\w*|mach\w*|ander\w*|dreh\w*|entferne\w*|escribe\w*|cuenta\w*|crea\w*|haz|prepara\w*|cambia\w*|rueda\w*|filma\w*|quita\w*|anade\w*|anadir)\b/;

const GREETING = /^(?:salut|bonjour|bonsoir|coucou|hello|hi|hey|hallo|hola|buenas(?: dias| tardes| noches)?|guten (?:tag|morgen|abend)|moin|servus|good (?:morning|afternoon|evening))(?:[\s,]+uttu)?[\s!.…]*$/;

const QUESTION = /^(?:qui|que|quoi|quel|quelle|quels|quelles|comment|pourquoi|ou|quand|est-ce|combien|who|what|why|how|where|when|which|wer|was|wie|warum|wo|wann|welch\w*|quien|como|cuanto|cuando|donde|por que)\b/;

const PHATIC = /^(?:merci|thanks|thank you|danke|gracias|ciao|bye|au revoir|tschuss|adios|ok|okay|oui|non|yes|no|ja|nein|si|uttu)(?:[\s,]+uttu)?[\s!.…]*$/;

export type Utterance = "film" | "talk";

/** `talk` is a greeting, a thanks, or a question that does not order a change of the board. */
export function utteranceKind(raw: string): Utterance {
  const text = fold(raw);
  if (!text) return "talk";
  if (ORDER.test(text)) return "film";
  if (GREETING.test(text) || PHATIC.test(text)) return "talk";
  if (text.includes("?") || QUESTION.test(text)) return "talk";
  return "film";
}

/** A greeting or a question is not a direction read. Same rule as the intention side. */
export function readsDirection(raw: string): boolean {
  return utteranceKind(raw) === "film";
}

/** One console line. The screen keeps its own sentence; this keeps the controller code. */
export function storyweaveFailure(step: string, code: string, diagnostics: readonly { code?: string; detail?: string }[] = []): string {
  const extra = diagnostics.map(item => item.detail || item.code).filter(Boolean).join("; ");
  return extra ? `[storyweave] ${step} ${code} (${extra})` : `[storyweave] ${step} ${code}`;
}
