# E-Masterclass Big Five

Plateforme de formation en ligne de **BigFiveAbidjan SARL** : programmes Social Média et
Entrepreneurs, 18 modules de 60 minutes à 10 000 FCFA TTC, coaching collectif et privé, blog,
back-office de référencement et certificats de participation.

L'interface reproduit la maquette Claude Design fournie (`maquettes/`), planches A à D.

## Stack

| Brique | Choix |
|---|---|
| Framework | Nuxt 4 (Vue 3.5, Vue Router 5) — full-stack, rendu serveur |
| API | Nitro (`server/api`) — même codebase |
| Base de données | Supabase (PostgreSQL) — migrations SQL versionnées dans `supabase/migrations` |
| Accès aux données | `@supabase/supabase-js` (clé secrète `sb_secret_…`, serveur uniquement), dépôts dans `server/database` |
| Styles | Tailwind CSS 4 (`@tailwindcss/vite`), jetons dans `app/assets/css/main.css` |
| Typographies | Jost 300/400/500/600 (titres) et Mulish 400/600/700/800 (textes) via `@nuxt/fonts`, auto-hébergées |
| État | Pinia |
| SEO | `@nuxtjs/robots`, `@nuxtjs/sitemap`, `nuxt-schema-org` |
| Images | `@nuxt/image` · Icônes | `@nuxt/icon` + `@iconify-json/ph` |
| QR code | `qrcode` (généré côté serveur) |
| PWA | `@vite-pwa/nuxt` — manifeste, service worker, installation |

## Démarrage

```bash
npm install
npm run dev
```

Build et aperçu de production :

```bash
npm run build && node .output/server/index.mjs
```

Créer un fichier `.env` à la racine (non versionné, comme tout fichier `.env*`) :

```bash
NUXT_PUBLIC_SITE_URL=https://emasterclass.bigfive.solutions
SUPABASE_URL=            # console Supabase → Settings → API
SUPABASE_SECRET_KEY=         # Settings → API keys → Secret keys — jamais la clé publishable
```

`NUXT_PUBLIC_SITE_URL` alimente les canonical, le sitemap et le lien de vérification des
attestations. Sans les deux variables Supabase, chaque route d'API répond 500 avec un message
explicite.

### Comptes de démonstration

| Rôle | E-mail |
|---|---|
| Apprenante | `aya@example.ci` |
| Formateur | `formateur@bigfive.ci` |
| Administrateur de contenu | `editeur@bigfive.ci` |
| Administrateurs supérieurs | `jeanluc@bigfiveabidjan.com` · `cossi@bigfiveabidjan.com` · `jeremie.declercq@bigfiveabidjan.com` · `houefa@bigfiveabidjan.com` |

Le seed leur donne un mot de passe commun, qui n'est plus publié ici : il figure dans
`scripts/generer-seed.ts`, pour une base locale. Sur une base en ligne, il doit être remplacé :

```bash
npm run auth:renouveler                  # lecture seule : quels comptes l'acceptent encore
npm run auth:renouveler -- --appliquer   # tire un mot de passe aléatoire par compte concerné
```

Le second appel écrit sur la base désignée par `.env`. Chaque nouveau mot de passe est imprimé une
seule fois dans le terminal, rien n'est écrit sur disque : le reporter dans un gestionnaire de mots
de passe avant de fermer la fenêtre, puis le transmettre à son titulaire, qui le changera depuis
« Paramètres ». `--emails a@x,b@y` restreint la liste ; un compte dont le mot de passe a déjà
changé n'est pas touché, sauf avec `--tous`. Les sessions ouvertes restent valides jusqu'à leur
expiration : remplacer `NUXT_SESSION_PASSWORD` sur l'hébergement pour les fermer toutes.

## Authentification

Connexion par e-mail et mot de passe, selon la planche C (« Connexion sécurisée ») :

| Règle | Où |
|---|---|
| Mots de passe hachés en scrypt (sel par compte, comparaison à temps constant) | `server/utils/motDePasse.ts` |
| Session dans un cookie scellé — chiffré et signé, `Secure` dès que la requête est en HTTPS | `server/utils/session.ts` |
| Journal des tentatives : e-mail, IP, appareil, horodatage | table `connexions` |
| 5 échecs en 30 minutes → compte verrouillé 30 minutes + entrée au journal d'administration | `enregistrer_tentative_connexion()` |
| Réinitialisation par lien à usage unique, valable 30 minutes | table `reinitialisations_mot_de_passe` |
| Droits fins par section du back-office | `utilisateurs.sections_autorisees`, `exigerSection()` |

Le compte est relu en base à chaque requête : révoquer un droit ou supprimer un compte prend effet
immédiatement, sans attendre l'expiration de la session.

La **double vérification** des comptes d'administration se fait par application
d'authentification (TOTP, RFC 6238) : `CODE_ADMIN_FOURNISSEUR=totp`. Rien n'est envoyé — c'est
tout l'intérêt, puisqu'aucun fournisseur d'e-mail n'est branché. Voir « Double authentification
admin » plus bas.

**Un point reste ouvert**, faute de fournisseur d'envoi : le **lien de réinitialisation** de mot
de passe n'est pas envoyé par e-mail — il est journalisé côté serveur, à transmettre à la main
en attendant.

## Base de données

Toutes les données vivent dans PostgreSQL, chez Supabase. Le schéma est décrit par des migrations
SQL versionnées, relues comme du code.

