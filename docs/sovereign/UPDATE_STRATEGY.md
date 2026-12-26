# Veille, sélection et qualification

[Registre lisible](../../registry/README.md) · [Contrat typé](../../registry/index.ts) · [Sélection](../../registry/selection.ts) · [Sources surveillées](../../registry/watch.ts)

## Utiliser la branche sans clé ni génération

Depuis la racine avec Node 24, installer les dépendances verrouillées via `npm ci`. Les commandes ci-dessous fonctionnent ensuite sans réseau. Elles ne lisent ni compte ni créations.

```sh
node registry/cli.ts check
node registry/cli.ts show flux2-klein-local
node registry/cli.ts show flux2-klein-api
node registry/cli.ts specialists 3d
node registry/cli.ts explore '{"project":"advertising","operation":"layers","inputs":["image"],"output":"image","localOnly":true}'
node --test tests/frontier-registry.test.ts
```

`show` permet de comparer les fiches complètes, les champs inconnus et les commandes à envisager. `explore` indique les rapprochements et les exclusions. Pour demander deux images extrêmes, utiliser par exemple `{"project":"cinema","operation":"i2v","inputs":["image"],"output":"video","controls":["first-last"]}`. Pour limiter la recherche, renseigner `id`, `provider` ou `method`. Si la voie imposée est indisponible, la liste reste vide. Une référence explicite de trop ou une limite inconnue exclut la piste. L’exemple calques local retrouve Ming-Image Design Layer. La capacité de l’installer hors ligne reste à prouver.

Les critères obligatoires concernent l’opération, les modalités, les contrôles, le lieu de calcul, les droits, le temps et le budget. `localOnly` limite la recherche aux poids. Le filtrage du réseau appartient au futur exécuteur. `commercial` exige des droits instruits. `maxLatencyMs` requiert une mesure. `budget` attend une devise et un maximum en unités mineures, par exemple `{"currency":"CHF","maxMinor":100}`. Le CLI ne fournit aucun devis. Une recherche plafonnée reste donc vide. Les tarifs indicatifs ne garantissent aucun montant.

Les préférences de scénario, de direction artistique (`art`), de continuité et de finition classent les résultats par correspondance. Un coût ou délai comparable sert ensuite au classement, puis la méthode d’accès départage les égalités. Les capacités annoncées ne mesurent ni beauté ni fidélité. Les [scénarios](ROADMAP.md) servent à recueillir ces preuves. `selected` reste nul. La validation d’un devis ne soumet aucune requête.

## Lire les preuves

Une fiche possède une identité interne indépendante du nom marketing. `apiId` contient le sélecteur, le nom de déploiement de modèle ou le chemin explicitement documenté pour l’opération. Un nom d’URL ne suffit pas à prouver un accès. Les entrées ne forment pas un produit cartésien des capacités. La combinaison exacte doit passer la validation du futur adaptateur. `checked` date la lecture des sources, `published` une publication connue. Une date dans un identifiant ne suffit pas à renseigner cette dernière.

La maturité commerciale (`stable`, `preview`, `experimental`, `deprecated`) est indépendante du niveau de preuve. Le chargeur normalise les informations absentes à `null`. Une valeur inconnue n’indique ni gratuité, ni droit commercial, ni limite illimitée. Les listes de capacités contiennent uniquement les éléments relevés. Les notes conservent les restrictions en langage courant tant qu’un contrat exécutable manque. Une alternative compatible nécessite une comparaison de contrat et un essai.

| Niveau | Preuve ou conséquence |
|---|---|
| DISCOVERED | Signal, annonce à rapprocher d’une fiche ou classement. Exclu de la sélection. |
| DOCUMENTED | Documentation du produit, service ou dépôt cité. Consultation possible selon la voie. Aucun accès prouvé. |
| API_VERIFIED | Contrat vérifié sur la bonne révision et le bon service. Un contrôle de catalogue seul ne suffit pas. |
| TESTED | Contrat et génération réelle datée sur cette révision. Des poids locaux passent directement au test de rendu après contrôle du contrat. |
| PRODUCTION_READY | Conditions examinées, génération, non-régression, retour arrière et décision humaine documentés. L’activation reste un acte distinct. |
| DEGRADED | Qualité, coût ou disponibilité dégradés. Suspendre les nouveaux départs et conserver les reçus. |
| DEPRECATED | Retrait annoncé ou voie déconseillée. Préparer la migration avec accord. |
| UNAVAILABLE | Accès retiré dans le périmètre spécifié. Garder l’historique du plan. |

