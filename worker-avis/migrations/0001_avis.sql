-- Avis (notes et commentaires) sur les recettes du catalogue Zéro Chichi.
-- statut : publie | en_attente (retenu par le tri automatique) | masque (3 signalements) | refuse
CREATE TABLE avis (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recette TEXT NOT NULL,
  appareil TEXT NOT NULL,
  note INTEGER NOT NULL CHECK (note BETWEEN 1 AND 5),
  pseudo TEXT NOT NULL DEFAULT '',
  texte TEXT NOT NULL DEFAULT '',
  statut TEXT NOT NULL DEFAULT 'publie',
  motif TEXT NOT NULL DEFAULT '',
  mot TEXT NOT NULL DEFAULT '',
  signalements INTEGER NOT NULL DEFAULT 0,
  utile INTEGER NOT NULL DEFAULT 0,
  cree TEXT NOT NULL,
  modifie TEXT NOT NULL,
  UNIQUE (recette, appareil)
);
CREATE INDEX avis_statut ON avis (statut, signalements);

-- Votes d'un appareil : « u » = utile, « s » = signalement (un seul de chaque par avis).
CREATE TABLE votes (
  avis INTEGER NOT NULL,
  appareil TEXT NOT NULL,
  type TEXT NOT NULL,
  PRIMARY KEY (avis, appareil, type)
);
CREATE INDEX votes_appareil ON votes (appareil);

-- Envois récents par adresse (empreinte, jamais l'adresse elle-même), pour freiner les abus.
CREATE TABLE envois (cle TEXT NOT NULL, t INTEGER NOT NULL);
CREATE INDEX envois_cle ON envois (cle, t);
CREATE INDEX envois_t ON envois (t);

-- Moyennes de toutes les recettes, recalculées à chaque changement (lues d'un coup par l'app).
CREATE TABLE resume (cle TEXT PRIMARY KEY, json TEXT NOT NULL);
