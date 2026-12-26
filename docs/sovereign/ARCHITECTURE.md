# Architecture · de l’intention à la prise

[État observé](AUDIT.md) · [Matrice](../../registry/README.md) · [Plan de livraison](ROADMAP.md)

**Sur cette branche**, Node charge le registre, explique des correspondances, décrit des commandes et compare des publications. Ces outils fonctionnent en dehors de l’application Next.js. Aucun chemin de génération n’a été ajouté. Le schéma suivant présente la cible.

```mermaid
flowchart TD
  C["Créateur"] --> U["Studio"]
  C --> H["Hermes facultatif"]
  H --> M["Outils MCP autorisés"]
  U --> P["Intention et références"]
  M --> P
  R["Registre approuvé"] --> P
  P --> V{"Contrat valide ?"}
  V -->|Non| U
  V -->|Oui| D["Destination et devis"]
  D --> A{"Accord valide ?"}
  A -->|Non| U
  A -->|Oui| T["Journal des tâches"]
  T --> L["Calcul local"]
  T --> S["Serveur privé"]
  T --> F["Service choisi"]
  L --> B["Médiathèque du projet"]
  S --> B
  F --> B
  B --> U
```

## Décisions du 26 décembre

| Décision | Conséquence pour le développement |
|---|---|
| Raisonner par intention et opération | CINEMA, ANIME et 3D sont des espaces de production. IMAGE et AUDIO sont partagés. Les modèles restent accessibles et verrouillables dans une prise. |
| Préserver le workflow natif | Examiner dans l’ordre API officielle, SDK, MCP ou outils documentés, poids hébergés par l’utilisateur, agrégateur puis graphe Comfy. Une meilleure qualité, une exigence locale, le coût, la latence, la fiabilité ou un contrôle exclusif peuvent modifier cet ordre. Documenter le gain. |
| Distinguer modèle, accès et action | Une offre web, une clé personnelle, une région et un serveur MCP peuvent donner accès à des opérations différentes. Montrer le destinataire réel, y compris un sous-traitant choisi par un paramètre. |
| Garder le contrôle dans le studio | Une étape manuelle ne requiert aucun agent. L’agent partage les mêmes permissions et la même demande d’accord. Aucun changement implicite de compte, de modèle, de route ou de prix, y compris à la baisse. |
| Séparer recherche et exécution | Une fiche documentée reste consultable. Un adaptateur, des essais et une validation sont nécessaires pour le rendu. Un projet ouvert conserve sa version et ses reçus. |
| Migrer par étapes | Garder projets, timeline, bibliothèque, originaux et formats. Faire une copie contrôlée avant de changer de domaine ou de stockage. Retirer les dépendances historiques uniquement après reprise vérifiée. |

## Le plan comme point de départ

Dans la maquette proposée, la personne ouvre un plan du montage. Elle retrouve son intention, ses références et la prise actuelle. Elle peut comparer une variante directement à cet endroit. Le choix du modèle reste accessible, avec son lieu d’exécution et ses coûts. Les réglages spécifiques s’ouvrent à la demande.

### Ce que l’équipe peut reprendre de Pollo AI

Observation des pages publiques de l’éditeur le 26 décembre 2026. Aucun compte connecté ni essai de rendu. Pollo est une référence d’ergonomie. Aucune connexion à ses services n’est incluse.

