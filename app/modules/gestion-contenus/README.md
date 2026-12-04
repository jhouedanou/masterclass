# Module `gestion-contenus`

Édition des modules, chapitres, programmes, thématiques, fiches commerciales.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 12.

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

- `views/components/admin/ApercuModule.vue`
- `views/components/admin/ChecklistPret.vue`
- `views/components/admin/FicheCommerciale.vue`
- `views/components/admin/PanneauChapitre.vue`
- `views/components/admin/Referentiels.vue`

## Pages concernées (`app/pages/`)

- `admin/contenus`
- `admin/module/[id]`
- `admin/programmes`
- `admin/fiches`
- `admin/fiche/[id]`

## Routes API (`server/api/`)

- `admin/contenus`
- `admin/module/[id]*`
- `admin/modules`
- `admin/chapitres`
- `admin/phases`
- `admin/programmes`
- `admin/thematiques`
- `admin/ressources`
- `admin/versions`
- `admin/apercu`
- `admin/pret`
- `admin/referentiels`
