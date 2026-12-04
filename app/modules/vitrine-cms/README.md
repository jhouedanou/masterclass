# Module `vitrine-cms`

Blocs de l’accueil, témoignages, pages légales, contact.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 15.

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

- `views/components/admin/EditeurBloc.vue`
- `views/components/legal/ModaleCgv.vue`
- `views/components/legal/PageLegale.vue`
- `views/components/legal/TexteCgv.vue`

## Pages concernées (`app/pages/`)

- `admin/cms`
- `cgu`
- `cgv`
- `mentions-legales`
- `confidentialite`
- `cookies`
- `contact`
- `hors-ligne`

## Routes API (`server/api/`)

- `admin/cms`
- `vitrine/[cle]`
- `admin/temoignages`
- `contact`
