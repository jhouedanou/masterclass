# Guide de l'administration — E-Masterclass Big Five

Ce guide s'adresse à l'équipe qui gère la plateforme depuis le back-office. Il décrit la
connexion, puis les écrans dans l'ordre où l'équipe s'en sert, et dit ce qui est automatique, ce
qui est journalisé et ce qui reste à faire à la main.

Adresse du back-office : `/admin/login` (en production :
`https://emasterclass.bigfive.solutions/admin/login`).

Une version courte et illustrée de ce guide est dans le back-office : **Admin → Guide**
(`/admin/guide`, contenu dans `app/utils/guideAdmin.ts`). Elle dit où se trouve chaque réglage ;
ce document-ci garde les règles de détail.

Les identifiants des administrateurs ne figurent pas ici : ils sont remis à chacun séparément,
avec un mot de passe provisoire à changer dès la première connexion. Le guide remis avec ces
accès vit dans `docs/acces/`, exclu du dépôt.

État de la plateforme décrit : 23 octobre 2026, sections 12 et 13 ajoutées le 13 novembre 2026,
sections 5, 8, 11 et 12 mises à jour et section 14 « Prix et tarifs » ajoutée le 4 décembre 2026
(recette production des 2 et 3 décembre).

---

## 1. Se connecter

La connexion se fait en deux étapes : le mot de passe, puis un code à six chiffres donné par une
application d'authentification (Google Authenticator, Authy, ou le gestionnaire de mots de passe
du téléphone). **Aucun code n'est envoyé par e-mail ou SMS.**

### Première connexion

1. Installer Google Authenticator (ou équivalent) sur son téléphone.
2. Ouvrir `/admin/login`, saisir l'identifiant et le mot de passe provisoire. La page
   « Connexion » du site renvoie les administrateurs vers `/admin/login`.
3. Scanner le QR code affiché. Une clé à saisir à la main est proposée pour les téléphones qui ne
   scannent pas.
4. Saisir le code à six chiffres de l'application, puis « Activer ». Rien n'est enregistré avant
   ce premier code correct : un QR code mal scanné ne condamne pas le compte.
5. Noter les **8 codes de secours** (format `XXXXX-XXXXX`), affichés une seule fois. Chacun sert
   une fois, en l'absence du téléphone. Il n'existe pas d'écran pour les régénérer.
