# Module `live-sessions`

Live Sessions : publication, inscription, salle, animation.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 10.

## Couches

| Dossier | Rôle |
|---|---|
| `models/` | types et règles du domaine, fonctions pures |
| `services/` | appels à l'API, sans état |
| `viewmodels/` | état et actions d'un écran (composables `useXxxVM`) |
| `views/` | vues d'écran (`XxxView.vue`) et `views/components/` |

Un dossier n'est créé que lorsqu'il a un contenu. Après en avoir créé un, relancer `npm run dev`
(les dossiers sont déclarés à Nuxt au démarrage, voir `nuxt.config.ts`).

## Contenu actuel

- `models/live.ts`
- `viewmodels/useLiveSessions.ts`
- `views/components/espace/CarteLive.vue`
- `views/components/home/BlocLiveSessions.vue`
- `views/components/live/LigneCalendrier.vue`

## Pages concernées (`app/pages/`)

- `live-sessions/*`
- `mon-espace/live/[id]`
- `formateur/live-sessions`
- `formateur/live/[id]`
- `admin/live-sessions`
- `admin/live-session/[id]`

## Routes API (`server/api/`)

- `live-sessions/*`
- `mon-espace/live-sessions/*`
- `formateur/live-sessions/*`
- `admin/live-sessions/*`
