// La grille en nid d'abeille : trajectoires, accrochage, éclatements, chutes. Aucune image ici, tout se teste sans navigateur.
export const COLS = 10, H = Math.sqrt(3) / 2, BORD = COLS / 2 - .5; // bulles de diamètre 1 ; BORD : position extrême du centre d'une bulle
export const COULEURS = 6, ARC = 6, BOMBE = 7, ETOILE = 8;
const CONTACT = .88, ANGLE = 1.36; // un peu moins que le diamètre : on se faufile dans les trous d'une bulle
export const borner = a => Math.max(-ANGLE, Math.min(ANGLE, a));
const impair = r => r & 1, cle = (r, c) => r * 32 + c;

// Les rangs sont numérotés vers le haut : le rang neuf arrive avec le plus grand numéro, et rien ne change de parité.
export class Grille {
  constructor(alea = Math.random) { this.alea = alea; this.m = new Map(); this.haut = -1; this.bas = 0; } // bas : hauteur du rang 0
  cols(r) { return impair(r) ? COLS - 1 : COLS; }
  x(r, c) { return c - BORD + (impair(r) ? .5 : 0); }
  y(r) { return this.bas + r * H; }
  get(r, c) { return this.m.get(cle(r, c)); }
  get bulles() { return [...this.m.values()]; }
  existe(r, c) { return r <= this.haut && c >= 0 && c < this.cols(r); }
  autour(r, c) { const d = impair(r) ? 0 : -1; return [[r, c - 1], [r, c + 1], [r + 1, c + d], [r + 1, c + d + 1], [r - 1, c + d], [r - 1, c + d + 1]].filter(q => this.existe(...q)); }
  voisins(b) { return this.autour(b.r, b.c).map(q => this.get(...q)).filter(Boolean); }
  mettre(r, c, k) { const b = { r, c, k }; this.m.set(cle(r, c), b); return b; }
  oter(b) { this.m.delete(cle(b.r, b.c)); }
  plusBas() { let y = Infinity; for (const b of this.m.values()) y = Math.min(y, this.y(b.r)); return y; }

  // un rang complet en haut, par petits paquets de même couleur
  rang(nb) {
    const r = ++this.haut, neuves = []; for (let c = 0; c < this.cols(r); c++) {
      const d = this.alea(), g = this.get(r, c - 1), b = this.autour(r, c).filter(q => q[0] < r).map(q => this.get(...q)).find(Boolean);
      neuves.push(this.mettre(r, c, d < .34 && g ? g.k : d < .58 && b && b.k < nb ? b.k : this.alea() * nb | 0));
    } return neuves;
  }
  // les couleurs encore là ; « exposees » : celles qu'on peut toucher par en dessous
  presentes() { return new Set(this.bulles.map(b => b.k)); }
  exposees() { return new Set(this.bulles.filter(b => this.autour(b.r, b.c).some(([r, c]) => r < b.r && !this.get(r, c))).map(b => b.k)); }
  tirer(veto) { let l = [...this.exposees()]; if (!l.length) l = [...this.presentes()]; const m = l.filter(k => k !== veto); if (m.length && this.alea() < .6) l = m; return l.length ? l[this.alea() * l.length | 0] : this.alea() * 4 | 0; }

