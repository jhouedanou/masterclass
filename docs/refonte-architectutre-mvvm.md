# Refonte de l'architecture front en MVVM — aperçu du chantier

> Document d'analyse rédigé le 30/11/2026, au commit `9ef5d54`. Ce n'est pas un plan détaillé :
> il sert à mesurer le chantier, à fixer la cible et à décider s'il faut le lancer.
> Les estimations sont des ordres de grandeur et seront à revoir après la page pilote.

---

## 1. De quoi parle-t-on ?

**MVVM** (Model – View – ViewModel) sépare trois responsabilités :

| Couche | Rôle | Ne fait jamais |
|---|---|---|
| **Model** | Les données et les règles métier : types, appels à l'API, transformations pures | Ne connaît ni l'écran ni l'état d'affichage |
| **ViewModel** | L'état d'un écran et ses actions : données chargées, filtres, formulaires, chargement, erreurs, commandes (`enregistrer()`, `annuler()`…) | Ne touche pas au DOM, n'écrit pas de HTML |
| **View** | Le gabarit : affiche l'état du ViewModel et lui transmet les actions de l'utilisateur | N'appelle pas l'API, ne contient pas de règle métier |

**Vue.js est déjà un framework MVVM par nature** : le `<template>` est la View, et la réactivité
(`ref`, `computed`) fait la liaison avec le ViewModel. Le chantier ne consiste donc pas à changer
d'outil. Il s'agit de **sortir des pages ce qu'elles font aujourd'hui en plus d'afficher**.

**Périmètre : le front (`app/`) uniquement.** Le serveur (`server/`) est déjà découpé en couches
(routes → `server/database/*` → base) et n'est pas concerné. La base de données non plus.

---

## 2. État actuel du front

### 2.1 Chiffres

| Mesure | Valeur |
|---|---|
| Pages | 88 (≈ 20 000 lignes) |
| Composants | 67 (≈ 8 200 lignes) |
| Composables (`app/composables`) | 11 (≈ 1 800 lignes) |
| Stores Pinia | 2 (`auth`, `achat`) |
| Appels API (`$fetch`, `useFetch`, `useAsyncData`) écrits **directement dans les `.vue`** | **223**, répartis dans **91 fichiers** |
| Fichiers `.vue` qui déclarent leurs propres types de réponse | 46 |
| `ref()` déclarés dans les pages | 269 |
| Blocs de gestion d'erreur recopiés (`messageErreurApi`) | 58 |

Répartition des pages :

| Espace | Pages | Lignes |
|---|---|---|
| Back-office (`admin/`) | 29 | 9 441 |
| Site public | 29 | 3 908 |
| Espace apprenant (`mon-espace/`) | 14 | 3 790 |
| Espace formateur (`formateur/`) | 13 | 1 715 |
| Tunnel d'achat (`achat/`) | 3 | 1 124 |

### 2.2 Le constat : des « pages obèses »

Une page typique (exemple : `app/pages/admin/sessions.vue`, 637 lignes) réunit les trois
couches dans un même fichier :

- **Model** : 4 `useFetch` vers `/api/admin/sessions`, `/api/thematiques`, `/api/formateurs`,
  `/api/modules`, et un type `SessionAdmin` déclaré localement, qui double ce que renvoie le
  serveur ;
- **ViewModel** : filtres, listes d'options, état de trois fenêtres (présence, report,
  annulation), messages d'erreur, `refresh()` après chaque action ;
- **View** : le gabarit et ses fonctions de formatage (`jourEtDate`).

Conséquences :

1. **Rien n'est testable sans monter la page entière** : la logique d'écran est enfermée dans le
   `<script setup>`.
2. **Duplication** : les mêmes URL sont appelées depuis plusieurs pages (`/api/modules` ×7,
   `/api/admin/live-sessions/…` ×8, `/api/formateurs` ×5…), avec à chaque fois leur type, leur
   gestion d'erreur et leurs options de liste.
3. **Types fragiles** : 46 fichiers déclarent à la main la forme d'une réponse API. Si le serveur
   change, le front compile toujours, mais il est faux.
4. **Pages difficiles à relire** : 10 pages dépassent 500 lignes, la plus grosse
   (`mon-espace/lecture/[slug].vue`) en fait 973.

### 2.3 Ce qui existe déjà et va dans le bon sens

- `app/composables/useLiveSessions.ts` est déjà un petit ViewModel : il charge, type et expose
  une liste prête à afficher. C'est le modèle à généraliser.
- `useLecteurVideo`, `useTeleversementVideo`, `useZoom` isolent déjà une logique lourde hors des
  pages.
- `shared/types` (63 types) et `shared/utils` fournissent déjà une partie du Model, partagé avec
  le serveur.
- Les stores `auth` et `achat` portent correctement l'état **global** (session, panier).

