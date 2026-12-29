# Livraison indépendante
- Jeu sur Netlify, base racine et dossier apps/game/dist. Garder le domaine en place, contrôler /sw.js, publier atomiquement, conserver les chunks précédents pendant la mise à jour. Un client installé doit pouvoir terminer sa mission avant d'appliquer le nouveau SW. Tester aussi une nouvelle installation sans cache.
- Administration sur une origine dédiée. Compiler avec VITE_API_BASE_URL, terminer par /api/v1. Configurer ADMIN_ORIGIN côté serveur. Le CORS ne remplace pas les permissions. Restreindre l'accès à l'interface avant d'ajouter des opérations sensibles.
- API, construire depuis la racine avec docker build -f infrastructure/docker/api.Dockerfile -t jc-api . ou utiliser pnpm --filter @jc/api build et start. Injecter DATABASE_URL et NODE_ENV=production, sauvegarder la base puis exécuter les migrations une seule fois avant de basculer le trafic. Vérifier /api/v1/ready. L'exemple Nginx suppose un service api joignable par DNS. Le Compose fourni ne lance que PostgreSQL de développement.
- Aucun déploiement automatique. La CI installe Chromium, compile et vérifie la base jetable du runner.

## Repli
Pour comparer le témoin, utiliser Paramètres → Récit. VITE_INTRO=classic choisit la valeur initiale des profils sans préférence. Pour un retour complet, construire reference/jc-v1 dans un autre worktree via git worktree add ../jc-v1 reference/jc-v1 puis npm ci et npm run build dans ce dossier. Conserver l'origine et les données, ne jamais réinitialiser la base pour un retour de frontend. La table de catalogue est additive et ignorée par V1.