```
supabase/
  migrations/
    20260828120000_schema_initial.sql   24 tables, 13 types énumérés, contraintes et index
    20260828120100_fonctions_metier.sql déclencheurs et fonctions transactionnelles
    20260828120200_securite_rls.sql     RLS activé, clé « anon » privée de tout accès
  seed.sql                              contenu initial, généré depuis server/data/db.ts
  en-ligne/                             les mêmes fichiers, assemblés pour l'éditeur SQL
```

### Installer sur le projet Supabase hébergé

Sans rien installer, depuis **SQL Editor** du projet. Un fichier par migration, à exécuter dans
l'ordre des numéros :

```
01-schema-initial.sql      tables, types, contraintes, index
02-fonctions-metier.sql    déclencheurs et fonctions transactionnelles
03-securite-rls.sql        RLS activé, clé publique privée de tout accès
04-authentification.sql    mots de passe, journal des connexions, droits fins
99-donnees.sql             contenu initial — base neuve uniquement
```

Sur une base **déjà installée**, n'exécutez que les fichiers dont le numéro vous manque. Si elle a
été peuplée avant `04-authentification.sql`, ses comptes n'ont pas de mot de passe : exécuter
ensuite `rattrapage-mots-de-passe.sql`, qui les pourvoit sans jamais écraser un mot de passe
existant.

Puis relever `SUPABASE_URL` (*Settings*) et une clé secrète `sb_secret_…` (*Settings → API keys →
Secret keys* — l'ancienne clé `service_role` JWT reste acceptée via `SUPABASE_SERVICE_ROLE_KEY`),
et les reporter dans `.env`. Ces deux fichiers sont assemblés depuis les migrations : les régénérer avec `npm run db:sql`
après toute modification du schéma.

Avec la CLI, `npm run db:migrer` (`supabase db push`) tient le registre des migrations appliquées.
Il demande `supabase link` au préalable — sans lien, la commande échoue sur
`LegacyProjectNotLinkedError`.

**État du projet hébergé.** Il a été installé depuis `supabase/en-ligne/`, qui n'écrit pas dans le
registre : `supabase_migrations.schema_migrations` était donc incomplet, et un `db push` aurait
voulu rejouer des migrations déjà en place — `column … already exists`. Le registre a été aligné
sur les treize fichiers de `supabase/migrations/`, après vérification que chacun est bien présent
dans le schéma ; `db push` n'a plus rien à y appliquer.

Le registre garde en plus une dizaine d'entrées antérieures, appliquées hors dépôt depuis le
tableau de bord (`formateur`, `verification_attestation`, `comptes_admin`, `rattrapage_planche_e`,
`nettoyage_tests_planche_e`), dont certaines portent le même nom qu'une migration du dépôt sous une
autre version. Elles sont inoffensives pour `db push`, qui ne regarde que les fichiers locaux
absents du registre ; `supabase migration list` les signalera comme distantes uniquement.

### En local

```bash
npm run db:demarrer   # supabase start (nécessite Docker)
npm run db:reset      # recrée la base, rejoue les migrations puis le seed
```

Premier démarrage : Docker Desktop lancé, au moins 4 Go de RAM et une dizaine de Go de disque
pour les images. `supabase start` applique alors lui-même les migrations et le seed ; `db:reset`
ne sert qu'à repartir d'une base propre.

Le service Auth de Supabase est désactivé (`supabase/config.toml`) : `supabase status`
n'affiche donc aucune clé. La clé `service_role` locale se lit dans le conteneur de stockage :

```bash
docker inspect supabase_storage_emasterclass-bigfive --format '{{range .Config.Env}}{{println .}}{{end}}' | grep ^SERVICE_KEY=
```

`.env` minimal pour développer contre cette base :

```bash
NUXT_PUBLIC_SITE_URL=http://localhost:3000
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_SERVICE_ROLE_KEY=<valeur de SERVICE_KEY>
VIDEO_BASE_URL=                 # vide : vidéos servies par la route locale /medias
FEEXPAY_MODE=simulation
ZOOM_MODE=simulation
GOOGLE_AGENDA_MODE=simulation
NOTIFICATIONS_DRIVER=console
CODE_ADMIN_FOURNISSEUR=interne  # le code admin s'affiche dans le terminal
```

Studio (interface de la base) : http://127.0.0.1:54323. Arrêt : `npx supabase stop` (les données
sont conservées ; `--no-backup` les efface).

`npm run dev` refuse de se connecter à une base distante qui n'a pas été autorisée
(`server/utils/gardeBase.ts`) : voir `.env.example`.

### Vérifier les migrations sans Docker

```bash
npm run db:verifier
```

Rejoue les migrations, le seed et les fichiers d'installation en ligne sur un PostgreSQL réel
compilé en WebAssembly (PGlite), puis contrôle les règles métier : réservation d'une place,
délivrance d'un certificat, attribution d'accès, contraintes et déclencheurs.

### Modifier le contenu

**Le contenu courant se modifie dans l'administration**, qui écrit directement en base. Un intitulé
de module, un titre de chapitre, une vidéo, une mise en vente : tout cela se fait là, et l'effet est
immédiat sur le site.

`server/data/db.ts` ne dit pas ce que contient la plateforme : il dit avec quoi une base neuve
démarre. Y reporter une correction de contenu ne change rien en ligne. Après modification de ce
fichier :

```bash
npm run db:seed:generer   # régénère supabase/seed.sql
npm run db:sql            # régénère supabase/en-ligne/
npm run video:verifier    # contrôle la chaîne vidéo (signatures, sous-titres, flux)
```

Aucun endpoint n'importe ce fichier : l'application passe par les dépôts de `server/database`.

