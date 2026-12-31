// La peinture de « Splatch ». Toutes les formes d'un monde sont dépliées dans une seule grande image (l'atlas).
// Une tache est dessinée dans cette image d'après la position 3D de chaque point : mille lancers ne coûtent pas plus cher qu'un seul.
import * as THREE from 'three';

export const ATLAS = 2048, BORD = .1; // BORD : largeur du bourrelet de peinture, en unités du monde
const OMBRE = 1024, MARGE = 3, LOT = 8, V = () => new THREE.Vector3();

/* ── Dépliage : chaque forme est découpée en facettes regardant ±x, ±y ou ±z, projetées à plat ── */
const PLAN = [[2, 1], [0, 2], [0, 1]];
export function deplier(g) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, nt = I.length / 3, par = new Map(), cl = new Uint8Array(nt);
  const racine = a => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; };
  const a = V(), b = V(), c = V();
  for (let t = 0; t < nt; t++) {
    const [i, j, k] = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]]; a.fromArray(P, i * 3); b.fromArray(P, j * 3).sub(a); c.fromArray(P, k * 3).sub(a); b.cross(c);
    const x = Math.abs(b.x), y = Math.abs(b.y), z = Math.abs(b.z), ax = y >= x && y >= z ? 1 : x >= z ? 0 : 2, s = cl[t] = ax * 2 + (b.getComponent(ax) < 0 ? 1 : 0);
    const n = [i * 6 + s, j * 6 + s, k * 6 + s]; for (const q of n) if (!par.has(q)) par.set(q, q); const r = racine(n[0]); par.set(racine(n[1]), r); par.set(racine(n[2]), r);
  }
  const num = new Map(), ilots = new Map(), pos = [], nor = [], ch = [], ix = new Uint32Array(I.length), liste = [];
  for (let t = 0; t < nt; t++) for (let e = 0; e < 3; e++) {
    const v = I[t * 3 + e], q = v * 6 + cl[t]; let m = num.get(q);
    if (m === undefined) {
      m = num.size; num.set(q, m); const r = racine(q); let o = ilots.get(r); if (!o) { o = { ax: cl[t] >> 1, min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] }; ilots.set(r, o); liste.push(o); }
      for (let d = 0; d < 3; d++) { const w = P[v * 3 + d]; pos.push(w); nor.push(N[v * 3 + d]); o.min[d] = Math.min(o.min[d], w); o.max[d] = Math.max(o.max[d], w); } ch.push(o);
    }
    ix[t * 3 + e] = m;
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); o.setIndex(new THREE.BufferAttribute(ix, 1));
  o.userData = { ilots: liste, ch }; return o;
}
// range tous les îlots dans l'atlas, à la plus grande échelle qui tient
function ranger(meshes) {
  const L = []; for (const m of meshes) { const s = m.getWorldScale(V()).x * (m.userData.finesse || 1); for (const o of m.geometry.userData.ilots) { const [u, v] = PLAN[o.ax]; o.e = s; o.lu = (o.max[u] - o.min[u]) * s; o.lv = (o.max[v] - o.min[v]) * s; o.tourne = o.lv > o.lu; L.push(o); } }
  L.sort((a, b) => Math.min(b.lu, b.lv) - Math.min(a.lu, a.lv));
  for (let d = 130; d > 8; d *= .96) {
    let x = 0, y = 0, h = 0, ok = true;
    for (const o of L) { const w = Math.ceil(Math.max(o.lu, o.lv) * d) + MARGE * 2, k = Math.ceil(Math.min(o.lu, o.lv) * d) + MARGE * 2; if (w > ATLAS) { ok = false; break; } if (x + w > ATLAS) { x = 0; y += h; h = 0; } if (y + k > ATLAS) { ok = false; break; } o.x = x + MARGE; o.y = y + MARGE; o.w = w; o.h = k; x += w; h = Math.max(h, k); }
    if (!ok) continue;
    for (const m of meshes) { const g = m.geometry, P = g.attributes.position.array, U = g.attributes.uv, { ch } = g.userData; for (let i = 0; i < ch.length; i++) { const o = ch[i], [u, v] = PLAN[o.ax], a = (P[i * 3 + u] - o.min[u]) * o.e * d, b = (P[i * 3 + v] - o.min[v]) * o.e * d; U.setXY(i, (o.x + (o.tourne ? b : a)) / ATLAS, (o.y + (o.tourne ? a : b)) / ATLAS); } delete g.userData.ch; }
    return d;
  }
  throw new Error('atlas trop petit');
}

