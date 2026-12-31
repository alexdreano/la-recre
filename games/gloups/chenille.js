// La chenille, son cocon et le papillon. Elle suit la grille, mais son corps glisse sur une courbe continue.
import { THREE, PI, C, clamp, toile, piece, souder, tour, boule, tube, mat, verni, maille } from './formes.js';

// deux rayures, petits pois, bottines, pompons
export const PALETTES = [
  { a: '#ff6f61', b: '#ffd9c2', pois: '#2fb8c9', bottes: '#2a5fc4', pompon: '#2fb8c9' },
  { a: '#4aa8ff', b: '#e6f3ff', pois: '#ff6fa8', bottes: '#f04a7e', pompon: '#ff86b6' },
  { a: '#a273f2', b: '#f3e2ff', pois: '#ffa63d', bottes: '#ff7a2f', pompon: '#ffb347' },
  { a: '#ff85bd', b: '#fff0f7', pois: '#6a5cf0', bottes: '#5a4de0', pompon: '#7d72ff' },
  { a: '#1fbfb8', b: '#e2fff8', pois: '#ff6a5a', bottes: '#e8453f', pompon: '#ff7f6e' },
  { a: '#ff9440', b: '#fff0da', pois: '#a04ae0', bottes: '#7a35c4', pompon: '#b165ee' },
];
const ESP = .47, MAX = 150, velours = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .62, sheen: 1, sheenRoughness: .45, sheenColor: C('#ffffff') });
const spirale = () => toile(128, 128, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 63, 0, 7); c.fill(); c.strokeStyle = '#2b2140'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 90; i++) { const a = i * .19, r = 3 + i * .56; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.stroke(); });

function creerTete() {
  const g = new THREE.Group(), t = new THREE.Group(), peau = velours('#fff'), clair = velours('#fff'), pomp = velours('#fff'), noir = verni({ color: '#241a38', roughness: .2 }); g.add(t);
  const crane = maille(boule(.5, 40, 28), peau); crane.scale.set(1.04, .94, .98); t.add(crane);
  const museau = maille(boule(.3, 28, 20), clair); museau.scale.set(1.18, .74, .7); museau.position.set(0, -.15, .33); t.add(museau);
  const bouche = new THREE.Group(); bouche.position.set(0, -.15, .51); bouche.rotation.x = .12; const trou = new THREE.Mesh(boule(.17, 24, 16), mat({ color: '#7a1638', roughness: .5 })), langue = new THREE.Mesh(boule(.11, 16, 10), mat({ color: '#ff7f98' })); trou.scale.set(1, 1, .42); langue.position.set(0, -.075, .035); langue.scale.set(1, .55, .5); bouche.add(trou, langue); t.add(bouche);
  const sourire = new THREE.Mesh(new THREE.TorusGeometry(.13, .02, 8, 20, PI * .8).rotateZ(PI * 1.1), noir); sourire.position.set(0, -.07, .55); sourire.rotation.x = .1; t.add(sourire);
  for (const s of [-1, 1]) { const j = new THREE.Mesh(boule(.095, 14, 10), new THREE.MeshStandardMaterial({ color: '#ff7f93', roughness: 1, transparent: true, opacity: .75 })); j.position.set(s * .37, -.1, .33); j.scale.set(1, .72, .35); j.rotation.y = s * .8; t.add(j); }
  // de grands yeux posés haut : on les voit aussi quand elle s'éloigne
  const yeux = [], ko = spirale(); for (const s of [-1, 1]) {
    const o = new THREE.Group(); o.position.set(s * .225, .31, .24); o.rotation.set(-.42, s * .2, 0); const bl = maille(boule(.215, 28, 20), verni({ color: '#fff', roughness: .18 })); o.add(bl);
    const p = new THREE.Group(), n = new THREE.Mesh(boule(.128, 22, 16), noir), r1 = new THREE.Mesh(boule(.044, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' })), r2 = r1.clone(); n.scale.z = .38; n.position.z = .183; r1.position.set(-.045, .055, .232); r2.position.set(.045, -.04, .23); r2.scale.setScalar(.5); p.add(n, r1, r2); o.add(p);
    const paup = new THREE.Mesh(new THREE.SphereGeometry(.232, 26, 14, 0, 2 * PI, 0, PI / 2), peau); o.add(paup); const v = new THREE.Mesh(new THREE.CircleGeometry(.19, 28), new THREE.MeshBasicMaterial({ map: ko, transparent: true })); v.position.z = .225; v.visible = false; o.add(v); t.add(o); yeux.push({ o, p, paup, v });
  }
  const ant = []; for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * .15, .42, -.06); const q = maille(tube([[0, 0, 0], [s * .06, .2, -.03], [s * .17, .36, .03], [s * .25, .4, .12]], .026), noir), b = maille(boule(.088, 16, 12), pomp); b.position.set(s * .26, .4, .13); a.add(q, b); t.add(a); ant.push(a); }
  let ex = 'ok', b = 0, bl = 0, pe = 0;
  return {
    noeuds: { g, t, bouche, sourire, museau, yeux, ant }, mats: { peau, clair, pomp },
    g, t, peint(p) { peau.color.set(p.a); clair.color.set(p.b); pomp.color.set(p.pompon); peau.sheenColor.set(p.b); }, face(e) { ex = e; }, get ex() { return ex; },
    maj(dt, T, { bouche: bo = 0, rx = 0, ry = 0 } = {}) {
      const k = 1 - Math.exp(-dt * 20); b += ((ex === 'ko' ? .55 : ex === 'joie' ? .5 : ex === 'acide' ? .16 : bo) - b) * k; bouche.scale.set(.35 + b * .85, Math.max(.02, b * 1.25), .5 + b * .5); bouche.visible = b > .06; sourire.visible = b <= .06; museau.scale.y = .74 + b * .22; if (ex === 'acide') bouche.scale.x = .45;
      const clin = T % 3.4 < .12 || (T + 1.3) % 7.1 < .1 ? 1 : 0, f = ex === 'acide' ? .82 : ex === 'dodo' ? .56 : ex === 'joie' ? 0 : clin; bl += (f - bl) * (clin ? 1 : k); pe += ((ex === 'peur' ? .72 : 1) - pe) * k;
      yeux.forEach((y, i) => { y.paup.rotation.x = -PI * .5 + bl * PI * .88; y.v.visible = ex === 'ko'; y.v.rotation.z = -T * 5 * (i ? 1 : -1); y.p.visible = ex !== 'ko'; y.p.rotation.set(rx, ry, 0); y.p.scale.setScalar(pe); });
      ant.forEach((a, i) => { a.rotation.z = Math.sin(T * 5 + i * 2) * .1; a.rotation.x = Math.sin(T * 6.3 + i) * .12 - (ex === 'peur' ? .5 : 0); });
    },
  };
}

