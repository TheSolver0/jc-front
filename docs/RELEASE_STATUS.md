# JC — développement local, 30 décembre 2026

## Fonctionnalités disponibles
- Deux campagnes solo (19 missions), profil et progression sur appareil, export et sauvegarde distante facultative, compte et récupération.
- Salons privés de quatre joueurs, Course au chiffre avec cinq transmissions par manche, compte à rebours et échéance serveur, scores, historique, classement opt-in et décorations.
- Contacts sur consentement, invitations aux salons, notifications internes et statut d'activité.
- Socket.IO authentifié pour signaler immédiatement les changements aux comptes concernés. Le serveur HTTP fournit les états et le polling permet la reprise.
- Application d'administration réservée au rôle ADMIN, recherche, suspension/réactivation, journal, indicateurs opérationnels et analytics consentis.
- Boutique sandbox locale avec approbation/refus simulés, commande persistée et déblocage d'un insigne. Aucun prestataire de paiement externe configuré.
- Français et anglais pour les deux campagnes, le nouveau prologue et les principaux parcours. Certains textes dynamiques, archives témoins, erreurs et l'administration restent en français.

## Vérification et déploiement
Les applications de développement répondent sur 5173, 5174 et 3100. Les migrations sont additives et ont été appliquées sur le volume PostgreSQL local JC. Les scripts d'intégration créent uniquement des comptes éphémères de test sur cette base. Les résultats de navigation, compétition, réseau social, supervision et boutique ont été vérifiés localement dans Chromium. Les CI GitHub ne sont pas présumées exécutées. La branche principale reste la version de référence publique.

Le passage à une instance publique implique de configurer les URL d'API et origines, habiliter un compte administrateur désigné, valider TLS et sauvegardes, exécuter la CI et la recette sur de vrais téléphones. Redis et les tâches différées deviennent nécessaires pour plusieurs instances. Un fournisseur de paiement sandbox et ses identifiants de test sont nécessaires pour tester une véritable intégration prestataire. Les scores d'un chiffre de César ne démontrent pas une résistance à la triche automatisée. Les notifications restent internes au jeu.
