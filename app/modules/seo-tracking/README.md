# Module `seo-tracking`

Référencement, redirections, GTM/GA4/Meta, suivi des événements.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 18.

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

- `services/useSuivi.ts`
- `views/components/admin/ApercuGoogle.vue`
- `views/components/admin/PanneauReferencement.vue`
- `views/components/admin/VoletTracking.vue`

## Pages concernées (`app/pages/`)

- `admin/referencement`
- `admin/tracking`

## Routes API (`server/api/`)

- `admin/referencement`
- `admin/tracking`
- `tracking`
- `csp-rapport`
