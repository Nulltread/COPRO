const express = require('express');
const { getDb } = require('../db');
const { requireAuth } = require('../auth');
const { isGestionnaire, unitsDeUser } = require('../droits');
const { notifierCS, notifierUser } = require('../notifications');

const router = express.Router();
router.use(requireAuth);

// Validation d'une demande de rattachement, appelée depuis les notifications
// et la page /admin/unites. Mêmes règles : un résident de la même unité ou un
// membre du CS (admin compris).
router.post('/:id/valider', (req, res) => {
  const db = getDb();
  const r = db.prepare(
    `SELECT r.*, u.label AS unite_label, usr.nom AS user_nom FROM rattachements r
     JOIN units u ON u.id = r.unit_id JOIN users usr ON usr.id = r.user_id WHERE r.id = ?`
  ).get(Number(req.params.id));
  const suite = typeof req.body.suite === 'string' && req.body.suite.startsWith('/') && !req.body.suite.startsWith('//')
    ? req.body.suite : '/notifications';
  if (!r || r.statut !== 'en_attente') return res.redirect(suite);
  const action = req.body.action === 'refuser' ? 'refuse' : 'accepte';
  // Acceptation par un resident de la meme unite ou un membre du CS.
  const mesUnites = unitsDeUser(req.user.id);
  if (!isGestionnaire(req.user) && !mesUnites.includes(r.unit_id)) {
    return res.status(403).render('erreur', { user: req.user, message: 'Seul un résident de cette unité ou un membre du conseil syndical peut valider ce rattachement.' });
  }
  db.prepare('UPDATE rattachements SET statut = ?, valide_par = ?, valide_at = datetime(\'now\') WHERE id = ?')
    .run(action, req.user.id, r.id);
  if (action === 'accepte') {
    db.prepare('INSERT OR IGNORE INTO unit_residents (unit_id, user_id, qualite) VALUES (?, ?, ?)')
      .run(r.unit_id, r.user_id, r.qualite);
    notifierUser(r.user_id, null, 'rattachement', `Votre rattachement à « ${r.unite_label} » a été accepté par ${req.user.nom}.`);
  } else {
    notifierUser(r.user_id, null, 'rattachement', `Votre demande de rattachement à « ${r.unite_label} » a été refusée.`);
  }
  notifierCS('rattachement', `Rattachement de ${r.user_nom} à « ${r.unite_label} » ${action === 'accepte' ? 'accepté' : 'refusé'} par ${req.user.nom}.`, null, req.user.id);
  res.redirect(suite + (suite.includes('?') ? '&' : '?') + 'message=' + encodeURIComponent(`Rattachement ${action === 'accepte' ? 'accepté' : 'refusé'}.`));
});

module.exports = router;
