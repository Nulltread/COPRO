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

## Page « Unités » (`/admin/unites`)

- Réservée au **CS et à l'admin** : lien « Unités » dans la barre de navigation (desktop et menu mobile), avec un **badge du nombre de demandes de rattachement en attente**.
- Affiche **toutes les unités** (villas, garages, parties communes) avec les **comptes rattachés** (occupants, qualité), ainsi que les **demandes de rattachement en attente** avec boutons Accepter / Refuser (voir `rattachements.md`).
