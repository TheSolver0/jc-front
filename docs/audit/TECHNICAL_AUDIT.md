# Audit du témoin cb71f0a
Inventaire Git, code et dist local servi par Vite sur 4190, Chromium isolé. Le dist préexistant n'est pas une preuve de la révision Netlify.

|Dimension|/10|Décision et preuve|
|---|---:|---|
|Arborescence|7|src/game sépare contenu, moteur, tutoriel et progression. Garder legacy hors build. Les écrans mêlent dossiers et fichiers plats. Regrouper par parcours.|
|Dépendances|7|React 18, Vite 5, TS strict, Vitest 2, GSAP et Plex local suffisent au solo. Actualiser la chaîne Vite séparément des règles du jeu. Aucun serveur fourni.|
|Qualité|7|Tests de contenu, moteur, tutoriel et bande alphabet. Les chemins navigateur, installation PWA et sauvegarde interrompue manquent. parseHash peut lever sur un encodage invalide.|
|Responsabilités|6|GameApi découple les écrans. Le mode HTTP remplace tout le solo et pointe vers un contrat .NET hypothétique. Le bundle embarque les solutions locales. Interdire leur utilisation comme preuve de classement.|
|Maintenance|6|IntroCinematic 21 700 octets orchestre le DOM via sélecteurs, transitions et horloge. TerminalScreen 15 307 octets réunit saisie, indices, stockage et verdict. Extraire par comportement, éviter un store global supplémentaire.|
|Persistance|5|jc.progress.v1 et jc.settings.v1 tolèrent le stockage bloqué. GameProvider réécrit au montage même après lecture invalide. Le délai de 400 ms annulé au démontage perd les dernières frappes. Préserver le schéma, protéger les valeurs inconnues et écrire dès la saisie.|
|Performance|6|JS 312 894 o, CSS 47 409 o. dist/assets 1 344 862 o dont ZIP de 258 811 et seconde copie des images. Le SW ne les précache pas mais elles sont publiées. Son hash ignore public. Renouveler le cache et éviter immutable sur URL fixe.|
|Résilience|7|Le SW exclut /api/ et attend l'accord avant activation. Une navigation en réseau peut remplacer le HTML de l'ancien cache avant installation des nouveaux chunks. Tester recharge hors ligne après mise à jour.|

Priorité 0 avant joueurs supplémentaires, protéger les écritures et isoler le solo. Priorité 1, couper le coût de livraison et couvrir le parcours par navigateur. Priorité 2, réduire les contrôleurs de vue pendant les changements fonctionnels.
