// L'ouverture des jeux : pose dans chaque page son écran de chargement et la liste de ce qu'il faut télécharger d'un coup. node outils/chargement.mjs
//   À relancer quand un jeu importe un nouveau fichier, ou quand on règle son écran dans ECRANS. `--verifier` dit seulement si les pages sont à jour.
// Sans cette liste, le navigateur découvre les fichiers l'un après l'autre : chaque import attend la réponse du précédent, et le moteur part en dernier.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));

// geste : voir « Les gestes » dans commun/attente.css ; jeton : ce qui pousse au bord de l'île (JETONS) ; sol et j : couleurs de l'île et du jeton ; mot : une phrase courte et drôle.
// Facultatif : d (durée du geste, 1.1s), buste (le héros n'a pas de pieds : il sort d'un trou), h (sa hauteur, 1), encre (couleur du texte, si celle de `.charge` se lit mal). Le ciel et la couleur du texte sont ceux de `.charge` dans le style.css du jeu.
const ECRANS = {
  patatras: { geste: 'figure', d: '1.9s', jeton: 'roue', sol: '#e8875a', j: '#4fd0b4', mot: 'On resserre les roulettes. Presque toutes.' },
  paf: { geste: 'bond', d: '1s', buste: true, jeton: 'balle', sol: '#5f86e8', j: '#d8f04a', mot: 'On gonfle les balles, et un peu les joues.' },
  plouf: { geste: 'bond', d: '1.5s', jeton: 'fleur', sol: '#4fae58', j: '#ff9ec4', mot: 'La grenouille a pris son élan. Elle ne sait plus où aller.' },
  oups: { geste: 'tangue', d: '2.6s', buste: true, jeton: 'cerise', sol: '#e98a63', j: '#ff4f5e', mot: 'Surtout, ne respirez plus : le gâteau bouge.' },
  zou: { geste: 'plane', d: '4.2s', jeton: 'nuage', sol: '#46b98c', j: '#ffffff', h: .8, mot: 'Encore un pli, et ça vole.' },
  chut: { geste: 'guette', d: '4.4s', buste: true, jeton: 'biscuit', sol: '#5a59c8', j: '#e9a35c', mot: 'Chut… il croit qu’on ne le voit pas.' },
  miam: { geste: 'lance', d: '1.7s', jeton: 'tomate', sol: '#f08a5c', j: '#f0483e', h: .86, mot: 'La pizza est en l’air. Elle va redescendre.' },
  psst: { geste: 'gigote', d: '2.2s', jeton: 'cle', sol: '#7a56b8', j: '#ffc95a', mot: 'Le coffre a dit « psst ». Tout le monde a entendu.' },
  cling: { geste: 'coucou', d: '2.4s', jeton: 'bille', sol: '#d99a63', j: '#4aa8ee', mot: 'On cherche la bille. L’écureuil dit que ce n’est pas lui.' },
  scritch: { geste: 'trotte', d: '1.8s', jeton: 'crayon', sol: '#c9854f', j: '#3fc27c', mot: 'Il hésite entre le vert et le vert.' },
  hop: { geste: 'bond', d: '.95s', buste: true, jeton: 'etoile', sol: '#5fbf5c', j: '#ffc83d', mot: 'Les oreilles sont arrivées. Le reste suit.' },
  vroum: { geste: 'ronronne', d: '.5s', jeton: 'drapeau', sol: '#6cbb5a', j: '#ff5f4a', mot: 'On chauffe les pneus. Et les moustaches.' },
  gloups: { geste: 'rampe', d: '1.5s', jeton: 'pomme', sol: '#7cb83f', j: '#ff5a4f', mot: '…a mangé le début de cette phrase.' },
  badaboum: { geste: 'tangue', d: '2.8s', jeton: 'brique', sol: '#7cbf5a', j: '#ff9d5c', mot: 'Une vache, un gâteau. Tout va très bien se passer.' },
  ding: { encre: '#17305c', geste: 'bond', d: '1.2s', jeton: 'etoile', sol: '#7fb84a', j: '#ffcf4a', h: .8, mot: 'La bille est prête. Elle ne pense qu’à ça.' },
  pop: { geste: 'dandine', d: '1.5s', jeton: 'bulle', sol: '#5fb6c8', j: '#ff8fbd', h: .9, mot: 'On souffle les bulles. Le canard surveille.' },
  splatch: { geste: 'trotte', d: '1.7s', jeton: 'tache', sol: '#e6ebf4', j: '#ff5fa0', mot: 'Il était tout blanc ce matin.' },
  froufrou: { encre: '#6b0f4c', geste: 'coucou', d: '3s', buste: true, jeton: 'bouton', sol: '#e873ad', j: '#ffd1ea', mot: 'On recoud le dernier bouton. Où est-il ?' },
  tofu: { geste: 'esquive', d: '1.9s', jeton: 'feuille', sol: '#d98a5c', j: '#6cc65a', mot: 'Le tofu garde son calme. Le couteau aussi.' },
  tralala: { geste: 'rythme', d: '1.1s', buste: true, jeton: 'note', sol: '#f0f4ff', j: '#ff6f7d', mot: 'Do, ré, mi, fa… Qui a pris le sol ?' },
  ouf: { geste: 'coucou', d: '2.2s', buste: true, jeton: 'goutte', sol: '#e8a45c', j: '#48b2f2', mot: 'Le chat est sauvé. Il ne veut plus descendre.' },
  bim: { geste: 'dandine', d: '1.2s', jeton: 'etoile', sol: '#f29a72', j: '#ffd14a', mot: 'Ils se disputent pour savoir qui commence.' },
  toctoc: { geste: 'coucou', d: '2s', buste: true, jeton: 'maison', sol: '#5fc6a0', j: '#ff8a5c', mot: 'Toc toc ! Attends, il s’essuie les pattes.' },
  dring: { encre: '#5c1420', geste: 'coucou', d: '2.6s', buste: true, jeton: 'piece', sol: '#d9644c', j: '#ffc94a', mot: 'On ouvre bientôt. Le koala finit sa sieste.' },
  fonce: { geste: 'trotte', d: '.62s', buste: true, jeton: 'pasteque', sol: '#e58a55', j: '#ff5468', mot: 'L’autruche est déjà partie. On la rattrape.' },
  dodo: { geste: 'dort', d: '4.4s', buste: true, jeton: 'lune', sol: '#5b50b4', j: '#ffe08a', mot: 'Le mouton compte les moutons.' },
  but: { geste: 'dandine', d: '1.3s', jeton: 'ballon', sol: '#5fae4a', j: '#ffffff', mot: 'Huit bras, un seul ballon. Bonne chance.' },
  clac: { geste: 'coucou', d: '2.1s', buste: true, jeton: 'carte', sol: '#4fae9a', j: '#8f8cf5', mot: 'La souris mélange. Elle ne triche presque pas.' },
  pfiou: { geste: 'dandine', d: '2.8s', jeton: 'flamme', sol: '#4d4aa8', j: '#ff9d3c', mot: 'Doucement… la flamme est chatouilleuse.' },
  ouste: { geste: 'boude', d: '2.6s', jeton: 'champignon', sol: '#8cbf62', j: '#a06fe0', mot: 'Il boude. Ça va lui passer.' },
  boing: { geste: 'roule', d: '2.2s', jeton: 'fanion', sol: '#54b56a', j: '#ff6a5c', mot: 'Il rentre le ventre pour être bien rond.' },
  houla: { geste: 'roule', d: '3.4s', jeton: 'grelot', sol: '#d9a05f', j: '#ffc83f', h: .78, mot: 'Personne ne bouge : la bille dort.' },
};
// ces adresses ouvrent un autre jeu
const PAREILS = { 'paf-leger': 'paf', 'paf-rust': 'paf', 'clac-rust': 'clac', 'pfiou-rust': 'pfiou', 'ouste-rust': 'ouste' };

