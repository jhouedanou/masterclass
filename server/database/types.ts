/**
 * Description du schéma `public` pour `@supabase/supabase-js`.
 *
 * Tenue à la main et alignée sur `supabase/migrations/`. `npm run db:types`
 * produit à côté `types.generes.ts` directement depuis la base : c'est le
 * fichier de contrôle à comparer après toute nouvelle migration. Ce fichier-ci
 * reste la source tenue, car les dépôts et les mappers s'appuient sur les types
 * de lignes qu'il exporte nommément.
 *
 * Les jointures ne passent pas par les ressources imbriquées de PostgREST :
 * les dépôts de `server/database/` assemblent les données en TypeScript, ce qui
 * évite d'avoir à décrire ici les relations et garde des requêtes lisibles sur
 * un catalogue de cette taille.
 */

export type ProgrammeSlugSql = 'social-media' | 'entrepreneurs'
export type StatutModuleSql = 'disponible' | 'en-preparation' | 'brouillon' | 'annonce' | 'live-session'
export type StatutPublicationSql = 'brouillon' | 'publie'
export type RoleUtilisateurSql = 'apprenant' | 'formateur' | 'admin-contenu' | 'admin-superieur'
export type StatutSessionSql = 'planifiee' | 'annulee' | 'terminee'
export type CategorieArticleSql =
  | 'Social Média'
  | 'Entrepreneuriat'
  | 'Actualités E-Masterclass Big Five'
export type MoyenCommandeSql = 'mobile-money' | 'wave' | 'djamo' | 'visa'
export type StatutCommandeSql = 'attente' | 'verification' | 'confirmee' | 'echec'
export type MoyenTransactionSql =
  | 'Orange Money'
  | 'MTN Money'
  | 'Moov Money'
  | 'Wave'
  | 'Djamo'
  | 'Visa'
export type StatutTransactionSql = 'reussie' | 'echouee' | 'en-attente'
export type StatutCoachingPriveSql =
  | 'en-attente'
  | 'en-etude'
  | 'confirmee-attente-paiement'
  | 'payee'
  | 'realisee'
  | 'refusee'
  | 'expiree'
  | 'annulee'
export type StatutCandidatureSql = 'nouvelle' | 'en-etude' | 'refusee' | 'acceptee'
export type CodeEchecPaiementSql =
  | 'solde-insuffisant'
  | 'annule-utilisateur'
  | 'delai-depasse'
  | 'reseau-operateur'
  | 'carte-refusee'
  | 'interruption-reseau'
  | 'doublon'
  | 'erreur-inconnue'
export type OrigineNoteSql = 'collective' | 'privee'
export type CategorieReferentielSql = 'reseau' | 'outil' | 'canal' | 'audience'
export type CleBlocVitrineSql = 'accueil' | 'banniere' | 'programmes' | 'annonce' | 'legales'
export type SectionAdminSql =
  | 'administration-acces'
  | 'cms-site-vitrine'
  | 'fiches-commerciales'
  | 'modules-chapitres'
  | 'offres-commerciales'
  | 'formateurs'
  | 'calendrier-sessions'
  | 'coaching-prive'
  | 'candidatures-formateurs'
  | 'ressources-scripts'
  | 'blog'
  | 'referencement-contenu'
  | 'referencement-avance'
  | 'historique-versions'
  | 'statistiques-performance'
  | 'performances-marketing'
  | 'transactions-paiements'
  | 'apprenants'
  | 'attestations'
  | 'live-sessions'
export type StatutSessionLiveSql = 'brouillon' | 'publiee' | 'en-cours' | 'terminee' | 'annulee'
export type StatutInscriptionLiveSql = 'attente' | 'confirmee' | 'expiree' | 'annulee' | 'a-rembourser'
export type VisibiliteLiveSql = 'personne' | 'admins' | 'tous'

/** Colonnes « Référencement et partage », dépliées sur les quatre entités
 *  éditables depuis le back-office. */
export type ColonnesSeo = {
  seo_mot_cle_principal: string | null
  seo_title: string | null
  seo_meta_description: string | null
  seo_og_title: string | null
  seo_og_description: string | null
  seo_og_image: string | null
  seo_canonical: string | null
  seo_indexable: boolean
}

