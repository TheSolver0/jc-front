# Contrat du catalogue v1
Le navigateur ne connaît que des URL HTTP. Le port de développement est 3100. Swagger UI sur /api/docs et JSON sur /api/docs-json.

|GET|Succès|Échec|
|---|---|---|
|/api/v1/health|200, status ok, processus vivant|Serveur inaccessible|
|/api/v1/ready|200 après lecture de la table Campaign|503, catalogue non migré ou indisponible|
|/api/v1/campaigns/operation-cesar|200 avec id, title, missionCount|400 si identifiant invalide, 404 si inconnu, 503 si base absente|

Identifiant de 1 à 64 caractères parmi a-z, 0-9 et tiret. La réponse ne contient aucune solution. Le schéma TypeScript de packages/contracts est vérifié par les DTO et le client contrôle aussi les données à réception. Avec un seul modèle public, un client généré introduirait une deuxième chaîne de build. Déclencher la génération OpenAPI et le contrôle de rupture dès le premier client mobile ou l'arrivée des mutations de profil.

Le vieux GameApi des missions représente un autre contrat. Ne jamais configurer son mode http sur cette API. Aucun compte ni aucune autorisation administrative ne sont encore exposés. Le moniteur est en lecture seule. Ne pas enregistrer dans les logs les brouillons, identifiants de joueur ou réponses.