6. Changer le mot de passe : **Paramètres → Mon profil**, carte « Changer le mot de passe »
   (10 caractères minimum, différent de l'actuel). Les autres sessions sont fermées, le
   changement est journalisé.

### Connexions suivantes

Identifiant, mot de passe, puis le code du moment. Un code vaut 30 secondes (une période de
tolérance de chaque côté) et ne sert qu'une fois. Une session admin dure **12 heures**.

### Blocages

- **5 mots de passe faux en 15 minutes** bloquent le compte 15 minutes. L'écran annonce encore
  30 minutes, à tort.
- 10 échecs de connexion admin par heure depuis une même adresse IP bloquent cette adresse
  une heure.
- À la deuxième étape, **5 codes faux** referment l'étape (il faut ressaisir le mot de passe) ;
  elle se referme aussi après 10 minutes, et un compte ne peut pas tenter plus de 10 codes par
  heure.
- Chaque tentative est journalisée : adresse IP, appareil, horodatage.

### Téléphone perdu

1. « Utiliser un code de secours » à l'écran du code.
2. Plus de codes : un autre administrateur supérieur ouvre **Paramètres → Administration des
   accès** et clique **« Réinitialiser la 2FA »** sur le compte (confirmation, journalisé). Le
   compte scanne un nouveau QR code à sa connexion suivante. Un compte déjà enrôlé ne peut pas
   se réenrôler avec son seul mot de passe.
3. Si plus aucun administrateur supérieur ne peut se connecter : un développeur passe
   `CODE_ADMIN_FOURNISSEUR=aucun` **et** `CODE_ADMIN_SECOURS=oui` sur l'hébergement le temps
   d'une connexion, puis remet `totp` et retire `CODE_ADMIN_SECOURS`. Sans cette seconde
   variable, la production refuse `aucun` (voir README).

### Mot de passe oublié

Lien « Mot de passe oublié ? » de la page de connexion. Un e-mail (Resend) porte un lien valable
30 minutes, à usage unique ; la page accepte 5 demandes par heure et par adresse IP. Après la
réinitialisation, l'administrateur n'est pas connecté d'office : il repasse par `/admin/login`,
mot de passe puis code. Une réinitialisation lève aussi un blocage en cours.

---

## 2. Ce que voit chaque compte

Un **administrateur supérieur** voit tout. Un administrateur de contenu reçoit ses **sections**
une à une (Paramètres → Administration des accès) ; une section non accordée est masquée, pas
grisée. Il n'accorde que des sections qu'il détient lui-même et ne peut agir ni sur son propre
compte ni sur un administrateur supérieur.

| Écran | Section requise |
|---|---|
| Vue d'ensemble | tous (ses blocs suivent les sections du compte) |
| CMS Site vitrine | cms-site-vitrine |
| Blog | blog |
| Référencement (SEO) | referencement-contenu |
| Programmes & phases, Modules & chapitres, Médiathèque vidéo | modules-chapitres |
| Fiches commerciales | fiches-commerciales, **et** modules-chapitres (sans elle, les données renvoient une erreur 403) |
| Prix d'un module, accès offert à un module | offres-commerciales |
| Formateurs | formateurs |
| Candidatures formateurs | candidatures-formateurs pour changer un statut ; formateurs pour créer le compte |
| Calendrier des sessions | calendrier-sessions |
| Coaching privé | coaching-prive |
| Apprenants | apprenants |
| Statistiques, Revenus | statistiques-performance |
| Performances | performances-marketing |
| Historique & versions | historique-versions |
| Attestations (révocation, signatures en lecture) | attestations |
| Paramètres → Administration des accès | administration-acces |
| Transactions & paiements | **rôle administrateur supérieur**, quelle que soit la case cochée |
| Slug, indexation, canonical | **rôle administrateur supérieur** (la case « Référencement avancé » est sans effet côté serveur) |

**Créer un administrateur** : nom, e-mail, WhatsApp, mot de passe provisoire (10 caractères
minimum) à transmettre soi-même : **aucune invitation n'est envoyée**. Un administrateur
supérieur voit en plus la case « Administrateur supérieur ». Le compte passe par le QR code à sa
première connexion.

**Révoquer un administrateur** : le compte redevient « apprenant », ses sections sont vidées et
son mot de passe effacé.

---

## 3. Le menu

| Écran | Rôle |
|---|---|
| Vue d'ensemble | Inscriptions payantes, chiffre d'affaires, marge, complétion, certificats ; top 5 des modules ; « À traiter » (demandes de coaching, candidatures, sessions à reprogrammer) ; prochaines sessions ; dernières transactions ; activité récente. |
| CMS Site vitrine | Blocs Accueil (chiffres clés, FAQ), Bannière, Programmes, Annonce, Légales ; témoignages. |
| Blog | Articles : contenu, référencement, publication. |
| Référencement (SEO) | Toutes les pages indexables : titre, description, image de partage. |
| Programmes & phases | Arborescence programme → phases : nom, couleur, date d'ouverture, publication. Publier un parent ne publie jamais ses enfants ; une phase ne se supprime que vide. |
| Fiches commerciales | Pages de vente des modules (onglets Toutes / Publiées / Annonces / Brouillons). Une fiche peut paraître en « Annonce » avant que le contenu existe. |
| Modules & chapitres | Contenu des modules ; duplication d'un module (copie en brouillon, sans vidéo) ou d'un chapitre. |
| Médiathèque vidéo | Toutes les vidéos déposées, les chapitres qui s'en servent, l'état d'encodage. Aperçu, Renommer, Encoder en multi-débit, Supprimer (seulement si aucun chapitre ne l'utilise). |
| Formateurs | Fiches publiques, ordre d'affichage, tarif et activation du coaching privé. |
| Coaching collectif → Calendrier des sessions | Coaching collectif : création, report, annulation, présence. |
| Live Sessions | Séances en direct : visibilité, planification, publication, clôture (section 12). |
| Coaching privé | Demandes de séances individuelles ; le badge compte celles à traiter. |
| Apprenants | Comptes, accès, attestations. |
| Candidatures formateurs | Formulaire public « Devenir formateur ». |
| Statistiques | Tableau par formateur en bas de Coaching privé : inscrits, complétion, présence, coaching privé. |
| Performances | Onglets Résumé, Ventes, Visites, Clients, Funnel. Les ventes viennent de la base ; visites et sources restent « — » (à consulter dans Google Analytics). |
| Revenus | CA (modules + coaching privé), frais FeexPay, marge, revenu Big Five, rémunération formateurs ; export CSV. |
| Historique & versions | « Journal des actions » : chaque action, son auteur, son détail ; export CSV. La restauration se fait depuis le CMS et l'onglet Historique d'un module, pas d'ici. |
| Paramètres | Six volets (section 10). |
| Recette | Contrôles à jouer, résultat de chaque testeur (section 13). Tout compte d'administration. |
| Guide | Version courte et illustrée de ce document. Tout compte d'administration. |
| Transactions & paiements | Paiements et échecs (section 4). |

