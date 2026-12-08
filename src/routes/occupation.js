const express = require('express');
const crypto = require('crypto');
const { getDb } = require('../db');
const { requireAuth } = require('../auth');
const { isGestionnaire, isAdmin } = require('../droits');
const { notifierUser, notifierCS } = require('../notifications');
const { envoyerMailResetAvecLimite } = require('../mail');
const { synchroniserAliasCS } = require('../mailcow');

const router = express.Router();
router.use(requireAuth);

function interdit(req, res, msg) {
  return res.status(403).render('erreur', { user: req.user, message: msg });
}

function logEvent(db, lotId, type, auteurId, contenu) {
  db.prepare('INSERT INTO lot_events (lot_id, type, auteur_id, contenu) VALUES (?, ?, ?, ?)').run(lotId, type, auteurId, contenu);
}

function retour(req, res, vue, params) {
  const q = new URLSearchParams({ vue, ...params });
  res.redirect('/admin/occupation?' + q.toString());
}

// Page « Occupation » : unites + lots + comptes rattaches, CS et admin (spec unites.md).
router.get('/', (req, res) => {
  if (!isGestionnaire(req.user)) return interdit(req, res, 'Action réservée au conseil syndical.');
  const db = getDb();
  const vue = req.query.vue === 'lots' ? 'lots' : 'unites';

  // --- Vue Unités ---
  const unites = db.prepare('SELECT * FROM units ORDER BY type DESC, numero').all();
  const occupants = db.prepare(
    `SELECT ur.unit_id, ur.user_id, ur.qualite, u.prenom, u.nom, u.email
     FROM unit_residents ur JOIN users u ON u.id = ur.user_id AND u.statut = 'actif'
     ORDER BY u.nom, u.prenom`
  ).all();
  const parUnite = new Map();
  for (const o of occupants) {
    if (!parUnite.has(o.unit_id)) parUnite.set(o.unit_id, []);
    parUnite.get(o.unit_id).push(o);
  }
  const lotParUnite = new Map();
  for (const r of db.prepare(
    `SELECT lu.unit_id, l.id AS lot_id, l.numero AS lot_numero FROM lot_units lu
     JOIN lots l ON l.id = lu.lot_id WHERE lu.statut = 'accepte'`
  ).all()) lotParUnite.set(r.unit_id, r);
  // Rattachements acceptés (pour le bouton « supprimer » par occupant).
  const ratAcceptes = new Map();
  for (const r of db.prepare("SELECT id, unit_id, user_id FROM rattachements WHERE statut = 'accepte'").all()) {
    ratAcceptes.set(r.unit_id + ':' + r.user_id, r.id);
  }
  const demandesRattachement = db.prepare(
    `SELECT r.*, un.label AS unite_label, usr.id AS user_id, usr.prenom AS user_prenom, usr.nom AS user_nom, usr.email AS user_email
     FROM rattachements r
     JOIN units un ON un.id = r.unit_id
     JOIN users usr ON usr.id = r.user_id
     WHERE r.statut = 'en_attente' ORDER BY r.created_at`
  ).all();
  const residentsActifs = db.prepare(
    "SELECT id, prenom, nom, email FROM users WHERE statut = 'actif' AND role != 'admin' ORDER BY nom, prenom"
  ).all();
  // Unités libres (n'appartenant à aucun lot) pour le rattachement direct.
  const unitesLibres = db.prepare(
    `SELECT un.* FROM units un
     WHERE NOT EXISTS (SELECT 1 FROM lot_units lu WHERE lu.unit_id = un.id AND lu.statut IN ('en_attente','accepte'))
     ORDER BY un.type DESC, un.numero`
  ).all();

  // --- Vue Lots ---
  const lots = db.prepare(
    `SELECT l.*, u.id AS proprio_id, u.prenom AS proprio_prenom, u.nom AS proprio_nom, u.email AS proprio_email, u.statut AS proprio_statut
     FROM lots l LEFT JOIN users u ON u.id = l.user_id
     ORDER BY l.numero`
  ).all();
  const lotUnits = db.prepare(
    `SELECT lu.*, un.label AS unite_label, un.type AS unite_type, un.numero AS unite_numero,
            d.prenom AS demandeur_prenom, d.nom AS demandeur_nom
     FROM lot_units lu
     JOIN units un ON un.id = lu.unit_id
     LEFT JOIN users d ON d.id = lu.demande_par
     ORDER BY lu.lot_id, lu.created_at`
  ).all();
  const parLot = new Map();
  for (const lu of lotUnits) {
    if (!parLot.has(lu.lot_id)) parLot.set(lu.lot_id, []);
    parLot.get(lu.lot_id).push(lu);
  }
  const events = db.prepare(
    `SELECT e.*, u.prenom AS auteur_prenom, u.nom AS auteur_nom, l.numero AS lot_numero
     FROM lot_events e
     LEFT JOIN users u ON u.id = e.auteur_id
     LEFT JOIN lots l ON l.id = e.lot_id
     ORDER BY e.created_at DESC, e.id DESC LIMIT 50`
  ).all();

  res.render('occupation', {
    user: req.user, vue,
    unites, parUnite, lotParUnite, ratAcceptes, demandesRattachement, residentsActifs, unitesLibres,
    lots, parLot, events,
    isAdmin: isAdmin(req.user),
    message: req.query.message || null,
    erreur: req.query.erreur || null
  });
});

