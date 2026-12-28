// « Ouste » : les règles du combat, sans affichage. On ne blesse personne : on fait fondre la mauvaise humeur des Ronchons, et eux essaient d'entamer notre bonne humeur.
export const BESOINS = { faim: 'gateau', ennui: 'rire', chaud: 'eau' }; // ce qui calme chaque plainte
export const HEROS = {
  pirouette: { nom: 'Pirouette', espece: 'renard', coul: '#2fae7a', genre: 'rire', pv: 22, force: 6, vit: 12, base: 'guili', special: 'farce' },
  biscotte: { nom: 'Biscotte', espece: 'ours', coul: '#ff6b57', genre: 'gateau', pv: 30, force: 7, vit: 8, base: 'tarte', special: 'gouter' },
  mousse: { nom: 'Mousse', espece: 'raton', coul: '#2f9fe8', genre: 'eau', pv: 25, force: 6, vit: 10, base: 'seau', special: 'bulle' },
};
// cout en étoiles ; vise : 'un' ou 'tous' les Ronchons, ou 'amis'
export const GESTES = {
  guili: { nom: 'Guili-guili', genre: 'rire', cout: 0, vise: 'un', k: 1, dit: 'Contre l’ennui' },
  tarte: { nom: 'Tarte volante', genre: 'gateau', cout: 0, vise: 'un', k: 1, dit: 'Contre la faim' },
  seau: { nom: 'Seau d’eau', genre: 'eau', cout: 0, vise: 'un', k: 1, dit: 'Contre la chaleur' },
  farce: { nom: 'Grande farce', genre: 'rire', cout: 3, vise: 'tous', k: 1.15, dit: 'Fait rire tout le monde' },
  gouter: { nom: 'Goûter', genre: 'gateau', cout: 3, vise: 'amis', k: 1.5, dit: 'Redonne le sourire à l’équipe' },
  bulle: { nom: 'Grosse bulle', genre: 'eau', cout: 3, vise: 'amis', k: 0, dit: 'Protège toute l’équipe' },
};
// change : le chef change de plainte tous les n tours ; colere : tous les n tours, il s'en prend à toute l'équipe
export const RONCHONS = {
  piquou: { nom: 'Piquou', besoin: 'faim', pv: 28, force: 7, vit: 9 },
  bougonnet: { nom: 'Bougonnet', besoin: 'ennui', pv: 24, force: 6, vit: 11 },
  bouillotte: { nom: 'Bouillotte', besoin: 'chaud', pv: 38, force: 10, vit: 8 },
  ronchon: { nom: 'Le Grand Ronchon', besoin: 'faim', pv: 165, force: 15, vit: 14, change: 3, colere: 3, chef: 1 },
};
export const RENCONTRES = [
  { qui: ['bougonnet', 'piquou'], special: false },
  { qui: ['bouillotte', 'bougonnet', 'piquou'], special: true },
  { qui: ['ronchon'], special: true },
];
export const MAX = 6, PARFAIT = .11, BIEN = .24; // étoiles ; fenêtres de l'anneau, en secondes
export const juger = e => Math.abs(e) <= PARFAIT ? 2 : Math.abs(e) <= BIEN ? 1 : 0;

export const equipe = () => Object.entries(HEROS).map(([id, h]) => ({ id, ...h, heros: true, max: h.pv, niveau: 1 }));
// monter d'un niveau : un peu plus de sourire, un peu plus de force
export function grandir(E) { for (const h of E) { h.niveau++; h.max += 5; h.force += 1.5; h.pv = h.max; h.bulle = 0; } }