Les preuves comportent date, révision, verdict et référence vérifiable. Le schéma contrôle leur cohérence. Les relecteurs doivent ouvrir chaque pièce et vérifier l’auteur de l’approbation. Une simulation teste notre code et ne constitue jamais une preuve de génération.

## Lancer la veille sur une machine autorisée à sortir

```sh
node registry/cli.ts scan
node registry/cli.ts watch
```

Choisir `scan` pour un passage ponctuel ou un ordonnanceur externe. `watch` exécute un premier passage puis attend 24 heures après chaque relevé. Arrêt par Ctrl+C. Un seul processus par dossier. Aucune planification sur le compte du propriétaire ou en production. Garder la veille sur une machine distincte d’un poste strictement déconnecté.

Le lecteur interroge seulement les pages publiques de la liste revue dans `watch.ts`. Aucun lien de fiche ne devient une destination automatique. GET sans clé ni cookie, redirections refusées, 12 secondes et 2 Mo décodés au maximum par source. Le premier relevé lisible initialise une base. Les suivants comparent ETag si fourni et empreinte du texte normalisé. Les scripts et styles sont ignorés. Le journal et l’état restent dans `artifacts/frontier/`, ignoré par Git.

| Événement | Traitement |
|---|---|
| `baseline` | Premier état par URL. Lire la page avant de considérer sa couverture suffisante. |
| `proposal` | Sources, heure, révision du registre, profils potentiellement concernés, empreintes avant et après, extraits ajoutés et retirés, revue obligatoire. Les extraits sont du texte externe non fiable. |
| `source-error` | Garder le dernier relevé lisible. Contrôler redirection, accès, délais, format ou taille avant de conclure. Le passage ponctuel renvoie 2 si une source échoue. |
| Identique | Aucune nouvelle proposition. La date de lecture avance. |

Lire `review.jsonl` comme file de revue et conserver `state.json` entre deux passages. Les dossiers sont locaux et non synchronisés. Des pages dynamiques peuvent changer de navigation, masquer le contenu, renvoyer un écran de connexion ou rester inchangées malgré une nouvelle API. Les extraits sont limités. Revoir la page entière même si la différence ne contient aucun mot-clé. La portée est indicative. Les classements, catalogues partenaires et communautés servent à repérer une piste. Revenir chez le fournisseur avant toute promotion. La couverture des pages surveillées est volontairement plus étroite que celle des liens documentaires.

## Du signal à la livraison

1. Dédupliquer par URL et paire d’empreintes. Identifier la date d’effet, les comptes, versions, régions, paramètres et tarifs touchés. Un incident de service exige une corroboration.
2. Ouvrir un changement isolé. Conserver l’ancien identifiant, créer une nouvelle fiche si le contrat change et invalider les anciennes preuves. Mettre à jour `revision` puis régénérer `node registry/cli.ts matrix`.
3. Vérifier schéma, tests, types, devis, droits, destination, erreurs, reprises, import, annulation si disponible et retour à la révision précédente. Revoir les dépendances SDK, outils MCP et licences des poids.
4. Après autorisation, comparer une création réelle avec le témoin des scénarios. Publier les mesures et limites sans secret. Revue et accord avant activation ou fusion.
5. En cas de régression, suspendre la voie, revenir au couple registre et adaptateur approuvé, conserver les prises et avertir les projets épinglés. Présenter le changement de fournisseur ou de coût pour un nouvel accord. Ne jamais relancer une tâche déjà facturée.

Les notifications par webhook, la publication du radar public gratuit et les migrations guidées restent au plan. La veille actuelle ne change ni fichiers sources, ni versions installées, ni paramètres de production.
