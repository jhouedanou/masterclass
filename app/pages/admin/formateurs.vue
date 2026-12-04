<script setup lang="ts">
import type { CandidatureFormateur, Formateur } from '#shared/types'
import { listerMotifs } from '#shared/utils/suppressionFormateur'

definePageMeta({ layout: 'admin', middleware: 'admin' })
usePagePrivee('Formateurs — administration')

type FormateurAdmin = Formateur & {
  nbModules: number
  nbProgrammes: number
  ordrePublic: number
  supprimable: boolean
  /** Ce qui bloque la suppression, en toutes lettres (vide : supprimable). */
  motifsBlocage: string[]
  /** Faux tant que la migration 46 manque : les liens n'ont pas pu être comptés. */
  verificationSuppression: boolean
  sessionsAVenir: number
  compte: { email: string; aUnMotDePasse: boolean } | null
}

const { data: formateurs, refresh } = await useFetch<FormateurAdmin[]>('/api/admin/formateurs')
const message = ref('')
const { annoncer } = useToasts()
const erreur = ref('')

/**
 * Bascule « simple » / « avec coaching privé » (écran 07b).
 *
 * L'activation passe par une confirmation : elle engage un tarif et ouvre une
 * section entière de l'espace formateur. Le retour en arrière, lui, se fait
 * sans cérémonie — il ne retire rien de déjà payé.
 */
const activation = ref<FormateurAdmin | null>(null)

async function basculerCoachingPrive(f: FormateurAdmin) {
  erreur.value = ''
  try {
    await $fetch(`/api/admin/formateurs/${f.id}/coaching-prive`, {
      method: 'PUT',
      body: { actif: !f.coachingPriveActif },
    })
    message.value = f.coachingPriveActif
      ? `${f.nom} repasse « Formateur simple » : sa section se referme, les séances déjà payées restent honorées.`
      : `${f.nom} devient « Formateur avec coaching privé » : sa section est déverrouillée.`
    activation.value = null
    await refresh()
  } catch (e) {
    erreur.value = messageErreurApi(e, 'Modification impossible.')
  }
}

// --- Édition d'une fiche (écran 11) -----------------------------------------

const edition = ref<FormateurAdmin | null>(null)
/** Erreur propre à la fenêtre : celle de la page reste cachée derrière le voile. */
const erreurFiche = ref('')
const enregistrementFiche = ref(false)

/** Croix, Annuler et Échap : on referme sans enregistrer, sans passer par le
 *  bouton Retour du navigateur (recette du 04/12, TECH-03). */
function fermerEdition() {
  if (enregistrementFiche.value) return
  edition.value = null
}

// Écouté sur la fenêtre : à l'ouverture, le focus n'est pas encore dans la fiche.
function echapFiche(e: KeyboardEvent) {
  if (e.key === 'Escape' && edition.value) fermerEdition()
}
onMounted(() => window.addEventListener('keydown', echapFiche))
onBeforeUnmount(() => window.removeEventListener('keydown', echapFiche))
/** Tarif horaire du coaching privé, en FCFA. Il ne part que s'il a changé. */
const tarifCoaching = ref<number | null>(null)
/** En dessous, le montant ressemble plus à une coquille qu'à un tarif. */
const TARIF_COACHING_PLANCHER = 5_000
const fiche = reactive({ nom: '', expertise: '', presentation: '', bio: '', linkedin: '', photoAlt: '', programmePrincipal: 'social-media', ficheComplete: false })

function ouvrirEdition(f: FormateurAdmin) {
  edition.value = f
  erreurFiche.value = ''
  tarifCoaching.value = f.coachingPriveFcfaHeure
  Object.assign(fiche, {
    nom: f.nom,
    expertise: f.expertise,
    presentation: f.presentation ?? '',
    bio: f.bio,
    linkedin: f.linkedin ?? '',
    photoAlt: f.photoAlt ?? '',
    programmePrincipal: f.programmePrincipal,
    ficheComplete: f.ficheComplete,
  })
}

/** Présentation et LinkedIn ne partent que s'ils ont changé : tant que la
 *  migration 49 n'est pas passée, leur seule présence ferait échouer
 *  l'enregistrement du reste de la fiche. */
function champsModifies() {
  const { presentation, linkedin, ...reste } = fiche
  return {
    ...reste,
    ...(presentation !== (edition.value?.presentation ?? '') ? { presentation } : {}),
    ...(linkedin !== (edition.value?.linkedin ?? '') ? { linkedin } : {}),
    ...(tarifCoaching.value !== null && tarifCoaching.value !== edition.value?.coachingPriveFcfaHeure
      ? { coachingPriveFcfaHeure: tarifCoaching.value }
      : {}),
  }
}

