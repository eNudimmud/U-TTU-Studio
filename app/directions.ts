import { FRAMING_CARDS } from "../src/lib/sections/framing.ts";
import { STYLE_RECIPES } from "../src/lib/sections/styles.ts";
import type { Scenario } from "../registry/selection.ts";

export const spaces = {
  cinema: {
    label: "Cinéma", heading: "Composer un plan", placeholder: "Décris ton sujet, le lieu et ce qui se passe…",
    tools: ["Cadrage", "Optique", "Lumière", "Retouche"],
    picks: ["departs", "shallow-dof", "blade-rain", "tracking"],
  },
  anime: {
    label: "Anime", heading: "Dessiner une scène", placeholder: "Imagine un personnage, son expression et le décor…",
    tools: ["Trait", "Palette", "Expression", "Mouvement"],
    picks: ["port", "manga-ink", "redline-black", "ghibli-gouache"],
  },
  "3d": {
    label: "3D", heading: "Concevoir un objet", placeholder: "Décris la silhouette, les proportions et les matériaux…",
    tools: ["Forme", "Matière", "Finition", "Vues"],
    picks: ["3d-ouvert", "views-to-mesh", "material-extract", "multiview-mesh"],
  },
} as const;

export type Example = {
  id: string; group: string; name: string; text: string;
  image?: string; tags?: string; clip?: { webm: string; mp4: string };
};

const frames: Example[] = FRAMING_CARDS.map(f => ({
  id: f.id, name: f.terms.fr, text: f.prompt,
  group: f.family === "movement" ? "Mouvement" : f.family === "lens-focus" ? "Optique" : "Cadrage",
  tags: [f.terms.en, ...f.aliases.map(a => a.terms.fr)].join(" "),
  ...(f.image.kind === "single" ? { image: f.image.src } : { image: f.image.poster, clip: f.image }),
}));

function styles(space: Scenario): Example[] {
  return STYLE_RECIPES.filter(s => s.section === space).map(s => ({
    id: s.id, name: s.title, image: "/promptotheque/web/" + s.id + ".webp",
    text: s.palette + ". " + s.treatment, group: "Style", tags: [s.family, ...s.references].join(" "),
  }));
}

const cinema = styles("cinema");
const anime = styles("anime");
const lights: Example[] = [
  ["malick-gold", "Soleil rasant", "Lumière dorée et rasante, contre-jour doux, ombres longues et reflets chauds sur les contours."],
  ["noir-night", "Clair-obscur", "Une seule source latérale éclaire le sujet. Ombres profondes, contours nets, très peu de lumière d’appoint."],
  ["blade-rain", "Néons nocturnes", "Lueurs bleues et cyan sur les surfaces humides, éclairage ponctuel ambré à l’arrière-plan."],
  ["industrial-realism", "Lumière diffuse", "Grande source diffuse, lumière du jour filtrée, transitions douces dans les ombres."],
].map(([style, name, text]) => ({ id: "light-" + style, group: "Lumière", name, text, image: cinema.find(s => s.id === style)!.image }));
const expressions: Example[] = [
  ["Défi", "Menton légèrement levé, regard fixe, sourcils abaissés vers le centre et sourire en coin."],
  ["Étonnement", "Les yeux s’arrondissent. Les sourcils remontent et les lèvres s’entrouvrent."],
  ["Soulagement", "Paupières à demi closes, épaules détendues, léger sourire au moment d’expirer."],
  ["Doute", "Un sourcil relevé, tête inclinée, lèvres pincées et regard de côté."],
].map(([name, text]) => ({ id: "face-" + name, group: "Expression", name, text }));
const drawing = anime.flatMap(s => {
  const recipe = STYLE_RECIPES.find(item => item.id === s.id)!;
  return [
    { ...s, group: "Palette", id: "color-" + s.id, text: recipe.palette },
    { ...s, group: "Trait", id: "line-" + s.id, text: recipe.treatment },
  ];
});

const objects: Example[] = [
  ["3d-ouvert", "Forme", "Volumes arrondis", "Silhouette compacte, volumes arrondis emboîtés, base stable et détails sculptés en relief."],
  ["views-to-mesh", "Forme", "Structure à facettes", "Structure à facettes planes, montants fins, arêtes franches et ouvertures régulières.", "clip"],
  ["multiview-mesh", "Forme", "Coque incurvée", "Coque ouverte, épaisseur constante, courbes tendues et renforts transversaux visibles.", "clip"],
  ["material-extract", "Matière", "Bois patiné", "Planches de bois patiné, fibres apparentes, veinage irrégulier et joints peu profonds."],
  ["material-text", "Matière", "Pavés de pierre", "Pavés de pierre aux bords arrondis, mousse dans les joints et variations naturelles de gris."],
  ["material-pbr", "Matière", "Terre cuite", "Terre cuite poreuse, grains fins, nuances de brun et d’ocre sur une surface mate."],
  ["material-picture", "Finition", "Pierre brute", "Surface mate et rugueuse, irrégularités fines et éclats discrets sur les bords."],
  ["exploded-view", "Finition", "Laiton poli", "Laiton poli, reflets dorés concentrés sur les arêtes, micro-rayures à peine visibles."],
  ["text-to-mesh", "Finition", "Métal vieilli", "Métal noirci et légèrement oxydé dans les creux, arêtes polies par l’usage."],
  ["turnaround", "Vues", "Tour du sujet", "Même sujet de face, de profil et de dos. Garder la même échelle et la même hauteur de caméra."],
  ["game-art", "Vues", "Objet isolé", "Vue de trois quarts, objet entier centré et isolé sur fond uni, contours bien détachés."],
  ["maquette", "Vues", "Étude de volumes", "Montrer la géométrie depuis le même angle, en volume neutre puis avec les matériaux appliqués.", "clip"],
].map(([id, group, name, text, clip]) => {
  const src = "/exemples/vignettes/" + id;
  return { id, group, name, text, image: src + "@2x.webp", ...(clip && { clip: { webm: src + ".webm", mp4: src + ".mp4" } }) };
});

export const examples: Record<Scenario, Example[]> = {
  cinema: [
    { id: "departs", group: "Scène", name: "Dernier départ", image: "/studio/cinema-hero-1280.avif",
      text: "À la tombée de la nuit, une femme en veste rouge court sur les quais du Léman, une valise à la main. Les lumières du café se reflètent sur les pavés humides." },
    ...frames, ...lights, ...cinema,
  ],
  anime: [
    { id: "port", group: "Scène", name: "À flanc de colline", image: "/studio/anime-hero-1280.avif",
      text: "Un cycliste en veste rouge traverse une ville portuaire à l’heure bleue. Les lumières du port scintillent sous une pluie fine. Décor peint à la main." },
    ...anime, ...drawing, ...expressions, ...frames.filter(s => s.group === "Mouvement"),
  ],
  "3d": objects,
};
