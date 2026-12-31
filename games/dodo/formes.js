// « Dodo » : matières (bois calculé par la carte graphique, laiton, verre, velours) et petits outils de modelage.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };
// pour le relevé : les bois peints par la carte graphique, le même hasard d'une chambre à l'autre, les morceaux d'un décor avant leur fusion
export const RELEVE = { bois: [], actif: false, vus: new Map(), memo: new Map() }; const memo = (k, f) => { if (!RELEVE.actif) return f(); if (!RELEVE.memo.has(k)) RELEVE.memo.set(k, f()); return RELEVE.memo.get(k); };
export { memo };
export const PI = Math.PI, C = c => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mel = (a, b, t) => a + (b - a) * t, doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); }, appr = (dt, k) => 1 - Math.exp(-dt * k);
export const rebond = t => t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 9.5); // va un peu trop loin, puis revient
export const toile = (w, h, f, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const POLICE = 'Grandstander, "Arial Rounded MT Bold", sans-serif';

export const BRUIT = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n2(p); p=p*2.03+17.1; a*=.5; } return s; }`;
const tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), camP = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scP = new THREE.Scene(); scP.add(tri); tri.frustumCulled = false;
export function passe(R, mat, cible) { tri.material = mat; const a = R.autoClear; R.autoClear = false; R.setRenderTarget(cible); R.render(scP, camP); R.setRenderTarget(null); R.autoClear = a; }

// `dim` en unités du monde ; lames : largeur d'une planche (0 = une seule pièce)
export function bois(R, { px, py, dim, lames = 0, clair, moyen, fonce, seed = 0, relief = false }) {
  const rt = new THREE.WebGLRenderTarget(px, py, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false, colorSpace: relief ? THREE.NoColorSpace : THREE.SRGBColorSpace }), t = rt.texture; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 8;
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { d: { value: new THREE.Vector2(...dim) }, l: { value: lames }, s: { value: seed }, a: { value: C(clair) }, b: { value: C(moyen) }, c: { value: C(fonce) } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: BRUIT + /* glsl */`varying vec2 v; uniform vec2 d; uniform float l,s; uniform vec3 a,b,c;
    void main(){ vec2 p=v*d; float id=0., joint=1., bord=0.; if(l>0.){ id=floor(p.y/l); float f=fract(p.y/l); float e=min(f,1.-f)*l; joint=smoothstep(.0,.022,e); bord=1.-smoothstep(.0,.09,e); }
      float g=h21(vec2(id,s+3.)); vec2 q=p+vec2(g*37.+s*11.,g*19.+s*5.); float dev=fbm(vec2(q.x*.34,q.y*1.5))*1.15+fbm(q*vec2(1.1,3.2))*.16;
      vec2 cn=vec2(floor(q.x/5.3)+.5,0.)*5.3; cn.y=q.y-p.y+(id+.35+.3*h21(vec2(cn.x,id)))*max(l,1.6); cn.x+=(h21(vec2(cn.x,id+7.))-.5)*3.; float no=h21(vec2(cn.x,id+1.))>.62?1.:0.; vec2 dn=(q-cn)*vec2(.55,1.35); float rn=length(dn); float inf=no*exp(-rn*rn*9.);
      float an=(q.y*1.25+dev+inf*.85)*8.5; float w=.5+.5*sin(an*1.7+sin(an*.6)*1.4); w=pow(w,1.7); float fib=n2(vec2(q.x*2.4,q.y*95.))*.55+n2(vec2(q.x*7.,q.y*210.))*.45; float pore=smoothstep(.76,.97,n2(vec2(q.x*4.2,q.y*70.)))*(.35+.65*w); float tache=fbm(q*vec2(.45,.9));
      ${relief ? 'float h=.62-.22*w-.2*pore+.12*fib; h*=mix(.35,1.,joint); h-=bord*.12; float r=.40+.22*w+.16*pore+.12*tache; gl_FragColor=vec4(h,clamp(r,0.,1.),0.,1.);' : 'vec3 col=mix(a,b,clamp(w*.62+tache*.42-.1,0.,1.)); col=mix(col,c,clamp(pore*.5+inf*.8*smoothstep(.55,.0,rn)+(fib-.5)*.2,0.,.9)); col*=.86+.3*g+.12*(fib-.5); col*=mix(.22,1.,joint)*(1.-bord*.2); gl_FragColor=vec4(col,1.);'} }` });
  passe(R, m, rt); RELEVE.bois.push({ m, t }); return t;
}

/* ── Matières : un liseré de lune souligne les contours et détache les objets du fond ── */
export const LUNE = { value: C('#8fb4ff') };
export function matiere(o = {}) {
  const { lisere = .55, base = 'MeshStandardMaterial', ...r } = o, m = new THREE[base]({ roughness: .72, ...r });
  m.onBeforeCompile = s => { s.uniforms.uLune = LUNE; s.fragmentShader = 'uniform vec3 uLune;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `float fz=1.-max(dot(normalize(vViewPosition),normal),0.); vec3 nM=inverseTransformDirection(normal,viewMatrix); outgoingLight+=uLune*(.2+.8*max(nM.y*.5-nM.z*.6,0.))*fz*fz*fz*${lisere.toFixed(2)}*(diffuseColor.rgb*.7+.3);\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'dodo' + base + lisere; return m;
}
const garde = f => { const c = new Map(); return (...a) => { const k = JSON.stringify(a); if (!c.has(k)) c.set(k, f(...a)); return c.get(k); }; };
export const laque = garde((c, o = {}) => matiere({ base: 'MeshPhysicalMaterial', color: c, roughness: .36, clearcoat: .7, clearcoatRoughness: .16, ...o }));
export const mat = garde((c, o = {}) => matiere({ color: c, roughness: .82, ...o }));
export const metal = garde((c, r = .3) => matiere({ color: c, metalness: .92, roughness: r, envMapIntensity: 1.7, lisere: .3, emissive: c, emissiveIntensity: .07 }));
export const velours = garde(c => matiere({ base: 'MeshPhysicalMaterial', color: c, roughness: .95, sheen: 1, sheenRoughness: .4, sheenColor: C(c).lerp(C('#fff'), .45) }));
export const lumineux = garde((c, k = 1) => new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k) }));
export const LAITON = '#f0b457', ACIER = '#cdd8ea', CUIVRE = '#e88f5e';
export const laiton = () => metal(LAITON), acier = () => metal(ACIER), cuivre = () => metal(CUIVRE, .3);
// Verre : presque invisible de face, brillant sur les bords
export const verre = garde((teinte = '#dff1ff', fond = .1, bord = .62, spec = .6) => {
  const m = new THREE.MeshPhysicalMaterial({ color: teinte, roughness: .04, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 2.2, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: .02 });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float fz=1.-abs(dot(normalize(vViewPosition),normal)); diffuseColor.a=clamp(${fond.toFixed(3)}+${bord.toFixed(3)}*fz*fz*fz+min(.55,max(0.,dot(outgoingLight-diffuseColor.rgb*.5,vec3(.33)))*${spec.toFixed(2)}),0.,.95);\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'verre' + fond + bord + spec; return m;
});
let T = null;
export function preparer(R, leger) { // les textures de bois, une seule fois
  const p = leger ? 512 : 1024, o = { px: p, py: p, dim: [4, 4] }; T = { rel: bois(R, { ...o, relief: true, clair: '#fff', moyen: '#fff', fonce: '#fff', seed: 4 }) };
  for (const [k, clair, moyen, fonce] of [['hetre', '#f7d9a6', '#e8b67a', '#b06f3c'], ['noyer', '#a8623c', '#82452a', '#43201a'], ['acajou', '#c8704f', '#a4503c', '#5f2824'], ['blanc', '#ffffff', '#ece4da', '#b7a896']]) T[k] = bois(R, { ...o, clair, moyen, fonce, seed: 4 });
}
const enBois = garde((k, c, verni, r) => matiere({ base: 'MeshPhysicalMaterial', map: T[k], bumpMap: T.rel, bumpScale: .8, color: c, roughness: r, clearcoat: verni, clearcoatRoughness: .22 }));
export const hetre = (c = '#fff') => enBois('hetre', c, .25, .5), noyer = (c = '#fff') => enBois('noyer', c, .3, .48), acajou = (c = '#fff') => enBois('acajou', c, .35, .44), peint = c => enBois('blanc', c, .45, .42);

