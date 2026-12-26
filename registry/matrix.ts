import { registry, revision, schemaVersion, type Profile } from "./index.ts";

const cell = (s: string) => s.replaceAll("|", "\\|").replace(/[\r\n]+/g, " ");
const partition = { P0: "P0 · Fournisseurs prioritaires", P1: "P1 · Autres pistes", specialists: "Composants spécialisés" };

export function matrix() {
  const lines = [
    "# U*TTU Studio · Frontier Model Registry",
    "",
    "Révision **" + revision + "** · schéma " + schemaVersion + " · " + registry.length +
      " profils · " + new Set(registry.flatMap(p => p.sources)).size + " liens sources distincts · " +
      registry.filter(p => p.status === "PRODUCTION_READY").length + " profils validés pour la production.",
    "",
    "Un profil décrit une voie, une variante ou une fonction. Plusieurs lignes peuvent désigner le même modèle. " +
    "Les liens numérotés renvoient aux preuves documentaires. Un champ vide reste à vérifier. " +
    "Les paramètres et modalités relevés ne garantissent pas que toutes leurs combinaisons fonctionnent.",
    "",
    "[Mode d’emploi et statuts](../docs/sovereign/UPDATE_STRATEGY.md) · [Architecture](../docs/sovereign/ARCHITECTURE.md) · [Protocole d’essai](../docs/sovereign/ROADMAP.md)",
    "",
    "Avec Node 24 après `npm ci`, depuis la racine du dépôt",
    "",
    "```sh",
    "node registry/cli.ts check",
    "node registry/cli.ts show seedream-55",
    "node registry/cli.ts explore '{\"project\":\"advertising\",\"operation\":\"layers\",\"inputs\":[\"image\"],\"output\":\"image\"}'",
    "node registry/cli.ts specialists animation",
    "```",
    "",
    "`t2i` et `i2i` désignent la création d’image depuis du texte ou une image. `t2v`, `i2v`, `r2v`, `v2v` désignent une vidéo à partir de texte, image, références ou vidéo. " +
    "`first-last` contrôle les deux images extrêmes. `alpha` indique la transparence et `layers` la séparation en calques.",
    "",
    "La commande `specialists` regroupe aussi les profils transversaux de P0 et P1. " +
    "Modifier les fichiers JSON puis lancer `node registry/cli.ts matrix` pour régénérer cette vue.",
  ];
  const row = (p: Profile) => {
    const source = p.sources.map((url, index) => "[" + (index + 1) + "](" + url + ")").join(" ");
    return [p.provider + " · **" + p.name + "**" + (p.version && !p.name.includes(p.version) ? " (" + p.version + ")" : "") +
      " · `" + p.id + "`", p.method + (p.apiId ? " · `" + p.apiId + "`" : ""),
      p.capabilities.join(", ") || "—", p.status + " · " + source,
      [p.notes, p.durations, p.pricing, p.license].filter(Boolean).join(" ") || "—"].map(cell).join(" | ");
  };
  for (const [key, title] of Object.entries(partition)) {
    const profiles = registry.filter(p => p.priority === key);
    lines.push("", "## " + title + " (" + profiles.length + ")", "",
      "[Données détaillées](" + key.toLowerCase() + ".json)", "",
      "| Modèle et identifiant interne | Voie et ID ou chemin officiel | Capacités relevées | Statut et sources | Points à contrôler |",
      "|---|---|---|---|---|", ...profiles.map(p => "| " + row(p) + " |"));
  }
  return lines.join("\n") + "\n";
}
