# RagDollz sur Comfy : une pièce = planche → 3D IA → GLB

15 nov. 2026, 05:40 (heure de Zurich). Rien n'a été dépensé : 0 crédit (voir § 6).

## 1. En bref

- **Oui, le workflow existe déjà nœud par nœud sur Comfy Cloud.** Il ne faut aucun nœud perso et aucun GPU. Un seul graphe fait tout : planche Nano Banana Pro, découpe en vues, Tripo multivue, GLB. Il passe la validation de Comfy (`dry_run` OK). Il est dans `ragdollz_piece_full_chain_api.json`.
- **Prix d'une pièce :** ≈ 38 crédits estimés pour la planche, plus ≈ 63 crédits estimés pour la 3D Tripo v3.1 standard, soit **≈ 101 crédits estimés**. En qualité « detailed », c'est ≈ 165 crédits estimés (38 + 127).
- **Prix d'un personnage :** pour le corps plus 6 pièces, puis le rig, il faut compter **≈ 760 crédits estimés** en standard et **≈ 1 210** en detailed. Le plafond de 400 ne suffit pas (§ 4).
- **Le blocage, c'est le paiement par le visiteur, pas le graphe.** Tripo n'est pas sur le Router. Pour qu'il paie la 3D avec ses propres crédits, il faut l'une de ces trois voies :
  - (a) le visiteur a un abonnement Comfy Cloud payant, et le studio lance le graphe sur cloud.comfy.org comme il le fait déjà pour PRISE ;
  - (b) un petit ComfyUI headless **sans GPU** qui reçoit la clé du visiteur dans `extra_data` ;
  - (c) appeler directement `api.comfy.org/proxy/tripo/...` avec la clé du visiteur, mais cette voie n'est pas documentée pour des tiers.

## 2. Ce qui marche aujourd'hui pour un visiteur qui paie avec ses crédits

| Étape | Voie | Le visiteur paie lui-même ? |
|---|---|---|
| Planche multivue Nano Banana Pro | Router `vertexai/gemini-3-pro-image` | **Oui, avec ses crédits seuls**, sans abonnement. C'est le relais actuel du studio. |
| 3D IA de la pièce (Tripo, Rodin, Hunyuan3D 3.x, Meshy multi-image) | Partner Nodes, absents du Router | **Seulement avec un abonnement Comfy Cloud payant.** Il passe alors par `cloud.comfy.org/api/prompt`, avec sa clé dans `extra_data.api_key_comfy_org`. |
| 3D IA sur le Router | `stability/stable-fast-3d`, `stable-point-aware-3d` : une seule image, GLB | Oui, avec ses crédits seuls. La qualité est celle d'une maquette, insuffisante pour un personnage riggé. |
| Rig | `meshy/rigging` sur le Router (≈ 60 crédits), ou `TripoRigNode` (Partner Node, ≈ 53) | Meshy : oui, avec ses crédits seuls. Tripo : comme la 3D. |

D'où viennent ces conclusions :
- La doc Comfy est explicite : « API access requires a paid Comfy Cloud subscription ». Les Partner Nodes sont facturés à la clé passée dans `extra_data.api_key_comfy_org`.
- Le studio le sait déjà. Dans `src/lib/gpu-queue.ts`, on lit : « credits alone return 402 subscription_required ».
- `src/lib/render/client.ts` envoie déjà `extra_data.api_key_comfy_org` (ou `auth_token_comfy_org`) avec la même identité que l'en-tête. **La facturation à la clé du visiteur est donc déjà câblée.** Il manque seulement l'abonnement côté visiteur.
- Les meshy-6/7/7.1 du Router ne font que du *texte → 3D*. Leur image → 3D n'existe que via le Partner Node.

## 3. Nœuds 3D sur Comfy Cloud, avec devis gratuit

Tous les devis viennent d'`estimate_credits`, avec 4 vues en entrée, rien n'a été lancé. Tous les nœuds sortent un GLB.

