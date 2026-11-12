# Plan — phase 2

Phase 1 livrée : intention, inventaire, architecture, maquettes. Aucune de ces PR n’est à écrire dans la phase 1. Aucune ne touche la PR #112. Pas de force-push. Pas de rendu payant : les tests Comfy restent simulés. JD fusionne.

Chaque PR est assez petite pour se relire seule. « Petit » : un module et ses tests. « Moyen » : un parcours, quatre fenêtres, captures. « Large » : les deux mémoires du projet. L’effort est celui du changement, pas un calendrier.

Ordre : 1, puis 2, puis 3 et 4 (peuvent se suivre de près), puis 5, 6, 7, 8, 9. La 10 ferme la série. La 1 peut partir seule, tout de suite : elle ne dépend pas de la coquille.

## 1. Dire que l’abonnement Comfy est inactif

**But.** Quand Comfy répond 402 avec `subscription_required` ou `api.subscription_required`, l’écran dit, en français, que l’abonnement Comfy Cloud est inactif même si des crédits s’affichent, et donne le lien public pour le réactiver. Jamais le corps brut.

**Aujourd’hui.** `src/lib/render/client.ts` (vers les lignes 257–281) ne traduit pas ce code. Si le type n’est pas dans l’en-tête `x-comfy-error-type` ni dans `error_type` / `code` / `error.type` / `error.code`, la phrase affichée est « La cause exacte n'a pas été transmise ». Le relais (`src/lib/comfy-proxy.ts`, vers 624–638) journalise déjà un code sûr (`[comfy-prompt-402]`) et renvoie le corps tel quel. Il ne pose pas ce code dans un en-tête que le navigateur peut lire. `src/lib/render/fail.ts` laisse passer le message 402 déjà filtré (correctif fusionné, PR #267). Il ne le reformule pas.

**PR.** Lire le code déjà allowlisté. S’il vaut `subscription_required`, message fixe, code d’erreur `subscription`, bouton de relance éteint. Faire porter le même code par un en-tête de réponse sûr, pour le cas où le JSON ne le place pas dans les champs déjà lus. Aucun corps brut, aucune clé, aucun prompt dans le message ni dans le journal.

**Hors de cette PR.** Le 402 « crédits insuffisants » reste la phrase déjà écrite. Aucun appel ne réactive l’abonnement : le lien ouvre la page de tarifs déjà utilisée par le studio. Aucun appel réel. La clé Comfy reste dans le navigateur.

**Doublon.** La PR #264 est ouverte. Elle redit le correctif déjà fusionné (#267, avec #263 et #268) : montrer le 402 au lieu de le masquer en échec de cloud. Ne pas l’étendre. Ne pas empiler dessus. À fermer comme doublon, décision de JD.

**Effort.** Petit. **Risque.** Faible, si le test couvre les corps : type absent, `insufficient_credits`, `subscription_required`, `api.subscription_required`.

## 2. Une coquille, les anciennes adresses tiennent

**But.** `/studio` montre le sélecteur, le fil Personnage › Décor › Plan › Montage › Finaliser, le rail, la Promptothèque. L’entrée Film quitte la barre.

**Garder.** Les routes `/studio/cinema` et `/studio/anime` deviennent des alias. Les hash `#prise`, `#montage`, `#outils/…` et `/studio/legacy` atterrissent sur le bon pas, avec le projet s’il est dans le lien. Les composants Film, Cinéma et Anime ne sont pas supprimés dans cette PR : la coquille les appelle.

**Effort.** Moyen. **Risque.** Les e2e visent encore `/studio/legacy` et les sections. Les mettre à jour dans la même PR, avec Comfy simulé. `studio-session.tsx` est un point de conflit : le moins de diff possible.

## 3. Les mots du fil

**But.** Dans l’établi français : Personnage, Décor, Plan, Montage, Finaliser. Anglais, allemand, espagnol dans le même changement, avec les clés déjà présentes quand elles existent. Look, Standard, lanterne et Rythme anime ne reviennent pas comme libellés. « Gratuit » quitte la carte d’import ; la carte dit que le fichier est déjà sur l’appareil et qu’aucun crédit ne part.

**Effort.** Petit. **Risque.** Un test d’ergonomie cherche encore « Cast » ou « Tourner ». Le faire échouer pour la nouvelle phrase, pas pour l’ancienne.

## 4. Promptothèque toujours là

**But.** Le panneau est dans l’écran, filtré par univers et par pas. Choisir une idée remplit le champ. Les 58 directions et leurs quatre textes restent. Finaliser n’en reçoit pas.

**Effort.** Moyen. **Risque.** Le composant `prompt-library.tsx` est déjà le bon contenu. Le déplacer, ne pas le réécrire.

## 5. Les outils dans le pas

**But.** « Plus d’outils » fermé, liste de l’inventaire pour ce pas. Nœuds partenaires masqués. Outils non branchés masqués. Chaque bouton éteint a sa raison visible (`aria-describedby`). Les devis restent ceux du registre, formulés « ≈ X crédits estimés ».