/* ── Modelage : l'origine est toujours sous l'objet, au centre (sauf boule et tore : au milieu) ── */
const offre = s => { if (!RELEVE.actif) return [Math.random() * 3, Math.random() * 3]; const k = [s.x, s.y, s.z].map(v => v.toFixed(3)).join(), n = (RELEVE.vus.get(k) || 0) + 1; RELEVE.vus.set(k, n); const h = Math.abs(Math.sin(s.x * 12.9 + s.y * 78.2 + s.z * 37.7 + n * 4.13) * 43758.5); return [h % 3, h * 7.31 % 3]; };
// le fil du bois suit la plus grande longueur ; les faces ne sont jamais étirées
export function grain(g, k = .25) {
  g = g.index ? g : g; g.computeBoundingBox(); const s = g.boundingBox.getSize(V()), lx = s.x >= s.y && s.x >= s.z ? 0 : s.y >= s.z ? 1 : 2, p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), [a, b] = offre(s), P = [0, 0, 0], N = [0, 0, 0];
  for (let i = 0; i < p.count; i++) { P[0] = p.getX(i); P[1] = p.getY(i); P[2] = p.getZ(i); N[0] = Math.abs(n.getX(i)); N[1] = Math.abs(n.getY(i)); N[2] = Math.abs(n.getZ(i)); const f = N[0] > N[1] && N[0] > N[2] ? 0 : N[1] > N[2] ? 1 : 2, ax = [0, 1, 2].filter(q => q !== f); let u = ax[0], v = ax[1]; if (v === lx) [u, v] = [v, u]; uv[i * 2] = P[u] * k + a; uv[i * 2 + 1] = P[v] * k + b + f * .37; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
const M = (g, m, uv) => { if (uv && m.bumpMap) grain(g); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = !m.transparent && !m.isMeshBasicMaterial; return o; };
export const boite = (l, h, p, m, r = .06, n = 3) => M(new RoundedBoxGeometry(l, h, p, n, Math.min(r, l / 2.05, h / 2.05, p / 2.05)).translate(0, h / 2, 0), m, true);
export const cyl = (bas, haut, h, m, n = 32) => M(new THREE.CylinderGeometry(haut, bas, h, n).translate(0, h / 2, 0), m, true);
export const boule = (r, m, n = 28) => M(new THREE.SphereGeometry(r, n, n * .7 | 0), m, true);
export const tore = (r, e, m, n = 40, arc = PI * 2) => M(new THREE.TorusGeometry(r, e, 12, n, arc), m, true);
export const tour = (pts, m, n = 44, lisse = true) => { if (pts[0][1] > pts.at(-1)[1] + .001) pts = [...pts].reverse(); return M(new THREE.LatheGeometry(lisse ? new THREE.SplineCurve(pts.map(a => new THREE.Vector2(...a))).getPoints(pts.length * 6) : pts.map(a => new THREE.Vector2(...a)), n), m, true); };
export const fil = (pts, e, m, n = 40, k = 8) => M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p))), n, e, k), m, true);
export const capsule = (r, l, m) => M(new THREE.CapsuleGeometry(r, l, 10, 24), m, true);
export const plaque = (f, e, m, b = .03) => M(new THREE.ExtrudeGeometry(f, { depth: e, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 18 }), m, true);
export const forme = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
export const etoileForme = (R, r = R * .5, n = 5) => forme(Array.from({ length: n * 2 }, (_, i) => { const a = PI / 2 + i * PI / n, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; }));
export const coeurForme = r => { const s = new THREE.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 1.7, r * .1, -r * .9, r * 1.35, 0, r * .45); s.bezierCurveTo(r * .9, r * 1.35, r * 1.7, r * .1, 0, -r); return s; };
export const met = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
export const lot = (...L) => { const g = new THREE.Group(); for (const o of L.flat()) g.add(o); return g; };
export const sansOmbre = o => { o.traverse(m => { m.castShadow = false; }); return o; };

