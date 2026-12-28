// La table en bois, sa pelouse peinte, les bords, le ciel et les reflets.
import { auFond } from '../../commun/rendu/ciel.js';
import { THREE, PI, rnd, borne, TON, ARC, V, C, P3, U, BRUIT, toile, Tas, VERNIS, MAT, BOIS, ACIER, boule, fut, bloc, couche, monte, gelule, etoile, nappe, toit, ampoules, GR, lueur, Feuilles, peint, pose } from './formes.js';
import { ARCHE, PAROIS, LETTRES, BUMPERS, ENTREES, COULOIR, TRAMPO } from './plateau.js';
import { jardin, arbre, matieres, poser, semer, relief, TONS } from './flore.js';

const X0 = -6.4, X1 = 7.3, Y0 = -1.5, Y1 = 21.4;
/* ── Le ciel : dégradé, soleil bas, nuages étirés, montagnes dans la brume ── */
export function ciel(S) {
  const uMont = { value: C('#6a7fcf') }, m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), new THREE.ShaderMaterial({ side: 1, depthWrite: false, fog: false, uniforms: { ...U, uMont }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d; uniform vec3 uHaut,uBas,uClair,uSol,uMont,uAstre; uniform float uT,uNuit; ${BRUIT}
    void main(){ vec3 v=normalize(d); vec2 p=vec2(atan(v.x,-v.z),v.y/max(.05,length(v.xz))); vec3 c=mix(uBas,uClair,smoothstep(.0,.2,p.y)); c=mix(c,uHaut,smoothstep(.14,.6,p.y));
      vec3 A=normalize(uAstre); float r=length(p-vec2(atan(A.x,-A.z),A.y/length(A.xz))); c+=uSol*(.5*exp(-r*9.)+.2*exp(-r*2.6))*(1.-uNuit*.5);
      if(uNuit>.02){ vec2 g=p*46.; float e=b1(floor(g)); vec2 f=fract(g)-.5+vec2(b1(floor(g)+3.),b1(floor(g)+7.))*.5-.25; c+=step(.88,e)*smoothstep(.12,.0,length(f))*uNuit*smoothstep(.08,.24,p.y)*(.55+.45*sin(uT*1.6+e*90.)); }
      c=mix(c,mix(uSol,vec3(1.),.45)*1.25,1.-smoothstep(.037,.039,r));
      vec2 q=vec2(p.x*2.6+uT*.004,p.y*8.); if(p.y>.05){ float pli=bf(q*.7)*.8,n=bf(q+pli),k=smoothstep(.45,.72,n)*smoothstep(.05,.16,p.y)*(1.-smoothstep(.5,1.4,p.y)*.6); if(k>0.){ float n2=bf(q+vec2(.0,.28)+pli); vec3 w=mix(mix(uClair,uHaut,.35),mix(uSol,vec3(1.),.6),clamp((n-n2)*4.+.55,0.,1.)); c=mix(c,w,k*mix(.85,.35,uNuit)*(1.-.7*(1.-smoothstep(.03,.09,r)))); } }
      if(p.y<.2) for(int i=0;i<3;i++){ float o=float(i),x=p.x*(3.4+o*2.)+o*11.; float t=.12-o*.028+(.13-o*.03)*(bf(vec2(x,o*5.))-.42); float m=smoothstep(t+.002,t-.002,p.y); vec3 g=mix(uBas,uMont,.4+o*.17); g+=uSol*.1*smoothstep(.4,.8,bn(vec2(x*5.+p.y*60.,p.y*34.)))*(1.-uNuit*.6); g=mix(uBas,g,.35+.65*smoothstep(-.02,t,p.y)); c=mix(c,g,m); }
      gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false; auFond(m); m.uMont = uMont; S.add(m); return m;
}
// ce que reflètent la bille et les laques : le ciel, la prairie et deux grandes lueurs douces
export function reflets(R, voute) {
  const E = new THREE.Scene(), p = (c, i, x, y, z, l, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m); };
  const sol = new THREE.Mesh(new THREE.CircleGeometry(300, 32).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#7fae58' })); sol.position.y = -9; E.add(new THREE.Mesh(voute.geometry, voute.material), sol); p('#fff1da', 5, -30, 52, 24, 30, 20); p('#fff', 2.2, 44, 38, -10, 16, 26);
  const P = new THREE.PMREMGenerator(R), t = P.fromScene(E, .02, .1, 900).texture; P.dispose(); return t;
}

/* ── Peinture du plateau : une pelouse tondue, des allées de pierre, une rosace ── */
const PX = 120, FX0 = -5.2, FX1 = 6.1, FY1 = 18.2, FY0 = -.6;
function peinture(petit) {
  let s = 7; const h = (a = 0, b = 1) => a + (b - a) * ((s = (s * 16807) % 2147483647) / 2147483647), un = l => l[h() * l.length | 0];
  const k = petit ? 80 : PX, PIERRE = ['#f7e6c8', '#f0d6b0', '#ffeeda', '#e9cba6', '#f6d9c4', '#fbe3bb', '#e6d3c0'];
  return toile(Math.round((FX1 - FX0) * k), Math.round((FY1 - FY0) * k), g => {
    g.scale(k, -k); g.translate(-FX0, -FY1); g.lineJoin = g.lineCap = 'round';
    const rond = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    // pelouse : bandes de tonte puis milliers de brins
    const d = g.createLinearGradient(0, FY1, 0, FY0); d.addColorStop(0, '#3f9e58'); d.addColorStop(.5, '#58b04a'); d.addColorStop(1, '#79c247'); g.fillStyle = d; g.fillRect(FX0, FY0, 12, 20);
    g.save(); g.rotate(-.5); for (let i = -12; i < 24; i += 2) { g.fillStyle = '#d8f07826'; g.fillRect(-16, i * .8, 34, .8); } g.restore();
    for (let i = 0; i < 60; i++) { const x = h(FX0, 5), y = h(FY0, FY1), r = h(.6, 1.8), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, un(['#b9e05a40', '#1f7f5238', '#e8e87030'])); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (const [n, l, w] of [[petit ? 9000 : 26000, .1, .016], [petit ? 3000 : 7000, .14, .02]]) for (let b = 0; b < 5; b++) { g.strokeStyle = ['#2f8a4660', '#a6db5a70', '#1f6f4a50', '#cdee7a60', '#58b14a80'][b]; g.lineWidth = w; g.beginPath(); for (let i = 0; i < n / 5; i++) { const x = h(FX0, FX1), y = h(FY0, FY1), a = PI / 2 + h(-.9, .9), e = l * h(.6, 1.3); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * e, y + Math.sin(a) * e); } g.stroke(); }
    // pavés : une couronne de pierres irrégulières
    const pave = (P, c) => { g.fillStyle = c; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); g.strokeStyle = c; g.lineWidth = .05; g.stroke(); g.strokeStyle = '#fff9ea70'; g.lineWidth = .018; g.beginPath(); g.moveTo(...P[3]); g.lineTo(...P[2]); g.stroke(); };
    const couronne = (x, y, r0, r1, n, C1) => { const j = .045; let a = h(0, 1); const T = Array.from({ length: n }, () => h(.75, 1.25)), S = T.reduce((p, q) => p + q, 0); for (const t of T) { const b = a + t / S * 2 * PI, e = j / r1; pave([[r0 + j, a + e], [r0 + j, b - e], [r1 - j, b - e], [r1 - j, a + e]].map(([r, q]) => [x + Math.cos(q) * r, y + Math.sin(q) * r]), un(C1)); a = b; } };
    const lit = (f, l) => { g.shadowColor = '#12402cb0'; g.shadowBlur = k * .16; g.strokeStyle = '#a98f6c'; g.lineWidth = l; g.beginPath(); f(); g.stroke(); g.shadowBlur = 0; };
    // deux allées, de la rosace aux attractions
    for (const q of [-1, 1]) { const B = [[q * .5, 6], [q * 1.1, 6.8], [q * 2.7, 7.2], [q * 3.02, 9.7]], pt = t => [0, 1].map(i => (1 - t) ** 3 * B[0][i] + 3 * (1 - t) ** 2 * t * B[1][i] + 3 * (1 - t) * t * t * B[2][i] + t ** 3 * B[3][i]); lit(() => { g.moveTo(...B[0]); g.bezierCurveTo(...B[1], ...B[2], ...B[3]); }, 1.36);
      for (let v = -2; v < 3; v++) { let t = h(-.06, 0); while (t < 1) { const e = h(.06, .095), c = (a, o) => { const A = pt(borne(a)), Z = pt(borne(a + .01)), Y = pt(borne(a - .01)), X = Math.hypot(Z[0] - Y[0], Z[1] - Y[1]) || 1; return [A[0] - (Z[1] - Y[1]) / X * o, A[1] + (Z[0] - Y[0]) / X * o]; }, o = v * .26; if (t + e > .03) pave([c(t + .008, o - .09), c(t + e - .008, o - .09), c(t + e - .008, o + .09), c(t + .008, o + .09)], Math.abs(v) === 2 ? un(q < 0 ? ['#58b7a4', '#7accb8', '#46a392'] : ['#ff9f66', '#ffb583', '#f28a50']) : un(PIERRE)); t += e; } } }
    // la place du manège
    lit(() => g.arc(0, 12.4, 2.85, 0, 7), .34); rond(0, 12.4, 2.95, '#a98f6c'); couronne(0, 12.4, 2.68, 3, 46, ['#f2737b', '#ee5f6a', '#ff8f8f']); couronne(0, 12.4, 2.36, 2.68, 40, PIERRE); couronne(0, 12.4, 2.02, 2.36, 34, PIERRE); couronne(0, 12.4, 1.68, 2.02, 28, ['#ffc2c9', '#ffd3cf', '#f9b3bd']); couronne(0, 12.4, 1.3, 1.68, 22, PIERRE); couronne(0, 12.4, .8, 1.3, 14, PIERRE);
    // rosace au centre, là où tout converge
    lit(() => g.arc(0, 6.55, 1.3, 0, 7), .3); rond(0, 6.55, 1.42, '#a98f6c'); couronne(0, 6.55, 1.2, 1.44, 30, ['#2fae98', '#4fc0aa', '#28998a']); rond(0, 6.55, 1.19, '#fff2dd'); for (const [n, r, l, c, a0] of [[8, .74, .3, '#ee4b52', 0], [8, .74, .2, '#ff8a7c', 0], [8, .5, .19, '#efb545', PI / 8], [8, .5, .11, '#ffd98a', PI / 8]]) for (let i = 0; i < n; i++) { const a = a0 + i / n * 2 * PI; g.save(); g.translate(Math.cos(a) * r, 6.55 + Math.sin(a) * r); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(-l * 1.4, 0); g.quadraticCurveTo(0, l * 1.25, l * 1.4, 0); g.quadraticCurveTo(0, -l * 1.25, -l * 1.4, 0); g.fill(); g.restore(); } rond(0, 6.55, .24, '#2fae98'); rond(0, 6.55, .14, '#fff2dd');
    // socles de pierre sous les bornes, les voyants et les lettres
    const socle = (x, y, r, c = '#fff2dd') => { g.shadowColor = '#12402cc0'; g.shadowBlur = k * .12; rond(x, y, r, '#b88a4a'); g.shadowBlur = 0; rond(x, y, r * .93, c); rond(x, y, r * .8, '#1f4a4c'); const q = g.createRadialGradient(x - r * .2, y + r * .25, 0, x, y, r * .8); q.addColorStop(0, '#5d9c93'); q.addColorStop(1, '#1f4a4c00'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r * .8, 0, 7); g.fill(); };
    for (const l of LETTRES) { g.fillStyle = '#f7e6c8'; g.strokeStyle = '#a98f6c'; g.lineWidth = .06; g.shadowColor = '#12402c90'; g.shadowBlur = k * .1; g.beginPath(); g.roundRect(l.x - .52, 14.45, 1.04, 1.8, .52); g.fill(); g.shadowBlur = 0; g.stroke(); socle(l.x, l.y, .5); } for (let i = 0; i < 4; i++) socle(-1.29 + i * .86, 4.3 + (i % 3 ? .2 : 0), .4); for (const q of [-1, 1]) for (const y of [7.55, 8.25, 8.95]) socle(4.05 * q, y, .2);
    // fleurs semées dans l'herbe, surtout le long des bords
    for (let i = 0; i < 260; i++) { const x = h(-4.8, 4.9), y = h(.9, 17.4), bord = Math.abs(x) > 3.6 || y > 15.8 || h() < .14; if (!bord || Math.hypot(x, y - 12.4) < 3.2 || Math.hypot(x, y - 6.55) < 1.7 || Math.abs(Math.abs(x) - 2.7) < 1.1 && y > 6 && y < 10 || y > 14.3 && y < 16.4 && Math.abs(x) < 2.7) continue; const c = un(['#ffffff', '#ffb0c8', '#ffe07a', '#c9b2ff', '#ff8f7a']), r = h(.028, .05); rond(x + .02, y - .03, r * 2.2, '#1d5f3a50'); for (let p = 0; p < 5; p++) rond(x + Math.cos(p * 1.257) * r, y + Math.sin(p * 1.257) * r, r * .82, c); rond(x, y, r * .55, c === '#ffe07a' ? '#ff9148' : '#ffd24a'); }
    // couloir du lanceur : un caillebotis de bois
    g.fillStyle = '#7a4a2c'; g.fillRect(5.1, FY0, 1, 13); for (let y = FY0; y < 12.3; y += .3) { g.fillStyle = un(['#e0a86c', '#d79a5e', '#e8b67c', '#cf9156']); g.fillRect(5.14, y + .02, .86, .26); g.strokeStyle = '#8a552e50'; g.lineWidth = .012; for (let i = 0; i < 3; i++) { const e = y + h(.05, .25); g.beginPath(); g.moveTo(5.14, e); g.quadraticCurveTo(5.5, e + h(-.05, .05), 6, e); g.stroke(); } }
    // ombre de contact au pied de tout ce qui dépasse
    g.shadowColor = '#0c3526'; g.shadowBlur = k * .34; g.strokeStyle = g.fillStyle = '#17402c'; for (let n = 0; n < 2; n++) { for (const p of PAROIS) if (!['clapet', 'piston'].includes(p.nom)) { g.lineWidth = p.r * 2; g.beginPath(); g.moveTo(p.x1, p.y1); g.lineTo(p.x2, p.y2); g.stroke(); } for (const b of BUMPERS) { g.beginPath(); g.arc(b.x, b.y, b.r * .96, 0, 7); g.fill(); } g.lineWidth = .3; g.beginPath(); g.moveTo(-5.16, 0); g.lineTo(-5.16, ARCHE.y); g.arc(ARCHE.x, ARCHE.y, ARCHE.r + .16, PI, 0, true); g.stroke(); } g.shadowBlur = 0;
    for (const t of TRAMPO) { socle(t.x, t.y, .34); rond(t.x, t.y, .27, '#f0d6b0'); rond(t.x, t.y, .2, '#e2bf92'); }
  });
}