---

## 3. Architecture cible

### 3.1 Principe retenu : composables comme ViewModels

En Vue 3 / Nuxt, la forme idiomatique d'un ViewModel est un **composable** (`useXxx()`), pas une
classe. Il expose l'état réactif et des fonctions d'action. Ce choix garde le SSR de Nuxt
(`useAsyncData`, `useRequestFetch`), la réactivité native et l'outillage existant.

Pinia reste réservé à l'état **partagé entre plusieurs écrans** (session, panier). Un état propre à
un écran vit dans son ViewModel, pas dans un store.

### 3.2 Arborescence proposée : un dossier par module fonctionnel

Le front est découpé **par fonctionnalité** (« module »), pas par couche technique. Chaque module
regroupe ses quatre couches. Les 19 modules sont décrits au §4.

```
app/
  modules/
    courses/                      un module = une fonctionnalité
      models/                     MODEL — types et règles du domaine (fonctions pures)
        lecture.ts
      services/                   SERVICE — appels à l'API, sans état
        courses.service.ts
      viewmodels/                 VIEWMODEL — un composable par écran ou bloc d'écran
        useTableauDeBordVM.ts
        useLectureVM.ts
      views/                      VIEW — composants d'écran (gabarit + liaison)
        LectureView.vue
        components/               composants propres au module
          ControlesVideo.vue
      index.ts                    ce que le module expose aux autres (API publique)
    catalogue/
    achat-paiement/
    …                             (19 modules, voir §4)
  core/                           SOCLE — partagé par tous les modules
    http.ts                       client HTTP commun : erreurs normalisées, cookies en SSR
    ui/                           composants génériques (actuels components/ui)
    layout/                       en-tête, pied de page, bandeaux (actuels components/layout)
    composables/                  useFenetre, useFormulaire, useToasts, useFilAriane…
    integrations/                 services transverses : zoom, consentement
  pages/                          ROUTAGE — pages minces qui affichent la vue d'un module
  layouts/, middleware/           inchangés
  stores/                         état global partagé (auth, panier)
shared/
  types/                          MODEL partagé front/serveur (existant)
  types/api/                      types de réponse des routes, partagés au lieu d'être recopiés
  utils/                          fonctions pures : formatage, règles d'affichage (existant)
```

**Pages minces.** Nuxt impose que les pages restent dans `app/pages/` pour le routage. Une page
ne contient plus que `definePageMeta`, le SEO de la page et l'appel à la vue du module :

```vue
<!-- app/pages/mon-espace/lecture/[slug].vue -->
<script setup lang="ts">
definePageMeta({ layout: 'espace', middleware: 'auth' })
</script>
<template><LectureView /></template>
```

**Alternative : Nuxt Layers.** Chaque module peut devenir une « couche » Nuxt avec ses propres
`pages/`, `components/` et `composables/`, ce qui supprime les pages minces. C'est l'outil prévu
par Nuxt pour ce découpage, mais il demande plus de configuration (auto-imports, alias, typage).
À réévaluer une fois cinq ou six modules migrés.

**Règles entre modules.**
- Un module n'importe d'un autre module que ce qu'expose son `index.ts`, jamais ses fichiers
  internes. Exemple : `live-sessions` utilise le service de paiement exporté par `achat-paiement`.
- Le socle (`core/`) ne dépend d'aucun module.
- Les auto-imports de Nuxt sont à régler pour scanner `modules/*/viewmodels` et
  `modules/*/views` (`imports.dirs`, `components.dirs` dans `nuxt.config.ts`).

### 3.3 Règles

| Règle | Contrôle possible |
|---|---|
| Une page ou un composant n'appelle **jamais** `$fetch` / `useFetch` directement | règle ESLint (`no-restricted-syntax`) |
| Un service ne garde **aucun état** et renvoie des données typées | relecture |
| Un ViewModel ne manipule pas le DOM et ne contient pas de HTML | relecture |
| Les types de réponse viennent de `shared/types/api` ou de l'inférence Nitro, jamais d'une déclaration locale | relecture |
| Chaque ViewModel a ses tests Vitest, avec des services simulés | CI |

**Typage des réponses.** Nuxt sait déduire le type de retour d'un `$fetch('/api/…')` à partir de
la route serveur. Le projet ne s'en sert pas : il passe des types génériques écrits à la main.
Les services s'appuieront sur cette inférence, ou sur des types placés dans `shared/types/api`
et utilisés **des deux côtés**.

### 3.4 Exemple : `admin/sessions.vue`

**Avant**, dans la page :

