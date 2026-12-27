// Les commandes : de plus en plus longues, pressées et absurdes. n : numéro du plat dans la partie.
import { rnd, tire, melange, borne } from './formes.js';
import { PAR } from './garnitures.js';

const CREPE = ['#4a1f0e', '#d4142e', '#c9701a', '#3d2a9c', '#5f9c1f'], TOMATE = '#d3260c', FOLLES = ['#ff5fa8', '#2f7fe0', '#58b530', '#4a1f0e', '#8a4be0'];
export function recette(n) {
  const c = n === 0 ? { type: 'crepe', liste: [['fraise', 3]] } : n === 1 ? { type: 'pizza', liste: [['tomate', 3], ['champignon', 2]] } : n === 2 ? { type: 'crepe', liste: [['banane', 3], ['cerise', 1]], sauce: CREPE[0], creme: 1 } : n === 3 ? { type: 'pizza', liste: [['canard', 1], ['olive', 3]] } : hasard(n);
  const pizza = c.type === 'pizza'; c.liste = c.liste.map(([k, q]) => ({ k, n: q })); c.sauce ||= pizza ? TOMATE : null; c.lance = pizza && n > 3 && Math.random() < .5; c.coupe = pizza && n > 2 && Math.random() < .6 ? 1 + (Math.random() * 2.4 | 0) : 0;
  const leurres = n < 2 ? 0 : n < 5 ? 1 : 2, pris = c.liste.map(q => q.k), autres = melange([...PAR[pizza ? 'sale' : 'sucre'], ...(n > 3 ? PAR.fou : [])].filter(k => !pris.includes(k))); c.bols = melange([...pris, ...autres.slice(0, Math.min(leurres, 5 - pris.length))]);
  // l'enchaînement des gestes
  c.pas = pizza ? [c.lance ? ['saute', 1] : ['roule'], ['sauce'], ['secoue', 'fromage'], ['garnit'], ['four'], ...(c.coupe ? [['coupe', c.coupe]] : []), ['sert']] : [['pate'], ['saute', c.double ? 2 : 1], ...(c.sauce ? [['sauce']] : []), ...(c.sucre ? [['secoue', 'sucre']] : []), ['garnit'], ...(c.creme ? [['creme']] : []), ['sert']];
  const D = { pate: 4, saute: 5, sauce: 3.6, secoue: 4, garnit: 2.5, creme: 3.5, four: 7.5, coupe: 3, roule: 4.5, sert: 2 }; let t = 3; for (const [g, q] of c.pas) t += D[g] * (g === 'saute' ? q : 1); for (const q of c.liste) t += q.n * .75; c.temps = t * Math.max(.52, 1.75 * .957 ** n); return c;
}
function hasard(n) {
  const pizza = n % 2 ? Math.random() < .75 : Math.random() < .3, folie = borne((n - 2) * .13, 0, .85), sortes = n < 7 ? 2 : Math.random() < .5 ? 3 : 2 + (n > 10) * 2, l = [], pris = new Set();
  for (let i = 0; i < Math.min(4, sortes); i++) { const fou = i === 0 ? n % 2 || Math.random() < folie : Math.random() < folie, envers = n > 5 && Math.random() < .25; let k; do k = tire(PAR[fou ? 'fou' : pizza !== envers ? 'sale' : 'sucre']); while (pris.has(k)); pris.add(k); l.push([k, fou ? tire([1, 1, 2]) : tire([2, 3, 3, 4])]); }
  return { type: pizza ? 'pizza' : 'crepe', liste: l, sauce: pizza ? (Math.random() < folie * .6 ? tire(FOLLES) : TOMATE) : Math.random() < .65 ? tire(CREPE) : null, creme: Math.random() < .45, sucre: Math.random() < .35, double: n > 5 && Math.random() < .4 };
}
