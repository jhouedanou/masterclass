-- ---------------------------------------------------------------------------
-- E-Masterclass Big Five — live prix session
--
-- FICHIER GÉNÉRÉ : ne pas éditer à la main.
-- Régénération : npm run db:sql
--
-- Migration 54 sur 54 · source : 20261204120000_live_prix_session.sql
--
-- À exécuter dans SQL Editor du projet Supabase, dans l'ordre des numéros.
-- Ces scripts ne sont pas rejouables : sur une base déjà installée,
-- n'exécutez que les fichiers dont le numéro vous manque.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- Live Sessions : prix propre à une séance (recette du 04/12, TECH-02)
--
-- Une Live Session se vendait toujours au prix de son module. Pour tester un
-- paiement réel à petit prix, il fallait baisser le prix du module, et donc
-- celui de son achat en vidéo. Le prix de la séance devient réglable à part :
-- vide (null), elle garde le prix du module, comme avant.
--
-- Les commandes gardent le montant payé (`commandes.total`) : changer ce prix
-- ne touche aucune inscription déjà réglée.
-- ---------------------------------------------------------------------------

alter table sessions_live
  add column prix_fcfa integer check (prix_fcfa is null or prix_fcfa >= 0);

comment on column sessions_live.prix_fcfa is
  'Prix TTC de la séance en FCFA. Null : prix du module.';