export function creerChenille() {
  const g = new THREE.Group(), tete = creerTete(); g.add(tete.g); let pal = PALETTES[0];
  const lot = (geo, m) => { const q = new THREE.InstancedMesh(geo, m, MAX); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.count = 0; q.setColorAt(0, C('#fff')); g.add(q); return q; };
  const corps = lot(boule(1, 26, 18), velours('#fff')), pois = lot(boule(1, 12, 8), mat({ roughness: .6 })), bottes = lot(souder([piece(boule(1, 12, 9), '#fff', { s: [.8, .75, 1.15] })]), verni({ roughness: .3 }));
  const O = new THREE.Object3D(), ca = C('#fff'), cb = C('#fff'), cc = C('#fff'), blanc = C('#fff'), cb2 = C('#fff');
  function peint(p) { pal = p; tete.peint(p); ca.set(p.a); cb.set(p.b); cb2.set(p.bottes); }
  peint(pal);
  /* o : P(s) → [x, z] à la distance s derrière la tête ; L longueur ; dist chemin parcouru ; bosses [{ s, c }] ; ko : temps depuis le choc */
  function maj(dt, T, o) {
    const { P, L, dist, bosses, ko = 0, dec } = o, k0 = ko ? 1 - .42 * Math.exp(-2.6 * ko) * Math.abs(Math.cos(8.5 * ko)) * Math.min(1, ko * 14) : 1, S0 = ko ? -.34 * Math.sin(Math.min(1, ko / .16) * PI) + .22 * Math.min(1, ko / .3) : 0;
    const saut = s => ko ? Math.max(0, Math.sin(clamp(ko * 7 - s * 1.1, 0, PI * 3))) * .75 * Math.exp(-.9 * Math.max(0, ko - s * .16)) : 0;
    const Q = s => { const p = P(Math.max(-.4, S0 + s * k0)), w = Math.exp(-Math.max(0, s) * 1.3); return [p[0] + dec[0] * w, p[1] + dec[1] * w]; };
    const h = Q(0), h2 = Q(.35), cap = Math.atan2(h[0] - h2[0], h[1] - h2[1]); g.cap = o.cap ?? cap; if (ko) { const e = .25 - g.cap, d = Math.atan2(Math.sin(e), Math.cos(e)); g.cap += d * clamp((ko - .45) / .5, 0, 1) ** 2 * .92; } // sonnée, elle se tourne vers nous
    tete.g.position.set(h[0], .54 + saut(0) * .6 + Math.sin(dist * 5) * .018, h[1]); tete.g.rotation.set(0, g.cap, 0);
    // la tête se tourne un peu vers nous, sauf de tout près
    const vers = (o.vers ?? .3); tete.t.rotation.set(vers * Math.cos(g.cap) + (o.tx || 0), 0, vers * Math.sin(g.cap) + (o.tz || 0) + (ko ? Math.sin(ko * 9) * .22 * Math.exp(-ko * .7) : 0)); tete.t.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
    let n = 0, m = 0, q = 0; const N = Math.min(MAX, Math.floor((L + .12 - .4) / ESP) + 2);
    for (let i = 0; i < N; i++) {
      const s = .46 + i * ESP, vie = clamp((L + .12 - s) / ESP + 1, 0, 1); if (vie <= .02) break; const p = Q(s), a = Q(s - .15), b = Q(s + .15), y = Math.atan2(a[0] - b[0], a[1] - b[1]); let r = (.375 + .03 * Math.sin(i * .9)) * (1 - .3 * clamp(1 - (L - s) / 1.6, 0, 1)) * vie; cc.copy(i % 2 ? cb : ca);
      for (const e of bosses) { const u = (s - e.s) / .5, w = Math.exp(-u * u); r *= 1 + .5 * w * (e.f ?? 1); if (e.c) cc.lerp(e.c, w * .7); }
      if (o.acide) { r *= 1 + Math.sin(T * 60 + i * 2) * .05 * o.acide; } if (o.pique && Math.abs(s - o.pique) < .7) cc.lerp(blanc, .5 + .5 * Math.sin(T * 30));
      const onde = Math.sin(dist * 4.4 - s * 3.1), yy = r * .98 + .07 + Math.max(0, onde) * .05 + saut(s); O.position.set(p[0], yy, p[1]); O.rotation.set(0, y, 0); O.scale.set(r * 1.02, r * (1 + onde * .03), r * .9); O.updateMatrix(); corps.setMatrixAt(n, O.matrix); corps.setColorAt(n++, cc);
      if (i % 2 === 0) for (const d of [-1, 1]) { const cy = Math.cos(y), sy = Math.sin(y); O.position.set(p[0] + cy * d * r * .42, yy + r * .86, p[1] - sy * d * r * .42); O.rotation.set(0, y, -d * .45); O.scale.set(r * .2, r * .1, r * .2); O.updateMatrix(); pois.setMatrixAt(m++, O.matrix); }
      if (i % 2 === 1 || L < 1) for (const d of [-1, 1]) { const cy = Math.cos(y), sy = Math.sin(y), f = Math.sin(dist * 8 + i * 1.2 + (d > 0 ? PI : 0)), X = d * r * .92, Z = f * .12; O.position.set(p[0] + cy * X + sy * Z, .1 * vie + Math.max(0, Math.cos(dist * 8 + i * 1.2 + (d > 0 ? PI : 0))) * .07 + saut(s) * 1.1, p[1] - sy * X + cy * Z); O.rotation.set(ko ? .5 : 0, y + d * .25, 0); O.scale.setScalar(.135 * vie); O.updateMatrix(); bottes.setMatrixAt(q, O.matrix); bottes.setColorAt(q++, cb2); }
    }
    corps.count = n; pois.count = m; bottes.count = q; for (const x of [corps, pois, bottes]) { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; } pois.material.color.set(pal.pois);
    tete.maj(dt, T, o);
  }
  return { lots: { corps, pois, bottes }, mats: { corps: corps.material, pois: pois.material, bottes: bottes.material }, g, tete, peint, maj, get pal() { return pal; } };
}