async function enregistrerFiche() {
  erreur.value = ''
  erreurFiche.value = ''
  if (tarifCoaching.value === null || !Number.isInteger(tarifCoaching.value) || tarifCoaching.value < 0) {
    erreurFiche.value = 'Le tarif du coaching privé doit être un nombre entier de FCFA, positif ou nul.'
    return
  }
  enregistrementFiche.value = true
  try {
    await $fetch('/api/admin/formateurs', {
      method: 'PATCH',
      body: { action: 'modifier', id: edition.value!.id, ...champsModifies() },
    })
    message.value = `Fiche de ${fiche.nom} enregistrée.`
    annoncer(`Fiche de ${fiche.nom} enregistrée.`)
    edition.value = null
    await refresh()
  } catch (e) {
    erreurFiche.value = messageErreurApi(e, 'Enregistrement impossible.')
  } finally {
    enregistrementFiche.value = false
  }
}

// --- Ordre de la page publique ----------------------------------------------

/** L'ordre touche `/formateurs` : c'est celui que voit le visiteur, pas un
 *  confort d'administration. La poignée ne commandait rien jusqu'ici. */
const tire = ref('')

async function deposer(cible: FormateurAdmin) {
  if (!tire.value || tire.value === cible.id || !formateurs.value) return
  const ids = formateurs.value.map((f) => f.id)
  const depuis = ids.indexOf(tire.value)
  const vers = ids.indexOf(cible.id)
  tire.value = ''
  if (depuis < 0 || vers < 0) return
  ids.splice(vers, 0, ...ids.splice(depuis, 1))
  try {
    await $fetch('/api/admin/formateurs', {
      method: 'PATCH',
      body: { action: 'reordonner', ordre: ids },
    })
    message.value = 'Ordre de la page publique mis à jour.'
    annoncer('Ordre de la page publique mis à jour.')
    await refresh()
  } catch (e) {
    erreur.value = messageErreurApi(e, 'Réordonnancement impossible.')
  }
}
const { data: candidatures, refresh: rafraichirCandidatures } = await useFetch<CandidatureFormateur[]>('/api/admin/candidatures')

/** Modale de création : `null` fermée, `undefined` à vide, sinon depuis une candidature. */
const creation = ref<CandidatureFormateur | null | undefined>(null)
const creationOuverte = ref(false)

function ouvrirCreation(candidature?: CandidatureFormateur) {
  creation.value = candidature ?? undefined
  creationOuverte.value = true
}

async function apresCreation() {
  await Promise.all([refresh(), rafraichirCandidatures()])
}

// --- Suppression définitive (écran 11) ----------------------------------------

/**
 * Le bouton « Supprimer définitivement » n'avait aucun gestionnaire. La route
 * efface la fiche et le compte du formateur ensemble, et refuse tant qu'un
 * module, une session, une demande, une candidature ou un article lui reste
 * rattaché ; la modale affiche ces liens avant le clic. Réservée à
 * l'administrateur supérieur, comme la route.
 */
const auth = useAuthStore()
const suppression = ref<FormateurAdmin | null>(null)
const confirmation = ref('')
const suppressionEnCours = ref(false)
const erreurSuppression = ref('')

function fermerSuppression() {
  suppression.value = null
  confirmation.value = ''
  erreurSuppression.value = ''
}

