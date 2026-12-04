# Module `attestations`

Attestations, impression, vérification publique, réglages de signature.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 6.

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

- `views/components/admin/ChampSignature.vue`
- `views/components/admin/VoletAttestations.vue`

## Pages concernées (`app/pages/`)

- `mon-espace/certificats`
- `certificats/[numero]`
- `verifier/index`
- `verifier/[numero]`

## Routes API (`server/api/`)

- `certificats/*`
- `verifier/[numero]`
- `admin/attestation*`
- `admin/certificats`
