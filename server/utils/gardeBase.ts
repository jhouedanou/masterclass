/**
 * Garde-fou du serveur de développement : `npm run dev` ne doit jamais écrire
 * dans la base de production.
 *
 * Le projet n'a qu'un fichier `.env`, et la clé secrète Supabase contourne la
 * sécurité au niveau des lignes : avec l'adresse et la clé de production dans
 * `.env`, chaque compte, commande ou module créé en local partait en ligne.
 *
 * Porte fermée par défaut. En développement, seule une base locale
 * (`supabase start` : 127.0.0.1, localhost) est acceptée. Une base distante
 * — un projet Supabase dédié au développement — doit être autorisée
 * nommément, par son identifiant de projet (le sous-domaine de
 * `<ref>.supabase.co`) :
 *
 *   SUPABASE_DEV_PROJET_AUTORISE=abcdefghijklmnopqrst
 *
 * `SUPABASE_PROJET_PRODUCTION`, facultative, porte l'identifiant du projet de
 * production : il est refusé même s'il a été autorisé par erreur.
 *
 * Le build de production n'est pas concerné : le contrôle ne s'exécute que
 * sous `nuxt dev`.
 */

const HOTES_LOCAUX = new Set(['localhost', '127.0.0.1', '::1', '[::1]', 'host.docker.internal'])

/** Vrai sous `nuxt dev`, faux dans le paquet de production. */
export function enDeveloppement(): boolean {
  return import.meta.dev === true || process.env.NODE_ENV === 'development'
}

/** Identifiant de projet d'une adresse `https://<ref>.supabase.co`, sinon `null`. */
function projetSupabase(hote: string): string | null {
  const correspondance = /^([a-z0-9]+)\.supabase\.(co|in)$/i.exec(hote)
  return correspondance ? correspondance[1]!.toLowerCase() : null
}

/**
 * Motif du refus, ou `null` si l'adresse est admise en développement.
 * Hors développement, toujours `null`.
 */
export function refusBaseDeveloppement(url: string): string | null {
  if (!enDeveloppement() || !url) return null

  let hote: string
  try {
    hote = new URL(url).hostname.toLowerCase()
  } catch {
    return `SUPABASE_URL illisible (« ${url} »).`
  }

  if (HOTES_LOCAUX.has(hote)) return null

  const projet = projetSupabase(hote) ?? hote
  const production = (process.env.SUPABASE_PROJET_PRODUCTION ?? '').trim().toLowerCase()
  if (production && projet === production) {
    return (
      `SUPABASE_URL désigne la base de PRODUCTION (${projet}) : le serveur de développement ` +
      'refuse de s’y connecter. Utilisez la base locale (npm run db:demarrer) ou un projet de développement.'
    )
  }

  const autorise = (process.env.SUPABASE_DEV_PROJET_AUTORISE ?? '').trim().toLowerCase()
  if (autorise && projet === autorise) return null

  return (
    `SUPABASE_URL désigne une base distante (${projet}) : en développement, seule une base locale ` +
    'est acceptée par défaut, pour ne jamais écrire dans la production. Lancez la base locale ' +
    '(npm run db:demarrer) et pointez SUPABASE_URL sur http://127.0.0.1:54321, ou, s’il s’agit ' +
    `d’un projet Supabase réservé au développement, ajoutez SUPABASE_DEV_PROJET_AUTORISE=${projet} dans .env.`
  )
}
