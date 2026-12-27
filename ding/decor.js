// Le plateau peint, ses bords, le parc autour et le ciel du soir.
import { THREE, PI, rnd, borne, TON, ARC, V, toile, Tas, VERNIS, MAT, ACIER, boule, fut, bloc, couche, monte, gelule, etoile, nappe, toit, ampoules, GR, lueur, teinte } from './formes.js';
import { ARCHE, PAROIS, LETTRES, BUMPERS, ENTREES, COULOIR } from './plateau.js';

const X0 = -6.4, X1 = 7.3, Y0 = -1.5, Y1 = 21.4;
export function ciel(S) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), new THREE.ShaderMaterial({ side: 1, depthWrite: false, fog: false, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 v; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){ float y=v.y; vec3 c=mix(vec3(1.,.42,.38),vec3(.93,.3,.6),smoothstep(-.02,.13,y)); c=mix(c,vec3(.32,.2,.75),smoothstep(.1,.36,y)); c=mix(c,vec3(.07,.07,.36),smoothstep(.3,.85,y)); vec2 p=vec2(atan(v.x,-v.z)*3.,y*14.); float k=n(p*1.3)+.5*n(p*2.9+4.)+.25*n(p*6.); c=mix(c,vec3(1.,.66,.6),smoothstep(.95,1.4,k)*smoothstep(.42,.05,y)*.75);
      vec2 q=vec2(atan(v.x,-v.z)*60.,y*70.),i=floor(q); float e=h(i); vec2 o=fract(q)-.5-(vec2(h(i+3.),h(i+7.))-.5)*.6; c+=step(.93,e)*smoothstep(.13,.0,length(o))*smoothstep(.2,.5,y)*vec3(1.,.93,.9); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); S.add(m); return m;
}
// petite pièce lumineuse que reflètent la bille et les laques
export function reflets(R) {
  const E = new THREE.Scene(), b = (c, i, x, y, z, l, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m); };
  E.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: 1, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;void main(){vec3 c=v.y>0.?mix(vec3(1.,.5,.55),vec3(.22,.2,.7),smoothstep(0.,.75,v.y)):mix(vec3(.5,.22,.62),vec3(.16,.1,.4),-v.y);gl_FragColor=vec4(c,1.);}' })));
  b('#fff4ea', 7, -5, 9, 5, 6, 3.4); b('#ffd9f2', 4, 8, 6, -3, 3, 5); b('#aee6ff', 3, -9, 4, -4, 2, 6); for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI; b(ARC[i % 6], 9, Math.cos(a) * 9, 1.6, Math.sin(a) * 9, .5, .5); }
  const P = new THREE.PMREMGenerator(R), t = P.fromScene(E, .02).texture; P.dispose(); return t;
}

