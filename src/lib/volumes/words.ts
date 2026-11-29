// Vocabulary for the text step. Place words only raise a shell (floor, walls, rails).
// Everything a person names is placed from the words, never from a canned scene.

export interface CatalogItem {
  kind: string;
  shape: string;
  size: [number, number, number];
  aliases: string[];
}

export const CATALOG: readonly CatalogItem[] = [
  { kind: "railing", shape: "railing", aliases: ["garde-corps", "garde corps", "gardecorps", "railing", "balustrade", "gelander", "barandilla"], size: [4.4, 1.05, 0.16] },
  { kind: "fridge", shape: "fridge", aliases: ["refrigerateur", "refrigerator", "fridge", "frigo", "kuhlschrank", "nevera", "frigorifico"], size: [0.9, 1.9, 0.72] },
  { kind: "sink", shape: "sink", aliases: ["evier", "sink", "spulbecken", "spule", "fregadero", "lavabo"], size: [1.6, 0.92, 0.7] },
  { kind: "lamp", shape: "lamp", aliases: ["lampadaire", "reverbere", "lamp post", "streetlight", "street lamp", "laterne", "farola"], size: [0.28, 3.2, 0.28] },
  { kind: "person", shape: "person", aliases: ["quelqu'un", "quelqu un", "somebody", "someone", "personnage", "personnages", "personne", "personnes", "person", "people", "gente", "jemand", "persona", "personas", "homme", "femme", "man", "woman"], size: [0.48, 1.75, 0.36] },
  { kind: "chair", shape: "chair", aliases: ["chaises", "chaise", "chairs", "chair", "stuhle", "stuhl", "sillas", "silla"], size: [0.52, 0.92, 0.52] },
  { kind: "table", shape: "table", aliases: ["tables", "table", "tisch", "mesas", "mesa"], size: [1.35, 0.74, 1.35] },
  { kind: "sofa", shape: "sofa", aliases: ["canape", "sofa", "couch", "divan"], size: [2.2, 0.82, 0.95] },
  { kind: "car", shape: "car", aliases: ["voitures", "voiture", "cars", "car", "auto", "coches", "coche"], size: [1.7, 1.45, 4.0] },
  { kind: "tree", shape: "tree", aliases: ["arbres", "arbre", "trees", "tree", "baume", "baum", "arboles", "arbol"], size: [1.4, 4.2, 1.4] },
  { kind: "rock", shape: "box", aliases: ["rocher", "rock", "pierre", "stone", "felsen", "roca"], size: [1.2, 0.7, 1.0] },
  { kind: "bench", shape: "box", aliases: ["banc", "bench", "banco"], size: [1.6, 0.48, 0.5] },
  { kind: "train", shape: "box", aliases: ["train", "zug", "tren"], size: [2.6, 2.8, 8] },
  { kind: "plant", shape: "plant", aliases: ["plante", "plantes", "plant", "plants", "pflanze", "planta"], size: [0.46, 1.05, 0.46] },
  { kind: "bed", shape: "box", aliases: ["lit", "lits", "bed", "bett", "cama"], size: [2.0, 0.55, 1.5] },
  { kind: "door", shape: "box", aliases: ["porte", "door", "tur", "puerta"], size: [1.0, 2.1, 0.12] },
  { kind: "window", shape: "box", aliases: ["fenetre", "fenetres", "window", "windows", "fenster", "ventana"], size: [1.4, 1.2, 0.1] },
  { kind: "counter", shape: "box", aliases: ["plan de travail", "comptoir", "counter", "arbeitsplatte", "encimera"], size: [1.8, 0.9, 0.65] },
  { kind: "canopy", shape: "box", aliases: ["abri", "shelter", "canopy", "unterstand", "marquesina"], size: [4.2, 0.16, 2.4] },
  { kind: "building", shape: "box", aliases: ["immeuble", "building", "maison", "house", "haus", "casa", "edificio"], size: [4.2, 5.2, 1.6] },
  { kind: "wall", shape: "box", aliases: ["murs", "mur", "walls", "wall", "wand", "wande", "paredes", "pared", "muro"], size: [0.18, 2.7, 4.2] },
  { kind: "box", shape: "box", aliases: ["boite", "boites", "box", "boxes", "carton", "caja", "kiste", "caisse", "crate"], size: [0.7, 0.7, 0.7] },
  { kind: "moto", shape: "car", aliases: ["moto", "motorcycle", "motorrad", "motocicleta"], size: [0.7, 1.15, 2.0] },
];

