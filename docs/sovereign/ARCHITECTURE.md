# Architecture cible — proposition à valider par audit
## Frontières
UI Next.js réutilisable → registre de capacités et formulaires natifs → service d'exécution → adaptateurs API/SDK/MCP ou workers locaux/cloud. Hermes appelle les mêmes capacités via outils MCP ; il n'est ni moteur GPU ni dépendance obligatoire. Les opérations simples ne passent pas par un LLM. Un pipeline officiel peut être composé avec d'autres opérations sans graphe nodal imposé.
## Contrats
ModelManifest : identifiant stable, fournisseur, version, capacités, schéma des entrées/sorties, contraintes, contrôles natifs, modes d'exécution réellement disponibles, sources officielles, licence, coût daté, matériel, statut de validation, date et preuves. Les extensions spécifiques ne doivent pas être écrasées par un formulaire générique.
Adapter : validate, estimate (ou inconnu explicite), submit, status, result, cancel si supporté, health. Identifiant de tâche persistant, idempotence, erreurs typées, reprise après coupure ; jamais de relance payante implicite.
Asset : identifiant, chemin local ou URI autorisée, hash, type, provenance, droits, références, paramètres et version du modèle. Export/import portable ; préserver les projets existants et le canon visuel.
## Exécution et sécurité
Local : diagnostic OS/GPU/VRAM/disque, dépendances isolées et épinglées, pipelines upstream. Cloud personnel : worker authentifié, TLS, accès minimal, arrêt et coût explicites. API : clé utilisateur dans coffre local ou serveur privé, jamais dans logs ou bundle public. Aucun transfert silencieux ; afficher destination, coût et politique de données. Mode local strict bloque les sorties réseau non autorisées. MCP : permissions par outil, validation des entrées, isolation, confirmation des actions coûteuses et des installations. Contenu externe non fiable, jamais instruction privilégiée.
## Expérience
Onboarding : comprendre → choisir local/cloud/API → diagnostic → installer/configurer → tester → créer. Guides reproductibles et dépannage. CINEMA/ANIME : références, storyboard, plans, montage et finition ; 3D : génération, texture, export, Blender si validé ; IMAGE/AUDIO : outils dédiés. WORLDS : recherche seulement (Blender MCP, Unity, Unreal, Tripo, Meshy, modèles de mondes Google et autres à auditer).
## Préservation
Auditer StoryWeave, timeline, références, projets, i18n et UX avant réemploi. Ne pas supprimer Comfy historique avant parité minimale et migration testée. Ne pas maintenir deux cœurs concurrents indéfiniment.
## Qualification
Priorité upstream ; comparer les alternatives seulement si gain mesurable. Distinguer fonctionnalités UI fournisseur et fonctionnalités réellement exposées. Aucun modèle nommé ici n'est déclaré intégré. Vérifier versions, licences, matériel, qualité, coût, latence, reproductibilité et confidentialité.

