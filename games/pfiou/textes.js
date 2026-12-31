// « Pfiou » : tout ce qui se lit. Les règles, et la liste de ce qu'on peut recevoir, sont dans outils/scene-test/pfiou/src/regles.rs.
export const MONDES = [{ id: 'foret', nom: 'La forêt' }, { id: 'grotte', nom: 'La grotte' }, { id: 'neige', nom: 'La montagne' }, { id: 'ciel', nom: 'Les nuages' }], TROC = 6; // TROC : ce que demande le hibou marchand, en pas
/* Un cadeau change une façon de jouer, et se dit en pas : 1 de flamme = 1 pas. « f » : la famille */
export const FAMILLES = { voir: 'Voir', bouger: 'Bouger', garde: 'Protéger', flamme: 'Flamme', chance: 'Chance' };
export const CADEAUX = {
  lunettes: { f: 'voir', nom: 'Grosses lunettes', dit: 'Tu vois deux cases plus loin dans la brume' },
  carte: { f: 'voir', nom: 'Carte au trésor', dit: "La brume s'ouvre sur les lampions, les feux et les coffres" },
  miroir: { f: 'voir', nom: 'Miroir de lune', dit: 'Chaque lampion allumé chasse la brume très loin autour de lui' },
  plume: { f: 'bouger', nom: 'Plume', dit: 'Tu sautes par-dessus les rochers et les arbres' },
  nuage: { f: 'bouger', nom: 'Nuage de poche', dit: "Tu flottes au-dessus de l'eau et des trous" },
  pelote: { f: 'bouger', nom: 'Pelote de laine', dit: 'Repasser là où tu as déjà marché est gratuit' },
  lieues: { f: 'bouger', nom: 'Bottes de sept lieues', dit: 'En ligne droite, un pas sur trois est gratuit' },
  coussin: { f: 'bouger', nom: 'Coussin', dit: 'Attendre est gratuit : laisse passer les dangers' },
  bottes: { f: 'bouger', nom: 'Bottes de pluie', dit: 'Flaques et neige : un pas normal, au lieu de deux' },
  patins: { f: 'bouger', nom: 'Patins', dit: 'Glisser sur la glace est gratuit' },
  ressorts: { f: 'bouger', nom: 'Ressorts', dit: 'Rebondir sur un champignon est gratuit' },
  cape: { f: 'garde', nom: 'Cape de mousse', dit: 'Le vent ne te fait plus rien' },
  parapluie: { f: 'garde', nom: 'Parapluie', dit: 'La pluie et les gouttes ne te font plus rien' },
  moulin: { f: 'garde', nom: 'Moulin à vent', dit: "Le vent devient ton ami : s'il te touche, 4 pas gratuits" },
  grelot: { f: 'garde', nom: 'Grelot', dit: "Les papillons deviennent tes amis : chacun t'offre 2 pas" },
  confiture: { f: 'garde', nom: 'Confiture de mûres', dit: "Les ronces ne piquent plus : chacune t'offre 3 pas" },
  bougie: { f: 'flamme', nom: 'Bougie de miel', dit: 'Ta flamme devient plus grande : 4 pas de plus' },
  allumettes: { f: 'flamme', nom: 'Allumettes', dit: "Chaque lampion allumé t'offre 2 pas de plus" },
  gouter: { f: 'flamme', nom: 'Goûter', dit: '3 pas offerts au début de chaque clairière' },
  buche: { f: 'flamme', nom: 'Grosse bûche', dit: 'Un feu de camp remplit ta flamme en entier' },
  soufflet: { f: 'flamme', nom: 'Soufflet', dit: 'Les feux de camp te réchauffent de loin, à deux cases' },
  luciole: { f: 'flamme', nom: 'Luciole amie', dit: 'Elle allume pour toi les lampions à deux cases' },
  guirlande: { f: 'flamme', nom: 'Guirlande', dit: 'Allume les trois lampions : 6 pas offerts' },
  bocal: { f: 'flamme', nom: 'Bocal à lueurs', dit: 'Il garde la flamme en trop : 8 pas en réserve' },
  veilleuse: { f: 'flamme', nom: 'Veilleuse', dit: 'Quand ta flamme est toute petite, un pas sur deux est gratuit' },
  secours: { f: 'chance', nom: 'Braise de secours', dit: "Ta flamme s'éteint ? Elle repart, une fois !" },
  trefle: { f: 'chance', nom: 'Trèfle', dit: 'Un cadeau de plus à choisir à chaque fois' },
};
/* Les animaux, chacun son pouvoir */
export const POUVOIRS = {
  renard: { nom: 'Renard', dit: 'Il flaire les lampions, les feux et les coffres sous la brume' },
  raton: { nom: 'Raton laveur', dit: 'Il a toujours un cadeau dans son sac au départ' },
  lapin: { nom: 'Lapin', dit: 'Ses 3 premiers pas sont gratuits dans chaque clairière' },
  panda: { nom: 'Panda', dit: 'Sa flamme est plus grande : 5 pas de plus' },
  chat: { nom: 'Chat', dit: 'Les 2 premiers chocs de chaque clairière ne lui font rien' },
  loutre: { nom: 'Loutre', dit: "Elle nage, et l'eau ne la gêne jamais" },
  ecureuil: { nom: 'Écureuil', dit: 'Il saute par-dessus les rochers et les arbres, pour 2 pas' },
  herisson: { nom: 'Hérisson', dit: 'Les ronces et les papillons lui offrent 3 pas' },
  souris: { nom: 'Souris', dit: 'Le vent passe au-dessus, et chaque feu lui offre 3 pas de plus' },
};
/* Les gardiens, un au bout de chaque monde */
export const GARDIENS = [
  { nom: 'Le grand hibou', dit: 'Quand il ouvre les yeux, ne bouge plus !' },
  { nom: "L'ours endormi", dit: "Il t'attire en inspirant et te repousse en soufflant." },
  { nom: 'Le mammouth', dit: 'Laisse passer ses boules de neige.' },
  { nom: 'La baleine des nuages', dit: 'Avance vers la vague pour sauter par-dessus !' },
];
export const MISSIONS = { poussin: 'Ramène le poussin perdu dans son nid', etoile: "Attrape l'étoile filante", noir: 'Suis les lueurs dans le noir' };
// ce qui attend derrière une arche
export const VERS = { feu: 'Des feux de camp', coffre: 'Un coffre', hibou: 'Le hibou marchand', calme: 'Une clairière calme', poussin: 'Un poussin perdu', etoile: 'Une étoile filante', noir: 'Dans le noir' };