```ts
const { data: sessions, refresh } = await useFetch<SessionAdmin[]>('/api/admin/sessions', { query: … })
const { data: thematiques } = await useFetch<Thematique[]>('/api/thematiques')
// … 3 autres useFetch, filtres, 3 fenêtres, try/catch recopiés
async function enregistrerPresence(valeur: number | null) {
  try { await $fetch('/api/admin/presence', { method: 'POST', body: … }); await refresh() }
  catch (e) { erreurPresence.value = messageErreurApi(e, '…') }
}
```

**Après** :

```ts
// app/modules/coaching-collectif/services/sessions-admin.service.ts — SERVICE
export const sessionsAdminService = {
  lister: (filtres: FiltresSessions) => http.get('/api/admin/sessions', { query: filtres }),
  enregistrerPresence: (id: string, presents: number | null) =>
    http.post('/api/admin/presence', { id, presents }),
  reporter: (id: string, date: string, heure: string) =>
    http.patch('/api/admin/sessions', { id, action: 'reporter', date, heure }),
  annuler: (id: string, motif: string) => http.patch('/api/admin/sessions', { id, action: 'annuler', motif }),
}

// app/modules/coaching-collectif/viewmodels/useSessionsAdminVM.ts — VIEWMODEL
export async function useSessionsAdminVM(service = sessionsAdminService) {
  const filtres = reactive<FiltresSessions>({ programme: '', statut: '', thematique: '', formateur: '' })
  const { data: sessions, refresh } = await useAsyncData('admin-sessions', () => service.lister(filtres), { watch: [filtres] })
  const presence = useFenetre<SessionAdmin>()              // ouvrir / fermer / erreur / en cours
  async function enregistrerPresence(valeur: number | null) {
    await presence.executer(() => service.enregistrerPresence(presence.cible.value!.id, valeur))
    await refresh()
  }
  return { filtres, sessions, presence, enregistrerPresence /* , report, annulation… */ }
}

// app/modules/coaching-collectif/views/SessionsAdminView.vue — VIEW
const vm = await useSessionsAdminVM()
// …gabarit lié à vm.sessions, vm.filtres, vm.presence…

// app/pages/admin/sessions.vue — page mince
definePageMeta({ layout: 'admin', middleware: 'admin' })
// <template><SessionsAdminView /></template>
```

La page ne garde que `definePageMeta` et l'appel à la vue. Le ViewModel se teste seul, avec un service
simulé : filtres, ouverture des fenêtres, erreur affichée, rafraîchissement après une action.

Des briques communes, comme `useFenetre` (fenêtre modale avec chargement et erreur) ou
`useFormulaire` (valeurs, validation, soumission), remplaceront les dizaines de `ref` d'erreur et
de chargement recopiées aujourd'hui.

---

## 4. Inventaire des modules fonctionnels

Les **88 pages** se répartissent sans reste dans **19 modules**. Pour chacun : les pages (chemins
relatifs à `app/pages/`), les routes API (relatives à `server/api/`), les tables, et ce qui existe
déjà côté front et serveur.

### 4.1 Vue d'ensemble

| # | Module | Rôle | Pages | Utilisateurs |
|---|---|---|---|---|
| 1 | `auth` | Connexion, inscription, mot de passe, double authentification admin | 5 | tous |
| 2 | `compte` | Profil, paramètres, photo, suppression du compte | 2 | apprenant |
| 3 | `catalogue` | Offre publique : programmes, modules, formateurs | 9 | visiteur, apprenant |
| 4 | `courses` | Apprentissage : mes modules, lecture vidéo, progression, notes | 4 | apprenant |
| 5 | `quiz` | Passage et correction des quiz | 1 | apprenant |
| 6 | `attestations` | Attestations, impression, vérification publique, réglages | 4 | apprenant, public, admin |
| 7 | `achat-paiement` | Tunnel d'achat, FeexPay, reçus, transactions | 5 | apprenant, admin |
| 8 | `coaching-collectif` | Sessions de groupe, réservation, liste d'attente, sujets, présence | 7 | apprenant, formateur, admin |
| 9 | `coaching-prive` | Demandes de séance individuelle, créneaux, paiement | 3 | apprenant, formateur, admin |
| 10 | `live-sessions` | Live Sessions : publication, inscription, salle, animation | 8 | tous |
| 11 | `formateurs` | Espace formateur, candidature, gestion des formateurs | 10 | formateur, visiteur, admin |
| 12 | `gestion-contenus` | Édition des modules, chapitres, programmes, fiches commerciales | 5 | admin |
| 13 | `medias-video` | Médiathèque, dépôt et encodage vidéo, sous-titres | 1 | admin |
| 14 | `blog` | Articles publics et édition | 4 | visiteur, admin |
| 15 | `vitrine-cms` | Blocs de l'accueil, témoignages, pages légales, contact | 8 | visiteur, admin |
| 16 | `apprenants` | Gestion des apprenants, attribution et révocation d'accès | 1 | admin |
| 17 | `pilotage` | Vue d'ensemble, performances, revenus, statistiques pédagogiques | 4 | admin |
| 18 | `seo-tracking` | Référencement, redirections, GTM/GA4/Meta, consentement | 2 | admin, visiteur |
| 19 | `administration` | Comptes admin et droits, journal, paramètres, recette, guide | 5 | admin |

