# Unités : villas, garages, parties communes

L'unité d'œuvre est la **villa, le garage ou les parties communes**.

- **61 villas et 61 garages**, numérotés simplement de **1 à 61** (villas 1 à 61, garages 1 à 61).
- Les **parties communes** forment une unité à part, rattachée **par défaut uniquement au conseil syndical**.
- Le **référentiel des unités est en dur** (non administrable : aucune création, modification ou suppression d'unité dans l'application).
- **Une unité appartient à au plus un lot** (voir `35-lots.md`) : les propriétaires sont liés aux unités via leur lot, les locataires directement (voir `rattachements.md`).
- Un **ticket est rattaché à une ou plusieurs unités** (pavillons imbriqués), **jamais à une personne**.
- Un résident peut être rattaché à **plusieurs villas/garages** (multi-unités).
- Une unité peut avoir un **propriétaire** (via le lot auquel elle appartient — voir `35-lots.md`) **et un locataire** (rattachement direct, voir `rattachements.md`) : les deux sont notifiés et peuvent agir.
- Les **tantièmes** sont un attribut du **lot**, pas de l'unité — voir `tantiemes.md` et `35-lots.md`.

## Page « Occupation » (`/admin/occupation`)

- Réservée au **CS et à l'admin** : lien « Occupation » dans la barre de navigation (desktop et menu mobile), avec un **badge du nombre de demandes de rattachement en attente**.
- **Deux onglets segmentés** (pleine largeur en mobile) : **Unités** et **Lots** (voir `35-lots.md`). Les liens entre entités sont des **chips cliquables** (lot ↔ unités ↔ occupants/propriétaire) avec **ancres nommées réciproques** (`#lot-<id>` / `#unite-<id>`) : cliquer sur un lot depuis une unité bascule sur l'onglet Lots en surlignant ce lot, et inversement.
- Onglet **Unités** : toutes les unités (villas, garages, parties communes) avec leur lot, leurs **occupants cliquables** (fiche compte en lecture seule — éditable si c'est le compte de l'utilisateur connecté), les **demandes de rattachement en attente** (boutons Accepter / Refuser, voir `rattachements.md`), et les actions **forcer / supprimer un rattachement locataire→unité** (CS + admin, modale de confirmation).
- Onglet **Lots** : voir `35-lots.md` (lots, propriétaires cliquables, unités, demandes d'ajout). **Toutes les mutations sur les unités et les lots (ajouter/retirer une unité, valider une demande d'ajout, rachat, retirer le propriétaire, créer/modifier/supprimer un lot) sont réservées à l'admin seul**, avec modale de confirmation ; le CS a un accès **lecture seule** à la page.
- Champ de **recherche à la volée** dans chaque onglet.
