// « Ouste » : les règles, sans affichage. On ne blesse personne : on fait fondre la mauvaise humeur des Ronchons, et eux essaient d'entamer notre sourire.
export const BESOINS = { faim: 'gateau', ennui: 'rire', chaud: 'eau', fatigue: 'musique', peur: 'lumiere' }; // ce qui calme chaque plainte
export const MAX = 6, PARFAIT = .11, BIEN = .24, PLACES = 3; // étoiles ; fenêtres de l'anneau, en secondes ; pouvoirs emportés par chacun
export const juger = (e, large = 1) => Math.abs(e) <= PARFAIT * large ? 2 : Math.abs(e) <= BIEN * large ? 1 : 0;

/* ── Les cinq amis : chacun sa façon de jouer ── */
export const HEROS = {
  pirouette: { nom: 'Pirouette', espece: 'renard', coul: '#2fae7a', genre: 'rire', pv: 24, force: 6, vit: 12.5, base: 'guili', ultime: 'carnaval', role: 'Rapide et farceur', dit: 'Joue souvent, distrait les Ronchons.' },
  biscotte: { nom: 'Biscotte', espece: 'ours', coul: '#ff6b57', genre: 'gateau', pv: 34, force: 5.8, vit: 8.5, base: 'tarte', ultime: 'banquet', role: 'Solide et généreux', dit: 'Redonne le sourire, encaisse pour les autres.' },
  mousse: { nom: 'Mousse', espece: 'raton', coul: '#2f9fe8', genre: 'eau', pv: 27, force: 6, vit: 10, base: 'seau', ultime: 'grandbain', role: 'Malin et prudent', dit: 'Protège l’équipe, ralentit les Ronchons.' },
  tempo: { nom: 'Tempo', espece: 'lapin', coul: '#e84f9a', genre: 'musique', pv: 25, force: 5.6, vit: 11, base: 'roulement', ultime: 'concert', role: 'Tout en rythme', dit: 'Enchaîne plusieurs anneaux, entraîne les autres.' },
  comete: { nom: 'Comète', espece: 'chat', coul: '#7a5cf0', genre: 'lumiere', pv: 21, force: 7.4, vit: 9.2, base: 'etincelle', ultime: 'nuit', role: 'Patient et puissant', dit: 'Se charge de lumière, puis lâche tout d’un coup.' },
};

/* ── Les gestes. cout : étoiles ; vise : 'un', 'tous', 'hasard' (les Ronchons), 'moi', 'ami' (le plus triste), 'amis' ; k : force ; coups : anneaux à la suite ;
   soin et bulle : pour les amis ; met : états posés { nom: tours } ; scene : la mise en scène dans gestes.js ── */
