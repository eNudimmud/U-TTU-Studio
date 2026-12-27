# Quels outils reprendre dans le studio ?

**Décision du 27 décembre 2026.** Garder le pinceau, les options de style et les exports PNG dans le navigateur. Relier chaque opération à une fonction documentée du fournisseur ou à un moteur local. Le studio prépare les entrées, présente le prix et attend la confirmation. Aucun ancien graphe à exécuter.

## Ce qui est disponible sur la PR

Dans Cinéma, choisir **Image**, **Retouche**, **Recadrer** ou **Vidéo**. Le modèle et le format éventuel sont accessibles à côté du texte. [Pollo Cinema](https://pollo.ai/cinema) a servi de repère pour le cadrage, l’optique et la lumière. **Style** traduit ces choix en indications modifiables. Aucune image d’exemple à l’ouverture.

[Les outils locaux](../../app/local-tools.tsx) sont disponibles sans installation sur la prévisualisation. Le recadrage prépare une copie de travail de 4 096 px maximum sur le grand côté. Palette et Vues travaillent sur des copies limitées à 1 024 px. Le nuancier inclut jusqu’à cinq codes couleur. La planche rassemble la face et une à trois vues supplémentaires. Chaque emplacement peut être remplacé ou vidé.

**Retouche** prépare localement une photo ou une zone au pinceau. [FLUX 3.1](https://docs.bfl.ai/flux_3_1/flux31_image_edit) reçoit une seule photo de travail entière, la consigne et, si demandé, un masque de même taille. Blanc pour modifier, noir pour préserver. Vérifier la fidélité du résultat lors d’un essai autorisé. La [simulation](../../e2e/sovereign.spec.ts) vérifie le contenu de la requête et l’annulation.

## Ce que les éditeurs proposent

Les [fiches des 15 modèles](../../registry/workflows.ts) précisent les entrées à préparer. Elles ne déclenchent aucun rendu. Les droits, coûts et résultats d’un compte réel restent à vérifier.

| Intention | Voie à évaluer | Ce que le studio doit gérer |
| --- | --- | --- |
| Effacer, agrandir, améliorer la netteté | BFL [Erase](https://docs.bfl.ai/flux_tools/flux_erase), [Outpainting](https://docs.bfl.ai/flux_tools/flux_outpainting), [Deblur](https://docs.bfl.ai/flux_tools/flux_deblur) | Réutiliser le masque ou définir le nouveau cadre. Vérifier séparément l’accès à chaque outil. |
| Détourer ou isoler des calques | [Gemini Image](https://ai.google.dev/gemini-api/docs/image-generation), [Seedream](https://docs.byteplus.com/en/docs/ModelArk/image-generation-api) | Vérifier transparence, dimensions et coût de chaque sortie. |
| Guider l’animation d’un personnage | [Kling Motion Control](https://kling.ai/document-api/api/video/motion-control) | Préparer une image du personnage et une vidéo du geste. Vérifier cet accès séparément de Kling 3.0 Omni. |
| Modifier ou prolonger une prise | [Kling 4](https://kling.ai/document-api/api/usage-guide/kling-4-0), [Seedance](https://docs.byteplus.com/fr/docs/modelark/seedance-2-6), [HappyWan](https://www.alibabacloud.com/help/en/model-studio/happywan-guide) | Distinguer le plan source des références. Garder une confirmation distincte pour le [final Kling 4.5](https://kling.ai/document-api/api/video/4-5-preview/draft-to-video). |
| Construire et finir un objet | Meshy [multivue](https://docs.meshy.ai/en/api/multi-image-to-3d), [remaillage](https://docs.meshy.ai/en/api/remesh), [texture](https://docs.meshy.ai/en/api/retexture), [Tripo](https://developers.tripo3d.ai/en) | Pour Meshy 7.5, préparer jusqu’à quatre vues cohérentes, face en premier. Garder les temps d’origine pour retrouver chaque vue. Séparer géométrie et matière. |
| Travailler sur la machine | [Animagine 4](https://huggingface.co/cagliostrolab/animagine-xl-4.0), [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) | Vérifier poids, licence, mémoire et matériel avant un essai local. |

Avec [Hermes et le MCP BFL](https://docs.bfl.ai/api_integration/mcp_integration), la consigne du guide demande uniquement `studio_models_list` et `studio_tools_list` pour connaître les entrées, limites et tarifs. La commande `studio_tools_run` consomme des crédits Studio. Elle reste hors de cette vérification. La session OAuth et la clé API directe sont distinctes.

## Pourquoi écarter les graphes historiques

L’[index des anciens exports](../../workflows/index.json) compte 150 entrées, 77 valeurs de `template`, 72 entrées marquées `partner` et 120 fichiers API présents. Ce relevé est indépendant des 150 profils JSON de recherche. L’inspection statique des douze fichiers `outil-ret-*` montre huit sorties qui ne correspondent pas à une retouche d’image.

| Sortie du fichier | Identifiants après le préfixe `outil-ret-` |
| --- | --- |
| 3 modèles 3D · [exemple](../../workflows/outils/outil-ret-effacer-masque.api.json) | `relight`, `effacer-masque`, `restaurer` |
| 5 vidéos · [exemple](../../workflows/outils/outil-ret-recolorier.api.json) | `effacer-texte`, `remplir`, `ajouter`, `remplacer-objet`, `recolorier` |
| 4 images · [exemple](../../workflows/outils/outil-ret-eclairer.api.json) | `camera`, `eclairer-ouvert`, `lumiere-image`, `eclairer` |

Contrôle reproductible à la racine du dépôt, sans exécuter de graphe ni ouvrir de compte.

```sh
node --input-type=commonjs <<'JS'
const { existsSync, readFileSync } = require("node:fs")
const { workflows } = require("./workflows/index.json")
const files = workflows.filter(w => w.api_file && existsSync(w.api_file))
console.log(workflows.length, new Set(workflows.map(w => w.template)).size,
  workflows.filter(w => w.partner).length, files.length)
for (const w of files.filter(w => w.id.startsWith("outil-ret-"))) {
  const graph = JSON.parse(readFileSync(w.api_file, "utf8"))
  console.log(w.id, Object.values(graph).map(n => n.class_type).filter(t => t.startsWith("Save")))
}
JS
```