export type ShellId = "room" | "deck" | "passage" | "platform" | "grove" | "street" | "open";

/** Longest phrase wins. A shell is only the architecture of that kind of place. */
export const SHELLS: readonly { id: ShellId; words: string[] }[] = [
  { id: "deck", words: ["toit en terrasse", "dachterrasse", "roof terrace", "rooftop", "terrasse", "terrace", "terraza", "azotea", "balcon", "balcony", "balkon"] },
  { id: "room", words: ["salle de bain", "living room", "wohnzimmer", "schlafzimmer", "dormitorio", "cuisine", "kitchen", "kuche", "cocina", "salon", "chambre", "bedroom", "bathroom", "bureau", "office", "garage", "piece", "room", "zimmer", "habitacion", "bano"] },
  { id: "passage", words: ["ruelle", "alley", "gasse", "callejon", "impasse", "couloir", "corridor", "flur", "pasillo"] },
  { id: "platform", words: ["quai de gare", "train platform", "bahnsteig", "anden", "quai", "platform", "bahnhof", "estacion", "gare", "station"] },
  { id: "grove", words: ["clairiere", "waldlichtung", "foret", "forest", "clearing", "wald", "bosque", "jardin", "garden", "garten"] },
  { id: "street", words: ["avenue", "strasse", "street", "calle", "road", "rue"] },
];

export type Slot = "left" | "right" | "back" | "front" | "center";