async function supprimerDefinitivement() {
  const f = suppression.value
  if (!f) return
  erreurSuppression.value = ''
  suppressionEnCours.value = true
  try {
    const r = await $fetch<{ nom: string; comptes: string[] }>(`/api/admin/formateurs/${f.id}`, {
      method: 'DELETE',
      body: { confirmation: confirmation.value },
    })
    message.value = r.comptes.length
      ? `${r.nom} et son compte (${r.comptes.join(', ')}) sont supprimés — action journalisée.`
      : `${r.nom} est supprimé — action journalisée.`
    annoncer(message.value)
    fermerSuppression()
    await refresh()
  } catch (e) {
    // Le corps d'abord : la ligne de statut HTTP perd les accents et les
    // apostrophes typographiques du refus, qui nomme ce qui bloque.
    const r = e as { data?: { statusMessage?: string }; statusMessage?: string }
    erreurSuppression.value = r.data?.statusMessage ?? r.statusMessage ?? 'Suppression impossible.'
  } finally {
    suppressionEnCours.value = false
  }
}
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 class="font-title text-[22px] font-light">
        Formateurs — {{ formateurs?.length ?? 0 }} profils
      </h1>
      <UiBaseButton taille="sm" variante="sombre" @click="ouvrirCreation()">
        + Ajouter un formateur
      </UiBaseButton>
    </div>

    <p v-if="message" class="mb-4 rounded-[12px] border border-succes bg-succes-voile p-3 text-[13.5px] text-succes">{{ message }}</p>
    <p v-if="erreur" class="mb-4 rounded-[12px] border border-erreur bg-erreur-voile p-3 text-[13.5px] text-erreur">{{ erreur }}</p>

    <!-- Largeurs de colonnes de la maquette, écran 11. Les actions n'ont pas
         de colonne : elles se rangent au bout de l'ordre public. -->
    <AdminTableauSimple
      :colonnes="['Formateur', 'Modules', 'Accès', 'Tarif coaching', 'Ordre public']"
      :largeurs="['calc((100% - 465px) * 0.6154)', 'calc((100% - 465px) * 0.3846)', '175px', '120px', '170px']"
      largeur-min="820px"
    >
      <tr
        v-for="f in formateurs"
        :key="f.id"
        :class="tire === f.id && 'opacity-50'"
        @dragover.prevent
        @drop.prevent="deposer(f)"
      >
        <td class="px-[18px] py-3.5">
          <span class="flex items-center gap-2.5">
            <span class="rayures-visuel-social size-[34px] shrink-0 rounded-full" />
            <span class="min-w-0">
              <!-- Le lien vers la fiche publique passe par le nom : la maquette
                   ne montre pas d'action « Voir ». -->
              <NuxtLink :to="`/formateurs/${f.slug}`" class="font-bold text-inherit hover:underline">
                {{ f.nom }}
              </NuxtLink>
              <span class="block text-[11.5px] text-discret">{{ f.expertise }}</span>
            </span>
          </span>
        </td>
        <td class="px-[18px] py-3.5">
          {{ f.nbModules }} module{{ f.nbModules > 1 ? 's' : '' }} ·
          {{ f.nbProgrammes }} programme{{ f.nbProgrammes > 1 ? 's' : '' }}
        </td>
        <td class="px-[18px] py-3.5">
          <span
            class="block rounded-full px-2.5 py-1 text-center text-[10.5px] font-bold whitespace-nowrap"
            :class="f.coachingPriveActif ? 'bg-social-voile text-social' : 'bg-piste text-discret'"
          >
            {{ f.coachingPriveActif ? 'Formateur + coaching privé' : 'Formateur simple' }}
          </span>
        </td>
        <td class="px-[18px] py-3.5">
          <template v-if="f.coachingPriveActif">
            <b>{{ formatFcfa(f.coachingPriveFcfaHeure) }}/h</b>
          </template>
          <button v-else class="text-[12px] font-bold text-social" @click="activation = f">
            Activer le coaching privé
          </button>
        </td>
        <td class="px-[18px] py-3.5">
          <span class="flex items-center gap-2 text-[12px] font-bold">
            <span
              class="cursor-grab text-discret"
              draggable="true"
              :aria-label="`Déplacer ${f.nom}`"
              @dragstart="tire = f.id"
              @dragend="tire = ''"
            >⋮⋮</span>
            <span class="font-normal">{{ f.ordrePublic }}</span>
            <button class="ml-auto text-social hover:underline" @click="ouvrirEdition(f)">Modifier</button>
            <button v-if="auth.estAdminSuperieur" class="text-erreur hover:underline" @click="suppression = f">Supprimer</button>
          </span>
        </td>
      </tr>
    </AdminTableauSimple>

    <p class="mt-3 text-[12px] leading-[1.6] text-discret">
      Le profil public (photo, bio, ancre) est modifiable ici ; l’ordre ⋮⋮ pilote la page
      /formateurs. Tarif coaching privé : <b class="text-encre">propre à chaque formateur</b> (colonne
      « Tarif coaching », 50 000 FCFA / h par défaut, modifiable via « Modifier ») — c’est lui
      qui est facturé aux demandes à venir. L’accès (Formateur simple / Formateur avec coaching privé) se gère dans
      <NuxtLink to="/admin/parametres" class="font-bold">Paramètres → Administration des accès</NuxtLink>.
    </p>

    <!-- Écran 12 · les candidatures ont leur propre écran, résumé ici en ligne-carte. -->
    <section class="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-bloc border border-ligne-douce bg-white px-5 py-4">
      <span class="text-[13.5px]">
        <b class="text-[15px]">Candidatures « Devenir formateur »</b>
        <span class="block text-[12.5px] text-discret">
          {{ (candidatures ?? []).filter((c) => c.statut === 'nouvelle').length }} nouvelle(s) ·
          {{ (candidatures ?? []).filter((c) => c.statut === 'en-etude').length }} en étude
        </span>
      </span>
      <NuxtLink to="/admin/candidatures" class="text-[12.5px] font-bold">
        Ouvrir les candidatures →
      </NuxtLink>
    </section>

    <!-- « + Ajouter un formateur » de l'en-tête : la modale n'était pas montée,
         le bouton de la maquette n'ouvrait rien. -->
    <AdminModaleCreationFormateur
      v-if="creationOuverte"
      :candidature="creation"
      @fermer="creationOuverte = false"
      @cree="message = 'Compte formateur créé.'; apresCreation()"
    />

    <!-- Activation du coaching privé (écran 07b), modale partagée avec
         l'administration des accès. -->
    <AdminModaleCoachingPrive
      v-if="activation"
      :formateur="activation"
      @confirmer="basculerCoachingPrive(activation)"
      @annuler="activation = null"
    />

    <!-- Édition de la fiche publique -->
    <div
      v-if="edition"
      class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-encre/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titre-fiche-formateur"
    >
      <form class="my-6 w-full max-w-lg rounded-carte bg-white px-[26px] pt-[26px] shadow-[0_16px_40px_rgba(23,21,28,.12)]" @submit.prevent="enregistrerFiche">
        <div class="flex items-start justify-between gap-3">
          <h2 id="titre-fiche-formateur" class="font-sans text-[16px] font-bold">Fiche de {{ edition.nom }}</h2>
          <button
            type="button"
            class="-mt-1.5 -mr-2 grid size-9 shrink-0 place-items-center rounded-full text-discret hover:bg-fond-clair hover:text-encre"
            aria-label="Fermer sans enregistrer"
            title="Fermer sans enregistrer"
            @click="fermerEdition"
          >
            <Icon name="ph:x" size="20" />
          </button>
        </div>
        <p class="mt-1 text-[12.5px] text-discret">
          Ce que voit le visiteur sur /formateurs et dans le bloc « Votre formateur » des fiches
          commerciales.
        </p>
        <div class="mt-4 grid gap-3">
          <label class="block">
            <span class="mb-1.5 block text-[13px] font-bold">Nom</span>
            <input v-model="fiche.nom" required class="w-full rounded-[10px] border border-ligne px-3 py-2.5 text-[14px]">
          </label>
          <label class="block">
            <span class="mb-1.5 block text-[13px] font-bold">Expertise</span>
            <input v-model="fiche.expertise" required class="w-full rounded-[10px] border border-ligne px-3 py-2.5 text-[14px]">
          </label>
          <label class="block">
            <span class="mb-1.5 block text-[13px] font-bold">Présentation (courte, en tête de fiche)</span>
            <textarea v-model="fiche.presentation" rows="2" maxlength="400" class="w-full rounded-[10px] border border-ligne px-3 py-2.5 text-[14px]" />
          </label>
          <label class="block">
            <span class="mb-1.5 block text-[13px] font-bold">Biographie</span>
            <textarea v-model="fiche.bio" rows="4" class="w-full rounded-[10px] border border-ligne px-3 py-2.5 text-[14px]" />
          </label>
          <label class="block">
            <span class="mb-1.5 block text-[13px] font-bold">Profil LinkedIn</span>
            <input v-model="fiche.linkedin" type="url" placeholder="https://www.linkedin.com/in/…" class="w-full rounded-[10px] border border-ligne px-3 py-2.5 text-[14px]">
          </label>
          <label class="block">
            <span class="mb-1.5 block text-[13px] font-bold">Texte alternatif du portrait</span>
            <input v-model="fiche.photoAlt" class="w-full rounded-[10px] border border-ligne px-3 py-2.5 text-[14px]" placeholder="Ce que montre la photo, pour qui ne la voit pas">
            <span class="mt-1 block text-[12px] text-discret">
              Vide, « Portrait de {{ fiche.nom || 'Nom du formateur' }} » est utilisé.
            </span>
          </label>
          <label class="block">
            <span class="mb-1.5 block text-[13px] font-bold">Programme de rattachement</span>
            <select v-model="fiche.programmePrincipal" class="w-full rounded-[10px] border border-ligne bg-white px-3 py-2.5 text-[14px]">
              <option value="social-media">Social Média</option>
              <option value="entrepreneurs">Entrepreneurs</option>
            </select>
          </label>
          <label class="flex items-start gap-2.5 text-[13.5px]">
            <input v-model="fiche.ficheComplete" type="checkbox" class="mt-0.5">
            <span>
              Fiche complète
              <span class="block text-[12px] text-discret">
                Une fiche incomplète reste hors du plan de site et non indexable.
              </span>
            </span>
          </label>
          <label class="block">
            <span class="mb-1.5 block text-[13px] font-bold">Tarif du coaching privé (FCFA / heure)</span>
            <input v-model.number="tarifCoaching" type="number" min="0" step="500" required class="w-full rounded-[10px] border border-ligne px-3 py-2.5 text-[14px]">
            <span class="mt-1 block text-[12px] text-discret">
              Facturé à l’apprenant pour les demandes à venir. Les demandes déjà chiffrées gardent leur montant.
            </span>
            <span
              v-if="tarifCoaching !== null && tarifCoaching < TARIF_COACHING_PLANCHER"
              class="mt-1 block text-[12px] font-bold text-erreur"
            >
              Tarif inhabituellement bas ({{ formatFcfa(tarifCoaching) }} / h) : à vérifier avant d’enregistrer.
            </span>
          </label>
        </div>
        <p v-if="erreurFiche" class="mt-4 rounded-[12px] border border-erreur bg-erreur-voile p-3 text-[13.5px] text-erreur">{{ erreurFiche }}</p>
        <!-- Collés au bas de l'écran tant que la fiche défile : on enregistre
             sans devoir descendre jusqu'au dernier champ. -->
        <div class="sticky bottom-0 -mx-[26px] mt-5 flex flex-wrap gap-2 rounded-b-carte border-t border-ligne-douce bg-white px-[26px] py-4">
          <UiBaseButton type="submit" taille="sm" :disabled="enregistrementFiche">
            {{ enregistrementFiche ? 'Enregistrement…' : 'Enregistrer' }}
          </UiBaseButton>
          <UiBaseButton taille="sm" variante="contour" @click="fermerEdition">Annuler</UiBaseButton>
        </div>
      </form>
    </div>

    <div v-if="suppression" class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-encre/50 p-4">
      <div class="my-6 w-full max-w-[460px] rounded-carte bg-white p-[26px] shadow-[0_16px_40px_rgba(23,21,28,.12)]">
        <b class="text-[16px] text-erreur">Supprimer le formateur {{ suppression.nom }} ?</b>
        <p class="mt-2.5 mb-3 text-[13px] leading-[1.6] text-texte">
          Sa fiche disparaît de la page /formateurs<template v-if="suppression.compte">, et son
          compte ({{ suppression.compte.email }}) est supprimé avec elle : il ne peut plus se
          connecter</template>. Irréversible.
        </p>
        <p
          v-if="!suppression.supprimable"
          class="mb-3 rounded-[10px] border border-alerte bg-alerte-voile p-3 text-[12.5px] leading-[1.6] text-texte"
        >
          <b>Impossible pour l’instant</b> :
          <template v-if="suppression.verificationSuppression">
            il reste rattaché à {{ listerMotifs(suppression.motifsBlocage) }}. Réassignez ou
            retirez ces éléments d’abord — quel que soit leur statut, ils bloquent.
          </template>
          <template v-else>
            les liens de ce formateur n’ont pas pu être vérifiés (migration de la base à
            appliquer).
          </template>
        </p>
        <label v-else class="mb-3.5 flex flex-col gap-1.5 text-[12.5px] font-bold text-texte">
          Tapez « SUPPRIMER » pour confirmer
          <input
            v-model="confirmation"
            placeholder="SUPPRIMER"
            autocomplete="off"
            class="w-full rounded-[10px] border-[1.5px] border-ligne px-[13px] py-[11px] text-[13.5px] font-normal"
          >
        </label>
        <p v-if="erreurSuppression" class="mb-3 text-[13px] text-erreur">{{ erreurSuppression }}</p>
        <div class="flex gap-2.5">
          <UiBaseButton
            taille="sm"
            variante="danger"
            class="flex-1"
            :disabled="!suppression.supprimable || confirmation !== 'SUPPRIMER' || suppressionEnCours"
            @click="supprimerDefinitivement"
          >
            {{ suppressionEnCours ? 'Suppression…' : 'Supprimer définitivement' }}
          </UiBaseButton>
          <UiBaseButton taille="sm" variante="contour" class="flex-1" @click="fermerSuppression">
            Annuler
          </UiBaseButton>
        </div>
        <p class="mt-2.5 text-[11.5px] text-discret">
          Action journalisée · réservée à l’administrateur supérieur.
        </p>
      </div>
    </div>
  </div>
</template>