---

## 4. Ventes et paiements

Les paiements passent par **FeexPay, en production**. Seul le **Mobile Money** (Orange, MTN,
Moov) est ouvert ; Wave et la carte attendent leur activation chez FeexPay et sont annoncés
« Bientôt disponible » (le serveur les refuse).

- Une commande est confirmée au retour du navigateur ou par le webhook FeexPay, qui relit la
  transaction chez le prestataire. L'accès s'ouvre seul, l'apprenant reçoit un e-mail.
- Une commande en attente depuis plus de 15 minutes est redemandée à FeexPay par une tâche
  planifiée ; au bout de 24 h sans réponse, elle est close « délai dépassé ». **Sur Vercel, cette
  tâche tourne une fois par jour, à 4 h** ; pour un rythme horaire, un cron externe doit appeler
  `POST /api/taches/commandes` avec `Bearer TACHES_CLE`.
- **Transactions & paiements** est en lecture seule : échecs du mois par motif (solde
  insuffisant, validation MoMo expirée, refus opérateur, interruption réseau, carte refusée,
  double paiement, autre), colonne « suite » (payé J+1, relancé, sans suite), liste des
  transactions filtrable, export CSV. Les remboursements se font dans l'espace FeexPay. Le texte
  « relance automatique » de l'écran ne correspond à aucun envoi.

---

## 5. Coaching privé

Une demande arrive avec l'apprenant, le module, le formateur, l'objectif, la difficulté, une
durée de **1 à 3 h** et **3 à 14 créneaux** proposés.

1. **Confirmer + envoyer le lien de paiement** : choisir **un** créneau parmi ceux de
   l'apprenant, ou cocher « Autre créneau, convenu avec le formateur » pour en saisir un autre
   (le champ ne s'ouvre qu'à ce moment-là), puis la durée. Le prix est le tarif horaire du
   formateur × la durée, **figé à cette étape** : changer ensuite le tarif du formateur ne le
   modifie pas. L'apprenant reçoit un e-mail.
2. L'apprenant clique **« Accepter et payer »** dans son espace (Mobile Money). La demande passe
   **« payée » seule** au paiement. « Marquer payée » reste en secours.