export function fold(value: string): string {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[’']/g, "'");
}

export function catalogItem(kind: string): CatalogItem | undefined {
  return CATALOG.find(item => item.kind === kind);
}

const NUMBER_WORDS: Record<string, number> = {
  deux: 2, two: 2, zwei: 2, dos: 2,
  trois: 3, three: 3, drei: 3, tres: 3,
  quatre: 4, four: 4, vier: 4, cuatro: 4,
  cinq: 5, five: 5, funf: 5, cinco: 5,
  quelques: 3, some: 3, einige: 3, algunos: 3, plusieurs: 3, few: 3, a: 1,
};

export function countBefore(text: string, index: number): number {
  const head = text.slice(Math.max(0, index - 24), index);
  const match = head.match(/(?:\b(\d+)\b|\b(deux|two|zwei|dos|trois|three|drei|tres|quatre|four|vier|cuatro|cinq|five|funf|cinco|quelques|some|einige|algunos|plusieurs|few)\b)\s*$/);
  if (!match) return 1;
  if (match[1]) return Math.min(6, Math.max(1, Number.parseInt(match[1], 10)));
  return NUMBER_WORDS[match[2]] ?? 1;
}

export function phraseAround(text: string, index: number): string {
  const cuts = [",", ".", ";", " et ", " and ", " und ", " y "];
  let start = 0;
  let end = text.length;
  for (const cut of cuts) {
    const before = text.lastIndexOf(cut, index);
    if (before >= start) start = before + cut.length;
    const after = text.indexOf(cut, index);
    if (after !== -1 && after < end) end = after;
  }
  return text.slice(start, end);
}

export function slotOf(phrase: string): Slot | null {
  if (/\b(gauche|left|links|izquierda)\b/.test(phrase)) return "left";
  if (/\b(droite|right|rechts|derecha)\b/.test(phrase)) return "right";
  if (/\b(fond|back|hinter|hinten|fondo|derriere|behind)\b/.test(phrase)) return "back";
  if (/\b(devant|front|vorne|delante|avant)\b/.test(phrase)) return "front";
  if (/\b(milieu|centre|center|middle|mitte|centro)\b/.test(phrase)) return "center";
  return null;
}

export function nearKind(phrase: string): string | null {
  const match = phrase.match(/\b(?:pres de|pres du|pres des|pres d'|near(?: the)?|next to(?: the)?|beside(?: the)?|by the|a cote de|a cote d'|neben|cerca de|al lado de|junto a|at the|am|an der|en el|en la)\s+([a-z0-9'\- ]{2,32})/);
  const tail = match ? match[1] : "";
  if (!tail) return null;
  const items = [...CATALOG].sort((a, b) => longest(b) - longest(a));
  for (const item of items) {
    const aliases = [...item.aliases].sort((a, b) => b.length - a.length);
    if (aliases.some(alias => new RegExp(`\\b${escapeReg(alias)}\\b`).test(tail))) return item.kind;
  }
  return null;
}

function longest(item: CatalogItem): number {
  return Math.max(...item.aliases.map(alias => alias.length));
}

function escapeReg(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface Mention {
  kind: string;
  count: number;
  slot: Slot | null;
  near: string | null;
  index: number;
}

export function extractMentions(raw: string): Mention[] {
  const text = ` ${fold(raw)} `;
  const used: [number, number][] = [];
  const found: Mention[] = [];
  const overlaps = (start: number, end: number) => used.some(([from, to]) => start < to && end > from);
  const items = [...CATALOG].sort((a, b) => longest(b) - longest(a));
  for (const item of items) {
    const aliases = [...item.aliases].sort((a, b) => b.length - a.length);
    for (const alias of aliases) {
      const re = new RegExp(`\\b${escapeReg(alias)}\\b`, "g");
      let match: RegExpExecArray | null;
      while ((match = re.exec(text))) {
        const start = match.index;
        const end = start + match[0].length;
        if (overlaps(start, end)) continue;
        const phrase = phraseAround(text, start);
        const near = nearKind(phrase);
        found.push({
          kind: item.kind,
          count: countBefore(text, start),
          slot: slotOf(phrase),
          near: near === item.kind ? null : near,
          index: start,
        });
        used.push([start, end]);
      }
    }
  }
  found.sort((a, b) => a.index - b.index);
  return found;
}

function mentionsWord(text: string, word: string): boolean {
  if (word.includes(" ")) return text.includes(word);
  return new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text);
}

export function detectShell(text: string): ShellId {
  const folded = fold(text);
  const ordered = [...SHELLS].sort((a, b) => Math.max(...b.words.map(word => word.length)) - Math.max(...a.words.map(word => word.length)));
  for (const shell of ordered) {
    const words = [...shell.words].sort((a, b) => b.length - a.length);
    if (words.some(word => mentionsWord(folded, word))) return shell.id;
  }
  if (/\b(frigo|fridge|evier|sink|kuhlschrank|fregadero|nevera|spulbecken)\b/.test(folded)) return "room";
  if (/\b(canape|sofa|fenetre|window)\b/.test(folded) && !/\b(ruelle|alley|rue|street)\b/.test(folded)) return "room";
  if (/\b(arbre|tree|rocher|rock|baum)\b/.test(folded)) return "grove";
  if (/\b(train|quai|gare|platform|bahnsteig)\b/.test(folded)) return "platform";
  const indoor = /\b(table|chaise|chair|lit|bed|stuhl|mesa|silla)\b/.test(folded);
  const outdoor = /\b(ruelle|rue|street|pluie|rain|voiture|car|arbre|forest|regen)\b/.test(folded);
  if (indoor && !outdoor) return "room";
  return "open";
}

export function isNight(text: string): boolean {
  return /\b(nuit|night|nacht|noche|soir|evening|abend|noche)\b/.test(fold(text));
}

export function isSmall(text: string): boolean {
  return /\b(petit|petite|small|klein|kleine|pequeno|pequena|pequena)\b/.test(fold(text));
}

/** First clause, cut on a word only when it would run past two short lines. Never inside a word. */
export function sceneLabel(text: string): string {
  const raw = text.trim().replace(/\s+/g, " ");
  const clause = (raw.split(/[,.]/)[0] ?? raw).trim();
  const source = clause || raw;
  if (source.length <= 90) return source;
  const cut = source.slice(0, 90);
  const space = cut.lastIndexOf(" ");
  return (space > 24 ? cut.slice(0, space) : cut).trim();
}
