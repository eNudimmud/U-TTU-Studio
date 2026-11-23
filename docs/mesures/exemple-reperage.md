# Exemple honnête « Repérer un lieu » (Place Saint-François)

Aujourd'hui, la 3e image de l'exemple (page de l'outil) est une illustration faite hors du studio. Elle est étiquetée « Illustration », jamais « Ton décor », et la légende le dit. Ce document décrit comment la remplacer par un vrai décor fait avec l'outil.

## 1. Partie gratuite (aucun crédit)

1. Lancer le studio en local (`npm run build && npx next start -p 3100`).
2. `node scripts/mesures/exemple-reperage.mjs "Place Saint-François, Lausanne" sol mesures-exemple-reperage`
3. Le script écrit la vraie vue 3D (`vue-3d.png`), la capture (`cadre.jpg`, profondeur, contours, JSON caméra + soleil) et le devis affiché sur le bouton (`devis.txt`). Il ne clique jamais sur « Créer le décor ».

## 2. Partie payante (après le oui de JD sur le montant)

- Montant : celui du devis affiché (aujourd'hui ≈ 6 crédits estimés, 9 au plus, sans photo de rue). Un seul rendu.
- Dans le studio : Repérer un lieu → même lieu, même cadrage → Créer le décor → confirmer.
- Relever le solde avant / après (crédits réels).

## 3. Mettre à jour l'exemple

1. Exporter le décor en WebP 960×540 dans `public/exemples/reperage/sf-exemple.webp` (et la vraie vue 3D dans `sf-vue3d.webp`).
2. Dans `src/lib/repere3d/exemple.ts`, remplacer `{ kind: "illustration" }` par `{ kind: "studio", date, credits, modele, sha256 }` (`sha256sum public/exemples/reperage/sf-exemple.webp`).
3. `npm test` : le test refuse une image dont le hash ne correspond pas à la fiche.
4. Mettre à jour `docs/CREDITS.md` (source des images).