export type ProgrammeRow = ColonnesSeo & {
  id: string
  slug: ProgrammeSlugSql
  nom: string
  surtitre_hero: string
  h1_variable: string
  description_hero: string
  cta_hero: string
  description_programme: string
  description_carte: string
  couleur: string
  statut: StatutPublicationSql
  cree_le: string
  maj_le: string
}

export type PhaseRow = {
  id: string
  programme: ProgrammeSlugSql
  numero: number
  nom: string
  statut: StatutPublicationSql
  date_ouverture: string | null
  cree_le: string
}

export type ThematiqueRow = {
  id: string
  numero: number
  nom: string
  programme: ProgrammeSlugSql
  phase_id: string
  statut: StatutPublicationSql
  position: number
  cree_le: string
}

export type AlerteLancementRow = {
  id: string
  module_id: string
  email: string
  whatsapp: string | null
  cree_le: string
}

export type FormateurRow = ColonnesSeo & {
  id: string
  slug: string
  nom: string
  expertise: string
  bio: string
  presentation: string
  linkedin: string | null
  programme_principal: ProgrammeSlugSql
  photo: string
  photo_alt: string | null
  signature: string | null
  fiche_complete: boolean
  coaching_prive_fcfa_heure: number
  position: number
  coaching_prive_actif: boolean
  email_pro: string
  whatsapp: string
  activation_coaching_demandee_le: string | null
  cree_le: string
  maj_le: string
}

export type ModuleRow = ColonnesSeo & {
  id: string
  slug: string
  numero: number
  titre: string
  programme: ProgrammeSlugSql
  thematique_id: string
  formateur_id: string
  promesse: string
  pourquoi: string
  pour_qui: string[]
  prerequis: string
  acquis: string[]
  livrable: string
  faq: { question: string; reponse: string }[]
  duree_minutes: number
  prix_fcfa: number
  statut: StatutModuleSql
  publie_le: string | null
  date_lancement: string | null
  prix_masque: boolean
  points_forts: string[]
  image: string | null
  image_alt: string | null
  video_intro_cle: string | null
  pret_le: string | null
  filigrane_actif: boolean
  telechargement_bloque: boolean
  cree_le: string
  maj_le: string
}

export type VideoRow = {
  id: string
  cle: string
  nom: string
  nom_fichier: string
  taille_octets: number | null
  duree_secondes: number | null
  format: 'hls' | 'fichier'
  depose_par: string | null
  depose_le: string
  maj_le: string
}

export type TravailVideoRow = {
  id: string
  video_id: string
  cle: string
  statut: 'en-file' | 'encodage' | 'termine' | 'echec'
  tentatives: number
  paliers: string[] | null
  duree_secondes: number | null
  octets: number | null
  erreur: string | null
  pris_le: string | null
  cree_le: string
  maj_le: string
}

export type ChapitreRow = {
  id: string
  module_id: string
  position: number
  libelle: string
  titre: string
  duree_minutes: number | null
  script: { temps: string; texte: string }[]
  video_cle: string | null
  video_id: string | null
  video_duree_secondes: number | null
  video_format: 'hls' | 'fichier' | null
  video_nom_fichier: string | null
  video_taille_octets: number | null
  video_importee_le: string | null
  script_format: 'srt' | 'vtt' | 'manuel' | null
  script_nom_fichier: string | null
  script_importe_le: string | null
  sous_titres: boolean
}

export type UtilisateurRow = {
  id: string
  prenom: string
  nom: string
  email: string
  whatsapp: string | null
  pays: string | null
  role: RoleUtilisateurSql
  fiche_completee: boolean
  formateur_id: string | null
  mot_de_passe_hache: string | null
  sections_autorisees: SectionAdminSql[]
  verrouille_jusqu_a: string | null
  derniere_connexion_le: string | null
  preferences_notifications: {
    email: boolean
    whatsapp: boolean
    rappelsSessions: boolean
    nouveautes: boolean
    offres?: boolean
  }
  supprime_le: string | null
  suppression_prevue_le: string | null
  mot_de_passe_maj_le: string | null
  derniere_reactivation_le: string | null
  /** Chemin dans le seau « photos-profil », jamais une URL. */
  photo: string | null
  /** Secret TOTP chiffré (AES-256-GCM). Ne sort jamais vers le client. */
  totp_secret: string | null
  totp_active_le: string | null
  /** Dernier pas de temps consommé, verrou anti-rejeu. */
  totp_dernier_pas: number | null
  cree_le: string
}