Pour un apport en volume — un tournage entier, une arborescence revue — l'administration est trop
lente : écrire un `supabase/rattrapage-*.sql`, transactionnel et rejouable, et l'exécuter dans le
SQL Editor du projet. Ces fichiers ne doivent jamais écraser ce que l'administration a produit : une
clé vidéo déposée depuis le back-office porte un identifiant forgé par lui, et la remplacer ferait
pointer le lecteur vers un flux inexistant.

### Comparer le dépôt et la base en ligne

```bash
npm run db:comparer
```

Confronte `server/data/db.ts` à la base que lit l'application, et liste les écarts : programmes,
thématiques, formateurs, modules, chapitres. Il ne synchronise rien et sort en code 1 dès qu'un
écart existe.

Un écart n'est pas une erreur — le contenu vit dans l'administration. Il devient suspect quand il
porte sur une structure que personne n'a touchée : un module absent d'un côté, un `programme` ou un
`numero` qui ne correspond pas. C'est aussi la façon de vérifier qu'un rattrapage SQL a bien été
exécuté, et sur le bon projet.

### Ce que la base garantit

Trois opérations qui étaient exposées à une course sont passées en fonction transactionnelle
(`supabase/migrations/…_fonctions_metier.sql`) :

| Fonction | Ce qu'elle règle |
|---|---|
| `reserver_place_session` | verrouille la session : deux réservations sur la dernière place ne peuvent plus passer toutes les deux |
| `delivrer_certificat` | numérote depuis une séquence, plus depuis la taille d'un tableau ; idempotente |
| `attribuer_acces` | ouvre l'accès et journalise l'action dans la même transaction |

La sécurité au niveau des lignes est activée sur toutes les tables, **sans aucune politique** :
l'application lit et écrit avec la clé secrète depuis Nitro, et la clé publique (publishable /
`anon`) n'a accès à rien. Les contrôles d'accès restent portés par `server/utils/session.ts`.

## Direction artistique

Jetons repris de la maquette, tous regroupés dans le bloc `@theme` de `app/assets/css/main.css` :

- violet `#80368D` — programme Social Média ;
- bleu `#29358B` — programme Entrepreneurs ;
- encre `#17151c`, texte `#4b4855`, discret `#6d6a75`, lignes `#dcd7e6` / `#e6e1ef`, fonds
  `#faf9fc` / `#f3f0f8` ;
- vert `#1fa855` pour WhatsApp, `#1a8747` pour les états de succès.

Les titres sont en Jost Light (300) et les H1 en Jost Medium (500), comme dans la maquette. Le logo
officiel et le motif proviennent de `maquettes/maquettes/assets/`.

## Arborescence des routes

**Public, indexable**

```
/                                  accueil (hero 2 slides, programmes, thématiques, formateurs, FAQ, blog)
/programmes                        les deux programmes, modules filtrables par thématique
/programmes/social-media           hero (dégradé + motif de marque), filtres par thématique, FAQ programme
/programmes/entrepreneurs
/modules                           catalogue complet
/modules/[slug]                    fiche module + carte d'achat sticky
/formateurs                        profils dépliables + coaching privé
/formateurs/[slug]
/devenir-formateur                 formulaire de candidature
/contact                           contact + FAQ générale
/blog  /blog/[slug]
/sessions                          calendrier des coachings collectifs
/mentions-legales /cgu /cgv /confidentialite /cookies
```

**Privé, `noindex` + hors sitemap**

```
/connexion  /inscription  /mot-de-passe-oublie  /reinitialiser-mot-de-passe
/achat/compte  /achat/recapitulatif  /achat/paiement      tunnel 1. Compte · 2. Récapitulatif · 3. Paiement
/mon-espace                          tableau de bord apprenant
/mon-espace/modules  /mon-espace/module/[slug]  /mon-espace/sessions
/mon-espace/certificats  /mon-espace/profil   fiche apprenant persistée (persona)
/mon-espace/coaching-prive           demandes de coaching privé : formulaire, suivi daté, notation
/mon-espace/parametres               e-mail, mot de passe, notifications, suppression du compte
/hors-ligne                          écran servi par le service worker sans réseau
/certificats/[numero]                certificat imprimable (A4 paysage)
/verifier                            saisie manuelle d'un numéro d'attestation
/verifier/[numero]                   cible du QR code, accessible sans compte
/mon-espace/lecture/[slug]           lecteur vidéo, watermark nominatif, script synchronisé
/mon-espace/session/[id]             salle de coaching collectif (Zoom SDK à intégrer)
/formateur                           tableau de bord formateur
/formateur/modules  /formateur/sessions  /formateur/coaching-prive
/formateur/revenus  /formateur/profil
/admin/login                         connexion séparée en deux temps (mot de passe + code à 6 chiffres)
/admin                               vue d'ensemble
/admin/contenus                      arbre programme → thématique → module
/admin/sessions                      calendrier, création, report, annulation notifiée
/admin/apprenants                    liste, fiche persona, attribution d'accès
/admin/coaching-prive                demandes : confirmation, encaissement, planification, refus + statistiques
/admin/formateurs                    profils, bascule « coaching privé », candidatures → création du compte
/admin/performances  /admin/revenus  /admin/transactions (droit restreint)
/admin/module/[id]                   éditeur : informations, chapitres, ressources, offre, référencement, historique
/admin/article/[id]                  éditeur d'article : contenu + référencement et partage (`nouveau` pour créer)
/admin/cms                           CMS du site vitrine et témoignages
/admin/tracking                      tracking & pixels (écran verrouillé)
/admin/acces                         comptes d'administration et droits par section
/admin/blog  /admin/referencement  /admin/historique  /admin/parametres
/admin/recette                       recette partagée : OK / KO / Passé par testeur, contrôles dans server/data/recette.ts
                                     + anomalies signalées hors liste (table recette_anomalies)
/admin/guide                         guide de l'administration, avec captures (contenu : app/modules/administration/models/guideAdmin.ts)
```

