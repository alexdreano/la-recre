// « Clac » : les cartes, les familles et les joueurs à battre. Aucun affichage ici : regles.js et equilibre.mjs s'en servent dans Node.

/* ── Les quatre familles : deux animaux différents de la même famille donnent un petit bonus à toute l'équipe, quatre un grand ── */
export const FAMILLES = {
  foret: { nom: 'Forêt', dit: 'plus d’énergie', c: '#4fae4a', f: '#1f5a34', k: [.15, .38] },
  eau: { nom: 'Eau', dit: 'reprend des forces', c: '#2f9fe0', f: '#164a86', k: [.014, .034] }, // part d'énergie rendue chaque seconde
  ferme: { nom: 'Ferme', dit: 'joue plus vite', c: '#f2a01e', f: '#8a4a10', k: [.16, .4] },
  soleil: { nom: 'Soleil', dit: 'plus de force', c: '#ef5f4c', f: '#8a2434', k: [.15, .38] },
};
export const PALIERS = [2, 4];
/* ── Les quatre rôles ── ce que fait surtout la carte ; se lit sur la carte et au-dessus de la figurine, ne change rien aux règles */
export const ROLES = {
  attaque: { nom: 'Attaque', dit: 'tape fort', c: '#ff9a78' },
  defense: { nom: 'Défense', dit: 'encaisse les coups', c: '#8fd2ff' },
  soutien: { nom: 'Soutien', dit: 'aide ses amis', c: '#a5ec8c' },
  blocage: { nom: 'Blocage', dit: 'gêne ceux d’en face', c: '#dcb4ff' },
};

/* ── Les cartes ── fam famille, role (ROLES), pl place conseillée (0 devant, 1 derrière), pv énergie, f force, cad secondes entre deux coups, n coups avant le pouvoir (0 : toujours actif) ;
   p : pouvoir (voir POUVOIRS dans regles.js) et k ses réglages ; tir : ce qu'il lance, s'il ne va pas au contact */
