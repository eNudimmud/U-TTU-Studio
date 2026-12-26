# Plan de livraison · U*TTU Studio

[Manifeste](../../MANIFESTO.md) · [Audit](AUDIT.md) · [État du lot](CHECKPOINT.json) · [Reprise](WORK_HANDOFF.md)

**Premier résultat recherché** — Une personne prépare un plan sans compte, choisit le lieu du calcul, teste une configuration, réalise une prise puis la retrouve après redémarrage. Elle peut changer d’outil en conservant la prise originale. Le rendu actuel reste en service pendant cette transition.

Les phases ci-dessous ordonnent le travail. Les priorités [P0](../../registry/p0.json) et [P1](../../registry/p1.json) des fournisseurs fixent l’ordre de recherche. Les [spécialistes](../../registry/specialists.json) complètent ces deux groupes. Aucune inscription ne déclenche d’intégration. La partie locale de P7 est avancée en P1 à la demande du 26 décembre pour suivre les changements pendant la construction.

| Phase | Livrable concret | Critère pour passer à la suite |
|---|---|---|
| P0 · auditer | Inventaire de l’existant et des PR, données à protéger, tests de référence | Audit publié. Les anomalies historiques restent à reproduire avec leur environnement et les correctifs sont séparés. |
| P1 · qualifier | Matrice datée par voie d’accès, scénarios, contrôles natifs, veille et sélection hors ligne | Inconnues explicites, sources par profil, retrait simulé sans bascule, choix du pilote justifié. |
| P2a · isoler | Test de décision du proxy et de la frontière locale, maquette de [comparaison A/B dans le montage](ARCHITECTURE.md#le-plan-comme-point-de-départ) sur mobile et ordinateur | Aucune fuite vers le relais sur requêtes factices. Les parcours historiques autorisés passent. JD valide la maquette. |
| P2b · préparer | Réutiliser promptothèque, références et plans. Formuler et exporter une intention sans connexion | Une personne retrouve cadre, lumière, mouvement, texte, références et brouillon après export puis import. Zéro envoi. |
| P2c · exécuter à blanc | Contrats de tâche, coffre, estimation, confirmation, adaptateurs simulés et stockage des prises | Essais sur succès, refus, prix changé, délai, URL expirée, révocation et reprise après achat simulé. Jamais de doublon. |
| P3 · créer | Une famille image par deux voies, locale et directe, avec diagnostic et guide d’installation | Installation depuis zéro, preuve de rendu autorisé par voie, coût prévu et réel, mesures et export rouvert sur un autre poste. |
| P4 · déléguer | Hermes local ou serveur privé en client MCP. Outils explicitement autorisés et mémoire par projet | Même résultat manuel et assisté. Refus de l’outil révoqué, limites de coût et accès aux références testés. |
| P5 · produire | CINEMA puis ANIME puis 3D. IMAGE et AUDIO partagés | Reprendre un plan au curseur, comparer A et B, restaurer A après import sans décaler le son. Démonstrations ci-dessous, écrans validés, navigation clavier et tactile, traductions EN, FR, DE, ES. |
| P6 · installer | Parcours autonome local, cloud privé ou clé personnelle. Diagnostic, installation isolée, dépannage, mise à jour | Une personne neuve sait où vont ses données, peut déconnecter un service, sauvegarder, revenir en arrière et désinstaller sans perte. |
| P7 · diffuser | Radar relu, historique des coûts, changements et migrations publiés | Deux relevés réels comparés. Une alerte qualifiée, rejetée ou publiée par PR. Versions épinglées et ancien projet rouvert. |
| P8 · migrer | Lever le prérequis Comfy puis retirer les chemins devenus inutiles | Parité convenue, inventaire des références, reprise des reçus et octets vérifiés, retour à l’ancienne version testé, décision JD. |
| P9 · maintenir | Procédure de contribution avec exemple de profil et preuves | Un contributeur peut ajouter, mettre en quarantaine et retirer un profil sans toucher au rendu existant. |
| LAB · WORLDS | Comparer assets, Blender, Unity, Unreal et modèles de mondes | Garder ces essais à part tant que les formats, les droits et un parcours reproductible ne sont pas établis. |

## Choix proposés pour le premier essai

**Image en premier.** Une seule image et une modification ciblée permettent de tester les références, l’édition, les coûts et la reprise sans cumuler durée vidéo, encodage et son. Proposer FLUX.2 [klein] 4B pour comparer les voies [API](https://docs.bfl.ai/api-reference/models/generate-or-edit-an-image-with-flux2-%5Bklein%5D-4b) et [poids](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B) d’une même famille. Le matériel, les conditions du compte et le budget décideront du choix. Comparer les résultats visuellement sans supposer une identité pixel par pixel. Si les calques sont prioritaires, évaluer Seedream 5.5 et Nano Banana 3 dans un essai distinct de décomposition. Aucune commande d’installation ni dépense déclenchée.

**Vidéo ensuite.** Comparer Seedance, Kling, MiniMax, Omni, Wan et les autres candidats admissibles sur les mêmes références. Une action disponible seulement dans le site du fournisseur reste indiquée comme telle. Retenir les voies qui conservent le contrôle demandé. Un progrès d’Elo seul ne justifie pas un changement.

## Banc d’essai avant ouverture d’une voie

Geler un lot de médias autorisés, ses empreintes, la consigne exacte, l’opération, le format, les réglages et la révision. Même budget et même durée maximale pour chaque comparaison. Laisser vide la graine quand elle n’existe pas. Rejouer d’abord avec des réponses factices. Chaque essai payant exige un accord distinct. Journaliser échecs, refus, délai jusqu’au premier aperçu puis au fichier, coût facturé, pic mémoire, interventions et provenance. Évaluer à l’aveugle chaque critère de 0 (inutilisable) à 2 (livrable), avec 1 pour une correction nécessaire. Conserver les motifs et le fichier source. La fidélité des références, le consentement, les droits et le plafond de coût sont éliminatoires.

| Scénario | Entrée commune | Épreuve et contrôle |
|---|---|---|
| CINEMA | Deux cadres d’une serre au lever du jour, même veste rouge | Raccorder entrée et sortie, travelling lent. Vérifier caméra, lumière et tenue aux deux extrémités et au milieu. |
| ANIME | Planche originale, palette de six aplats, pose cible | Tourner la tête puis sourire. Vérifier ligne, couleurs, yeux et stabilité sur trois images. |
| Clip | Battements originaux autorisés et trois repères temporels | Découper trois prises. Mesurer le décalage des coupes et vérifier la conservation de la piste originale. |
| Publicité | Deux vues d’un flacon fictif, masque de fond, texte exact | Changer le fond seul. Examiner contours, alpha, lisibilité, identité et droits de diffusion. |
| Personnage | Portrait autorisé, profil et expression | Réutiliser l’identité dans deux décors sans mélanger visage, costume et style. |
| CGI | Volume gris, repère caméra et référence de matière | Appliquer la matière sans modifier le cadrage. Comparer silhouette, profondeur et reflets. |
| Jeu · laboratoire | Vues d’un même accessoire et budget de triangles | Réimporter le maillage texturé dans Blender. Mesurer échelle, UV, normales, triangles et portabilité. |

## Règles de livraison

Les guides publics expliquent objectifs, prérequis, coûts, données, test gratuit, diagnostic d’échec et retrait de la configuration. Une nouveauté rejoint un parcours existant lorsque son apport est démontré. La [stratégie de mise à jour](UPDATE_STRATEGY.md) décrit la qualification. Les [décisions techniques](ARCHITECTURE.md) détaillent la cible. Chaque lot laisse un commit, des preuves, ses limites et une action de reprise.
