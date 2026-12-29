// Paf allégé, pour téléphone : le décor immobile vient d'un fichier (leger/<lieu>.bin) où ses formes sont simplifiées, réunies, et sa lumière déjà rangée dans ses sommets.
// Seuls les animaux et la balle refont leur ombre ; celle du décor sur le sol est une image (leger/<lieu>.webp). L'image finale coûte moins.
// Les fichiers se refont avec `node outils/scene-test/cuire.mjs` après tout changement du décor, du court, de la végétation ou de leurs lumières.
import * as THREE from 'three';
import { MeshoptDecoder } from '../../commun/rendu/meshoptimizer-1.3.0/meshopt_decoder.js';
import { U } from './formes.js';
const { ShaderChunk } = THREE;
export const MAX = 4; // lumière la plus vive qu'un sommet peut garder

/* ── Le fichier : longueur de l'en-tête, en-tête JSON, puis pour chaque lot ses sommets, ses dessins et ses triangles, comprimés par meshoptimizer ──
   place : x, y, z sur 16 bits entre `org` et `org + 65535 × pas`, puis la force du vent (racine, sur 16 bits). lumiere : couleur et échelle commune, sur 8 bits chacune */
export async function lireDecor(nom) {
  const de = f => new URL(`./leger/${nom}.${f}`, import.meta.url).href, trop = new Promise((_, non) => setTimeout(non, 15000, new Error('trop long')));
  const [b, ombre] = await Promise.race([Promise.all([fetch(de('bin')).then(r => { if (!r.ok) throw new Error('fichier absent'); return r.arrayBuffer(); }), new THREE.TextureLoader().loadAsync(de('webp')), MeshoptDecoder.ready]), trop]);
  const n = new DataView(b).getUint32(0, true), tete = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n; const prend = l => { const t = new Uint8Array(b, o, l); o += l; return t; };
  for (const l of tete.lots) { const ouvre = (T, taille, k) => { const t = new Uint8Array(l.n * taille); MeshoptDecoder.decodeVertexBuffer(t, l.n, taille, prend(l.poids[k])); return new T(t.buffer); }; l.place = ouvre(Uint16Array, 8, 0); l.lumiere = ouvre(Uint8Array, 4, 1); if (l.feuille) l.uv = ouvre(Uint16Array, 4, 2); const i = new Uint8Array(l.ni * 4); MeshoptDecoder.decodeIndexBuffer(i, l.ni, 4, prend(l.poids[3])); l.index = new Uint32Array(i.buffer); if (l.n < 65536) l.index = new Uint16Array(l.index); }
  // une seule couleur suffit à une ombre
  ombre.format = THREE.RedFormat; ombre.generateMipmaps = false; ombre.minFilter = THREE.LinearFilter; ombre.colorSpace = THREE.NoColorSpace; return { ...tete, ombre };
}

/* ── Le décor cuit : un dessin par lot ── */
const VENT = 'float ve=uT*1.25+transformed.x*.42+transformed.z*.31; transformed+=vec3(sin(ve)+.4*sin(ve*2.7+transformed.y),0.,cos(ve*.8+transformed.y)*.7)*vent*vent*2.3283e-10;';
export function matCuite(l, map = null) {
  const m = new THREE.MeshBasicMaterial({ map: l.feuille ? map : null, alphaTest: l.feuille ? .42 : 0, side: l.deux || l.feuille ? THREE.DoubleSide : THREE.FrontSide, fog: false, toneMapped: false });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uT: U.uT, uOrg: { value: new THREE.Vector3(...l.org) }, uPas: { value: new THREE.Vector3(...l.pas) } });
    s.vertexShader = 'uniform float uT; uniform vec3 uOrg,uPas; attribute vec4 lumiere; attribute float vent; varying vec3 vK;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=uOrg+position*uPas; vK=lumiere.rgb*lumiere.a*${MAX}.; ${VENT}`); s.fragmentShader = 'varying vec3 vK;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n diffuseColor.rgb*=vK;'); };
  m.customProgramCacheKey = () => 'cuite' + !!l.feuille; return m;
}
export function poserDecor(S, D, map, matiere = matCuite) {
  return D.lots.map(l => { const g = new THREE.BufferGeometry(), p = new THREE.InterleavedBuffer(l.place, 4); g.setAttribute('position', new THREE.InterleavedBufferAttribute(p, 3, 0)); g.setAttribute('vent', new THREE.InterleavedBufferAttribute(p, 1, 3)); g.setAttribute('lumiere', new THREE.BufferAttribute(l.lumiere, 4, true)); if (l.feuille) g.setAttribute('uv', new THREE.BufferAttribute(l.uv, 2, true)); g.setIndex(new THREE.BufferAttribute(l.index, 1));
    const o = new THREE.Mesh(g, matiere(l, map)); o.frustumCulled = false; o.renderOrder = l.feuille ? 1 : 0; o.userData.cuit = l.nom; if (l.loin) o.layers.enable(1); S.add(o); return o; });
}

