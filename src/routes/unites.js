const express = require('express');
const { getDb } = require('../db');
const { requireAuth } = require('../auth');
const { isGestionnaire } = require('../droits');

const router = express.Router();
router.use(requireAuth);

// Page « Unités » : toutes les unités avec les comptes rattachés et les
// demandes de rattachement en attente (CS + admin).
router.get('/', (req, res) => {
  if (!isGestionnaire(req.user)) {
    return res.status(403).render('erreur', { user: req.user, message: 'Action réservée au conseil syndical.' });
  }
  const db = getDb();
  const unites = db.prepare(
    `SELECT un.*, GROUP_CONCAT(u.prenom || ' ' || u.nom || ' (' || ur.qualite || ')', ', ') AS occupants
     FROM units un
     LEFT JOIN unit_residents ur ON ur.unit_id = un.id
     LEFT JOIN users u ON u.id = ur.user_id AND u.statut = 'actif'
     GROUP BY un.id ORDER BY un.type DESC, un.numero`
  ).all();
  const demandes = db.prepare(
    `SELECT r.*, un.label AS unite_label, usr.prenom AS user_prenom, usr.nom AS user_nom, usr.email AS user_email
     FROM rattachements r
     JOIN units un ON un.id = r.unit_id
     JOIN users usr ON usr.id = r.user_id
     WHERE r.statut = 'en_attente' ORDER BY r.created_at`
  ).all();
  res.render('admin-unites', { user: req.user, unites, demandes, message: req.query.message || null });
});

module.exports = router;
