# Module `achat-paiement`

Tunnel d’achat, paiement FeexPay, reçus, transactions.

Fiche détaillée (tables, fichiers serveur, dépendances) : `docs/refonte-architectutre-mvvm.md`, §4.2, module 7.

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

- `models/moyensAnnonces.ts`
- `models/paiement.ts`

## Pages concernées (`app/pages/`)

- `achat/*`
- `mon-espace/recu/[reference]`
- `admin/transactions`

## Routes API (`server/api/`)

- `commandes`
- `commandes/[reference]/confirmer`
- `paiements/feexpay/webhook`
- `mon-espace/recu/[reference]`
- `admin/transactions`
