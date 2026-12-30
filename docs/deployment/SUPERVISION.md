# Supervision et boutique de test

Le tableau d'administration utilise le même mécanisme de compte. Seul un compte dont le rôle serveur vaut ADMIN peut accéder aux statistiques, à la recherche et aux opérations de modération. Tous les comptes inscrits commencent comme PLAYER. Un responsable de la base choisit le compte actif à habiliter. Dans apps/api, définir explicitement DATABASE_URL puis exécuter node scripts/grant-admin.cjs <identifiant-existant>. Cette opération attribue le rôle et révoque les sessions du compte. Aucune habilitation automatique et aucune identité administrateur prédéfinie.

Le contrôle serveur vérifie les rôles à chaque opération. La suspension confirmée révoque les sessions, écarte le joueur de son salon et bloque les connexions. La réactivation autorise une nouvelle connexion. Le journal consigne l'intervention par codes publics et date. L'admin ne voit ni mots de passe, ni jetons, ni sauvegardes, ni réponses de missions. La recherche présente au maximum 50 comptes par code public ou indicatif.

Les indicateurs opérationnels proviennent des comptes, sessions, salons, parties, commandes et événements consentis. La collecte d'utilisation du jeu est désactivée par défaut. Lorsqu'un joueur l'active, les événements solo_start, intro_complete (sortie du prologue, y compris passage) et mission_complete sont envoyés sans texte de mission ni brouillon. Le serveur limite leur fréquence et déduplique par identifiant. Désactiver le consentement supprime ces événements. L'interface de supervision agrège les sept derniers jours.

## Sandbox
Le catalogue contient l'insigne des archives au prix fictif de 1 000 FCFA. L'utilisateur crée une commande de test et simule une approbation ou un refus. Un résultat approuvé accorde l'insigne, qui apparaît dans Palmarès. Les opérations contrôlent le propriétaire, le montant et l'état serveur dans PostgreSQL. Une commande déjà réglée ne peut pas changer de résultat. Les prix et statistiques affichés sont exclusivement fictifs. Le fournisseur réel et ses identifiants sandbox restent à intégrer. En production le simulateur est désactivé par défaut (JC_SANDBOX_PAYMENTS=1 permet de l'activer explicitement sur un environnement de test).

La migration 202612300005_supervision_sandbox contient les colonnes de rôle, consentement et suspension ainsi que les tables AuditEntry, AnalyticsEvent, SandboxOrder et Entitlement.

Recette locale sur PostgreSQL Compose : node apps/api/scripts/check-product.cjs puis node tests/product.local.cjs. Les scripts utilisent uniquement des comptes de test temporaires. Le rôle temporaire n'est attribué qu'à ce compte. Le premier script est aussi branché sur la CI via check-api.mjs --product.
