# Live Model Intelligence
Surveiller GitHub releases, Hugging Face, documentation, changelogs, SDK/API, MCP, tarifs, licences, sécurité et dépréciations officiels. Webhooks lorsque disponibles, polling périodique avec ETag/backoff sinon. Ne pas promettre du temps réel absolu.
Pipeline : détecter → enregistrer source/date/diff → dédupliquer → qualifier → proposer manifeste/adaptateur → tests isolés → PR → validation → publication versionnée → rollback.
Hermes peut assumer les rôles Sentinel, Researcher, Integrator, Benchmark, Guardian, Archivist, Curator à la demande. Pas de nécessité de sept agents permanents.
Métadonnées à faible risque : actualisation automatique avec provenance et contrôle de schéma. Compatibilité SDK/paramètres : tests contractuels et régression avant publication. Nouveau fournisseur, permissions, licence, dépendances sensibles ou rupture : validation humaine. Aucune fusion automatique sans autorisation JD ; aucun appel payant sans budget autorisé.
Canaux proposés : stable, edge, lab, frozen. Verrouiller les versions par projet ; prévenir les dépréciations ; migrations explicites et rollback. Registre signé ou vérifiable, versions et checksums ; ne jamais exécuter du code téléchargé sur simple annonce.
Tests : fixtures sans frais, contrats, erreurs, sécurité, compatibilité, puis smoke réel autorisé. Statuts discovered/researched/experimental/verified/deprecated/blocked. Afficher la date de vérification et ne pas confondre disponibilité et intégration.
Radar public gratuit : nouveautés pertinentes, sources, implications créatives, guides, alternatives locales et statut d'intégration. Veille interne et publication distinctes. Fréquences, budget et infrastructure à décider après audit.

