import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'

/**
 * Découpage du front par module fonctionnel (docs/refonte-architectutre-mvvm.md).
 *
 * `app/core/` est le socle commun ; `app/modules/<module>/` regroupe, pour une
 * fonctionnalité, ses couches `models/`, `services/`, `viewmodels/` et `views/`.
 * Nuxt ne les connaît pas d'office : les composants et les auto-imports sont
 * déclarés ci-dessous, module par module.
 *
 * Les composants gardent le nom qu'ils avaient avant le découpage : le
 * sous-dossier d'origine (`admin/`, `espace/`, `ui/`…) est conservé sous
 * `views/components/`, et Nuxt en tire le préfixe (`AdminVoletAcces`,
 * `EspaceControlesVideo`, `UiBaseButton`…). Aucune page n'a donc à changer.
 */
const DOSSIER_MODULES = fileURLToPath(new URL('./app/modules', import.meta.url))
const MODULES = existsSync(DOSSIER_MODULES)
  ? readdirSync(DOSSIER_MODULES, { withFileTypes: true })
      .filter((entree) => entree.isDirectory())
      .map((entree) => entree.name)
      .sort()
  : []

/**
 * Dossiers `app/modules/<module>/<sous-dossier>` qui existent : Nuxt avertit
 * pour chaque dossier déclaré absent, et la plupart des modules n'ont pas
 * encore toutes leurs couches. Lu au démarrage : après avoir créé une couche
 * (`views/`, `services/`…), relancer `npm run dev`.
 */
function dossiersModules(sousDossier: string): string[] {
  return MODULES.filter((module) =>
    existsSync(fileURLToPath(new URL(`./app/modules/${module}/${sousDossier}`, import.meta.url))),
  )
}

// `nuxt dev` pose NODE_ENV=development, `nuxt build` pose production. Quelques
// réglages ci-dessous ne valent que pour le paquet livré : appliqués aussi au
// serveur de développement, ils allongeaient le premier démarrage sans rien
// apporter.
const enDeveloppement = process.env.NODE_ENV === 'development'

// Adresse canonique : sitemap, robots.txt, balises canoniques, schema.org.
// L'adresse Vercel n'est qu'un repli de préproduction, jamais à indexer.
const SITE_URL = process.env.NUXT_PUBLIC_SITE_URL || 'https://emasterclass.bigfive.solutions'

/**
 * Politique de sécurité du contenu (audit du 20/10).
 *
 * Le site public charge GTM et ce que le conteneur y ajoute, le tunnel le SDK
 * FeexPay puis les pages de paiement d'Orange, de Wave ou de la banque (3-D
 * Secure), la salle de coaching le Meeting SDK de Zoom (scripts de
 * source.zoom.us et de CloudFront, WebAssembly, travailleurs `blob:`), le
 * lecteur hls.js le diffuseur vidéo (`blob:` pour la source média). Aucune de
 * ces listes d'hôtes n'est fermée : on ne peut pas énumérer les banques. La
 * politique du site admet donc `https:` comme source, et tient ce qui ne
 * dépend d'aucun tiers : pas de plugin (`object-src`), pas de `<base>`
 * détournée, pas d'encadrement par un autre site, rien en clair (`http:`),
 * pas de script en `data:`.
 *
 * Le back-office ne charge aucun de ces tiers : ses scripts viennent du site
 * seul. Le `'unsafe-inline'` y reste, pour la charge utile que Nuxt écrit dans
 * la page.
 *
 * Le durcissement est en observation : chaque page du site public reçoit en
 * plus une politique à hôtes nommés et à nonce, en `Report-Only`, dont les
 * rapports arrivent à /api/csp-rapport (server/utils/csp.ts). Quand elle
 * remplacera celle-ci : docs/csp-mode-d-emploi.md.
 */
