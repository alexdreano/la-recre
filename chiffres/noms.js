// Ce que la page des chiffres sait de chaque jeu, par nom de dossier. Un jeu absent d'ici s'affiche quand même, sans ces précisions.
// unite : ce que mesure le score ; mieux: 'bas' quand le plus petit gagne ; choix : les réglages connus, par groupe (les autres ne sont pas montrés).
const liste = (...l) => Object.fromEntries(l.map(x => [x, x]));
export const JEUX = {
  toctoc: { unite: 'habitants', choix: { 'Îles': liste('Les Prés', 'Le Lagon', "L'Automne", 'La Neige') } },
  chut: { unite: 'biscuits' }, ouf: { unite: 'sauvetages' }, tofu: { unite: 'temps' }, badaboum: { unite: 'mètres' }, splatch: { unite: 'mondes' },
  paf: { unite: 'jeux', choix: { Niveaux: liste('Facile', 'Moyen', 'Difficile') } },
  'paf-leger': { unite: 'jeux', choix: { Niveaux: liste('Facile', 'Moyen', 'Difficile') } },
  'paf-rust': { unite: 'jeux', choix: { Niveaux: liste('Facile', 'Moyen', 'Difficile') } },
  scritch: { choix: { Supports: liste('Papier', 'Carton', 'Toile', 'Tableau noir', 'Vitre embuée', 'Galet') } },
  cling: { unite: 'étoiles', choix: { Lieux: liste('La chambre', 'La cuisine', "L'atelier", 'Le jardin', 'Bac libre'), 'Difficulté': liste('Facile', 'Moyen', 'Difficile') } },
  psst: { unite: 'énigmes' },
  dring: { unite: 'clients ravis', choix: { Boutiques: { village: 'Le village', port: 'Le port', montagne: 'La montagne', marche: 'Le marché de nuit' } } },
  fonce: { unite: 'mètres', choix: { Départs: liste('Le marché', 'Le port', 'Les vignes', 'Le village sous la neige', 'La fête de nuit') } },
  ouste: { unite: 'Ronchons calmés', choix: { Difficulté: { tranquille: 'Tranquille', normal: 'Normal', corse: 'Corsé' } } },
  dodo: { unite: 'bébés endormis' },
  but: { unite: 'points', choix: { Modes: { coupe: 'La coupe', defis: 'Les défis' } } },
  clac: { unite: 'victoires', choix: { Joueurs: { biscotte: 'Biscotte', cacahuete: 'Cacahuète', nougat: 'Nougat', tartine: 'Tartine', flocon: 'Flocon', reglisse: 'Réglisse', roupille: 'Roupille', paprika: 'Paprika', filou: 'Maître Filou', coupe: 'La Grande Coupe' } } },
  boing: { unite: 'étoiles', choix: { Parcours: { potager: 'Le potager', gouter: 'Le goûter', etoiles: 'Les étoiles' } } },
  houla: { unite: 'étoiles', choix: { Plateaux: { clairiere: 'La clairière', plage: 'La plage', potager: 'Le potager', neige: 'La neige', lanternes: 'Les lanternes', desert: 'Le désert', automne: 'Le bois d\'automne', etoiles: 'Les étoiles' } } },
  pfiou: { unite: 'clairières', choix: { Mondes: { foret: 'La forêt', grotte: 'La grotte', neige: 'La montagne', ciel: 'Les nuages' } } },
  bim: { unite: 'victoires', choix: { Adversaire: { deux: 'À deux', ...liste('Facile', 'Moyen', 'Difficile') } } },
  hop: { unite: 'étoiles', choix: { Mondes: liste('La clairière', 'Le grand vent', 'Le lac gelé', 'La grotte', 'La fête') } },
  vroum: { unite: 'temps', mieux: 'bas', choix: { Circuits: liste('Prairie', 'Lagon', 'Banquise', 'Cosmos', 'Ville'), Vitesses: liste('Doux', 'Rapide', 'Turbo') } },
  tralala: { choix: { Morceaux: { ode: 'Hymne à la joie', cancan: 'Cancan', roi: 'Le roi de la montagne', lune: 'Au clair de la lune', huit: 'Grand Huit' } } },
  froufrou: { unite: 'étoiles', choix: { Personnages: { femme: 'Femme', homme: 'Homme' }, 'Thèmes': liste("Hiver enneigé", "Printemps en fleurs", "Été à la plage", "Balade d'automne", "Nuit d'Halloween", "Grande soirée chic", "Saint-Valentin", "Noël magique", "Carnaval", "Fête d'anniversaire", "Rue manga", "Pop star", "Royaume des sirènes", "Conte de fées", "Balade à Paris", "Automne au Japon", "Fiesta au Mexique", "Ballet à l'opéra", "Petite cheffe pâtissière", "Voyage dans l'espace", "Pirates", "Super-héroïne", "Années 80 disco", "Égypte antique", "Bal royal", "Monde des bonbons") } }
};
