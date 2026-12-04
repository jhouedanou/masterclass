# Module `formateurs`

Espace formateur, candidature, gestion des formateurs.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 11.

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

- `models/formateur.ts`
- `views/components/admin/ModaleCreationFormateur.vue`
- `views/components/formateur/FicheApprenant.vue`

## Pages concernées (`app/pages/`)

- `formateur/index`
- `formateur/profil`
- `formateur/revenus`
- `formateur/releve/[mois]`
- `formateur/apprenant/[id]`
- `formateur/modules`
- `formateur/module/[id]`
- `devenir-formateur`
- `admin/formateurs`
- `admin/candidatures`

## Routes API (`server/api/`)

- `formateur/*`
- `candidatures`
- `admin/candidatures`
- `admin/formateurs*`
