// Ce que chaque page pose sur la table. Une page rend plusieurs dispositions possibles, chacune faite de rangées { L: objets, d: profondeur, g: écart } ; la table garde celle qui remplit le mieux l'écran.
import { idDe, joues, SECRETS, secrets } from './carnet.js';
import { vitrine } from './tris.js';
import { NOMS as ANIMAUX } from '../app/animaux/noms.js';
export const NOMS = { accueil: 'Accueil', jeux: 'Les jeux', concept: 'Le concept', chiffres: 'Les chiffres', carnet: 'Mon carnet', galerie: 'La galerie' };
const CONCEPT = [
  ['Compris en cinq secondes', 'Un geste, une idée, et c\'est parti. Facile au début, puis ça se corse.', '#ffb98a'],
  ['Pour tous les doigts', 'Au clavier, à la souris ou au doigt, sur ordinateur comme sur téléphone.', '#8fd3ee'],
  ['Rater, c\'est drôle', 'Une tour s\'écroule, un plateau valse : on rit, et on recommence aussitôt.', '#f7a6c4'],
  ['Un monde par jeu', 'Chacun a son lieu, sa lumière, ses animaux et sa musique.', '#a5df9c'],
  ['Jamais pareil', 'Les lieux, les animaux et les surprises changent d\'une partie à l\'autre.', '#c9b8ff'],
  ['Des secrets partout', 'Cette table en cache huit, le site simple quatre. Ton carnet les compte.', '#ffd25e'],
];
const couper = (L, c) => { const R = []; for (let i = 0; i < L.length; i += c) R.push(L.slice(i, i + c)); return R; };
const duree = t => t >= 36e5 ? Math.round(t / 3600).toLocaleString('fr-FR') + ' h' : t >= 7200 ? Math.round(t / 3600) + ' h' : Math.max(1, Math.round(t / 60)) + ' min';