export function creerCocon() {
  const g = new THREE.Group(), t = toile(256, 256, (c, w, h) => { c.fillStyle = '#fdf6ff'; c.fillRect(0, 0, w, h); c.lineWidth = 3; for (let i = 0; i < 90; i++) { c.strokeStyle = ['#e6d4f7', '#ffffff', '#ffd9ea', '#d3e6ff'][i % 4]; const y = Math.random() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + 30, w * .7, y - 30, w, y); c.stroke(); } }, [2, 2]);
  const m = maille(tour([[0, 0], [.3, .06], [.56, .5], [.5, 1.05], [.24, 1.45], [0, 1.52]], 32), new THREE.MeshPhysicalMaterial({ map: t, roughness: .4, sheen: 1, sheenColor: C('#ffd0ff'), emissive: C('#ffd9f5'), emissiveIntensity: .12 })); g.add(m); g.visible = false; return g;
}

export function creerPapillon() {
  const g = new THREE.Group(), tete = creerTete(), corps = velours('#fff'), clair = velours('#fff'); tete.g.scale.setScalar(.8); tete.g.position.set(0, .12, .42); g.add(tete.g);
  for (const [z, r, m] of [[.05, .27, clair], [-.24, .24, corps], [-.5, .19, clair], [-.71, .13, corps]]) { const b = maille(boule(r), m); b.position.set(0, -.02 + z * .06, z); g.add(b); }
  const aile = (pts, n) => { const s = new THREE.Shape(); s.moveTo(0, 0); for (const p of pts) s.bezierCurveTo(...p); const q = new THREE.ShapeGeometry(s, 30), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / n[0], (u.getY(i) - n[1]) / (n[2] - n[1])); return q; };
  const G1 = aile([[.3, .5, .7, 1.25, 1.35, 1.2], [1.8, 1.05, 1.6, .35, 1.15, .12], [.8, -.05, .3, -.05, 0, 0]], [1.7, -.05, 1.25]), G2 = aile([[.4, .1, 1.1, .1, 1.2, -.35], [1.25, -.8, .85, -1.1, .5, -.95], [.2, -.8, .05, -.3, 0, 0]], [1.25, -1.05, .1]);
  const matA = [0, 1].map(() => new THREE.MeshStandardMaterial({ side: 2, roughness: .5, emissiveIntensity: .22 })), ailes = [];
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * .1, .1, -.08); [G1, G2].forEach((q, i) => { const m = new THREE.Mesh(q, matA[i]); m.rotation.x = PI / 2; m.scale.set(s, i ? 1 : 1, 1); m.position.y = i ? -.03 : 0; m.castShadow = true; p.add(m); }); g.add(p); ailes.push(p); }
  function peint(p) {
    tete.peint(p); corps.color.set(p.a); clair.color.set(p.b); matA.forEach((m, j) => { m.map?.dispose(); const t = toile(512, 512, (c, w, h) => {
      const f = c.createRadialGradient(0, j ? 0 : h, 20, 0, j ? 0 : h, w * 1.25); f.addColorStop(0, p.b); f.addColorStop(.35, p.a); f.addColorStop(.72, p.pois); f.addColorStop(1, p.bottes); c.fillStyle = f; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffffffb0'; c.lineWidth = 6; for (let i = 0; i < 7; i++) { const a = (j ? 1 : -1) * (.12 + i * .22); c.beginPath(); c.moveTo(0, j ? 40 : h - 10); c.quadraticCurveTo(w * .4 * Math.cos(a), (j ? 40 : h) + w * .45 * Math.sin(a), w * 1.2 * Math.cos(a), (j ? 40 : h) + w * 1.2 * Math.sin(a)); c.stroke(); }
      const rond = (x, y, r, k) => { c.fillStyle = k; c.beginPath(); c.arc(x * w, y * h, r * w, 0, 7); c.fill(); }; const L = j ? [[.55, .5, .15], [.8, .35, .07], [.45, .8, .07]] : [[.66, .38, .16], [.84, .2, .07], [.8, .68, .08], [.42, .6, .07]]; for (const [x, y, r] of L) { rond(x, y, r, '#ffffff'); rond(x, y, r * .72, p.bottes); rond(x + r * .15, y - r * .15, r * .28, '#ffffff'); } }); m.map = t; m.emissiveMap = t; m.emissive.set('#fff'); m.needsUpdate = true; });
  }
  g.visible = false; return { ailes, matA, mats: { corps, clair }, g, tete, peint, maj(dt, T, v = 1) { const a = Math.sin(T * 17 * v) * .75 + .25; ailes[0].rotation.z = -a; ailes[1].rotation.z = a; tete.face('joie'); tete.maj(dt, T); } };
}
