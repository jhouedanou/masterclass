# Analyse technique — E-Masterclass Big Five (`masterclass`)

> Analyse du dépôt au commit `9ef5d54` (branche `main`), réalisée le 30/11/2026.
> Périmètre : code source, configuration, migrations, scripts. La base Supabase hébergée et
> l'environnement Vercel de production **n'ont pas été inspectés** : tout ce qui dépend de leur
> configuration réelle est signalé « à vérifier ».

---

## 1. Résumé

| Question | Réponse courte |
|---|---|
| Le projet compile-t-il ? | **Oui.** `npm run typecheck` sans erreur, `npm run build` réussi en ~32 s. |
| La base est-elle cohérente ? | **Oui.** `npm run db:verifier` : 257 contrôles réussis, 0 échec (53 migrations + seed rejoués sur PGlite). |
| Y a-t-il des tests automatisés ? | **Non.** Aucun test unitaire, d'intégration ou E2E, aucune CI, aucun linter. |
| Sécurité | **Plutôt bonne pour un projet « vibe codé »** : beaucoup de failles ont déjà été repérées et corrigées (commentaires « la version précédente… »). Restent des points de configuration à risque et des dépendances à mettre à jour. |
| Dette principale | Fichiers très volumineux, absence de tests, plusieurs sources de vérité pour le schéma et les données, procédures manuelles (SQL à exécuter à la main, crons répartis entre Vercel et pg_cron). |