/* ── Peinture du plateau ── */
const PX = 120, FX0 = -5.2, FX1 = 6.1, FY1 = 18.2, FY0 = -.6;
function peinture(petit) {
  const k = petit ? 80 : PX, t = toile(Math.round((FX1 - FX0) * k), Math.round((FY1 - FY0) * k), (g, w, h) => {
    g.scale(k, -k); g.translate(-FX0, -FY1); const cx = 0, cy = 11.5;
    const d = g.createLinearGradient(0, FY1, 0, FY0); d.addColorStop(0, '#2347b8'); d.addColorStop(.32, '#4a35c4'); d.addColorStop(.62, '#8a36c9'); d.addColorStop(.86, '#d83f9d'); d.addColorStop(1, '#ff6a7c'); g.fillStyle = d; g.fillRect(FX0, FY0, 12, 20);
    // rayons de fête qui partent du manège
    for (let i = 0; i < 28; i += 2) { const a = i / 28 * 2 * PI + .11, b = a + PI / 14; g.fillStyle = '#ffffff12'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20); g.lineTo(cx + Math.cos(b) * 20, cy + Math.sin(b) * 20); g.fill(); }
    const rond = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, anneau = (x, y, r, l, c) => { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
    // grandes allées : rubans clairs vers la rampe, la roue et les stands
    const ruban = (P, l, c) => { g.strokeStyle = c; g.lineWidth = l; g.lineCap = 'round'; g.beginPath(); g.moveTo(P[0], P[1]); g.bezierCurveTo(...P.slice(2)); g.stroke(); };
    for (const s of [-1, 1]) { const c = s < 0 ? '#36d9c0' : '#ff9a4d'; for (const [l, q] of [[1.5, '#1d1670'], [1.24, c], [.98, '#1d1670'], [.8, c + '66']]) ruban([s * .5, 6, s * 1.1, 6.8, s * 2.7, 7.2, s * 3.02, 10], l, q); }
    // piste du manège
    rond(0, 12.4, 3.05, '#1d1670'); rond(0, 12.4, 2.92, '#ff5d8f'); rond(0, 12.4, 2.72, '#1d1670'); { const d = g.createRadialGradient(0, 12.4, .5, 0, 12.4, 2.6); d.addColorStop(0, '#6f5cff'); d.addColorStop(1, '#3328b0'); rond(0, 12.4, 2.6, d); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; rond(Math.cos(a) * 2.82, 12.4 + Math.sin(a) * 2.82, .055, '#fff1e2'); }
    for (const b of BUMPERS) { rond(b.x, b.y, b.r + .26, '#fff1e2'); rond(b.x, b.y, b.r + .17, b.nom ? '#ff86c8' : '#4db4ff'); }
    // allées des lettres
    for (const l of LETTRES) { g.fillStyle = '#ffffff1c'; g.beginPath(); g.roundRect(l.x - .5, 14.5, 1, 1.7, .5); g.fill(); }
    for (const l of LETTRES) { rond(l.x, l.y, .54, '#fff1e2'); rond(l.x, l.y, .48, '#1d1670'); } for (let i = 0; i < 4; i++) { const x = -1.29 + i * .86, y = 4.3 + (i % 3 ? .2 : 0); rond(x, y, .4, '#fff1e2'); rond(x, y, .345, '#1d1670'); } for (const s of [-1, 1]) for (const y of [7.55, 8.25, 8.95]) { rond(4.05 * s, y, .2, '#fff1e2'); rond(4.05 * s, y, .155, '#1d1670'); }
    // grande étoile au centre, là où tout converge
    const et = (x, y, r, k, c, a0 = PI / 2, n = 5) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = a0 + i * PI / n, q = i % 2 ? r * k : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
    g.lineJoin = 'round'; et(0, 6.55, 1.5, .5, '#1d1670'); et(0, 6.55, 1.32, .5, '#fff1e2'); et(0, 6.55, 1.08, .5, '#ff5d6c');
    // confettis et petites étoiles
    let s = 7; const h01 = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 150; i++) { const x = -4.8 + h01() * 9.6, y = .8 + h01() * 16.6, r = .035 + h01() * .05; if (Math.hypot(x, y - 12.4) < 3.1 || Math.hypot(x, y - 6.55) < 1.6) continue; h01() < .3 ? et(x, y, r * 2.2, .45, '#ffffffb0', h01() * 6) : rond(x, y, r, ARC[h01() * 6 | 0] + 'd0'); }
    // couloir du lanceur : chevrons
    g.fillStyle = '#1d1670'; g.fillRect(5.1, FY0, 1, 13); for (let y = 1.6; y < 11.8; y += .62) { g.strokeStyle = ARC[Math.round(y / .62) % 6]; g.lineWidth = .13; g.beginPath(); g.moveTo(5.3, y); g.lineTo(COULOIR, y + .22); g.lineTo(5.8, y); g.stroke(); }
    // bas de table : vagues de guirlande
    g.strokeStyle = '#fff1e255'; g.lineWidth = .07; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 1.2, 1.3 + i * .32, PI / 2 - .9 * s, PI / 2, s > 0); g.stroke(); }
  }); return t;
}