/* ── Les sols gardent leur matière ; leur soleil est masqué par l'image d'ombre du décor. zone : x, z, largeur, longueur couvertes par l'image ── */
export function ombrer(sols, ombre, zone) {
  const LUM = ShaderChunk.lights_fragment_begin.replace(/(directLight\.color \*= \( directLight\.visible && receiveShadow[^;]*;)/g, '$1\n if(UNROLLED_LOOP_INDEX==0&&receiveShadow){ vec2 uz=(vSol.xz-vec2(' + zone[0].toFixed(3) + ',' + zone[1].toFixed(3) + '))/vec2(' + zone[2].toFixed(3) + ',' + zone[3].toFixed(3) + '); if(uz==clamp(uz,0.,1.)) directLight.color*=texture2D(uVis,uz).r; }'); if (!LUM.includes('uVis')) throw new Error('leger.js : lights_fragment_begin a changé');
  // velours du gazon : les mêmes formules que Three.js (Charlie, Neubelt), pour cette seule couche, au lieu de toute la matière « physique »
  const VELOURS = `float velours(vec3 l,vec3 v,vec3 n){ float nl=clamp(dot(n,l),0.,1.),nv=clamp(dot(n,v),0.,1.),nh=clamp(dot(n,normalize(l+v)),0.,1.),s=max(1.-nh*nh,.0078); return nl*pow(s,INVA*.5)*(2.+INVA)/6.2832*min(1.,1./(4.*(nl+nv-nl*nv))); }\n`;
  const LUMV = LUM.replace(/(NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)[^]*?RE_Direct\( directLight[^;]*;)/, '$1\n vel+=directLight.color*velours(directLight.direction,geometryViewDir,geometryNormal);'); if (!LUMV.includes('vel+=')) throw new Error('leger.js : lights_fragment_begin a changé');
  for (const o of sols) { o.castShadow = false; const L = [].concat(o.material).map(m => { const av = m.onBeforeCompile, cle = m.customProgramCacheKey(), q = m.isMeshPhysicalMaterial ? new THREE.MeshStandardMaterial({ color: m.color, map: m.map, roughness: m.roughness, envMapIntensity: m.envMapIntensity }) : m.clone(); q.onBeforeCompile = (s, r) => { av.call(m, s, r); s.uniforms.uVis = { value: ombre }; s.vertexShader = 'varying vec3 vSol;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSol=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = 'uniform sampler2D uVis; varying vec3 vSol;\n' + s.fragmentShader.replace('#include <lights_fragment_begin>', m.sheen > 0 ? 'vec3 vel=vec3(0.);\n' + LUMV : LUM);
      if (m.sheen > 0) { const k = m.sheenRoughness, c = m.sheenColor.clone().multiplyScalar(m.sheen), f = v => v.toFixed(4), a = -8.48 * k * k + 14.3 * k - 9.95, b = 1.97 * k * k - 3.27 * k + .72; s.fragmentShader = VELOURS.replaceAll('INVA', f(1 / k ** 4)) + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n vel+=iblIrradiance*clamp((exp(${f(a)}*clamp(dot(geometryNormal,geometryViewDir),0.,1.)+(${f(b)}))+${f(.1 * (k - .25))})*.3183,0.,1.);`).replace('#include <opaque_fragment>', `outgoingLight=outgoingLight*${f(1 - .157 * Math.max(c.r, c.g, c.b))}+vel*vec3(${f(c.r)},${f(c.g)},${f(c.b)});\n#include <opaque_fragment>`); } }; q.customProgramCacheKey = () => 'sol' + (m.sheen || 0) + cle; return q; }); o.material = Array.isArray(o.material) ? L : L[0]; }
}

/* ── Image finale allégée : lointains flous calculés trois fois plus petit, lueurs en quatre passes au lieu de sept, couleurs sur 32 bits au lieu de 64 ── */
const PASSES = {
  loin: 'uniform sampler2D tC,tP; uniform vec2 cz; uniform vec3 net; float loin(vec2 u){ float z=texture2D(tP,u).x*2.-1.,d=2.*cz.x*cz.y/(cz.y+cz.x-z*(cz.y-cz.x)); return .35*smoothstep(net.x,net.y,d)+.65*smoothstep(net.y,net.z,d); } void main(){ float l=loin(v); gl_FragColor=vec4(min(texture2D(tC,v).rgb,vec3(6.))*l,l); }',
  flou: 'uniform sampler2D tC; uniform vec2 px; uniform float r; void main(){ vec4 s=texture2D(tC,v); float k=max(s.a,.25); for(int i=1;i<10;i++){ float f=float(i),a=f*2.39996,d=sqrt(f/10.); s+=texture2D(tC,v+vec2(cos(a),sin(a))*d*r*k*px); } gl_FragColor=s; }',
  vif: 'uniform sampler2D tC; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec3 a=min(texture2D(tC,v+px*vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)).rgb,vec3(8.)); float m=max(a.r,max(a.g,a.b)); c+=a*smoothstep(.92,1.7,m)/(1.+m*.25); } gl_FragColor=vec4(c*.25,1.); }',
  gauss: 'uniform sampler2D tC; uniform vec2 px; void main(){ vec3 c=texture2D(tC,v).rgb*.2; c+=(texture2D(tC,v+px*1.4).rgb+texture2D(tC,v-px*1.4).rgb)*.24; c+=(texture2D(tC,v+px*3.3).rgb+texture2D(tC,v-px*3.3).rgb)*.115; c+=(texture2D(tC,v+px*5.3).rgb+texture2D(tC,v-px*5.3).rgb)*.045; gl_FragColor=vec4(c,1.); }',
  fin: `uniform sampler2D tC,tP,tL,tQ,tH; uniform vec2 cz; uniform vec3 net,ombre; uniform float eclat,sat,rap; void main(){ vec3 c=texture2D(tC,v).rgb; vec4 f=texture2D(tL,v); float z=texture2D(tP,v).x*2.-1.,d=2.*cz.x*cz.y/(cz.y+cz.x-z*(cz.y-cz.x)),l=.35*smoothstep(net.x,net.y,d)+.65*smoothstep(net.y,net.z,d); if(f.a>.01) c=mix(c,f.rgb/f.a,smoothstep(.02,.45,l));
    c+=(texture2D(tQ,v).rgb*.55+texture2D(tH,v).rgb*.75)*eclat; float y=dot(c,vec3(.25,.6,.15)); c=max(mix(vec3(y),c,sat),0.); c=mix(c,c*c*(3.-2.*min(c,1.)),.16*step(max(c.r,max(c.g,c.b)),1.)); vec2 w=(v-.5)*vec2(min(rap,1.4),1.); c=mix(c,c*mix(ombre,vec3(1.),.45),smoothstep(.42,1.,length(w))*.55); gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/255.; }`,
};
export function creerImageLegere(R) {
  // couleurs sur 32 bits si l'appareil sait y dessiner, sinon sur 64 comme l'image habituelle
  const T = R.extensions.has('EXT_color_buffer_float') ? { type: THREE.HalfFloatType, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F', depthBuffer: false } : { type: THREE.HalfFloatType, depthBuffer: false }, cible = o => new THREE.WebGLRenderTarget(4, 4, o), A = cible({ ...T, depthBuffer: true, samples: 4 }), H4 = { type: THREE.HalfFloatType, depthBuffer: false }, loin = cible(H4), flou = cible(H4), q1 = cible(T), q2 = cible(T), h1 = cible(T), h2 = cible(T); A.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); const S = new THREE.Scene(), e = new THREE.Mesh(g), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); e.frustumCulled = false; S.add(e);
  const U = { tC: { value: null }, tP: { value: A.depthTexture }, cz: { value: new THREE.Vector2() }, net: { value: new THREE.Vector3() }, px: { value: new THREE.Vector2() }, r: { value: 1 }, tL: { value: flou.texture }, tQ: { value: q1.texture }, tH: { value: h1.texture }, eclat: { value: 1 }, sat: { value: 1 }, rap: { value: 1 }, ombre: { value: new THREE.Color() } };
  const M = Object.fromEntries(Object.entries(PASSES).map(([k, f]) => [k, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; ' + f })])), t = new THREE.Vector2();
  const tirer = (m, src, dst, x = 0, y = 0) => { U.tC.value = src.texture; U.px.value.set(x, y); e.material = M[m]; M[m].uniformsNeedUpdate = true; const a = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(dst); R.render(S, cam); R.shadowMap.autoUpdate = a; };
  return { A, taille() { }, // elle suit d'elle-même celle de la toile
    destroy() { for (const q of [A, loin, flou, q1, q2, h1, h2]) q.dispose(); A.depthTexture.dispose(); for (const k in M) M[k].dispose(); g.dispose(); },
    rendre(scene, c, net, o) {
    R.getDrawingBufferSize(t); if (A.width !== t.x || A.height !== t.y) { A.setSize(t.x, t.y); for (const [q, k] of [[loin, 3], [flou, 3], [q1, 4], [q2, 4], [h1, 12], [h2, 12]]) q.setSize(Math.max(2, t.x / k | 0), Math.max(2, t.y / k | 0)); }
    R.setRenderTarget(A); R.clear(); R.render(scene, c); U.cz.value.set(c.near, c.far); U.net.value.set(net, net + o.vite, net + o.fond); U.r.value = o.flou * loin.height / 400; U.eclat.value = o.eclat; U.sat.value = o.sat; U.ombre.value.set(o.ombre); U.rap.value = t.x / t.y;
    tirer('loin', A, loin); tirer('flou', loin, flou, 1 / loin.width, 1 / loin.height); tirer('vif', A, q1, 1 / t.x, 1 / t.y); tirer('gauss', q1, q2, 1 / q1.width, 0); tirer('gauss', q2, q1, 0, 1 / q1.height); tirer('gauss', q1, h2, 1.6 / h1.width, 0); tirer('gauss', h2, h1, 0, 1.6 / h1.height); tirer('fin', A, null);
  } };
}