## Parcours de la planche E

La planche E (diagramme des parcours) trace six parcours qui traversent les quatre espaces. Leur
état, côté code :

| # | Parcours | État |
|---|---|---|
| 01 | Achat d'un module | complet, FeexPay branché (sandbox/live, simulation en développement) ; les six motifs d'échec (planche A, 04c) remontent avec leur code, sont tracés dans `transactions` et filtrables dans l'écran Transactions (C-18f) |
| 02 | Coaching collectif | complet ; création Zoom et envois passent par `notifier()` (pilote console tant qu'aucun fournisseur n'est branché) |
| 03 | Coaching privé | complet : demande apprenant (formateur actif, créneaux, questions obligatoires), traitement admin (confirmer → payée → planifiée → réalisée, ou refus motivé), séance côté formateur, suivi daté et notation |
| 04 | Mise en ligne d'un module | complet, onglet « Référencement et partage » dans l'éditeur |
| 05 | Publication d'un article | complet, éditeur d'article avec le même panneau de référencement |
| 06 | Candidature → formateur | complet : formulaire public enregistré, étude/refus, création du compte (lien d'invitation 72 h ou mot de passe temporaire), activation réversible du coaching privé |

Le drapeau `formateurs.coaching_prive_actif` verrouille la section « Coaching privé » de l'espace
formateur (planche D, 05) et filtre les formateurs proposés à l'apprenant ; seule l'administration
le bascule, et l'action est journalisée. La suppression d'un compte apprenant est douce
(`utilisateurs.supprime_le`) : le compte ne peut plus se connecter, son e-mail est libéré, les
écritures comptables restent rattachées.

## Back-office

Les écrans de la planche C sont tous en place. Deux mécanismes les traversent :

**Droits par section.** Un compte d'administration reçoit ses sections une à une (17 au total).
Une section non cochée est **masquée**, pas seulement désactivée : la navigation ne l'affiche pas et
l'API répond 403. `exigerSection()` (`server/utils/session.ts`) porte la règle côté serveur,
`auth.voitSection()` côté navigation. Deux droits — Transactions et Référencement avancé — ne
peuvent être accordés que par un administrateur supérieur, sans quoi un compte de contenu
s'octroierait ce qu'on lui a refusé.

**Historique et restauration.** Toute écriture sur un module, un article ou un bloc du site
enregistre d'abord l'état précédent dans `versions_contenu`. Restaurer réécrit l'objet avec ce JSON,
et la restauration est elle-même journalisée.

Trois garde-fous méritent d'être connus :

| Écran | Règle |
|---|---|
| Éditeur de module | l'offre ne s'ouvre pas sans promesse, « pourquoi » et au moins un chapitre |
| Tracking & pixels | verrouillé par défaut ; déverrouiller exige de ressaisir son mot de passe, et chaque changement part au journal avec son ancienne valeur (jamais les secrets) |
| Administration des accès | un compte ne peut pas se révoquer lui-même — cela laisserait la plateforme sans personne pour rouvrir les droits |

## Consentement et PWA

Le **bandeau cookies** (planche A, écran 10) propose trois catégories : essentiels (toujours actifs),
mesure d'audience, marketing. Le choix vit dans le stockage local, se redemande au bout d'un an, et
se retire depuis « Gérer mes cookies » au pied de page. Rien n'est chargé tant que le visiteur n'a
pas tranché.

La plateforme s'installe comme **application** : manifeste, icônes dérivées du logo (dont une
version *maskable*), et service worker qui met en cache les images, polices et styles.
Tout ce qui touche aux comptes, aux paiements et au back-office est exclu du cache.

## Conformité à la spec SEO

| Point de la spec | Où c'est implémenté |
|---|---|
| §1–2 pages indexables / non indexables | `nuxt.config.ts` (robots, sitemap) + `usePagePrivee()` par page |
| §3 onglet back-office | `app/pages/admin/referencement.vue`, `server/api/admin/referencement.*` |
| §3 doublons Title / description | `detecterDoublons()` dans `server/utils/seo.ts` + alerte en direct |
| §3 champs réservés (slug, indexation, canonical) | filtrés côté serveur selon le rôle, désactivés côté UI |
| §3 confirmation avant changement d'URL | `confirmationSlug` exigé par l'API (HTTP 428 sinon) |
| §4 valeurs automatiques | `usePageSeo()` et `resoudreSeo()` — jamais de meta keywords |
| §5 statuts brouillon / disponible / en préparation | champ `statut`, exclusion du sitemap et des listes publiques |
| §5 redirection 301 sur changement de slug | `server/middleware/redirections.ts` |
| §6 un seul H1, carrousel accessible | `app/modules/catalogue/views/components/home/HeroCarousel.vue` (pause, clavier, tactile) |
| §7 URLs et fil d'Ariane | routes ci-dessus + `FilAriane.vue` / `useFilAriane()` |
| §8 sitemap et robots | `server/api/__sitemap__/urls.get.ts` |
| §9 données structurées | `nuxt-schema-org` (Organization) + `useJsonLd()` : Course, Person, Article, BreadcrumbList, FAQPage, ItemList |
| §10 images et partage | `@nuxt/image`, alt éditable, Open Graph par page |
| §11 mobile, identité desktop/mobile | rendu serveur unique, pas d'URL mobile séparée |
| §13 permissions | `exigerAdmin(event, superieur)`, `exigerFormateur(event)` dans `server/utils/session.ts` |