export type CodeSecoursRow = {
  id: string
  utilisateur_id: string
  empreinte: string
  cree_le: string
  utilise_le: string | null
}

export type CodeVerificationRow = {
  id: string
  utilisateur_id: string
  code_hache: string
  expire_le: string
  utilise_le: string | null
  tentatives: number
  cree_le: string
}

export type ConnexionRow = {
  id: string
  utilisateur_id: string | null
  email: string
  ip: string | null
  appareil: string | null
  reussie: boolean
  cree_le: string
}

export type ReinitialisationRow = {
  jeton_hache: string
  utilisateur_id: string
  expire_le: string
  utilise_le: string | null
  cree_le: string
}

export type PersonaRow = {
  utilisateur_id: string
  age: number | null
  secteur: string | null
  experience: string | null
  reseaux: string | null
  objectif: string | null
  ville: string | null
  niveau: string | null
  entreprise: string | null
  stade: string | null
  taille_equipe: string | null
  canaux: string | null
  presence_en_ligne: string | null
  budget: string | null
  defi: string | null
  audience: string | null
  outils: string | null
  clients: string | null
}

export type VisionnageRow = {
  utilisateur_id: string
  chapitre_id: string
  secondes_vues: number
  /** Réserve de tolérance du relevé, en secondes de film (0 à 15). */
  marge_secondes: number
  maj_le: string
}

export type AccesRow = {
  utilisateur_id: string
  module_id: string
  progression: number
  achete_le: string
  termine_le: string | null
  origine: 'achat' | 'attribution' | 'live-session'
  revoque_le: string | null
  motif_revocation: string | null
  /** Inscription à la Live Session qui a ouvert l'accès (CDC §3.4). */
  inscription_live_id: string | null
}

export type SessionCoachingRow = {
  id: string
  thematique_id: string
  programme: ProgrammeSlugSql
  formateur_id: string
  date_seance: string
  heure: string
  duree_minutes: number
  places: number
  inscrits: number
  /** Relevé après la séance ; nul tant qu'il n'a pas été saisi. */
  presents: number | null
  statut: StatutSessionSql
  titre: string | null
  ouverture_salle_minutes: number
  enregistrement: boolean
  reportee_de: string | null
  zoom_reunion_id: string | null
  zoom_mot_de_passe: string | null
  zoom_lien_participation: string | null
  zoom_lien_hote: string | null
  evenement_agenda_id: string | null
  cree_le: string
}

export type InscriptionSessionRow = {
  session_id: string
  utilisateur_id: string
  inscrit_le: string
  present: boolean | null
}

export type ListeAttenteSessionRow = {
  session_id: string
  utilisateur_id: string
  inscrit_le: string
}

export type SujetSessionRow = {
  id: string
  session_id: string
  utilisateur_id: string
  apprenant: string
  preoccupation: string
  attente: string
  soumis_le: string
  lu_le: string | null
}

export type NoteFormateurRow = {
  id: string
  formateur_id: string
  utilisateur_id: string
  origine: OrigineNoteSql
  note: number
  commentaire: string | null
  date_note: string
  cree_le: string
}

export type ArticleRow = ColonnesSeo & {
  id: string
  slug: string
  titre: string
  chapo: string
  contenu: string
  auteur_id: string
  categorie: CategorieArticleSql
  image: string
  image_alt: string
  statut: StatutPublicationSql
  publie_le: string | null
  temps_lecture_minutes: number
  a_la_une: boolean
  cree_le: string
  maj_le: string
}

export type ArticleModuleRow = {
  article_id: string
  module_id: string
}

export type CommandeRow = {
  reference: string
  utilisateur_id: string
  total: number
  moyen: MoyenCommandeSql
  statut: StatutCommandeSql
  creee_le: string
  demande_coaching_id: string | null
  /** Live Session réglée par la commande (aucune ligne module). */
  session_live_id: string | null
  /** Contexte Meta retenu jusqu'à l'envoi de Purchase (API Conversions). */
  suivi_meta: Record<string, unknown> | null
}

export type CommandeModuleRow = {
  commande_reference: string
  module_id: string
  prix_fcfa: number
}

export type TransactionRow = {
  reference: string
  utilisateur_id: string
  module_id: string | null
  moyen: MoyenTransactionSql
  montant: number
  statut: StatutTransactionSql
  date_transaction: string
  code_echec: CodeEchecPaiementSql | null
  detail_echec: string | null
  commande_reference: string | null
  reference_prestataire: string | null
  reseau: string | null
  cree_le: string
}