export const CARTES = {
  ecureuil: { nom: 'Écureuil', fam: 'foret', role: 'attaque', pl: 1, pv: 65, f: 12, cad: 1.25, n: 3, p: 'pluie', k: [1.05], tir: 'noisette', dit: 'Lance des noisettes sur toute la ligne de devant.' },
  herisson: { nom: 'Hérisson', fam: 'foret', role: 'defense', pl: 0, pv: 118, f: 9, cad: 1.5, n: 0, p: 'epines', k: [.62], dit: 'Qui le touche de près se pique !' },
  grenouille: { nom: 'Grenouille', fam: 'eau', role: 'attaque', pl: 1, pv: 68, f: 13, cad: 1.2, n: 3, p: 'rebond', k: [1.15, 3], tir: 'bulle', dit: 'Touche trois adversaires à la suite.' },
  canard: { nom: 'Canard', fam: 'eau', role: 'soutien', pl: 1, pv: 70, f: 11, cad: 1.3, n: 2, p: 'soin', k: [36], tir: 'bulle', dit: 'Redonne de l’énergie à l’ami le plus fatigué.' },
  lapin: { nom: 'Lapin', fam: 'ferme', role: 'attaque', pl: 0, pv: 88, f: 11.5, cad: 1.15, n: 3, p: 'serie', k: [1.0, 3], dit: 'Tape trois fois de suite.' },
  singe: { nom: 'Singe', fam: 'soleil', role: 'blocage', pl: 1, pv: 70, f: 13, cad: 1.3, n: 3, p: 'peau', k: [1.3, 1.4], tir: 'banane', dit: 'Peau de banane : l’autre glisse et perd son tour.' },

  souris: { nom: 'Souris', fam: 'ferme', role: 'blocage', pl: 1, pv: 58, f: 11, cad: 1.05, n: 3, p: 'chipe', k: [.2], tir: 'miette', dit: 'Chipe de la force au plus costaud.' },
  tortue: { nom: 'Tortue', fam: 'eau', role: 'defense', pl: 0, pv: 130, f: 9, cad: 1.6, n: 2, p: 'carapace', k: [42], dit: 'Sa carapace arrête les coups.' },
  renard: { nom: 'Renard', fam: 'foret', role: 'attaque', pl: 0, pv: 84, f: 14, cad: 1.2, n: 2, p: 'ruse', k: [1.7], dit: 'Tape fort sur le plus fatigué.' },
  cochon: { nom: 'Cochon', fam: 'ferme', role: 'defense', pl: 0, pv: 124, f: 11, cad: 1.45, n: 3, p: 'gouter', k: [44], dit: 'Pause goûter : il reprend de l’énergie.' },
  castor: { nom: 'Castor', fam: 'eau', role: 'defense', pl: 0, pv: 108, f: 10, cad: 1.45, n: 3, p: 'barrage', k: [26], dit: 'Son barrage protège la ligne de devant.' },
  kangourou: { nom: 'Kangourou', fam: 'soleil', role: 'attaque', pl: 0, pv: 96, f: 14, cad: 1.3, n: 3, p: 'bond', k: [2.9], dit: 'Un énorme bond, le coup le plus fort du jeu.' },
  mouton: { nom: 'Mouton', fam: 'ferme', role: 'blocage', pl: 0, pv: 112, f: 9, cad: 1.4, n: 3, p: 'berce', k: [2.3], dit: 'Un mouton, deux moutons… Endort celui d’en face.' },
  loutre: { nom: 'Loutre', fam: 'eau', role: 'attaque', pl: 1, pv: 72, f: 13.5, cad: 1.25, n: 3, p: 'vague', k: [1.75], tir: 'bulle', dit: 'Une vague éclabousse toute une colonne.' },
  hibou: { nom: 'Hibou', fam: 'foret', role: 'blocage', pl: 1, pv: 66, f: 13, cad: 1.35, n: 3, p: 'hou', k: [2.7], tir: 'plume', dit: 'Hou ! Le plus costaud reste figé.' },
  girafe: { nom: 'Girafe', fam: 'soleil', role: 'attaque', pl: 1, pv: 78, f: 15, cad: 1.3, n: 0, p: 'loin', k: [], tir: 'feuille', dit: 'Vise toujours ceux de derrière.' },
  pingouin: { nom: 'Pingouin', fam: 'eau', role: 'blocage', pl: 0, pv: 108, f: 11.5, cad: 1.3, n: 3, p: 'glisse', k: [.95, .4, 3], dit: 'Glissade ! Ceux de devant sont ralentis.' },
  chat: { nom: 'Chat', fam: 'ferme', role: 'attaque', pl: 1, pv: 66, f: 14, cad: 1.15, n: 0, p: 'vies', k: [.55], tir: 'pelote', dit: 'Retombe sur ses pattes : il se relève une fois.' },
  ours: { nom: 'Ours', fam: 'foret', role: 'defense', pl: 0, pv: 132, f: 12, cad: 1.6, n: 3, p: 'calin', k: [1.8, 1.4], dit: 'Très solide. Son gros câlin étourdit.' },
  flamant: { nom: 'Flamant', fam: 'soleil', role: 'soutien', pl: 1, pv: 72, f: 12.5, cad: 1.25, n: 3, p: 'danse', k: [.45, 4.5], tir: 'plume', dit: 'Sa danse fait accélérer toute l’équipe.' },
  vache: { nom: 'Vache', fam: 'ferme', role: 'soutien', pl: 0, pv: 128, f: 10, cad: 1.55, n: 3, p: 'lait', k: [21], dit: 'Son lait redonne de l’énergie à toute l’équipe.' },
  panda: { nom: 'Panda roux', fam: 'soleil', role: 'attaque', pl: 0, pv: 100, f: 12, cad: 1.25, n: 3, p: 'sieste', k: [.38, 14], dit: 'À chaque sieste, il tape plus fort.' },
  cerf: { nom: 'Cerf', fam: 'foret', role: 'soutien', pl: 0, pv: 108, f: 11, cad: 1.4, n: 3, p: 'abri', k: [17], dit: 'Ses grands bois abritent toute l’équipe.' },
  elephant: { nom: 'Éléphant', fam: 'soleil', role: 'blocage', pl: 0, pv: 136, f: 11, cad: 1.7, n: 3, p: 'trompe', k: [1.1, .7], dit: 'Coup de trompe : étourdit toute la ligne de devant.' },
};
export const DEPART = ['herisson', 'lapin', 'grenouille', 'ecureuil', 'canard', 'singe'], PAQUET = 6;