// Fusionne un décor fixe : un seul dessin par matière
export function fusion(g) {
  if (RELEVE.actif) { g.userData.afondre = true; return g; }
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), P = new Map(), reste = []; g.traverse(o => { if (!o.isMesh) return; if (o.isInstancedMesh || o.material.transparent || Array.isArray(o.material)) return reste.push(o); const k = o.material.uuid + o.castShadow + o.receiveShadow; if (!P.has(k)) P.set(k, { m: o.material, o, L: [] }); const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrixWorld).applyMatrix4(inv); for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a) || (a === 'color' && !o.material.vertexColors)) q.deleteAttribute(a); P.get(k).L.push(q); });
  const f = new THREE.Group(); for (const { m, o, L } of P.values()) { const x = new THREE.Mesh(mergeGeometries(L), m); x.castShadow = o.castShadow; x.receiveShadow = o.receiveShadow; L.forEach(q => q.dispose()); f.add(x); } for (const o of reste) { o.updateMatrixWorld(); const mw = o.matrixWorld.clone(); o.removeFromParent(); f.add(o); o.matrix.copy(inv.clone().multiply(mw)); o.matrix.decompose(o.position, o.quaternion, o.scale); } return f;
}
export function liberer(o) { o.traverse(m => { m.geometry?.dispose(); for (const x of [m.material].flat()) if (x?.userData?.jeter) { x.map?.dispose(); x.dispose(); } }); o.removeFromParent(); }
export const jeter = m => { m.userData.jeter = true; return m; }; // matière propre à une énigme, à oublier après

