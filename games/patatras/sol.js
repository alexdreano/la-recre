// Le sol : terrazzo poli, grandes peintures au pochoir vues de dessus, ombres douces au pied des modules, clarté des lampions.
import { THREE, PI, C, U, BRUIT, TON, toile, greffe, rnd, tire } from './formes.js';
import { QUARTERS, BOWLS, BOXES, KICKERS, PYRS, VOLCANS, BOSSES, MARCHES, ILOTS } from './plan.js';
export const BX = 54, BZ = 36, FOND = '#cdb9bf';
export const emprise = q => { const a = q.lip - q.D, b = q.lip + q.deck, u0 = Math.min(a * q.s, b * q.s), u1 = Math.max(a * q.s, b * q.s); return q.ax === 'x' ? { x0: u0, x1: u1, z0: q.c - q.w, z1: q.c + q.w } : { x0: q.c - q.w, x1: q.c + q.w, z0: u0, z1: u1 }; };

function peinture(W) {
  return toile(W, Math.round(W * BZ / BX), g => {
    const k = W / (2 * BX); g.scale(k, k); g.translate(BX, BZ); g.fillStyle = FOND; g.fillRect(-BX, -BZ, 2 * BX, 2 * BZ); g.lineCap = g.lineJoin = 'round';
    const rond = (c, x, z, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); };
    // un ruban : des bandes parallèles le long d'une courbe
    const ruban = (P, B) => { const L = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(240), N = L.map((_, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z); return [-z / l, x / l]; }); for (const [d0, d1, c] of B) { g.fillStyle = c; g.beginPath(); L.forEach((p, i) => g.lineTo(p.x + N[i][0] * d0, p.z + N[i][1] * d0)); for (let i = L.length - 1; i >= 0; i--) g.lineTo(L[i].x + N[i][0] * d1, L[i].z + N[i][1] * d1); g.fill(); } };
    const petale = (x, z, a, r0, r1, l, c) => { g.save(); g.translate(x, z); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(r0, 0); g.bezierCurveTo(r0 + (r1 - r0) * .3, -l, r0 + (r1 - r0) * .8, -l * .9, r1, 0); g.bezierCurveTo(r0 + (r1 - r0) * .8, l * .9, r0 + (r1 - r0) * .3, l, r0, 0); g.fill(); g.restore(); };
    const fleur = (x, z, r0, r1, n, c1, c2, l = .9) => { for (let i = 0; i < n; i++) petale(x, z, (i + .5) / n * 2 * PI, r0, r1 * .9, l * PI * r1 / n * .6, c2); for (let i = 0; i < n; i++) petale(x, z, i / n * 2 * PI, r0, r1, l * PI * r1 / n * .62, c1); for (let i = 0; i < n; i++) petale(x, z, i / n * 2 * PI, r0, r0 + (r1 - r0) * .62, l * PI * r1 / n * .28, TON.creme); };
    const rameau = (x, z, a, l, c) => { g.save(); g.translate(x, z); g.rotate(a); g.strokeStyle = c; g.lineWidth = .07; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -l * .12, l, 0); g.stroke(); for (let i = 1; i < 7; i++) for (const s of [-1, 1]) petale(i / 7 * l, -l * .1 * Math.sin(i / 7 * PI), s * .85, .04, .62 * (1.15 - i / 9), .15, c); petale(l, 0, 0, 0, .55, .14, c); g.restore(); };

    ruban([[-62, 4], [-45, 24], [-24, 25], [-19, 7], [-13, -5], [0, -7.6], [12, -8], [16.8, 0], [21, 11], [31, 5], [38, -3], [62, 2]], [[-3.1, -1.9, TON.petrole], [-1.9, -.7, TON.menthe], [-.7, -.35, TON.creme], [-.35, 1.2, TON.peche], [1.2, 2.6, TON.corail], [2.6, 2.95, TON.creme]]);
    ruban([[-62, -30], [-47, -24], [-46, -12], [-22, -11], [-12, -24], [2, -24], [16, -14], [18, -31], [62, -30]], [[-1.5, -.5, TON.miel], [-.5, -.25, TON.creme], [-.25, 1.3, TON.rose]]);
    ruban([[-14, 40], [-6, 26], [-7, 15], [4, 11], [18, 13], [21, 23], [30, 24], [44, 14], [44, -12], [37, -30], [38, -40]], [[-1.2, .1, TON.lilas], [.1, .35, TON.creme], [.35, 1.4, TON.petrole]]);
    fleur(0, 0, 5, 10.2, 18, TON.corail, TON.peche, 1); fleur(-32, 0, 5, 9.2, 16, TON.lilas, TON.prune, 1); g.strokeStyle = TON.creme; g.lineWidth = .16; for (const [x, z, r] of [[0, 0, 10.6], [-32, 0, 9.6]]) { g.beginPath(); g.arc(x, z, r, 0, 7); g.stroke(); }
    for (const c of ILOTS) { const R = c.r + (c.coin ? .5 : .35), n = Math.round(R * 7); if (!c.coin) { rond(TON.creme, c.x, c.z, R + 1.5); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; rond(i % 2 ? TON.petrole : TON.menthe, c.x + Math.cos(a) * (R + .95), c.z + Math.sin(a) * (R + .95), .36); } } else for (const [d, cc] of [[2.6, TON.miel], [2.1, TON.creme], [1.8, TON.corail], [1, TON.peche]]) rond(cc, c.x, c.z, R + d); }
    // margelles autour des bassins à skate
    for (const b of BOWLS) { const caps = (r, c) => { g.strokeStyle = c; g.lineWidth = 2 * r; g.beginPath(); g.moveTo(b.ax, b.z); g.lineTo(b.bx + .001, b.z); g.stroke(); }; caps(b.r + 1.9, TON.petrole); caps(b.r + 1.55, TON.creme); caps(b.r + 1.25, TON.peche); caps(b.r + .8, TON.creme); }
    // seuils des rampes : une frise de triangles
    for (const q of QUARTERS) { const e = emprise(q), n = Math.round(q.w * 1.6), u = q.s * (q.lip - q.D); for (let i = 0; i < n; i++) { const a = q.c - q.w + 2 * q.w * i / n, b = a + 2 * q.w / n, P = (v, c) => q.ax === 'x' ? [u - q.s * v, c] : [c, u - q.s * v]; g.fillStyle = i % 2 ? TON.corail : TON.miel; g.beginPath(); g.moveTo(...P(0, a)); g.lineTo(...P(1.1, (a + b) / 2)); g.lineTo(...P(0, b)); g.fill(); } }
    // marelle
    { g.save(); g.translate(-15.5, 21.4); g.rotate(-.06); g.lineWidth = .1; g.font = '900 .85px Grandstander, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const K = [TON.corail, TON.miel, TON.menthe, TON.lilas, TON.rose, TON.petrole]; let n = 1; [[0], [-1, 1], [0], [-1, 1], [0], [-1, 1], [0]].forEach((l, i) => l.forEach(s => { g.fillStyle = K[(n - 1) % 6]; g.strokeStyle = TON.creme; g.beginPath(); g.roundRect(i * 1.35, s * .65 - .6, 1.25, 1.2, .16); g.fill(); g.stroke(); g.save(); g.translate(i * 1.35 + .62, s * .65 + .04); g.rotate(PI / 2); g.fillStyle = TON.creme; g.fillText(n++, 0, 0); g.restore(); })); g.restore(); }
    for (const [x, z, a, l] of [[-27, -9, .5, 3], [-44, 6, -1.2, 3.4], [-26, 27, .2, 3], [8, -12.6, .2, 2.8], [24, -9.4, .3, 2.6], [43, 24, -.8, 3], [-3, 12.8, .1, 2.6], [30, -31, 0, 3.2], [-22, -30.4, .1, 3.4], [6, 24.6, -.4, 3], [16.5, 29, .5, 2.8], [-35, 8.8, .3, 2.8], [38.6, 7.4, 1.2, 2.8], [-8, -31, .1, 3], [44, -24, 1, 3]]) { rameau(x, z, a, l, TON.creme); rameau(x + .5, z + 1.1, a + .5, l * .7, TON.menthe); }
    // frise du pourtour
    g.lineWidth = .9; g.strokeStyle = TON.petrole; g.strokeRect(-BX + 1.3, -BZ + 1.3, 2 * BX - 2.6, 2 * BZ - 2.6); g.lineWidth = .2; g.strokeStyle = TON.creme; g.strokeRect(-BX + 1.95, -BZ + 1.95, 2 * BX - 3.9, 2 * BZ - 3.9);
  });
}
// ombre douce au pied de tout ce qui se pose sur le sol
function ombres(W) {
  return toile(W, Math.round(W * BZ / BX), g => { const k = W / (2 * BX); g.fillStyle = '#fff'; g.fillRect(0, 0, W, W); g.scale(k, k); g.translate(BX, BZ); g.shadowColor = '#000'; g.fillStyle = '#555'; const R = b => g.fillRect(b.x0 - .1, b.z0 - .1, b.x1 - b.x0 + .2, b.z1 - b.z0 + .2);
    for (const [bl, o] of [[2.6, .3], [.8, .55]]) { g.shadowBlur = bl * k; g.globalAlpha = o; for (const b of [...BOXES, ...KICKERS, ...MARCHES, ...BOSSES, ...QUARTERS.map(emprise)]) R(b); for (const p of PYRS) R({ x0: p.cx - p.x, x1: p.cx + p.x, z0: p.cz - p.z, z1: p.cz + p.z }); for (const c of [...VOLCANS, ...ILOTS]) { g.beginPath(); g.arc(c.x, c.z, c.r + .1, 0, 7); g.fill(); } for (const s of [-1, 1]) { g.fillRect(-BX, s * BZ - (s > 0 ? 1.2 : 0), 2 * BX, 1.2); g.fillRect(s * BX - (s > 0 ? 1.2 : 0), -BZ, 1.2, 2 * BZ); } } }, false);
}
// clarté des lampions : L = [x, z, rayon, couleur, force]
export function clartes(L) { const t = toile(1024, 768, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 768); g.globalCompositeOperation = 'lighter'; g.scale(8, 8); g.translate(64, 48); for (const [x, z, r, c, f = .5] of L) { const q = C(c).getStyle().match(/\d+/g).join(','), d = g.createRadialGradient(x, z, 0, x, z, r); for (let i = 0; i <= 8; i++) d.addColorStop(i / 8, `rgba(${q},${f * (1 - i / 8) ** 2})`); g.fillStyle = d; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); } }, false); t.flipY = false; U.uLampes.value = t; return t; }