**Effort.** Moyen. **Risque.** Le filtre `openWeightsOnly` de `src/lib/sections/tools.ts` est déjà le bon critère. La page `/studio` en production annonce 44 outils, donc des cartes partenaires : cette PR aligne l’accueil sur le mode poids ouverts, qui est la règle du dépôt.

## 6. Le rail et le dossier

**But.** Les projets du coffre s’affichent dans le rail. Relier Obsidian, exporter et importer restent sur `/mon-studio`, avec les mêmes limites (Chrome et Edge sur ordinateur ; ZIP ailleurs).

**Effort.** Petit, tant que le rail lit le coffre déjà écrit. **Risque.** Deux mémoires coexistent : `uttu-coffre` et le registre des sections (`src/lib/sections/model.ts`). Cette PR ne les fusionne pas. Elle montre les projets du coffre. La fusion est la PR 9.

## 7. Uttu et le guide, repliés

**But.** Un seul Uttu. Il propose, il ne lance pas. Le guide public reste à `/guide`. L’établi a un renvoi, pas une place dans la barre. Le dock de conversation sous Cinéma/Anime ne double plus la bulle.

**Effort.** Petit. **Risque.** Moyen si deux champs d’envoi restent montés. Un test doit trouver un seul champ.

## 8. Les deux peaux

**But.** La classe d’univers applique Obsidian Aureate ou la page encrée. Même DOM. Les maquettes de la phase 1 sont la référence visuelle, pas une feuille à copier au pixel. Vérifier 390×844, 844×390, 1024×600, 1280×800. Cibles d’au moins 44 px. La toile du logo ne devient pas un fond.

**Effort.** Moyen. **Risque.** Faible sur le comportement, réel sur le débordement. Captures dans la PR.

## 9. Une mémoire

**But.** Le personnage, le décor, la prise gardée, le montage et la bible s’écrivent dans `Projets/<slug>/`, lisibles par Obsidian, quel que soit l’univers. L’univers est un champ du projet. Les ZIP déjà exportés se réimportent.

**Effort.** Large. **Risque.** Le plus haut de la série. À ne pas commencer avant que la coquille soit relue. Prévoir un import de démonstration déjà dans le dépôt, et un test d’aller-retour ZIP. Aucune donnée de visiteur.

## 10. Repérage, maquette, storyboard, finition

**But.** Repérage et maquette 3D s’ouvrent depuis Décor et Plan. StoryWeave reste la page d’attente tant que `STORYBOARD_CLOSED` est vrai ; le lien `?storyboard=sw` reste. Finaliser appelle le graphe d’amélioration de la prise gardée (SeedVR2 en cinéma, Real-ESRGAN anime en anime) et refuse un graphe qui régénère. Le passage RTX du montage entier reste dans le code et hors écran tant que le mode poids ouverts est la règle, comme aujourd’hui où ce mode bascule déjà sur SeedVR2.

**Effort.** Moyen, en une PR par outil si la relecture l’exige. **Risque.** Régresser un parcours sans compte : repérage, maquette, timeline et export local doivent marcher sans Comfy.

## Règles pour chaque PR

- Branche dédiée depuis `main` à jour. Jamais #112. Jamais de force-push.
- `npm test` et `npm run typecheck` verts. E2E sur le parcours touché, Comfy simulé.
- Quatre fenêtres si l’écran change. Preuve dans la PR.
- Devis « ≈ X crédits estimés ». Bouton éteint avec sa raison. Aucun secret dans le diff ni dans les logs.
- JD dit oui avant une fusion.

## Décisions de JD

Tranchées pour la suite. La PR 1 n’en code que la phrase d’abonnement.

- Le coffre `uttu-coffre` et le registre des sections restent séparés jusqu’à la PR 9.
- Les anciennes adresses deviennent des alias qui redirigent (PR 2).
- StoryWeave reste derrière `STORYBOARD_CLOSED`. Le lien `?storyboard=sw` reste.
- Les modèles partenaires ne sont pas sur le premier écran. Poids ouverts Comfy seulement.
- Aucun prix sans un devis Comfy réel. La formule reste « ≈ X crédits estimés ».
- La PR #264 se ferme : elle répète le correctif déjà fusionné.

## Ce qui attend une mesure de JD

Les maquettes affichent ≈ 4 crédits estimés pour une image parce que les cartes Cinéma le disent déjà. Le plan affiche le bas de fourchette déjà au registre : ≈ 18 pour LTX-2.5, ≈ 8 pour Wan 2.2. Finaliser reprend les chiffres déjà écrits dans `finish.ts` (image ≈ 2 ou ≈ 1, vidéo ≈ 42 ou ≈ 3 pour 5 secondes). Ce n’est pas une mesure nouvelle de Qwen Image 2.1 en 1080p, ni du graphe WAI. Avant d’imprimer un chiffre sur le bouton du produit, un devis lu sur le compte de JD remplace l’illustration. Cette lecture n’est pas dans les PR ci-dessus.