export type CertificatRow = {
  numero: string
  utilisateur_id: string
  module_id: string
  prenom_nom: string
  titre_module: string
  programme: string
  thematique: string
  formateur: string
  duree_minutes: number
  date_realisation: string
  date_delivrance: string
  taux_completion: number
  prenom_nom_confirme_le: string | null
  revoque_le: string | null
  motif_revocation: string | null
}

export type TentativeVerificationRow = {
  id: string
  ip: string
  numero: string
  trouve: boolean
  cree_le: string
}

export type TentativePubliqueRow = {
  id: string
  ip: string
  route: string
  cree_le: string
}

export type DemandeCoachingPriveRow = {
  id: string
  utilisateur_id: string
  apprenant: string
  module_id: string
  besoins: string
  disponibilites: string
  formateur_id: string
  heures: number
  statut: StatutCoachingPriveSql
  creneau: string | null
  creneaux: { jour?: string; date?: string; debut: string; fin: string }[]
  creneau_retenu_le: string | null
  lien_session: string | null
  motif_refus: string | null
  recue_le: string
  zoom_reunion_id: string | null
  zoom_mot_de_passe: string | null
  evenement_agenda_id: string | null
  montant_fcfa: number | null
}

export type HistoriqueCoachingPriveRow = {
  id: string
  demande_id: string
  statut: StatutCoachingPriveSql
  auteur: string
  commentaire: string | null
  cree_le: string
}

export type CandidatureFormateurRow = {
  id: string
  nom: string
  expertise: string
  message: string
  whatsapp: string
  lien: string | null
  linkedin: string | null
  statut: StatutCandidatureSql
  recue_le: string
  email: string | null
  traitee_le: string | null
  formateur_id: string | null
}

export type EntreeJournalRow = {
  id: string
  auteur: string
  action: string
  cible: string
  date_entree: string
  type: string | null
  objet: string | null
  ip: string | null
  diff: Record<string, unknown> | null
  notification: string | null
}

export type ReglagesFinanciersRow = {
  id: boolean
  frais_paiement_pourcent: number
  part_big_five_pourcent: number
  part_formateur_pourcent: number
  objectif_inscriptions_mensuel: number
  objectif_ca_mensuel: number
  maj_le: string
}

export type ReglagesAttestationRow = {
  id: boolean
  signature: string
  signataire: string
  maj_le: string
}

export type ReglagesSeoRow = {
  id: boolean
  titre_par_defaut: string
  gabarit_titre: string
  description_par_defaut: string
  image_sociale_par_defaut: string
  google_search_console: string
  ga4: string
  maj_le: string
}

export type BlocVitrineRow = {
  cle: CleBlocVitrineSql
  libelle: string
  statut: StatutPublicationSql
  contenu: Record<string, unknown>
  publie_du: string | null
  publie_au: string | null
  maj_le: string
  maj_par: string | null
}

export type TemoignageRow = {
  id: string
  auteur: string
  role: string
  texte: string
  position: number
  publie: boolean
  cree_le: string
}

export type ReglagesTrackingRow = {
  id: boolean
  gtm_conteneur: string
  meta_pixel_id: string
  meta_capi_jeton: string
  ga4_mesure: string
  tiktok_pixel_id: string
  linkedin_partner_id: string
  code_personnalise: string
  verrouille: boolean
  maj_le: string
  maj_par: string | null
}

export type RessourceModuleRow = {
  id: string
  module_id: string
  titre: string
  url: string
  format: string
  position: number
  cree_le: string
}

export type VersionContenuRow = {
  id: string
  entite: string
  entite_id: string
  libelle: string
  contenu: Record<string, unknown>
  auteur: string
  cree_le: string
}

export type RedirectionRow = {
  id: string
  de: string
  vers: string
  creee_le: string
}

export type Erreur404Row = {
  chemin: string
  vues: number
  premiere_le: string
  derniere_le: string
}

export type QuizRow = {
  module_id: string
  code: string
  version: string
  seuil_reussite: number
  tentatives_par_jour: number
  cree_le: string
  maj_le: string
}

export type OptionQuizSql = { id: string; texte: string }
export type RenvoiQuizSql = { position: number; titre: string; debut_s: number; libelle: string }