Vérifié sur le build de production : un seul `<h1>` par page, canonical présent, `noindex` sur les
pages privées, sitemap limité aux URL publiées (le module « en préparation » et le brouillon de blog
en sont absents). `Disallow: /formateur/` et `/formateur$` sont utilisés pour ne pas bloquer
`/formateurs`.

## Certificat de participation

Libellé d'interface repris de la maquette (« Mes certificats ») ; le corps du document reprend le
squelette « Attestation de suivi de module » fourni par le client.

- Numérotation : `EMBF-<CODE PROGRAMME>-<ANNÉE>-<SÉQUENCE>` (ex. `EMBF-ENT-2026-000128`).
- Délivrance déclenchée à 100 % de progression (`POST /api/certificats`).
- QR code produit côté serveur, pointant vers `/verifier/<numero>`.
- Export PDF via l'impression du navigateur (feuille `@media print`, A4 paysage).

### Vérification publique

`/verifier` (saisie manuelle, indexable) et `/verifier/<numero>` (cible du QR, en `noindex`)
s'appuient sur `GET /api/verifier/<numero>`, qui ne renvoie **que** les champs imprimés sur le
document. L'attestation complète — identifiant du compte, du module — reste derrière
`GET /api/certificats/<numero>`, réservée à son titulaire : un vérificateur n'a pas à savoir quel
compte a suivi quel module.

La numérotation étant séquentielle, elle est devinable : sans garde-fou, le nom de chaque apprenant
serait récoltable un par un. Les consultations sont donc comptées par adresse dans
`tentatives_verification` — dix numéros manqués ou soixante consultations sur dix minutes valent un
429. Le comptage est en base, non en mémoire : sur un hébergement sans processus permanent, un
compteur en RAM repartirait de zéro à chaque démarrage à froid. La table est purgée à 24 h par la
tâche de nuit (`server/tasks/comptes/purger.ts`).

Une attestation délivrée à tort se révoque depuis la fiche apprenant de l'administration
(`POST /api/admin/certificats`, motif obligatoire, action journalisée). Le document n'est pas
effacé — il a pu être imprimé — mais `/verifier` le déclare non valable, il n'est plus imprimable
par son titulaire, et l'espace apprenant l'affiche « Révoquée ». Le motif reste interne.

## Règles métier appliquées

- **Coaching collectif** : une session par couple thématique–formateur, 2 h, 25 places. Elle
  n'apparaît que chez les apprenants possédant un module de la thématique. La réservation exige
  une fiche apprenant complète **et** la soumission de deux réponses obligatoires, transmises au
  formateur avant la séance (`POST /api/mon-espace/sessions/reserver`).
- **Notation** : proposée après chaque séance, visible de l'administration et du formateur, jamais
  publiée sur le site. La note moyenne du tableau de bord formateur est calculée sur ces entrées.
- **Annulation de session** : les inscrits sont comptés et notifiés (e-mail + WhatsApp), l'action
  est journalisée.
- **Attribution d'accès** : motif obligatoire, marquée « Attribution admin » et distincte d'un
  achat, apprenant notifié, action journalisée.
- **Transactions** et **paramètres financiers** : réservés à l'administrateur supérieur ; l'API
  répond 403 aux autres, l'écran affiche le bloc verrouillé.
- **Lecteur** : watermark nominatif affiché en permanence, script cliquable par timecode, et
  mention explicite que l'avance rapide ne validera pas la progression.

## Modèle économique implémenté

- Module : 10 000 FCFA TTC, accès à vie, coaching collectif de la thématique inclus.
- Coaching collectif : 2 heures, 25 places, une session par thématique.
- Coaching privé : 50 000 FCFA / heure, réservé et payé séparément.
- Revenus formateur : CA − 4 % de frais FeexPay = marge brute ; 30 % formateur, 70 % Big Five
  (`server/utils/formateur.ts`).

## WhatsApp

Numéro officiel centralisé dans `shared/utils/contact.ts` :

- affichage `+225 05 75 15 21 44` ;
- lien `https://wa.me/2250575152144` (zéro initial conservé, conforme au plan de numérotation
  ivoirien depuis 2021 — résolution vérifiée).

Utilisé par le bouton flottant, le pied de page, l'accueil, la FAQ, les fiches modules, les fiches
formateurs et le partage d'articles.

## Écarts assumés avec la maquette

1. **Titres de modules** — la maquette n'expose que 10 des 18 titres. Les 8 restants
   (Social Média 08–09, Entrepreneurs 04, 06, 08–09 notamment) ont été rédigés dans le même
   registre et doivent être remplacés par les titres du cahier des charges.
2. **Répartition formateurs** — la maquette annonce Jérémie De Clercq 4 modules, Coury Othniel 3 et
   Lyle Soboro 4, mais n'attribue nommément que 10 modules. La répartition retenue est cohérente
   avec les spécialités affichées ; à valider.
3. **Visuels** — les images de la maquette sont des placeholders rayés. Les SVG de `public/images`
   reprennent ce motif et attendent les visuels définitifs.
4. **Textes des modules** — seuls les modules « Accroches qui stoppent le scroll & IA copywriting »
   et « Fixer le juste prix de ses produits et services » ont un contenu validé par le client ; les
   autres suivent le même gabarit.
5. **Responsive** — les planches desktop, tablette et mobile de la maquette sont traitées comme des
   points de rupture d'une seule implémentation, pas comme trois interfaces distinctes.