export class Combat {
  constructor(E, n, hasard = Math.random) {
    this.E = E; this.n = n; this.hasard = hasard; this.special = RENCONTRES[n].special; this.etoiles = this.special ? 3 : 0; this.tour = null;
    this.R = RENCONTRES[n].qui.map((id, i) => ({ id, i, ...RONCHONS[id], max: RONCHONS[id].pv, tours: 0, etonne: 0 }));
    for (const h of E) h.bulle = 0; for (const a of [...E, ...this.R]) a.t = 100 / a.vit * (a.heros ? .5 : 1);
  }
  get amis() { return this.E.filter(a => a.pv > 0); }
  get grognons() { return this.R.filter(a => a.pv > 0); }
  get fini() { return !this.grognons.length ? 'gagne' : !this.amis.length ? 'perdu' : null; }
  // les prochains à jouer, sans rien changer
  ordre(n = 6) { const L = [...this.amis, ...this.grognons].map(a => ({ a, t: a.t })), O = []; while (O.length < n && L.length) { const m = L.reduce((x, y) => y.t < x.t ? y : x); O.push(m.a); m.t += 100 / m.a.vit; } return O; }
  suivant() { const a = this.ordre(1)[0]; a.t += 100 / a.vit; this.tour = a; return a; }
  peut(h, g) { const G = GESTES[g]; return G.cout <= this.etoiles && (!G.cout || this.special); }
  // un geste d'un héros ; anneau : 0 raté, 1 bien, 2 parfait. Rend ce qui arrive à chacun.
  jouer(h, g, cible, anneau = 0) {
    const G = GESTES[g], L = []; this.etoiles = Math.min(MAX, this.etoiles - G.cout + (G.cout ? 0 : 1 + (anneau === 2 ? 1 : 0)));
    if (g === 'gouter') for (const a of this.E) { const p = Math.round(h.force * G.k * [1, 1.25, 1.5][anneau]), av = a.pv; a.pv = Math.min(a.max, a.pv + p); L.push({ a, soin: a.pv - av, reveil: !av }); }
    else if (g === 'bulle') for (const a of this.amis) { a.bulle = anneau === 2 ? 2 : 1; L.push({ a, bulle: a.bulle }); }
    else for (const a of G.vise === 'tous' ? this.grognons : [cible]) { const juste = BESOINS[a.besoin] === G.genre, d = Math.max(1, Math.round(h.force * G.k * [1, 1.3, 1.6][anneau] * (juste ? 2 : .75))); a.pv = Math.max(0, a.pv - d); if (juste && anneau === 2 && !a.chef) a.etonne = 1; L.push({ a, d, juste, content: !a.pv, etonne: a.pv > 0 && a.etonne }); }
    return L;
  }
  // ce que prépare un Ronchon : { a, repos } ou { a, cibles, colere }
  preparer(a) {
    if (a.etonne) { a.etonne = 0; return { a, repos: true }; } a.tours++; const V = this.amis;
    if (a.colere && a.tours % a.colere === 0) return { a, cibles: V, colere: true };
    return { a, cibles: [V[this.hasard() * V.length | 0]] };
  }
  // anneau du joueur : 2 esquive, 1 encaisse la moitié, 0 tout
  subir(p, anneau = 0) { return p.cibles.map(h => { if (h.bulle) { h.bulle--; return { a: h, bulle: true }; } const d = anneau === 2 ? 0 : Math.max(1, Math.round(p.a.force * (p.colere ? .85 : 1) * (anneau ? .5 : 1) * (.9 + this.hasard() * .2))); h.pv = Math.max(0, h.pv - d); return { a: h, d, esquive: !d, boude: !h.pv }; }); }
  // après son tour, le chef trouve une nouvelle raison de râler
  changer(a) { if (!a.change || a.tours % a.change) return null; const L = Object.keys(BESOINS).filter(b => b !== a.besoin); return a.besoin = L[this.hasard() * L.length | 0]; }
  // le conseil d'un joueur sensé (essais, et main tendue au débutant)
  conseil(h) {
    const S = h.special, bas = this.amis.reduce((s, a) => s + a.pv / a.max, 0) / 3; if (this.peut(h, S)) { if (S === 'gouter' && bas < .62) return { g: S }; if (S === 'bulle' && this.R[0].chef && this.amis.every(a => !a.bulle)) return { g: S }; if (S === 'farce' && this.grognons.length > 1) return { g: S }; }
    const L = this.grognons, j = L.filter(a => BESOINS[a.besoin] === h.genre); return { g: h.base, cible: (j.length ? j : L).reduce((a, b) => b.pv < a.pv ? b : a) };
  }
}
