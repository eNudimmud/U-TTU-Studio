# Studio clair — outils, accès et fluidité

Proposition du 12 novembre 2026 pour JD. **Conception à valider, pas une modification de l’application en production.** Référence : `main` au commit `44bdaa84b408204ac6dc1f3f9a241e905763a460`.

[Maquette interactive](../../public/previews/studio-clair.html) · [Inventaire exploitable](studio-catalogue-2026-11-12.json) · [Suivi partagé #216](https://github.com/eNudimmud/U-TTU-Studio/issues/216)

## Révision du 14 novembre 2026

Retour de JD : l’usage reste simple et organisé. La maquette du 12 novembre mélangeait les accès dans une seule liste et traitait Cinéma et Anime comme des styles. Ce n’est plus le cas.

- **Crédits d’abord.** L’accueil ouvre sur « Works with credits » : Comfy Router et nœuds partenaires, utilisables avec des crédits et sans abonnement. Le repérage et le montage, sans crédits, y sont aussi. Vingt-trois workflows seulement Cloud forment plus bas le groupe « Needs a subscription ». Plus de filtre d’accès sur une liste unique.
- **CINEMA et ANIME sont des univers d’abonnement**, pas des styles et pas des outils du catalogue. Chacun choisit ses modèles ; personne ne choisit un moteur dedans. CINEMA : Klein, Qwen, LTX, MiniMax H3, SeedVR2. ANIME : Krea 2 Turbo avec un LoRA de style, Wan 2.2 avec AniSora, LTX-2.5, finition Real-ESRGAN anime. Au clic, vérification d’abonnement sans écran d’achat. Sans abonnement, l’écran fermé de #317, dans les quatre langues : pas de repli vers un modèle à crédits, pas de bouton d’achat.
- **Conservé.** Création compacte, recherche, familles dans la zone crédits, variantes dans la fiche avec le nom du modèle et « ≈ X credits estimated », projet facultatif.
- **Allégé.** Les filtres d’accès, le menu des essentiels et les favoris quittent le premier écran. Les cibles tactiles font au moins 44 px. Copie en anglais par défaut, avec le sélecteur English / Français / Deutsch / Español. Le personnage est Uttu.

## Résultat recherché

Commencer par une intention ou un fichier, trouver une action immédiatement, connaître ses conditions d’accès avant de l’ouvrir et conserver ses sources en passant d’un outil à l’autre. Aucun projet obligatoire. Les étapes d’un film restent des repères facultatifs. Les fonctions avancées restent disponibles à la demande.

La maquette propose 47 actions regroupées à partir des raccords du dépôt, du repérage et du montage. Ce chiffre décrit la proposition d’organisation, **pas 47 outils validés en production**. Le sélecteur de modèles et les détails indiquent cette limite. Les sources importées dans la maquette restent en mémoire dans le navigateur ; seuls les favoris de démonstration sont conservés localement sous une clé distincte.

## Constats vérifiés

L’accueil, le catalogue, la fiche Détourer, le changement de langue et le refus d’accès Cinéma ont été inspectés dans la production, sans compte Comfy connecté ni génération. L’observation visuelle de production a été faite sur ordinateur ; elle ne constitue pas une mesure Android.

| Constat | Conséquence | Changement proposé |
| --- | --- | --- |
| Le catalogue démarre replié sous « Outils ». Recherche sous le formulaire et les sections. | Les actions existantes sont difficiles à découvrir. | Outils visibles sous une création compacte ; recherche immédiate et catégories explicites. |
| Rail « Pas encore de projet » et chaîne CAST/DÉCOR/PRISE/MONTAGE/FINALISER présents même pour détourer une image. | De l’espace utilisé sans aider l’action en cours ; impression de parcours obligatoire. | Projet facultatif dans un sélecteur ; étapes affichées dans le contexte du film. |
| Six cartes d’image textuelle, différenciées par leurs modèles. | Il faut connaître les moteurs pour choisir un geste simple. | Une action « Créer une image », modèles et spécialisations à l’intérieur. |
| La fiche Détourer présente une grande zone vide avant la source, puis plusieurs cadres imbriqués. | Action et entrée repoussées ; densité visuelle inutile. | Titre, source et action réunis ; aperçu seulement lorsqu’une source existe ; séparateurs légers. |
| Cinéma et Anime sont des univers, pas des styles. Depuis #317, un compte sans abonnement voit l’écran fermé au clic, sans repli. | La maquette du 12 novembre les avait réduits à un menu Style. | Deux entrées distinctes, marquées univers d’abonnement. Le clic vérifie l’abonnement et, sans abonnement, montre l’écran fermé en quatre langues. Aucun choix de moteur, aucun bouton d’achat. |
| « Repérer un lieu » figure dans les 28 « outils Comfy », alors que le repérage lui-même ne consomme pas de crédits Comfy. | Le libellé global ne décrit pas toutes les opérations. | Trois accès : Sans crédits / Crédits seuls / Abonnement + crédits. La génération d’un décor est distincte du repérage gratuit. |
| Le bloc d’entrée Storyboard reste en anglais après passage en français pendant cette session. | Rupture de compréhension. | Vérifier le rechargement des messages et les quatre langues dans le lot d’intégration. |

Les fichiers `app.css` (~231 Ko de source) et `studio-session.tsx` (~172 Ko) sont volumineux. Cela ne mesure ni les octets transférés ni la latence. `studio-app.tsx` différencie déjà les panneaux film par chargement différé ; les builders de graphes sont également chargés à la demande. La 3D utilise des imports dynamiques. Préserver ces gains. Les vignettes animées commencent actuellement à jouer lorsqu’elles deviennent visibles : sur mobile, proposer des images fixes et une lecture déclenchée par l’utilisateur. Ne pas attribuer tout ralentissement aux workflows Comfy sans mesure.

## Inventaire et accès

| Ensemble | Quantité | Portée |
| --- | ---: | --- |
| Entrées `OUTILS` | 81 | Inclut modèles alternatifs et entrées non raccordées. |
| Variantes ayant une route Router | 32 | Certaines regroupées sous une seule carte. |
| Actions visibles en mode crédits | 27 | + 1 action de repérage = 28 cartes à l’accueil observé. |
| Templates de l’index officiel consulté | 761 | Catalogue général Comfy ; aucune garantie de disponibilité sur le compte Cloud. |
| Actions de la maquette | 47 | Regroupement proposé ; inclut des parcours Cloud à requalifier. |

L’index officiel évolue pendant cette revue : une première lecture comportait 760 entrées, la lecture persistée en contient 761. L’inventaire JSON conserve le SHA de fichier `ea0a411d0c7c0d50ceb84cb9ff7209677e2e283d`, les identifiants, le rapprochement avec le dépôt, les actions proposées et douze candidats prioritaires. Ne pas assimiler `mediaType` de l’index à une sortie d’API : ce champ sert aussi aux vignettes, et plusieurs workflows vidéo/audio y sont décrits comme des images.

### Conditions officielles vérifiées le 12 novembre

| Exécution retenue | Libellé utilisateur | Coût / validation |
| --- | --- | --- |
| Opération locale du Studio | Sans crédits | Préciser la portée : repérage, assemblage ou export local. Pas de génération IA implicite. |
| Appel direct Comfy Router | Crédits seuls | Crédits à l’usage ; aucun abonnement requis. Disponibilité dépend aussi du modèle et du compte. |
| Workflow sur Comfy Cloud | Abonnement + crédits | Abonnement payant requis pour l’API ; crédits de calcul, plus les éventuels nœuds partenaires. |
| Workflow mixte exécuté sur Cloud | Abonnement + crédits | Afficher le détail GPU/partenaires dans le devis. Ce n’est pas un outil « crédits seuls » parce qu’il contient un nœud API. |

Sources officielles : [Router quickstart](https://docs.comfy.org/development/comfy-router/quickstart), [Cloud quickstart](https://docs.comfy.org/development/deploy/cloud), [crédits Comfy](https://support.comfy.org/articles/5846341390-how-credits-work-in-comfy), [catalogue Router et schémas](https://docs.comfy.org/development/comfy-router/reference), [index des templates](https://github.com/Comfy-Org/workflow_templates/blob/main/templates/index.json).

La classification doit venir de l’exécuteur réellement choisi. Exemple concret : `img-klein` appelle actuellement `openai/gpt-image-2` dans le mode crédits, et un workflow Klein dans le chemin GPU. Les sept ajouts Router de #318 réutilisent des champs `template` de catalogue qui ne décrivent pas leur moteur Router ; on ne doit pas en déduire sept alternatives GPU. La maquette exclut précisément ces fausses équivalences. Le nom commercial du modèle ne prouve ni son accès Router ni son installation Cloud.

### Compléter les fonctions utiles

| Priorité | Fonction | Candidats exacts / raccord à réaliser |
| --- | --- | --- |
| P0 | Rendre les outils déjà présents faciles à trouver | Catalogue unifié, accès par variante, modèle recommandé explicite, recherche par synonymes. |
| P1 | Transcription et sous-titres | `api_elevenLabs_speech_to_text` ; vraies sorties texte/segments, édition, SRT/VTT. L’entrée actuelle est non raccordée. |
| P1 | Nettoyer une voix | `api_elevenlabs_voice_isolation` ; comparer avec la séparation voix/musique existante, éviter un doublon. |
| P1 | Sélectionner et suivre un sujet | `utility_image_segment_sam3`, `utility_video_segment_sam3` ; masque réutilisable. |
| P1 | Pose et profondeur pour le cadrage | `utility_sdpose_ood_image_to_pose`, `utility_depth_anything3_image_depth_estimation` ; séparer composition, identité et textures. |
| P2 | Calques, pistes séparées et boucles | `image_qwen_image_layered`, `utility-audioseparation`, `template_sirolim_seamless_loop`. |
| P2 | Chaîne 3D et vectorisation | `api_hunyuan3d_model2uv`, `api_hunyuan3d_retopo_uv`, `api_ideogram_vector_1_image_to_svg` ; entrées/sorties dédiées, licence et accès à vérifier. |

Ces candidats existent dans l’index officiel consulté. Ils ne sont **pas** présentés comme exécutables dans la maquette. Avant de les ajouter : vérifier catalogue authentifié, classes de nœuds, modèles installés, schéma des entrées/sorties, limites, devis et résultat réel. Garder une seule action par usage ; les versions de modèles restent des choix internes. Conserver Genjutsu, les références réutilisables, la continuité des personnages, les décors guidés par 3D, la musique, la séparation audio et la finition dans ce recensement.

## Proposition d’interface

Navigation principale : **Créer · Mes créations · Projets**. L’accueil contient le champ de création compact, puis l’espace **Works with credits**. La recherche et les familles (Image, Retouche, Vidéo, Son & voix, 3D & décor, Montage) agissent dans cet espace. Les essentiels restent la première sélection, derrière un seul lien, pas un second filtre d’accès. Les favoris ne sont pas sur le premier écran.

Une fiche crédits liste seulement les variantes Router : nom du modèle et « ≈ X credits estimated » sur la même ligne. Le format reste replié. Une fiche Cloud ne promet pas un montant de crédits. Une source importée peut être réutilisée. Retour préserve la demande et le modèle. CINEMA et ANIME ne figurent pas dans ce sélecteur. Sous la zone crédits, deux cartes d’univers, puis le groupe **Needs a subscription**.

Le parcours film et le storyboard validé U1 restent disponibles dans Projets. Cette proposition ne remplace pas leur architecture. Un seul agent Uttu, contextuel, s’appuie sur les services existants. L’import d’un workflow personnel passe par l’espace avancé : analyser le JSON au format API, mapper les entrées et sorties, vérifier la compatibilité, afficher le devis. Aucun code arbitraire ni nœud manquant n’est supposé exécutable.

La liberté recherchée : importer, essayer une variante, revenir en arrière, comparer, dupliquer, réordonner et ranger après coup. Les originaux et prises gardées sont préservés. Un incident de génération n’interdit pas la navigation ou le montage ; une nouvelle soumission reste protégée contre les doublons. Comfy demeure le lieu de conservation principal avec cache local et résolution des médias selon le contrat existant.

## Contrat technique pour l’intégration

Rassembler la présentation dans un manifeste de capacités sans réécrire les clients Comfy. Il référence les `toolId`, gestes, routes et builders actuels.

```ts
type Access = 'local' | 'router-credits' | 'cloud-plan-credits';
type Availability = 'unchecked' | 'ready' | 'login-required'
  | 'plan-required' | 'credits-required' | 'missing-model'
  | 'maintenance' | 'unwired';
type ToolVariant = {
  id: string;
  toolId: string;
  executor: { kind: Access; modelId?: string; workflowId?: string };
  minimumPlan?: 'standard' | 'creator' | 'pro'; // seulement si vérifié
  inputKinds: string[];
  outputKinds: string[];
  availability: Availability;
  verifiedAt?: string;
};
```

Le filtre ne change pas les droits du compte. Distinguer déconnecté, abonnement absent, solde insuffisant, nœud manquant et service indisponible. Respecter le cache isolé par compte de #317. Pas de remplacement automatique après un 402. Pas de devis affiché comme zéro lorsqu’il est inconnu ; pas de promesse « aucun débit sans résultat » que le prestataire ne garantit pas. Vérifier `charges_on_policy_rejection` lorsque l’API le fournit. Confirmer le devis réel avant le lancement et conserver l’identifiant d’idempotence lors des reprises.

Le catalogue Router authentifié fournit pagination et ETag ; l’inventaire public sert de base documentaire, puis l’accès du compte confirme les variantes. Toute nouvelle sortie (texte, SVG, masque, mesh) reçoit un adaptateur et une vraie validation. La documentation Comfy marque désormais v1 comme dépréciée : noter la compatibilité dans un lot séparé, sans mélanger migration API et refonte visuelle.

## Lots livrables après validation de la direction

| Lot | Livrable | Acceptation |
| --- | --- | --- |
| 1 — Catalogue et accès | Manifeste, recherche, familles dans l’espace crédits, univers CINEMA et ANIME à part, workflows Cloud groupés plus bas | Détourer, voix et montage trouvables sans abonnement ; Genjutsu reste dans le groupe abonnement ; aucun moteur d’univers proposé comme style. |
| 2 — Surface de travail | En-tête réduit, projets facultatifs, fiche outil simplifiée, contexte préservé | Du fichier à l’action en deux interactions hors saisie ; retour et changement d’outil sans perte. Quatre langues. |
| 3 — Fluidité | Mesure initiale puis découpage ciblé, vignettes fixes sur mobile, chargement à la demande | Aucune dépendance 3D/export ou série de vidéos chargée pour consulter le catalogue. Comparaison avant/après sur même build et mêmes conditions. |
| 4 — Couverture fonctionnelle | Candidats P1 puis P2, et import de workflow | Disponibilité, coût, qualité de sortie, reprise et archivage prouvés avant ouverture d’un outil. |

Objectifs de performance à mesurer, pas résultats acquis : LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 au p75 lorsque des mesures terrain existent ; recherche/navigation locale réactive sous 100 ms en profil de référence. Avant/après : Android Chrome, 390×844 et paysage, CPU/réseau identiques, cache froid puis chaud. Séparer upload, attente de file, calcul, récupération et affichage ; l’optimisation de l’interface ne réduit pas automatiquement le temps GPU. Ne pas extrapoler la rapidité de cette maquette statique au Studio React.

## Preuves et limites de cette livraison

- HTML statique isolé dans `public/previews/`, non relié à la navigation produit. Aucun composant `src/`, contrat Comfy ou donnée utilisateur modifié.
- Inventaire produit à partir des modules du commit audité, puis rapproché de l’index officiel. Le mode crédits a bien 27 actions de catalogue et un repérage.
- Prototype : filtres, recherche sans accents, favoris, fiche, choix du moteur, demande, récapitulatif sans envoi, sources locales, projet de démonstration et analyse locale d’un workflow.
- CSP interdit les connexions réseau de script et les soumissions de formulaires. Aucun SDK, police externe, vidéo automatique ou appel payant ajouté.
- Déploiement Vercel de la première version : réussi ; HTML récupéré avec HTTP 200 par le connecteur autorisé. La révision du 14 novembre a été relue dans un navigateur local, hors preview protégée : accueil 1440×900, fiche crédits avec les variantes, cartes CINEMA et ANIME, accueil 390×844 et fiche mobile. Le clic sur un univers aboutit à l’écran fermé en anglais, français, allemand et espagnol, sans bouton d’achat. Aucun rendu Comfy réel exécuté. Disponibilité GPU, tarifs finaux et qualité des sorties restent à vérifier avec le compte Comfy et un budget convenu.

La décision demandée à JD porte sur cette organisation et la légèreté de l’interface. La fusion et les tests payants restent des décisions distinctes. Aucun changement de #112.