3. **Générer le lien de session** : la fenêtre rappelle le créneau convenu ; saisir la **date et
   l'heure exactes** de la séance — ce sont elles qui font foi. La **réunion Zoom est créée
   automatiquement** (salle d'attente, fuseau Africa/Abidjan) et un **événement est posé sur
   l'agenda Google de l'équipe**, sans invités, avec deux rappels (e-mail la veille, notification
   une heure avant). Le formateur est prévenu par e-mail. Le champ lien n'est qu'un secours.
4. **Marquer réalisée** après la séance ; l'apprenant peut noter le formateur.

« Annuler » sur une carte ouvre le refus : motif obligatoire, transmis à l'apprenant. Chaque
étape est journalisée et visible de l'apprenant (« Suivi »). Statuts : en attente, en étude,
confirmée-attente de paiement, payée, réalisée, refusée, expirée, annulée par l'apprenant.

Limites connues :

- **entrée dans la salle depuis la plateforme** : au 4 décembre 2026, le bouton « Entrer dans la
  salle » ne fonctionne pas, ni pour le formateur ni pour l'apprenant. Le lien « Ouvrir dans
  l'application Zoom » fonctionne (Zoom Workplace installé) : c'est la solution en attendant la
  correction. Même chose pour le coaching collectif ;
- le formateur voit la demande mais n'a aucune action à faire : l'équipe choisit le créneau et
  la durée ;
- les créneaux de l'apprenant sont des disponibilités **hebdomadaires** (« Mardi 18h – 20h »),
  pas des dates : la date réelle se fixe à l'étape 3 ;
- quand l'apprenant propose un autre créneau, la demande repasse « en étude » et sa carte n'a
  plus de bouton d'action ;
- l'événement Google Agenda n'existe que si Google Agenda est branché en production
  (`GOOGLE_AGENDA_MODE=live`) ; sinon l'écran l'annonce mais rien n'est créé ;
- aucune expiration automatique, aucun rappel sous 48 h : surveiller le bloc « À traiter » ;
- l'apprenant reçoit un e-mail à chaque changement de statut ; le formateur reçoit un e-mail quand la séance est planifiée (date réelle obligatoire).

---

## 6. Sessions collectives

- **« Valider et créer la réunion Zoom »** crée la réunion automatiquement. Format fixe : 2 h,
  25 places. Une session par couple thématique–formateur et par mois (hors sessions annulées).
- **« Reporter et notifier »** déplace aussi la réunion Zoom ; **« Annuler et notifier »** la
  supprime. Tous les inscrits reçoivent un e-mail. « Modifier » et la création ne notifient
  personne.
- **Relever la présence** après chaque séance (nombre de participants) : c'est la seule source
  des taux de présence.

---

## 7. Apprenants

- **« + Ajouter un apprenant »** : un e-mail porte un lien pour choisir le mot de passe, valable
  72 h ; un module peut être offert d'emblée, avec motif.
- **« Attribuer un accès à un module »** (offres-commerciales) : motif obligatoire, journalisé,
  apprenant prévenu par e-mail.
- Panneau **Historique** : accès et leur origine (achat, attribution), « Révoquer » / « Rétablir »
  un accès (motif obligatoire) ; attestations : « Révoquer » / « Rétablir » (section attestations).
  Une attestation révoquée paraît invalide sur la page publique de vérification.
- **Suppression de compte par l'apprenant** : mot de passe ressaisi, compte désactivé, puis
  supprimé définitivement **14 jours plus tard** par la tâche de nuit, avec un rappel à J-3. Se
  reconnecter avant l'échéance le réactive. Commandes, transactions et attestations restent pour
  la comptabilité. Les comptes formateur et admin se ferment par l'équipe.

---

## 8. Formateurs et candidatures

**Candidatures formateurs** : « Marquer en étude », « Créer le compte formateur » (fiche publique
et compte créés en une fois, préremplis), « Refuser », « Rouvrir ». Le formateur reçoit par e-mail
un lien pour définir son mot de passe, valable 72 h, aussi affiché à l'écran ; un mot de passe
temporaire est possible à la place. Le bouton « Contacter sur WhatsApp » ouvre pour l'instant le
numéro de Big Five, pas celui du candidat.

**Formateurs** : colonnes Modules, Accès, Tarif coaching, Ordre public. La poignée ⋮⋮ fixe
l'ordre de `/formateurs`. « Modifier » ouvre la fiche publique (nom, expertise, présentation, bio,
LinkedIn, texte alternatif du portrait, programme, « Fiche complète ») et le **tarif horaire du
coaching privé** (section 14). Les boutons Enregistrer / Annuler restent en bas de l'écran ; la
croix ou la touche Échap referment la fiche sans enregistrer. Une fiche incomplète reste hors
index et hors sitemap. La case « Coaching privé » rend le formateur sélectionnable, ou non, dans
les nouvelles demandes ; les séances payées restent honorées.

**Supprimer** un formateur : il faut taper « SUPPRIMER » pour confirmer. La suppression est
refusée tant que quelque chose lui est rattaché — modules (brouillons compris), sessions de
coaching (passées comprises), demandes de coaching privé, candidature acceptée, articles signés,
ou commandes, transactions et attestations sur son compte. L'écran dit lequel : réassigner ou
retirer ces éléments d'abord.

**Où apparaît un formateur** :

| Endroit | Formateurs proposés |
|---|---|
| Admin : calendrier des sessions, éditeur de modules, Live Sessions | **tous**, dès la création du compte, même sans module publié |
| Page publique `/formateurs` | ceux qui ont au moins un module **disponible** |
| Bloc « équipe » de l'accueil | ceux qui ont un module disponible ou une **fiche complète** |
| Nouvelle demande de coaching privé (apprenant) | ceux dont le **coaching privé est activé** et la **fiche complète** |

---

## 9. Contenus et site public

- **Éditeur de module**, 8 onglets : Informations, Chapitres, Ressources, Quiz, Fiche
  commerciale, Offre & prix, Référencement et partage, Historique. « Marquer « Prêt » » est refusé
  tant que la liste de contrôle n'est pas remplie ; « Prêt » ne veut pas dire « en vente ».
  L'offre ne s'ouvre qu'avec promesse, « pourquoi » et au moins un chapitre ; la fermer ne retire
  jamais un accès acquis ; le prix exige offres-commerciales.
