# Module `pilotage`

Vue d’ensemble, performances, revenus, statistiques pédagogiques.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 17.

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

- `views/components/admin/CarteIndicateur.vue`
- `views/components/admin/VoletFinancier.vue`

## Pages concernées (`app/pages/`)

- `admin/index`
- `admin/performances`
- `admin/revenus`
- `admin/pedagogie`

## Routes API (`server/api/`)

- `admin/vue-ensemble`
- `admin/performances`
- `admin/revenus`
- `admin/pedagogie`