6. **Chiffres que la maquette montre et que le serveur ne sert pas encore** — l'audit de conformité
   a buté sur cinq d'entre eux, laissés en tiret plutôt qu'inventés : le trafic du jour et les
   mesures d'audience de la vue d'ensemble (Google Analytics n'est pas relié), les dates des
   histogrammes de Performances (`caQuotidien` et `visitesQuotidiennes` ne renvoient que des
   nombres), l'éligibilité et la présence en session par apprenant (écran Apprenants, colonne
   « Coaching »), la note d'une séance de coaching privé réalisée (planche D, écran 05) et le taux
   de frais FeexPay dans les revenus formateur.
7. **Champs conservés hors maquette parce qu'aucun autre écran ne les porte** — le mot de passe
   provisoire à la création d'un compte admin (l'API l'exige), la case « Masquer le prix jusqu'au
   lancement » d'une fiche commerciale, le bouton « Créer le compte formateur » d'une candidature
   (seul chemin d'acceptation), et le couple Prénom / Nom des paramètres admin, que la maquette
   fond en un champ unique : les recouper au premier espace amputerait les noms composés.
8. **Composants partagés encore calibrés sur une seule planche** — `UiBaseButton` suit les tailles
   de la planche A (13,5 px, graisse 800) là où le back-office dessine ses boutons à 12,5–13 px en
   graisse 700 ; `AdminTableauSimple` fige un rayon de 14 px et des en-têtes à 11,5 px là où les
   tableaux étroits de la planche C descendent à 12 px et 10,5 px ; `AdminCarteIndicateur` ne
   propose pas les valeurs à 27 px et 22 px de la planche D, dont les cartes restent écrites à la
   main. Trois ajustements sans risque, à faire quand la revue visuelle les confirmera.

## Vidéo

Deux formes coexistent, et le lecteur sait les distinguer par `chapitres.video_format` :

| Forme | Ce que c'est | D'où elle vient |
| --- | --- | --- |
| `fichier` | un MP4 unique | déposé depuis `/admin/module/[id]`, onglet Chapitres |
| `hls` | un dossier de manifestes et de segments | transcodé à la main par `ffmpeg`, historique |

### Le dépôt depuis l'administration

C'est la voie normale depuis le lot C. **Aucun transcodage n'est fait par la
plateforme** : le formateur ou l'administrateur livre un MP4 déjà optimisé, et
l'application se contente de le recevoir, de le ranger et de le servir.

La marche à suivre est affichée dans l'interface, sous la zone de dépôt
(`app/modules/medias-video/views/components/admin/MarcheASuivre.vue`) — elle ne vit pas ici, parce qu'un
mode d'emploi qui n'est pas sous les yeux au moment du dépôt n'est lu par
personne. En résumé : HandBrake, préréglage *Fast 1080p30*, case **Web
Optimized** cochée.

Cette case n'est pas un détail. Elle place la table des matières du fichier —
la boîte `moov` — en tête ; derrière les données, le navigateur doit tout
télécharger avant la première image et se déplacer dans la vidéo devient
impossible. Le dépôt vérifie ce point dans le navigateur et refuse le fichier
en l'expliquant, plutôt que de laisser découvrir la panne trois semaines plus
tard sur un forfait mobile.

Le fichier ne traverse jamais l'application : il part du navigateur vers le
diffuseur, en parts de seize mégaoctets, avec reprise après coupure. C'est la
seule voie possible quand une requête applicative plafonne à 4,5 Mo et que les
sources en pèsent sept cents. Les routes correspondantes sont sous
`server/api/admin/video/` ; elles ne portent que le plan de contrôle.

Un dépôt abandonné est nettoyé par la tâche quotidienne `video:purger`, au-delà
de vingt-quatre heures : ses parts occupent le stockage et sont facturées tant
qu'elles ne sont pas explicitement abandonnées.

### La transcription

Fournie elle aussi par celui qui dépose, en `.srt` ou `.vtt`. Les trois voies
possibles — YouTube en non répertoriée, Subtitle Edit avec Whisper en local,
MacWhisper — sont détaillées dans la même marche à suivre.

`server/utils/soustitres.ts` l'analyse et la range dans `chapitres.script`. Il
ne s'agit pas de la transcription brute : une réplique de sous-titre dure deux
à cinq secondes, un chapitre de quarante minutes en produit huit cents. Elles
sont regroupées en passages lisibles, sans couper une phrase en cours ni fondre
deux voix. Neuf cas tirés de fichiers réels sont contrôlés par
`npm run video:verifier`.

### Le transcodage HLS, toujours disponible

Les deux vidéos de démonstration sont des flux HLS à plusieurs débits. La
chaîne existe toujours et reste préférable pour une vidéo très longue ou très
regardée, puisque le lecteur y choisit tout seul la qualité que la connexion
supporte :

```bash
npm run video:transcoder -- medias/sources/chapitre.mp4 mod-monslug-ch01
npm run video:publier -- mod-monslug-ch01
```

Le transcodage imprime la clé et la durée mesurée, à reporter en base — il n'y
a pas d'écran pour cette voie-là, et une vidéo HLS ne se retire pas depuis
l'administration : son dossier contient des centaines de fichiers que rien ne
référence en base.

### Le diffuseur

| Pièce | Rôle | Coût |
| --- | --- | --- |
| Cloudflare R2 | stocke les fichiers | gratuit sous 10 Go, sortie de données gratuite |
| Un Worker Cloudflare (`infra/worker-video`) | vérifie l'autorisation, sert les fichiers, reçoit les dépôts | gratuit sous 100 000 requêtes par jour |

L'application ne diffuse aucune vidéo. Elle vérifie l'accès une fois, puis
remet à l'apprenant une URL signée valable quatre heures et nominative. Le
Worker recalcule la signature et sert le fichier ; aucun octet ne traverse le
serveur Nuxt, d'où le coût.

Le Worker répond aux requêtes `Range`, ce qui n'est pas un confort : sans
`Accept-Ranges`, Safari refuse purement et simplement de lire un média, et se
déplacer dans une vidéo devient impossible partout.

En développement, le Worker n'est pas nécessaire : la route `/medias` applique
exactement la même règle de signature et le même traitement des plages sur les
fichiers locaux. `npm run video:verifier` compare les deux implémentations et
échoue si elles divergent — une divergence rendrait toutes les vidéos illisibles
en production alors que tout fonctionnerait en local.

L'autorisation d'écriture est volontairement étanche à celle de lecture :
préfixe distinct, action dans le message signé, paramètre de requête différent.
Un jeton d'écriture volé ne publie pourtant rien — l'objet ne se matérialise
qu'à la finalisation, que seule l'application déclenche après contrôle des
droits.

Le Worker est en service depuis le 2 septembre 2026 sur le compte
`analyticsbigfive` : `https://emasterclass-videos.analyticsbigfive.workers.dev`.
Détails et redéploiement dans `infra/worker-video/README.md`.

⚠ **Les routes de dépôt exigent un redéploiement du Worker** (`npx wrangler
deploy` dans `infra/worker-video`) : sans lui, l'ouverture d'un téléversement
échoue en 404.

Le filigrane nominatif reste indispensable : la signature empêche le partage
d'un lien, pas l'enregistrement d'écran. Elle rend une rediffusion attribuable.

## Hébergement Vercel

Le projet `masterclass` de l'équipe `jhouedanous-projects`. `vercel.json` porte deux réglages qui
ne dépendent donc pas du tableau de bord :

- `framework: "nuxtjs"` — le préréglage du projet valait `nextjs`, hérité d'un prototype. Posé dans
  le fichier, il est versionné et l'emporte sur le réglage distant.
- `crons` — la purge quotidienne, détaillée ci-dessous.

Les variables d'environnement se poussent depuis le `.env` local. Attention aux apostrophes : dotenv
les retire, `vercel env add` non — une valeur enregistrée avec ses apostrophes fait deux caractères
de trop et ne correspond plus à celle utilisée en local.

**Protection de déploiement.** Tant que l'authentification Vercel est active, toute URL `.vercel.app`
redirige vers `vercel.com/sso-api`. Les appels automatisés en font les frais, à commencer par le
webhook FeexPay, qui ne peut pas s'authentifier : les paiements ne seraient jamais confirmés. À
lever quand le site doit être joignable :

```bash
vercel project protection disable --sso masterclass
```

## Purge des comptes supprimés

Une suppression demandée par un apprenant est différée de quatorze jours (planche B, écran 12).
`comptes:purger` supprime définitivement les comptes échus et envoie le rappel à J-3.

Sur un serveur Node, Nitro s'en charge seul : `scheduledTasks` dans `nuxt.config.ts`, chaque nuit à
3 h. Sur Vercel, rien ne tourne entre deux requêtes — la tâche est appelée de l'extérieur, par le
cron déclaré dans `vercel.json`.

Le planificateur de Vercel n'émet que des **GET**, d'où `server/api/taches/purger.get.ts` à côté de
la variante POST, les deux partageant le même garde-fou (`server/utils/taches.ts`). Sans en-tête
`Authorization: Bearer <TACHES_CLE>`, la requête est refusée — et elle l'est aussi quand la clé
n'est pas configurée, pour qu'une variable oubliée ne laisse pas la purge ouverte à tous.

Vercel ajoute cet en-tête lui-même, à partir de `CRON_SECRET`. **Les deux variables doivent porter
la même valeur**, sinon le cron reçoit un 401 :

```bash
TACHES_CLE='…'     # lue par l'application
CRON_SECRET='…'    # même valeur, lue par le planificateur Vercel
```

Le plan Hobby limite à deux tâches et à un déclenchement par jour, à une heure approchée : l'horaire
`0 3 * * *` est une intention, pas une garantie. La seconde tâche, `/api/taches/commandes` à 4 h,
revérifie chez FeexPay les commandes restées en attente (`server/tasks/commerce/relancer.ts`) :
payées, elles sont confirmées et leurs accès ouverts ; inconnues de FeexPay après 24 h, elles sont
closes en échec « délai dépassé ». Sur un serveur Node, Nitro la lance toutes les heures. Les deux
tâches occupent les deux places du plan Hobby. Déclenchement manuel :

```bash
curl -X POST https://<site>/api/taches/purger -H "Authorization: Bearer $TACHES_CLE"
```

## Reste à faire

- **Envoi d'e-mails et WhatsApp** : tous les envois (code de connexion admin, lien de
  réinitialisation, invitation formateur, suivi du coaching privé, sessions annulées ou reportées,
  accès attribué) passent par `server/utils/notifications.ts`. Le pilote `console` écrit le message
  dans la sortie du serveur ; brancher un fournisseur consiste à y ajouter un pilote et à poser
  `NOTIFICATIONS_DRIVER`. Tant qu'il n'y en a pas, la connexion admin et l'invitation d'un formateur
  se déroulent avec le code ou le lien lu dans les journaux (le lien d'invitation est aussi affiché
  à l'écran à l'administrateur).
