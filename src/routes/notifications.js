const express = require('express');
const { getDb } = require('../db');
const { requireAuth } = require('../auth');
const { isGestionnaire, unitsDeUser } = require('../droits');

const router = express.Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const db = getDb();
  const notifs = db.prepare(
    `SELECT n.*, t.titre AS ticket_titre FROM notifications n LEFT JOIN tickets t ON t.id = n.ticket_id
     WHERE n.user_id = ? ORDER BY n.created_at DESC LIMIT 100`
  ).all(req.user.id);
  const mesUnites = unitsDeUser(req.user.id);
  const gestionnaire = isGestionnaire(req.user);
  for (const n of notifs) {
    n.fichier_id = null;
    n.demande = null;
    try {
      const d = n.donnees ? JSON.parse(n.donnees) : null;
      if (d && d.fichier_id) n.fichier_id = d.fichier_id;
      // Demande de rattachement en attente : boutons Accepter/Refuser si le
      // lecteur est un resident de l'unite ou un membre du CS (admin compris).
      if (n.type === 'rattachement' && d && d.rattachement_id) {
        const r = db.prepare(
          `SELECT r.*, u.label AS unite_label FROM rattachements r JOIN units u ON u.id = r.unit_id WHERE r.id = ?`
        ).get(d.rattachement_id);
        if (r && r.statut === 'en_attente' && (gestionnaire || mesUnites.includes(r.unit_id))) {
          n.demande = r;
        }
      }
    } catch (e) {}
  }
  res.render('notifications', { user: req.user, notifs });
});

router.post('/lire', (req, res) => {
  getDb().prepare('UPDATE notifications SET lu = 1 WHERE user_id = ?').run(req.user.id);
  res.redirect('/notifications');
});

router.get('/api/non-lues', (req, res) => {
  res.json({ nonLues: require('../notifications').nonLues(req.user.id) });
});

module.exports = router;
