// Paf allégé, toujours en Three.js : la lumière du décor immobile est calculée une fois et rangée dans ses sommets, ses formes sont simplifiées puis réunies,
// seuls les animaux et la balle refont leur ombre, et l'image finale coûte moins. Le jeu, les animaux et leurs matières ne changent pas.
//   const L = await alleger(jeu.dbg, MeshoptSimplifier)   L.rendre() remplace sc.rendre() ; L.lots sert à l'export vers Rust
import * as THREE from 'three';
import { LISERE } from '../../games/paf/formes.js';
import { regrouper } from './animaux.js';
const { ShaderChunk } = THREE, MAX = 4, V = (x, y, z) => new THREE.Vector3(x, y, z);
const PCAM = [0, 5.7, 16.6], VISE = [0, 1.1, .4]; // d'où la lumière est calculée : la place moyenne de la caméra pendant un échange
const LARGE = [-17, -18, 34, 33], FIN_OMBRE = 50; // x, z, largeur, longueur du sol dont l'ombre du décor peut être gardée dans une image ; pixels par mètre

// réunit les sommets identiques : n nombres par sommet
function souder(cols) { const N = cols[0].a.length / cols[0].n, vus = new Map(), ix = new Uint32Array(N), garde = []; for (let i = 0; i < N; i++) { let k = ''; for (const { a, n, q } of cols) for (let j = 0; j < n; j++) k += Math.round(a[i * n + j] * q) + ','; let v = vus.get(k); if (v === undefined) { v = garde.length; vus.set(k, v); garde.push(i); } ix[i] = v; } return { ix, garde }; }
const prend = (a, n, G) => { const r = new Float32Array(G.length * n); G.forEach((i, k) => { for (let j = 0; j < n; j++) r[k * n + j] = a[i * n + j]; }); return r; };

// coupe en deux les arêtes plus longues que `max` : une ombre qui tombe au milieu d'une longue pièce a besoin de sommets pour s'y ranger. L : [tableau, nombres par sommet], positions en premier
function decouper(IX, L, max) {
  const T = L.map(([a]) => Array.from(a)), P = T[0]; let ix = Array.from(IX); for (let tour = 0; tour < 7; tour++) {
    const milieu = new Map(), long = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) > max, mi = (a, b) => { const k = a < b ? a * 1e7 + b : b * 1e7 + a; let m = milieu.get(k); if (m === undefined) { m = P.length / 3; milieu.set(k, m); L.forEach(([, n], t) => { for (let j = 0; j < n; j++) T[t].push((T[t][a * n + j] + T[t][b * n + j]) / 2); }); } return m; }, J = [];
    for (let i = 0; i < ix.length; i += 3) { let [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]], q = [long(a, b), long(b, c), long(c, a)], n = q[0] + q[1] + q[2]; if (!n) { J.push(a, b, c); continue; } while (n === 3 ? 0 : !q[0] || n === 2 && !q[1]) { [a, b, c] = [b, c, a]; q = [q[1], q[2], q[0]]; }
      const u = mi(a, b); if (n === 1) J.push(a, u, c, u, b, c); else { const v = mi(b, c); if (n === 2) J.push(u, b, v, a, u, v, a, v, c); else { const w = mi(c, a); J.push(a, u, w, u, b, v, w, v, c, u, v, w); } } }
    ix = J; if (!milieu.size) break;
  } return [Uint32Array.from(ix), ...T.map(t => new Float32Array(t))];
}