- **Double authentification admin (TOTP)** : avec `CODE_ADMIN_FOURNISSEUR=totp`, le second
  facteur vient d'une application d'authentification — Google Authenticator, Authy, le
  gestionnaire de mots de passe du téléphone. Le secret est partagé une fois par QR code, à la
  première connexion ; les codes se calculent ensuite hors ligne de part et d'autre. Rien ne
  transite, donc rien à configurer ni à attendre. L'algorithme est écrit dans
  `server/utils/totp.ts` avec `node:crypto`, sans dépendance, et vérifié sur les vecteurs de test
  de la RFC 6238.

  `TOTP_CLE` (32 caractères minimum, tirés au sort) chiffre les secrets au repos en AES-256-GCM.
  Sans elle, l'enrôlement est refusé plutôt que d'écrire un secret en clair. La perdre rend les
  secrets illisibles : chaque administrateur devra se réenrôler, ses codes de secours restant
  valables entre-temps.

  **Codes de secours.** Huit codes à usage unique sont remis à l'enrôlement, affichés une seule
  fois — la base n'en garde que l'empreinte. Ils sont le seul moyen d'entrer quand le téléphone
  est perdu, et s'utilisent à la place des six chiffres, dans le même champ.

  **Si un administrateur perd téléphone et codes de secours**, un administrateur supérieur
  réinitialise sa double authentification depuis `/admin/acces` : le compte rescanne un QR code
  à sa prochaine connexion. L'opération est journalisée.

  **Si plus aucun administrateur supérieur ne peut entrer** — le cas où tout le monde a perdu
  son téléphone en même temps —, le verrou se lève en posant `CODE_ADMIN_FOURNISSEUR=aucun` le
  temps d'une connexion : le mot de passe ouvre alors la session directement. Remettre `totp`
  aussitôt après. À défaut d'accès aux variables d'environnement, la même chose en SQL :
  `update utilisateurs set totp_secret = null, totp_active_le = null where email = '…';`