export const GESTES = {
  guili: { nom: 'Guili-guili', genre: 'rire', cout: 0, vise: 'un', k: 1, scene: 'chatouiller', dit: 'Contre l’ennui' },
  farce: { nom: 'Grande farce', genre: 'rire', cout: 3, vise: 'tous', k: 1.15, scene: 'sauter', dit: 'Fait rire tout le monde' },
  ricochet: { nom: 'Balles rebond', genre: 'rire', cout: 2, vise: 'hasard', k: .62, coups: 3, scene: 'lancer', objet: 'balle', dit: 'Trois balles, au hasard' },
  grimace: { nom: 'Grimace', genre: 'rire', cout: 2, vise: 'un', k: .8, met: { etonne: 1 }, scene: 'grimacer', dit: 'Le Ronchon passe son tour' },
  foulard: { nom: 'Fou rire', genre: 'rire', cout: 2, vise: 'un', k: .7, met: { fourire: 3 }, scene: 'chatouiller', dit: 'Il rit encore pendant 3 tours' },
  culbute: { nom: 'Culbute', genre: 'rire', cout: 1, vise: 'un', k: .9, hate: .75, scene: 'chatouiller', dit: 'Et Pirouette rejoue très vite' },
  clin: { nom: 'Clin d’œil', genre: 'rire', cout: 2, vise: 'tous', k: .4, met: { tendre: 2 }, scene: 'grimacer', dit: 'Ils se laissent mieux calmer' },
  confettis: { nom: 'Boîte à surprise', genre: 'rire', cout: 3, vise: 'un', k: 2.5, scene: 'surprise', dit: 'Un énorme éclat de rire' },
  petard: { nom: 'Pétard doux', genre: 'lumiere', cout: 2, vise: 'un', k: 1.7, scene: 'rayon', dit: 'Contre la peur du noir' },
  carnaval: { nom: 'Le grand carnaval', genre: 'rire', ultime: 1, vise: 'tous', k: 2.3, met: { etonne: 1 }, scene: 'carnaval', dit: 'Tous éclatent de rire et passent leur tour' },

  tarte: { nom: 'Tarte volante', genre: 'gateau', cout: 0, vise: 'un', k: 1, scene: 'lancer', objet: 'tarte', dit: 'Contre la faim' },
  gouter: { nom: 'Goûter', genre: 'gateau', cout: 3, vise: 'amis', soin: 1.7, scene: 'offrir', objet: 'gateau', dit: 'Redonne le sourire à l’équipe' },
  biscuit: { nom: 'Biscuit du cœur', genre: 'gateau', cout: 1, vise: 'ami', soin: 2.3, scene: 'offrir', objet: 'biscuit', dit: 'Pour l’ami le plus triste' },
  choux: { nom: 'Pluie de choux', genre: 'gateau', cout: 3, vise: 'tous', k: 1.2, scene: 'pluie', objet: 'chou', dit: 'Un goûter pour tous les Ronchons' },
  calin: { nom: 'Gros câlin', genre: 'gateau', cout: 1, vise: 'moi', met: { rempart: 2 }, scene: 'gonfler', dit: 'Attire les attaques et tient bon' },
  piece: { nom: 'Pièce montée', genre: 'gateau', cout: 3, vise: 'un', k: 2.5, scene: 'lancer', objet: 'gateau', dit: 'Un très gros dessert' },
  epices: { nom: 'Pain d’épices', genre: 'gateau', cout: 2, vise: 'amis', met: { regain: 3 }, scene: 'offrir', objet: 'biscuit', dit: 'Du sourire à chaque tour' },
  chocolat: { nom: 'Chocolat chaud', genre: 'gateau', cout: 2, vise: 'amis', met: { elan: 2 }, scene: 'offrir', objet: 'tasse', dit: 'Des gestes plus forts pour tous' },
  sorbet: { nom: 'Sorbet géant', genre: 'eau', cout: 2, vise: 'un', k: 1.7, scene: 'lancer', objet: 'sorbet', dit: 'Contre la chaleur' },
  banquet: { nom: 'Le banquet', genre: 'gateau', ultime: 1, vise: 'amis', soin: 7, met: { regain: 3, elan: 2 }, scene: 'banquet', dit: 'Toute l’équipe retrouve le sourire' },

  seau: { nom: 'Seau d’eau', genre: 'eau', cout: 0, vise: 'un', k: 1, scene: 'arroser', dit: 'Contre la chaleur' },
  bulle: { nom: 'Grosse bulle', genre: 'eau', cout: 3, vise: 'amis', bulle: 1, scene: 'souffler', dit: 'Protège toute l’équipe' },
  cocon: { nom: 'Bulle double', genre: 'eau', cout: 1, vise: 'ami', bulle: 2, scene: 'souffler', dit: 'Protège l’ami le plus triste' },
  geyser: { nom: 'Geyser', genre: 'eau', cout: 3, vise: 'tous', k: 1.2, scene: 'geyser', dit: 'Arrose tous les Ronchons' },
  savon: { nom: 'Savonnette', genre: 'eau', cout: 2, vise: 'tous', k: .5, met: { ralenti: 2 }, scene: 'geyser', dit: 'Ils glissent et jouent moins souvent' },
  lessive: { nom: 'Grande lessive', genre: 'eau', cout: 2, vise: 'amis', soin: .9, lave: 1, scene: 'souffler', dit: 'Efface les ennuis de l’équipe' },
  vague: { nom: 'Grande vague', genre: 'eau', cout: 3, vise: 'un', k: 2.5, scene: 'arroser', dit: 'Un seul Ronchon, trempé' },
  miroir: { nom: 'Flaque miroir', genre: 'eau', cout: 2, vise: 'moi', bulle: 1, met: { elan: 3 }, scene: 'gonfler', dit: 'Une bulle et de l’élan pour Mousse' },
  mousseux: { nom: 'Bain moussant', genre: 'rire', cout: 2, vise: 'un', k: 1.7, scene: 'arroser', dit: 'Contre l’ennui' },
  grandbain: { nom: 'Le grand bain', genre: 'eau', ultime: 1, vise: 'tous', k: 2, bulles: 2, scene: 'grandbain', dit: 'Trempe les Ronchons et protège l’équipe' },

  roulement: { nom: 'Roulement', genre: 'musique', cout: 0, vise: 'un', k: .38, coups: 3, scene: 'tambouriner', dit: 'Contre la fatigue' },
  marche: { nom: 'En avant !', genre: 'musique', cout: 2, vise: 'amis', met: { elan: 2 }, scene: 'jouer', dit: 'Des gestes plus forts pour tous' },
  berceuse: { nom: 'Berceuse', genre: 'musique', cout: 3, vise: 'tous', k: .6, met: { etonne: 1 }, scene: 'jouer', dit: 'Les Ronchons passent leur tour' },
  cymbales: { nom: 'Cymbales', genre: 'musique', cout: 2, vise: 'un', k: 1, met: { tendre: 3 }, scene: 'tambouriner', dit: 'Il se laisse mieux calmer' },
  solo: { nom: 'Solo de tambour', genre: 'musique', cout: 3, vise: 'un', k: .5, coups: 5, scene: 'tambouriner', dit: 'Cinq anneaux à la suite' },
  bis: { nom: 'Encore !', genre: 'musique', cout: 2, vise: 'amis', presse: 1, scene: 'jouer', dit: 'Les amis jouent tout de suite' },
  fanfare: { nom: 'Fanfare', genre: 'musique', cout: 3, vise: 'tous', k: 1.2, scene: 'jouer', dit: 'Réveille tous les Ronchons' },
  refrain: { nom: 'Refrain', genre: 'musique', cout: 1, vise: 'amis', met: { regain: 2 }, soin: .5, scene: 'jouer', dit: 'Un peu de sourire, plusieurs tours' },
  marmite: { nom: 'Solo de marmite', genre: 'gateau', cout: 2, vise: 'un', k: .58, coups: 3, scene: 'tambouriner', dit: 'Contre la faim' },
  concert: { nom: 'Le grand concert', genre: 'musique', ultime: 1, vise: 'tous', k: .55, coups: 5, apres: { elan: 2 }, scene: 'concert', dit: 'Cinq anneaux, tous les Ronchons dansent' },

  etincelle: { nom: 'Étincelle', genre: 'lumiere', cout: 0, vise: 'un', k: .85, charge: 1, scene: 'rayon', dit: 'Contre la peur, et charge la lanterne' },
  filante: { nom: 'Étoile filante', genre: 'lumiere', cout: 2, vise: 'un', k: 1.8, scene: 'etoile', dit: 'Plus la lanterne est chargée, plus c’est fort' },
  pluie: { nom: 'Pluie d’étoiles', genre: 'lumiere', cout: 3, vise: 'hasard', k: .62, coups: 4, scene: 'etoile', dit: 'Quatre étoiles, au hasard' },
  veilleuse: { nom: 'Veilleuse', genre: 'lumiere', cout: 2, vise: 'amis', met: { regain: 2 }, lave: 1, scene: 'eclairer', dit: 'Efface les ennuis, rend le sourire' },
  eclipse: { nom: 'Éclipse', genre: 'lumiere', cout: 2, vise: 'un', k: 3, perd: .2, scene: 'etoile', dit: 'Énorme, mais Comète y perd un peu de sourire' },
  phare: { nom: 'Phare', genre: 'lumiere', cout: 2, vise: 'tous', k: .5, met: { tendre: 2 }, scene: 'eclairer', dit: 'Ils se laissent mieux calmer' },
  voeu: { nom: 'Vœu', genre: 'lumiere', cout: 0, vise: 'moi', etoiles: 3, charge: 1, scene: 'gonfler', dit: 'Trois étoiles de plus' },
  constellation: { nom: 'Constellation', genre: 'lumiere', cout: 3, vise: 'tous', k: 1.15, scene: 'eclairer', dit: 'Illumine tous les Ronchons' },
  songe: { nom: 'Songe étoilé', genre: 'musique', cout: 2, vise: 'un', k: 1.7, scene: 'rayon', dit: 'Contre la fatigue' },
  nuit: { nom: 'La nuit étoilée', genre: 'lumiere', ultime: 1, vise: 'tous', k: 2, juste: 1, scene: 'nuit', dit: 'Émerveille tous les Ronchons, quoi qu’il leur manque' },
};
// ce que chacun peut apprendre
export const POUVOIRS = {
  pirouette: ['farce', 'ricochet', 'grimace', 'foulard', 'culbute', 'clin', 'confettis', 'petard'], biscotte: ['gouter', 'biscuit', 'choux', 'calin', 'piece', 'epices', 'chocolat', 'sorbet'],
  mousse: ['bulle', 'cocon', 'geyser', 'savon', 'lessive', 'vague', 'miroir', 'mousseux'], tempo: ['marche', 'berceuse', 'cymbales', 'solo', 'bis', 'fanfare', 'refrain', 'marmite'], comete: ['filante', 'pluie', 'veilleuse', 'eclipse', 'phare', 'voeu', 'constellation', 'songe'],
};
export const ETATS = { // nom affiché, bon ou mauvais pour celui qui le porte
  elan: ['Élan', 1], regain: ['Regain', 1], rempart: ['Rempart', 1], trempe: ['Trempé', 0], dort: ['Endormi', 0], etonne: ['Bouche bée', 0], fourire: ['Fou rire', 0], tendre: ['Attendri', 0], ralenti: ['Ralenti', 0], rale: ['Remonté', 1], tetu: ['Têtu', 1],
};