/* ── Les jetons : une forme (F, de la couleur du jeton) entourée du même liseré crème que les héros, puis ses détails ── */
const S = 'color-mix(in srgb,var(--j) 68%,#4a1440)', B = '#ffffffb8', TIGE = '<path d="M16 30V20" stroke="#3f9a4a" stroke-width="2.600" fill="none"/><path d="M16 27c-4 0-6-2-6.500-4 3.500-.5 6 1 6.500 4z" fill="#5cc05a"/>';
const JETONS = {
  fleur: ['<circle cx="16" cy="7" r="4.600"/><circle cx="22" cy="11.500" r="4.600"/><circle cx="19.700" cy="18" r="4.600"/><circle cx="12.300" cy="18" r="4.600"/><circle cx="10" cy="11.500" r="4.600"/>', `<circle cx="16" cy="13" r="4" fill="#ffd34d"/><circle cx="14.800" cy="11.800" r="1.300" fill="#fff6"/>`, TIGE],
  etoile: ['<path d="M16 3.500l3.700 7.700 8.400 1.100-6.200 5.900 1.600 8.400L16 22.500l-7.500 4.100 1.600-8.400-6.200-5.900 8.400-1.100z"/>', `<path d="M16 22.500l7.500 4.100-1.600-8.400z" fill="${S}" opacity=".45"/><path d="M12.600 13l-3.800.6" stroke="${B}" stroke-width="2" fill="none"/>`],
  balle: ['<circle cx="16" cy="18" r="9.500"/>', '<path d="M8.500 12.500c5 3 5 8 0 11.500M23.500 12.500c-5 3-5 8 0 11.500" stroke="#fff" stroke-width="1.800" fill="none"/><ellipse cx="12.500" cy="12.800" rx="2.600" ry="1.500" fill="#fff9"/>'],
  bille: ['<circle cx="16" cy="18" r="9.500"/>', `<path d="M9 21c5-9 9 3 14-5-1 9-9 12-14 5z" fill="#fff" opacity=".7"/><ellipse cx="12.500" cy="12.800" rx="2.800" ry="1.700" fill="#fffc"/>`],
  bulle: ['<circle cx="16" cy="17" r="10"/>', `<circle cx="16" cy="17" r="7.500" fill="#fff" opacity=".28"/><path d="M9.500 15c.8-3 2.600-4.800 5.200-5.500" stroke="#fff" stroke-width="2.200" fill="none"/><circle cx="21" cy="22" r="1.500" fill="#fff"/>`],
  ballon: ['<circle cx="16" cy="18" r="9.800"/>', '<path d="M16 13.500l4.300 3.100-1.600 5h-5.400l-1.600-5zM16 8.300v3M6.500 17.500l3-1.200M25.500 17.500l-3-1.200M10.500 26l1.600-2.600M21.500 26l-1.600-2.600" fill="#3a2a5c" stroke="#3a2a5c" stroke-width="1.500"/>'],
  roue: ['<circle cx="16" cy="18" r="9.500"/>', `<circle cx="16" cy="18" r="4.300" fill="#fff6da"/><circle cx="16" cy="18" r="1.700" fill="${S}"/><path d="M9.500 14.500c1-2 2.500-3.300 4.500-4" stroke="${B}" stroke-width="2" fill="none"/>`],
  cerise: ['<circle cx="10.500" cy="22" r="6"/><circle cx="22" cy="23" r="5.600"/>', `<path d="M10.500 17C12 11 15 7 20 5c-1 5 1 9 2 13" stroke="#5a8f3c" stroke-width="2" fill="none"/><path d="M20 5c3-2 6-1.500 8 .5-2.500 2.500-5.500 2.500-8-.5z" fill="#6cc65a"/><circle cx="8.600" cy="20" r="1.500" fill="#fffa"/><circle cx="20.300" cy="21.200" r="1.300" fill="#fffa"/>`],
  pomme: ['<path d="M16 12c-3-3-10-1.500-10 6 0 6 4 10 7 10 1.500 0 2-.7 3-.7s1.500.7 3 .7c3 0 7-4 7-10 0-7.500-7-9-10-6z"/>', '<path d="M16 12c0-3 .5-5 2-7" stroke="#7a4a2c" stroke-width="2" fill="none"/><path d="M17.500 8c2-3 5-3.500 7.500-2.500-1 3-4.500 4-7.500 2.500z" fill="#6cc65a"/><ellipse cx="10.300" cy="16.500" rx="1.700" ry="2.600" fill="#fff9"/>'],
  tomate: ['<path d="M16 9c6.500-1 11 3 11 9.500S22 28 16 28 5 25 5 18.500 9.500 8 16 9z"/>', '<path d="M16 10.500l-5-2.500 4 .3.800-3.800 1.200 3.700 4.200-.7z" fill="#4faf4c" stroke="#4faf4c" stroke-width="1.600"/><ellipse cx="10" cy="16" rx="1.800" ry="2.600" fill="#fff9"/>'],
  biscuit: ['<circle cx="16" cy="18" r="10"/>', '<g fill="#6b3b25"><circle cx="12" cy="14.500" r="1.700"/><circle cx="19.500" cy="13.500" r="1.500"/><circle cx="21" cy="20.500" r="1.800"/><circle cx="14.500" cy="22.500" r="1.700"/><circle cx="15.800" cy="17.700" r="1.200"/></g><path d="M8.600 15.500c.6-1.800 1.600-3.200 3-4.200" stroke="#fff7" stroke-width="1.800" fill="none"/>'],
  nuage: ['<path d="M9 25a5.500 5.500 0 0 1-.5-11A7.500 7.500 0 0 1 22.500 12 6.600 6.600 0 0 1 23.500 25z"/>', '<path d="M9 25a5.500 5.500 0 0 1-5-4c5 2.500 17 2.500 24.500-.5A6.500 6.500 0 0 1 23.500 25z" fill="#9fc6ee" opacity=".8"/>'],
  cle: ['<path d="M16 3a6.500 6.500 0 0 0-2.400 12.500V28h4.800v-2.200h3.200v-4h-3.200v-6.300A6.500 6.500 0 0 0 16 3z"/>', `<circle cx="16" cy="9.300" r="2.500" fill="#5b3b7c"/><path d="M11.800 8c.4-1.300 1.200-2.200 2.300-2.700" stroke="${B}" stroke-width="1.600" fill="none"/>`],
  crayon: ['<path d="M11.500 12h9v16h-9zM11.500 12L16 3l4.500 9z"/>', `<path d="M11.500 12L16 3l4.500 9z" fill="#ffe2b8"/><path d="M14.400 6.200L16 3l1.600 3.200z" fill="${S}"/><path d="M17.500 12h3v16h-3z" fill="${S}" opacity=".4"/><path d="M13.500 14v11" stroke="${B}" stroke-width="1.500"/>`],
  drapeau: ['<path d="M9 5c5-2.500 9 2.500 16 0v12c-7 2.500-11-2.500-16 0z"/>', `<path d="M9 4v25" stroke="#7a4a2c" stroke-width="2.600"/><path d="M10.200 6.500c2-.8 3.600-.5 5.300 0v5c-1.700-.5-3.300-.8-5.300 0zM15.500 11.500c1.800.6 4 1 6 .6v5.200c-2 .3-4.200-.2-6-.8z" fill="#fff" opacity=".85"/>`],
  fanion: ['<path d="M11 4l14 6-14 6z"/>', `<path d="M11 3v26" stroke="#fff6da" stroke-width="2.600"/><path d="M12.500 13.500L23 10l-10.500 5z" fill="${S}" opacity=".5"/>`],
  brique: ['<rect x="6" y="10" width="20" height="17" rx="3.500"/>', `<path d="M8 25.500c4 1.500 14 1.500 17 0V22H8z" fill="${S}" opacity=".45"/><path d="M12 14.500h8M12 14.500v4" stroke="#fff8" stroke-width="2" fill="none"/>`],
  tache: ['<path d="M16 5c3 0 3 4 5.500 4.500S27 9 27.500 12s-3.500 3.500-3 6 4 4 2 6.500-4.800-.5-7 .5-2.500 4-5 3.500-1-3.500-3-5-6 .5-6.500-2.500S9 17.500 9 15 5.500 10.500 7.500 8.500 12 10 13 9s.5-4 3-4z"/>', '<ellipse cx="13.500" cy="13.500" rx="2.600" ry="1.700" fill="#fffa"/><circle cx="26" cy="5.500" r="1.800" fill="var(--j)"/>'],
  bouton: ['<circle cx="16" cy="18" r="9.800"/>', `<circle cx="16" cy="18" r="6.800" fill="none" stroke="${S}" stroke-width="1.300" opacity=".6"/><g fill="#a3286c"><circle cx="13.600" cy="15.600" r="1.350"/><circle cx="18.400" cy="15.600" r="1.350"/><circle cx="13.600" cy="20.400" r="1.350"/><circle cx="18.400" cy="20.400" r="1.350"/></g>`],
  feuille: ['<path d="M16 29C6 24 6 11 16 3c10 8 10 21 0 26z"/>', `<path d="M16 29V9M16 16l4-3.500M16 21l-4.500-4" stroke="${S}" stroke-width="1.600" fill="none" opacity=".7"/><path d="M11 13c.5-2 1.500-3.800 2.800-5.200" stroke="${B}" stroke-width="1.700" fill="none"/>`],
  note: ['<path d="M12 6l13-3v17.500a4.500 4 0 1 1-3-3.700V9.500l-7 1.700v12.300a4.500 4 0 1 1-3-3.700z"/>', `<ellipse cx="9" cy="22.500" rx="1.500" ry="1" fill="${B}"/><ellipse cx="19" cy="19.700" rx="1.500" ry="1" fill="${B}"/>`],
  goutte: ['<path d="M16 3c5 7 9 11 9 16a9 9 0 0 1-18 0c0-5 4-9 9-16z"/>', '<path d="M11 19.500c0 2.700 1.500 4.700 3.800 5.400" stroke="#fffc" stroke-width="2.200" fill="none"/>'],
  maison: ['<path d="M16 4l12 10h-3v14H7V14H4z"/>', `<path d="M7 14h18v14H7z" fill="#fff0d2"/><path d="M13.300 28v-6.500a2.700 2.700 0 0 1 5.400 0V28z" fill="${S}"/><path d="M16 4l12 10H4z" fill="var(--j)"/><circle cx="16" cy="10.700" r="1.500" fill="#fff0d2"/>`],
  piece: ['<circle cx="16" cy="18" r="9.800"/>', `<circle cx="16" cy="18" r="6.600" fill="none" stroke="${S}" stroke-width="1.500" opacity=".6"/><path d="M16 14.300l1.200 2.500 2.700.3-2 1.900.5 2.700-2.400-1.300-2.400 1.300.5-2.700-2-1.900 2.700-.3z" fill="#fff6d0"/>`],
  pasteque: ['<path d="M3.500 13h25a12.500 12.500 0 0 1-25 0z"/>', '<path d="M3.500 13h2.800a9.700 9.700 0 0 0 19.400 0h2.800a12.500 12.500 0 0 1-25 0z" fill="#4faf4c"/><g fill="#5a2230"><ellipse cx="11.500" cy="16.500" rx=".9" ry="1.500"/><ellipse cx="16" cy="19" rx=".9" ry="1.500"/><ellipse cx="20.500" cy="16.500" rx=".9" ry="1.500"/></g>'],
  lune: ['<path d="M20 4a12.500 12.500 0 1 0 8 19.500A11.500 11.500 0 0 1 20 4z"/>', `<path d="M9 14c.6-2.300 1.900-4.300 3.800-5.700" stroke="${B}" stroke-width="2" fill="none"/><circle cx="12.500" cy="20.500" r="1.700" fill="${S}" opacity=".3"/>`],
  carte: ['<rect x="8" y="4" width="16.500" height="24" rx="3.500" transform="rotate(8 16 16)"/>', `<rect x="10.500" y="6.700" width="11.500" height="18.600" rx="2" fill="none" stroke="#fff" stroke-width="1.300" opacity=".75" transform="rotate(8 16 16)"/><path d="M16.200 11.500l1.500 3 3.300.5-2.400 2.300.6 3.300-3-1.600-3 1.600.6-3.300-2.400-2.300 3.300-.5z" fill="#ffd64d"/>`],
  flamme: ['<path d="M16 3c1 6 8 8 8 16a8 8.500 0 0 1-16 .5C8 15 11 14 11.500 10c2.500 1 3 3 3 5 2-3 2.500-7 1.500-12z"/>', '<path d="M16.500 15c.5 3 3.500 4 3.500 7.500a4 4.300 0 0 1-8 0c0-2.300 1.500-3 2-5 1 .5 1.500 1 1.700 2 .8-1.300 1-3 .8-4.500z" fill="#fff0a8"/>'],
  champignon: ['<path d="M16 5c7.500 0 12 5 12 10 0 2.500-3 3-7.500 3l.8 7.500c.2 2-1.300 3-5.300 3s-5.500-1-5.300-3l.8-7.500C7 18 4 17.500 4 15 4 10 8.500 5 16 5z"/>', '<path d="M11.500 18h9l.8 7.500c.2 2-1.300 3-5.300 3s-5.500-1-5.300-3z" fill="#fff0d8"/><g fill="#fff6e0"><circle cx="11" cy="11.500" r="2.200"/><circle cx="19" cy="9.500" r="1.800"/><circle cx="22.500" cy="14" r="1.500"/><circle cx="16" cy="14.300" r="1.300"/></g>'],
  grelot: ['<path d="M16 5.500a3 3 0 0 1 2.500 4.500 9.500 9.500 0 1 1-5 0A3 3 0 0 1 16 5.500z"/>', `<path d="M7 18h18" stroke="${S}" stroke-width="1.600" opacity=".7"/><path d="M16 21.500v5M13 21.500h6" stroke="#5b3318" stroke-width="2.200"/><path d="M9.300 15c.7-1.700 1.900-2.900 3.500-3.500" stroke="${B}" stroke-width="2" fill="none"/>`],
};
const jeton = n => { const [f, d, avant = ''] = JETONS[n]; return `<symbol id="jeton" viewBox="0 0 32 32"><g fill="#fffaf0" stroke="#fffaf0" stroke-width="4.500" stroke-linejoin="round">${f}</g>${avant}<g fill="var(--j)">${f}</g><g stroke-linecap="round" stroke-linejoin="round">${d}</g></symbol>`; };