/* ── La surprise de chaque table ── la même pour les deux camps ; ce qu'elle fait est dans regles.js, son dessin dans surprises.js */
export const SURPRISES = {
  miettes: { nom: 'Miettes', dit: 'En pleine chamaillerie, tout le monde croque une miette et reprend de l’énergie.' },
  noisettes: { nom: 'Noisettes', dit: 'Des noisettes tombent sur la colonne du milieu.' },
  manege: { nom: 'Manège', dit: 'Les cartes tournent : ceux de devant passent derrière.' },
  confiture: { nom: 'Confiture', dit: 'Ça colle ! Une carte posée ne change plus de place.' },
  glace: { nom: 'Glace', dit: 'Sur les places gelées, on joue moins vite.' },
  cachette: { nom: 'Cachette', dit: 'Ses cartes restent cachées jusqu’au départ.' },
  dodo: { nom: 'Dodo', dit: 'Tout le monde commence endormi, sauf à la place du soleil.' },
  piment: { nom: 'Piment', dit: 'Au bout d’un moment, ça chauffe : les coups comptent double.' },
  filou: { nom: 'Mystère', dit: 'La surprise change à chaque manche.' },
};
export const MELANGE = ['miettes', 'noisettes', 'manege', 'glace', 'dodo', 'piment']; // celles que Maître Filou tire au sort

/* ── Les joueurs à battre ── bete : son espèce (joueurs.js), c : la couleur de son écharpe, lieu (lieux.js), muscle : force de ses cartes, ruse : 0 joue au hasard, 1 choisit bien ; table : sa surprise ; prix : les deux cartes à gagner chez lui */
export const JOUEURS = [
  { id: 'biscotte', table: 'miettes', c: '#ff6f8f', nom: 'Biscotte', bete: 'souris', lieu: 'pre', muscle: 0.76, ruse: 0, paquet: ['souris', 'lapin', 'canard', 'herisson', 'tortue', 'ecureuil'], prix: ['souris', 'tortue'], dit: 'On joue ? Je viens d’apprendre !' },
  { id: 'cacahuete', table: 'noisettes', c: '#f2a02a', nom: 'Cacahuète', bete: 'tamia', lieu: 'pre', muscle: 0.83, ruse: .3, paquet: ['ecureuil', 'renard', 'herisson', 'cochon', 'singe', 'lapin'], prix: ['renard', 'cochon'], dit: 'J’ai les joues pleines de cartes.' },
  { id: 'nougat', table: 'manege', c: '#5a8be8', nom: 'Nougat', bete: 'lapin', lieu: 'fete', muscle: 0.87, ruse: .5, paquet: ['kangourou', 'castor', 'canard', 'grenouille', 'singe', 'tortue'], prix: ['castor', 'kangourou'], dit: 'Une partie avant le manège ?' },
  { id: 'tartine', table: 'confiture', c: '#2fb3a0', nom: 'Tartine', bete: 'cochon', lieu: 'fete', muscle: 0.88, ruse: .6, paquet: ['mouton', 'cochon', 'loutre', 'lapin', 'souris', 'canard'], prix: ['mouton', 'loutre'], dit: 'Attention, mes cartes collent un peu.' },
  { id: 'flocon', table: 'glace', c: '#4f9fe8', nom: 'Flocon', bete: 'neige', lieu: 'neige', muscle: 0.9, ruse: .75, paquet: ['hibou', 'girafe', 'renard', 'herisson', 'ecureuil', 'kangourou'], prix: ['hibou', 'girafe'], dit: 'Reste calme. Moi, je le suis.' },
  { id: 'reglisse', table: 'cachette', c: '#e8503c', nom: 'Réglisse', bete: 'raton', lieu: 'neige', muscle: 0.92, ruse: .85, paquet: ['pingouin', 'chat', 'loutre', 'castor', 'souris', 'mouton'], prix: ['pingouin', 'chat'], dit: 'Mes cartes ? Je les ai trouvées.' },
  { id: 'roupille', table: 'dodo', c: '#9a6fe0', nom: 'Roupille', bete: 'koala', lieu: 'nuit', muscle: 0.94, ruse: .92, paquet: ['ours', 'flamant', 'hibou', 'renard', 'kangourou', 'girafe'], prix: ['ours', 'flamant'], dit: 'Réveille-moi quand j’ai gagné…' },
  { id: 'paprika', table: 'piment', c: '#34b3c8', nom: 'Paprika', bete: 'roux', lieu: 'nuit', muscle: 0.95, ruse: 1, paquet: ['vache', 'panda', 'cochon', 'chat', 'flamant', 'mouton'], prix: ['vache', 'panda'], dit: 'Avec moi, ça va chauffer.' },
  { id: 'filou', table: 'filou', c: '#e8b52e', nom: 'Maître Filou', bete: 'renard', lieu: 'nuit', muscle: 0.95, ruse: 1, paquet: ['cerf', 'elephant', 'ours', 'hibou', 'renard', 'girafe'], prix: ['cerf', 'elephant'], dit: 'Personne ne m’a jamais battu.' },
];
