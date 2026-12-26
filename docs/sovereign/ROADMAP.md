# Roadmap séquentielle
Chaque phase exige preuves, critères d'acceptation et mise à jour du checkpoint. Pas de développement dispersé. Audit initial consigné dans [AUDIT.md](AUDIT.md). Voir le [checkpoint](CHECKPOINT.json) pour le travail en cours.
| Phase | Livrable | Porte de sortie |
|---|---|---|
| P0 | Audit du HEAD, PR ouvertes, architecture, UX, dépendances, données, tests, licence ; inventaire réutiliser/migrer/retirer | baseline reproductible, risques et décisions approuvés |
| P1 | Recherche upstream : image, vidéo, anime, 3D, audio ; Hermes/MCP | fiches sourcées, versions, coûts, licences, interfaces, benchmark plan ; choix JD |
| P2 | Core minimal, manifeste, adaptateurs, jobs, assets, secrets | contrats testés, aucun Comfy requis, mocks et reprise |
| P3 | Tranche verticale native : un modèle local et une API directe, sélection après P1 | installation propre, génération réelle autorisée, export, erreurs et coût vérifiés |
| P4 | Hermes optionnel local/cloud, outils MCP et mémoire de projet | même capacités manuelles/agent, permissions et budget testés |
| P5 | Workspaces CINEMA, ANIME, 3D puis IMAGE/AUDIO selon audit | parcours complets, contrôles natifs, références et projets préservés, UX desktop/mobile |
| P6 | Setup souverain guidé, diagnostic, installation et mise à jour | utilisateur neuf réalise installation et première création ; rollback et export |
| P7 | Intelligence Engine, registre versionné, Radar public | changement upstream simulé détecté, qualifié, testé, publié et réversible |
| P8 | Migration finale et retrait Comfy obligatoire | parité convenue, données migrées, aucun abonnement Comfy requis, validation JD |
| P9 | Écosystème ouvert, contributions, documentation et maintenance | guide contributeur, tests et gouvernance |
| LAB | WORLDS / jeux / simulations | recherche séparée ; aucune promesse produit avant validation |
## Méthode
Lots petits et verticaux. Ne pas confondre mock et preuve réelle. Mesurer qualité, fidélité, latence, coût, VRAM, installation, interventions et confidentialité. Pas de dépenses sans accord. Pas de merge sans accord explicite. Conserver historique et production stable. Le plan peut évoluer par décision documentée, jamais par dérive silencieuse.

