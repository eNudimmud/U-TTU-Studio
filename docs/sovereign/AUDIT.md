# Archive · Audit de départ de la migration

État historique avant le retrait du relais. Pour la version actuelle, lire la [roadmap](ROADMAP.md) et le [point de reprise](CHECKPOINT.json).

**26 décembre 2026.** [Code audité](https://github.com/eNudimmud/U-TTU-Studio/tree/0a2df9d4e0e2b1e60041442aeb4f2415fcb39f14) · [Première version de la PR 433](https://github.com/eNudimmud/U-TTU-Studio/tree/5fa183869a165f67e3e3f075bcd596bbe5f6d058). Le diff initial porte sur huit documents, sans changement du logiciel. Relevé du code, des tests et des PR. Aucun appel de génération, aucune mesure de qualité de modèle, aucun audit de compte utilisateur.

## Ce qui existe et ce qu’on en fait

| Zone | Constat vérifiable | Décision proposée et preuve à obtenir |
|---|---|---|
| Apprentissage | [47 fiches de cadrage](../../src/lib/sections/framing.ts), [styles](../../src/lib/sections/styles.ts), [filtres](../../src/lib/sections/prompt-filters.ts), [promptothèque](../../src/components/sections/prompt-library.tsx) | Réutiliser les identifiants et les exemples autorisés. Composer puis exporter une intention sans session, sans coût et sans perdre les variantes. |
| Parcours | [Deux disciplines et cinq étapes](../../src/lib/sections/registry.ts), [session du studio](../../src/components/app/studio-session.tsx), [accès Cloud](../../src/lib/render/cloud-subscription.ts) | Détacher les guides et la préparation du contrôle d’abonnement. Tester une première visite anonyme et le retour d’un utilisateur existant. |
| Catalogue | [48 entrées et 61 cartes](../../src/lib/outils/nombre.ts) dans la configuration crédits. [81 manifestes importés](../../src/lib/workflow-import/catalog.gen.ts) et [150 enregistrements d’export](../../workflows/index.json) | Ces nombres mesurent des objets différents. Aucun ne compte les modèles accessibles en direct. Garder les usages et les références, isoler la file Comfy. |
| Deux voies de calcul | [Router](../../src/lib/router/relay.ts) relaie les modèles autorisés. [Cloud](../../src/lib/render/client.ts) envoie puis suit des graphes. [Envoi direct](../../src/lib/envoi-direct/server.ts) transite encore par le stockage distant et Comfy. [Exécution locale](../../scripts/run-local.mjs) exige ComfyUI. | Réutiliser confirmation, erreurs, reçu et récupération. Ne pas importer tarifs, droits, identifiants ou authentification dans une autre voie. |
| Routes et domaine | [Proxy](../../src/proxy.ts), [classificateur](../../src/lib/comfy-proxy.ts) et [origine du studio](../../src/lib/studio-origin.ts) interviennent avant les pages. | Réserver les routes du studio avant le relais. Vérifier l’isolation par test local avant tout branchement. Conserver l’accès aux données de l’ancienne origine jusqu’à la fin de la migration. |
| Projets | [IndexedDB](../../src/lib/coffre/store.ts), [dossier lié](../../src/lib/coffre/link.ts), [ZIP](../../src/lib/coffre/export.ts), [import](../../src/lib/coffre/import.ts), [références nommées](../../src/lib/creation/named-references.ts) | Garder les originaux. L’import conserve les chemins présents et reconstruit certains index. Comparer références et octets dans un coffre neuf, y compris en cas de collision. |
| Reprise | [Journal](../../src/lib/cinema/journal.ts), [dépenses](../../src/lib/cinema/spend-ledger.ts), [suivi](../../src/lib/render/run.ts) | Conserver les reçus par origine et compte. Un ZIP du coffre ne vaut pas copie de toute la session. Simuler une coupure après soumission et vérifier qu’aucun second achat ne part. |
| Narration et son | [Uttu](../../src/lib/agent/uttu-comfy.ts) et [direction StoryWeave](../../src/lib/storyweave/direction-router.ts) dépendent du Router. [Montage](../../src/lib/montage/encode.ts) et [mastering](../../src/lib/son/master.ts) ont des traitements distincts. | Garder outils de montage et formats de projet. Isoler la mémoire de l’agent. Vérifier séparément l’export, la conservation de la piste originale et la présence de FFmpeg côté serveur. |
| Veille | Le [relevé du 22 novembre](../../src/lib/workflow-import/upstream/snapshot.json) contient 777 templates et 320 entrées Router. La [comparaison](../../src/lib/workflow-import/upstream.ts) connaît les formats Comfy. | Réutiliser le principe du relevé daté et du diff. Suivre les sources des éditeurs même s’ils sont absents de cet index. |
| Distribution | [MIT](../../LICENSE), [Next.js 16.4.6 et React 19.3.1](../../package.json), [Node 24](../../.nvmrc), [CI](../../.github/workflows/pages.yml) | Conserver le verrou de dépendances. Examiner les licences des modèles séparément. Une licence du dépôt ne vaut pas droit d’exploitation des poids. |

### Contrôle hors ligne du routage

Le proxy réserve le Router et le chemin exact des volumes. Le classificateur général considère le préfixe `api` comme relayable. Pour reproduire sans requête réseau, depuis la racine sous Node 24 :

```sh
node --input-type=module <<'JS'
import { classifyComfy } from './src/lib/comfy-proxy.ts'
for (const p of ['/api/son/master','/api/repere','/api/repere/mapillary','/api/native/jobs','/studio-native/jobs']) {
  const r = classifyComfy(new URL(p, 'http://localhost'))
  console.log(p, r.kind, r.upstream?.origin)
}
JS
```

Les quatre premiers chemins donnent `proxy https://cloud.comfy.org`, le dernier `ignore`. Le chemin natif est hypothétique. Ce constat porte sur la décision de routage seule. Il ne démontre aucun transfert en production. Avant le pilote, tester les routes locales, les chemins inconnus, la perte de connexion, le service worker et le retour après redirection avec des requêtes factices. Aucun média, jeton ou prompt local ne doit atteindre le relais.

## État initial des tests

[main, exécution 50560954855](https://github.com/eNudimmud/U-TTU-Studio/actions/runs/50560954855) et [PR 433, exécution 50858075843](https://github.com/eNudimmud/U-TTU-Studio/actions/runs/50858075843) montrent les mêmes échecs bloquants. Le statut de fusion Git et l’état des contrôles sont indépendants.

| Contrôle | Résultat initial | Suite |
|---|---|---|
| Node | 1 600 réussites, deux ignorés, deux échecs sur les deux révisions | Le test documentaire signale le comparatif du 20 décembre. Le test de voix reçoit un signal inchangé sur CI. Vérifier FFmpeg et ses filtres sur le runner. Le repli silencieux du code ne permet pas d’en déduire la cause. |
| Chrome ordinateur et mobile | Deux cas 3D restent à l’étape 3 sur 4. Deux cas StoryWeave perdent une intention de plan ou le choix de l’auditeur. | Rejouer les quatre scénarios sur les deux formats avec les doubles existants. Conserver assertions et traces. Un scénario de domaine est aussi passé après relance sur la PR. |
| Catalogue crédits, Firefox et WebKit | Succès des jobs dédiés | Ne couvre ni une inférence réelle ni une nouvelle voie native. |

```sh
npm ci
npm test
npm run typecheck
NEXT_PUBLIC_GPU_QUEUE=on npm run build
CI=1 NEXT_PUBLIC_GPU_QUEUE=on PLAYWRIGHT_CHANNEL=chrome npx playwright test e2e/reperage-3d.spec.ts e2e/storyweave-direction.spec.ts e2e/storyweave-regard.spec.ts --project=desktop --project=mobile
```

## Travaux concurrents au 26 décembre

| PR ou issue | À préserver |
|---|---|
| [#433](https://github.com/eNudimmud/U-TTU-Studio/pull/433) | Refonte documentaire et suivi. La branche principale reste distincte. |
| [#432](https://github.com/eNudimmud/U-TTU-Studio/pull/432) | Onze mises à jour npm. Garder les résultats de référence sur le verrou courant. |
| [#427](https://github.com/eNudimmud/U-TTU-Studio/pull/427) et [#423](https://github.com/eNudimmud/U-TTU-Studio/pull/423) | Volumes, caméra, dialogues, prises et assemblage. Comparer leurs changements avant de toucher repérage, voix ou textes. |
| [#366](https://github.com/eNudimmud/U-TTU-Studio/pull/366) et [#328](https://github.com/eNudimmud/U-TTU-Studio/pull/328) | Branches intermédiaires. Vérifier doublons avant de reprendre les images Anime ou les outils de jeu déjà partiellement présents dans les imports. |
| [#327](https://github.com/eNudimmud/U-TTU-Studio/pull/327), [#326](https://github.com/eNudimmud/U-TTU-Studio/pull/326), [#323](https://github.com/eNudimmud/U-TTU-Studio/pull/323), [#319](https://github.com/eNudimmud/U-TTU-Studio/pull/319) | Maquettes à consulter pour la recherche UX. Aucune intégration implicite. |
| [#214](https://github.com/eNudimmud/U-TTU-Studio/issues/214) et [#216](https://github.com/eNudimmud/U-TTU-Studio/issues/216) | Distinguer écriture et approbation. Garder le fil de suivi et joindre les preuves dans la PR. |

[Plan actif](ROADMAP.md) · [Dernier état et prochain lot](CHECKPOINT.json)

## Contrôle après ajout du registre · 26 décembre

Sur [a0c5eab](https://github.com/eNudimmud/U-TTU-Studio/commit/a0c5eab1ae9b6562e6dc4bb598a84ad36f2b35e8), les contrôles documentaires passent. [La CI](https://github.com/eNudimmud/U-TTU-Studio/actions/runs/51911824245) reproduit l’échec de la voix et les quatre cas de repérage et de direction sur Chrome ordinateur et mobile. Les suites crédits et fiabilité Firefox et WebKit passent. Sur [a762bac](https://github.com/eNudimmud/U-TTU-Studio/actions/runs/51970447935/job/160683901609), les dix tests du registre passent sur GitHub. L’échec vocal reste le seul échec unitaire à cette révision. Le job s’arrête avant le contrôle TypeScript.

En local sous Node 24, la suite comprenant le [cas de comparaison des prises](../../tests/frontier-takes.test.ts) donne 1 613 réussites, deux contrôles ignorés et zéro échec. Les deux contrôles ignorés requièrent respectivement Blender et un bundle Next déjà construit. TypeScript et la synchronisation de la matrice passent. Ces résultats ne constituent pas un essai de rendu ni une validation visuelle de l’interface.

Les deux relevés des pages publiques et les cinq sources encore illisibles sont consignés dans [CHECKPOINT.json](CHECKPOINT.json). Les deux changements de texte détectés sur les catalogues Hugging Face et Replicate ne fournissent aucune preuve suffisante de changement de modèle. Le registre n’a activé aucune voie.
