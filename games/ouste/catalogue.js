// Ce que la page sait du jeu : les nombres viennent du moteur (tables.json), les mots de textes.js. `remplir` est appelé une fois, à l'ouverture.
import * as L from './textes.js';
export const HEROS = {}, GESTES = {}, RONCHONS = {}, ETATS = {}, OBJETS = {}, PAYS = [], N = 10, PLACES = 3, MAX = 6;
export const BESOINS = { faim: 'gateau', ennui: 'rire', chaud: 'eau', fatigue: 'musique', peur: 'lumiere' }; // ce qui calme chaque plainte
export const TEINTES = ['#c98a52', '#4fb87a', '#3f9fe8', '#a06af0', '#ffb52e'], CASES = ['outil', 'tenue', 'bonheur'], { NOMS_CASES, DURETES } = L;
export const IDS = ['val', 'plage', 'grotte', 'cimes', 'nuages']; // connus avant l'ouverture du moteur, pour choisir le premier décor
export function remplir(t) {
  for (const h of t.heros) { const [nom, role, dit] = L.HEROS[h.id]; HEROS[h.id] = { ...h, nom, role, dit }; }
  for (const g of t.gestes) { const [nom, dit] = L.GESTES[g.id]; GESTES[g.id] = { ...g, met: Object.fromEntries(g.met || []), nom, dit }; }
  for (const r of t.ronchons) RONCHONS[r.id] = { ...r, nom: L.RONCHONS[r.id] };
  for (const [id, bon] of t.etats) ETATS[id] = [L.ETATS[id], bon];
  for (const o of t.objets) { const [nom, dit] = L.OBJETS[o.id]; OBJETS[o.id] = { ...o, nom, dit }; }
  t.pays.forEach((p, c) => { const q = L.PAYS[c]; PAYS[c] = { id: p.id, nom: q.nom, etapes: p.etapes.map((e, n) => ({ ...e, combat: e.genre === 'combat' || e.genre === 'chef', nom: q.etapes[n].nom, avant: q.etapes[n].avant || [], apres: q.etapes[n].apres || [], options: q.etapes[n].options || [] })) }; });
}
export const etape = k => PAYS[k / N | 0].etapes[k % N];
