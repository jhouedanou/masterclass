# Module `compte`

Profil, paramètres, photo et suppression du compte apprenant.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 2.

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

- `views/components/compte/FormulaireMotDePasse.vue`
- `views/components/espace/BandeauProfil.vue`
- `views/components/espace/ModaleSuppressionCompte.vue`
- `views/components/espace/VerrouProfil.vue`

## Pages concernées (`app/pages/`)

- `mon-espace/profil`
- `mon-espace/parametres`

## Routes API (`server/api/`)

- `mon-espace/compte/*`
