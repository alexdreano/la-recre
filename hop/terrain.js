// « Hop » : le sol. Le contour des cases est tracé, arrondi, mis en relief, puis habillé d'herbe, de neige, de glace, de mousse ou de toile.
import { THREE, PI, C, LISERE, greffe, onde, borne, fusion, maille } from './formes.js';
import { caseEn, PENTES } from './physique.js';
export const ZF = 1, ZB = -4.2;

/* ── Contours ── */
function contours(M) {
  const E = new Map(), cl = (a, b, c, d) => a + ',' + b + '>' + c + ',' + d, met = (a, b, c, d) => { if (a === c && b === d) return; const inv = cl(c, d, a, b); E.has(inv) ? E.delete(inv) : E.set(cl(a, b, c, d), [a, b, c, d]); };
  for (let y = 0; y < M.H; y++) for (let x = 0; x < M.L; x++) { const k = M.g[y * M.L + x]; if (!k) continue; const [a, b] = k === 1 ? [1, 1] : PENTES[k]; met(x, y, x + 1, y); for (let h = 0; h < b; h += .5) met(x + 1, y + h, x + 1, y + h + .5); met(x + 1, y + b, x, y + a); for (let h = a; h > 0; h -= .5) met(x, y + h, x, y + h - .5); }
  const dep = new Map(); for (const e of E.values()) { const k = e[0] + ',' + e[1]; (dep.get(k) || dep.set(k, []).get(k)).push(e); }
  const boucles = []; for (const [k0, l0] of dep) while (l0.length) { const P = []; let e = l0.pop(); const k1 = e[0] + ',' + e[1]; for (let n = 0; n < 1e5; n++) { P.push([e[0], e[1]]); const k = e[2] + ',' + e[3]; if (k === k1) break; const l = dep.get(k); if (!l?.length) break; const p = e; let j = 0; if (l.length > 1) j = l.findIndex(q => (p[2] - p[0]) * (q[3] - q[1]) - (p[3] - p[1]) * (q[2] - q[0]) > 0); e = l.splice(Math.max(0, j), 1)[0]; }
    const Q = P.filter((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-6; }); if (Q.length > 2) boucles.push(Q); }
  return boucles;
}
const aire = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const dedans = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
function arrondi(P, r = .24) { const R = []; P.forEach((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ua = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], ub = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb], dot = ua[0] * ub[0] + ua[1] * ub[1]; if (dot < -.8 || p[1] <= 0) return R.push(new THREE.Vector2(p[0], p[1] <= 0 ? -16 : p[1])); const q = Math.min(r, la * .45, lb * .45); for (let k = 0; k <= 3; k++) { const t = k / 3, x = (1 - t) ** 2 * (p[0] + ua[0] * q) + 2 * t * (1 - t) * p[0] + t * t * (p[0] + ub[0] * q), y = (1 - t) ** 2 * (p[1] + ua[1] * q) + 2 * t * (1 - t) * p[1] + t * t * (p[1] + ub[1] * q); R.push(new THREE.Vector2(x, y)); } }); return R; }

// hauteur du sol et du plafond, colonne par colonne : le shader s'en sert pour la profondeur
export function profil(M) { const h = new Float32Array(M.L), t = new Float32Array(M.L), cache = (x, y) => M.voiles.some(v => x >= v.x && x < v.x + v.w && y >= v.y && y < v.y + v.h); for (let x = 0; x < M.L; x++) { let y = 0; while (y < M.H && (caseEn(M, x, y) || cache(x, y))) y++; h[x] = y >= M.H ? 99 : y; const k = caseEn(M, x, y - 1); if (k > 1) h[x] -= .5; let z = M.H - 1; while (z > 0 && caseEn(M, x, z)) z--; t[x] = z === M.H - 1 ? 200 : z + 1; } return { h, t }; }

