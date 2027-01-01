import { CLOTHES } from './clothes.js';
import { CLOTHES2 } from './clothes2.js';
import { ACCESSORIES } from './accessories.js';
import { ACCESSORIES2 } from './accessories2.js';
import { VETEMENTS_H } from './homme.js';
import { ACCESSOIRES_H } from './homme2.js';
import { MOD } from './body.js';
const parse = s => Object.fromEntries((s || '').split(' ').filter(Boolean).map(t => [t.slice(0, -1), +t.slice(-1)]));
export const ITEMS = [...CLOTHES, ...CLOTHES2, ...ACCESSORIES, ...ACCESSORIES2, ...VETEMENTS_H, ...ACCESSOIRES_H].map(i => ({ ...i, key: i.cat + ':' + i.id, th: parse(i.th), pat: i.pat || 'uni' }));
export const byKey = Object.fromEntries(ITEMS.map(i => [i.key, i]));

// La plupart des articles vont aux deux personnages ; ceux-ci ont leur équivalent dans la garde-robe homme (homme.js, homme2.js).
const FEMME = new Set(Object.entries({
  haut: 'volants paillettes ecailles cachecoeur pirate sequin brodee marin', bas: 'legging palazzo patineuse plissee jeanjupe longue tutu crayon toile jupecoeurs arcenciel sirene tutulong jupepirate jupesucette rubans',
  ensemble: 'ete bal cocktail star robepull manteau sorciere citrouille trench robecoeurs merenoel arlequin granvolants confettis magique fee petitenoire cygne tablier cupcake galaxie heroine egyptienne crinoline marquise barbapapa fiesta',
  chaussures: 'ballerine escarpin bride verre pointes salome coquille', collier: 'riviere', boucles: 'lustres', tete: 'capeline noeud tiare peigne cygned grandesfleurs', dos: 'baguette chale', mains: 'gantslongs eventailp',
}).flatMap(([c, l]) => l.split(' ').map(i => c + ':' + i)));
const NOM_H = { 'haut:chemisier': 'Chemise', 'haut:chef': 'Veste de pâtissier', 'chaussures:lacets': 'Bottines à lacets', 'chaussures:super': 'Bottes de héros', 'tete:sorcier': 'Chapeau de sorcier', 'tete:toque': 'Toque de chef', 'lunettes:masque': 'Masque de héros', 'dos:capeh': 'Cape de héros', 'mains:gantsh': 'Gants de héros' };
// couleurs de départ des articles communs, quand elles changent
const COL_H = { 'haut:tshirt': ['#ffffff', '#e23a45'], 'haut:doudoune': ['#3f7fd8', '#ffffff'], 'haut:perfecto': ['#26222b', '#ffffff'], 'haut:sweat': ['#5a8fd8', '#ffffff'], 'haut:vestestar': ['#d8d4e8', '#22202b'], 'haut:sweatchat': ['#8ccf6a', '#ffffff'], 'haut:chemisier': ['#dfeaff', '#ffffff'], 'haut:chef': ['#ffffff', '#5a6f9f'], 'chaussures:basket': ['#3f7fd8', '#ffffff'], 'chaussures:plateforme': ['#22202b', '#e23a45'], 'chaussures:super': ['#e23a45', '#ffd54f'], 'dos:capeh': ['#e23a45', '#ffd54f'], 'mains:gantsh': ['#e23a45', '#ffd54f'], 'lunettes:masque': ['#27407a', '#ffd54f'], 'tete:bonnet': ['#3f7fd8', '#ffffff'], 'mains:moufles': ['#3f7fd8', '#ffffff'], 'collants:chaussettes': ['#ffffff', '#3f7fd8'] };
export const teintes = i => MOD === 'h' && COL_H[i.key] || i.col;
export const nom = i => MOD === 'h' && NOM_H[i.key] || i.name;
// articles proposés au personnage actif, les siens d'abord
export const va = i => MOD === 'h' ? i.m === 'h' || !i.m && !FEMME.has(i.key) : i.m !== 'h';
export const ofCat = c => { const L = ITEMS.filter(i => i.cat === c && va(i)); return MOD === 'h' ? [...L.filter(i => i.m), ...L.filter(i => !i.m)] : L; };
