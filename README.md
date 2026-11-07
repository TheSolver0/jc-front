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

## Ressources à fournir

- **Portrait du superviseur** : `src/cinematics/characters.ts` → `portrait.src`.
- **Décors de la cinématique** (ville, salle, bureau) : `src/cinematics/intro/script.ts` → `backdrops`.
- **Voix off** : `script.ts` → `dialogue[].voice`.
- **Sons** (sinon synthèse Web Audio) : `src/audio/sfx.ts` → `SOUND_FILES`.
- **Cliché de la mission 13** : remplaçable par une image (`visual` = URL), à condition de garder 8 fenêtres allumées.