/* ── Voyants : ils s'allument dans le sol ── */
function voyants(S) {
  const l = {}, cache = {}, dessin = (k, f) => cache[k] ||= toile(128, 128, (g, w) => { g.translate(64, 64); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'round'; f(g); });
  const F = { fleche: g => { g.lineWidth = 10; g.beginPath(); g.moveTo(0, -46); g.lineTo(40, 6); g.lineTo(18, 6); g.lineTo(18, 46); g.lineTo(-18, 46); g.lineTo(-18, 6); g.lineTo(-40, 6); g.closePath(); g.stroke(); g.fill(); }, rond: g => { g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fill(); }, coeur: g => { g.scale(4.4, 4.4); g.translate(-12, -12.5); g.fill(new Path2D('M12 21C5 15.5 2.5 12 2.5 8.3A5 5 0 0 1 12 6a5 5 0 0 1 9.5 2.3C21.5 12 19 15.5 12 21z')); } };
  const txt = t => g => { g.font = `900 ${t.length > 1 ? 78 : 112}px Grandstander, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 8); };
  const un = (nom, k, f, x, y, t, c, a = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(t, t).rotateX(-PI / 2).rotateY(a), new THREE.MeshBasicMaterial({ map: dessin(k, f), transparent: true, depthWrite: false, color: c })); m.position.copy(V(x, y, .012)); m.renderOrder = 1; const h = new THREE.Mesh(new THREE.PlaneGeometry(t * 2.6, t * 2.6).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: lueur(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); h.position.copy(V(x, y, .02)); h.renderOrder = 2; S.add(m, h); l[nom] = { m, h, c: new THREE.Color(c), v: 0, but: 0 }; };
  LETTRES.forEach((p, i) => un('L' + i, 'l' + i, txt('DING'[i]), p.x, p.y, .92, [TON.corail, TON.orange, TON.menthe, TON.ciel][i]));
  un('rampe', 'fleche', F.fleche, -2.72, 8.35, .82, TON.menthe, .3); un('roue', 'fleche', F.fleche, 2.72, 8.35, .82, TON.orange, -.3);
  [7.55, 8.25, 8.95].forEach((y, i) => { un('canards' + i, 'rond', F.rond, -4.05, y, .3, TON.or); un('boites' + i, 'rond', F.rond, 4.05, y, .3, TON.rose); });
  [2, 3, 4, 5].forEach((n, i) => un('x' + n, 'x' + n, txt('×' + n), -1.29 + i * .86, 4.3 + (i % 3 ? .2 : 0), .6, [TON.ciel, TON.menthe, TON.orange, TON.rose][i])); un('coeur', 'coeur', F.coeur, 0, 2.7, .95, TON.corail);
  return { l, tick(dt) { for (const k in l) { const q = l[k]; q.v += (q.but - q.v) * (1 - Math.exp(-dt * 16)); q.m.material.color.copy(q.c).multiplyScalar(.5 + .9 * q.v); q.m.material.opacity = .75 + .25 * q.v; q.h.material.opacity = q.v * .7; q.h.visible = q.v > .02; } } };
}

export function monter(S, tactile) {
  const vern = new Tas(), mat = new Tas(), acier = new Tas(), amp = [];
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(FX1 - FX0, FY1 - FY0).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: peinture(tactile), roughness: .34, envMapIntensity: .32 })); sol.position.copy(V((FX0 + FX1) / 2, (FY0 + FY1) / 2)); sol.receiveShadow = true; S.add(sol);
  // bord laqué, d'un seul tenant : montant gauche, arche, montant droit
  const lg = 14, A = PI * ARCHE.r, tot = lg * 2 + A, pt = s => s < lg ? [-5, ARCHE.y - lg + s, -1, 0] : s < lg + A ? (a => [ARCHE.x + Math.cos(a) * ARCHE.r, ARCHE.y + Math.sin(a) * ARCHE.r, Math.cos(a), Math.sin(a)])(PI - (s - lg) / ARCHE.r) : [5.9, ARCHE.y - (s - lg - A), 1, 0];
  const PR = [[0, -.05], [0, .46], [.04, .56], [.12, .61], [.3, .61], [.38, .56], [.42, .46], [.42, 0]];
  vern.met(nappe((u, v) => { const [x, y, nx, ny] = pt(u * tot), [o, h] = PR[Math.round(v * 7)]; return [x + nx * o, h, -y - ny * o]; }, 150, 7), TON.corail); vern.met(nappe((u, v) => { const [x, y, nx, ny] = pt(u * tot), o = .1 + v * .22; return [x + nx * o, .618, -y - ny * o]; }, 150, 1), TON.creme);
  for (let s = .5, i = 0; s < tot; s += .46, i++) { const [x, y, nx, ny] = pt(s); if (y > -.6) amp.push({ x: x + nx * .21, y: y + ny * .21, h: .68, g: GR.bord, p: i / 5, t: .5, c: i % 2 ? '#ffe9cf' : '#ff9fd6' }); }
  // plateau du parc, autour de l'arche
  const f = new THREE.Shape(), rr = 1.1; f.moveTo(X0 + rr, Y0); f.lineTo(X1 - rr, Y0); f.absarc(X1 - rr, Y0 + rr, rr, -PI / 2, 0); f.lineTo(X1, Y1 - rr); f.absarc(X1 - rr, Y1 - rr, rr, 0, PI / 2); f.lineTo(X0 + rr, Y1); f.absarc(X0 + rr, Y1 - rr, rr, PI / 2, PI); f.lineTo(X0, Y0 + rr); f.absarc(X0 + rr, Y0 + rr, rr, PI, PI * 1.5);
  const socle = monte(f, 1.7, .16); socle.translate(0, -1.72, 0); vern.met(socle, '#6a3fe0', 0, 0, 0, { haut: '#6a3fe0' });
  const trou = new THREE.Path(); trou.moveTo(-5.3, Y0 + .4); trou.lineTo(-5.3, ARCHE.y); trou.absarc(ARCHE.x, ARCHE.y, ARCHE.r + .3, PI, 0, true); trou.lineTo(6.2, Y0 + .4); trou.closePath(); const f2 = new THREE.Shape(), q = .28; f2.moveTo(X0 + rr, Y0 + q); f2.lineTo(X1 - rr, Y0 + q); f2.absarc(X1 - rr, Y0 + rr, rr - q, -PI / 2, 0); f2.absarc(X1 - rr, Y1 - rr, rr - q, 0, PI / 2); f2.absarc(X0 + rr, Y1 - rr, rr - q, PI / 2, PI); f2.absarc(X0 + rr, Y0 + rr, rr - q, PI, PI * 1.5); f2.holes.push(trou);
  mat.met(monte(f2, .5, .08), '#1fae9b', 0, 0, -.1);
  for (let i = 0, n = 74; i < n; i++) { const p = f.getPointAt(i / n); amp.push({ x: p.x * .985 + .006, y: (p.y - 10) * .985 + 10, h: .06, g: GR.bord, p: i / 4, t: .55, c: ARC[i % 6] }); }
  // tablier du bas, avec la rigole des billes en réserve
  const tab = new THREE.Shape(); tab.moveTo(-5, -1.1); tab.lineTo(5.05, -1.1); tab.lineTo(5.05, 1.05); tab.lineTo(2.6, .55); tab.quadraticCurveTo(0, .1, -2.6, .55); tab.lineTo(-5, 1.05); tab.closePath(); vern.met(monte(tab, .72, .08), TON.violet); vern.met(monte(gelule(-1, -.45, 1, -.45, .42), .12, .05), TON.creme, 0, 0, .68); vern.met(monte(gelule(-1, -.45, 1, -.45, .33), .1, .03), '#2a2280', 0, 0, .73);
  for (const s of [-1, 1]) vern.met(monte(etoile(.36), .1, .03), TON.or, s * 3.3, -.15, .7); vern.met(monte(gelule(5.55, -.9, 5.55, -.2, .3), .6), TON.violet);
  // rebords, guides, bornes
  const C = { guide: TON.ciel, rebord: TON.menthe, stand: TON.violet, borne: TON.creme, couloir: TON.creme };
  acier.met(monte(gelule(5.1, .4, 5.1, 12, .1), .5, .04), '#dfe6ff'); amp.push({ x: 5.1, y: 12, h: .62, g: GR.bord, t: .8 });
  for (const s of PAROIS) if (C[s.nom] && s.nom !== 'couloir') { if (s.nom === 'guide') { acier.met(monte(gelule(s.x1, s.y1, s.x2, s.y2, s.r), .46, .04), '#cfe4ff'); if (s.y1 > 5) amp.push({ x: s.x1, y: s.y1, h: .58, g: GR.bord, t: .7, c: TON.menthe }); } else vern.met(monte(gelule(s.x1, s.y1, s.x2, s.y2, s.r), s.nom === 'borne' ? .4 : .5, .05), C[s.nom]); }
  for (const s of PAROIS) if (s.nom === 'borne') for (const y of [s.y1, s.y2]) { for (let i = 0; i < 6; i++) vern.met(fut(.105, .105, .1, 14), i % 2 ? TON.creme : TON.corail, s.x1, y, .1 + i * .1); amp.push({ x: s.x1, y, h: .8, g: GR.lettres, t: .8, c: '#ffb7e2' }); }
  acier.met(monte(gelule(5.14, 12.04, 5.9, 12.74, .03), .4, .01), '#ffffff');
  // les corners du parc : arbres et petites tentes
  const arbre = (x, y, t, h = .38, k = Math.random() * 4 | 0) => { const [a, b] = (h < 0 ? [['#0b4f78', '#1f9a94'], ['#5c2a94', '#c04f9e'], ['#34269a', '#6f55d0'], ['#163f94', '#3d8fd0']] : [['#0f8f86', '#4fe0a8'], ['#c23a8e', '#ff9ad0'], ['#5b3fd0', '#b79bff'], ['#1c7fb8', '#7be0ff']])[k]; mat.met(fut(.07 * t, .05 * t, .4 * t, 6), '#6b3a4c', x, y, h); mat.met(boule(.42 * t, h < 0 ? 11 : 14), a, x, y, h + .72 * t, { haut: b, s: [1, 1.2, 1] }); if (t > .8) mat.met(boule(.27 * t, h < 0 ? 8 : 12), a, x + .24 * t, y - .1, h + .5 * t, { haut: b }); };
  for (const [x, y, t, k] of [[-5.75, 15.2, .8, 0], [-5.95, 16.4, 1, 1], [-5.8, 17.7, 1.15, 0], [-5.7, 19.4, 1.2, 2], [-5, 20.5, 1.3, 0], [-3.6, 20.7, 1, 1], [-1.6, 20.8, 1.1, 3], [6.7, 14.8, .8, 1], [6.8, 16, 1, 0], [6.6, 17.6, 1.1, 2], [6.7, 19.4, 1.2, 0], [5.8, 20.6, 1.2, 1], [4.9, 19.3, .9, 3], [-4.6, 19.6, .8, 3], [-5.9, 13.7, .6, 2], [6.8, 13.2, .6, 0], [-.6, 19.9, .7, 1]]) arbre(x, y, t, .38, k);

  /* ── Le parc en contrebas ── */
  const H = -5, pt2 = toile(1024, 1024, (g, w) => { const k = w / 90; g.scale(k, k); g.translate(45, 60); g.fillStyle = '#1d2c78'; g.fillRect(-45, -60, 90, 90); for (let i = 0; i < 260; i++) { g.fillStyle = ['#2a6aa822', '#3a35a044', '#1c6f9a33'][i % 3]; g.beginPath(); g.ellipse(rnd(-45, 45), rnd(-60, 30), rnd(2, 6), rnd(1, 4), rnd(0, 3), 0, 7); g.fill(); }
    g.lineCap = 'round'; for (const [l, c] of [[4.4, '#2c2482'], [3.7, '#4c3c9e']]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.ellipse(0, -10, 14.5, 18, 0, 0, 7); g.stroke(); for (const a of [.3, 1.1, 2.1, 2.9, 3.7, 4.4, 5.1, 5.8]) { g.beginPath(); g.moveTo(Math.cos(a) * 14.5, -10 + Math.sin(a) * 18); g.quadraticCurveTo(Math.cos(a + .2) * 24, -10 + Math.sin(a + .2) * 26, Math.cos(a) * 46, -10 + Math.sin(a) * 50); g.stroke(); } } });
  const herbe = new THREE.Mesh(new THREE.CircleGeometry(75, 48).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: pt2, roughness: 1, envMapIntensity: .3 })); { const u = herbe.geometry.attributes.uv, p = herbe.geometry.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) + 45) / 90, 1 - (p.getZ(i) + 60) / 90); pt2.wrapS = pt2.wrapT = THREE.MirroredRepeatWrapping; } herbe.position.y = H; herbe.receiveShadow = true; S.add(herbe);
  const surAllee = (x, y) => Math.abs(Math.hypot(x / 14.5, (y - 10) / 18) - 1) < .2, stands = [];
  for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI + .1, R = i % 2 ? 1.32 : .68, x = Math.cos(a) * 14.5 * R, y = 10 + Math.sin(a) * 18 * R, r = rnd(1.1, 1.75); if (Math.abs(x) < 8.6 && y < 24 && y > -4) continue; stands.push([x, y, r]); const c = ARC[i % 6]; mat.met(fut(r * .8, r * .8, 1.1, 10), TON.creme, x, y, H); mat.met(toit(r, r * .95, 10, c, TON.creme, 1.4, .3), null, x, y, H + 1.1, { ry: rnd(0, 3) }); mat.met(boule(.13, 8), TON.or, x, y, H + 1.12 + r * .95); for (let k = 0; k < 10; k++) { const b = k / 10 * 2 * PI; amp.push({ x: x + Math.cos(b) * r, y: y + Math.sin(b) * r, h: H + 1.05, g: GR.parc, p: k / 5, t: .8, c: '#ffe2b8' }); } }
  for (let i = 0, n = 0; i < 900 && n < (tactile ? 110 : 190); i++) { const x = rnd(-34, 34), y = rnd(-10, 52); if (Math.abs(x) < 8.2 && y < 23 || surAllee(x, y) || stands.some(s => Math.hypot(s[0] - x, s[1] - y) < s[2] + 1)) continue; n++; arbre(x, y, rnd(1.7, 3.4), H); }
  // guirlandes entre les mâts
  const mats = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * PI + .22; return [Math.cos(a) * 14.5 * 1.17, 10 + Math.sin(a) * 18 * 1.13]; }); mats.forEach(([x, y], i) => { mat.met(fut(.09, .06, 3.6, 6), '#f3d9ff', x, y, H); const [X, Y] = mats[(i + 1) % 14]; for (let k = 0; k < 14; k++) { const u = k / 14; amp.push({ x: x + (X - x) * u, y: y + (Y - y) * u, h: H + 3.6 - 4 * u * (1 - u) * 1.1, g: GR.parc, p: k / 4, t: .75, c: ARC[k % 6] }); } });
  // collines au loin
  for (let i = 0; i < 16; i++) mat.met(boule(1, 18), '#6a3fae', rnd(-80, 80), rnd(62, 90), H - 2, { s: [rnd(14, 26), rnd(4, 10), 10], haut: '#c45fae' });
  for (const [t, m] of [[vern, VERNIS], [mat, MAT], [acier, ACIER]]) S.add(t.fini(m)); S.add(ampoules(amp));
  return { voyants: voyants(S) };
}
