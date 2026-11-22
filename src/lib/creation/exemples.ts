import manifest from "../../../public/exemples/manifest.json" with { type: "json" };

interface ExempleItem {
  id: string;
  file: string;
  kind: string;
  aspect: string;
  statut: string;
  title: string;
  prompt: string;
  source: string;
  license: string;
  licenseUrl: string;
}

export const EXEMPLES: ExempleItem[] = manifest.items;