- **CMS Site vitrine** : par bloc, « Modifier », « Publier ce bloc sur le site », programmation
  « du … au … », historique des versions avec restauration. Les images de la bannière d'accueil
  se changent dans le bloc « Bannière » (champs « Image de fond » et « Visuel ») en y collant
  l'adresse de l'image ; vides, elles reviennent à `public/images/hero/<programme>.svg`.
- **Blog** : onglets Contenu, Référencement et partage, Publication. « Publier » est bloqué tant
  que le texte alternatif d'une image manque. Pas de restauration de version pour les articles.
- **Référencement** : changer un slug demande confirmation et crée une redirection permanente.
  Slug, indexation et canonical sont réservés au rôle administrateur supérieur.

---

## 10. Paramètres

| Volet | Contenu | Écriture |
|---|---|---|
| Administration des accès | Créer, modifier (sections), révoquer un administrateur ; réinitialiser sa 2FA ; activer le coaching privé d'un formateur. | section administration-acces ; 2FA : supérieur |
| Tracking & pixels | GTM (`GTM-KVFTGVVX`), GA4 (`G-7Y25B7NCW8`), Pixel Meta et jeton de l'API Conversions, TikTok, LinkedIn. « Déverrouiller » redemande le mot de passe ; chaque changement est journalisé avec l'ancienne valeur (le jeton : « valeur remplacée »). | GTM et code personnalisé : supérieur ; autres pixels : tout admin |
| Référencement · règles globales | Règles du site en lecture seule ; référentiels du profil apprenant (réseaux, outils, canaux de vente, tranches d'audience) : ajout, renommage, désactivation. | référentiels : tout admin |
| Attestations | Signature de la direction (dessinée ou image ≤ 256 Ko), nom sous la signature, signature de chaque formateur. S'applique aussi aux attestations déjà délivrées. | supérieur |
| Paramètres financiers | Frais FeexPay, parts Big Five / formateur (100 % au total), objectifs mensuels. Journalisé. | supérieur |
| Mon profil | Photo, nom complet, e-mail (mot de passe actuel demandé), WhatsApp, mot de passe. Le texte « code WhatsApp » de l'écran est périmé. | soi-même |

Le suivi des conversions (GA4 via GTM, Pixel Meta, API Conversions) ne part qu'avec le
consentement du visiteur et jamais depuis les espaces apprenant, formateur ou administration :
voir `app/plugins/tracking.client.ts` et `docs/tracking/email-questions-tracking.md`.

---

## 11. Prestataires

| Fonction | État |
|---|---|
| E-mails (invitations, réinitialisations, coaching, sessions, achats) | envoyés par Resend |
| WhatsApp | aucun envoi : pas de pilote, même là où l'écran annonce « e-mail + WhatsApp » |
| Code de connexion admin | TOTP (application), rien n'est envoyé |
| Paiement | FeexPay en production, Mobile Money seulement |
| Zoom | en production, réunions créées automatiquement ; au 4 décembre 2026, l'entrée intégrée à la salle ne fonctionne pas, le lien « Ouvrir dans l'application Zoom » oui |
| Google Agenda | coaching privé : un événement sur l'agenda de l'équipe à la planification, si `GOOGLE_AGENDA_MODE=live` (simulation : rien n'est créé) |
| Audience dans Performances | « — » : à lire dans Google Analytics |
| Relance des commandes en attente | quotidienne sur Vercel |

Le détail des comptes et clés est dans `TODO.md`.

---

## 12. Live Sessions

Écran **Live Sessions** (section live-sessions).

- **Visibilité** : en haut de l'écran, « visible sur le site pour » — Personne, Admins seulement,
  Tout le monde. Sur « Personne », rien n'apparaît sur le site (menu, pages, badges, onglet du
  formateur) et **aucun e-mail Live ne part**. « Admins seulement » sert à vérifier en ligne
  avant d'ouvrir. Le changement est journalisé.
- **Planifier** : « + Planifier une Live Session ». Un module qui n'est pas encore disponible
  en vidéo, date et heure en GMT, durée, capacité (celle de la licence Zoom), formateur,
  modérateur. La séance naît en brouillon, **au prix du module**.
- **Prix** : une fois le brouillon enregistré, le champ « Prix de la séance (FCFA TTC) » fixe un
  prix propre à la séance ; vide, elle reprend le prix du module. Voir section 14.
- **Publier** : refusé tant qu'il manque le modérateur ou la réunion Zoom (ID à saisir, ou
  création automatique). À la publication, le module passe au statut « Live Session ».