/* ── Matière de la roche : couches, galets, ombre vers le bas ── */
function roche(M, A, P) {
  const d = new Float32Array(M.L * 4); for (let i = 0; i < M.L; i++) { d[i * 4] = P.h[i]; d[i * 4 + 1] = P.t[i]; let s = 0, n = 0; for (let k = -6; k <= 6; k++) { const h = P.h[Math.max(0, Math.min(M.L - 1, i + k))]; if (h > 0 && h < 90) { const p = 7 - Math.abs(k); s += h * p; n += p; } } d[i * 4 + 2] = n ? s / n : P.h[i]; } const tex = new THREE.DataTexture(d, M.L, 1, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  const uni = { tH: { value: tex }, cA: { value: C(A.roche[0]) }, cB: { value: C(A.roche[1]) }, cC: { value: C(A.roche[2]) }, cD: { value: C(A.roche[3]) }, uGenre: { value: A.genre || 0 }, uL: { value: M.L } };
  const g = { uni, entete: `uniform sampler2D tH; uniform vec3 cA,cB,cC,cD; uniform float uGenre,uL;
    vec2 ht(float x){ float f=clamp(x-.5,0.,uL-1.001); int i=int(floor(f)); vec2 a=texelFetch(tH,ivec2(i,0),0).xy,b=texelFetch(tH,ivec2(i+1,0),0).xy; return abs(a.x-b.x)>1.2?(fract(f)<.5?a:b):mix(a,b,fract(f)); }
    float hl(float x){ float f=clamp(x-.5,0.,uL-1.001); int i=int(floor(f)); return mix(texelFetch(tH,ivec2(i,0),0).z,texelFetch(tH,ivec2(i+1,0),0).z,fract(f)); }
    vec3 galets(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,id=0.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y); float h=b1(i+g); vec2 o=.5+.34*vec2(cos(h*40.),sin(h*61.)); vec2 v=(g+o-f)*vec2(1.,1.3); float w=atan(v.y,v.x); float d=length(v)*(1.+.09*sin(w*3.+h*50.)+.06*sin(w*5.+h*90.))/(.1+.3*h*h); if(d<a){a=d;id=h;} } return vec3(a,id,0.); }`,
    couleur: `{ vec2 p=vM.xy+vec2(vM.z*.83,vM.z*.21); vec2 h=ht(vM.x); float pr=min(max(h.x-vM.y,0.),vM.y>h.y?vM.y-h.y:99.); if(vM.y>h.x&&vM.y<h.y) pr=2.;
      float n=bf(p*.42),s=p.y*.62+n*2.4+bn(p*vec2(.12,.9))*.8,l=smoothstep(.42,.5,fract(s))*(1.-smoothstep(.93,1.,fract(s)))*.7+.3*fract(s); vec3 c=mix(cB,cA,.38+.5*l+.18*(bn(p*vec2(1.5,5.))-.5)); c*=.9+.2*bn(p*3.1);
      vec3 q=galets(p*.85+3.); float aa=fwidth(q.x)+.02,k=1.-smoothstep(.9-aa,.9+aa,q.x); k*=step(.42,q.y); c=mix(c,mix(cC*.82,cC*1.12,clamp(.35+(1.-q.x)*.5+.35*bn(p*5.+q.y*9.),0.,1.)),k*.9); c*=1.-.22*smoothstep(.9,1.,q.x)*(1.-smoothstep(1.,1.6,q.x))*step(.42,q.y);
      if(uGenre>.5&&uGenre<1.5){ c=mix(c,cC,.55*smoothstep(.62,.85,bn(p*vec2(.35,1.6)+4.))); float fl=abs(bf(p*.7+2.)-.5); c=mix(c,cC*1.1,(1.-smoothstep(.0,.03,fl))*.55); c+=.1*pow(bn(p*vec2(1.2,.35)),3.); }
      if(uGenre>1.5&&uGenre<2.5){ float r=step(.5,fract(p.x*.25)); c=mix(cB,cA,r); vec2 w=fract(p*vec2(.25,.5)); c*=.92+.08*step(.04,w.y); c=mix(c,cC,smoothstep(.115,.1,length((fract(p*vec2(.25,.25)+vec2(0.,.0))-.5)*vec2(1.,1.)))*.9); }
      c*=1.-.32*exp(-pr*2.6); c=mix(c,cD,smoothstep(1.2,8.,min(max(hl(vM.x)-vM.y,0.)+(vM.y>h.y?0.:.0),vM.y>h.y-.5?pr:99.))*.92); diffuseColor.rgb=c; }`, sortie: LISERE.replace('.6*(', '.25*(') };
  const m = greffe(new THREE.MeshStandardMaterial({ roughness: .9 }), g), voile = greffe(new THREE.MeshStandardMaterial({ roughness: .9, transparent: true }), g), fond = greffe(new THREE.MeshStandardMaterial({ roughness: 1 }), { ...g, sortie: 'outgoingLight*=.5;' }); return { m, voile, fond };
}

/* ── Le dessus : une nappe qui déborde sur le devant ── */
const STYLES = {
  herbe: { ep: .1, frange: x => .2 + .3 * onde(x * 2.3) + .16 * Math.abs(Math.sin(x * 4.6)), rough: .85 }, neige: { ep: .15, frange: x => .26 + .34 * onde(x * 1.3) ** 1.4, rough: .7 }, glace: { ep: .05, frange: x => .16 + .55 * onde(x * 2.9, 3) ** 4 + .12 * Math.abs(Math.sin(x * 5)), rough: .16 },
  mousse: { ep: .09, frange: x => .14 + .5 * onde(x * 1.9) ** 2, rough: .8 }, toile: { ep: .08, frange: x => .22 + .2 * Math.sqrt(Math.abs(Math.sin(x * PI / .8))), rough: .7 },
};
function nappes(M, boucles) { // suites de points du dessus, de gauche à droite
  const T = []; for (const P of boucles) { const n = P.length, haut = P.map((p, i) => P[(i + 1) % n][0] - p[0] < -1e-6); let i0 = haut.findIndex((h, i) => h && !haut[(i + n - 1) % n]); if (i0 < 0) continue; let run = null; for (let k = 0; k <= n; k++) { const i = (i0 + k) % n; if (k < n && haut[i]) (run ||= [P[i]]).push(P[(i + 1) % n]); else if (run) { run.reverse(); run.mince = Math.max(...P.map(p => p[1])) - Math.min(...P.map(p => p[1])) < 2.5; T.push(run); run = null; } } }
  const R = []; for (const t of T) { if (t[0][1] >= M.H - .1) continue; let q = null; const gl = x => M.gl[Math.max(0, Math.floor(hauteur(t, x) - .02)) * M.L + Math.floor(x)] === 1; for (let x = t[0][0]; x < t.at(-1)[0]; x++) { const g = gl(x + .5); if (!q || q.gl !== g) { q = { gl: g, t, mince: t.mince, x0: x, x1: x + 1 }; R.push(q); } else q.x1 = x + 1; } } return R;
}
const hauteur = (t, x) => { for (let i = 1; i < t.length; i++) if (x <= t[i][0] + 1e-6) { const a = t[i - 1], b = t[i]; return a[1] + (b[1] - a[1]) * borne((x - a[0]) / (b[0] - a[0])); } return t.at(-1)[1]; };
function nappe(r, st, coul, zb) {
  const S = STYLES[st], pas = .2, n = Math.ceil((r.x1 - r.x0 + .2) / pas), p = [], c = [], ix = [], a = C(coul[0]), b = C(coul[1]), q = C(0), nz = 10; const bout0 = r.x0 === r.t[0][0], bout1 = r.x1 === r.t.at(-1)[0];
  for (let i = 0; i <= n; i++) { const x = r.x0 - (bout0 ? .1 : 0) + (r.x1 - r.x0 + (bout0 ? .1 : 0) + (bout1 ? .1 : 0)) * i / n, y = hauteur(r.t, borne(x, r.x0, r.x1)), f = S.frange(x), ram = Math.min(1, (bout0 ? .25 + (x - r.x0 + .1) * 3 : 1), (bout1 ? .25 + (r.x1 + .1 - x) * 3 : 1)), e = S.ep * ram;
    const prof = [[zb, .02], [Math.max(-2.4, zb + .2), .05 * ram], [-1, .03], [0, .015], [.6, .03 * ram], [ZF + .02, e * .6], [ZF + .1, .0], [ZF + .13, -f * .4], [ZF + .12, -f * .8], [ZF + .04, -f]]; prof.forEach(([z, d], j) => { p.push(x, y + d, z); if (st === 'toile') { q.copy(Math.floor(x / .8) % 2 ? a : b); if (j > 7) q.multiplyScalar(.88); } else q.copy(j > 6 ? b : a).lerp(b, j > 6 ? 0 : onde(x * .8 + j * 3) * .5).multiplyScalar(j > 7 ? .82 : 1); c.push(q.r, q.g, q.b); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < nz - 1; j++) { const o = i * nz + j, k = o + nz; ix.push(o, o + 1, k, k, o + 1, k + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

export function terrain(M, A, leger) {
  const G = new THREE.Group(), B = contours(M), P = profil(M), mats = roche(M, A, P), pleins = B.filter(b => aire(b) > 0), trous = B.filter(b => aire(b) < 0);
  for (const b of pleins) { const s = new THREE.Shape(arrondi(b)); for (const t of trous) if (dedans(b, t[0][0] + .01, t[0][1] + .01) || dedans(b, t[0][0] - .01, t[0][1] - .01)) s.holes.push(new THREE.Path(arrondi(t))); const petit = Math.max(...b.map(p => p[1])) - Math.min(...b.map(p => p[1])) < 2.5, zb = petit ? -1.6 : ZB, g = new THREE.ExtrudeGeometry(s, { depth: ZF - zb - .24, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelOffset: -.12, bevelSegments: 2, curveSegments: 3 }); g.translate(0, 0, zb + .12); const m = maille(g, mats.m); G.add(m); }
  // le dessus
  const T = nappes(M, B), parSt = {}; for (const r of T) { const st = r.gl ? 'glace' : A.dessus; if (r.t.at(-1)[0] - r.t[0][0] < .5) continue; (parSt[st] ||= []).push(nappe(r, st, r.gl ? A.cGlace : A.cDessus, r.mince ? -1.6 : ZB)); }
  for (const st in parSt) { const gl = st === 'glace', m = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: STYLES[st].rough, side: THREE.DoubleSide, metalness: 0, ...(st === 'mousse' ? { emissive: C(A.cDessus[0]), emissiveIntensity: .22 } : {}) }), { couleur: gl ? 'float ve=abs(bf(vM.xz*vec2(.9,1.6)+vM.y)-.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,1.,1.),(1.-smoothstep(.0,.035,ve))*.8); diffuseColor.rgb*=.9+.2*bn(vM.xz*vec2(.5,1.)+4.);' : st === 'toile' ? 'float rx=vM.x/1.6,rw=fwidth(rx)*1.2; float rr=smoothstep(.5-rw,.5+rw,abs(fract(rx)-.5)*2.); diffuseColor.rgb=mix(vec3(1.,.13,.22),vec3(1.,.87,.7),rr)*(.8+.2*smoothstep(.98,1.12,2.1-vM.z));' : 'diffuseColor.rgb*=.86+.28*bf(vM.xz*vec2(1.3,1.9)+vM.y);', sortie: LISERE + (gl ? 'vec3 vr=reflect(normalize(vM-cameraPosition),nw); outgoingLight+=mix(uBas,uHaut,clamp(vr.y,0.,1.))*(.16+.5*fz*fz)+uSol*pow(max(dot(vr,normalize(vec3(-.5,.7,.6))),0.),40.)*.8;' : '') }); G.add(maille(fusion(parSt[st]), m, false)); }
  // passages cachés : une façade qui s'efface, un fond sombre
  const voiles = M.voiles.map(v => { const mat = mats.voile.clone(); mat.onBeforeCompile = mats.voile.onBeforeCompile; mat.customProgramCacheKey = mats.voile.customProgramCacheKey; const gauche = caseEn(M, v.x - 1, v.y + 1) === 0, droite = caseEn(M, v.x + v.w, v.y + 1) === 0, xa = v.x - (gauche ? 0 : .15), xb = v.x + v.w + (droite ? 0 : .15), f = new THREE.Mesh(new THREE.PlaneGeometry(xb - xa, v.h + .3), mat); f.position.set((xa + xb) / 2, v.y + v.h / 2, ZF + .012); f.receiveShadow = true; const d = new THREE.Mesh(new THREE.PlaneGeometry(v.w + 1, v.h + 1), mats.fond); d.position.set(v.x + v.w / 2, v.y + v.h / 2, -1.3); d.receiveShadow = true; G.add(f, d); const cotes = []; for (const [ok, x] of [[gauche, v.x], [droite, v.x + v.w]]) if (ok) { const c = new THREE.Mesh(new THREE.PlaneGeometry(ZF - ZB, v.h + .2), mat); c.rotation.y = x === v.x ? -PI / 2 : PI / 2; c.position.set(x + (x === v.x ? .03 : -.03), v.y + v.h / 2, (ZF + ZB) / 2); G.add(c); cotes.push(c); } return { ...v, mat, o: 1, f, cotes }; });
  return { G, T, P, voiles, mats };
}
export { hauteur };
