# JC — Opération César
Jeu d’enquête solo hors ligne, moniteur de catalogue et API locale. [Voir le prologue](docs/cinematics/previews/C.mp4) · [Comparer les pistes](docs/cinematics/DIRECTIONS.md) · [Voir le témoin](docs/audit/captures/jc-proof.jpg)

## Lancer
Node 22.12+ dans la branche 22, Corepack et Docker Compose v2. Activer pnpm via corepack enable si nécessaire. La version du gestionnaire est fixée dans package.json.

```sh
pnpm install
docker compose up -d --wait
pnpm dev
```

Jeu sur http://localhost:5173, [studio](http://localhost:5173/?studio) en développement uniquement, administration http://localhost:5174, API http://localhost:3100/api/docs. PostgreSQL local sur 127.0.0.1:55432, volume jc-foundation_jc_data. Les valeurs de développement sont fournies par défaut. Ne jamais les réutiliser pour l’hébergement. Chaque application a son .env.example. Le démarrage API en développement applique les migrations au seul DSN local par défaut. Avec une autre base, définir DATABASE_URL, contrôler la cible puis lancer pnpm db:migrate.

```sh
pnpm dev:game
pnpm dev:admin
pnpm dev:api
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Les trois commandes dev individuelles sont des alternatives. Sans Docker utiliser dev:game. Pour compiler une seule application, pnpm --filter @jc/game build, idem avec @jc/admin ou @jc/api. Après compilation et migration, node infrastructure/scripts/check-api.mjs lance et teste le serveur local sur port libre 3100. Si déjà lancé, node tests/api.mjs. Tester la PWA de production via pnpm --filter @jc/game preview.

## Continuité
Le mode local est le mode livré. L'ancien mode HTTP optionnel des énigmes ne correspond pas au nouveau catalogue. Conserver les clés jc.progress.v1 et jc.settings.v1 et la même origine. Paramètres → Récit → Version du prologue permet de revenir à l'original.

## Dossier de conception
- [État des fonctionnalités](docs/RELEASE_STATUS.md)
- [Compétitions et palmarès](docs/game-design/COMPETITIONS.md), [contacts](docs/game-design/RESEAU.md), [campagnes et langues](docs/game-design/CAMPAGNES_LANGUES.md), [supervision et sandbox](docs/deployment/SUPERVISION.md)
- [Salons privés](docs/game-design/SALONS.md), [comptes et sauvegardes distantes](docs/api/COMPTES.md)
- [Profil et grades du QG](docs/game-design/PROFIL.md), [transfert et restauration des sauvegardes](docs/game-design/SAUVEGARDES.md)
- Audits [technique](docs/audit/TECHNICAL_AUDIT.md), [UX](docs/audit/UX_AUDIT.md), [cinématique](docs/audit/CINEMATIC_AUDIT.md), [produit](docs/audit/PRODUCT_AUDIT.md)
- [Mesures et limites](docs/audit/RESULTS.md), [architecture](docs/architecture/README.md), [API](docs/api/README.md), [livraison et repli](docs/deployment/README.md)
- [Storyboard](docs/cinematics/STORYBOARD.md), [personnages et feuille de route](docs/game-design/ROADMAP.md)
