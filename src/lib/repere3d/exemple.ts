// Where the Place Saint-François example result comes from. While it is an illustration made outside
// the studio, the tool page says so and never calls it « Ton décor ». Once a real décor is made with
// the tool (after JD's yes on the amount, see docs/mesures/exemple-reperage.md), record it here:
// the test checks the file's hash, so the picture and its caption cannot drift apart.

export type ExempleProvenance =
  | { kind: "illustration" }
  | { kind: "studio"; /** YYYY-MM-DD */ date: string; /** Real credits read on the balance. */ credits: number; /** Model as named on the tool. */ modele: string; /** sha256 of public/exemples/reperage/sf-exemple.webp */ sha256: string };

export const EXEMPLE_SF: ExempleProvenance = { kind: "illustration" };

export const EXEMPLE_SF_FILE = "public/exemples/reperage/sf-exemple.webp";
