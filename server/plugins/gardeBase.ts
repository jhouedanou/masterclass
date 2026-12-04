import { refusBaseDeveloppement } from '../utils/gardeBase'

/**
 * Avertit dès le démarrage de `npm run dev` que la base désignée par `.env`
 * sera refusée (voir server/utils/gardeBase.ts), plutôt qu'à la première
 * requête. Le serveur démarre quand même : les pages restent consultables, et
 * chaque appel à la base répond 500 avec le même message.
 */
export default defineNitroPlugin(() => {
  const url = process.env.SUPABASE_URL || useRuntimeConfig().supabaseUrl || ''
  const refus = refusBaseDeveloppement(url)
  if (refus) console.error(`\n[garde-base] ${refus}\n`)
})
