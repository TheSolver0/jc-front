# Comptes joueurs et sauvegarde manuelle
En développement, lancer PostgreSQL puis pnpm dev. Ouvrir Paramètres → Compte de jeu. Choisir un identifiant de 3 à 32 lettres ASCII, chiffres, tirets ou soulignements et une phrase de passe de 15 à 128 caractères. Le compte est indépendant du nom affiché au QG.

1. Sur le premier appareil, créer le compte puis choisir Envoyer ma partie et confirmer. Les notes et brouillons font partie du dossier. Aucun envoi à la connexion.
2. Sur le second, se connecter et comparer les parties. Restaurer du serveur puis confirmer. La copie précédente est accessible dans les paramètres locaux.
3. Si le serveur a changé, actualiser puis choisir à nouveau. Une perte de connexion après envoi laisse le résultat incertain. Vérifier avant toute nouvelle tentative.
4. Se déconnecter avant de quitter un poste partagé. Le profil et les notes restent sur le poste. Une réinitialisation locale efface aussi la copie de secours locale.

## API sous /api/v1/account
- POST register et login avec login et password. Réponse 201 avec login, token et expires. Une session par connexion, jeton Bearer en mémoire de page, huit heures côté serveur. Un rechargement nécessite une nouvelle connexion.
- DELETE session révoque la session courante. Si la déconnexion échoue hors ligne, le navigateur oublie son jeton mais la session serveur peut rester valide jusqu’à expiration.
- GET save renvoie login, revision, savedAt et snapshot. La révision initiale vaut zéro et snapshot est nul.
- PUT save reçoit revision et snapshot, chaîne JSON de progression V1. Maximum 65 536 caractères et 90 000 octets pour le corps sérialisé. Écriture conditionnelle par compte et révision. Réponse 409 sur conflit. Une seule version distante, sans fusion ni historique. L'API contrôle l'enveloppe, le jeu vérifie le contenu avant restauration. Ne jamais utiliser ces données comme preuve de classement.

## Récupération et suppression
Depuis le panneau connecté, générer un code de secours avec son mot de passe actuel. Le code de 48 caractères hexadécimaux est affiché une fois et stocké sous forme d'empreinte en base. Chaque génération invalide le code précédent. En cas de perte du mot de passe, renseigner l'identifiant, le code et le nouveau mot de passe. La récupération consomme le code et révoque toutes les sessions du compte. Il faut ensuite se reconnecter et générer un nouveau code. Sans code ni mot de passe, aucun mécanisme de récupération automatique n'est disponible.

- POST recovery-code (Bearer, password) génère le code.
- POST recover (login, code, password) modifie le mot de passe et invalide les sessions.
- POST delete (Bearer, password) supprime définitivement le compte, la sauvegarde distante et ses sessions. L'interface demande une confirmation supplémentaire et conserve le dossier local.

La migration 202612300001_recovery ajoute une colonne nullable compatible avec les comptes existants. Tests sur base locale dédiée : node apps/api/scripts/check-recovery.cjs et node tests/recovery.local.cjs. Espacer les scripts de test d'une minute pour respecter le plafond de tentatives.

## Exploitation
Configurer GAME_ORIGIN côté API et VITE_ACCOUNT_API côté jeu (URL HTTPS avec /api/v1 sans slash final). Hors développement, le panneau reste masqué sans cette variable. Garder VITE_API_MODE=local. La migration 202612290002_accounts ajoute Account et Session. Les données de progression sont lisibles en base. Les mots de passe sont dérivés par scrypt avec sel aléatoire, les jetons sont conservés sous forme d’empreintes serveur. Le plafond de douze tentatives par minute et par IP est en mémoire du processus.

Avant ouverture publique, prévoir la politique de conservation, les protections distribuées et la configuration du proxy de confiance. Vérifier TLS, sauvegardes et exclusion des corps de requête et jetons des journaux. Aucune adresse électronique collectée.

Recette locale uniquement sur la base Compose par défaut, API sur 3100 et jeu sur 5173. Lancer node apps/api/scripts/check-accounts.cjs puis node tests/cloud.local.cjs. Ces contrôles utilisent des comptes éphémères. Ne pas les pointer vers une base partagée.