// Fiche compte en lecture seule (CS/admin) ; éditable si c'est le compte de l'utilisateur.
router.get('/compte/:id', (req, res) => {
  if (!isGestionnaire(req.user)) return interdit(req, res, 'Action réservée au conseil syndical.');
  const db = getDb();
  const compte = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(req.params.id));
  if (!compte) return res.redirect('/admin/occupation');
  const unites = db.prepare(
    `SELECT ur.qualite, un.id AS unit_id, un.label AS unite_label, un.type AS unite_type, un.numero AS unite_numero
     FROM unit_residents ur JOIN units un ON un.id = ur.unit_id WHERE ur.user_id = ? ORDER BY un.type DESC, un.numero`
  ).all(compte.id);
  const lots = db.prepare('SELECT id, numero, designation, type_lot, tantiemes FROM lots WHERE user_id = ? ORDER BY numero').all(compte.id);
  const rattachements = db.prepare(
    `SELECT r.*, un.label AS unite_label FROM rattachements r JOIN units un ON un.id = r.unit_id
     WHERE r.user_id = ? ORDER BY r.created_at DESC`
  ).all(compte.id);
  res.render('occupation-compte', {
    user: req.user, compte, unites, lots, rattachements,
    moiMeme: req.user.id === compte.id
  });
});

// --- Actions lots (portées de l'ancienne page /admin/lots, chemins sous /admin/occupation) ---

// Modification d'un lot : admin seul, modale de confirmation.
router.post('/lot/:id/modifier', (req, res) => {
  if (!isGestionnaire(req.user)) return interdit(req, res, 'Action réservée au conseil syndical.');
  if (!isAdmin(req.user)) return interdit(req, res, 'La modification des lots est réservée à l\'administrateur.');
  const db = getDb();
  const lot = db.prepare('SELECT * FROM lots WHERE id = ?').get(Number(req.params.id));
  if (!lot) return retour(req, res, 'lots', {});
  const tantiemes = Number(req.body.tantiemes);
  const designation = (req.body.designation || '').trim();
  const typeLot = (req.body.type_lot || '').trim();
  if (!Number.isInteger(tantiemes) || tantiemes < 0) {
    return retour(req, res, 'lots', { erreur: 'Les tantièmes doivent être un nombre entier positif.' });
  }
  const changements = [];
  if (tantiemes !== lot.tantiemes) changements.push(`tantièmes ${lot.tantiemes} → ${tantiemes}`);
  if (designation && designation !== lot.designation) changements.push(`désignation « ${lot.designation} » → « ${designation} »`);
  if (typeLot && typeLot !== lot.type_lot) changements.push(`type « ${lot.type_lot} » → « ${typeLot} »`);
  db.prepare('UPDATE lots SET designation = ?, type_lot = ?, tantiemes = ? WHERE id = ?')
    .run(designation || lot.designation, typeLot || lot.type_lot, tantiemes, lot.id);
  if (changements.length) logEvent(db, lot.id, 'modification', req.user.id, changements.join(' ; '));
  retour(req, res, 'lots', { message: `Lot ${lot.numero} mis à jour.` });
});

