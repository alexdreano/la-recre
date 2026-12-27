-- Une ligne par événement. Rien qui désigne un joueur.
CREATE TABLE IF NOT EXISTS parties (
  quand INTEGER NOT NULL,           -- secondes depuis 1970
  jeu TEXT NOT NULL,                -- nom du dossier
  type TEXT NOT NULL,               -- ouvert, pret (chargé), debut, fin, quitte, erreur
  choix TEXT NOT NULL DEFAULT '',   -- circuit, morceau, niveau, thème…
  score REAL, duree INTEGER, gagne INTEGER,
  pays TEXT NOT NULL DEFAULT '', tactile INTEGER NOT NULL DEFAULT 0, debout INTEGER NOT NULL DEFAULT 0,
  rang INTEGER,                     -- 1 pour la première partie depuis l'ouverture de la page, puis 2, 3…
  attente REAL,                     -- secondes de chargement
  ips INTEGER                       -- images par seconde pendant la partie
);
CREATE INDEX IF NOT EXISTS parties_quand ON parties (quand);