export type QuizQuestionRow = {
  id: string
  module_id: string
  position: number
  code: string
  niveau: string | null
  competence: string | null
  enonce: string
  options: OptionQuizSql[]
  /** Ne quitte jamais le serveur à destination d'un apprenant. */
  bonne_reponse: string
  justification: string
  piste_si_erreur: string
  renvois: RenvoiQuizSql[]
}

export type QuizTentativeRow = {
  id: string
  utilisateur_id: string
  module_id: string
  jour: string
  numero: number
  reponses: Record<string, string>
  note: number
  reussi: boolean
  cree_le: string
}

/** Ligne de `etats_quiz(apprenant, module?)`. */
export type EtatQuizRow = {
  module_id: string
  questions: number
  tentatives_max: number
  tentatives_jour: number
  derniere_note: number | null
  derniere_le: string | null
  reussi: boolean
  reussi_le: string | null
}

/** Valeur renvoyée par `soumettre_quiz` : jamais la bonne réponse. */
/** Une ligne de `bloquants_suppression_formateurs` : des décomptes. */
export interface BloquantsSuppressionFormateurRow {
  formateur_id: string
  modules: number
  sessions: number
  demandes_coaching: number
  candidatures: number
  articles: number
  commandes: number
  transactions: number
  certificats: number
}

export type ResultatQuizSql = {
  note: number
  reussi: boolean
  tentatives_utilisees: number
  tentatives_max: number
  corrections: (
    | { code: string; position: number; correct: true; justification: string }
    | { code: string; position: number; correct: false; piste: string; renvois: RenvoiQuizSql[] }
  )[]
}

export type ReferentielRow = {
  id: string
  categorie: CategorieReferentielSql
  /** Clé stable stockée dans les fiches apprenant, jamais le libellé. */
  cle: string
  libelle: string
  ordre: number
  actif: boolean
}

/** Les colonnes à valeur par défaut sont facultatives à l'insertion. */
export type SessionLiveRow = {
  id: string
  module_id: string
  slug: string
  debut: string
  duree_minutes: number
  capacite: number
  /** Prix propre à la séance ; null : prix du module (migration 54). */
  prix_fcfa: number | null
  formateur_id: string
  moderateur_id: string | null
  zoom_reunion_id: string | null
  zoom_mot_de_passe: string | null
  zoom_lien_participation: string | null
  zoom_lien_hote: string | null
  support_chemin: string | null
  support_nom: string | null
  prerequis: string[]
  gains: string[]
  deroule: { decalageMinutes: number; libelle: string; questionsReponses: boolean }[]
  deroule_valide_le: string | null
  test_technique_le: string | null
  statut: StatutSessionLiveSql
  publiee_le: string | null
  termine_le: string | null
  annule_le: string | null
  video_publiee_le: string | null
  envoye_formateur_planifiee_le: string | null
  envoye_formateur_j1_le: string | null
  cree_le: string
  maj_le: string
}

export type InscriptionLiveRow = {
  id: string
  session_live_id: string
  utilisateur_id: string
  commande_reference: string | null
  statut: StatutInscriptionLiveSql
  reservation_expire_le: string | null
  confirme_le: string | null
  envoye_j1_le: string | null
  envoye_m10_le: string | null
  envoye_h0_le: string | null
  envoye_fin_le: string | null
  envoye_video_le: string | null
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  fbclid: string | null
  ttclid: string | null
  li_fat_id: string | null
  cree_le: string
  maj_le: string
}

export type ReglagesLiveRow = {
  id: boolean
  visibilite: VisibiliteLiveSql
  maj_le: string
  maj_par: string | null
}

/** Résultat d'un testeur sur un contrôle de la recette partagée. */
export type RecetteResultatRow = {
  controle: string
  testeur_id: string
  statut: 'ok' | 'ko' | 'passe'
  note: string
  maj_le: string
}

export type RecetteAnomalieRow = {
  id: string
  testeur_id: string
  page: string
  description: string
  cree_le: string
  corrigee_le: string | null
}

type Table<Row, Genere extends keyof Row = never> = {
  Row: Row
  Insert: Omit<Row, Genere> & Partial<Pick<Row, Genere>>
  Update: Partial<Row>
  Relationships: []
}