- **Code de connexion admin par Supabase Auth** (voie historique) : avec
  `CODE_ADMIN_FOURNISSEUR=supabase-auth`,
  Supabase Auth émet, envoie et vérifie le code à six chiffres (`signInWithOtp` / `verifyOtp`,
  `server/utils/codeAdmin.ts`). Le gabarit « Magic Link » doit porter `{{ .Token }}` :
  `npm run auth:configurer` le règle par l'API de gestion (jeton `SUPABASE_ACCESS_TOKEN` dans
  `.env`, jamais lu par l'application). Sur l'offre gratuite, Supabase n'autorise cette
  modification qu'avec un SMTP personnalisé (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, posés par le
  même script). Sans SMTP, garder `CODE_ADMIN_FOURNISSEUR=interne` : le code s'écrit dans la
  sortie du serveur. `CODE_ADMIN_FOURNISSEUR=aucun` suspend la double vérification : le mot de
  passe ouvre la session admin directement (à n'utiliser que le temps de brancher un envoi). Les
  comptes créés dans Supabase Auth n'ouvrent aucun droit : la session reste celle de la plateforme.
- **Paiement FeexPay** (`server/utils/feexpay.ts`) : avec `FEEXPAY_MODE=sandbox` ou `live`,
  `POST /api/commandes` ouvre la commande en attente et renvoie au navigateur de quoi lancer la
  fenêtre FeexPay (SDK JavaScript, `custom_id` = référence de commande). Au retour, le tunnel
  appelle `POST /api/commandes/:reference/confirmer` ; le serveur interroge l'API de statut FeexPay
  (jamais la seule parole du navigateur) puis confirme la commande, clôt les transactions et ouvre
  les accès — ou enregistre l'échec avec l'un des six motifs. Le webhook
  `POST /api/paiements/feexpay/webhook` (URL à déclarer sur le tableau de bord FeexPay, menu
  Webhook, en-tête Bearer = `FEEXPAY_WEBHOOK_CLE`) fait la même vérification quand le navigateur a été fermé avant la fin. En
  `FEEXPAY_MODE=simulation` (développement seulement, refusé en production), l'échange est joué
  sans appel au prestataire et un sélecteur du tunnel force l'un des six motifs d'échec. Migration
  `20260904120000_feexpay.sql` à appliquer (`npm run db:migrer`). En `sandbox`, le SDK FeexPay
  n'ouvre aucune transaction : il joue un succès dans le navigateur et rend une référence fictive
  `ref_…`, que le serveur accepte comme paiement du montant attendu (jamais en live) — c'est le
  seul test possible sans débit réel. Reste à faire : les remboursements et la réconciliation
  périodique des commandes restées `attente`.
- **Onglets détaillés de Performances** (Funnel / Ventes / Visites / Clients) : ils dépendent des
  mesures d'audience, donc du branchement de Google Tag Manager. Tous les autres écrans de la
  planche C sont en place.
- **Zoom Meeting SDK** : en place (`app/core/integrations/useZoom.ts`, `server/api/zoom/signature.post.ts`) :
  jeton signé par le serveur, Component View ou Client View selon l'appareil. Le formateur hôte
  reçoit le ZAK du compte Zoom (salle ouverte seulement) : l'application Server-to-Server doit
  avoir les portées `user:read:zak:admin` et `meeting:read:meeting:admin`.
- **Mesures d'audience** : visites, visiteurs uniques, taux de conversion, appareils, sources et
  page la plus vue n'ont aucune source en base — leur collecte passe par Google Tag Manager. L'écran
  Performances affiche « — » à leur place plutôt qu'une estimation ; tout le reste (ventes, CA,
  acheteurs, complétion, certificats) est calculé sur les données réelles.
- **Présence en session** : `sessions_coaching.presents` attend d'être relevé après chaque séance.
  Tant qu'il est vide, les taux de présence s'effacent côté formateur et administration.
- **GA4 et Search Console** (spec §11–12) : l'écran Tracking attend les identifiants.
