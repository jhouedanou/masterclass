# Module `coaching-collectif`

Sessions de groupe : réservation, liste d’attente, sujets, présence.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 8.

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

- `views/components/espace/ModaleNotation.vue`
- `views/components/espace/ModaleSujets.vue`
- `views/components/espace/SalleSession.vue`

## Pages concernées (`app/pages/`)

- `sessions`
- `mon-espace/sessions`
- `mon-espace/session/[id]`
- `formateur/sessions`
- `formateur/session/[id]`
- `formateur/sujets/[sessionId]`
- `admin/sessions`

## Routes API (`server/api/`)

- `sessions`
- `mon-espace/sessions/*`
- `mon-espace/session/[id]`
- `formateur/sessions`
- `formateur/sujets/*`
- `admin/sessions`
- `admin/presence`