- **Le jour de la séance** : « Modérer la session » ouvre la salle.
- **Clore** : « Marquer comme terminée » ouvre le quiz et le support aux inscrits. Sans clic, la
  séance se clôt seule (début + durée + 60 minutes), si le cycle planifié tourne.
- **Support** : PDF ou PowerPoint, 50 Mo au plus. Son dépôt envoie l'e-mail de fin aux inscrits.
- **Vidéo** : la colonne « Suite » rappelle l'échéance de la version montée (fin + 21 jours,
  orange à J-5, rouge une fois dépassée). Vidéo publiée, le module devient un module classique.
- **Inscrits** : liste et export CSV sur la fiche. Le nombre d'inscrits n'est visible que des
  administrateurs. Une inscription apparaît dans Transactions comme un achat du module.
- **Annuler** : prévient les inscrits ; les remboursements se font dans l'espace FeexPay.

Les rappels (veille, 10 minutes avant, début) dépendent du cycle planifié en base
(`supabase/planification-live.sql`) et de l'envoi des e-mails.

---

## 13. Recette

Écran **Recette** (`/admin/recette`), ouvert à tout compte d'administration. Un compte créé sans
aucune section sert de compte testeur : il n'a que la vue d'ensemble, son profil, la Recette et
le Guide.

- Chaque contrôle se marque **OK**, **KO** ou **Passé** ; cliquer à nouveau efface son résultat.
- Un KO attend une note : ce qui s'est affiché, le compte utilisé, l'appareil, l'heure.
- Les résultats des autres testeurs s'affichent en pastilles ; « Mes résultats » les masque.
- « Reste à jouer » et « KO seulement » filtrent la liste ; « Exporter en CSV » sort les résultats.
- La liste des contrôles est dans `server/data/recette.ts`, les captures de référence dans
  `public/recette/`. Les résultats sont dans la table `recette_resultats`
  (`supabase/en-ligne/52-recette-resultats.sql`).

---

## 14. Prix et tarifs

Un paiement déjà fait ne change jamais : chaque commande garde le montant payé.

| Prix | Où le changer | Droit requis | Ce qui suit le changement |
|---|---|---|---|
| **Module** (achat en vidéo) | Modules & chapitres → le module → onglet **Offre & prix** → « Prix TTC (FCFA) » → **Enregistrer le prix** | section offres-commerciales (sans elle, le champ est en lecture seule) | la fiche publique, le récapitulatif d'achat, le paiement FeexPay |
| **Live Session** | Live Sessions → la séance → « Prix de la séance (FCFA TTC) » → Enregistrer. **Vide : prix du module** | offres-commerciales (sans elle, le champ est en lecture seule) | la page publique de la séance, l'inscription et le paiement FeexPay. Le module et son achat en vidéo ne changent pas |
| **Coaching privé** (par heure, par formateur) | Formateurs → « Modifier » sur la ligne du formateur → « Tarif du coaching privé (FCFA / heure) » → Enregistrer | section formateurs | les demandes **pas encore confirmées** ; une demande confirmée garde son montant |

- Le changement de tarif de coaching est **journalisé à part** (« a modifié le tarif du coaching
  privé », ancien → nouveau), en plus de la modification de la fiche. Sous 5 000 FCFA / h, la
  fiche affiche un avertissement : c'est souvent une faute de frappe.
- Un formateur ne peut pas changer son propre tarif depuis son espace.
- Les changements de prix d'une Live Session sont journalisés (« a modifié le prix d'une Live
  Session », ancien → nouveau).
- **Tester un paiement réel à petit prix** (recette) : fixer le prix **de la séance** à 500 FCFA,
  faire le test, puis **vider le champ** pour revenir au prix du module. Pendant ce temps, la
  séance est en vente à 500 FCFA pour tout le monde ; le module en vidéo garde son prix. Pour un
  module, même principe dans « Offre & prix », en rétablissant le prix commercial aussitôt.
- Les textes généraux du site (accueil, CGV, page de connexion) annoncent « 10 000 FCFA TTC par
  module » en dur : ils ne suivent pas un changement de prix et se modifient dans le code.