// Rachat d'un lot (CS + admin).
router.post('/lot/:id/rachat', (req, res) => {
  if (!isGestionnaire(req.user)) return interdit(req, res, 'Action réservée au conseil syndical.');
  if (!isAdmin(req.user)) return interdit(req, res, 'Le rachat d\'un lot est réservé à l\'administrateur.');
  const db = getDb();
  const lot = db.prepare('SELECT * FROM lots WHERE id = ?').get(Number(req.params.id));
  if (!lot) return retour(req, res, 'lots', {});
  const { nom, prenom, telephone, email } = req.body;
  const mail = (email || '').trim().toLowerCase();
  const retourErreur = (msg) => retour(req, res, 'lots', { erreur: msg });
  if (!nom || !nom.trim() || !prenom || !prenom.trim()) return retourErreur('Nom et prénom du nouveau propriétaire sont obligatoires.');
  if (mail) {
    const existe = db.prepare("SELECT id FROM users WHERE email = ? AND statut = 'actif'").get(mail);
    if (existe) return retourErreur('Un compte actif existe déjà avec cet email.');
  }
  const ancien = lot.user_id ? db.prepare('SELECT * FROM users WHERE id = ?').get(lot.user_id) : null;
  let nouveauId;
  db.transaction(() => {
    const info = db.prepare(
      'INSERT INTO users (email, password_hash, nom, prenom, telephone, role, statut) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(mail || null, crypto.randomBytes(24).toString('hex'), nom.trim(), prenom.trim(), (telephone || '').trim(), 'resident', 'actif');
    nouveauId = info.lastInsertRowid;
    db.prepare('UPDATE lots SET user_id = ? WHERE id = ?').run(nouveauId, lot.id);
    for (const lu of db.prepare("SELECT * FROM lot_units WHERE lot_id = ? AND statut = 'accepte'").all(lot.id)) {
      if (ancien) db.prepare("DELETE FROM unit_residents WHERE user_id = ? AND unit_id = ? AND qualite = 'proprietaire'").run(ancien.id, lu.unit_id);
      db.prepare("INSERT OR IGNORE INTO unit_residents (unit_id, user_id, qualite) VALUES (?, ?, 'proprietaire')").run(lu.unit_id, nouveauId);
    }
    if (ancien) {
      const nbLots = db.prepare('SELECT COUNT(*) AS n FROM lots WHERE user_id = ?').get(ancien.id).n;
      const nbUnites = db.prepare('SELECT COUNT(*) AS n FROM unit_residents WHERE user_id = ?').get(ancien.id).n;
      const nbDemandes = db.prepare("SELECT COUNT(*) AS n FROM rattachements WHERE user_id = ? AND statut IN ('en_attente','accepte')").get(ancien.id).n;
      if (nbLots === 0 && nbUnites === 0 && nbDemandes === 0) {
        db.prepare("UPDATE users SET statut = 'desactive', conseil_syndical = 0 WHERE id = ?").run(ancien.id);
        db.prepare('DELETE FROM sessions WHERE user_id = ?').run(ancien.id);
      }
    }
    logEvent(db, lot.id, 'rachat', req.user.id,
      `Rachat du lot ${lot.numero} : « ${ancien ? `${ancien.prenom} ${ancien.nom}` : 'sans propriétaire'} » → « ${prenom.trim()} ${nom.trim()} »`);
  })();
  if (ancien) notifierUser(ancien.id, null, 'rachat', `Le lot ${lot.numero} a été cédé à ${prenom.trim()} ${nom.trim()}.`);
  notifierUser(nouveauId, null, 'rachat', `Vous êtes maintenant propriétaire du lot ${lot.numero}.`);
  notifierCS('rachat', `Rachat du lot ${lot.numero} : nouveau propriétaire ${prenom.trim()} ${nom.trim()} (par ${req.user.prenom} ${req.user.nom}).`, null, req.user.id);
  if (mail) envoyerMailResetAvecLimite(db.prepare('SELECT * FROM users WHERE id = ?').get(nouveauId));
  synchroniserAliasCS();
  retour(req, res, 'lots', { message: `Lot ${lot.numero} cédé à ${prenom.trim()} ${nom.trim()}.` });
});

// Création d'un lot : admin seul (spec 35 révisée), modale de confirmation.
router.post('/lots/creer', (req, res) => {
  if (!isGestionnaire(req.user)) return interdit(req, res, 'Action réservée au conseil syndical.');
  if (!isAdmin(req.user)) return interdit(req, res, 'La création de lots est réservée à l\'administrateur.');
  const db = getDb();
  const numero = Number(req.body.numero);
  const designation = (req.body.designation || '').trim();
  const typeLot = (req.body.type_lot || '').trim();
  const tantiemes = Number(req.body.tantiemes || 0);
  if (!Number.isInteger(numero) || numero <= 0) return retour(req, res, 'lots', { erreur: 'Le numéro de lot doit être un entier positif.' });
  if (!Number.isInteger(tantiemes) || tantiemes < 0) return retour(req, res, 'lots', { erreur: 'Les tantièmes doivent être un nombre entier positif.' });
  const existe = db.prepare('SELECT id FROM lots WHERE numero = ?').get(numero);
  if (existe) return retour(req, res, 'lots', { erreur: `Le lot ${numero} existe déjà.` });
  const info = db.prepare('INSERT INTO lots (numero, designation, type_lot, tantiemes, proprietaire_brut) VALUES (?, ?, ?, ?, ?)')
    .run(numero, designation, typeLot, tantiemes, designation);
  logEvent(db, info.lastInsertRowid, 'creation', req.user.id, `Lot ${numero} créé (${designation || typeLot || 'sans désignation'}, ${tantiemes} tantièmes)`);
  retour(req, res, 'lots', { message: `Lot ${numero} créé.` });
});

// Suppression d'un lot : admin seul, uniquement si le lot est vide (sans
// propriétaire, sans unité rattachée, sans demande en attente).
router.post('/lot/:id/supprimer', (req, res) => {
  if (!isGestionnaire(req.user)) return interdit(req, res, 'Action réservée au conseil syndical.');
  if (!isAdmin(req.user)) return interdit(req, res, 'La suppression de lots est réservée à l\'administrateur.');
  const db = getDb();
  const lot = db.prepare('SELECT * FROM lots WHERE id = ?').get(Number(req.params.id));
  if (!lot) return retour(req, res, 'lots', {});
  if (lot.user_id) return retour(req, res, 'lots', { erreur: `Le lot ${lot.numero} a un propriétaire : détachez-le d'abord (rachat ou retrait du propriétaire).` });
  const nbUnites = db.prepare('SELECT COUNT(*) AS n FROM lot_units WHERE lot_id = ?').get(lot.id).n;
  if (nbUnites > 0) return retour(req, res, 'lots', { erreur: `Le lot ${lot.numero} a des unités rattachées : retirez-les d'abord.` });
  db.prepare('DELETE FROM lot_events WHERE lot_id = ?').run(lot.id);
  db.prepare('DELETE FROM lots WHERE id = ?').run(lot.id);
  retour(req, res, 'lots', { message: `Lot ${lot.numero} supprimé.` });
});

// Validation (acceptation/refus) d'une demande d'ajout d'une unité à un lot (CS + admin).
router.post('/lot/:id/unites/:luId/valider', (req, res) => {
  if (!isGestionnaire(req.user)) return interdit(req, res, 'Action réservée au conseil syndical.');
  if (!isAdmin(req.user)) return interdit(req, res, 'La validation d\'ajout d\'unité est réservée à l\'administrateur.');
  const db = getDb();
  const lu = db.prepare(
    `SELECT lu.*, l.user_id AS lot_user_id, l.numero AS lot_numero, un.label AS unite_label
     FROM lot_units lu JOIN lots l ON l.id = lu.lot_id JOIN units un ON un.id = lu.unit_id
     WHERE lu.id = ? AND lu.lot_id = ?`
  ).get(Number(req.params.luId), Number(req.params.id));
  if (!lu || lu.statut !== 'en_attente') return retour(req, res, 'lots', {});
  const action = req.body.action === 'refuser' ? 'refuse' : 'accepte';
  db.prepare('UPDATE lot_units SET statut = ?, valide_par = ?, valide_at = datetime(\'now\') WHERE id = ?').run(action, req.user.id, lu.id);
  if (action === 'accepte' && lu.lot_user_id) {
    db.prepare("INSERT OR IGNORE INTO unit_residents (unit_id, user_id, qualite) VALUES (?, ?, 'proprietaire')").run(lu.unit_id, lu.lot_user_id);
  }
  logEvent(db, lu.lot_id, 'unite', req.user.id, `Unité « ${lu.unite_label} » ${action === 'accepte' ? 'ajoutée au' : 'refusée pour le'} lot ${lu.lot_numero}`);
  if (lu.demande_par) {
    notifierUser(lu.demande_par, null, 'lot', `Votre demande d'ajout de « ${lu.unite_label} » au lot ${lu.lot_numero} a été ${action === 'accepte' ? 'acceptée' : 'refusée'}.`);
  }
  notifierCS('lot', `Demande d'ajout de « ${lu.unite_label} » au lot ${lu.lot_numero} ${action === 'accepte' ? 'acceptée' : 'refusée'} par ${req.user.prenom} ${req.user.nom}.`, null, req.user.id);
  retour(req, res, 'lots', { message: `Demande ${action === 'accepte' ? 'acceptée' : 'refusée'}.` });
});

// Rattachement direct d'une unité libre à un lot (CS + admin, modale de
// confirmation) : lien créé en 'accepte' d'office, sans demande en attente.
router.post('/lot/:id/unites/ajouter', (req, res) => {
  if (!isGestionnaire(req.user)) return interdit(req, res, 'Action réservée au conseil syndical.');
  if (!isAdmin(req.user)) return interdit(req, res, 'Le rattachement d\'une unité à un lot est réservé à l\'administrateur.');
  const db = getDb();
  const lot = db.prepare('SELECT * FROM lots WHERE id = ?').get(Number(req.params.id));
  if (!lot) return retour(req, res, 'lots', {});
  const unitId = Number(req.body.unit_id);
  const unite = db.prepare('SELECT * FROM units WHERE id = ?').get(unitId);
  if (!unite) return retour(req, res, 'lots', { erreur: 'Unité introuvable.' });
  const deja = db.prepare("SELECT COUNT(*) AS n FROM lot_units WHERE unit_id = ? AND statut IN ('en_attente','accepte')").get(unitId).n;
  if (deja > 0) return retour(req, res, 'lots', { erreur: `« ${unite.label} » appartient déjà à un lot.` });
  db.prepare("INSERT INTO lot_units (lot_id, unit_id, statut, valide_par, valide_at) VALUES (?, ?, 'accepte', ?, datetime('now'))")
    .run(lot.id, unitId, req.user.id);
  if (lot.user_id) {
    db.prepare("INSERT OR IGNORE INTO unit_residents (unit_id, user_id, qualite) VALUES (?, ?, 'proprietaire')").run(unitId, lot.user_id);
  }
  logEvent(db, lot.id, 'unite', req.user.id, `Unité « ${unite.label} » rattachée directement au lot ${lot.numero}`);
  if (lot.user_id) {
    const proprio = db.prepare('SELECT prenom, nom FROM users WHERE id = ?').get(lot.user_id);
    notifierUser(lot.user_id, null, 'lot', `L'unité « ${unite.label} » a été rattachée à votre lot ${lot.numero} par ${req.user.prenom} ${req.user.nom}.`);
    notifierCS('lot', `Unité « ${unite.label} » rattachée au lot ${lot.numero} (propriétaire ${proprio.prenom} ${proprio.nom}) par ${req.user.prenom} ${req.user.nom}.`, null, req.user.id);
  }
  retour(req, res, 'lots', { message: `« ${unite.label} » rattachée au lot ${lot.numero}.` });
});

// Retrait d'une unité d'un lot (CS + admin), modale de confirmation.
router.post('/lot/:id/unites/:luId/retirer', (req, res) => {
  if (!isGestionnaire(req.user)) return interdit(req, res, 'Action réservée au conseil syndical.');
  if (!isAdmin(req.user)) return interdit(req, res, 'Le retrait d\'une unité d\'un lot est réservé à l\'administrateur.');
  const db = getDb();
  const lu = db.prepare(
    `SELECT lu.*, l.user_id AS lot_user_id, l.numero AS lot_numero, un.label AS unite_label
     FROM lot_units lu JOIN lots l ON l.id = lu.lot_id JOIN units un ON un.id = lu.unit_id
     WHERE lu.id = ? AND lu.lot_id = ?`
  ).get(Number(req.params.luId), Number(req.params.id));
  if (!lu) return retour(req, res, 'lots', {});
  if (lu.statut === 'accepte' && lu.lot_user_id) {
    db.prepare("DELETE FROM unit_residents WHERE unit_id = ? AND user_id = ? AND qualite = 'proprietaire'").run(lu.unit_id, lu.lot_user_id);
  }
  db.prepare('DELETE FROM lot_units WHERE id = ?').run(lu.id);
  logEvent(db, lu.lot_id, 'unite', req.user.id, `Unité « ${lu.unite_label} » retirée du lot ${lu.lot_numero}`);
  retour(req, res, 'lots', { message: `Unité « ${lu.unite_label} » retirée du lot ${lu.lot_numero}.` });
});

// Retrait du propriétaire d'un lot (CS + admin), modale de confirmation.
router.post('/lot/:id/proprietaire/retirer', (req, res) => {
  if (!isGestionnaire(req.user)) return interdit(req, res, 'Action réservée au conseil syndical.');
  if (!isAdmin(req.user)) return interdit(req, res, 'Le retrait du propriétaire d\'un lot est réservé à l\'administrateur.');
  const db = getDb();
  const lot = db.prepare(
    `SELECT l.*, u.id AS proprio_id, u.prenom AS proprio_prenom, u.nom AS proprio_nom
     FROM lots l LEFT JOIN users u ON u.id = l.user_id WHERE l.id = ?`
  ).get(Number(req.params.id));
  if (!lot) return retour(req, res, 'lots', {});
  if (!lot.proprio_id) return retour(req, res, 'lots', { erreur: `Le lot ${lot.numero} n'a pas de propriétaire.` });
  db.transaction(() => {
    for (const lu of db.prepare("SELECT * FROM lot_units WHERE lot_id = ? AND statut = 'accepte'").all(lot.id)) {
      db.prepare("DELETE FROM unit_residents WHERE unit_id = ? AND user_id = ? AND qualite = 'proprietaire'").run(lu.unit_id, lot.proprio_id);
    }
    db.prepare('UPDATE lots SET user_id = NULL WHERE id = ?').run(lot.id);
    logEvent(db, lot.id, 'proprietaire', req.user.id, `Propriétaire « ${lot.proprio_prenom} ${lot.proprio_nom} » retiré du lot ${lot.numero}`);
  })();
  notifierUser(lot.proprio_id, null, 'lot', `Vous n'êtes plus propriétaire du lot ${lot.numero}.`);
  retour(req, res, 'lots', { message: `Propriétaire retiré du lot ${lot.numero}.` });
});

// --- Forçage / suppression de rattachements (CS + admin, modale de confirmation) ---

// Forcer un rattachement locataire -> unite (CS + admin, modale de confirmation).
// Un rattachement proprietaire -> lot se fait uniquement par le rachat.
router.post('/rattachement/forcer', (req, res) => {
  if (!isGestionnaire(req.user)) return interdit(req, res, 'Action réservée au conseil syndical.');
  const db = getDb();
  const vue = req.body.vue === 'lots' ? 'lots' : 'unites';
  const mode = req.body.mode;
  const userId = Number(req.body.user_id);
  const user = db.prepare('SELECT * FROM users WHERE id = ? AND statut = \'actif\'').get(userId);
  if (!user) return retour(req, res, vue, { erreur: 'Compte introuvable.' });
  if (mode === 'locataire_unite') {
    const unitId = Number(req.body.unit_id);
    const unite = db.prepare('SELECT * FROM units WHERE id = ?').get(unitId);
    if (!unite) return retour(req, res, vue, { erreur: 'Unité introuvable.' });
    const exist = db.prepare('SELECT id FROM rattachements WHERE unit_id = ? AND user_id = ?').get(unitId, userId);
    if (exist) {
      db.prepare("UPDATE rattachements SET statut = 'accepte', valide_par = ?, valide_at = datetime('now') WHERE id = ?").run(req.user.id, exist.id);
    } else {
      db.prepare("INSERT INTO rattachements (unit_id, user_id, qualite, statut, valide_par, valide_at) VALUES (?, ?, 'locataire', 'accepte', ?, datetime('now'))")
        .run(unitId, userId, req.user.id);
    }
    db.prepare("INSERT OR IGNORE INTO unit_residents (unit_id, user_id, qualite) VALUES (?, ?, 'locataire')").run(unitId, userId);
    notifierUser(userId, null, 'rattachement', `Votre rattachement à « ${unite.label} » (locataire) a été forcé par ${req.user.prenom} ${req.user.nom}.`);
    notifierCS('rattachement', `Rattachement forcé : ${user.prenom} ${user.nom} → « ${unite.label} » (locataire) par ${req.user.prenom} ${req.user.nom}.`, null, req.user.id);
    return retour(req, res, 'unites', { message: `${user.prenom} ${user.nom} rattaché à « ${unite.label} » (locataire).` });
  }
  // Un rattachement propriétaire → lot ne se force pas ici : c'est le rachat
  // (POST /lot/:id/rachat, onglet Lots, avec modale de confirmation).
  return retour(req, res, vue, { erreur: 'Mode inconnu.' });
});

// Supprimer un rattachement accepté (locataire d'une unité) : CS + admin, modale.
router.post('/rattachement/:id/detacher', (req, res) => {
  if (!isGestionnaire(req.user)) return interdit(req, res, 'Action réservée au conseil syndical.');
  const db = getDb();
  const r = db.prepare(
    `SELECT r.*, un.label AS unite_label, usr.prenom AS user_prenom, usr.nom AS user_nom
     FROM rattachements r JOIN units un ON un.id = r.unit_id JOIN users usr ON usr.id = r.user_id
     WHERE r.id = ?`
  ).get(Number(req.params.id));
  if (!r || r.statut !== 'accepte') return retour(req, res, 'unites', {});
  db.prepare('DELETE FROM unit_residents WHERE unit_id = ? AND user_id = ?').run(r.unit_id, r.user_id);
  db.prepare("UPDATE rattachements SET statut = 'refuse' WHERE id = ?").run(r.id);
  notifierUser(r.user_id, null, 'rattachement', `Votre rattachement à « ${r.unite_label} » a été retiré par ${req.user.prenom} ${req.user.nom}.`);
  notifierCS('rattachement', `Rattachement retiré : ${r.user_prenom} ${r.user_nom} n'est plus rattaché à « ${r.unite_label} » (par ${req.user.prenom} ${req.user.nom}).`, null, req.user.id);
  retour(req, res, 'unites', { message: `Rattachement de ${r.user_prenom} ${r.user_nom} à « ${r.unite_label} » supprimé.` });
});

module.exports = router;
