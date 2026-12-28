// Les espèces d'animaux : commerçant, aides et clients. peuple.js les dessine.
import { THREE, C, boule } from './formes.js';

const bande = (v, f) => Math.sin(v * f) > .35;
// c : pelage, m : museau, o : oreilles, n : truffe, fn : dessin du pelage sur la tête
export const ESPECES = {
  chat: { c: '#ff9a45', m: '#fff1dc', o: 'pointe', oi: '#ffb7b0', n: '#ff7f8f', moust: 1, voix: 620, fn: (q, x, y, z) => { if (y > .35 && Math.abs(x) < .5 && bande(x, 17)) q.set('#d9661a'); if (Math.abs(x) > .72 && bande(y, 14)) q.set('#d9661a'); } },
  ours: { c: '#a9683c', m: '#f0cfa0', o: 'ronde', oi: '#f0b78a', n: '#3a2020', voix: 190 },
  lapin: { c: '#fbf3f4', m: '#ffffff', o: 'longue', oi: '#ffb3c6', n: '#ff8fab', dents: 1, voix: 760 },
  cochon: { c: '#ffa9b8', m: '#ff8fa3', o: 'pliee', oi: '#ff8fa3', n: 'groin', voix: 330 },
  panda: { c: '#ffffff', m: '#ffffff', o: 'ronde', co: '#2d2838', oi: '#2d2838', n: '#2d2838', corps: '#2d2838', voix: 260, fn: (q, x, y, z) => { if (((Math.abs(x) - .4) / .25) ** 2 + ((y - .08) / .3) ** 2 < 1 && z > 0) q.set('#2d2838'); } },
  renard: { c: '#f0602c', m: '#fff3e4', o: 'pointe', co: '#e2521f', oi: '#4a2430', n: '#2d1a24', voix: 540, fn: (q, x, y, z) => { if (z > .1 && y < -.02 + Math.abs(x) * .55) q.set('#fff3e4'); } },
  pingouin: { c: '#2e3a66', m: '#ffb23d', o: '', n: 'bec', corps: '#2e3a66', voix: 480, fn: (q, x, y, z) => { if (z > .2 && ((Math.abs(x) - .3) / .42) ** 2 + ((y + .05) / .6) ** 2 < 1) q.set('#ffffff'); } },
  raton: { c: '#8f96ad', m: '#ffffff', o: 'pointe', oi: '#e8e8f4', n: '#2b2836', voix: 430, fn: (q, x, y, z) => { if (z > .1 && y > -.14 && y < .28 - Math.abs(x) * .12 && Math.abs(x) > .1) q.set('#3a3850'); else if (z > .1 && y >= .28 - Math.abs(x) * .12 && y < .44) q.set('#f4f5ff'); } },
  lion: { c: '#ffc35a', m: '#fff0cf', o: 'ronde', oi: '#ff9d5a', n: '#7a3320', crin: '#c9562a', voix: 220 },
  koala: { c: '#a9b4cb', m: '#d9e0ee', o: 'grande', oi: '#f3d9e4', n: 'gros', voix: 300 },
  souris: { c: '#c3bdd2', m: '#ffffff', o: 'grande', oi: '#ffb3c6', n: '#ff8fab', moust: 1, voix: 820 },
  loutre: { c: '#8f5f45', m: '#f7e2c4', o: 'ronde', oi: '#d9a98a', n: '#3a2020', moust: 1, voix: 400, fn: (q, x, y, z) => { if (z > 0 && y < -.12 + Math.abs(x) * .18) q.set('#f7e2c4'); } },
};
export const POIL = { cochon: .035, pingouin: .05, lapin: .13, ours: .13, lion: .10, koala: .14, souris: .07, loutre: .08 };
// une boule plus joufflue vers le bas
export const joufflue = n => { const g = boule(1, n), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), k = 1 + .10 * Math.exp(-(((y + .38) / .42) ** 2)) - .05 * Math.max(0, y); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * (1 + (k - 1) * .4)); } g.computeVertexNormals(); return g; };
export const IRIS = { chat: '#58a83a', lapin: '#c0506a', renard: '#d07a1e', raton: '#5a86d8', koala: '#8a5a3a', lion: '#c07a1a', pingouin: '#4a7ad0' , souris: '#8a5ad0', loutre: '#6a4a2a' };
export const CLIENTS = Object.keys(ESPECES), EPICIERS = ['chat', 'renard', 'panda', 'raton', 'koala', 'lapin', 'loutre', 'ours', 'cochon', 'pingouin'];
