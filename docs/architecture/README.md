# Décisions de migration
Référence locale reference/jc-v1, cb71f0a8356ac99430a954a701d6eb5eae2def52. Tutoriel, contenu, moteur et registre restent sous apps/game/src/game. features regroupe l'accueil, le QG, les réglages, le terminal et l'initiation. Les fonctions à venir n'ont pas de modules vides.

|Frontière|Propriétaire et règle|
|---|---|
|apps/game|React 18, providers et hash typé, état du joueur local, PWA. Aucun appel serveur nécessaire pour jouer avec la configuration livrée.|
|apps/admin|Vite distinct, TanStack Query pour le catalogue. L'indisponibilité apparaît explicitement.|
|apps/api|NestJS, configuration et validation, catalogue Prisma, santé et documentation. Pas de secrets Vite.|
|contracts, api-client|Forme de la réponse et contrôle réseau. Ne pas importer Prisma dans le navigateur.|
|design-tokens, ui|Variables de style, marque commune. Éviter de déplacer les widgets d'énigme propres au jeu.|
|cinematic-engine, audio-engine|Temps, projection de scènes, calques et sous-titres, synchronisation des médias. Les dessins et le récit appartiennent au jeu.|
|typescript-config, eslint-config|Base stricte pour les nouveaux projets, règles partagées. La tolérance any du registre V1 est localisée.|

## Coûts et arbitrages
Le hash préserve les liens et le retour hors ligne. Migrer vers React Router quand les parcours authentifiés imbriqués justifieront la réécriture. Le contexte actuel suffit au solo. Un store sélectif devient utile pour la présence à forte fréquence. GSAP reste dans les écrans existants. Les dessins du prologue sont des SVG pilotés par le temps, ce qui autorise un saut direct sans rejouer la timeline. Pas de dépendance GPU, de Three.js ou de Motion en doublon. Mesurer les recompositions du SVG sur téléphone avant d'ajouter des particules.

Monorepo [pnpm](https://pnpm.io/workspaces) et [Turborepo](https://turborepo.com/docs/crafting-your-repository/configuring-tasks) pour les liens workspace et les commandes filtrées. Les packages internes exposent leurs sources aux builds des applications. Le verrou fixe les résolutions, utiliser Node 22.12+ dans la ligne 22. [Vite 7](https://v8.vite.dev/blog/announcing-vite7) remplace 5 pour aligner les deux frontends avec Vitest. [NestJS](https://docs.nestjs.com/first-steps) en CommonJS conserve la métadonnée des décorateurs au build tsc. [Prisma 6](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v6) couple le CLI et le client à 6.19.2. Une montée vers Prisma 7 demandera de revalider les adaptateurs et la configuration. Vitest mutualisé et test HTTP de la sortie compilée évitent deux runners. Prévoir la mise à jour ESLint 9 signalé obsolète à l'installation.

## Intégrité
Les clés jc.progress.v1 et jc.settings.v1 dépendent de l'origine. Ne pas changer le domaine sans export. Un JSON illisible ou une version inconnue bloque sa réécriture. Les onglets concurrents ne sont pas fusionnés. L'écriture synchrone par frappe concerne un petit dossier local, à revoir avec IndexedDB si le volume augmente. La campagne solo contient les réponses. Une future partie classée devra avoir sa propre sélection côté serveur et sa propre preuve de résultat.
