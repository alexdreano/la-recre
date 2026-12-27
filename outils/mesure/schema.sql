-- Une ligne par événement : début, fin ou abandon d'une partie, erreur d'affichage. Rien qui désigne un joueur.
CREATE TABLE IF NOT EXISTS parties (
  quand INTEGER NOT NULL,           -- secondes depuis 1970
  jeu TEXT NOT NULL,                -- nom du dossier
  type TEXT NOT NULL,               -- debut, fin, quitte, erreur
  choix TEXT NOT NULL DEFAULT '',   -- circuit, morceau, niveau, thème…
  score REAL, duree INTEGER, gagne INTEGER,
  pays TEXT NOT NULL DEFAULT '', tactile INTEGER NOT NULL DEFAULT 0, debout INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS parties_quand ON parties (quand);