| Nœud (class_type) | Entrée | Sortie | Devis |
|---|---|---|---|
| `TripoMultiviewToModelNode` v3.1, standard | 1 à 4 vues (face obligatoire, puis gauche, dos, droite) | GLB texturé + PBR | **≈ 63** |
| idem, en geometry et texture « detailed » | idem | GLB texturé, jusqu'à 2 M de faces | ≈ 127. **Mesuré 126,6** sur G*BOY le 11.11. |
| `TripoP1MultiviewToModelNode` (Tripo P1) | 2 à 4 vues | GLB texturé / géométrie seule | ≈ 106 / ≈ 84 |
| `TripoPSeriesMultiviewToModelNode` (P2, low-poly propre) | 1 à 4 vues | GLB ou FBX quad | ≈ 232 |
| `TripoImageToModelNodeV2` | 1 image | GLB texturé | ≈ 63 (mesuré) |
| `TripoSmartSegmentNode` / `TripoMeshCompleteNode` | un modèle Tripo | GLB par parties / pièce complétée | 116 / 105,5 (mesurés) |
| `TripoRigNode` (biped, Mixamo possible) | un modèle Tripo | GLB/FBX riggé | ≈ 53 (doc) |
| `Rodin3D_Gen25_Image` Regular High | 1 à 5 images | FILE_3D (glb), PBR | ≈ 158. Mesuré 316,5 en réglage plus haut. |
| `TencentImageToModelNode` (Hunyuan3D 3.0/3.1) | 1 face + gauche, droite, dos en option | GLB/OBJ texturé | ≈ 190 |
| `MeshyMultiImageToModelNode` (meshy-7.1) | 2 à 4 images | GLB/FBX texturé, A/T-pose possible | ≈ 362 |
| `MeshyImageToModelNode` / `MeshyRigModelNode` | 1 image / modèle Meshy | GLB, GLB riggé | non chiffré ici |
| **Open-weight, GPU Cloud** : modèles « Pixal3D Multi Views », « Pixal3D & TRELLIS.2 », « HY 3D 2.1 », « HY 3D 2.0 MV » | Pixal3D MV : **une planche 4 vues en une image**, découpée dans le graphe | GLB texturé PBR (Pixal3D, TRELLIS.2) ; mesh blanc (HY 2.x) | **0 crédit partenaire**, seulement du temps GPU pris sur l'abonnement Cloud |

## 4. Recommandation

**Nœud recommandé : `TripoMultiviewToModelNode` v3.1.**
- C'est le seul déjà testé dans notre pipeline (G*BOY, succès, GLB PBR).
- Il prend nos vues dans l'ordre exact de la planche.
- Il est le moins cher des multivues : ≈ 63 crédits estimés en standard.
- Ses sorties Tripo s'enchaînent avec `TripoRigNode` pour le rig.

Prix par pièce, planche comprise :
- **≈ 101 crédits estimés en standard** ;
- ≈ 165 crédits estimés en detailed.

Estimation pour un personnage (le corps nu plus 6 pièces, soit 7 planches et 7 3D, puis 1 rig) :

| Réglage | Planches (7 × ≈ 38) | 3D (7 ×) | Rig | Total |
|---|---|---|---|---|
| Standard | ≈ 266 | ≈ 441 | ≈ 53 | **≈ 760 crédits estimés** |
| Detailed | ≈ 266 | ≈ 889 | ≈ 53 | **≈ 1 208 crédits estimés** |
| Plafond 400 (standard) | | | | corps + 2 pièces + rig ≈ 356 |

Pour rester sous 400, il faudrait soit 3 pièces au plus, soit relever le plafond. À titre de comparaison, la voie G*BOY avec 13 planches et un Tripo a coûté 555,62.

Piste à tester gratuitement en crédits partenaire : le modèle **Pixal3D Multi Views**. Il prend directement une planche 4 vues, et Comfy le présente comme un graphe qui sort un GLB texturé. Il ne demande que du temps GPU Cloud. Si la qualité suit, la 3D d'une pièce ne coûterait presque que la planche. Il faut quand même l'abonnement Cloud.

## 5. Les graphes livrés

Tous sont au format API, avec des placeholders `{{...}}`, et tous ont passé le pré-contrôle Comfy.

- `ragdollz_piece_full_chain_api.json` : le **chaînage complet d'une pièce**. Il prend l'image du personnage et, en option, le rendu du corps ou de la couche précédente. Puis :
  - Nano Banana Pro produit une planche 4 vues en 21:9, 2K ;
  - `ImageScale` la ramène à 4200×1800 ;
  - 4 × `ImageCropV2` la découpent en face, gauche, dos et droite ;
  - Tripo v3.1 en fait la 3D, et `SaveGLB` sauve le GLB ;
  - la planche est aussi sauvée, pour la montrer au visiteur.

  Le prompt respecte notre règle : il ne décrit que ce qui se voit.
