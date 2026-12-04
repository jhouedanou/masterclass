# Module `medias-video`

Médiathèque, dépôt et encodage des vidéos, sous-titres.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 13.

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

- `viewmodels/useTeleversementVideo.ts`
- `views/components/admin/DepotVideo.vue`
- `views/components/admin/MarcheASuivre.vue`
- `views/components/admin/Mediatheque.vue`

## Pages concernées (`app/pages/`)

- `admin/mediatheque`

## Routes API (`server/api/`)

- `admin/video/*`
- `admin/mediatheque/*`
- `taches/encodage/*`
