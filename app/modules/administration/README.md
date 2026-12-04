# Module `administration`

Comptes admin et droits, journal, paramètres, recette, guide.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 19.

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

- `models/guideAdmin.ts`
- `models/voletsParametres.ts`
- `views/components/admin/VoletAcces.vue`

## Pages concernées (`app/pages/`)

- `admin/acces`
- `admin/historique`
- `admin/parametres`
- `admin/recette`
- `admin/guide`

## Routes API (`server/api/`)

- `admin/acces`
- `admin/totp-reinitialiser`
- `admin/journal`
- `admin/parametres`
- `admin/profil`
- `admin/recette/*`