/* ── Ce que chaque moteur demande ── */
const P = JSON.parse(readFileSync('projets.json', 'utf8')), lit = f => readFileSync(f, 'utf8'), TROIS = 'commun/three-0.170.0/build/three.module.min.js';
const vers = (de, m) => m === 'three' ? 'commun/rendu/three.js' : m.startsWith('three/addons/') ? 'commun/three-0.170.0/jsm/' + m.slice(13) : m.startsWith('.') ? join(dirname(de), m).replace(/\\/g, '/') : null; // le reste (Rapier) arrive après, ou à la demande
// les imports au début des fichiers, de proche en proche ; ceux qui attendent un geste ou un moment (`import(…)`) sont ajoutés un par un, plus bas
function suivre(f, S = new Set()) { if (!f || S.has(f) || !existsSync(f)) return S; S.add(f); if (!f.includes('three.module')) for (const [, m] of lit(f).matchAll(/^\s*(?:import|export)\b[^'"();]*?(?:from\s*)?['"]([^'"]+)['"]/gm)) suivre(vers(f, m), S); return S; }
function besoins(j) {
  const d = `games/${j}/`, base = suivre(d + (j === 'froufrou' ? 'js/demarrer.js' : 'main.js')), t = lit(d + (j === 'froufrou' ? 'js/demarrer.js' : 'main.js')), js = suivre(d + (j === 'froufrou' ? 'js/game.js' : 'jeu.js')), T = 'commun/rendu/theatre/'; let rust;
  if (/choisirMoteur\(/.test(t)) { const m = /choisirMoteur\((.*)\)/.exec(t)[1], tetes = /tetes: \[([^\]]*)\]/.exec(m)?.[1].match(/\w+/g) || [], betes = [...(/betes: \{([^}]*)\}/.exec(m)?.[1] || '').matchAll(/: '(\w+)'/g)].map(x => x[1]); rust = suivre('commun/rendu/theatre.js', new Set(js)); if (/poussieres:/.test(m)) suivre('commun/rendu/poussieres.js', rust); for (const f of [T + 'moteur.js', T + 'moteur_bg.wasm', T + 'feuilles.bin', T + `programmes-${j}.txt`, ...tetes.map(n => T + `tete-${n}.bin`), ...betes.map(n => T + n + '.bin')]) if (existsSync(f)) rust.add(f); }
  else { const r = d + 'rust/'; rust = suivre(existsSync(r + 'jeu.js') ? r + 'jeu.js' : d + 'jeu.js'); for (const f of readdirSync(r)) if (f === 'moteur.js' || f === 'moteur_bg.wasm' || /^(parc|rives|formes|zou|plateaux|paf|complet|leger)\.bin$/.test(f) || j === 'houla' && f === 'animaux.bin') rust.add(r + f); }
  // la version JavaScript de Froufrou a sa bibliothèque réduite
  if (j === 'froufrou') { js.delete('commun/rendu/three.js'); js.delete(TROIS); rust.delete('games/froufrou/vendor/three.min.js'); suivre('commun/rendu/three.js', rust); }
  if (/choisirMoteur|avecSecours|ouvrirJeu|moteur\.js/.test(t)) rust.add('commun/rendu/devancer.js'); if (existsSync(d + 'programmes.json')) rust.add(d + 'programmes.json'); const sauf = L => [...L].filter(f => !base.has(f)); return { tous: [...base], rust: sauf(rust), js: sauf(js) };
}

/* ── Dans les pages ── */
const NOMS = { patatras: 'skate', paf: 'padel' }, hors = j => relative(`games/${j}`, '.').replace(/\\/g, '/') + '/', court = (j, L) => L.map(f => relative(`games/${j}`, f).replace(/\\/g, '/')), css = c => c.replace(/\s+/g, ' ').trim();
// avant les feuilles de style : un script qui les suit attendrait leur arrivée
const PARTIR = `(D=>{let g;try{g=localStorage.getItem('recre:moteur')}catch{}const v=document.documentElement.dataset.version,m=/[?&]moteur=(js|rust)\\b/.exec(location.search)?.[1]||(v==='rust'||v==='leger'?v:g==='js'||g==='rust'?g:D.moteur);const doigt=matchMedia('(pointer: coarse)').matches||/[?&]tactile\\b/.test(location.search);for(const f of D.tous.concat(D[m==='rust'&&navigator.gpu?'rust':'js'])){if((doigt?/complet\\.bin$/:/leger\\.bin$/).test(f))continue;const l=document.createElement('link'),b=/\\.(bin|wasm|txt|json)$/.test(f);l.rel=b?'preload':'modulepreload';if(b){l.as='fetch';l.crossOrigin='';if(f===D.programmes)l.fetchPriority='high'}l.href=f;document.head.append(l)}if(m==='rust'&&navigator.gpu&&D.avance){const s=document.createElement('script');document.getElementById('avance').dataset.programmes=D.programmes||'';s.type='module';s.async=true;s.src=D.avance;document.head.append(s)}})(JSON.parse(document.getElementById('avance').textContent))`;
const poser = (t, nom, quoi, ou) => { const a = `<!-- chargement:${nom} -->`, z = `<!-- /chargement:${nom} -->`, bloc = `${a}\n${quoi}\n${z}`, i = t.indexOf(a), f = t.indexOf(z); return i >= 0 ? t.slice(0, i) + bloc + t.slice(f + z.length) : ou(t, bloc); };
const B_ = {}; let faux = 0, n = 0; const verifier = process.argv.includes('--verifier');
for (const page of [...P.filter(p => !p.bientot).map(p => p.lien.split('/')[1]), ...Object.keys(PAREILS)]) {
  const j = PAREILS[page] || page, E = ECRANS[j], f = `games/${page}/index.html`, avant = lit(f), pere = hors(page); if (!E) { console.log(`✗ ${j} : décrire son écran dans ECRANS (outils/chargement.mjs)`); faux++; continue; }
  const C = /\.charge\s*\{([^}]*)\}/.exec(j === 'froufrou' ? '.charge{background:radial-gradient(circle at 50% 38%,#ffc3e6,#ff86c4 46%,#8a3fae);color:#fff}' : lit(`games/${j}/style.css`))?.[1] || '', ciel = /background:([^;]+)/.exec(C)?.[1], ink = /--ink:([^;}]+)/.exec(existsSync(`games/${j}/style.css`) ? lit(`games/${j}/style.css`) : '')?.[1] || '#17121f', encre = E.encre || (/(?:^|;)color:([^;]+)/.exec(C)?.[1] || '#fff').replace('var(--ink)', ink);
  const b = B_[j] ||= besoins(j), D = { moteur: P.find(p => p.lien === `games/${j}/`).moteurs[0], tous: court(page, b.tous), rust: court(page, b.rust), js: court(page, b.js) }; D.programmes = D.rust.find(f => f.endsWith('programmes.json')); if (D.programmes) D.avance = [...D.rust, ...D.tous].find(f => f.endsWith('rendu/devancer.js'));
  const entete = `<script type="application/json" id="avance">${JSON.stringify(D)}</script>\n<script>${PARTIR}</script>\n<link rel="stylesheet" href="${pere}commun/attente.css">`;
  const corps = `<div id="attente" class="at-${E.geste}${E.buste ? ' at-buste' : ''}" style="--ciel:${css(ciel)};--encre:${encre};--sol:${E.sol};--j:${E.j}${E.d ? `;--d:${E.d}` : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Le jeu se prépare"><div class="at-monde"><i class="at-halo"></i><i class="at-loin"></i><i class="at-terre"></i><i class="at-sol"></i><i class="at-trou"></i><i class="at-ombre"></i><div class="at-place"><div class="at-geste"><img src="${pere}portail/img/heros/${j}.webp" alt="" fetchpriority="high"${E.h ? ` style="height:${E.h * 100}%"` : ''}></div></div><div class="at-pas">${'<i><svg><use href="#jeton"/></svg></i>'.repeat(8)}</div><div class="at-air">${'<i></i>'.repeat(6)}</div></div><p class="at-mot">${E.mot.replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')}</p><svg width="0" height="0" style="position:absolute" aria-hidden="true">${jeton(E.jeton)}</svg></div>`;
  let t = avant.replace(/<link rel="modulepreload"[^>]*>\n?/g, ''); t = poser(t, 'avance', entete, (t, b) => { const i = t.search(/<link rel="stylesheet"/); const k = t.indexOf('</script>', t.search(/type="importmap"|<script>\(\(\) =>/)) + 9; if (t.includes('importmap') && k > i) { const im = t.slice(t.lastIndexOf('<script', k - 10), k); t = t.replace(im + '\n', '').replace(im, ''); return t.replace(/<link rel="stylesheet"/, `${im}\n${b}\n<link rel="stylesheet"`); } return t.replace(/<link rel="stylesheet"/, b + '\n<link rel="stylesheet"'); });
  t = poser(t, 'ecran', corps, (t, b) => t.replace(/(<body[^>]*>)/, `$1\n${b}`)); n++;
  if (t !== avant) { if (verifier) { faux++; console.log(`✗ ${f} n'est plus à jour : node outils/chargement.mjs`); } else writeFileSync(f, t); }
  if (!existsSync(`portail/img/heros/${j}.webp`)) { faux++; console.log(`✗ portail/img/heros/${j}.webp absent : node outils/cubes.mjs ${j}`); }
}
if (!faux) console.log(`✓ ${n} pages : écran de chargement et téléchargements groupés`); process.exit(faux ? 1 : 0);
