// Les commandes de « Bim » : qui appuie sur quoi, au clavier et au doigt.
// Au clavier, chacun a son côté ; les touches sont repérées par leur place (code), donc pareilles en AZERTY et en QWERTY.
// Plusieurs touches font la même action : si un clavier en bloque une, sa voisine marche.
import { touche } from './cadre.js';
const G0 = ['KeyA', 'KeyQ', 'KeyW', 'KeyZ'], D0 = ['KeyD', 'KeyE', 'KeyF', 'KeyS'], G1 = ['ArrowLeft', 'KeyJ', 'ArrowUp'], D1 = ['ArrowRight', 'KeyL', 'ArrowDown'];
export const TOUCHES = [{ g: G0, d: D0 }, { g: G1, d: D1 }], CODE = [{ g: 'KeyA', d: 'KeyD' }, { g: 'ArrowLeft', d: 'ArrowRight' }];
// le nom gravé sur les touches de ce clavier (« Q » en AZERTY, « A » en QWERTY)
export const NOMS = [{ g: 'Q', d: 'D' }, { g: '←', d: '→' }];
navigator.keyboard?.getLayoutMap?.().then(m => { NOMS[0].g = (m.get('KeyA') || 'q').toUpperCase(); NOMS[0].d = (m.get('KeyD') || 'd').toUpperCase(); }).catch(() => { });

// les boutons tenus par un joueur ; seul, on peut prendre n'importe quel côté du clavier, et la barre d'espace
export const lireTouches = (tenues, i, seul) => { const a = L => L.some(k => tenues.has(k)), T = TOUCHES; if (seul) return { g: a(T[0].g) || a(T[1].g), d: a(T[0].d) || a(T[1].d) || tenues.has('Space') }; return { g: a(T[i].g), d: a(T[i].d) }; };

// Au doigt : chaque joueur a sa moitié d'écran, qui est tout entière un bouton (ou deux). Les pastilles montrent où sont les pouces.
// Chaque zone suit ses propres doigts : deux joueurs peuvent appuyer exactement en même temps.
const TOUR = { '↶': 'M39 34a15 15 0 0 0-28-9M8 13l2 13 12-4', '↷': 'M9 34a15 15 0 0 1 28-9M40 13l-2 13-12-4', '←': 'M40 24H10M22 11 9 24l13 13', '→': 'M8 24h30M26 11l13 13-13 13' };
export function commandes({ pad, jeu, press }) {
  const Z = [0, 1].map(i => { const camp = document.createElement('div'); camp.className = 'b-camp j' + i; const L = ['g', 'd'].map(k => { const z = document.createElement('div'); z.className = 'b-zone ' + k; z.innerHTML = '<div class="b-past"><span></span></div>'; press(z, () => touche(CODE[i][k]), () => touche(CODE[i][k], 'keyup')); camp.append(z); return z; }); pad.append(camp); return L; }); let cle = '';
  return on => { const c = jeu.dbg.boutons(), n = [c.duo, c.b, c.bt, c.vu].join(); if (n !== cle) { cle = n; pad.classList.toggle('duo', c.duo); pad.classList.toggle('un', c.b < 2); pad.classList.toggle('cache', !c.vu); for (const L of Z) L.forEach((z, k) => { const t = c.b < 2 ? c.bt[0] : c.bt[k]; const s = z.firstChild.firstChild; if (TOUR[t]) s.innerHTML = `<svg viewBox="0 0 48 48"><path d="${TOUR[t]}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`; else s.textContent = t; }); } Z.forEach((L, i) => L.forEach((z, k) => { const e = c.e[i]; z.classList.toggle('on', c.b < 2 ? e.g || e.d : k ? e.d : e.g); z.classList.toggle('pret', !!c.pret[i]); })); };
}
