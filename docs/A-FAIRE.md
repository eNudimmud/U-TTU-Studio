> **En pause (20 déc. 2026) :** cette liste précède le pivot produit validé dans [`docs/PIVOT-2026-12.md`](./PIVOT-2026-12.md).

# U*TTU Studio — choses à faire (liste ouverte le 2 déc. 2026)

Signalés par JD. Rien n'est encore audité ni lancé.

## 1. Pastille Uttu
- Constat : la pastille ne permet plus de parler à Uttu sur le studio (prod www.uttu-studio.app).
- À auditer : ouverture de la pastille, envoi d'un message, réponse reçue ou non, erreurs réseau ou console, à 390 et 1280 px.

## 2. StoryWeave
- Constat : l'outil est encore complètement foireux, car le modèle de langage n'est pas dans la boucle. C'est trop scripté : il ne s'adapte pas et ne cerne pas l'intention.
- À auditer : où le parcours suit un script fixe au lieu d'appeler le modèle de langage, et ce qu'il fait d'une demande qui sort des cas prévus (plusieurs langues, cas génériques, sans scénario codé en dur).

## 3. BlockOut (repérage en volumes, PR #427, en pause)
- Constat : loin d'être au niveau des outils pro ; travail arrêté par JD le 2 déc. à 06:42.
- Défauts déjà mesurés : /workspace/verify-2b87cd4b/REPORT.md (rendu sans la lumière de l'atelier, ciel presque noir ; caméra basse qui ne peut pas lancer le rendu ; coupures de la mise en page à 390 px).

## 4. Autres outils testés sans résultat
- Constat : JD a testé d'autres outils qui n'ont rien donné.
- Outils concernés : à préciser par JD.

## 5. Piste : Hy3D 3.6 (Tencent Hunyuan) pour le Plateau
- Source : https://x.com/ComfyUI/status/2128205948548423745 (veille ComfyUI, 2 déc. 2026).
- Ce que c'est : disponible dans ComfyUI et sur Comfy Cloud via Partner Nodes ; génère de la 3D à partir d'une image, de plusieurs vues ou d'un texte (jusqu'à 2M faces, textures 8K, cartes PBR).
- Idée : fabriquer des décors et accessoires 3D pour le Plateau (previz) avant la Prise.
- À vérifier avant tout : coût Comfy Cloud réel, qualité, et intégration avec BlockOut / Repérage.
