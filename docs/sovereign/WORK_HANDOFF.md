# Reprendre le travail sur U*TTU Studio

1. Lire le [dernier point enregistré](CHECKPOINT.json). Synchroniser origin, vérifier la branche, le SHA, le diff depuis main et les autres PR. Si un autre auteur a avancé, réconcilier les travaux. Ne pas écraser sa branche.
2. Lire [README](../../README.md), [manifeste](../../MANIFESTO.md), [audit](AUDIT.md), [architecture](ARCHITECTURE.md), [roadmap](ROADMAP.md) et [veille](UPDATE_STRATEGY.md). Le code et les tests décrivent l’application actuelle. La cible du 26 décembre remplace le passage obligatoire par Comfy et la liste fixe du 20 décembre.
3. Reprendre uniquement l’action indiquée par `next`. Vérifier ce qui a changé depuis le relevé. Distinguer mandat de recherche, maquette, autorisation de branchement, de génération et de fusion.
4. Lancer les contrôles adaptés, enregistrer résultat et limites. Ajouter dans `history` le SHA de départ, les sources, la décision et les tests. La révision de sortie est le commit qui contient cette entrée, retrouvable par `git log -- docs/sovereign/CHECKPOINT.json`. Elle devient le point de départ de l’entrée suivante.
5. Mettre à jour la PR de travail avec une preuve vérifiable. Conserver les références aux [échanges de suivi](https://github.com/eNudimmud/U-TTU-Studio/issues/216) et au [protocole](../implementation/README.md). Préserver les fichiers d’autres auteurs et les versions utilisateur.

Aucune clé, donnée de compte, URL de sortie signée ou création privée dans Git. Utiliser des doubles locaux. Soumettre la maquette à JD avant modification de l’interface. Accord explicite pour toute dépense, nouvelle connexion opérationnelle, dépendance sensible, modification de production ou fusion. Un fournisseur ajouté au registre de recherche ne reçoit aucun accès.