**Hors modules : le socle (`core/`)**
- composants `ui/` (14) et `layout/` (7), `FilAriane`, toasts, PWA ;
- intégrations transverses sans écran propre : **visio Zoom** (`useZoom`, `zoom/signature.post`,
  `live/Salle.vue`), utilisée par les modules 8, 9 et 10 ; **consentement** ; **notifications**
  (e-mail et WhatsApp, côté serveur uniquement) ; **Google Agenda** (serveur).

### 4.2 Fiches des modules

#### 1. `auth`
- **Pages** : `connexion`, `inscription`, `mot-de-passe-oublie`, `reinitialiser-mot-de-passe`,
  `admin/login`
- **API** : `auth/*` (connexion, inscription, déconnexion, moi, mot-de-passe-oublie,
  reinitialiser), `auth/admin/*` (connexion, renvoyer-code, verifier-code, totp/enrolement,
  totp/activer)
- **Tables** : `utilisateurs` (identifiants), `connexions`, `reinitialisations_mot_de_passe`,
  `codes_verification`, `codes_secours`, `tentatives_publiques`, `tentatives_verification`
- **Existant** : store `auth` (reste global), middlewares `auth` / `admin` / `formateur`
- **Serveur** : `comptes.ts` (partie), `totp.ts`, `debit.ts`

#### 2. `compte`
- **Pages** : `mon-espace/profil`, `mon-espace/parametres`
- **API** : `mon-espace/compte/*` (index, profil, email, mot-de-passe, notifications, photo,
  recapitulatif, suppression)
- **Tables** : `utilisateurs` (profil), `personas`
- **Existant** : `espace/BandeauProfil`, `espace/VerrouProfil`, `espace/ModaleSuppressionCompte`,
  `compte/FormulaireMotDePasse`
- **Serveur** : `comptes.ts` (partie), `utils/photos.ts` (stockage Supabase)

#### 3. `catalogue`
- **Pages** : `index`, `programmes/index`, `programmes/[slug]`, `modules/index`,
  `modules/[slug]`, `formateurs/index`, `formateurs/[slug]`, `apercu/[slug]`,
  `mon-espace/catalogue`
- **API** : `modules/*`, `programmes/*`, `formateurs/*`, `thematiques`, `referentiels`,
  `apercu/[slug]`, `mon-espace/possede`, `alertes-lancement`
- **Tables** : `programmes`, `phases`, `thematiques`, `modules`, `formateurs`, `referentiels`,
  `alertes_lancement`
- **Existant** : `catalogue/ModuleCarte`, `catalogue/FormateurCarteSombre`,
  `home/HeroCarousel`, `home/AccordeonThematiques`, `home/DefilementFormateurs`
- **Serveur** : `catalogue.ts` (lecture)

#### 4. `courses`
- **Pages** : `mon-espace/index`, `mon-espace/modules`, `mon-espace/module/[slug]`,
  `mon-espace/lecture/[slug]` (la plus grosse page du projet, 973 lignes)
- **API** : `mon-espace/index`, `mon-espace/module/[slug]`, `mon-espace/lecture/[slug]`,
  `mon-espace/visionnage`, `mon-espace/notes`, `mon-espace/acces`
- **Tables** : `acces`, `chapitres`, `visionnages`, `ressources_modules`
- **Existant** : `useLecteurVideo` (720 lignes, déjà un ViewModel de fait), `espace/ControlesVideo`
- **Serveur** : `comptes.ts` (accès, visionnage), `video.ts`, `utils/video.ts` (signature des URL)

#### 5. `quiz`
- **Pages** : `mon-espace/quiz/[slug]`
- **API** : `mon-espace/quiz/[slug]` (GET questions, POST correction)
- **Tables** : `quiz`, `quiz_questions`, `quiz_tentatives`
- **Existant** : `espace/QuestionQuiz` ; l'édition des quiz se fait dans `gestion-contenus`
- **Serveur** : `quiz.ts`, `utils/quiz.ts`

#### 6. `attestations`
- **Pages** : `mon-espace/certificats`, `certificats/[numero]`, `verifier/index`,
  `verifier/[numero]`
- **API** : `certificats/*`, `verifier/[numero]`, `admin/attestation*` (réglages, signature),
  `admin/certificats`
- **Tables** : `certificats`, `reglages_attestation`
- **Existant** : `admin/VoletAttestations` et `admin/ChampSignature` (affichés dans la page
  Paramètres du module `administration`), `shared/utils/attestation.ts`