/* ── Feuillages : des feuilles en grand nombre, un seul dessin ── */
const feuilleG = (() => { const g = new THREE.PlaneGeometry(1, 1, 4, 6).translate(0, .5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = Math.sin(Math.pow(y, .75) * PI) * .42 + .015, x = p.getX(i); p.setXYZ(i, x * w * 2, y, Math.abs(x) * .35 * w * 2 - y * y * .32); } g.computeVertexNormals(); return g; })();
export const VENT = { value: 0 };
export function feuilles(L, couleurs) { // L : [x, y, z, rx, ry, rz, taille, largeur]
  const m = matiere({ side: THREE.DoubleSide, roughness: .55, lisere: .7 }), base = m.onBeforeCompile; m.onBeforeCompile = s => { base(s); s.uniforms.uV = VENT; s.vertexShader = 'uniform float uV;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec3 o=vec3(instanceMatrix[3]); transformed.z+=sin(uV*1.3+o.x*3.+o.y*2.)*.05*position.y*position.y; }'); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=.92+.16*float(gl_FrontFacing);'); }; m.customProgramCacheKey = () => 'feuille';
  const o = new THREE.InstancedMesh(feuilleG, m, L.length), O = new THREE.Object3D(); O.rotation.order = 'YXZ'; L.forEach(([x, y, z, rx, ry, rz, t, l = 1], i) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.set(t * l, t, t); O.updateMatrix(); o.setMatrixAt(i, O.matrix); o.setColorAt(i, C(couleurs[i % couleurs.length]).multiplyScalar(rnd(.82, 1.12))); }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o;
}

/* ── Signes qui montent au-dessus des têtes : notes, points d'interrogation, gouttes, cœurs ── */
const signes = {}; const signe = (t, c) => signes[t + c] ||= new THREE.SpriteMaterial({ depthWrite: false, depthTest: false, transparent: true, map: toile(128, 128, g => { g.font = `900 ${t.length > 1 ? 60 : 100}px ${POLICE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#2a1846'; g.strokeText(t, 64, 70); g.fillStyle = c; g.fillText(t, 64, 70); }) });
export const halo = (() => { let t; return () => t ||= toile(128, 128, (g, w) => { const d = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); for (const [a, b] of [[0, 1], [.2, .55], [.5, .16], [1, 0]]) d.addColorStop(a, `rgba(255,255,255,${b})`); g.fillStyle = d; g.fillRect(0, 0, w, w); }); })();
export class Effets {
  L = []; constructor(S) { this.S = S; }
  signe(t, c, p, { taille = .6, vx = 0, vy = .9, duree = 1.3, zig = 0 } = {}) { const s = new THREE.Sprite(t.isTexture ? new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false }) : signe(t, c).clone()); s.renderOrder = 30; s.position.copy(p); s.scale.setScalar(.001); this.S.add(s); this.L.push({ s, t: 0, taille, vx, vy, duree, zig, x: p.x, g: 0 }); }
  // éclats : poussière, gouttes ou confettis
  gerbe(p, n, couleurs, { force = 2.4, haut = 2.6, taille = .16, duree = .9, g = 5, etale = 1 } = {}) { for (let i = 0; i < n; i++) { const m = new THREE.SpriteMaterial({ map: halo(), color: C(couleurs[i % couleurs.length]).multiplyScalar(1.5), transparent: true, depthWrite: false }), s = new THREE.Sprite(m), a = rnd(0, 6.3), f = force * rnd(.3, 1); s.position.copy(p); s.renderOrder = 25; this.S.add(s); this.L.push({ s, t: 0, taille: taille * rnd(.6, 1.4), vx: Math.cos(a) * f * etale, vz: Math.sin(a) * f * etale, vy: haut * rnd(.4, 1), duree: duree * rnd(.7, 1.2), x: p.x, zig: 0, g }); } }
  tick(dt) { for (const p of [...this.L]) { p.t += dt; const u = p.t / p.duree; if (u >= 1) { this.S.remove(p.s); p.s.material.dispose(); this.L.splice(this.L.indexOf(p), 1); continue; } p.x += p.vx * dt; p.vy -= p.g * dt; p.s.position.x = p.x + Math.sin(p.t * 4) * p.zig; p.s.position.y = Math.max(.05, p.s.position.y + p.vy * dt); p.s.position.z += (p.vz || 0) * dt; p.s.scale.setScalar(p.taille * Math.min(1, u * 7)); p.s.material.opacity = Math.min(1, (1 - u) * 2.5); } }
  vider() { for (const p of this.L) { this.S.remove(p.s); p.s.material.dispose(); } this.L = []; }
}
