# Module `coaching-prive`

Demandes de séance individuelle, créneaux, paiement.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 9.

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

- `models/coachingPrive.ts`
- `views/components/admin/ModaleCoachingPrive.vue`
- `views/components/espace/HistoriqueStatuts.vue`
- `views/components/espace/ModaleDemandeCoaching.vue`

## Pages concernées (`app/pages/`)

- `mon-espace/coaching-prive`
- `formateur/coaching-prive`
- `admin/coaching-prive`

## Routes API (`server/api/`)

- `mon-espace/coaching-prive/*`
- `formateur/coaching-prive`
- `formateur/demande-activation`
- `admin/coaching-prive*`
- `admin/formateurs/[id]/coaching-prive`