export type Database = {
  public: {
    Tables: {
      programmes: Table<ProgrammeRow, 'cree_le' | 'maj_le' | 'statut' | keyof ColonnesSeo>
      phases: Table<PhaseRow, 'cree_le' | 'statut' | 'date_ouverture'>
      thematiques: Table<ThematiqueRow, 'cree_le' | 'statut' | 'position'>
      alertes_lancement: Table<AlerteLancementRow, 'id' | 'cree_le' | 'whatsapp'>
      formateurs: Table<
        FormateurRow,
        | 'cree_le'
        | 'maj_le'
        | 'photo_alt'
        | 'signature'
        | 'coaching_prive_actif'
        | 'email_pro'
        | 'whatsapp'
        | 'activation_coaching_demandee_le'
        | 'position'
        | 'presentation'
        | 'linkedin'
        | keyof ColonnesSeo
      >
      modules: Table<
        ModuleRow,
        | 'cree_le'
        | 'maj_le'
        | keyof ColonnesSeo
        | 'publie_le'
        | 'pour_qui'
        | 'acquis'
        | 'faq'
        | 'duree_minutes'
        | 'prix_fcfa'
        | 'statut'
        | 'date_lancement'
        | 'prix_masque'
        | 'points_forts'
        | 'image'
        | 'image_alt'
        | 'video_intro_cle'
        | 'pret_le'
        | 'filigrane_actif'
        | 'telechargement_bloque'
      >
      videos: Table<
        VideoRow,
        | 'id'
        | 'taille_octets'
        | 'duree_secondes'
        | 'format'
        | 'depose_par'
        | 'depose_le'
        | 'maj_le'
      >
      chapitres: Table<
        ChapitreRow,
        | 'id'
        | 'duree_minutes'
        | 'script'
        | 'video_cle'
        | 'video_id'
        | 'video_duree_secondes'
        | 'video_format'
        | 'video_nom_fichier'
        | 'video_taille_octets'
        | 'video_importee_le'
        | 'script_format'
        | 'script_nom_fichier'
        | 'script_importe_le'
        | 'sous_titres'
      >
      utilisateurs: Table<
        UtilisateurRow,
        | 'id'
        | 'cree_le'
        | 'whatsapp'
        | 'pays'
        | 'role'
        | 'fiche_completee'
        | 'formateur_id'
        | 'mot_de_passe_hache'
        | 'sections_autorisees'
        | 'verrouille_jusqu_a'
        | 'derniere_connexion_le'
        | 'preferences_notifications'
        | 'supprime_le'
        | 'suppression_prevue_le'
        | 'mot_de_passe_maj_le'
        | 'derniere_reactivation_le'
        | 'photo'
        | 'totp_secret'
        | 'totp_active_le'
        | 'totp_dernier_pas'
      >
      codes_verification: Table<CodeVerificationRow, 'id' | 'cree_le' | 'utilise_le' | 'tentatives'>
      connexions: Table<ConnexionRow, 'id' | 'cree_le' | 'ip' | 'appareil' | 'utilisateur_id'>
      reinitialisations_mot_de_passe: Table<ReinitialisationRow, 'cree_le' | 'utilise_le'>
      personas: Table<PersonaRow, Exclude<keyof PersonaRow, 'utilisateur_id'>>
      visionnages: Table<VisionnageRow, 'secondes_vues' | 'marge_secondes' | 'maj_le'>
      acces: Table<
        AccesRow,
        'progression' | 'achete_le' | 'termine_le' | 'origine' | 'revoque_le' | 'motif_revocation' | 'inscription_live_id'
      >
      sessions_live: Table<
        SessionLiveRow,
        Exclude<keyof SessionLiveRow, 'module_id' | 'slug' | 'debut' | 'capacite' | 'formateur_id'>
      >
      inscriptions_live: Table<
        InscriptionLiveRow,
        Exclude<keyof InscriptionLiveRow, 'session_live_id' | 'utilisateur_id'>
      >
      reglages_live: Table<ReglagesLiveRow, 'id' | 'maj_le' | 'maj_par' | 'visibilite'>
      sessions_coaching: Table<
        SessionCoachingRow,
        | 'id'
        | 'cree_le'
        | 'duree_minutes'
        | 'places'
        | 'inscrits'
        | 'presents'
        | 'statut'
        | 'titre'
        | 'ouverture_salle_minutes'
        | 'enregistrement'
        | 'reportee_de'
        | 'zoom_reunion_id'
        | 'zoom_mot_de_passe'
        | 'zoom_lien_participation'
        | 'zoom_lien_hote'
        | 'evenement_agenda_id'
      >
      inscriptions_sessions: Table<InscriptionSessionRow, 'inscrit_le' | 'present'>
      liste_attente_sessions: Table<ListeAttenteSessionRow, 'inscrit_le'>
      sujets_sessions: Table<SujetSessionRow, 'id' | 'soumis_le' | 'lu_le'>
      notes_formateurs: Table<NoteFormateurRow, 'id' | 'cree_le' | 'date_note' | 'commentaire'>
      articles: Table<
        ArticleRow,
        | 'cree_le'
        | 'maj_le'
        | keyof ColonnesSeo
        | 'publie_le'
        | 'statut'
        | 'temps_lecture_minutes'
        | 'a_la_une'
      >
      articles_modules: Table<ArticleModuleRow>
      commandes: Table<CommandeRow, 'creee_le' | 'statut' | 'demande_coaching_id' | 'session_live_id' | 'suivi_meta'>
      commandes_modules: Table<CommandeModuleRow>
      transactions: Table<
        TransactionRow,
        | 'cree_le'
        | 'date_transaction'
        | 'statut'
        | 'code_echec'
        | 'detail_echec'
        | 'commande_reference'
        | 'reference_prestataire'
        | 'reseau'
      >
      certificats: Table<
        CertificatRow,
        'date_delivrance' | 'prenom_nom_confirme_le' | 'revoque_le' | 'motif_revocation'
      >
      tentatives_verification: Table<TentativeVerificationRow, 'id' | 'cree_le'>
      tentatives_publiques: Table<TentativePubliqueRow, 'id' | 'cree_le'>
      demandes_coaching_prive: Table<
        DemandeCoachingPriveRow,
        | 'id'
        | 'recue_le'
        | 'statut'
        | 'creneau'
        | 'creneaux'
        | 'creneau_retenu_le'
        | 'lien_session'
        | 'motif_refus'
        | 'zoom_reunion_id'
        | 'zoom_mot_de_passe'
        | 'evenement_agenda_id'
        | 'montant_fcfa'
      >
      historique_coaching_prive: Table<HistoriqueCoachingPriveRow, 'id' | 'cree_le' | 'commentaire'>
      candidatures_formateurs: Table<
        CandidatureFormateurRow,
        'id' | 'recue_le' | 'statut' | 'lien' | 'linkedin' | 'email' | 'traitee_le' | 'formateur_id'
      >
      journal: Table<EntreeJournalRow, 'id' | 'date_entree' | 'type' | 'objet' | 'ip' | 'diff' | 'notification'>
      reglages_financiers: Table<ReglagesFinanciersRow, 'id' | 'maj_le'>
      reglages_seo: Table<ReglagesSeoRow, 'id' | 'maj_le'>
      reglages_attestation: Table<
        ReglagesAttestationRow,
        'id' | 'signature' | 'signataire' | 'maj_le'
      >
      redirections: Table<RedirectionRow, 'id' | 'creee_le'>
      erreurs_404: Table<Erreur404Row, 'vues' | 'premiere_le' | 'derniere_le'>
      recette_resultats: Table<RecetteResultatRow, 'note' | 'maj_le'>
      recette_anomalies: Table<RecetteAnomalieRow, 'id' | 'page' | 'cree_le' | 'corrigee_le'>
      travaux_video: Table<
        TravailVideoRow,
        | 'id'
        | 'statut'
        | 'tentatives'
        | 'paliers'
        | 'duree_secondes'
        | 'octets'
        | 'erreur'
        | 'pris_le'
        | 'cree_le'
        | 'maj_le'
      >
      blocs_vitrine: Table<BlocVitrineRow, 'statut' | 'contenu' | 'publie_du' | 'publie_au' | 'maj_le' | 'maj_par'>
      temoignages: Table<TemoignageRow, 'id' | 'cree_le' | 'position' | 'publie'>
      reglages_tracking: Table<ReglagesTrackingRow, 'id' | 'maj_le' | 'maj_par'>
      ressources_modules: Table<RessourceModuleRow, 'id' | 'cree_le' | 'position' | 'format'>
      versions_contenu: Table<VersionContenuRow, 'id' | 'cree_le'>
      referentiels: Table<ReferentielRow, 'ordre' | 'actif'>
      codes_secours: Table<CodeSecoursRow, 'id' | 'cree_le' | 'utilise_le'>
      quiz: Table<QuizRow, 'seuil_reussite' | 'tentatives_par_jour' | 'cree_le' | 'maj_le'>
      quiz_questions: Table<QuizQuestionRow, 'id' | 'niveau' | 'competence' | 'renvois'>
      quiz_tentatives: Table<QuizTentativeRow, 'id' | 'jour' | 'cree_le'>
    }
    // `{ [_ in never]: never }` est la forme qu'attend postgrest-js pour une
    // collection vide : `Record<string, never>` ne satisfait pas la contrainte
    // et fait retomber toutes les tables sur `never`.
    Views: { [_ in never]: never }
    Functions: {
      reserver_place_live: {
        Args: {
          p_session_id: string
          p_utilisateur_id: string
          p_commande_reference: string
          p_attribution?: Record<string, string>
        }
        Returns: InscriptionLiveRow
      }
      confirmer_inscription_live: {
        Args: { p_commande_reference: string }
        Returns: {
          inscription_id: string
          session_id: string
          statut: StatutInscriptionLiveSql
          premiere_confirmation: boolean
        }
      }
      live_terminee_pour: {
        Args: { p_utilisateur_id: string; p_module_id: string }
        Returns: boolean
      }
      enregistrer_erreur_404: {
        Args: { p_chemin: string }
        Returns: undefined
      }
      prendre_travail_video: {
        Args: { p_minutes_abandon?: number; p_tentatives_max?: number }
        Returns: { id: string; video_id: string; cle: string; tentatives: number }[]
      }
      enregistrer_visionnage: {
        Args: { p_utilisateur_id: string; p_chapitre_id: string; p_secondes_vues: number }
        Returns: number
      }
      reserver_place_session: {
        Args: {
          p_session_id: string
          p_utilisateur_id: string
          p_preoccupation: string
          p_attente: string
          p_apprenant: string
        }
        Returns: number
      }
      delivrer_certificat: {
        Args: { p_utilisateur_id: string; p_module_id: string }
        Returns: CertificatRow
      }
      jour_abidjan: { Args: Record<string, never>; Returns: string }
      soumettre_quiz: {
        Args: { p_utilisateur_id: string; p_module_id: string; p_reponses: Record<string, string> }
        Returns: ResultatQuizSql
      }
      etats_quiz: {
        Args: { p_utilisateur_id: string; p_module_id?: string }
        Returns: EtatQuizRow[]
      }
      attribuer_acces: {
        Args: {
          p_utilisateur_id: string
          p_module_id: string
          p_motif: string
          p_auteur: string
        }
        Returns: undefined
      }
      compter_echecs_connexion: { Args: { p_email: string }; Returns: number }
      /** Ce qui empêche de supprimer chaque formateur (tous, ou celui demandé). */
      bloquants_suppression_formateurs: {
        Args: { p_formateur_id?: string }
        Returns: BloquantsSuppressionFormateurRow[]
      }
      /** Supprime fiche et compte ensemble ; refuse (EM409) si un lien subsiste. */
      supprimer_formateur: {
        Args: { p_formateur_id: string }
        Returns: { nom: string; comptes: string[] }
      }
      /** Renvoie la date de fin de verrouillage, ou `null`. */
      enregistrer_tentative_connexion: {
        Args: {
          p_email: string
          p_ip: string | null
          p_appareil: string | null
          p_reussie: boolean
        }
        Returns: string | null
      }
    }
    Enums: {
      programme_slug: ProgrammeSlugSql
      statut_module: StatutModuleSql
      statut_publication: StatutPublicationSql
      role_utilisateur: RoleUtilisateurSql
      statut_session: StatutSessionSql
      categorie_article: CategorieArticleSql
      moyen_commande: MoyenCommandeSql
      statut_commande: StatutCommandeSql
      moyen_transaction: MoyenTransactionSql
      statut_transaction: StatutTransactionSql
      statut_coaching_prive: StatutCoachingPriveSql
      statut_candidature: StatutCandidatureSql
      code_echec_paiement: CodeEchecPaiementSql
      origine_note: OrigineNoteSql
      section_admin: SectionAdminSql
      cle_bloc_vitrine: CleBlocVitrineSql
      categorie_referentiel: CategorieReferentielSql
      statut_session_live: StatutSessionLiveSql
      statut_inscription_live: StatutInscriptionLiveSql
      visibilite_live: VisibiliteLiveSql
    }
    CompositeTypes: { [_ in never]: never }
  }
}
