import { listerFormateurs } from '../../../database/catalogue'
import { exigerUneSection } from '../../../utils/session'

/**
 * Liste complète des formateurs, pour les menus de choix du back-office
 * (calendrier des sessions, éditeur de modules).
 *
 * `/api/formateurs` est la liste publique : elle écarte les formateurs sans
 * module disponible, donc un formateur nouvellement créé n'y figurait pas et
 * ne pouvait recevoir ni session ni module (recette du 01/12, TECH-02).
 */
export default defineEventHandler(async (event) => {
  await exigerUneSection(event, ['calendrier-sessions', 'modules-chapitres', 'fiches-commerciales', 'formateurs'])
  const formateurs = await listerFormateurs()
  return formateurs.map((f) => ({ id: f.id, nom: f.nom }))
})
