# Module `auth`

Connexion, inscription, mot de passe oublié, réinitialisation, connexion admin et double authentification (TOTP).

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 1.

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

- rien encore : tout est dans les pages.

## Pages concernées (`app/pages/`)

- `connexion`
- `inscription`
- `mot-de-passe-oublie`
- `reinitialiser-mot-de-passe`
- `admin/login`

## Routes API (`server/api/`)

- `auth/*`
- `auth/admin/*`