#### 7. `achat-paiement`
- **Pages** : `achat/compte`, `achat/recapitulatif`, `achat/paiement` (827 lignes),
  `mon-espace/recu/[reference]`, `admin/transactions`
- **API** : `commandes`, `commandes/[reference]/confirmer`, `paiements/feexpay/webhook`,
  `mon-espace/recu/[reference]`, `admin/transactions`, `taches/commandes`
- **Tables** : `commandes`, `commandes_modules`, `transactions`
- **Existant** : store `achat` (panier, reste global), `models/paiement.ts`,
  `models/moyensAnnonces.ts` ; utilise `UiEtapesAchat` (socle) et `LegalModaleCgv` (module
  `vitrine-cms`)
- **Serveur** : `commerce.ts`, `utils/feexpay.ts`, `tasks/commerce/relancer.ts`
- **Exposé aux autres modules** : le lancement d'un paiement FeexPay (réutilisé par
  `coaching-prive` et `live-sessions`)

#### 8. `coaching-collectif`
- **Pages** : `sessions`, `mon-espace/sessions`, `mon-espace/session/[id]`,
  `formateur/sessions`, `formateur/session/[id]`, `formateur/sujets/[sessionId]`, `admin/sessions`
- **API** : `sessions`, `mon-espace/sessions/*` (réserver, liste-attente), `mon-espace/session/[id]`,
  `formateur/sessions`, `formateur/sujets/*`, `admin/sessions` (GET, POST, PATCH), `admin/presence`
- **Tables** : `sessions_coaching`, `inscriptions_sessions`, `liste_attente_sessions`,
  `sujets_sessions`, `notes_formateurs`
- **Existant** : `espace/SalleSession`, `espace/ModaleSujets`, `espace/ModaleNotation`
- **Serveur** : `coaching.ts` (partie sessions)
- **Page pilote recommandée** : `admin/sessions` (exemple du §3.4)

#### 9. `coaching-prive`
- **Pages** : `mon-espace/coaching-prive`, `formateur/coaching-prive`, `admin/coaching-prive`
- **API** : `mon-espace/coaching-prive/*` (demande, sujets, accepter, annuler, proposer-creneau),
  `formateur/coaching-prive`, `formateur/demande-activation`, `admin/coaching-prive*`,
  `admin/formateurs/[id]/coaching-prive`
- **Tables** : `demandes_coaching_prive`, `historique_coaching_prive`
- **Existant** : `espace/ModaleDemandeCoaching`, `espace/HistoriqueStatuts`,
  `admin/ModaleCoachingPrive`, `app/utils/coachingPrive.ts`, `shared/utils/coaching.ts`
- **Serveur** : `coaching.ts` (partie privée)

#### 10. `live-sessions`
- **Pages** : `live-sessions/index`, `live-sessions/[slug]/index`,
  `live-sessions/[slug]/inscription`, `mon-espace/live/[id]`, `formateur/live-sessions`,
  `formateur/live/[id]`, `admin/live-sessions`, `admin/live-session/[id]`
- **API** : `live-sessions/*` (liste, détail, inscription, agenda.ics, visibilité),
  `mon-espace/live-sessions/*`, `formateur/live-sessions/*`, `admin/live-sessions/*` (13 routes),
  `taches/live-sessions`
- **Tables** : `sessions_live`, `inscriptions_live`, `reglages_live`
- **Existant** : `useLiveSessions` et `useLiveVisible` (déjà des ViewModels),
  `live/LigneCalendrier`, `espace/CarteLive`, `home/BlocLiveSessions`, `app/utils/live.ts`,
  `shared/utils/live.ts`
- **Serveur** : `live.ts`, `utils/live*.ts`, `utils/emailsLive.ts`, `utils/conversionsLive.ts`,
  `tasks/live/cycle.ts`

#### 11. `formateurs`
- **Pages** : `formateur/index`, `formateur/profil`, `formateur/revenus`, `formateur/releve/[mois]`,
  `formateur/apprenant/[id]`, `formateur/modules`, `formateur/module/[id]`, `devenir-formateur`,
  `admin/formateurs`, `admin/candidatures`
- **API** : `formateur/*` (tableau-bord, a-traiter, profil, photo, revenus, apprenant, modules,
  module), `candidatures` (POST public), `admin/candidatures`, `admin/formateurs*`
- **Tables** : `formateurs`, `candidatures_formateurs`
- **Existant** : `formateur/FicheApprenant`, `admin/ModaleCreationFormateur`,
  `app/utils/formateur.ts`, `shared/utils/suppressionFormateur.ts`
- **Serveur** : `catalogue.ts` (partie formateurs), `utils/formateur.ts`

