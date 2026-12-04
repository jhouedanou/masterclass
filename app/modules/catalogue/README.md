# Module `catalogue`

Offre publique : accueil, programmes, fiches modules, formateurs, aperçu.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 3.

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

- `views/components/catalogue/FormateurCarteSombre.vue`
- `views/components/catalogue/ModuleCarte.vue`
- `views/components/home/AccordeonThematiques.vue`
- `views/components/home/DefilementFormateurs.vue`
- `views/components/home/HeroCarousel.vue`

## Pages concernées (`app/pages/`)

- `index`
- `programmes/*`
- `modules/*`
- `formateurs/*`
- `apercu/[slug]`
- `mon-espace/catalogue`

## Routes API (`server/api/`)

- `modules/*`
- `programmes/*`
- `formateurs/*`
- `thematiques`
- `referentiels`
- `apercu/[slug]`
- `mon-espace/possede`
- `alertes-lancement`