const CSP_COMMUNE = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self' https:",
  "style-src 'self' 'unsafe-inline' https:",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https:",
  "media-src 'self' blob: https:",
  `connect-src 'self' https: wss:${enDeveloppement ? ' ws:' : ''}`,
  "worker-src 'self' blob:",
  "frame-src 'self' https:",
  "manifest-src 'self'",
]
const CSP_SITE = [
  ...CSP_COMMUNE,
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: https:",
].join('; ')
const CSP_ADMIN = [...CSP_COMMUNE, "script-src 'self' 'unsafe-inline'"].join('; ')

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  // `NUXT_DEVTOOLS=0 npm run dev` les coupe : ils ajoutent leur propre client
  // à compiler au démarrage à froid, pour rien quand on ne s'en sert pas.
  devtools: { enabled: process.env.NUXT_DEVTOOLS !== '0' },

  modules: [
    '@nuxt/fonts',
    '@nuxt/image',
    '@nuxt/icon',
    '@pinia/nuxt',
    '@nuxtjs/robots',
    '@nuxtjs/sitemap',
    'nuxt-schema-org',
    '@vite-pwa/nuxt',
  ],

  css: ['~/assets/css/main.css'],

  // Composants du socle puis de chaque module (voir DOSSIER_MODULES en tête).
  // `views/components/` : composants internes, préfixés par leur sous-dossier.
  // `views/*.vue` : vues d'écran (`LectureView`…), appelées par les pages
  // minces de `app/pages/`, sans préfixe.
  components: {
    dirs: [
      { path: '~/core/components' },
      ...dossiersModules('views/components').map((module) => ({
        path: `~/modules/${module}/views/components`,
      })),
      ...dossiersModules('views').map((module) => ({
        path: `~/modules/${module}/views`,
        pattern: '*.vue',
        pathPrefix: false,
      })),
    ],
  },

  // Auto-imports du socle et des couches de chaque module. Les dossiers
  // `composables/` et `utils/` d'origine ont été vidés dans ceux-ci.
  imports: {
    dirs: [
      'core/composables',
      'core/integrations',
      'core/utils',
      ...['models', 'services', 'viewmodels'].flatMap((couche) =>
        dossiersModules(couche).map((module) => `modules/${module}/${couche}`),
      ),
    ],
  },

  // Les icônes Phosphor sont servies depuis le paquet local, côté serveur
  // comme côté client : sans ce réglage, le rendu serveur allait les chercher
  // sur l'API Iconify et échouait hors ligne.
  icon: {
    // `serverBundle.icons` n'existe pas dans @nuxt/icon 2.5 : la liste qui s'y
    // trouvait était ignorée par le module (`ServerBundleOptions` n'accepte que
    // `collections`, `remote`, `disabled`, `externalizeIconsJson`) et faisait
    // échouer `npm run typecheck`. Sans `collections`, le module retombe de
    // toute façon sur les collections installées — c'est-à-dire Phosphor en
    // entier. L'option est donc écrite telle qu'elle s'applique réellement.
    //
    // Réduire le paquet serveur aux seules icônes employées demande de passer
    // une collection filtrée (`getIcons()` de @iconify/utils sur
    // @iconify-json/ph), pas une liste de noms.
    serverBundle: { collections: ['ph'] },
    clientBundle: { scan: true, sizeLimitKb: 512 },
  },

  vite: {
    plugins: [tailwindcss()],
  },

  runtimeConfig: {
    // Scelle les cookies de session (chiffrement + signature). 32 caractères
    // minimum ; obligatoire en production, sinon le serveur refuse d'ouvrir
    // une session (voir server/utils/session.ts).
    sessionPassword: process.env.NUXT_SESSION_PASSWORD || '',

    // Envoi des e-mails et messages WhatsApp (codes de vérification, liens
    // d'invitation, suivi du coaching privé). `console` écrit dans la sortie
    // du serveur tant qu'aucun fournisseur n'est retenu (voir
    // server/utils/notifications.ts).
    notificationsDriver: process.env.NOTIFICATIONS_DRIVER || 'console',
    // Pilote `resend` : clé d'API et expéditeur d'un domaine vérifié chez
    // Resend. SMTP_EXPEDITEUR et SMTP_NOM servent aussi au SMTP de Supabase Auth.
    resendApiKey: process.env.RESEND_API_KEY || '',
    emailExpediteur: process.env.SMTP_EXPEDITEUR || '',
    emailNom: process.env.SMTP_NOM || 'E-Masterclass Big Five',
    // Boîte de l'équipe : reçoit le formulaire de contact et les demandes
    // d'activation du coaching privé.
    contactDestinataire: process.env.CONTACT_DESTINATAIRE || 'contacts@bigfiveabidjan.com',

    // Code de la double vérification admin : `interne` (table codes_verification
    // + notifier) ou `supabase-auth` (Supabase Auth émet, envoie et vérifie le
    // code avec son SMTP) ou `aucun` (double vérification suspendue) — voir
    // server/utils/codeAdmin.ts.
    codeAdminFournisseur: process.env.CODE_ADMIN_FOURNISSEUR || 'interne',
    // Chiffre les secrets TOTP au repos. Distincte du scellement de session :
    // compromettre l'une ne doit pas livrer l'autre.
    totpCle: process.env.TOTP_CLE || '',

    // Accès à la base Supabase. La clé secrète (`sb_secret_…`, nouveau système
    // de clés — l'ancienne `service_role` reste acceptée en secours) contourne
    // la sécurité au niveau des lignes : elle reste hors du bloc `public`,
    // donc jamais servie au navigateur (voir server/database/client.ts).
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseSecretKey:
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '',

    // Diffusion des vidéos. Le secret scelle les autorisations de lecture ; il
    // est partagé avec le Worker Cloudflare, qui les vérifie. La base pointe
    // sur ce Worker en production, sur la route locale `/medias` en
    // développement (voir server/utils/video.ts).
    videoSigningSecret: process.env.VIDEO_SIGNING_SECRET || '',
    videoBaseUrl: process.env.VIDEO_BASE_URL || '',

    // Encaissement FeexPay : `simulation` (développement, refusé en
    // production), `sandbox` ou `live`. La clé d'API sert au navigateur pour
    // ouvrir la fenêtre de paiement et au serveur pour vérifier le statut ;
    // la clé du webhook filtre les appels étrangers (voir server/utils/feexpay.ts).
    feexpayMode: process.env.FEEXPAY_MODE || 'simulation',
    feexpayShopId: process.env.FEEXPAY_SHOP_ID || '',
    feexpayApiKey: process.env.FEEXPAY_API_KEY || '',
    feexpayBaseUrl: process.env.FEEXPAY_BASE_URL || 'https://api-v2.feexpay.me',
    feexpayWebhookCle: process.env.FEEXPAY_WEBHOOK_CLE || '',

    // Tâches planifiées (purge des comptes dont la suppression est échue,
    // rappel à J-3). Nitro les exécute lui-même sur un serveur Node ; sur un
    // hébergement sans processus permanent (Vercel), un cron externe appelle
    // POST /api/taches/purger avec cette clé en en-tête Bearer.
    tachesCle: process.env.TACHES_CLE || '',

    // Conversions publicitaires côté serveur des inscriptions Live Session
    // (CDC 10.B), en plus de l'API Conversions de Meta. Vides, rien ne part.
    // Le pixel TikTok est celui du back-office (Tracking) ; LinkedIn attend
    // l'identifiant de la règle de conversion « Inscription Live Session ».
    tiktokEventsJeton: process.env.TIKTOK_EVENTS_JETON || '',
    linkedinCapiJeton: process.env.LINKEDIN_CAPI_JETON || '',
    linkedinConversionId: process.env.LINKEDIN_CONVERSION_ID || '',

    // Zoom : `simulation` (réunion fictive, salle simulée) ou `live`. Deux
    // applications Zoom : Server-to-Server OAuth pour créer les réunions,
    // Meeting SDK pour les rejoindre depuis la plateforme (voir server/utils/zoom.ts).
    zoomMode: process.env.ZOOM_MODE || 'simulation',
    zoomAccountId: process.env.ZOOM_ACCOUNT_ID || '',
    zoomClientId: process.env.ZOOM_CLIENT_ID || '',
    zoomClientSecret: process.env.ZOOM_CLIENT_SECRET || '',
    zoomSdkClientId: process.env.ZOOM_SDK_CLIENT_ID || '',
    zoomSdkClientSecret: process.env.ZOOM_SDK_CLIENT_SECRET || '',

    // Google Agenda : `simulation` (identifiant fictif, aucun appel) ou
    // `live`. Un compte de service, sa clé privée en base64, et un agenda
    // partagé en écriture avec ce compte (voir server/utils/googleAgenda.ts).
    googleAgendaMode: process.env.GOOGLE_AGENDA_MODE || 'simulation',
    googleServiceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '',
    googleServiceAccountClePrivee: process.env.GOOGLE_SERVICE_ACCOUNT_CLE_PRIVEE || '',
    googleAgendaId: process.env.GOOGLE_AGENDA_ID || '',

    public: {
      siteUrl: SITE_URL,
      // Le tunnel charge le SDK FeexPay seulement quand le prestataire est branché.
      feexpayActif: (process.env.FEEXPAY_MODE || 'simulation') !== 'simulation',
      feexpaySdkUrl: `${(process.env.FEEXPAY_BASE_URL || 'https://api-v2.feexpay.me').replace(/\/$/, '')}/feexpay-javascript-sdk/index.js`,
      // Visa et Djamo passent par la carte, que FeexPay refuse tant que le KYC
      // carte de la boutique n'est pas validé : « Bientôt disponible » sauf
      // mention contraire.
      feexpayCarteActive: process.env.FEEXPAY_CARTE_ACTIVE === 'true',
      // Wave (Côte d'Ivoire) : FeexPay répond « Wave aggregated merchant not
      // configured for this merchant » tant qu'il ne l'a pas activé sur le
      // compte marchand (constat du 15/10) — annoncé « Bientôt disponible »
      // dans le tunnel tant que la variable ne vaut pas `true`.
      feexpayWaveActive: process.env.FEEXPAY_WAVE_ACTIVE === 'true',
      // La salle Zoom charge le Meeting SDK seulement quand Zoom est branché.
      zoomActif: (process.env.ZOOM_MODE || 'simulation') === 'live',
    },
  },

  // Le site est intégralement en français (spec SEO §11).
  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#80368D' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },

  site: {
    url: SITE_URL,
    name: 'E-Masterclass Big Five',
    description:
      "Plateforme de formation en ligne de BigFiveAbidjan SARL : programmes Social Média et Entrepreneurs, modules courts et attestations de suivi.",
    defaultLocale: 'fr',
  },

  // Spec SEO §2 : pages non indexables. Le noindex par page est posé en plus
  // via useHead dans les layouts privés — robots.txt n'est pas un substitut.
  robots: {
    disallow: [
      '/connexion',
      '/inscription',
      '/mot-de-passe-oublie',
      '/reinitialiser-mot-de-passe',
      '/achat',
      '/mon-espace',
      // Attention : « /formateur » sans barre finale bloquerait aussi /formateurs.
      '/formateur/',
      '/formateur$',
      '/admin',
      '/certificats',
      // Les pages de résultat seulement : « /verifier » sans barre finale
      // bloquerait aussi la page de saisie, qui doit être trouvable.
      '/verifier/',
      '/hors-ligne',
      // Prévisualisation d'un module non publié : trois protections plutôt
      // qu'une, la balise noindex étant posée par la page elle-même.
      '/apercu',
    ],
  },

  // Spec SEO §8 : sitemap = uniquement les URL canoniques indexables.
  sitemap: {
    exclude: [
      '/connexion',
      '/inscription',
      '/mot-de-passe-oublie',
      '/reinitialiser-mot-de-passe',
      '/achat/**',
      '/mon-espace/**',
      '/formateur/**',
      '/admin/**',
      '/certificats/**',
      // La page de saisie /verifier est indexable et listée dans le sitemap ;
      // seules les pages de résultat, nominatives, en sont exclues. « /* » et
      // non « /** » : le globstar emporte aussi le parent et sortirait
      // /verifier du sitemap sans rien signaler.
      '/verifier/*',
      '/apercu/**',
      '/hors-ligne',
    ],
    sources: ['/api/__sitemap__/urls'],
    // Le module met le sitemap en cache dix minutes en production. La spec
    // demande une mise à jour à chaque publication : pas de cache.
    cacheMaxAgeSeconds: 0,
  },

  // Spec SEO §9 : Organization global, le reste est posé page par page.
  schemaOrg: {
    identity: {
      type: 'Organization',
      name: 'E-Masterclass Big Five',
      legalName: 'BigFiveAbidjan SARL',
      url: SITE_URL,
      logo: '/images/logo.svg',
      sameAs: [],
    },
  },

  // Spec SEO §11 : la plateforme s'installe comme application. Le contenu et
  // les métadonnées sont identiques au site — la PWA n'est pas une variante.
  pwa: {
    // « Mise à jour disponible » proposée à l'écran (planche B, écran 13)
    // plutôt qu'appliquée en silence — voir app/core/components/layout/BandeauPwa.vue.
    registerType: 'prompt',
    manifest: {
      name: 'E-Masterclass Big Five',
      short_name: 'E-Masterclass',
      description:
        'Modules de 60 minutes pour les professionnels du Social Media et les entrepreneurs d’Afrique francophone.',
      lang: 'fr',
      dir: 'ltr',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: '#faf9fc',
      theme_color: '#80368D',
      categories: ['education', 'business'],
      icons: [
        { src: '/images/pwa/icone-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/images/pwa/icone-512.png', sizes: '512x512', type: 'image/png' },
        {
          src: '/images/pwa/icone-maskable-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
      shortcuts: [
        { name: 'Mon espace', url: '/mon-espace' },
        { name: 'Catalogue des modules', url: '/modules' },
      ],
    },
    workbox: {
      // Le catalogue et les pages publiques passent par le réseau d'abord :
      // un contenu périmé serait pire qu'un chargement un peu plus lent. Sans
      // réseau, la navigation retombe sur l'écran hors ligne (planche B, 13).
      // Pas de `navigateFallback` : Workbox l'aurait servi à CHAQUE navigation,
      // réseau ou non (comportement « application monopage »), et tout le site
      // affichait l'écran hors ligne dès que le service worker était installé.
      // L'écran de repli n'est servi que si le réseau échoue (précache ci-dessous).
      navigateFallback: null,
      additionalManifestEntries: [{ url: '/hors-ligne', revision: String(Date.now()) }],
      globPatterns: ['**/*.{js,css,ico,png,svg,webp,woff2}'],
      runtimeCaching: [
        {
          urlPattern: ({ request, url }) =>
            request.mode === 'navigate' &&
            !/^\/(api|admin|mon-espace|achat)/.test(url.pathname),
          handler: 'NetworkOnly',
          options: { precacheFallback: { fallbackURL: '/hors-ligne' } },
        },
        {
          // Les visuels et polices, eux, gagnent à être servis depuis le cache.
          urlPattern: ({ request }) => ['image', 'font', 'style'].includes(request.destination),
          handler: 'StaleWhileRevalidate',
          options: { cacheName: 'emc-statiques', expiration: { maxEntries: 120 } },
        },
      ],
    },
    client: { installPrompt: true },
    devOptions: { enabled: false },
    // Le Meeting SDK de Zoom embarque son propre React : deux fragments de
    // 5,4 Mo et 3,2 Mo, que Workbox écarte du préchargement au-delà de 2 Mio.
    // C'est le bon comportement — les précharger reviendrait à imposer neuf
    // mégaoctets à l'installation de l'application à tout apprenant, y compris
    // à ceux qui n'ouvriront jamais une session de coaching, sur un forfait
    // mobile ivoirien. Ils restent servis par le réseau quand la salle s'ouvre.
    // Sans cette ligne, l'exclusion fait échouer le build au lieu d'avertir.
    showMaximumFileSizeToCacheInBytesWarning: true,
  },

  fonts: {
    families: [
      { name: 'Jost', provider: 'google', weights: [300, 400, 500, 600] },
      { name: 'Mulish', provider: 'google', weights: [400, 600, 700, 800] },
    ],
  },

  /**
   * En-têtes de sécurité et cache des lectures publiques.
   *
   * **Les pages ne sont pas mises en cache, et c'est délibéré** : `app.vue`
   * restaure la session avant le premier rendu, et l'en-tête public affiche
   * « Mon espace » ou « Connexion » selon l'état. Une page mise en cache
   * servirait le HTML d'un visiteur connecté à tous les autres. Seules les
   * routes d'API du catalogue, qui ne dépendent d'aucun compte, sont cachées.
   *
   * La CSP (voir CSP_SITE en tête de fichier) admet les tiers dont le site a
   * besoin — GTM, FeexPay, Zoom — et ferme tout le reste ; le back-office, qui
   * n'en charge aucun, a la sienne, plus stricte. `X-Powered-By` est retiré
   * par server/plugins/entetes.ts.
   */
  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
        'Content-Security-Policy': CSP_SITE,
      },
    },
    '/admin/**': { headers: { 'Content-Security-Policy': CSP_ADMIN } },

    // Contenu éditorial : il change à la publication, pas à la requête. Une
    // minute suffit à absorber une pointe de trafic sans que l'équipe attende
    // pour voir son travail en ligne.
    // `/**` ne couvre pas le chemin nu : chaque route est déclarée dans ses
    // deux formes, l'index et le détail.
    '/api/modules': { cache: { maxAge: 60 } },
    '/api/modules/**': { cache: { maxAge: 60 } },
    '/api/programmes': { cache: { maxAge: 60 } },
    '/api/programmes/**': { cache: { maxAge: 60 } },
    '/api/formateurs': { cache: { maxAge: 60 } },
    '/api/formateurs/**': { cache: { maxAge: 60 } },
    '/api/articles': { cache: { maxAge: 60 } },
    '/api/articles/**': { cache: { maxAge: 60 } },
    '/api/thematiques': { cache: { maxAge: 300 } },
    '/api/referentiels': { cache: { maxAge: 300 } },

    // Rien de ce qui touche à un compte, à un paiement ou à une session ne doit
    // être caché — pas même par un intermédiaire.
    '/api/auth/**': { headers: { 'Cache-Control': 'no-store' } },
    '/api/mon-espace/**': { headers: { 'Cache-Control': 'no-store' } },
    '/api/admin/**': { headers: { 'Cache-Control': 'no-store' } },
    '/api/formateur/**': { headers: { 'Cache-Control': 'no-store' } },
    '/api/commandes': { headers: { 'Cache-Control': 'no-store' } },
    '/api/commandes/**': { headers: { 'Cache-Control': 'no-store' } },
    '/api/zoom/**': { headers: { 'Cache-Control': 'no-store' } },
    // Visibilité par profil (CDC 10.G) et disponibilité des places : jamais en cache.
    '/api/live-sessions': { headers: { 'Cache-Control': 'no-store' } },
    '/api/live-sessions/**': { headers: { 'Cache-Control': 'no-store' } },
    '/api/taches/**': { headers: { 'Cache-Control': 'no-store' } },
    '/api/paiements/**': { headers: { 'Cache-Control': 'no-store' } },
    '/api/certificats/**': { headers: { 'Cache-Control': 'no-store' } },
    // L'aperçu sert un brouillon à qui détient le jeton : jamais de cache.
    '/api/apercu/**': { headers: { 'Cache-Control': 'no-store' } },
  },

  nitro: {
    prerender: { crawlLinks: false },
    experimental: { tasks: true },
    scheduledTasks: {
      // Chaque nuit à 3 h : suppression définitive des comptes échus et rappel J-3.
      '0 3 * * *': ['comptes:purger', 'video:purger'],
      // Toutes les heures : commandes restées en attente, revérifiées chez FeexPay.
      '0 * * * *': ['commandes:relancer'],
      // Toutes les 5 minutes : cycle des Live Sessions (CDC §7). Sur Vercel,
      // c'est pg_cron qui appelle /api/taches/live-sessions (supabase/planification-live.sql).
      '*/5 * * * *': ['live:cycle'],
    },
    // Les runtimes de ces modules doivent être inlinés : laissés externes, le
    // build de production émet des imports relatifs qui sortent du projet.
    // Au build seulement : en développement, Nitro les lit depuis node_modules
    // et les inliner obligeait Rollup à les rebundler à chaque démarrage à
    // froid — « Nuxt Nitro server built in 25242ms » à lui seul.
    externals: enDeveloppement
      ? undefined
      : {
          // `sanitize-html` est en CommonJS et charge `htmlparser2` par
          // `require()`, alors que celui-ci n'est plus publié qu'en ES Module :
          // sur le runtime de production, l'appel échouait (ERR_REQUIRE_ESM)
          // et toute route qui assainit du HTML répondait 500, à commencer
          // par la bannière d'accueil. Inlinés, les deux sont compilés dans
          // le paquet serveur et plus aucun `require()` ne part à l'exécution.
          inline: [
            '@nuxtjs/robots',
            '@nuxtjs/sitemap',
            '@nuxt/icon',
            '@nuxt/image',
            'nuxt-schema-org',
            'sanitize-html',
            'htmlparser2',
          ],
        },
  },

  typescript: { strict: true },
})