/* ── Voyants : ils s'allument dans le sol ── */
function voyants(S) {
  const l = {}, cache = {}, blanc = C('#fff2dd'), dessin = (k, f) => cache[k] ||= toile(128, 128, (g, w) => { g.translate(64, 64); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'round'; f(g); });
  const F = { fleche: g => { g.lineWidth = 10; g.beginPath(); g.moveTo(0, -46); g.lineTo(40, 6); g.lineTo(18, 6); g.lineTo(18, 46); g.lineTo(-18, 46); g.lineTo(-18, 6); g.lineTo(-40, 6); g.closePath(); g.stroke(); g.fill(); }, rond: g => { g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fill(); }, coeur: g => { g.scale(4.4, 4.4); g.translate(-12, -12.5); g.fill(new Path2D('M12 21C5 15.5 2.5 12 2.5 8.3A5 5 0 0 1 12 6a5 5 0 0 1 9.5 2.3C21.5 12 19 15.5 12 21z')); } };
  const txt = t => g => { g.font = `900 ${t.length > 1 ? 78 : 112}px Grandstander, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 8); };
  const un = (nom, k, f, x, y, t, c, a = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(t, t).rotateX(-PI / 2).rotateY(a), new THREE.MeshBasicMaterial({ map: dessin(k, f), transparent: true, depthWrite: false, color: c })); m.position.copy(V(x, y, .012)); m.renderOrder = 1; const h = new THREE.Mesh(new THREE.PlaneGeometry(t * 2.6, t * 2.6).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: lueur(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); h.position.copy(V(x, y, .02)); h.renderOrder = 2; S.add(m, h); l[nom] = { m, h, c: new THREE.Color(c), v: 0, but: 0 }; };
  LETTRES.forEach((p, i) => un('L' + i, 'l' + i, txt('DING'[i]), p.x, p.y, .92, [TON.corail, TON.orange, TON.menthe, TON.ciel][i]));
  un('rampe', 'fleche', F.fleche, -2.72, 8.35, .82, TON.menthe, .3); un('roue', 'fleche', F.fleche, 2.72, 8.35, .82, TON.orange, -.3);
  [7.55, 8.25, 8.95].forEach((y, i) => { un('canards' + i, 'rond', F.rond, -4.05, y, .3, TON.or); un('boites' + i, 'rond', F.rond, 4.05, y, .3, TON.rose); });
  [2, 3, 4, 5].forEach((n, i) => un('x' + n, 'x' + n, txt('×' + n), -1.29 + i * .86, 4.3 + (i % 3 ? .2 : 0), .6, [TON.ciel, TON.menthe, TON.orange, TON.rose][i])); un('coeur', 'coeur', F.coeur, 0, 2.7, .95, TON.corail);
  return { l, tick(dt) { for (const k in l) { const q = l[k]; q.v += (q.but - q.v) * (1 - Math.exp(-dt * 16)); q.m.material.color.copy(q.c).lerp(blanc, .55 * (1 - q.v)).multiplyScalar(.8 + .75 * q.v); q.m.material.opacity = .85 + .15 * q.v; q.h.material.opacity = q.v * .7; q.h.visible = q.v > .02; } } };
}

export function monter(S, tactile) {
  const vern = new Tas(), mat = new Tas(), acier = new Tas(), bois = new Tas(), amp = [], m = matieres();
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(FX1 - FX0, FY1 - FY0).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: peinture(tactile), roughness: .7, envMapIntensity: .45 })); sol.position.copy(V((FX0 + FX1) / 2, (FY0 + FY1) / 2)); sol.receiveShadow = true; S.add(sol);
  // bord de bois arrondi, d'un seul tenant, et son jonc de laiton
  const lg = 14, A = PI * ARCHE.r, tot = lg * 2 + A, pt = s => s < lg ? [-5, ARCHE.y - lg + s, -1, 0] : s < lg + A ? (a => [ARCHE.x + Math.cos(a) * ARCHE.r, ARCHE.y + Math.sin(a) * ARCHE.r, Math.cos(a), Math.sin(a)])(PI - (s - lg) / ARCHE.r) : [5.9, ARCHE.y - (s - lg - A), 1, 0];
  const PR = [[0, -.05], [0, .44], [.03, .54], [.1, .61], [.21, .635], [.32, .61], [.39, .54], [.42, .44], [.42, 0]], bord = (P, n) => nappe((u, v) => { const [x, y, nx, ny] = pt(u * tot), [o, h] = P[Math.round(v * (P.length - 1))]; return [x + nx * o, h, -y - ny * o]; }, n, P.length - 1);
  bois.met(bord(PR, 170), TON.miel); acier.met(bord([[.17, .625], [.18, .65], [.21, .66], [.24, .65], [.25, .625]], 170), '#f0c070'); mat.met(bord([[-.012, .1], [-.02, .2], [-.012, .3]], 150), TON.corail);
  for (let s = 1.4, i = 0; s < tot; s += 1.24, i++) { const [x, y, nx, ny] = pt(s); if (y > -.6) { vern.met(fut(.075, .06, .06, 12), TON.creme, x + nx * .21, y + ny * .21, .65); amp.push({ x: x + nx * .21, y: y + ny * .21, h: .76, g: GR.bord, p: i / 5, t: .46, c: '#ffd9a0' }); } }
  // la caisse, en bois ciré, coins arrondis et filet de laiton
  const forme = (q, r = 1.1) => { const f = new THREE.Shape(), a = X0 + q, b = X1 - q, c = Y0 + q, d = Y1 - q, e = r - q; f.moveTo(a + e, c); f.lineTo(b - e, c); f.absarc(b - e, c + e, e, -PI / 2, 0); f.lineTo(b, d - e); f.absarc(b - e, d - e, e, 0, PI / 2); f.lineTo(a + e, d); f.absarc(a + e, d - e, e, PI / 2, PI); f.lineTo(a, c + e); f.absarc(a + e, c + e, e, PI, PI * 1.5); return f; };
  bois.met(monte(forme(0), 1.75, .16), '#b06a3a', 0, 0, -1.78); for (const h of [-.42, -1.42]) acier.met(monte(forme(-.03, 1.13), .07, .03), '#e8b765', 0, 0, h);
  const trou = new THREE.Path(); trou.moveTo(-5.3, Y0 + .23); trou.lineTo(-5.3, ARCHE.y); trou.absarc(ARCHE.x, ARCHE.y, ARCHE.r + .3, PI, 0, true); trou.lineTo(6.2, Y0 + .23); trou.closePath(); bois.met(bloc(11.9, .62, .5, .14), '#d8965a', .45, Y0 + .33, .3);
  const haut = forme(.22); haut.holes.push(trou); const pre = new Tas(); pre.met(monte(haut, .5, .08), '#6fbd49', 0, 0, -.1); S.add(pre.fini(m.pre));
  // tablier du bas, avec la rigole des billes en réserve
  const tab = new THREE.Shape(); tab.moveTo(-5, -1.1); tab.lineTo(5.05, -1.1); tab.lineTo(5.05, 1.05); tab.lineTo(2.6, .55); tab.quadraticCurveTo(0, .1, -2.6, .55); tab.lineTo(-5, 1.05); tab.closePath(); bois.met(monte(tab, .72, .08), '#d8965a'); acier.met(monte(gelule(-1, -.45, 1, -.45, .45), .1, .04), '#f0c070', 0, 0, .68); vern.met(monte(gelule(-1, -.45, 1, -.45, .35), .1, .03), '#5a3226', 0, 0, .71);
  // une fleur de marqueterie de chaque côté
  for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; vern.met(monte(gelule(.12, 0, .34, 0, .05, .1), .05, .02).rotateY(a), i % 2 ? TON.creme : TON.corail, s * 3.25, -.2, .7); } acier.met(boule(.1, 14), '#f0c070', s * 3.25, -.2, .74, { s: [1, .5, 1] }); } bois.met(monte(gelule(5.55, -.9, 5.55, -.2, .3), .6), '#d8965a');
  // rebords, guides, bornes
  bois.met(monte(gelule(5.1, .4, 5.1, 12, .1), .5, .05), TON.miel); vern.met(boule(.13, 14), TON.corail, 5.1, 12, .54); amp.push({ x: 5.1, y: 12, h: .74, g: GR.bord, t: .55, c: '#ffd9a0' });
  for (const s of PAROIS) { if (s.nom === 'guide') { vern.met(monte(gelule(s.x1, s.y1, s.x2, s.y2, s.r), .42, .05), TON.creme); vern.met(monte(gelule(s.x1, s.y1, s.x2, s.y2, s.r * .55), .06, .02), TON.corail, 0, 0, .4); vern.met(boule(.12, 14), TON.corail, s.x1, s.y1, .46); } else if (s.nom === 'rebord') vern.met(monte(gelule(s.x1, s.y1, s.x2, s.y2, s.r), .5, .05), TON.creme); else if (s.nom === 'stand') bois.met(monte(gelule(s.x1, s.y1, s.x2, s.y2, s.r), .5, .05), TON.miel); }
  for (const s of PAROIS) if (s.nom === 'borne') { bois.met(bloc(.16, .1, .75, .03), TON.miel, s.x1, 15.375, .3); for (const y of [s.y1, s.y2]) { for (let i = 0; i < 6; i++) vern.met(fut(.105, .105, .1, 14), i % 2 ? TON.creme : TON.corail, s.x1, y, .05 + i * .1); acier.met(boule(.1, 12), '#f0c070', s.x1, y, .72); } amp.push({ x: s.x1, y: s.y1, h: .84, g: GR.lettres, t: .5, c: '#ffc3a0' }); }
  acier.met(monte(gelule(5.14, 12.04, 5.9, 12.74, .03), .4, .01), '#ffffff');

  /* ── Petits arbres et massifs du plateau ── */
  const L = [], F = new Feuilles(), haie = (s, r = .15) => { const n = Math.ceil(Math.hypot(s.x2 - s.x1, s.y2 - s.y1) / .16); for (let i = 0; i <= n; i++) { const x = s.x1 + (s.x2 - s.x1) * i / n, y = s.y1 + (s.y2 - s.y1) * i / n; F.boules([[x, .2, -y, r], [x, .38, -y, r]], tactile ? 20 : 40, .13, TONS.frais, 0, .004); L.push(pose(peint(new THREE.IcosahedronGeometry(r * .95, 1).scale(1, 1.7, 1), '#3a9a5c'), x, .24, -y)); } }, q = tactile ? .1 : .2, H = [], Fl = [];
  for (const [x, y, t, e] of [[-5.75, 15.2, .27, 'frais'], [-5.95, 16.6, .33, 'rose'], [-5.75, 18.1, .36, 'vert'], [-5.6, 19.8, .4, 'blanc'], [-4.6, 20.5, .36, 'vert'], [-3.1, 20.8, .3, 'rose'], [-1.4, 20.7, .34, 'frais'], [6.75, 14.8, .27, 'rose'], [6.8, 16.1, .33, 'vert'], [6.6, 17.7, .34, 'blanc'], [6.65, 19.4, .4, 'frais'], [5.6, 20.6, .38, 'rose'], [4.9, 19.2, .28, 'vert'], [-5.9, 13.7, .2, 'rose'], [6.8, 13.3, .2, 'frais'], [-.5, 19.7, .24, 'blanc']]) arbre(L, F, x, .4, -y, t, e, q);
  const tm = ['rose', 'creme', 'lilas', 'frais', 'corail', 'vert']; for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, y = .3 + i * .44, x = s < 0 ? -5.85 : 6.75, r = rnd(.2, .3), t = tm[i % 6]; F.boules([[x, .4 + r * .4, -y, r], [x, .4 + r * .3, -y - r * 1.1, r * .8]], tactile ? 26 : 46, .16, TONS[t], ['frais', 'vert'].includes(t) ? 0 : 1, .01); }
  for (let i = 0; i < 26; i++) { const a = .35 + i / 25 * (PI - .7), R = ARCHE.r + .75 + rnd(0, .25), x = ARCHE.x + Math.cos(a) * R, y = ARCHE.y + Math.sin(a) * R, r = rnd(.16, .27), t = tm[i % 6]; if (y > 19.6 && x > .4 && x < 3.6) continue; F.boules([[x, .4 + r * .4, -y, r]], tactile ? 14 : 26, .15, TONS[t], ['frais', 'vert'].includes(t) ? 0 : 1, .01); }
  for (const s of PAROIS) if (s.nom === 'poche' && s.x1 < 0) haie(s);
  poser(S, L, F);
  const herbe = (x, y, h, e) => H.push([x, h, -y, e, ['#7cc93f', '#5ab84a', '#a4da4c'][Math.random() * 3 | 0]]); for (let i = 0, n = tactile ? 260 : 620; i < n; i++) { const [x, y, nx, ny] = pt(rnd(1.4, tot - 1)), dd = i % 2 ? -rnd(.03, .16) : rnd(.5, .95); if (dd < 0 && x > 5 && y < 12.6 || y < .8 && dd < 0) continue; herbe(x + nx * dd, y + ny * dd, dd < 0 ? 0 : .38, rnd(.12, .24)); if (i % 5 === 0) Fl.push([x + nx * dd, dd < 0 ? 0 : .4, -(y + ny * dd), rnd(.35, .6), ['#ff9ab8', '#ffffff', '#ffd45e', '#b79bff'][i % 4]]); }
  for (const s of PAROIS) if (['guide', 'rebord', 'stand', 'poche'].includes(s.nom)) for (let i = 0; i < (tactile ? 6 : 14); i++) { const u = Math.random(), a = Math.atan2(s.y2 - s.y1, s.x2 - s.x1) + PI / 2, d = (i % 2 ? 1 : -1) * (s.r + rnd(.03, .1)); herbe(s.x1 + (s.x2 - s.x1) * u + Math.cos(a) * d, s.y1 + (s.y2 - s.y1) * u + Math.sin(a) * d, 0, rnd(.1, .19)); }
  semer(S, H, Fl);

  /* ── La fête dans la prairie : tentes, mâts, fanions et lampions ── */
  const { tentes } = jardin(S, tactile), CO = [TON.corail, TON.menthe, TON.orange, TON.ciel, TON.rose];
  tentes.forEach(([x, y, r], i) => { const h = relief(x, y), c = CO[i % 5]; for (let k = 0; k < 16; k++) mat.met(nappe((u, v) => { const a = (k + u) / 16 * 2 * PI, q = r * (.84 + .03 * Math.sin(u * PI)); return [Math.cos(a) * q, v * 1.35, Math.sin(a) * q]; }, 3, 1), k % 2 ? c : TON.creme, x, y, h); mat.met(toit(r, r * 1.05, 16, c, TON.creme, 1.55, .26), null, x, y, h + 1.4, { ry: rnd(0, 3) }); mat.met(boule(.13, 12), TON.or, x, y, h + 1.42 + r * 1.05); bois.met(fut(.03, .03, .7, 6), TON.miel, x, y, h + 1.4 + r * 1.05); const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(.6, -.16); f.lineTo(0, -.34); mat.met(new THREE.ShapeGeometry(f), CO[(i + 2) % 5], x, y, h + 2.08 + r * 1.05); });
  const mats = [[-8.4, -.5], [-9.3, 6.5], [-8.7, 13.5], [-9.2, 20.5], [-3.5, 25.5], [5, 25.5], [9.8, 23], [9.6, 16.4], [10.1, 10], [9.2, 3.4]]; mats.forEach(([x, y], i) => { const h = relief(x, y); bois.met(fut(.1, .06, 3.9, 8), TON.creme, x, y, h); mat.met(boule(.14, 10), TON.corail, x, y, h + 3.95); if (i === 9) return; const [X, Y] = mats[i + 1], Z = relief(X, Y), n = 13, P = u => P3(x + (X - x) * u, h + 3.8 + (Z - h) * u - 4 * u * (1 - u) * .95, -(y + (Y - y) * u)); for (let k = 0; k < n; k++) { const a = P(k / n), b = P((k + 1) / n); mat.tige(a, b, .018, '#6b4550', 4); const c = CO[(k + i) % 5], g = new THREE.BufferGeometry(), w = a.clone().lerp(b, .5); w.y -= .52; const A2 = a.clone().lerp(b, .12), B2 = a.clone().lerp(b, .88); g.setAttribute('position', new THREE.Float32BufferAttribute([...A2, ...B2, ...w], 3)); g.computeVertexNormals(); mat.met(g, k % 2 ? c : TON.creme); if (k % 3 === 1) { mat.met(boule(.13, 12), '#ffd79a', a.x, -a.z, a.y - .16, { s: [1, 1.2, 1] }); amp.push({ x: a.x, y: -a.z, h: a.y - .16, g: GR.parc, p: k / 4, t: .85, c: '#ffcf8a' }); } } });
  for (const [t, k] of [[vern, VERNIS], [mat, MAT], [acier, ACIER], [bois, BOIS]]) S.add(t.fini(k)); S.add(ampoules(amp));
  return { voyants: voyants(S) };
}
