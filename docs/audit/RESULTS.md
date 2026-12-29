# Recette locale du 29 décembre 2026
[Avant](captures/jc-proof.jpg) · [Après, trois formats](captures/jc-v2.jpg) · [Studio](captures/jc-custom.jpg) · [Supervision](captures/jc-admin.jpg)

## Mesures
Chromium Playwright, bureau Windows, 1280 × 720. Deux prévisualisations Vite, dist initial conservé à la racine et bundle final apps/game/dist. Cinq contextes neufs par version en alternance, sans limitation réseau, autres tests locaux simultanés. Navigation Timing loadEventEnd et premier rendu de contenu (FCP) en ms. Somme des encodedBodySize des ressources de page 1,5 s après visibilité de Commencer, hors HTML, trafic du service worker en arrière-plan et média après clic.

|Mesure|Témoin|V2|
|---|---:|---:|
|dist/assets complet en octets|1 344 862|1 185 865|
|JS initial brut|312 894|312 298|
|CSS initial brut|47 409|40 420|
|Corps encodés à l'accueil|205 253|208 721|
|loadEventEnd médian|133,6|79,6|
|FCP médian|88|56|
|Durée du prologue|30 s|20 s|

Valeurs brutes du chargement V1, 160,8 / 111,4 / 269,4 / 133,6 / 111,7. V2, 60,3 / 72,2 / 208,8 / 79,6 / 221,7. FCP V1, 132 / 68 / 144 / 80 / 88. V2, 48 / 60 / 48 / 56 / 92. Dispersion élevée. Ces médianes ne prédisent ni la vitesse sur réseau mobile ni les performances du domaine public.

Le gain de 11,8 % sur disque provient notamment de la sortie des copies et du ZIP. La charge de l'accueil augmente de 3 468 octets. Le témoin chargeait quatre décors pour 124 982 octets et des effets synthétiques. V2 utilise un WebP de 62 940 octets sous 850 px, en économie de données ou hors connexion, ou 213 258 octets sur grand écran. Avec MP3 de 160 556 octets, le budget média hors code passe à 223 496 ou 373 814 octets. La piste n'est pas montée si le son est désactivé. Les MP4 de démonstration sont exclus du build.

Le SW précache le petit format et les fichiers de secours V1. La musique et la grande image sont exclues de l'installation. En absence de réseau le solo reste jouable après installation, la bande son non chargée peut manquer. Les calques sont démontés à la coupe, les médias libérés, le mouvement réduit évite les travellings. Pas de dépendance WebGL. Vérifier consommation et fluidité au tactile sur appareil.

## Contrôles exécutés
- Node 24.5.0 local, Corepack pnpm 9.12.0. Installation verrouillée, build des trois applications, contrôle TypeScript et lint passés. Le registre générique V1 conserve une exception ESLint ciblée pour ses paramètres any. Turbo a signalé un avertissement Git sur la propriété du dépôt dans le bac à sable. Contrôles finaux exécutés sous le compte propriétaire. Comparaison par objets Git des 13 fichiers content, crypto, engine et tutorial identique au témoin.
- 43 tests Vitest, dont 41 jeu, un contrat client et une validation de configuration. 5 scénarios Playwright passés sur le build. Pause, reprise, saut, offre interrompue, seconde visite, saisie puis sortie immédiate, victoire mission 1, rechargement hors ligne, identité V1, choix du témoin et formats 320 × 568, 390 × 844 et 667 × 375.
- Lecture V1 sur 30 s et V2 sur 20 s. V2 contrôlée également en portrait et paysage avec indicatif dynamique. Musique en lecture à 5,66 s pour un contrôle à 5,6 s sur ordinateur. Les trois exports H.264 avec AAC mono durent 20 s en 960 × 540. A et B à 12 i/s, C à 24 i/s.
- PostgreSQL 17 dans le volume de développement dédié initialement vide. Script SQL testé puis annulé dans une transaction. Migration Prisma appliquée une fois, second passage sans migration en attente. API compilée, réponses 200 santé, disponibilité, catalogue et OpenAPI, 400 identifiant invalide et 404 campagne inconnue. Avant migration, disponibilité 503. Démarrage groupé, lecture des 15 missions dans le moniteur, changement d'indicatif et d'avatar, saut et sourdine dans le studio contrôlés dans Chromium.
- Pas de déploiement, de test physique Android ou iOS, de charge multijoueur ou d'exécution distante GitHub Actions. Pas de lecture humaine des 15 missions une par une. Pas de validation d'une mise à jour PWA sur une installation réelle, du conteneur API ou du serveur Nginx. Avant publication, tester une mise à jour depuis la V1 dans la même origine, le changement de connexion en plein prologue, l'accessibilité clavier et le contraste sur téléphone.