/* ── Les Ronchons. manege : ce qu'ils font, tour après tour ; facon : la mise en scène de leur attaque ──
   un (attaque), deux (deux fois), tous, rale (remonte les autres), console, chipe (des étoiles), endort, mouille, tetu (se renfrogne), gele */
export const RONCHONS = {
  piquou: { nom: 'Piquou', besoin: 'faim', pv: 27, force: 6.5, vit: 9, facon: 'foncer', manege: ['un'] },
  bougonnet: { nom: 'Bougonnet', besoin: 'ennui', pv: 23, force: 5.6, vit: 11, facon: 'foncer', manege: ['un', 'un', 'rale'] },
  bouillotte: { nom: 'Bouillotte', besoin: 'chaud', pv: 33, force: 7.6, vit: 8, facon: 'souffler', manege: ['un', 'mouille'] },
  ronchon: { nom: 'Le Grand Ronchon', besoin: 'faim', pv: 128, force: 10.5, vit: 13, facon: 'sauter', manege: ['un', 'un', 'tous'], change: 3, besoins: ['faim', 'ennui', 'chaud'], chef: 1 },
  pincette: { nom: 'Pincette', besoin: 'ennui', pv: 26, force: 5, vit: 11.5, facon: 'foncer', manege: ['deux', 'chipe'] },
  bulot: { nom: 'Bulot', besoin: 'fatigue', pv: 38, force: 6.4, vit: 7, facon: 'foncer', manege: ['tetu', 'un', 'un'] },
  meduse: { nom: 'Gélatine', besoin: 'chaud', pv: 25, force: 5.6, vit: 10, facon: 'souffler', manege: ['un', 'endort'] },
  capitaine: { nom: 'Capitaine Bigorneau', besoin: 'fatigue', pv: 150, force: 10, vit: 13, facon: 'sauter', manege: ['deux', 'tetu', 'tous'], change: 3, besoins: ['fatigue', 'faim', 'ennui', 'chaud'], chef: 1 },
  chandelle: { nom: 'Chandelle', besoin: 'peur', pv: 24, force: 6.2, vit: 10, facon: 'souffler', manege: ['un', 'un', 'console'] },
  cristou: { nom: 'Cristou', besoin: 'faim', pv: 37, force: 7, vit: 8, facon: 'foncer', manege: ['tetu', 'un', 'deux'] },
  stalac: { nom: 'Vieux Stalac', besoin: 'peur', pv: 160, force: 10.5, vit: 12.5, facon: 'sauter', manege: ['un', 'gele', 'tous', 'tetu'], change: 3, besoins: ['peur', 'ennui', 'fatigue', 'chaud'], chef: 1 },
  bonhomme: { nom: 'Bonhomme', besoin: 'chaud', pv: 36, force: 6.8, vit: 8, facon: 'souffler', manege: ['un', 'gele'] },
  sapinot: { nom: 'Sapinot', besoin: 'ennui', pv: 32, force: 6.2, vit: 9.5, facon: 'foncer', manege: ['un', 'rale', 'deux'] },
  frisson: { nom: 'Le Grand Frisson', besoin: 'fatigue', pv: 168, force: 10.8, vit: 13, facon: 'sauter', manege: ['deux', 'gele', 'tous'], change: 2, besoins: ['fatigue', 'faim', 'peur', 'chaud'], chef: 1 },
  soupir: { nom: 'Petit Soupir', besoin: 'peur', pv: 27, force: 6.4, vit: 11, facon: 'souffler', manege: ['un', 'mouille', 'console'] },
  reveil: { nom: 'Dringuet', besoin: 'fatigue', pv: 30, force: 5.6, vit: 12, facon: 'foncer', manege: ['deux', 'rale', 'chipe'] },
  grossoupir: { nom: 'Le Gros Soupir', besoin: 'peur', pv: 145, force: 9, vit: 13, facon: 'souffler', manege: ['mouille', 'un', 'tous', 'endort'], change: 2, besoins: ['peur', 'ennui', 'faim', 'fatigue'], chef: 1 },
  soleil: { nom: 'Le Soleil', besoin: 'ennui', pv: 225, force: 10.4, vit: 14, facon: 'sauter', manege: ['un', 'tous', 'deux', 'tetu', 'un', 'tous'], change: 2, besoins: ['ennui', 'faim', 'chaud', 'fatigue', 'peur'], chef: 1 },
};