Le code est d'une qualité nettement supérieure à ce qu'on attend d'un projet généré par IA :
typage strict, commentaires abondants (en français), séparation claire des couches, règles
métier critiques portées par la base. Le risque principal n'est pas dans le code lui-même mais
dans **la maintenabilité** (pas de filet de tests, fichiers géants, beaucoup d'étapes manuelles)
et dans **la configuration de production**, qui conditionne plusieurs protections.

---

## 2. Architecture

### 2.1 Stack

| Brique | Choix |
|---|---|
| Framework | **Nuxt 4** (Vue 3.5, Vue Router 5), rendu serveur (SSR), full-stack |
| API | **Nitro** (`server/api`, ~200 routes), même dépôt que le front |
| Base de données | **Supabase / PostgreSQL**, accédée **uniquement côté serveur** avec la clé secrète (`sb_secret_…`) |
| Authentification | **Maison** : mots de passe scrypt, cookie de session scellé (h3 `useSession`, chiffré + signé), TOTP pour les admins. Supabase Auth n'est **pas** utilisé pour les sessions. |
| État front | Pinia (`app/stores/auth.ts`, `app/stores/achat.ts`) |
| Styles | Tailwind CSS 4 |
| Paiement | FeexPay (Mobile Money, Wave, carte) — modes `simulation` / `sandbox` / `live` |
| Vidéo | HLS (hls.js) transcodé par ffmpeg, stocké sur **Cloudflare R2**, servi par un **Worker Cloudflare** (`infra/worker-video`) qui vérifie des URL signées HMAC |
| Visio | Zoom Meeting SDK (coaching, Live Sessions) |
| Autres intégrations | Google Agenda, Meta CAPI, TikTok Events, LinkedIn CAPI, GTM/GA4, Resend (e-mails) |
| PWA / SEO | `@vite-pwa/nuxt`, `@nuxtjs/sitemap`, `@nuxtjs/robots`, `nuxt-schema-org` |
| Hébergement | **Vercel** (offre Hobby) + Supabase + Cloudflare |

### 2.2 Organisation du code

```
app/                    Front Nuxt
  pages/                ~90 pages : site public, tunnel d'achat (achat/), espace apprenant
                        (mon-espace/), espace formateur (formateur/), back-office (admin/)
  components/           admin/, espace/, catalogue/, home/, layout/, legal/, ui/
  composables/          lecteur vidéo, Zoom, suivi/consentement, SEO, téléversement…
  middleware/           auth.ts, admin.ts, formateur.ts (gardes de navigation côté client)
  layouts/              default, auth, espace, formateur, admin
server/
  api/                  Routes HTTP, découpées par espace (admin/, formateur/, mon-espace/,
                        auth/, taches/, paiements/…)
  database/             « Dépôts » : toutes les requêtes Supabase + mappers ligne SQL → type métier
  utils/                Logique transverse : session, FeexPay, Zoom, vidéo, notifications, CSP…
  middleware/           origine.ts (anti-CSRF), redirections.ts
  plugins/              en-têtes, CSP Report-Only, journal des 404
  tasks/                Tâches planifiées Nitro (purge comptes, relance commandes, cycle Live)
  data/db.ts            Jeu de données d'installation (génère supabase/seed.sql)
shared/                 Types et utilitaires partagés front/serveur
supabase/
  migrations/           53 migrations SQL (source de vérité du schéma)
  en-ligne/             Les mêmes, renumérotées, pour exécution manuelle dans le SQL Editor
  rattrapage-*.sql      Scripts de correction de données, exécutés à la main
infra/worker-video/     Worker Cloudflare (diffusion vidéo signée, téléversement R2)
scripts/                Outils CLI : seed, SQL, vidéo (transcodage/encodage), quiz, mots de passe
docs/, plans/, maquettes/   Documentation, plans de travail, maquettes de référence
```

### 2.3 Flux principaux

- **Requête authentifiée** : cookie `emc_session` → `lireSession()` relit le compte en base à
  **chaque requête** (révocation immédiate) → garde `exigerUtilisateur / exigerFormateur /
  exigerAdmin / exigerSection` → dépôt `server/database/*` → Supabase (clé secrète, RLS activé sans
  politique = la clé publique n'a accès à rien).
- **Achat** : `POST /api/commandes` crée une commande `attente` → fenêtre FeexPay dans le
  navigateur → `POST /api/commandes/:ref/confirmer` **et** webhook FeexPay → le serveur relit la
  transaction chez FeexPay (jamais la seule parole du navigateur) → `rapprocherCommande()` contrôle
  référence, boutique, montant, réutilisation → ouverture des accès. Une tâche de relance rattrape
  les commandes restées en attente.
- **Vidéo** : le serveur signe une URL (`lecture.<clé>.<expiration>.<utilisateur>`, HMAC, 4 h
  max) → le Worker Cloudflare vérifie la signature et sert les segments depuis R2. Progression
  relevée toutes les 10 s, plafonnée en base à 2,5 s de film par seconde réelle.
- **Tâches planifiées** : sur Vercel, Nitro ne tourne pas en continu. Deux crons Vercel
  (`vercel.json`, purge à 3 h et relance des commandes à 4 h) + **pg_cron côté Supabase** pour le
  cycle des Live Sessions toutes les 5 min (`supabase/planification-live.sql`).

### 2.4 Points forts de l'architecture

- Séparation nette **routes → dépôts → base** ; aucune route n'importe `server/data/db.ts`.
- **Toutes** les routes `server/api/admin/*`, `formateur/*`, `mon-espace/*` appellent une garde
  d'accès (vérifié par script ; seule `mon-espace/possede.get.ts` utilise `lireSession`, ce qui est
  voulu : elle renvoie `false` sans session).
- Règles métier sensibles en **fonctions PL/pgSQL transactionnelles** (réservation de place,
  délivrance d'attestation, visionnage plafonné, verrouillage après 5 échecs de connexion).
- Modes `simulation` pour chaque prestataire (FeexPay, Zoom, Google Agenda, notifications) :
  le projet tourne en local sans aucun compte externe.
- Script `db:verifier` qui rejoue tout le schéma sur un vrai PostgreSQL (PGlite) sans Docker.

---

## 3. Ce qui fonctionne (vérifié)

| Élément | Vérification |
|---|---|
| Installation | `npm ci` OK (968 paquets). Avertissement : Node 25 non supporté (voir §5.6). |
| Typage | `npm run typecheck` : **0 erreur**, `typescript.strict: true`, **aucun `any`** dans `app/`, `server/`, `shared/`. |
| Build production | `npm run build` : **OK** en ~32 s (44 Mo, 15 Mo gzip). |
| Schéma SQL | `npm run db:verifier` : **257/257** contrôles OK, seed cohérent (19 modules, 94 chapitres, 7 formateurs). |
| Contrôle d'accès API | Gardes présentes sur 100 % des routes privées. |
| Sessions | Cookie scellé (iron), `HttpOnly`, `Secure`, `SameSite=Lax`, durée bornée côté serveur, invalidation au changement de mot de passe, 12 h max pour un admin, refus de démarrer en prod sans `NUXT_SESSION_PASSWORD` ≥ 32 caractères. |
| Mots de passe | scrypt + sel, comparaison à temps constant, hachage factice pour les comptes inconnus (pas d'énumération par le temps de réponse), verrouillage du compte + plafond par IP. |
| Admin 2FA | TOTP (RFC 6238) maison, secrets chiffrés AES-256-GCM (`TOTP_CLE`), codes de secours hachés, plafond d'essais côté serveur. |
| Réinitialisation | Jeton à usage unique, haché en base, 30 min ; un admin n'est jamais connecté directement par le lien. |
| Anti-CSRF | `server/middleware/origine.ts` : contrôle `Origin`/`Referer` + JSON obligatoire sur toutes les écritures `/api/`. |
| XSS | HTML éditorial assaini à l'écriture par `sanitize-html` (liste blanche courte) ; le texte hérité est échappé avant balisage. |
| Paiement | Webhook protégé par clé (porte fermée si non configurée), double vérification chez FeexPay, contrôle du montant (y compris `NaN`), de la boutique, de la réutilisation d'une transaction ; raccourci sandbox interdit en production. |
| Vidéo | URL signées HMAC, comparaison à temps constant dans le Worker, durée max 4 h, signature liée à l'utilisateur. |
| Quiz | Les bonnes réponses ne sont jamais envoyées avant soumission ; options mélangées par tentative. |
| Tâches | Toutes les routes `/api/taches/*` exigent `TACHES_CLE` (temps constant, refus si clé vide). |
| En-têtes | HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, CSP (stricte sur `/admin`, en observation `Report-Only` ailleurs). |
| Pas de cache | `no-store` sur toutes les routes de compte, paiement, admin. |

D'après la documentation du dépôt (`docs/compte-rendu-retest-15-10.md`, `TODO.md`), la plateforme
est **en ligne** sur `https://emasterclass.bigfive.solutions/`, avec 5 modules pilotes publiés et
une recette du 15/10 sans défaut ouvert côté développement.

---

## 4. Ce qui ne fonctionne pas / n'est pas terminé

Fonctionnalités non branchées ou incomplètes (d'après le code, `README.md` et `TODO.md`) :

| Sujet | État |
|---|---|
| **Envoi d'e-mails** | Pilote `resend` présent mais `NOTIFICATIONS_DRIVER=console` par défaut : les messages (lien de réinitialisation, confirmation d'achat, invitations…) sont **écrits dans les logs serveur**. À vérifier en production. |
| **WhatsApp** | Aucun pilote : les notifications WhatsApp ne partent jamais. |
| **Paiement par carte / Wave** | Désactivés tant que FeexPay n'a pas validé le KYC carte et activé Wave (`FEEXPAY_CARTE_ACTIVE`, `FEEXPAY_WAVE_ACTIVE`). |
| **Remboursements** | Non implémentés (une inscription Live payée sans place passe « à rembourser » et alerte l'équipe, rien de plus). |
| **Performances (onglets Funnel/Ventes/Visites/Clients)** | Attendent GA4/GTM ; affichent « — ». |
| **Contenus** | 5 modules pilotes avec vidéos ; les autres modules attendent leurs vidéos (écran d'attente). |
| **Présence en session** | Saisie manuelle ; sans elle, les taux de présence restent vides. |
| **Google Agenda / Zoom** | En mode `simulation` par défaut ; production dépend des comptes de service et des portées OAuth (voir `TODO.md`). |
| **Tâches sur Vercel Hobby** | Purge et relance des commandes : **une fois par jour** seulement (au lieu d'horaire). Le cycle Live dépend de pg_cron (voir §5.3). |
| **Offre Vercel Hobby** | Réservée à un usage **non commercial** selon les conditions Vercel : non conforme pour une plateforme qui encaisse. |

---

## 5. Failles et risques de sécurité

Classement : 🔴 élevé · 🟠 moyen · 🟡 faible. Aucune faille critique exploitable n'a été trouvée
dans le code lui-même ; les risques élevés tiennent à la **configuration**.

### 5.1 🔴 Comptes de démonstration et mot de passe commun dans un dépôt public

- `scripts/generer-seed.ts:98` contient le mot de passe commun en clair, et le sel est
  **déterministe** (`sha256(id)`), donc les empreintes du seed sont reproductibles.
- `README.md` liste les adresses e-mail réelles des administrateurs supérieurs.
- Le `.gitignore` indique que le dépôt est **public**.
- Le classeur de recette indique que les mots de passe ont été renouvelés via
  `npm run auth:renouveler`, et le TOTP protège les comptes admin.

**À faire** : vérifier en production avec `npm run auth:renouveler` (mode lecture seule)
qu'**aucun** compte n'accepte encore le mot de passe du seed ; supprimer ou désactiver les comptes
de démonstration (`aya@example.ci`, `formateur@bigfive.ci`, `editeur@bigfive.ci`, ainsi que `admin@bigfive.ci`
cité dans les classeurs de recette) ; retirer le mot de passe du dépôt (variable d'environnement pour le seed) ;
envisager de passer le dépôt en privé.

### 5.2 🔴 La double authentification admin peut être désactivée par configuration

`CODE_ADMIN_FOURNISSEUR` accepte `aucun` (le mot de passe seul ouvre l'administration) et
`interne` (le code est écrit dans les **logs** tant que les notifications sont en mode `console`).
La valeur par défaut dans `nuxt.config.ts` est `interne`, pas `totp`. Rien n'interdit `aucun` en
production.

**À faire** : vérifier que la production est sur `totp` ; refuser `aucun` et `interne`+`console`
quand `NODE_ENV=production` (comme c'est déjà fait pour `FEEXPAY_MODE=simulation`) ; mettre `totp`
par défaut.

### 5.3 🟠 Cycle des Live Sessions appelé sur une URL Vercel codée en dur

`supabase/planification-live.sql` appelle
`https://masterclass-omega-five.vercel.app/api/taches/live-sessions` au lieu du domaine canonique.
Si la protection de déploiement Vercel (SSO) est active sur les URL `.vercel.app`, ou si le projet
est renommé, **les rappels J-1 / H-10 / H0 et les transitions de statut ne partent plus**, sans
alerte.

**À faire** : pointer sur `https://emasterclass.bigfive.solutions`, contrôler
`cron.job_run_details`, ajouter une alerte en cas d'échec.

### 5.4 🟠 Dépendances vulnérables (`npm audit --omit=dev`)

15 vulnérabilités (1 élevée, 12 moyennes, 2 faibles), toutes transitives et corrigeables
par `npm audit fix` :

- **Nuxt / Nitro** (moyennes) : contournement des vérifications de chemin des
  `server/middleware` et des `routeRules` via `..`, `//` ou `%2F` sur les routes de pages. Le
  projet s'appuie sur des `routeRules` pour les en-têtes (CSP admin) : **mettre Nuxt à jour**.
- `node-forge` (élevée), `serialize-javascript`, `glob`, `minimatch`, `fast-xml-parser` :
  surtout outillage de build, risque réel faible mais à corriger.

### 5.5 🟠 CSP permissive sur le site public

La CSP effective du site public autorise `'unsafe-inline'`, `'unsafe-eval'` et toute source
`https:` pour les scripts. Elle ne protège quasiment pas contre une injection de script. Une
politique stricte à nonce existe en `Report-Only` (`server/utils/csp.ts`,
`docs/csp-mode-d-emploi.md`) : la basculer en mode bloquant une fois les rapports analysés.

### 5.6 🟠 Relance horaire des commandes jamais planifiée (serveur Node)

`nuxt.config.ts` planifie la tâche `commandes:relancer` toutes les heures, mais Nitro nomme les
tâches d'après le chemin de leur fichier : `server/tasks/commerce/relancer.ts` s'appelle
`commerce:relancer` (le `meta.name` n'est qu'une description). Le build l'annonce :
`Scheduled task commandes:relancer is not defined!`. Sur un serveur Node, les commandes restées
en attente ne sont donc jamais revérifiées chez FeexPay. Sur Vercel, le cron HTTP
(`/api/taches/commandes`) appelle la fonction directement et n'est pas concerné.

**Correctif** : déplacer le fichier en `server/tasks/commandes/relancer.ts`, ou planifier
`commerce:relancer`.

### 5.7 🟡 Points mineurs

- **Données de recette versionnées** : 4 classeurs `.xlsx` à la racine (jusqu'à 2,5 Mo, avec
  captures d'écran) et `docs/recette-captures/` contiennent des e-mails de comptes réels et des
  captures de l'administration. Dans un dépôt public, à sortir du dépôt.
- **`.env.example` est à la fois versionné et listé dans `.gitignore`** : incohérent. Il expose
  l'URL du Worker vidéo et le nom du compte Cloudflare (`analyticsbigfive`).
- **Inscription** : pas de validation du format de l'e-mail côté serveur (`server/api/auth/inscription.post.ts`).
- **Anti-CSRF** : `memeSite()` fait confiance à `X-Forwarded-Host`. Sans risque derrière Vercel
  (en-tête posé par la plateforme), à revoir si l'hébergement change.
- **Moteur Node** : les dépendances exigent Node `^22.22 || ^24.15 || >=26`. Aucun champ
  `engines` ni `.nvmrc` dans le projet : figer la version (Node 24 LTS).
- **Images `sharp`** compilées pour l'architecture de la machine de build : sans conséquence sur
  Vercel (build distant), à garder en tête pour un autre hébergement.

---

## 6. Dettes techniques

### 6.1 🔴 Aucun test automatisé, aucune CI, aucun linter

- 0 fichier de test, pas de Vitest/Playwright, pas d'ESLint/Prettier, pas de `.github/workflows`.
- Seuls filets : `typecheck`, `db:verifier` (bon outil, mais lancé à la main) et `video:verifier`.
- La logique la plus risquée (rapprochement FeexPay, session, TOTP, quiz, attestations) n'est
  couverte par rien. Les nombreux commentaires « la version précédente laissait passer… »
  montrent que ces failles ont été trouvées par relecture, pas par des tests.

**Priorité 1** : CI GitHub Actions (`typecheck` + `db:verifier` + `build`), puis tests unitaires
Vitest sur `server/utils/feexpay.ts`, `session.ts`, `totp.ts`, `quiz.ts`, `motDePasse.ts`, puis
quelques parcours Playwright (inscription → achat simulé → lecture → quiz → attestation).

### 6.2 🟠 Fichiers trop volumineux

| Fichier | Lignes |
|---|---|
| `app/pages/mon-espace/lecture/[slug].vue` | 973 |
| `app/pages/admin/module/[id].vue` | 846 |
| `app/pages/achat/paiement.vue` | 827 |
| `app/pages/admin/apprenants.vue` | 820 |
| `server/data/db.ts` | 1 282 |
| `server/database/catalogue.ts` | 1 173 |
| `server/database/comptes.ts` | 1 084 |
| `scripts/verifier-migrations.mjs` | 1 279 |

Pages Vue de 500 à 1 000 lignes mêlant appels API, état et rendu : à découper en composants et
composables au fil des évolutions, pas en refonte globale.

### 6.3 🟠 Plusieurs sources de vérité

- **Schéma** : `supabase/migrations/` (53 fichiers) **et** `supabase/en-ligne/` (les mêmes,
  renumérotés, générés par `npm run db:sql`) **et** `server/database/types.ts` (types tenus **à la
  main**, 1 178 lignes) à côté de `types.generes.ts` (généré, non versionné). Risque de dérive entre
  le schéma réel et les types.
- **Données** : `server/data/db.ts` → `supabase/seed.sql` → `supabase/en-ligne/99-donnees.sql`,
  plus une dizaine de `supabase/rattrapage-*.sql` exécutés à la main.
- **Registre des migrations hébergé** : le README reconnaît qu'il a été réaligné à la main et
  contient des entrées appliquées hors dépôt. Une partie de l'historique de la base n'existe donc
  pas dans Git.

**Recommandation** : n'appliquer le schéma que par `supabase db push` (CLI liée au projet),
abandonner à terme `en-ligne/`, générer les types depuis la base et ne garder à la main que des
alias.

### 6.4 🟠 Exploitation reposant sur des étapes manuelles

- SQL à exécuter dans le SQL Editor dans l'ordre (voir `TODO.md`).
- Crons répartis entre Vercel (2 tâches/jour) et pg_cron (cycle Live), avec des tâches Nitro
  (`scheduledTasks`) qui **ne s'exécutent pas sur Vercel**.
- Encodage vidéo : exécutant ffmpeg à lancer sur une machine à part (`npm run video:encoder`).
- Variables d'environnement nombreuses (~40) et couplées (`CRON_SECRET` = `TACHES_CLE`,
  `VIDEO_SIGNING_SECRET` partagé avec le Worker, etc.), sans contrôle au démarrage.

**Recommandation** : un script `npm run verifier:env` qui valide la configuration de production
au démarrage, et un runbook unique d'exploitation.

### 6.5 🟡 Auth maison plutôt que Supabase Auth

Sessions, hachage, TOTP, verrouillage et réinitialisation sont réécrits à la main. Le travail est
soigné, mais tout le code de sécurité est à maintenir par l'équipe. Supabase Auth n'est utilisé que
comme voie de secours pour l'envoi du code admin. Pas de changement à court terme ; à garder en
tête.

### 6.6 🟡 Hygiène du dépôt

- Racine encombrée : 4 classeurs de recette `.xlsx`, `plans/` (dont un fichier au nom généré
  `ok-refaisons-un-tour-snazzy-hoare.md`), `.agents/`, `.claude/`, `skills-lock.json`, maquettes PDF
  et HTML — à ranger dans `docs/` ou hors du dépôt.
- Nombreuses branches distantes non supprimées (`jl/exciting-turing-7b6ceb`,
  `jl/gallant-shtern-6fca5c`…, typiques des worktrees d'agents).
- Nommage entièrement en français (fichiers, fonctions, tables) : cohérent, mais à connaître pour
  tout nouvel arrivant.
- Commentaires très longs, parfois narratifs (« la version précédente… ») : utiles pour comprendre
  l'historique, mais ils alourdissent la lecture ; l'historique a plutôt sa place dans Git.
- Un seul contributeur réel (≈ 210 commits entre le 19/08 et le 16/11/2026) : forte dépendance à
  la connaissance de cette personne.

---

## 7. Plan d'action recommandé

| # | Action | Priorité | Effort |
|---|---|---|---|
| 1 | Vérifier en production : mots de passe du seed renouvelés, comptes démo supprimés, `CODE_ADMIN_FOURNISSEUR=totp`, `NOTIFICATIONS_DRIVER=resend` | 🔴 | 1 h |
| 2 | Interdire `aucun`/`interne` pour la 2FA en production dans le code | 🔴 | 1 h |
| 3 | `npm audit fix` + mise à jour de Nuxt, figer Node 24 (`engines`, `.nvmrc`) | 🟠 | ½ j |
| 4 | Corriger l'URL de pg_cron, vérifier `cron.job_run_details` | 🟠 | 30 min |
| 5 | Retirer mot de passe, e-mails réels et classeurs de recette du dépôt ; décider public/privé | 🟠 | ½ j |
| 6 | CI GitHub Actions : typecheck + db:verifier + build | 🔴 | ½ j |
| 7 | Tests Vitest sur paiement, session, TOTP, quiz | 🔴 | 2–3 j |
| 8 | ESLint + Prettier | 🟠 | ½ j |
| 9 | Passer la CSP stricte (nonce) en mode bloquant | 🟠 | 1–2 j |
| 10 | Passer Vercel en offre Pro (usage commercial, crons plus fréquents) | 🟠 | décision |
| 11 | Unifier la gestion du schéma (`db push` uniquement, types générés) | 🟡 | 1–2 j |
| 12 | Découper les pages Vue de plus de 600 lignes au fil des évolutions | 🟡 | continu |

---

## 8. Environnements et garde-fou de développement

**Il n'y a pas un fichier `.env` par environnement.** L'application lit un seul `.env` à la
racine en local. Sur Vercel, les variables viennent du tableau de bord (Production, Preview).
Il n'existe qu'une base Supabase hébergée, et aucune préproduction.

La base visée dépend donc **uniquement** de `SUPABASE_URL` / `SUPABASE_SECRET_KEY`. La clé secrète
contourne la sécurité des lignes : avant le 30/11, un `.env` contenant les accès de production
faisait écrire `npm run dev` dans la vraie base.

**Garde-fou ajouté le 30/11** (`server/utils/gardeBase.ts`, appelé par
`server/database/client.ts` et averti au démarrage par `server/plugins/gardeBase.ts`) :

| Situation sous `npm run dev` | Résultat |
|---|---|
| `SUPABASE_URL` locale (`127.0.0.1`, `localhost` : `npm run db:demarrer`) | acceptée |
| Base distante dont l'identifiant est dans `SUPABASE_DEV_PROJET_AUTORISE` | acceptée |
| Toute autre base distante | **refusée** : message dans le terminal, chaque appel à l'API répond 500 avec l'explication |
| Base égale à `SUPABASE_PROJET_PRODUCTION` | **refusée**, même si elle a été autorisée par erreur |
| Build de production (`npm run build`, Vercel) | aucun contrôle |

Limites : le garde-fou protège le **serveur de développement** seulement. Les scripts
(`auth:renouveler`, `db:appliquer`, `db:comparer`, `quiz:importer`…) lisent le même `.env` et
continuent d'écrire là où il pointe. C'est voulu pour certains, qui servent justement à agir sur la
production. Le stockage vidéo (`VIDEO_BASE_URL`) n'a pas d'équivalent local : le laisser vide en
développement pour utiliser la route `/medias`.

---

## 9. Commandes utiles pour reprendre le projet

```bash
nvm use 24              # Node 22 ou 24 LTS (Node 25 n'est pas supporté)
npm ci
npm run dev             # tourne sans aucun compte externe (modes simulation)
npm run typecheck       # 0 erreur au 30/11
npm run db:verifier     # 257 contrôles SQL sur PGlite, sans Docker
npm run build
npm audit --omit=dev
```

Documents à lire ensuite : `README.md` (très complet), `TODO.md` (actions manuelles en
attente), `docs/guide-admin.md`, `docs/live-sessions.md`, `docs/csp-mode-d-emploi.md`.