export function creerPages({ projets, blocs, lettres, K, ajoute, chiffres, et, BL, BP, Q, chercher, trier, filtrer }) {
  const bloc = p => blocs.find(b => b.p === p), droit = o => { o.pose = null; return o; }, titre = portrait => { for (const l of lettres) { const e = portrait ? .8 : 1; if (l.e !== e) { l.e = e; l.dim = [l.t * e, l.t * e, l.t * e]; if (l.col) { const c = l.t * e * .08, k = l.t * e / 2 - c; l.col.setHalfExtents({ x: k, y: k, z: k }); l.col.setRoundRadius(c); } } } return { L: [...lettres.slice(0, 2), { w: .3 }, ...lettres.slice(2)], g: .12, d: portrait ? 1.15 : 1.45 }; }, mot = (...t) => ({ L: t.map(x => ({ mot: x[0], w: x[1] * BL + (x[1] - 1) * .3 })), g: .55, d: .66 });
  let animaux = null, ordre = null, cleO = '', plaques = null, barres = null, cleB = '', jetons = new Map();
  const pages = {
    accueil({ court, portrait }) {
      const { haut, nouveaux } = vitrine(projets, 3), B = nouveaux.map(p => droit(bloc(p))), A = haut.map(p => droit(bloc(p))), a = 'Notre sélection', n = B.length, N = 'Les nouveaux', r = L => ({ L, d: BP + .1 });
      const deux = [titre(portrait), mot([N, n]), r(B), ...(A.length ? [mot([a, 3]), r(A)] : [])], trois = [titre(portrait), mot([N, 3]), r(B.slice(0, 3)), r(B.slice(3)), ...(A.length ? [mot([a, 3]), r(A)] : [])], large = [titre(portrait), mot([N, 3], [a, 3]), { L: [...B.slice(0, 3), { w: 0 }, ...A], d: BP + .1, g: .28 }, r(B.slice(3))], file = [mot([N, n]), r(B), ...(A.length ? [mot([a, 3]), r(A)] : [])];
      return court ? [file, large.slice(1)] : portrait ? [trois] : [deux, large];
    },
    jeux({ petit }) {
      const cle = et.tri; if (cle !== cleO || pages.neuf || cle === 'explores' || cle === 'choix') { ordre = trier(projets, et.tri, chiffres()); cleO = cle; pages.neuf = false; }
      const F = filtrer(ordre, et.f), L = (et.q ? chercher(et.q, F).map(r => r.p) : F).map(p => droit(bloc(p))); if (!L.length) return [[{ L: [{ w: 7 }], d: 5 }]];
      const V = []; for (let c = Math.min(3, L.length); c <= Math.min(9, L.length); c++) V.push([...couper(L, c).map(r => ({ L: r, d: BP + (petit ? .17 : .26), g: petit ? .2 : .3 })), ...(L.length < 4 ? [{ L: [{ w: 8 }], d: 1.4 }] : [])]); return V; // peu de cubes : on ne grossit pas jusqu'à l'absurde
    },
    concept() { plaques ||= CONCEPT.map(([titre, dos, coul], i) => Object.assign(ajoute(K.plaque({ titre, dos, coul, l: 2.7, p: 1.75, ton: i - 3 })), { aide: 'Touche la plaque pour la retourner' })); const f = c => couper(plaques, c).map(L => ({ L, d: 2.02 })); return [f(3), f(2), f(6)]; },
    chiffres({ portrait }) {
      const C = chiffres(), T = C && projets.map(p => [p, C.jeux?.[idDe(p)]?.parties || 0]).sort((a, b) => b[1] - a[1]).filter(x => x[1]).slice(0, 8), cle = JSON.stringify(T?.map(x => [x[0].titre, x[1]])) + portrait;
      if (cle !== cleB || !barres) { // une rangée par jeu : son nom, puis autant de petits cubes que sa part du plus joué
        cleB = cle; const n = portrait ? 9 : 14, nf = v => Math.round(v).toLocaleString('fr-FR'), S = k => Object.values(C?.jeux || {}).reduce((a, g) => a + (g[k] || 0), 0);
        const pl = o => ajoute(K.plaque({ h: .36, ...o })), haut = T?.length ? [pl({ titre: nf(S('parties')), sous: 'parties jouées', coul: '#ffb98a', l: 2, p: 1.15 }), pl({ titre: duree(S('duree')), sous: 'de jeu', coul: '#8fd3ee', l: 2, p: 1.15 }), pl({ titre: nf(C.visites || 0), sous: 'visites', coul: '#f7a6c4', l: 2, p: 1.15 })] : [pl({ titre: 'Les chiffres font la sieste', dos: 'Ils reviendront quand il y aura du réseau.', coul: '#ffd25e', l: 4.4, p: 2 })];
        const tout = pl({ titre: 'Tous les détails', coul: '#a5df9c', l: portrait ? 2.6 : 2, p: portrait ? .7 : 1.15 }); tout.agir = () => { location.href = new URL(document.querySelector('#cubes .onglets [data-page=chiffres]').href.split('?')[0] + '?mode=simple'); }; tout.aide = 'Ouvrir la page complète des chiffres';
        const L = (T || []).map(([p, v]) => { const e = pl({ titre: p.titre, coul: p.couleur, l: 1.5, p: .5, h: .32 }); e.aide = `${p.titre} : ${nf(v)} parties`; return [e, ...Array.from({ length: Math.max(1, Math.round(n * v / T[0][1])) }, () => ajoute(K.petitCube(p.couleur)))]; });
        barres = [portrait ? { L: haut, d: 1.4, g: .14 } : { L: [...haut, tout], d: 1.45, g: .22 }, ...L.map(l => ({ L: l, d: .6, g: .045, gauche: true })), ...(portrait ? [{ L: [tout], d: .95 }] : [])];
      }
      return [barres];
    },
    carnet({ petit, portrait }) {
      const J = joues(), S = secrets(), B = projets.map(p => { const b = bloc(p), vu = J.has(idDe(p)); b.pose = vu ? null : () => Q(0, Math.random() * .09 - .045, 0).multiply(Q(Math.PI, 0, 0)); return b; }); // pas encore exploré : face cachée
      const R = Object.entries(SECRETS).map(([k, s]) => { const eu = !!S[k], cle = k + eu; if (!jetons.has(cle)) jetons.set(cle, ajoute(K.jeton(k, s, eu))); return jetons.get(cle); }), V = [];
      for (let c = 3; c <= 9; c++) V.push([...couper(B, c).map(L => ({ L, d: BP + (petit ? .17 : .24), g: petit ? .2 : .3 })), ...couper(R, portrait || c < 5 ? 6 : 12).map(L => ({ L, d: 1.06, g: .16 }))]); return V;
    },
    // un animal par plaque ; le toucher l'ouvre en trois dimensions, dans la page complète
    galerie() { const C = ['#ffb98a', '#8fd3ee', '#f7a6c4', '#a5df9c', '#c9b8ff', '#ffd25e']; animaux ||= [...Object.entries(ANIMAUX), ['image', 'Créer une image']].map(([k, titre], i) => { const o = ajoute(K.plaque({ titre, coul: C[(i + (i / 3 | 0)) % 6], l: 2.5, p: 1.35, ton: i - 4 })); o.aide = k === 'image' ? 'Un fond d\'écran avec tes personnages' : `Regarder ${titre} de tous les côtés`; o.agir = () => { location.href = document.querySelector('#cubes .onglets [data-page=galerie]').href.split(/[?#]/)[0] + '?mode=simple#' + k; }; return o; }); return [3, 2, 5].map(c => couper(animaux, c).map(L => ({ L, d: 1.62 }))); },
  };
  return pages;
}