/* ── Le combat ── */
const arr = Math.round;
export class Combat {
  // E : les amis (voir membre() dans aventure.js) ; F : [{ id, niv, fort }] ; ruse : dureté choisie
  constructor(E, F, { hasard = Math.random, dur = 1 } = {}) {
    this.E = E; this.hasard = hasard; this.etoiles = Math.min(MAX, 2 + E.reduce((s, h) => s + (h.effets?.etoile || 0), 0)); this.tour = null; this.manche = 0;
    this.R = F.map((f, i) => { const q = RONCHONS[f.id], k = f.fort || 1, pv = arr(q.pv * (f.pv || 1) * k * (.6 + .4 * dur)); return { ...q, id: f.id, i, pv, max: pv, force: q.force * (f.force || 1) * (k > 1 ? 1.15 : 1) * dur, tours: 0, e: {}, fort: k > 1 }; });
    for (const h of E) { h.e = {}; h.bulle = h.effets?.bulle || 0; h.charge = 0; h.reste = h.effets?.garde || 0; if (h.effets?.elan) h.e.elan = 2; h.neuf = 1; } for (const a of [...E, ...this.R]) a.t = 100 / a.vit * (a.heros ? .5 : 1) + (a.i || 0) * .4;
  }
  get amis() { return this.E.filter(a => a.pv > 0); }
  get grognons() { return this.R.filter(a => a.pv > 0); }
  get fini() { return !this.grognons.length ? 'gagne' : !this.amis.length ? 'perdu' : null; }
  // les prochains à jouer, sans rien changer
  ordre(n = 6) { const L = [...this.amis, ...this.grognons].map(a => ({ a, t: a.t })), O = []; while (O.length < n && L.length) { const m = L.reduce((x, y) => y.t < x.t ? y : x); O.push(m.a); m.t += 100 / m.a.vit * (m.a.e.ralenti ? 1.5 : 1); } return O; }
  suivant() { const a = this.ordre(1)[0]; a.t += 100 / a.vit * (a.e.ralenti ? 1.5 : 1); this.tour = a; this.manche++; return a; }
  // le début d'un tour : ce que font les états. Rend { L, passe }
  debut(a) {
    const L = []; if (a.e.regain) { const p = Math.max(1, arr(a.max * .1)), av = a.pv; a.pv = Math.min(a.max, a.pv + p); if (a.pv > av) L.push({ a, soin: a.pv - av }); } if (a.effets?.regen) { const av = a.pv; a.pv = Math.min(a.max, a.pv + Math.max(1, arr(a.max * a.effets.regen))); if (a.pv > av) L.push({ a, soin: a.pv - av }); }
    if (a.e.fourire) { const d = Math.max(1, arr(Math.min(a.max * .07, this.moyenne() * .75))); a.pv = Math.max(0, a.pv - d); L.push({ a, d, juste: true, content: !a.pv }); } const passe = a.pv <= 0 ? 'content' : a.e.etonne ? 'etonne' : a.e.dort ? 'dort' : null; if (passe) this.user(a); return { L, passe };
  }
  moyenne() { return this.E.reduce((s, h) => s + h.force, 0) / this.E.length * 1.4; }
  user(a) { for (const k in a.e) if (--a.e[k] <= 0) delete a.e[k]; } // les états s'usent à la fin du tour de celui qui les porte
  mettre(a, met, n = 0) { const L = []; for (const k in met) { if (!ETATS[k][1] && a.chef && k === 'etonne' && a.e.calme0) continue; if (k === 'etonne' && a.chef) { a.e.calme0 = 5; } a.e[k] = Math.max(a.e[k] || 0, met[k] + (n || 0)); L.push(k); } return L; }
  gestes(h) { return [h.base, ...h.pouvoirs, h.ultime]; }
  cout(h, g) { return Math.max(0, (GESTES[g].cout || 0)); }
  peut(h, g) { const G = GESTES[g]; return G.ultime ? h.ult >= 100 : this.cout(h, g) <= this.etoiles; }
  force(h, g) { const G = GESTES[g]; return h.force * (1 + .25 * ((h.rangs?.[g] || 1) - 1)) * (h.e.elan ? 1.35 : 1) * (h.e.trempe ? .75 : 1) * (h.neuf && h.effets?.premier ? 1 + h.effets.premier : 1) * (G.genre === 'lumiere' && !G.charge && (G.k || 0) > .5 && h.id === 'comete' ? 1 + .4 * h.charge : 1); }
  // un geste commence : on paie, et on sait déjà qui recevra chaque coup
  lancer(h, g, cible) {
    const G = GESTES[g], n = G.coups || 1; if (G.ultime) h.ult = 0; else this.etoiles -= this.cout(h, g); const triste = [...this.E].sort((a, b) => a.pv / a.max - b.pv / b.max)[0], f = this.force(h, g);
    return { h, g, G, n, f, cible, amis: G.vise === 'moi' ? [h] : G.vise === 'ami' ? [triste.pv > 0 || G.soin ? triste : this.amis[0]] : G.vise === 'amis' ? [...this.E] : [], vus: [], notes: 0, viser: i => G.vise === 'tous' ? this.grognons : G.vise === 'un' ? [cible] : [this.grognons[this.hasard() * this.grognons.length | 0]] };
  }
  // un anneau : 0 raté, 1 bien, 2 parfait. Rend ce qui arrive à chacun.
  coup(p, i, note = 0, sur = p.viser(i)) {
    const { h, G, g } = p, L = [], der = i === p.n - 1, amis = ['amis', 'ami', 'moi'].includes(G.vise); p.notes += note;
    if (!amis) for (const a of sur) { if (!a || a.pv <= 0) continue; const juste = !!G.juste || BESOINS[a.besoin] === G.genre, d = Math.max(1, arr(p.f * G.k * [1, 1.3, 1.6][note] * (juste ? 2 * (1 + (h.effets?.juste || 0)) : .75) * (a.e.tendre ? 1.35 : 1) * (a.e.tetu ? .5 : 1) * (.95 + this.hasard() * .1))); a.pv = Math.max(0, a.pv - d);
      const o = { a, d, juste, note, content: !a.pv }; if (juste && note === 2 && !G.met && !a.chef && a.pv && !a.vexe) { a.vexe = 1; a.e.etonne = 1; o.met = ['etonne']; } else if (G.met && a.pv && (der || G.coups)) { if (!G.coups || der) o.met = this.mettre(a, G.met); } if (o.met && G.met?.ralenti) a.t += 40 / a.vit; L.push(o); }
    else { const q = [1, 1.25, 1.5][note]; for (const a of p.amis) { const o = { a }; if (G.soin) { const v = arr(p.f * G.soin * q * (1 + (h.effets?.soin || 0))), av = a.pv; a.pv = Math.min(a.max, a.pv + v); o.soin = a.pv - av; o.reveil = !av; } if (a.pv <= 0) continue; if (G.lave) for (const k in a.e) if (ETATS[k] && !ETATS[k][1]) { delete a.e[k]; o.lave = 1; } if (G.bulle) { a.bulle = Math.max(a.bulle, G.bulle + (note === 2 ? 1 : 0)); o.bulle = a.bulle; } if (G.met) o.met = this.mettre(a, G.met, note === 2 ? 1 : 0); if (G.presse && a !== h) { a.t = Math.min(a.t, h.t - 100 / h.vit + .01); o.presse = 1; } L.push(o); } }
    if (der) {
      if (G.bulles) for (const a of this.amis) { a.bulle = Math.max(a.bulle, G.bulles); L.push({ a, bulle: a.bulle }); } if (G.apres) for (const a of this.amis) L.push({ a, met: this.mettre(a, G.apres) });
      if (G.perd) { h.pv = Math.max(1, h.pv - arr(h.max * G.perd)); L.push({ a: h, perd: arr(h.max * G.perd) }); } if (G.hate) h.t -= 100 / h.vit * G.hate; if (h.effets?.rejoue && this.hasard() < h.effets.rejoue) h.t -= 100 / h.vit * .6;
      const fin = p.notes >= p.n * 2; this.etoiles = Math.min(MAX, this.etoiles + (G.etoiles || 0) + (g === h.base ? 1 + (fin ? 1 : 0) : 0)); if (G.charge) h.charge = Math.min(3, h.charge + G.charge); else if (h.id === 'comete' && G.k > .5) h.charge = 0; h.neuf = 0; if (!G.ultime) h.ult = Math.min(100, h.ult + (20 + (fin ? 7 : 0)) * (1 + (h.effets?.ultime || 0))); this.user(h);
    }
    return L;
  }
  // ce que prépare un Ronchon : { a, type, cibles, n (nombre d'anneaux) }
  preparer(a) {
    const type = a.manege[a.tours++ % a.manege.length], V = this.amis, R = this.grognons, rempart = V.find(h => h.e.rempart); let t = type; if ((t === 'rale' || t === 'console') && R.length < 2) t = 'un'; if (t === 'console' && !R.some(r => r.pv < r.max)) t = 'un'; if (t === 'chipe' && this.etoiles < 1) t = 'un';
    if (t === 'rale' || t === 'console' || t === 'tetu') return { a, type: t, cibles: t === 'console' ? [R.reduce((x, y) => y.pv / y.max < x.pv / x.max ? y : x)] : t === 'tetu' ? [a] : R, n: 0 };
    return { a, type: t, cibles: t === 'tous' ? V : [rempart || V[this.hasard() * V.length | 0]], n: t === 'deux' ? 2 : 1 };
  }
  // une manie sans attaque
  manie(p) { const { a, type } = p; let L; if (type === 'rale') L = p.cibles.map(r => ({ a: r, met: this.mettre(r, { rale: 2 }) })); else if (type === 'tetu') L = [{ a, met: this.mettre(a, { tetu: 2 }) }]; else { const r = p.cibles[0], av = r.pv; r.pv = Math.min(r.max, r.pv + arr(r.max * (r.chef ? .05 : .2))); L = [{ a: r, soin: r.pv - av }]; } this.user(a); return L; }
  // anneau du joueur : 2 esquive, 1 encaisse la moitié, 0 tout
  subir(p, note = 0, i = 0) {
    const { a, type } = p, K = { un: 1, deux: .62, tous: .72, chipe: .65, endort: .6, mouille: .8, gele: .8 }[type], L = p.cibles.filter(h => h.pv > 0).map(h => {
      if (h.bulle) { h.bulle--; return { a: h, bulle: true }; } const d = note === 2 ? 0 : Math.max(1, arr(a.force * K * (note ? .5 : 1) * (a.e.rale ? 1.3 : 1) * (h.e.rempart ? .5 : 1) * (1 - (h.effets?.dur || 0)) * (.9 + this.hasard() * .2))); let q = h.pv - d; const o = { a: h, d, esquive: !d }; if (q <= 0 && h.reste) { h.reste--; q = 1; o.tient = 1; } h.pv = Math.max(0, q); o.boude = !h.pv; if (!h.pv) { h.e = {}; h.charge = 0; }
      h.ult = Math.min(100, h.ult + (d ? 8 : 5)); if (!d && h.effets?.esquive) { this.etoiles = Math.min(MAX, this.etoiles + 1); o.etoile = 1; } if (d && h.pv) { if (type === 'endort' && !note) o.met = this.mettre(h, { dort: 1 }); if (type === 'mouille') o.met = this.mettre(h, { trempe: 2 }); if (type === 'gele') { o.met = this.mettre(h, { ralenti: 2 }); h.t += 30 / h.vit; } } return o; });
    if (type === 'chipe' && note < 2 && !L[0]?.bulle) { L.chipe = Math.min(2, this.etoiles); this.etoiles -= L.chipe; } if (i >= p.n - 1) this.user(a); return L;
  }
  // après son tour, un chef trouve une nouvelle raison de râler
  changer(a) { if (!a.change || !a.pv || a.tours % a.change) return null; const L = a.besoins.filter(b => b !== a.besoin); return a.besoin = L[this.hasard() * L.length | 0]; }
  // le conseil d'un joueur sensé (essais, et main tendue au débutant)
  conseil(h) {
    const R = this.grognons, bas = this.E.reduce((s, a) => s + a.pv / a.max, 0) / this.E.length, mini = Math.min(...this.E.map(a => a.pv / a.max)); let best = null;
    for (const g of this.gestes(h)) {
      if (!this.peut(h, g)) continue; const G = GESTES[g], f = this.force(h, g), val = a => Math.min(a.pv, f * (G.k || 0) * (G.coups || 1) * 1.25 * (G.juste || BESOINS[a.besoin] === G.genre ? 2 : .75) * (a.e.tendre ? 1.35 : 1) * (a.e.tetu ? .5 : 1)); let v = 0, cible = null;
      const etat = a => { let s = 0; for (const k in G.met || {}) if (!a.e[k]) s += { etonne: a.chef && a.e.calme0 ? 0 : a.force * 1.6, fourire: a.max * .16, tendre: f * 1.6, ralenti: a.force * .7 }[k] || 0; return s; };
      if (G.vise === 'un') for (const a of R) { const x = val(a) + etat(a) + (val(a) >= a.pv ? a.force * 1.2 : 0); if (x > v) { v = x; cible = a; } } else if (G.vise === 'tous') v = R.reduce((s, a) => s + val(a) + etat(a) * .8, 0); else if (G.vise === 'hasard') v = R.reduce((s, a) => s + val(a), 0) / R.length;
      if (G.soin) v += (G.vise === 'ami' ? (1 - mini) * 1.6 : (1 - bas) * 2.4) * f * G.soin * (mini <= 0 ? 1.6 : 1) * (mini > .7 ? .2 : 1); if (G.bulle || G.bulles) v += this.amis.filter(a => !a.bulle).length / this.E.length * R.reduce((s, r) => s + r.force, 0) * (G.vise === 'ami' ? .5 : 1.1) * (bas < .5 ? .8 : 1);
      if (G.met?.regain && !h.e.regain) v += (1 - bas) * h.max * .9; if (G.met?.elan && !h.e.elan) v += this.amis.length * h.force * .7; if (G.met?.rempart && !h.e.rempart && h.pv / h.max > .6 && mini < .5) v += h.force * 2.4; if (G.presse) v += (this.amis.length - 1) * h.force * .9; if (G.etoiles) v = this.etoiles < 3 ? h.force * 1.6 : 0; if (G.hate) v *= 1.4; if (G.perd && h.pv / h.max < .5) v = 0; if (g === h.base) v += h.force * .5; v -= this.cout(h, g) * h.force * .35; if (G.ultime) v *= .8;
      if (!best || v > best.v) best = { g, cible, v };
    }
    if (GESTES[best.g].vise === 'un' && !best.cible) best.cible = R[0]; return best;
  }
}
