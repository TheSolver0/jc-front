# JC — Opération César

Jeu narratif de déchiffrement (chiffre de César). Frontend uniquement : React 18 + TypeScript + Vite + GSAP, PWA installable, déployable sur Netlify.

## Lancer

```bash
npm install
npm run dev        # développement : http://localhost:5173
npm test           # tests (Vitest)
npm run build      # build de production → dist/ (génère aussi dist/sw.js)
npm run preview    # sert le build (le service worker n'est actif qu'ici)
npm run icons      # régénère les icônes PWA (public/icons)
```

Netlify : `netlify.toml` est prêt (build `npm run build`, publication `dist`, en-têtes de cache).

## Architecture

| Dossier | Rôle |
|---|---|
| `src/game/crypto` | Algorithmes (`CipherAlgorithm`) + registre. V1 : César. Ajouter un algorithme = l'enregistrer. |
| `src/game/engine` | Modèle de mission, normalisation des réponses, déblocage, vue client. |
| `src/game/content` | Données : campagne `operationCesar.ts` (15 missions), entraînement libre (jeu d'origine). |
| `src/game/progress` | Modèle de progression + persistance `localStorage` (protégée). |
| `src/services/api` | Contrat `GameApi`, `localGameApi` (V1), `httpGameApi` (future API ASP.NET Core). |
| `src/cinematics` | Personnages, cinématique d'introduction (script + timeline GSAP), indépendante du moteur. |
| `src/screens` | Accueil, QG, terminal, mission accomplie, entraînement, paramètres. |
| `src/ui` | Design system (tokens, composants, visuels SVG provisoires). |
| `src/pwa` | Service worker (template) et enregistrement. |

### Intégration de l'API .NET

Les endpoints attendus sont documentés dans `src/services/api/contracts.ts`. Pour basculer :

```
VITE_API_MODE=http
VITE_API_BASE_URL=https://votre-api
```

Le client ne reçoit jamais le texte clair ni les clés cachées ; `/api/*` n'est jamais mis en cache par le service worker.

## Règles conservées

- César sur A–Z uniquement ; espaces et ponctuation inchangés (comme `legacy/main.js`).
- Entraînement libre = jeu d'origine (10 mots, décalage affiché, bouton Solution, validation trim + majuscules). Seul changement : décalage tiré entre 1 et 25 (26 laissait le mot inchangé).
- Campagne : majuscules, accents et ponctuation ignorés à la validation (seules les lettres comptent).

## Parcours d'un nouveau joueur

Cinématique → proposition d'initiation (une seule fois, refusable) → initiation en 3 étapes (`#/initiation`) → mission 1 (KHOOR → HELLO) → suite de la campagne. L'initiation se relance depuis les paramètres ou le panneau Indices du terminal ; son achèvement est enregistré localement (`tutorialDone`), sans score ni déblocage.

## Ressources graphiques (`public/assets/cinematics/`)

Les images proviennent d'une planche de conception (~560 × 310 px, libellés « PLAN X » intégrés).

| Fichier | Usage |
|---|---|
| `helios_portrait.webp` | Portrait d'HÉLIOS recadré sur le visage (cartouche exclu) : comptes rendus, initiation. |
| `intro_city_night.webp` | Plan 1, recadré sous le libellé ; ondes et réticule posés sur la tour. |
| `intro_operations_room.webp` | Plan 2, recadré sous le libellé. |
| `intro_helios_briefing.webp` | Plan 3, recadré sur HÉLIOS (libellé, bande inférieure et interlocuteur exclus). |
| `intro_cipher_terminal.webp` | Plan 4, uniquement flouté en arrière-plan (son texte chiffré est factice). |
| `mission13_building_reference.webp` | **Non utilisé** : 6 fenêtres allumées sur la façade (+1 ambiguë), l'énigme en exige 8. Le visuel SVG est conservé. |
| `tutorial_`, `training_`, `mission01_visual_reference.webp` | Références de direction artistique uniquement. |

Recadrages et cadrages : `src/cinematics/intro/script.ts` (`backdrops`) et `src/cinematics/characters.ts` (`portrait.crop`). En portrait, les décors sont présentés en bande cinéma sur fond flou pour éviter un agrandissement excessif.

## Ressources encore à fournir

- Décors en haute définition (≥ 1920 px de large) sans libellés : les fichiers actuels sont agrandis ~2,6× sur un écran 1440 px.
- Une façade de mission 13 comportant exactement 8 fenêtres allumées sans ambiguïté.
- **Voix off** : `script.ts` → `dialogue[].voice`.
- **Sons** (sinon synthèse Web Audio) : `src/audio/sfx.ts` → `SOUND_FILES`.