- `ragdollz_piece_4view_api.json` : la même chose à partir d'une planche déjà faite, par exemple générée par le Router puis envoyée.
- `ragdollz_piece_2view_api.json` : une planche face et dos, découpée puis passée à Tripo. C'est le graphe préparé pour le test.
- `candidates/*.json` : un graphe par nœud du tableau 3, ceux qui ont servi aux devis.
- `test_input/gboy_torso_sheet_2view.png` : la planche de test. C'est le t-shirt et le short de G*BOY, vue face et dos, d'après `texgen/ai/torso_*_a.png`. Le mannequin noir a été effacé sur la box, gratuitement, pour imiter une planche « vêtement seul ». Elle est déjà envoyée sur Comfy Cloud (`c46c9949…a230.png`).

**Leçon pour les planches :** les 13 planches G*BOY montrent les vêtements *portés* sur un mannequin, parce qu'elles servaient à projeter la texture. Pour une 3D IA pièce par pièce, il faut une planche où la pièce est **seule**, en effet « vêtement creux », sur fond blanc uni. Sinon Tripo modélise aussi les bras et les jambes. Le prompt du graphe complet le demande.

## 6. Le test réel

Il était prévu sur le graphe 2 vues avec Tripo v3.1 standard, devis ≈ 63 crédits, sous le plafond de 150. **Il n'a pas eu lieu.** Le serveur Comfy demande une confirmation de dépense, et elle est revenue « Cancelled — no credits were spent ». Je n'ai pas réessayé par une autre voie.

- **Crédits dépensés : 0.**
- Solde avant et après : je n'ai pas pu le lire. La variable `COMFY_ORG_API_KEY` n'est pas présente dans le shell de cette session, et l'outil Comfy n'a pas de lecture du solde. La dernière dépense du compte date de 02:47 (heure de Zurich) ; aucune après.
- Pour le lancer : le même appel `submit_workflow` avec le graphe `ragdollz_piece_2view_api.json` et l'image déjà envoyée, après le oui de JD dans la fenêtre de confirmation. Le devis est de ≈ 63 crédits estimés.

## 7. Ce qui bloque, et comment l'intégrer au studio

**Ce qui bloque :**
1. Le paiement de la 3D par un visiteur qui n'a pas d'abonnement Comfy Cloud. La planche, elle, est payable aujourd'hui via le Router.
2. Le budget : un personnage complet coûte ≈ 760 crédits estimés, contre un plafond de 400.
3. Rien ne prouve encore qu'une planche « pièce seule » donne une pièce propre et ajustable au corps. C'est le test à faire.

**Le studio a deux façons d'importer un outil Comfy :**
- un graphe API versionné dans `workflows/<onglet>/*.api.json`, enregistré dans `src/lib/workflows/registre.ts` et envoyé par `render/client.ts` à `cloud.comfy.org/api/prompt`, comme PRISE ;
- un lien App Mode ou partage `cloud.comfy.org/?share=...` (`comfy-stack.ts`, `resolveComfyShare`), comme C·micro.

L'App Mode ou le partage tourne dans le compte Cloud du visiteur, donc il faut aussi l'abonnement. Il ne lève pas le blocage.

**Plan proposé, sans code avant le oui de JD :**
1. **V1, rapide.** Ajouter `workflows/ragdollz/piece.api.json` (le graphe complet) et une étape par pièce dans l'espace RagDollz. Ouvrir cette étape **aux abonnés Cloud**, avec le même contrôle invisible que CINEMA et ANIME (`cloud-subscription.ts`). Les non-abonnés font la planche via le Router, voient l'aperçu, et la 3D reste fermée avec une explication courte.
2. **V2, crédits seuls, si JD veut ouvrir à tous.** Mettre un ComfyUI headless **CPU seulement** derrière le relais. Le graphe n'a que des nœuds API et des découpes, donc aucun GPU n'est nécessaire, ce qui coûte bien moins cher que le worker Modal GPU envisagé. Le visiteur y envoie sa clé dans `extra_data`, sans la stocker ni la journaliser. C'est la voie que la doc Comfy « API Key Integration » décrit. Elle demande juste « sufficient account credits ».
   - L'alternative (c), les routes `api.comfy.org/proxy/tripo/v3/...`, est techniquement possible : elles sont dans l'OpenAPI publique, avec `ApiKeyAuth`. Mais elles ne sont pas documentées pour un usage tiers et peuvent changer. Je ne la recommande pas sans accord de Comfy.
3. Avant de promettre quoi que ce soit aux visiteurs, faire **un vrai test d'une pièce** (≈ 63 à 101 crédits estimés), puis d'un corps et deux pièces assemblés (≈ 300 crédits estimés). On vérifie ainsi l'ajustement des pièces sur le corps.