  // Trajectoire exacte depuis (x, y) : la visée en pointillés et le vol suivent le même calcul.
  // Renvoie les points de rebond et la case où la bulle va se poser.
  trajet(a, x = 0, y = 0) {
    let dx = Math.sin(a), dy = Math.cos(a); const pts = [[x, y]], plafond = this.y(this.haut), l = this.bulles.map(b => [this.x(b.r, b.c), this.y(b.r)]);
    for (let n = 0; n < 30; n++) {
      const mur = dx ? ((dx > 0 ? BORD : -BORD) - x) / dx : Infinity; let t = Math.min(mur, Math.max(0, (plafond - y) / dy)), fin = t < mur;
      for (const [bx, by] of l) { const ux = x - bx, uy = y - by, p = ux * dx + uy * dy, q = ux * ux + uy * uy - CONTACT * CONTACT; if (p >= 0) continue; const s = p * p - q; if (s < 0) continue; const d = Math.max(0, -p - Math.sqrt(s)); if (d < t) { t = d; fin = true; } }
      x += dx * t; y += dy * t; pts.push([x, y]); if (fin) break; dx = -dx;
    }
    return { pts, case: this.accroche(x, y) };
  }
  // la case libre la plus proche qui touche une bulle ou le haut
  accroche(x, y) {
    const r0 = Math.round((y - this.bas) / H); let best = null, bd = Infinity;
    for (let r = r0 - 2; r <= Math.min(this.haut, r0 + 2); r++) for (let c = 0; c < this.cols(r); c++) { if (this.get(r, c)) continue; const d = Math.hypot(this.x(r, c) - x, this.y(r) - y); if (d < bd && (r === this.haut || this.autour(r, c).some(q => this.get(...q)))) { bd = d; best = { r, c }; } }
    return best;
  }
  groupe(b, k = b.k) { const vus = new Map([[b, 0]]), file = [b]; for (const q of file) for (const v of this.voisins(q)) if (v.k === k && !vus.has(v)) { vus.set(v, vus.get(q) + 1); file.push(v); } return vus; } // bulle → distance
  // Pose une bulle et règle ce qui s'ensuit. eclats : [{ b, d }] du plus proche au plus loin ; chutes : bulles qui ne tiennent plus.
  poser(r, c, k) {
    const b = this.mettre(r, c, k), e = new Map(), x = this.x(r, c), y = this.y(r);
    if (k < COULEURS) { const g = this.groupe(b); if (g.size > 2) for (const [q, d] of g) e.set(q, d); }
    else { e.set(b, 0); const v = this.voisins(b);
      if (k === ARC) for (const t of new Set(v.map(q => q.k))) for (const [q, d] of this.groupe(b, t)) if (!(e.get(q) <= d)) e.set(q, d);
      if (k === BOMBE) for (const q of this.bulles) { const d = Math.hypot(this.x(q.r, q.c) - x, this.y(q.r) - y); if (d < 2.1) e.set(q, d); }
      if (k === ETOILE) { const p = v.sort((s, t) => this.y(t.r) - this.y(s.r))[0]; if (p) for (const q of this.bulles) if (q.k === p.k) e.set(q, 1 + Math.hypot(this.x(q.r, q.c) - x, this.y(q.r) - y) * .6); } }
    for (const q of e.keys()) this.oter(q);
    return { b, eclats: [...e].map(([b, d]) => ({ b, d })).sort((s, t) => s.d - t.d), chutes: e.size ? this.detacher() : [] };
  }
  detacher() {
    const ok = new Set(this.bulles.filter(b => b.r === this.haut)), file = [...ok]; for (const q of file) for (const v of this.voisins(q)) if (!ok.has(v)) { ok.add(v); file.push(v); }
    const l = this.bulles.filter(b => !ok.has(b)).sort((a, b) => a.r - b.r || a.c - b.c); l.forEach(b => this.oter(b)); return l;
  }
  // Pour les essais : le meilleur angle pour une bulle de type k, à la précision d'un joueur moyen.
  conseil(k, pas = .04) {
    let best = { a: 0, n: -1e9 }; const vus = new Set();
    for (let a = -1.3; a <= 1.3; a += pas) { const { case: q } = this.trajet(a); if (!q || vus.has(cle(q.r, q.c))) continue; vus.add(cle(q.r, q.c)); const m = new Map(this.m), r = this.poser(q.r, q.c, k), n = r.eclats.length * 2 + r.chutes.length * 3 || (this.voisins(r.b).some(v => v.k === k) ? 1 : 0) + (q.r - this.haut) * .1; this.m = m; if (n > best.n) best = { a, n }; }
    return best;
  }
}