// ce que `greffe` (formes.js) ajoute à une matière : déplacement des sommets, couleur et lueur calculées pixel par pixel
function greffon(m) { const s = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <color_fragment>\n@@\n#include <opaque_fragment>' }; m.onBeforeCompile(s); const [tete, c = ''] = s.fragmentShader.split('#include <color_fragment>'), [couleur, sortie = ''] = c.split('\n@@\n'); return { tete, couleur: couleur.trim(), sortie: sortie.replace('#include <opaque_fragment>', '').replace(LISERE, '').trim(), sommet: (/mo=modelMatrix\*mo;\n([^]*)\n vM=mo\.xyz;/.exec(s.vertexShader)?.[1] || '').trim(), uniforms: s.uniforms }; }

export async function alleger(d, Simp, { simplifier = true } = {}) {
  await Simp.ready; const { sc, me, him } = d, { R, S, cam } = sc, bilan = { avant: 0, apres: 0 };
  // vue de référence
  const c0 = new THREE.PerspectiveCamera(49, 1.8, .5, 900); c0.position.set(...PCAM); c0.lookAt(...VISE); c0.updateMatrixWorld(); S.updateMatrixWorld(true);
  let sol; S.traverse(o => { if (o.isDirectionalLight && o.castShadow) sol = o; });
  const danse = o => { for (let p = o; p; p = p.parent) if (p === me.g || p === him.g || p.u) return true; return false; }, tous = []; S.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite) tous.push(o); });
  // le décor est avancé de quelques secondes, puis remis en place : ce qui a bougé entre-temps (poissons, tortue, lotus, voiliers) n'est pas immobile
  const t0 = trouverU(S).uT.value, place = () => { S.updateMatrixWorld(true); return tous.map(o => o.matrixWorld.elements.join() + (o.isInstancedMesh ? o.instanceMatrix.array.slice(0, 48).join() : '')); }, avant = place(); sc.anime(t0 + 7.3, 0, 26); const apres = place(), bouge = new Set(tous.filter((o, i) => avant[i] !== apres[i])); sc.anime(t0, 0, 26); S.updateMatrixWorld(true);
  const mat = o => [].concat(o.material), fixes = tous.filter(o => o.isMesh && !bouge.has(o) && !danse(o) && mat(o).every(m => !m.transparent && !m.isShaderMaterial) && o.renderOrder < 2 && !(o.geometry.type === 'SphereGeometry' && o.castShadow && mat(o)[0].emissiveIntensity === .42) && !o.parent?.children.some(q => mat(q)[0]?.emissiveIntensity === .42));
  // le filet et sa bande bougent quand la balle les touche : ils restent à part
  const bande = fixes.find(o => { const b = o.geometry; b.computeBoundingBox(); const s = b.boundingBox.getSize(V()); return Math.abs(s.x - 10) < .1 && s.y < .12 && s.z < .06; });
  // un sol dessiné pixel par pixel garde sa matière. Ce qui ne reçoit pas d'ombre (sable, récif) peut être cuit : seul son dessin reste calculé
  const cuits = [], sols = [], G = new Map(fixes.map(o => [o, greffon(mat(o)[0])])); for (const o of fixes) { if (o === bande) continue; if (mat(o).some(m => m.map && !m.alphaTest || m.isMeshPhysicalMaterial) || G.get(o).couleur && o.receiveShadow) sols.push(o); else cuits.push(o); }

  /* ── ombre du décor seul, une fois, très fine ── */
  const vu = new Map(tous.map(o => [o, o.visible])), auto = R.shadowMap.autoUpdate, taille = sol.shadow.mapSize.x, rayon = sol.shadow.radius; R.shadowMap.autoUpdate = false;
  for (const g of [me.g, him.g]) g.visible = false; for (const o of tous) if (!fixes.includes(o)) o.visible = false; sol.shadow.map?.dispose(); sol.shadow.map = null; sol.shadow.mapSize.setScalar(4096); sol.shadow.radius = rayon * 3; R.shadowMap.needsUpdate = true;
  const jette = new THREE.WebGLRenderTarget(4, 4); R.setRenderTarget(jette); R.render(S, c0); for (const o of fixes) o.visible = false;

  /* ── lumière calculée sommet par sommet : chaque sommet est dessiné comme un point, dans sa propre case, avec la vraie matière du jeu ── */
  function cuire(geo, m, { sommet, couleur }) {
    const n = geo.attributes.position.count, W = 2048, H = Math.ceil(n / W), t = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), q = m.clone(), av = m.onBeforeCompile;
    q.map = null; q.alphaTest = 0; q.depthTest = false; q.blending = THREE.NoBlending; q.onBeforeCompile = (s, r) => { av.call(m, s, r); if (sommet.includes('instanceMatrix')) s.vertexShader = s.vertexShader.replace(sommet, ''); if (couleur) s.fragmentShader = s.fragmentShader.replace(couleur, ''); s.vertexShader = s.vertexShader.replace(/}\s*$/, `int cas=gl_VertexID; gl_Position=vec4((float(cas%${W})+.5)/${W}.*2.-1.,(float(cas/${W})+.5)/${H}.*2.-1.,0.,1.); gl_PointSize=1.; }`); }; q.customProgramCacheKey = () => 'cuit' + H + m.customProgramCacheKey();
    const p = new THREE.Points(geo, q); p.frustumCulled = false; p.receiveShadow = true; S.add(p); R.setRenderTarget(t); R.setClearColor(0, 0); R.clear(); R.render(S, c0); const b = new Float32Array(W * H * 4); R.readRenderTargetPixels(t, 0, 0, W, H, b); p.removeFromParent(); q.dispose(); t.dispose();
    const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] = Math.min(MAX, Math.max(0, b[i * 4 + j])); return c;
  }
  const lots = { pres: [], loin: [], presDeux: [], loinDeux: [], feuPres: [], feuLoin: [] }, dessins = {}; // « Deux » : matières vues des deux côtés
  for (const o of cuits) {
    const m = mat(o)[0], loin = o.layers.mask & 2, feuille = !!m.alphaTest, deux = m.side === THREE.DoubleSide, gr = G.get(o), g = o.geometry, serie = o.isInstancedMesh; let P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color?.array, n = P.length / 3, ix = g.index ? Uint32Array.from(g.index.array) : null; bilan.avant += (ix ? ix.length : n) / 3 * (serie ? o.count : 1);
    let UV = feuille ? g.attributes.uv.array : null, SO = feuille ? g.attributes.souple.array : null; if (!C) { C = new Float32Array(n * 3).fill(1); }
    // vent : poids de chaque sommet (herbe : avec la hauteur ; fleurs et épis : d'un bloc)
    if (!SO) { SO = new Float32Array(n); const cle = m.customProgramCacheKey(); if (cle.includes('float so=position.y*position.y')) for (let i = 0; i < n; i++) SO[i] = P[i * 3 + 1] ** 2 * .12; else if (cle.includes('ve*1.2))*.06')) SO.fill(.06); }
    // palmes, algues, anémones : même balancement que le reste, d'autant plus ample qu'on s'éloigne du pied
    const pied = gr.sommet.includes('vq=instanceMatrix') ? i => P[i * 3 + 2] ** 2 * .045 : gr.sommet.includes('position.y*3.') ? i => P[i * 3 + 1] ** 2 * .55 : gr.sommet.includes('instanceMatrix') ? i => P[i * 3 + 1] * .2 : null; if (pied) for (let i = 0; i < n; i++) SO[i] = pied(i);
    if (!ix) { const s = souder([{ a: P, n: 3, q: 1e4 }, { a: N, n: 3, q: 60 }, { a: C, n: 3, q: 250 }]); ix = s.ix; P = prend(P, 3, s.garde); N = prend(N, 3, s.garde); C = prend(C, 3, s.garde); SO = prend(SO, 1, s.garde); n = s.garde.length; }
    const simple = (err, attr, poids) => { if (!simplifier || feuille) return; [ix] = Simp.simplifyWithAttributes(ix, P, 3, attr, attr.length / n, poids, null, 0, err, ['ErrorAbsolute', 'Permissive', 'Prune']); };
    if (serie) { const a = new Float32Array(n * 6); for (let i = 0; i < n; i++) { a.set(N.subarray(i * 3, i * 3 + 3), i * 6); a.set(C.subarray(i * 3, i * 3 + 3), i * 6 + 3); } simple(o.geometry.attributes.position.count > 400 ? .014 : .006, a, [.012, .012, .012, .02, .02, .02]); }
    // mise à plat dans le monde
    let K = serie ? o.count : 1; const M = new THREE.Matrix4(), M3 = new THREE.Matrix3(), v = V(); let Q = new Float32Array(n * K * 3), NN = new Float32Array(n * K * 3), CC = new Float32Array(n * K * 3), SS = new Float32Array(n * K), IX = new Uint32Array(ix.length * K);
    for (let k = 0; k < K; k++) { if (serie) { o.getMatrixAt(k, M); M.premultiply(o.matrixWorld); } else M.copy(o.matrixWorld); M3.getNormalMatrix(M); const ech = pied ? Math.hypot(M.elements[0], M.elements[1], M.elements[2]) : 1, ic = o.instanceColor?.array; for (let i = 0; i < n; i++) { const e = (k * n + i) * 3; v.fromArray(P, i * 3).applyMatrix4(M).toArray(Q, e); v.fromArray(N, i * 3).applyMatrix3(M3).normalize().toArray(NN, e); for (let j = 0; j < 3; j++) CC[e + j] = C[i * 3 + j] * (ic ? ic[k * 3 + j] : 1); SS[k * n + i] = SO[i] * ech; } for (let i = 0; i < ix.length; i++) IX[k * ix.length + i] = ix[i] + k * n; }
    if (simplifier && o.receiveShadow && !loin && !serie && !feuille) { [IX, Q, NN, CC, SS] = decouper(IX, [[Q, 3], [NN, 3], [CC, 3], [SS, 1]], .45); n = SS.length; }
    const plat = new THREE.BufferGeometry(); plat.setAttribute('position', new THREE.BufferAttribute(Q, 3)); plat.setAttribute('normal', new THREE.BufferAttribute(NN, 3)); plat.setAttribute('color', new THREE.BufferAttribute(CC, 3)); if (feuille) plat.setAttribute('souple', new THREE.BufferAttribute(SS, 1));
    // matière vue des deux côtés : Three.js retourne la lumière des faces vues de dos. La face éclairée est celle que la caméra voit
    if (deux) { const dos = new Float32Array(n * K), a = V(), b = V(), c = V(); for (let i = 0; i < IX.length; i += 3) { a.fromArray(Q, IX[i] * 3); b.fromArray(Q, IX[i + 1] * 3).sub(a); c.fromArray(Q, IX[i + 2] * 3).sub(a); b.cross(c); const s = b.dot(c.set(...PCAM).sub(a)); for (let j = 0; j < 3; j++) dos[IX[i + j]] += s; } for (let i = 0; i < n * K; i++) if (dos[i] < 0) for (let j = 0; j < 3; j++) NN[i * 3 + j] *= -1; }
    // les tableaux par exemplaire ne servent plus : la lumière est calculée exemplaire par exemplaire
    const lum = cuire(plat, m, gr); plat.dispose(); P = Q; n *= K; ix = IX; if (!serie) { const err = loin ? .09 : .016, p = loin ? 1.2 : .4; simple(err, lum.map(Math.sqrt), [p, p, p]); }
    let lot = feuille ? loin ? 'feuLoin' : 'feuPres' : (loin ? 'loin' : 'pres') + (deux ? 'Deux' : ''); if (gr.couleur) { lot = 'dessin' + Object.keys(dessins).length + (loin ? 'loin' : ''); dessins[lot] = { ...gr, base: m.color, deux }; lots[lot] = []; }
    lots[lot].push({ P, lum, SS, UV, ix, n }); bilan.apres += ix.length / 3;
  }

  /* ── ombre du décor sur le sol, gardée dans une image ── */
  const b0 = new THREE.Box3(), b1 = new THREE.Box3(); for (const o of sols) if (o.receiveShadow) b0.union(b1.setFromObject(o)); const x0 = Math.max(LARGE[0], b0.min.x), z0 = Math.max(LARGE[1], b0.min.z), ZONE = [x0, z0, Math.min(LARGE[0] + LARGE[2], b0.max.x) - x0, Math.min(LARGE[1] + LARGE[3], b0.max.z) - z0];
  const tv = new THREE.WebGLRenderTarget(Math.round(ZONE[2] * FIN_OMBRE), Math.round(ZONE[3] * FIN_OMBRE), { generateMipmaps: false }), so = new THREE.ShadowMaterial({ color: '#fff', transparent: false }); so.blending = THREE.NoBlending; so.fog = false; so.toneMapped = false;
  // les sols eux-mêmes, vus de dessus : l'ombre suit leur relief
  so.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace(/}\s*$/, `vec4 mz=modelMatrix*vec4(position,1.); gl_Position=vec4((mz.xz-vec2(${ZONE[0]},${ZONE[1]}))/vec2(${ZONE[2]},${ZONE[3]})*2.-1.,-mz.y/60.,1.); }`); s.fragmentShader = s.fragmentShader.replace(/gl_FragColor\s*=[^;]+;/, 'gl_FragColor=vec4(vec3(getShadowMask()),1.);').replace('#include <colorspace_fragment>', ''); }; so.side = THREE.DoubleSide;
  { const L = sols.filter(o => o.receiveShadow).map(o => { const p = new THREE.Mesh(o.geometry, so); p.matrixAutoUpdate = false; p.matrixWorldAutoUpdate = false; p.matrixWorld.copy(o.matrixWorld); p.receiveShadow = true; p.frustumCulled = false; S.add(p); return p; }); R.setRenderTarget(tv); R.setClearColor('#fff', 1); R.clear(); R.render(S, c0); for (const p of L) p.removeFromParent(); so.dispose(); }
  const uV = { value: tv.texture };

  /* ── remise en route : seuls les animaux et la balle font encore une ombre à chaque image ── */
  for (const [o, v] of vu) o.visible = v; me.g.visible = him.g.visible = true; for (const o of cuits) o.removeFromParent(); for (const o of [...sols, bande].filter(Boolean)) o.castShadow = false;
  sol.shadow.map.dispose(); sol.shadow.map = null; sol.shadow.mapSize.setScalar(taille); sol.shadow.radius = rayon; R.shadowMap.autoUpdate = auto; R.shadowMap.needsUpdate = true;
  // le sol garde sa matière ; son soleil est masqué par l'image d'ombre du décor, et la couche de velours disparaît
  const LUM = ShaderChunk.lights_fragment_begin.replace(/(directLight\.color \*= \( directLight\.visible && receiveShadow[^;]*;)/g, '$1\n if(UNROLLED_LOOP_INDEX==0&&receiveShadow){ vec2 uz=(vSol.xz-vec2(' + ZONE[0].toFixed(3) + ',' + ZONE[1].toFixed(3) + '))/vec2(' + ZONE[2].toFixed(3) + ',' + ZONE[3].toFixed(3) + '); if(uz==clamp(uz,0.,1.)) directLight.color*=texture2D(uVis,uz).r; }'); if (!LUM.includes('uVis')) throw new Error('leger.js : lights_fragment_begin a changé');
  // velours du gazon : les mêmes formules que Three.js (Charlie, Neubelt), pour cette seule couche, au lieu de toute la matière « physique »
  const VELOURS = `float velours(vec3 l,vec3 v,vec3 n){ float nl=clamp(dot(n,l),0.,1.),nv=clamp(dot(n,v),0.,1.),nh=clamp(dot(n,normalize(l+v)),0.,1.),s=max(1.-nh*nh,.0078); return nl*pow(s,INVA*.5)*(2.+INVA)/6.2832*min(1.,1./(4.*(nl+nv-nl*nv))); }\n`;
  const LUMV = LUM.replace(/(NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)[^]*?RE_Direct\( directLight[^;]*;)/, '$1\n vel+=directLight.color*velours(directLight.direction,geometryViewDir,geometryNormal);'); if (!LUMV.includes('vel+=')) throw new Error('leger.js : lights_fragment_begin a changé');
  for (const o of sols) { const L = mat(o).map(m => { const av = m.onBeforeCompile, cle = m.customProgramCacheKey(), q = m.isMeshPhysicalMaterial ? new THREE.MeshStandardMaterial({ color: m.color, map: m.map, roughness: m.roughness, envMapIntensity: m.envMapIntensity }) : m.clone(); q.onBeforeCompile = (s, r) => { av.call(m, s, r); s.uniforms.uVis = uV; s.vertexShader = 'varying vec3 vSol;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSol=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = 'uniform sampler2D uVis; varying vec3 vSol;\n' + s.fragmentShader.replace('#include <lights_fragment_begin>', m.sheen > 0 ? 'vec3 vel=vec3(0.);\n' + LUMV : LUM);
      if (m.sheen > 0) { const k = m.sheenRoughness, c = m.sheenColor.clone().multiplyScalar(m.sheen), f = v => v.toFixed(4), a = -8.48 * k * k + 14.3 * k - 9.95, b = 1.97 * k * k - 3.27 * k + .72; s.fragmentShader = VELOURS.replaceAll('INVA', f(1 / k ** 4)) + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n vel+=iblIrradiance*clamp((exp(${f(a)}*clamp(dot(geometryNormal,geometryViewDir),0.,1.)+(${f(b)}))+${f(.1 * (k - .25))})*.3183,0.,1.);`).replace('#include <opaque_fragment>', `outgoingLight=outgoingLight*${f(1 - .157 * Math.max(c.r, c.g, c.b))}+vel*vec3(${f(c.r)},${f(c.g)},${f(c.b)});\n#include <opaque_fragment>`); } }; q.customProgramCacheKey = () => 'sol' + (m.sheen || 0) + cle; return q; }); o.material = Array.isArray(o.material) ? L : L[0]; }

  /* ── le décor cuit, réuni en quatre dessins ── */
  const U = trouverU(S), VENT = 'float ve=uT*1.25+position.x*.42+position.z*.31; transformed+=vec3(sin(ve)+.4*sin(ve*2.7+position.y),0.,cos(ve*.8+position.y)*.7)*cuit.a;';
  const matCuite = (map, deux, gr) => { const m = new THREE.MeshBasicMaterial({ map, alphaTest: map ? .42 : 0, side: deux ? THREE.DoubleSide : THREE.FrontSide, fog: false, toneMapped: false }); m.onBeforeCompile = s => { s.uniforms.uT = U.uT; s.vertexShader = 'uniform float uT; attribute vec4 cuit; varying vec3 vK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vK=cuit.rgb*4.; ' + VENT); s.fragmentShader = 'varying vec3 vK;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n diffuseColor.rgb*=vK;');
    // dessin gardé pixel par pixel : la lumière cuite est multipliée par ce que le dessin change à la couleur de base
    if (gr) { const f = v => v.toFixed(4), b = `vec3(${f(gr.base.r)},${f(gr.base.g)},${f(gr.base.b)})`; Object.assign(s.uniforms, gr.uniforms); s.vertexShader = 'varying vec3 vM;\n' + s.vertexShader.replace('vK=cuit.rgb*4.;', 'vK=cuit.rgb*4.; vM=position;'); s.fragmentShader = gr.tete + s.fragmentShader.replace('diffuseColor.rgb*=vK;', `diffuseColor.rgb=${b}; ${gr.couleur} vec3 lueurs=vec3(0.); { ${gr.sortie.replaceAll('outgoingLight', 'lueurs')} } diffuseColor.rgb=vK*diffuseColor.rgb/${b}+lueurs;`); } }; m.customProgramCacheKey = () => 'cuite' + !!map + (gr?.couleur || '') + (gr?.sortie || ''); return m; };
  const feu = cuits.find(o => mat(o)[0].alphaTest)?.material.map, mo = matCuite(null, false), md = matCuite(null, true), mf = matCuite(feu, true), rendus = {};
  for (const [nom, L] of Object.entries(lots)) {
    if (!L.length) continue;
    const f = nom.startsWith('feu'), n = L.reduce((s, l) => s + l.n, 0), ni = L.reduce((s, l) => s + l.ix.length, 0), P = new Float32Array(n * 3), K = new Uint16Array(n * 4), UV = f ? new Float32Array(n * 2) : null, IX = new Uint32Array(ni); let a = 0, b = 0;
    for (const l of L) { P.set(l.P, a * 3); for (let i = 0; i < l.n; i++) { for (let j = 0; j < 3; j++) K[(a + i) * 4 + j] = l.lum[i * 3 + j] / MAX * 65535; K[(a + i) * 4 + 3] = Math.min(1, l.SS[i]) * 65535; } if (f) UV.set(l.UV, a * 2); for (let i = 0; i < l.ix.length; i++) IX[b + i] = l.ix[i] + a; a += l.n; b += l.ix.length; }
    // d'avant en arrière : ce qui est caché n'est pas calculé
    const pas = f ? 6 : 3, T = Array.from({ length: IX.length / pas }, (_, t) => { const q = IX[t * pas] * 3; return [(P[q] - PCAM[0]) ** 2 + (P[q + 1] - PCAM[1]) ** 2 + (P[q + 2] - PCAM[2]) ** 2, t]; }).sort((x, y) => x[0] - y[0]), J = new Uint32Array(IX.length); T.forEach(([, t], k) => { for (let j = 0; j < pas; j++) J[k * pas + j] = IX[t * pas + j]; });
    // ne garder que les sommets encore utilisés
    const no = new Int32Array(n).fill(-1), G = []; for (let i = 0; i < J.length; i++) { if (no[J[i]] < 0) { no[J[i]] = G.length; G.push(J[i]); } J[i] = no[J[i]]; } const K2 = new Uint16Array(G.length * 4); G.forEach((i, k) => K2.set(K.subarray(i * 4, i * 4 + 4), k * 4));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(prend(P, 3, G), 3)); g.setAttribute('cuit', new THREE.BufferAttribute(K2, 4, true)); if (f) g.setAttribute('uv', new THREE.BufferAttribute(prend(UV, 2, G), 2)); g.setIndex(new THREE.BufferAttribute(J, 1));
    const o = new THREE.Mesh(g, f ? mf : dessins[nom] ? matCuite(null, dessins[nom].deux, dessins[nom]) : /Deux$/.test(nom) ? md : mo); o.frustumCulled = false; o.renderOrder = f ? 1 : 0; if (/loin/i.test(nom)) o.layers.enable(1); S.add(o); rendus[nom] = o;
  }
  // les animaux changent à chaque match : ils sont réunis à leur première image
  const faits = new WeakSet(), animaux = () => { for (const o of [d.me, d.him]) if (o && !faits.has(o.s)) { faits.add(o.s); regrouper(o.s); } }; animaux();
  const image = creerImageLegere(R, sc), D = sc.reglages.image; let tic = 0; R.setRenderTarget(null); R.setClearColor(0, 1);
  // miroir : la baie change lentement, une image sur huit suffit
  const miroir = S.children.find(o => o.material?.uniforms?.tMir), rendre = sc.rendre, voir = miroirDe(sc, rendre);
  return { bilan, rendus, uV, tv, U, sol, sols, bande, miroir, zone: ZONE, matCuite: { mo, md, mf }, image, rendre() { animaux(); const n = tic++; if (n % 8 === 0) voir(); if (!auto && n % 2 === 0) R.shadowMap.needsUpdate = true; /* sur téléphone, une image sur deux, comme le jeu ; toujours après le miroir, qui la vide */ image.rendre(S, cam, 29, D); } };
}
function trouverU(S) { let U; S.traverse(o => { const u = o.material?.uniforms; if (u?.uAstre && u.uT) U = u; }); return U; }
// le jeu garde son miroir pour lui : on laisse son propre rendu le mettre à jour, tout le reste étant caché
function miroirDe(sc, rendre) { return () => { const v = sc.cam.layers.mask; sc.cam.layers.mask = 0; try { rendre(); } finally { sc.cam.layers.mask = v; } }; }

/* ── Image finale allégée : lointains flous calculés trois fois plus petit, lueurs en quatre passes au lieu de sept, couleurs sur 32 bits au lieu de 64 ── */
export const PASSES = {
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
function creerImageLegere(R, sc) {
  const T = { type: THREE.HalfFloatType, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F', depthBuffer: false }, cible = o => new THREE.WebGLRenderTarget(4, 4, o), A = cible({ ...T, depthBuffer: true, samples: 4 }), H4 = { type: THREE.HalfFloatType, depthBuffer: false }, loin = cible(H4), flou = cible(H4), q1 = cible(T), q2 = cible(T), h1 = cible(T), h2 = cible(T); A.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); const S = new THREE.Scene(), e = new THREE.Mesh(g), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); e.frustumCulled = false; S.add(e);
  const U = { tC: { value: null }, tP: { value: A.depthTexture }, cz: { value: new THREE.Vector2() }, net: { value: V(0, 0, 0) }, px: { value: new THREE.Vector2() }, r: { value: 1 }, tL: { value: flou.texture }, tQ: { value: q1.texture }, tH: { value: h1.texture }, eclat: { value: 1 }, sat: { value: 1 }, rap: { value: 1 }, ombre: { value: new THREE.Color() } };
  const M = Object.fromEntries(Object.entries(PASSES).map(([k, f]) => [k, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; ' + f })])), t = new THREE.Vector2();
  const tirer = (m, src, dst, x = 0, y = 0) => { U.tC.value = src.texture; U.px.value.set(x, y); e.material = M[m]; M[m].uniformsNeedUpdate = true; const a = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(dst); R.render(S, cam); R.shadowMap.autoUpdate = a; };
  return { A, flou, h1, U, rendre(scene, c, net, o) {
    R.getDrawingBufferSize(t); if (A.width !== t.x || A.height !== t.y) { A.setSize(t.x, t.y); for (const [q, k] of [[loin, 3], [flou, 3], [q1, 4], [q2, 4], [h1, 12], [h2, 12]]) q.setSize(Math.max(2, t.x / k | 0), Math.max(2, t.y / k | 0)); }
    R.setRenderTarget(A); R.clear(); R.render(scene, c); U.cz.value.set(c.near, c.far); U.net.value.set(net, net + o.vite, net + o.fond); U.r.value = o.flou * loin.height / 400; U.eclat.value = o.eclat; U.sat.value = o.sat; U.ombre.value.set(o.ombre); U.rap.value = t.x / t.y;
    tirer('loin', A, loin); tirer('flou', loin, flou, 1 / loin.width, 1 / loin.height); tirer('vif', A, q1, 1 / t.x, 1 / t.y); tirer('gauss', q1, q2, 1 / q1.width, 0); tirer('gauss', q2, q1, 0, 1 / q1.height); tirer('gauss', q1, h2, 1.6 / h1.width, 0); tirer('gauss', h2, h1, 0, 1.6 / h1.height); tirer('fin', A, null);
  } };
}