/* ── Formes des taches : un carnet de 8 éclaboussures, gardées comme une distance au bord ── */
const NX = 4, NY = 2, CASE = 256, RAY = CASE / 3.2, PLAGE = .35;
function carnet() {
  const w = NX * CASE, h = NY * CASE, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }), al = (a, b) => a + Math.random() * (b - a); g.fillStyle = '#fff';
  for (let i = 0; i < NX * NY; i++) {
    g.save(); g.beginPath(); g.rect((i % NX) * CASE + 3, (i / NX | 0) * CASE + 3, CASE - 6, CASE - 6); g.clip(); g.translate((i % NX + .5) * CASE, ((i / NX | 0) + .5) * CASE); g.scale(RAY, RAY);
    const n = 9 + (Math.random() * 5 | 0), pts = []; for (let k = 0; k < n; k++) { const a = (k + al(-.25, .25)) / n * 7 * .8976, r = al(.68, .92); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    g.beginPath(); for (let k = 0; k < n; k++) { const p = pts[k], q = pts[(k + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; k ? 0 : g.moveTo((pts[n - 1][0] + p[0]) / 2, (pts[n - 1][1] + p[1]) / 2); g.quadraticCurveTo(p[0] * 1.12, p[1] * 1.12, ...m); } g.fill();
    for (let k = 0, m = 8 + (Math.random() * 5 | 0); k < m; k++) { // langues terminées par une goutte
      const a = (k + al(-.35, .35)) / m * 6.283, l = al(.85, 1.32), r = al(.05, .125); g.save(); g.rotate(a); g.beginPath(); g.moveTo(.5, -r * 2.3); g.quadraticCurveTo(l * .72, -r * .38, l, -r * .8); g.lineTo(l, r * .8); g.quadraticCurveTo(l * .72, r * .38, .5, r * 2.3); g.fill(); g.beginPath(); g.ellipse(l, 0, r * 1.25, r, 0, 0, 7); g.fill(); g.restore();
    }
    for (let k = 0; k < 13; k++) { const a = al(0, 6.283), l = al(1.02, 1.46), r = al(.022, .075) * (1.6 - l * .5); g.save(); g.rotate(a); g.beginPath(); g.ellipse(l, 0, r * al(1, 1.7), r, 0, 0, 7); g.fill(); g.restore(); }
    g.restore();
  }
  const im = g.getImageData(0, 0, w, h).data, INF = 1e9;
  const edt = dedans => { // distance exacte au bord (Felzenszwalb), lignes puis colonnes
    const f = new Float32Array(w * h), m = Math.max(w, h), v = new Int32Array(m), z = new Float32Array(m + 1), li = new Float32Array(m); for (let i = 0; i < f.length; i++) f[i] = (im[i * 4 + 3] > 127) === dedans ? INF : 0;
    const passe = (deb, pas, n) => { for (let i = 0; i < n; i++) li[i] = f[deb + i * pas]; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < n; q++) { let s; while ((s = ((li[q] + q * q) - (li[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])) <= z[k] && k > 0) k--; if (s <= z[k]) { v[k] = q; z[k + 1] = INF; continue; } k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; f[deb + q * pas] = (q - v[k]) ** 2 + li[v[k]]; } };
    for (let y = 0; y < h; y++) passe(y * w, 1, w); for (let x = 0; x < w; x++) passe(x, w, h); return f;
  };
  const A = edt(true), B = edt(false), d = new Uint8Array(w * h); for (let i = 0; i < d.length; i++) d[i] = Math.max(0, Math.min(255, 127.5 + (Math.sqrt(A[i]) - Math.sqrt(B[i])) / RAY / PLAGE * 127.5));
  const t = new THREE.DataTexture(d, w, h, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

/* ── Matériau : blanc, lavis d'éveil, puis peinture brillante et épaisse ── */
const ENTETE = `varying vec2 vPU; varying vec3 vMo;\n`;
function greffer(m, u) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = ENTETE + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPU=uv; vMo=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = ENTETE + `uniform sampler2D uPeint,uAO; uniform vec3 uLave,uLave2,uFO,uBlanc; uniform float uFR,uAppel;
      float haut(vec2 p){vec4 t=texture2D(uPeint,p);return smoothstep(.42,1.,t.a)+dot(t.rgb,vec3(.10,.07,.05))*step(.5,t.a);}\n` + s.fragmentShader
      .replace('#include <map_fragment>', `vec4 pt=texture2D(uPeint,vPU); float bo=clamp(fwidth(pt.a)*.75,.012,.2), mp=smoothstep(.5-bo,.5+bo,pt.a);
        float fr=uFR-distance(vMo,uFO)+sin(vMo.x*3.1+vMo.y*2.3)*.18+sin(vMo.z*3.7-vMo.y*1.9)*.18, la=smoothstep(0.,.12,fr), li=la*(1.-smoothstep(.12,.9,fr));
        vec3 fond=mix(uBlanc,mix(uLave,uLave2,smoothstep(-.4,1.,sin(vMo.x*.9+vMo.z*.7+vMo.y*1.3))),la); fond+=li*.35;
        diffuseColor.rgb=mix(fond,pow(pt.rgb,vec3(2.2)),mp);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.24,mp);')
      .replace('#include <normal_fragment_maps>', `{ vec2 dx=dFdx(vPU),dy=dFdy(vPU); float h0=haut(vPU); vec2 dh=vec2(haut(vPU+dx)-h0,haut(vPU+dy)-h0)*.05*float(max(abs(dx.x)+abs(dx.y),abs(dy.x)+abs(dy.y))<.02);
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float de=dot(sx,r1); normal=normalize(abs(de)*normal-sign(de)*(dh.x*r1+dh.y*r2)); }`)
      .replace('#include <aomap_fragment>', `float ao=texture2D(uAO,vPU).r; vec3 aot=mix(vec3(.50,.58,.86)*(ao+.12),vec3(1.),ao*ao*(3.-2.*ao)); reflectedLight.indirectDiffuse*=aot; reflectedLight.indirectSpecular*=ao*ao; reflectedLight.directDiffuse*=mix(.72,1.,ao);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uAppel*(1.-mp)*(1.-la)*vec3(.16,.5,.62);');
  };
  m.customProgramCacheKey = () => 'splatch'; return m;
}

/* ── L'atelier : un atlas par monde, réutilisé de monde en monde ── */
export function creerPeinture(R, leger, partage = null) { // partage : l'atlas d'une autre peinture
  const cible = (n, type, o = {}) => new THREE.WebGLRenderTarget(n, n, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, ...o });
  const atlas = partage || cible(ATLAS, THREE.UnsignedByteType), ao = cible(OMBRE, THREE.UnsignedByteType), motif = carnet(), camUV = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const SOMMET = `uniform float uPas,uPx; varying vec3 vP,vN; varying vec2 vO; void main(){ vec2 o=gl_InstanceID==4?vec2(0.):vec2(gl_InstanceID%2==0?-1.:1.,gl_InstanceID<2?-1.:1.); vP=(modelMatrix*vec4(position,1.)).xyz; vN=normalize(mat3(modelMatrix)*normal); vO=o*uPas*uPx; gl_Position=vec4((uv+o*uPas)*2.-1.,0.,1.); }`;
  const A = Array.from({ length: LOT }, () => new THREE.Vector4()), B = Array.from({ length: LOT }, () => new THREE.Vector4()), C = Array.from({ length: LOT }, () => new THREE.Vector4());
  const uni = { uPas: { value: 1.3 / ATLAS }, uPx: { value: ATLAS }, uN: { value: 0 }, uA: { value: A }, uB: { value: B }, uC: { value: C }, uMotif: { value: motif }, uMince: { value: 0 } };
  const CHAMP = `uniform vec4 uA[${LOT}],uB[${LOT}],uC[${LOT}]; uniform int uN; uniform float uMince; uniform sampler2D uMotif; varying vec3 vP,vN; varying vec2 vO; vec3 vV;
    float champ(int i){ vec3 d=vV-uA[i].xyz; float R=uA[i].w,sd;
      if(uB[i].w<-5.){ vec3 b=uB[i].xyz; sd=R-length(d-b*clamp(dot(d,b)/max(dot(b,b),1e-6),0.,1.)); }
      else { vec3 n=uB[i].xyz,t=normalize(cross(n,abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0))),e=cross(n,t); float l=length(d); vec2 q=vec2(dot(d,t),dot(d,e)); q*=min(l/max(length(q),1e-4),1.4)/R; float ec=max(0.,abs(dot(d,n))-.3*R)*.7; float al=dot(normalize(vN),n), ro=.8*R-l; float c=cos(uB[i].w),s=sin(uB[i].w); q=mat2(c,s,-s,c)*q; if(max(abs(q.x),abs(q.y))>1.57) return 0.;
        q=q/3.2+.5; float k=uC[i].w; sd=(texture2D(uMotif,(q+vec2(mod(k,${NX}.),floor(k/${NX}.)))/vec2(${NX}.,${NY}.)).r-.5)*${(PLAGE * 2).toFixed(2)}*R; sd=mix(ro,sd-ec,smoothstep(.25,.7,abs(al))); sd=min(sd,(al+.15+uMince)*.4); }
      return clamp(.5+sd/${(BORD * 2).toFixed(3)},0.,1.); }\n`;
  const commun = { vertexShader: SOMMET, uniforms: uni, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, toneMapped: false };
  const mCoul = new THREE.ShaderMaterial({ ...commun, fragmentShader: CHAMP + 'void main(){ vV=vP+dFdx(vP)*vO.x+dFdy(vP)*vO.y; vec4 r=vec4(0.); for(int i=0;i<uN;i++){ float w=smoothstep(.26,.4,champ(i)); r=vec4(uC[i].rgb*w,w)+r*(1.-w); } if(r.a<.004) discard; gl_FragColor=r; }', blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const mHaut = new THREE.ShaderMaterial({ ...commun, fragmentShader: CHAMP + 'void main(){ vV=vP+dFdx(vP)*vO.x+dFdy(vP)*vO.y; float h=0.; for(int i=0;i<uN;i++) h=max(h,champ(i)); if(h<.004) discard; gl_FragColor=vec4(0.,0.,0.,h); }', blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, blendEquationAlpha: THREE.MaxEquation });

  let copies = [], file = [], taches = 0; const vide = new THREE.Color(1, 1, 1), sauf = new THREE.Color(), c1 = V(), bs = new THREE.Sphere();
  const vers = (rt, f) => { const a = R.getRenderTarget(), ac = R.autoClear, tm = R.shadowMap.autoUpdate; R.getClearColor(sauf); const al = R.getClearAlpha(); R.autoClear = false; R.shadowMap.autoUpdate = false; R.setRenderTarget(rt); f(); rt.scissorTest = false; R.setRenderTarget(a); R.autoClear = ac; R.shadowMap.autoUpdate = tm; R.setClearColor(sauf, al); };
  const effacer = () => { file = []; taches = 0; vers(atlas, () => { R.setClearColor(vide, 0); R.clear(true, false, false); }); };

  // les creux s'assombrissent : on regarde le monde depuis des dizaines de directions du ciel et on compte ce que chaque point voit
  function creuser(S, rayon, centre) {
    const n = leger ? 40 : 72, prof = new THREE.WebGLRenderTarget(OMBRE, OMBRE, { depthTexture: new THREE.DepthTexture(OMBRE, OMBRE, THREE.UnsignedIntType) }), somme = cible(OMBRE, THREE.HalfFloatType), cam = new THREE.OrthographicCamera(-rayon, rayon, rayon, -rayon, .1, rayon * 4), rust = !!R.rust, simple = rust ? new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(gl_FragCoord.z); }' }) : new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); if (rust) prof.texture.type = THREE.HalfFloatType;
    const u = { uPas: { value: 1.2 / OMBRE }, uPx: { value: OMBRE }, uM: { value: new THREE.Matrix4() }, uD: { value: V() }, uZ: { value: rust ? prof.texture : prof.depthTexture } };
    const mat = new THREE.ShaderMaterial({ vertexShader: SOMMET, uniforms: u, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, fragmentShader: `uniform mat4 uM; uniform vec3 uD; uniform sampler2D uZ; varying vec3 vP,vN; void main(){ float w=max(dot(normalize(vN),uD),0.); vec3 q=(uM*vec4(vP+normalize(vN)*.03,1.)).xyz*.5+.5; float v=step(q.z-.0012,texture2D(uZ,q.xy).r); gl_FragColor=vec4(w*v,w,0.,1.)*.1; }` });
    const sUV = new THREE.Scene(); sUV.matrixWorldAutoUpdate = true; copies.forEach(c => { c.material = mat; sUV.add(c); });
    vers(somme, () => { R.setClearColor(0, 0); R.clear(true, false, false); }); const garde = S.overrideMaterial, fond = S.background; S.overrideMaterial = simple; S.background = null;
    for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.25, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)); u.uD.value.set(Math.cos(a) * r, y, Math.sin(a) * r); cam.position.copy(centre).addScaledVector(u.uD.value, rayon * 2); cam.up.set(0, Math.abs(y) > .9 ? 0 : 1, Math.abs(y) > .9 ? 1 : 0); cam.lookAt(centre); cam.updateMatrixWorld(); u.uM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      vers(prof, () => { if (rust) R.setClearColor(vide, 1); R.clear(true, true, false); R.render(S, cam); }); vers(somme, () => R.render(sUV, camUV)); }
    S.overrideMaterial = garde; S.background = fond;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uS: { value: somme.texture } }, depthTest: false, vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D uS; varying vec2 v; void main(){vec2 t=texture2D(uS,v).rg; if(t.g<.4) for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) t+=texture2D(uS,v+vec2(float(i),float(j))/1024.).rg; float a=t.g>.001?t.r/t.g:.7; gl_FragColor=vec4(a,0.,0.,1.);}' })); q.frustumCulled = false;
    vers(ao, () => { R.clear(true, false, false); R.render(q, camUV); }); const lu = new Uint8Array(OMBRE * OMBRE * 4); R.readRenderTargetPixels(ao, 0, 0, OMBRE, OMBRE, lu);
    copies.forEach(c => sUV.remove(c)); prof.depthTexture.dispose(); prof.dispose(); somme.dispose(); simple.dispose(); mat.dispose(); q.geometry.dispose(); q.material.dispose(); return lu;
  }

  return {
    atlas, motif, effacer, get taches() { return taches; },
    matiere() { const u = { uPeint: { value: atlas.texture }, uAO: { value: ao.texture }, uBlanc: { value: new THREE.Color(.92, .92, .935) }, uLave: { value: new THREE.Color(1, 1, 1) }, uLave2: { value: new THREE.Color(1, 1, 1) }, uFO: { value: V() }, uFR: { value: -9 }, uAppel: { value: 0 } }, m = greffer(new THREE.MeshStandardMaterial({ roughness: .88, envMapIntensity: 1 }), u); m.u = u; return m; },
    // prépare un monde : dépliage rangé, ombres douces, points de contrôle sur chaque forme
    preparer(S, meshes, rayon, centre) {
      S.updateMatrixWorld(true); copies.forEach(c => c.geometry.dispose()); this.finesse = ranger(meshes);
      copies = meshes.map(m => { const g = new THREE.InstancedBufferGeometry(); g.index = m.geometry.index; g.attributes = m.geometry.attributes; g.instanceCount = 5; const c = new THREE.Mesh(g); c.frustumCulled = false; c.matrixAutoUpdate = false; c.matrix.copy(m.matrixWorld); c.matrixWorldNeedsUpdate = true; c.src = m; m.geometry.computeBoundingSphere(); return c; });
      effacer(); const lu = creuser(S, rayon, centre);
      for (const m of meshes) { // points répartis selon la surface ; ceux que rien n'éclaire sont cachés, on ne les compte pas
        const g = m.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array, I = g.index.array, cum = []; let s = 0; const a = V(), b = V(), c = V(); for (let t = 0; t < I.length; t += 3) { a.fromArray(P, I[t] * 3); b.fromArray(P, I[t + 1] * 3).sub(a); c.fromArray(P, I[t + 2] * 3).sub(a); s += b.cross(c).length() / 2; cum.push(s); }
        const e = m.getWorldScale(V()).x, n = Math.max(14, Math.min(420, Math.round(s * e * e * 7))), pts = m.pts = []; let t = 0;
        for (let i = 0; i < n; i++) { const w = (i + .5) / n * s; while (cum[t] < w) t++; let r = Math.random(), q = Math.random(); if (r + q > 1) { r = 1 - r; q = 1 - q; } const [x, y, z] = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]], mix = (T, d, k) => T[x * d + k] * (1 - r - q) + T[y * d + k] * r + T[z * d + k] * q; const px = (mix(U, 2, 0) * OMBRE | 0) + (mix(U, 2, 1) * OMBRE | 0) * OMBRE; if (lu[px * 4] < 46) continue; pts.push({ p: new THREE.Vector3(mix(P, 3, 0), mix(P, 3, 1), mix(P, 3, 2)), n: new THREE.Vector3(mix(N, 3, 0), mix(N, 3, 1), mix(N, 3, 2)).normalize(), ok: false }); }
      }
    },
    tache(p, n, r, coul) { file.push([p.x, p.y, p.z, r, n.x, n.y, n.z, Math.random() * 6.283, coul, Math.random() * NX * NY | 0, r * 1.6, null]); taches++; },
    // un bout de coulure, de a vers b, sur une seule forme
    trait(a, b, r, coul, mesh) { file.push([a.x, a.y, a.z, r, b.x - a.x, b.y - a.y, b.z - a.z, -9, coul, 0, r + BORD + a.distanceTo(b), mesh]); },
    // dessine tout ce qui attend, forme par forme, en se limitant au petit rectangle touché
    tick() {
      if (!file.length) return; const lots = file; file = [];
      vers(atlas, () => {
        atlas.scissorTest = true;
        for (const c of copies) {
          const m = c.src, L = []; bs.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld);
          for (const f of lots) if (f[11] ? f[11] === m : Math.hypot(f[0] - bs.center.x, f[1] - bs.center.y, f[2] - bs.center.z) < bs.radius + f[10]) L.push(f); if (!L.length) continue;
          c.matrix.copy(m.matrixWorld); c.matrixWorldNeedsUpdate = true; uni.uMince.value = m.userData.mince ? 2 : 0; const inv = m.matrixWorld.clone().invert(), e = m.matrixWorld.getMaxScaleOnAxis();
          for (let d = 0; d < L.length; d += LOT) {
            const l = L.slice(d, d + LOT); let x0 = ATLAS, y0 = ATLAS, x1 = 0, y1 = 0; uni.uN.value = l.length;
            l.forEach((f, i) => { A[i].set(f[0], f[1], f[2], f[3]); B[i].set(f[4], f[5], f[6], f[7]); C[i].set(f[8].r, f[8].g, f[8].b, f[9]); c1.set(f[0], f[1], f[2]).applyMatrix4(inv); const r = f[10] / e * 1.1, q = [c1.x, c1.y, c1.z];
              for (const o of m.geometry.userData.ilots) { if (q[0] + r < o.min[0] || q[0] - r > o.max[0] || q[1] + r < o.min[1] || q[1] - r > o.max[1] || q[2] + r < o.min[2] || q[2] - r > o.max[2]) continue; const [u, v] = PLAN[o.ax], k = o.e * this.finesse, fu = (q[u] - o.min[u]) * k, fv = (q[v] - o.min[v]) * k, cx = o.x + (o.tourne ? fv : fu), cy = o.y + (o.tourne ? fu : fv), rr = r * k + 3; x0 = Math.min(x0, Math.max(o.x - MARGE, cx - rr)); y0 = Math.min(y0, Math.max(o.y - MARGE, cy - rr)); x1 = Math.max(x1, Math.min(o.x - MARGE + o.w, cx + rr)); y1 = Math.max(y1, Math.min(o.y - MARGE + o.h, cy + rr)); } });
            if (x1 <= x0 || y1 <= y0) continue; atlas.scissor.set(Math.floor(x0), Math.floor(y0), Math.ceil(x1 - x0) + 1, Math.ceil(y1 - y0) + 1); R.setRenderTarget(atlas); c.material = mCoul; R.render(c, camUV); c.material = mHaut; R.render(c, camUV);
          }
        }
      });
    },
    destroy() { atlas.dispose(); ao.dispose(); motif.dispose(); copies.forEach(c => c.geometry.dispose()); mCoul.dispose(); mHaut.dispose(); },
  };
}