| Fonction présentée par Pollo | Adaptation proposée pour U*TTU | Critère d’acceptation |
|---|---|---|
| [Director](https://pollo.ai/pollo-director) conserve les réglages par clip, compare les prises et utilise les images de raccord | Ouvrir « Autre prise » au curseur. Conserver A, préparer B et montrer les différences de référence, contrôle, fournisseur et prix. | Comparer au même instant, revenir à A après fermeture, préserver les autres plans. Réutiliser une image de raccord uniquement si l’opération la prend en charge. |
| [Cinema](https://pollo.ai/cinema) associe optique, mouvement, lumière et références | Relier les [fiches de cadrage](../../src/lib/sections/framing.ts) à la prise. Distinguer consigne écrite, paramètre natif et résultat observé. | Si la focale est une indication de style, l’écran dit « ajouté au prompt ». Ne jamais afficher un contrôle physique fictif. |
| [Agent](https://pollo.ai/agent) accompagne un objectif et permet de reprendre les éléments intermédiaires | Une personne peut récupérer un personnage, un décor ou une consigne depuis le projet, avec ou sans Hermes. | La fermeture du dialogue laisse la scène, ses références et chaque fichier éditables. |
| [MCP](https://pollo.ai/mcp) relie les actions de l’agent et l’espace de montage | Hermes propose les changements du plan sélectionné. Le même projet local sert à l’édition manuelle. | Aucun verrouillage dans la conversation. Une proposition est refusée si le projet a changé depuis sa préparation. Seule l’acceptation applique le changement. |

### Cas témoin · une serre à l’aube

Trois plans durent cinq secondes chacun. Pour le deuxième, la réalisatrice veut comparer un travelling à sa prise fixe. Le [montage actuel](../../src/lib/coffre/montage.ts) enchaîne les prises retenues. Lui passer A et B allonge le film à vingt secondes. Le [test hors ligne](../../tests/frontier-takes.test.ts) vérifie qu’en conservant les deux sources et en donnant seulement la sélection au [constructeur du montage](../../src/lib/montage/from-takes.ts), le passage A → B → A tient quinze secondes. Ce test couvre l’assemblage. L’interface, la persistance du choix et les raccords restent à développer.

- **Projet.** Conserver le plan, ses candidats et leur filiation. Chaque emplacement du montage référence une seule prise active. Deux occurrences du même plan peuvent garder des choix différents. Conserver les anciennes séries de prises consécutives lors de l’import.
- **Aperçu.** Afficher A et B à la même position. Le mode comparaison ne modifie ni le montage ni le solde. L’action « Utiliser B » change seulement l’occurrence sélectionnée.
- **Durées différentes.** Si B dure huit secondes, proposer de choisir cinq secondes ou de prolonger de trois secondes avec aperçu des décalages. Préserver par défaut les pistes son et sous-titres. Signaler tout décalage avant validation.
- **Raccord.** Mémoriser l’image source, la prise et sa position. Quand B remplace A, signaler les plans dépendants à revoir. Ne pas les régénérer.
- **Reprise.** Étendre les [versions StoryWeave](../../src/lib/storyweave/versions.ts) et la [timeline](../../src/lib/storyweave/timeline.ts) sans créer un second éditeur. Tester export, import, fermeture de l’agent et réouverture hors ligne.

## Des commandes adaptées au modèle

Le [descripteur de commandes](../../registry/selection.ts) est consultable en lecture seule. Confronter chaque groupe au contrat actuel du fournisseur et faire valider la maquette avant de construire le formulaire.

| Intention | Commandes proposées | Contrôle avant envoi |
|---|---|---|
| Séparer un personnage et son décor | Source, nombre de calques, aperçu superposé et export avec ordre et alpha | Pour Seedream 5.5, distinguer le fond du nombre total de sorties. Conserver le fichier aplati. |
| Relier deux plans | Cadre de départ et d’arrivée, durée, ratio, son et aperçu si disponibles | Vérifier les contraintes de cette combinaison. Pour Seedance, séparer version Flash, définition, encodage et région. |
| Faire jouer une référence | Zones distinctes pour identité, mouvement, tenue, son et caméra | Refuser une référence incompatible ou excédentaire en la nommant. Ne rien tronquer. |
| Éditer une image | Masque et aperçu de la zone conservée, extension du cadre ou édition par référence | Sur FLUX.1 Fill, noir préservé et blanc modifié. Sur Klein, vérifier les entrées de référence indépendamment. |
| Préparer un objet | Source texte ou image, géométrie, texture, caméra et format cible | Hy3D 3.6 interdit de combiner prompt et image dans la même tâche. Le matériau ne déplace pas la caméra. |

## Contrats pour P2 et P3

1. **Projet.** Conserver l’identifiant du plan, la version d’intention, les références nommées avec leurs rôles et droits, la route verrouillée, la révision du registre et les réglages natifs. Garder la graine uniquement si exposée. La reproductibilité exacte n’est jamais déduite de sa présence.
2. **Adaptateur.** Valider les entrées, annoncer le coût ou son incertitude, montrer compte, région, destinataire, fichiers transmis et conditions. Pour une dépense, exiger un plafond accepté et applicable. Recalculer après toute modification. La comparaison de devis du registre est locale. Le serveur devra lier la requête à une intention immuable, vérifier l’accord de son auteur et empêcher sa réutilisation.
3. **Tâche.** Écrire une intention de soumission durable avant l’envoi. Enregistrer l’identifiant fournisseur, l’état et le reçu. Une réponse perdue place la tâche en attente de rapprochement. Retrouver son état avant toute autre action. Si le service ne le permet pas, laisser choisir le créateur. Annuler uniquement sur demande et si pris en charge. Distinguer arrêt du calcul et remboursement.
4. **Résultat.** Récupérer avant expiration, vérifier la destination de téléchargement, le type, la taille et la lisibilité. Sauver localement l’original avec empreinte et provenance. Un aperçu, un lien temporaire ou un identifiant de tâche ne suffit pas. Une panne de téléchargement ne déclenche aucun nouveau rendu.
5. **Réouverture.** Restaurer références et prises dans un coffre de test vide. Vérifier les octets, les noms, les collisions, les dépendances et les droits avant de basculer. L’export exclut jetons, clés et URL signées. L’origine historique reste accessible tant que l’import n’est pas prouvé.

## Installation guidée visée

| Parcours | Préparation et test gratuit | Repli |
|---|---|---|
| Machine locale | Diagnostiquer OS, GPU, mémoire, stockage et licences. Proposer les artefacts épinglés et leur taille. Après accord, isoler les dépendances et vérifier le démarrage réseau coupé. | Garder l’environnement précédent. Si la mémoire manque, expliquer les compromis et attendre un choix. |
| Serveur privé | Identifier propriétaire, zone, stockage, chiffrement du transport et arrêt du calcul. Essai de santé sans média. | Révoquer la session, arrêter la ressource et contrôler la récupération du projet. Le calcul distant doit être signalé. |
| Fournisseur direct | Montrer la documentation, la procédure d’obtention et de révocation d’une clé, le périmètre demandé, les coûts et la politique de données. Tester l’accès en lecture si possible, sinon simuler. | Déconnecter et supprimer le secret local. Une suppression distante dépend du fournisseur. |

Les guides restent libres. Une connexion directe n’implique aucune garantie de confidentialité. Le mode local strict doit bloquer les sorties du processus de rendu, de la télémétrie, de l’agent et de la veille. Avant toute nouvelle route, éprouver le [risque de relais historique](AUDIT.md) dans le proxy réel et le service worker avec des requêtes factices.

## Hermes et MCP

[Hermes Agent](https://hermesagent.com/docs/user-guide/features/mcp) peut servir de client MCP sur la machine ou sur un serveur contrôlé. Commencer par la lecture du registre et la préparation d’un plan. Publier une liste minimale d’outils, limiter les permissions par projet et demander l’accord hors du modèle pour toute installation, dépense ou sortie de données. Un MCP tiers ne reçoit jamais par défaut la bibliothèque ou les secrets. Séparer mémoire d’agent et fichiers du projet. Une fiche, une page de veille et une réponse d’outil restent des données non fiables.

Le [contrat MCP des outils](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) et le [catalogue BFL Studio](https://docs.bfl.ai/api_integration/mcp_integration) servent de références. Un outil qui écrit dans une bibliothèque distante et consomme le solde d’une organisation ne remplace pas l’accès direct à Klein 4B. L’assistant expose cette différence avant tout choix.