#### 12. `gestion-contenus`
- **Pages** : `admin/contenus`, `admin/module/[id]` (846 lignes), `admin/programmes`,
  `admin/fiches`, `admin/fiche/[id]`
- **API** : `admin/contenus`, `admin/module/[id]*` (dont couverture), `admin/modules`,
  `admin/chapitres`, `admin/phases`, `admin/programmes`, `admin/thematiques`, `admin/ressources`,
  `admin/versions`, `admin/apercu`, `admin/pret`, `admin/referentiels`
- **Tables** : `modules`, `chapitres`, `programmes`, `phases`, `thematiques`,
  `ressources_modules`, `versions_contenu`, `referentiels`
- **Existant** : `admin/ApercuModule`, `admin/ChecklistPret`, `admin/PanneauChapitre`,
  `admin/FicheCommerciale`, `admin/Referentiels`
- **Serveur** : `catalogue.ts` (écriture), `backoffice.ts` (versions, ressources)

#### 13. `medias-video`
- **Pages** : `admin/mediatheque`
- **API** : `admin/video/*` (jeton, ouvrir, progression, terminer, abandonner, script, supprimer),
  `admin/mediatheque/*`, `taches/encodage/*`, route serveur `medias/[...chemin]` (développement)
- **Tables** : `videos`, `televersements_video`, `travaux_video`
- **Existant** : `useTeleversementVideo` (424 lignes), `admin/DepotVideo`, `admin/Mediatheque`
  (aussi utilisés dans l'éditeur de module)
- **Hors front** : `infra/worker-video` (Worker Cloudflare), `scripts/*video*`
- **Serveur** : `mediatheque.ts`, `encodage.ts`, `video.ts`, `utils/soustitres.ts`

#### 14. `blog`
- **Pages** : `blog/index`, `blog/[slug]`, `admin/blog`, `admin/article/[id]`
- **API** : `articles/*`, `admin/articles*`
- **Tables** : `articles`, `articles_modules`
- **Existant** : `catalogue/ArticleCarte`
- **Serveur** : `blog.ts`

#### 15. `vitrine-cms`
- **Pages** : `admin/cms`, `cgu`, `cgv`, `mentions-legales`, `confidentialite`, `cookies`,
  `contact`, `hors-ligne`
- **API** : `admin/cms`, `vitrine/[cle]`, `admin/temoignages`, `contact`
- **Tables** : `blocs_vitrine`, `temoignages`
- **Existant** : `legal/PageLegale`, `legal/TexteCgv`, `admin/EditeurBloc`,
  `layout/WhatsAppFlottant`, `shared/utils/contact.ts`
- **Serveur** : `backoffice.ts` (blocs, témoignages)

#### 16. `apprenants`
- **Pages** : `admin/apprenants` (820 lignes)
- **API** : `admin/apprenants` (GET, POST), `admin/acces-apprenant`, `admin/attribution`
- **Tables** : `utilisateurs` (apprenants), `acces`
- **Existant** : `app/utils/csv.ts` (exports)
- **Serveur** : `comptes.ts` (accès), `administration.ts` (`attribuerAcces`)

#### 17. `pilotage`
- **Pages** : `admin/index`, `admin/performances`, `admin/revenus`, `admin/pedagogie`
- **API** : `admin/vue-ensemble`, `admin/performances`, `admin/revenus`, `admin/pedagogie`
- **Tables** : lecture seule sur `transactions`, `acces`, `visionnages`, `quiz_tentatives`,
  `certificats` ; `reglages_financiers`
- **Existant** : `admin/CarteIndicateur`, `admin/TableauSimple`, `admin/VoletFinancier`
- **Serveur** : `pedagogie.ts`, `utils/indicateurs.ts`

#### 18. `seo-tracking`
- **Pages** : `admin/referencement`, `admin/tracking`
- **API** : `admin/referencement`, `admin/tracking`, `tracking`, `csp-rapport`, `__sitemap__/urls`
- **Tables** : `reglages_seo`, `redirections`, `erreurs_404`, `reglages_tracking`
- **Existant** : `useSuivi`, `useConsentement`, `usePageSeo`, `useJsonLd`, plugins
  `tracking.client` et `attribution.client`, `admin/ApercuGoogle`, `admin/PanneauReferencement`
  (aussi dans les éditeurs de module et d'article), `admin/VoletTracking`, `layout/BandeauCookies`
- **Serveur** : `utils/seo.ts`, `utils/metaCapi.ts`, `middleware/redirections.ts`,
  `plugins/erreurs404.ts`, `plugins/csp.ts`

#### 19. `administration`
- **Pages** : `admin/acces`, `admin/historique`, `admin/parametres`, `admin/recette`, `admin/guide`
- **API** : `admin/acces` (GET, POST), `admin/totp-reinitialiser`, `admin/journal`,
  `admin/parametres`, `admin/profil`, `admin/recette/*`
- **Tables** : `utilisateurs` (comptes admin, `sections_autorisees`), `journal`,
  `recette_resultats`, `recette_anomalies`
- **Existant** : `admin/VoletAcces`, `admin/MarcheASuivre`, `layout/MenuMobileAdmin`,
  `app/utils/guideAdmin.ts`, `app/utils/voletsParametres.ts`, `shared/utils/sectionsAdmin.ts`
- **Serveur** : `administration.ts`, `recette.ts`, `server/data/recette.ts`

### 4.3 Dépendances entre modules

```
achat-paiement  ◄── coaching-prive, live-sessions   (lancement d'un paiement FeexPay)
catalogue       ◄── courses, achat-paiement, live-sessions, gestion-contenus (types Module, Formateur)
courses         ◄── quiz, attestations               (progression, accès)
medias-video    ◄── gestion-contenus                 (dépôt vidéo dans l'éditeur de module)
seo-tracking    ◄── gestion-contenus, blog           (panneau de référencement)
core (Zoom)     ◄── coaching-collectif, coaching-prive, live-sessions
```

Les types partagés (`Module`, `Formateur`, `Utilisateur`…) restent dans `shared/types` : un module
n'en est pas propriétaire.

### 4.4 Alignement avec le serveur

Le serveur est déjà découpé par domaine dans `server/database/`, et la plupart des fichiers
correspondent à un module (`blog.ts`, `quiz.ts`, `live.ts`, `commerce.ts`, `mediatheque.ts`…).
Trois fichiers en mélangent plusieurs :

| Fichier | Modules mélangés |
|---|---|
| `comptes.ts` (1 084 lignes) | auth, compte, courses (accès, visionnage), apprenants, administration |
| `catalogue.ts` (1 173 lignes) | catalogue, gestion-contenus, formateurs |
| `coaching.ts` (662 lignes) | coaching-collectif, coaching-prive |

Ce n'est pas bloquant pour la refonte du front. Les scinder selon les mêmes modules est un chantier
séparé, à faire au fil de l'eau.

---

### 4.5 Avancement du découpage

**Étape 1 — découpage physique (30/11/2026, branche `refonte/decoupage-modules`) : fait.**

Déplacement pur, sans changement de logique : les 67 composants, 11 composables et 10
utilitaires de `app/components`, `app/composables` et `app/utils` sont rangés dans `app/core/` et
dans les 19 dossiers `app/modules/<module>/`. Ces trois anciens dossiers n'existent plus.

- Chaque module a un `README.md` : rôle, contenu actuel, pages et routes API concernées.
  `auth` et `apprenants` n'ont encore que leur README, leur code est entièrement dans les pages.
- `nuxt.config.ts` déclare les dossiers des modules à Nuxt (composants et auto-imports). Seuls
  les dossiers existants sont déclarés : **après avoir créé une couche, relancer `npm run dev`**.
- **Les composants gardent leur nom** (`AdminVoletAcces`, `EspaceControlesVideo`,
  `UiBaseButton`…) : leur sous-dossier d'origine est conservé sous `views/components/`. Aucune page
  n'a été modifiée, hormis 16 imports de types (`~/utils/csv` → `~/core/utils/csv`…). Le
  renommage par module (`EspaceControlesVideo` → `ControlesVideo`…) se fera module par module, au
  moment de sa migration MVVM.
- Écarts avec les fiches du §4.2, imposés par la règle « le socle ne dépend d'aucun module » :
  `useLiveVisible` (utilisé par l'en-tête), `useConsentement` (bandeau cookies), `LiveSalle` et
  `useZoom` (trois modules), `AdminTableauSimple` (tout le back-office) et `UiEtapesAchat` sont
  dans `core/`. `useSuivi` est dans `seo-tracking/services/`.

Vérifications :
- 67 noms de composants et 44 auto-imports identiques avant et après ;
- `typecheck` et `build` OK ;
- 38 pages affichées réellement (public, apprenant, formateur, admin) contre la base locale, sans
  aucun composant non résolu.

**Étape suivante** : phase 0 (filet de sécurité), puis phase 1 (socle `core/http.ts`), puis la
page pilote `admin/sessions` (§6).

---

## 5. Prérequis : le filet de sécurité d'abord

**Le projet n'a aucun test automatisé** (voir `docs/analyse.md`). Une refonte qui déplace la logique
de 91 fichiers sans tests produira des régressions silencieuses, surtout sur le paiement, la
lecture vidéo et les événements de suivi publicitaire (Meta, GTM).

Avant de toucher une page :

1. **CI** (GitHub Actions) : `typecheck`, `db:verifier`, `build`.
2. **ESLint** avec la règle qui interdit `$fetch` / `useFetch` dans `pages/` et `components/`,
   en mode avertissement au départ : le compteur de violations mesure l'avancement du chantier.
3. **Tests de bout en bout Playwright** sur les parcours critiques, en mode simulation :
   inscription → achat → lecture → quiz → attestation ; connexion admin ; création d'une session ;
   tunnel d'échec de paiement. Ils doivent rester verts du premier au dernier jour du chantier.
4. **Vitest + `@nuxt/test-utils`** installés, pour tester les ViewModels.

---

## 6. Découpage du chantier

Approche **progressive, module par module** : une page migrée par pull request, l'application
reste livrable à tout moment, sans branche de refonte longue. Un module est « migré » quand toutes
ses pages sont minces et que ses ViewModels sont testés. Les anciennes pages et les nouvelles
cohabitent entre-temps.

| Phase | Modules (§4) | Pages | Estimation |
|---|---|---|---|
| **0. Filet de sécurité** | — CI, ESLint, Playwright sur 5–6 parcours, Vitest | — | 4–6 j |
| **1. Socle** | `core/` : `http.ts` (erreurs, SSR), briques `useFenetre` / `useFormulaire`, `shared/types/api`, squelette `app/modules/`, réglage des auto-imports, conventions écrites | — | 3–4 j |
| **2. Pilote** | `coaching-collectif` : la page `admin/sessions` seule, de bout en bout, avec tests. Ajustement des conventions et **réestimation** du reste | 1 | 2–3 j |
| **3. Modules sensibles** | `achat-paiement`, `courses`, `quiz`, `attestations` : paiement FeexPay, événements Meta, lecteur vidéo | 14 | 8–11 j |
| **4. Parcours apprenant et formateur** | fin de `coaching-collectif`, `coaching-prive`, `live-sessions`, `formateurs`, `compte`, `auth` | 34 | 12–16 j |
| **5. Back-office** | `gestion-contenus`, `medias-video`, `apprenants`, `pilotage`, `administration`, `seo-tracking` | 18 | 10–15 j |
| **6. Site public** | `catalogue`, `blog`, `vitrine-cms` : surtout de la lecture, peu d'actions | 21 | 4–6 j |
| **7. Nettoyage** | Règle ESLint en erreur, suppression des types locaux, des anciens dossiers `app/components/admin`, `espace`… une fois vidés, du code mort ; documentation | — | 2–3 j |
| **Total** | 19 modules | **88** | **≈ 45 à 64 jours-homme**, soit 2 à 3 mois pour un développeur |

L'ordre des phases 3 à 6 peut changer selon les évolutions fonctionnelles prévues : migrer en
priorité le module qu'on doit de toute façon modifier. Seule contrainte : un module qui en utilise
un autre (§4.3) passe après lui, ou s'appuie provisoirement sur l'ancien code.

---

## 7. Risques

| Risque | Parade |
|---|---|
| Régressions sans tests | Phase 0 obligatoire ; parcours Playwright verts à chaque PR |
| **SSR et hydratation** : clés `useAsyncData` en double, cookies perdus en rendu serveur (`useRequestFetch`), double chargement | Client `http.ts` unique qui gère les cookies en SSR ; une clé par ViewModel ; vérification sur la page pilote |
| Événements de suivi (Pixel Meta, GTM) déplacés ou dédoublés | Tests e2e qui contrôlent le `dataLayer` sur le tunnel d'achat |
| Chantier qui s'éternise ou coexistence de deux styles | Une PR par page, compteur ESLint visible, règle « on ne touche pas une page sans la migrer » |
| Sur-ingénierie (classes, injection de dépendances) | S'en tenir aux composables et à des objets de service simples |
| Conflits avec les évolutions métier en cours | Migrer un écran au moment où il doit évoluer |

---

## 8. Ce que le chantier apporte, et ce qu'il n'apporte pas

**Apporte**
- Logique d'écran testable sans navigateur.
- Pages réduites à leur gabarit, plus lisibles.
- Un seul endroit par appel API : type, erreurs et cache cohérents.
- Accueil plus facile d'un nouveau développeur, et moins de dépendance au développeur d'origine.

**N'apporte pas**
- Aucune fonctionnalité nouvelle visible par les utilisateurs.
- Aucune correction des failles listées dans `docs/analyse.md` : elles se traitent à part, et
  avant.
- Aucun changement côté serveur ou base.

---

## 9. Recommandation

1. **Lancer la phase 0 quoi qu'il arrive** : CI, lint et tests e2e sont utiles même sans refonte.
2. Faire la **page pilote** (phase 2) et décider sur pièces : temps réel passé, qualité du résultat,
   réestimation.
3. Ensuite, migrer **au fil de l'eau**, en commençant par les écrans qui doivent évoluer, plutôt
   que de geler les fonctionnalités pendant deux à trois mois.
