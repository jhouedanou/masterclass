# Socle `core`

Ce qui sert à tous les modules. **Le socle ne dépend d'aucun module** (`app/modules/*`) :
un élément utilisé par la mise en page commune (en-tête, pied de page, bandeaux) vit donc ici,
même s'il touche à une fonctionnalité.

| Dossier | Contenu |
|---|---|
| `components/ui/` | composants génériques (`UiBaseButton`, `UiOnglets`, `UiEtapesAchat`…) |
| `components/layout/` | en-tête, pied de page, bandeaux cookies et PWA, menus mobiles |
| `components/admin/` | `AdminTableauSimple`, partagé par la plupart des écrans du back-office |
| `components/live/` | `LiveSalle`, salle de visio Zoom (coaching collectif, privé, Live Sessions) |
| `components/FilAriane.vue` | fil d'Ariane |
| `composables/` | `usePageSeo` / `usePagePrivee`, `useJsonLd`, `useFilAriane`, `useToasts`, `useLiveVisible` |
| `integrations/` | intégrations transverses : `useZoom`, `useConsentement` |
| `utils/` | `format` (dates, montants, numéros de module), `csv` (exports), `erreurApi` |

Les composants gardent le nom qu'ils avaient avant le découpage : Nuxt le déduit du
sous-dossier (`components/ui/BaseButton.vue` → `UiBaseButton`). Voir `nuxt.config.ts`.

À venir (phase 1 de `docs/refonte-architectutre-mvvm.md`) : `http.ts`, client HTTP commun, et
les briques `useFenetre` / `useFormulaire`.
