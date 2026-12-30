# Salons privés

Sur le jeu local, créer ou ouvrir un compte depuis Paramètres. Revenir à l’accueil et ouvrir **Salons privés**.

1. L’hôte crée le salon et transmet le code d’invitation à ses partenaires.
2. Chaque agent connecté saisit le code. Le salon accepte quatre comptes au maximum et affiche leurs indicatifs et emblèmes locaux.
3. Chaque agent signale sa disponibilité avec **Je suis prêt**. Un agent absent apparaît hors ligne et perd sa disponibilité. Son emplacement reste réservé jusqu’à son départ.
4. Revenir sur l’écran reprend la participation existante. Un agent peut quitter le salon. La fermeture confirmée par l’hôte met fin au salon pour tous ses participants.

![Salon avec deux agents](../audit/captures/jc-room.jpg)

La progression solo et ses notes restent dans le navigateur. Le salon utilise le compte comme identité d'autorisation, avec un identifiant de membre opaque pour les échanges et un indicatif d'affichage fourni par le joueur.

## Implémentation

Tables Room et RoomMember via migration additive 202612300002_private_rooms. Une seule participation par compte, une capacité de quatre protégée par transaction PostgreSQL sérialisable. Les conflits d'écriture demandent une actualisation. Le compte propriétaire et les membres sont liés par des clés étrangères. Supprimer le compte hôte ferme son salon.

Le code d'invitation est généré aléatoirement sur 64 bits. Les opérations sont protégées par le jeton de session. Le code est communiqué seulement aux participants, qui peuvent le partager. Les réponses de salon ne contiennent ni les identifiants de connexion ni les sauvegardes. La liste des salons publics, le démarrage d'une partie, l'arbitrage compétitif et les notifications restent à réaliser.

La présence est actualisée par requête HTTP POST toutes les trois secondes sur l'écran visible. Elle expire après douze secondes. Pas de suppression automatique des membres inactifs afin de permettre une reprise. Socket.IO signale immédiatement les changements aux membres concernés. Les appels HTTP restent la source des données et assurent la reprise si le transport temps réel échoue. Redis reste à intégrer pour répartir les événements entre plusieurs instances.

## Recette locale

- node apps/api/scripts/check-rooms.cjs vérifie les accès, les invitations inconnues, les admissions concurrentes, la capacité, la présence, le statut prêt, le retour et la fermeture.
- node tests/rooms.local.cjs utilise deux navigateurs et deux comptes éphémères. Le second écran mesure 320 px. Les comptes de test sont supprimés à la fin.
- node infrastructure/scripts/check-api.mjs --rooms démarre l'API compilée et lance la recette de salon sur la base Compose dédiée. JC_TEST_PORT permet un port différent de 3100. La CI dispose d'un processus distinct de la récupération de compte pour isoler les limites de tentatives.
- Le lien Salons privés s'affiche en développement et sur un build avec VITE_ACCOUNT_API configuré, comme le compte de jeu.
