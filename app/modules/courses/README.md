# Module `courses`

Apprentissage : tableau de bord, mes modules, lecture vidéo, progression, notes.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 4.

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

- `viewmodels/useLecteurVideo.ts`
- `views/components/espace/ControlesVideo.vue`

## Pages concernées (`app/pages/`)

- `mon-espace/index`
- `mon-espace/modules`
- `mon-espace/module/[slug]`
- `mon-espace/lecture/[slug]`

## Routes API (`server/api/`)

- `mon-espace/index`
- `mon-espace/module/[slug]`
- `mon-espace/lecture/[slug]`
- `mon-espace/visionnage`
- `mon-espace/notes`
- `mon-espace/acces`