// terrazzo : calculé une fois, raccordable, puis répété
function terrazzo(R, n) {
  const t = new THREE.WebGLRenderTarget(n, n, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false }), S = new THREE.Scene(), m = new THREE.ShaderMaterial({ depthTest: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    float n(vec2 p,float N){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(mod(i,N)),h(mod(i+vec2(1,0),N)),f.x),mix(h(mod(i+vec2(0,1),N)),h(mod(i+1.,N)),f.x),f.y);}
    vec3 e(float r){return r<.2?vec3(.80,.24,.19):r<.38?vec3(.94,.58,.30):r<.56?vec3(.07,.32,.38):r<.76?vec3(.98,.88,.76):r<.9?vec3(.34,.22,.50):vec3(.30,.62,.52);}
    vec4 ec(vec2 p,float N,float part){vec2 i=floor(p),f=fract(p),id=i;float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=vec2(x,y),c=mod(i+g,N),o=vec2(h(c),h(c+31.7));float d=length((g+o-f)*vec2(1.,.8+.4*h(c+5.)));if(d<a){b=a;a=d;id=c;}else if(d<b)b=d;}float r=h(id+3.3);return vec4(e(h(id+8.1)),step(r,part)*smoothstep(.13+.14*r/part,.16+.14*r/part,b-a));}
    void main(){ float g=.5*n(v*8.,8.)+.3*n(v*23.,23.)+.2*n(v*61.,61.); vec3 c=vec3(.60,.485,.525)*(.82+.36*g)*(.94+.12*n(v*300.,300.)); vec4 a=ec(v*13.,13.,.17),b=ec(v*37.+.5,37.,.26),d=ec(v*80.,80.,.2); c=mix(c,d.rgb,d.a*.35); c=mix(c,b.rgb,b.a*.5); c=mix(c,a.rgb*(.9+.2*n(v*90.,90.)),a.a*.62); gl_FragColor=vec4(sqrt(c),1.); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); S.add(q); R.setRenderTarget(t); R.render(S, new THREE.Camera()); R.setRenderTarget(null); q.geometry.dispose(); m.dispose(); return t;
}
export function creerSol(R, leger) {
  const pe = peinture(leger ? 2048 : 4096), om = ombres(1024), te = terrazzo(R, leger ? 1024 : 2048), base = C(FOND);
  const m = greffe(new THREE.MeshStandardMaterial({ color: '#fff', roughness: .5, envMapIntensity: .6, side: THREE.DoubleSide }), { uni: { uP: { value: pe }, uO: { value: om }, uG: { value: te.texture } }, entete: 'uniform sampler2D uP,uO,uG; float pe,lai;',
    couleur: `vec2 su=vec2((vM.x+${BX.toFixed(1)})/${(2 * BX).toFixed(1)},1.-(vM.z+${BZ.toFixed(1)})/${(2 * BZ).toFixed(1)}); vec3 wn=abs(normalize(cross(dFdx(vM),dFdy(vM)))); vec2 gu=wn.y>.5?vM.xz:(wn.x>wn.z?vM.zy:vM.xy);
      vec3 ter=texture2D(uG,gu*.34).rgb; ter*=ter; float us=bf(vM.xz*.9), gr=bn(vM.xz*34.); vec3 co=texture2D(uP,su+(vec2(bn(vM.xz*9.),bn(vM.xz*9.+7.))-.5)*.0004).rgb; pe=smoothstep(.02,.09,distance(co,vec3(${base.r.toFixed(3)},${base.g.toFixed(3)},${base.b.toFixed(3)})))*step(.5,wn.y);
      pe*=1.-.55*smoothstep(.62,.74,us+.12*gr); vec3 sol=mix(ter,co*(.86+.2*us+.1*gr)+(ter-vec3(.6,.485,.525))*.14,pe);
      vec2 jq=abs(fract(vM.xz/6.+.5)-.5)*6.; float jd=min(jq.x,jq.y), jw=fwidth(jd); lai=smoothstep(.022+jw,.016,jd)*smoothstep(.12,.02,jw)*step(.5,wn.y); sol=mix(sol,vec3(.80,.56,.30),lai*.75);
      diffuseColor.rgb=sol*mix(1.,texture2D(uO,su).r,.62*step(.5,wn.y))*mix(.8,1.,smoothstep(.2,.6,wn.y));`,
    rugueux: 'roughnessFactor=mix(.54+.14*us,.74,pe); roughnessFactor=mix(roughnessFactor,.3,lai);' });
  return { m, destroy() { pe.dispose(); om.dispose(); te.dispose(); m.dispose(); } };
}
