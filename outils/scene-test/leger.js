// Fabrique la version allégée d'un lieu de Paf : la lumière du décor immobile est calculée une fois et rangée dans ses sommets, ses formes sont simplifiées puis réunies.
// L'affichage est dans games/paf/leger.js, les animaux dans games/paf/animaux.js.
//   const C = await cuire(jeu.dbg, MeshoptSimplifier)     C.lots : ce que cuire.mjs range dans games/paf/leger/ ; C.tv : ombre du décor sur le sol
//   const L = await alleger(jeu.dbg, MeshoptSimplifier)   pour un lieu qui n'a pas encore ses fichiers : L.rendre() remplace sc.rendre()
import * as THREE from 'three';
import { LISERE } from '../../games/paf/formes.js';
import { regrouper } from '../../games/paf/animaux.js';
import { MAX, matCuite, poserDecor, ombrer, creerImageLegere } from '../../games/paf/leger.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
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

export async function cuire(d, Simp, { simplifier = true } = {}) {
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

  /* ── remise en route : seuls les animaux et la balle font encore une ombre à chaque image ── */
  for (const [o, v] of vu) o.visible = v; me.g.visible = him.g.visible = true; for (const o of cuits) o.removeFromParent(); for (const o of [...sols, bande].filter(Boolean)) o.castShadow = false;
  sol.shadow.map.dispose(); sol.shadow.map = null; sol.shadow.mapSize.setScalar(taille); sol.shadow.radius = rayon; R.shadowMap.autoUpdate = auto; R.shadowMap.needsUpdate = true;
  /* ── le décor cuit, réuni en quelques dessins, et rangé sur peu de bits ── */
  const feu = cuits.find(o => mat(o)[0].alphaTest)?.material.map, ranges = [];
  for (const [nom, L] of Object.entries(lots)) {
    if (!L.length) continue;
    const f = nom.startsWith('feu'), n = L.reduce((s, l) => s + l.n, 0), ni = L.reduce((s, l) => s + l.ix.length, 0), P = new Float32Array(n * 3), K = new Float32Array(n * 4), UV = f ? new Float32Array(n * 2) : null, IX = new Uint32Array(ni); let a = 0, b = 0;
    for (const l of L) { P.set(l.P, a * 3); for (let i = 0; i < l.n; i++) { for (let j = 0; j < 3; j++) K[(a + i) * 4 + j] = l.lum[i * 3 + j] / MAX; K[(a + i) * 4 + 3] = Math.min(1, l.SS[i]); } if (f) UV.set(l.UV, a * 2); for (let i = 0; i < l.ix.length; i++) IX[b + i] = l.ix[i] + a; a += l.n; b += l.ix.length; }
    // d'avant en arrière, par tranches d'un mètre : ce qui est caché n'est pas calculé, et les triangles voisins restent ensemble
    const bloc = f ? 6 : 3, T = Array.from({ length: IX.length / bloc }, (_, t) => { const q = IX[t * bloc] * 3; return [Math.hypot(P[q] - PCAM[0], P[q + 1] - PCAM[1], P[q + 2] - PCAM[2]) | 0, t]; }).sort((x, y) => x[0] - y[0]), J = new Uint32Array(IX.length); T.forEach(([, t], k) => { for (let j = 0; j < bloc; j++) J[k * bloc + j] = IX[t * bloc + j]; });
    // ne garder que les sommets encore utilisés
    const no = new Int32Array(n).fill(-1), G = []; for (let i = 0; i < J.length; i++) { if (no[J[i]] < 0) { no[J[i]] = G.length; G.push(J[i]); } J[i] = no[J[i]]; }
    // place sur 16 bits entre les bords du lot, vent dans le quatrième nombre ; lumière : trois couleurs et leur échelle, sur 8 bits
    const m = G.length, Q = prend(P, 3, G), org = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; for (let i = 0; i < m * 3; i++) { org[i % 3] = Math.min(org[i % 3], Q[i]); max[i % 3] = Math.max(max[i % 3], Q[i]); } const pas = max.map((v, j) => (v - org[j]) / 65535), place = new Uint16Array(m * 4), lumiere = new Uint8Array(m * 4), uv = f ? Uint16Array.from(prend(UV, 2, G), v => Math.round(v * 65535)) : null;
    G.forEach((i, k) => { for (let j = 0; j < 3; j++) place[k * 4 + j] = Math.round((Q[k * 3 + j] - org[j]) / (pas[j] || 1)); place[k * 4 + 3] = Math.round(Math.sqrt(K[i * 4 + 3]) * 1023) * 64; const c = [0, 1, 2].map(j => K[i * 4 + j]), a = Math.min(255, Math.max(1, Math.ceil(Math.max(...c) * 255))); for (let j = 0; j < 3; j++) lumiere[k * 4 + j] = Math.min(255, Math.round(c[j] / a * 255 * 255)); lumiere[k * 4 + 3] = a; });
    ranges.push({ nom, n: m, ni: J.length, loin: /loin/i.test(nom), deux: !!dessins[nom]?.deux || /Deux$/.test(nom), feuille: f, dessin: dessins[nom], org, pas, place, lumiere, uv, index: J });
  }
  R.setRenderTarget(null); R.setClearColor(0, 1); return { bilan, lots: ranges, tv, sols, bande, sol, feu, auto, zone: ZONE, U: trouverU(S) };
}

// pour un lieu sans fichiers : cuit, puis affiche aussitôt
export async function alleger(d, Simp, o) {
  const { sc } = d, { R, S, cam } = sc, L = await cuire(d, Simp, o), rendus = Object.fromEntries(poserDecor(S, L, L.feu, matDessin).map(o => [o.userData.cuit, o])); ombrer(L.sols, L.tv.texture, L.zone); if (L.bande) L.bande.castShadow = false;
  // les animaux changent à chaque match : ils sont réunis à leur première image
  const faits = new WeakSet(), animaux = () => { for (const o of [d.me, d.him]) if (o && !faits.has(o.s)) { faits.add(o.s); regrouper(o.s); } }; animaux();
  const image = creerImageLegere(R), D = sc.reglages.image; let tic = 0;
  // miroir : la baie change lentement, une image sur huit suffit
  const miroir = S.children.find(o => o.material?.uniforms?.tMir), rendre = sc.rendre, voir = miroirDe(sc, rendre);
  return { ...L, rendus, miroir, image, rendre() { animaux(); const n = tic++; if (n % 8 === 0) voir(); if (!L.auto && n % 2 === 0) R.shadowMap.needsUpdate = true; /* sur téléphone, une image sur deux, comme le jeu ; toujours après le miroir, qui la vide */ image.rendre(S, cam, 29, D); } };
}
// dessin gardé pixel par pixel : la lumière cuite est multipliée par ce que le dessin change à la couleur de base
function matDessin(l, map) {
  const m = matCuite(l, map), gr = l.dessin; if (!gr) return m; const av = m.onBeforeCompile, f = v => v.toFixed(4), b = `vec3(${f(gr.base.r)},${f(gr.base.g)},${f(gr.base.b)})`;
  m.onBeforeCompile = s => { av(s); Object.assign(s.uniforms, gr.uniforms); s.vertexShader = 'varying vec3 vM;\n' + s.vertexShader.replace('vK=', 'vM=transformed; vK='); s.fragmentShader = gr.tete + s.fragmentShader.replace('diffuseColor.rgb*=vK;', `diffuseColor.rgb=${b}; ${gr.couleur} vec3 lueurs=vec3(0.); { ${gr.sortie.replaceAll('outgoingLight', 'lueurs')} } diffuseColor.rgb=vK*diffuseColor.rgb/${b}+lueurs;`); }; m.customProgramCacheKey = () => 'dessin' + gr.couleur + gr.sortie; return m;
}
function trouverU(S) { let U; S.traverse(o => { const u = o.material?.uniforms; if (u?.uAstre && u.uT) U = u; }); return U; }
// le jeu garde son miroir pour lui : on laisse son propre rendu le mettre à jour, tout le reste étant caché
function miroirDe(sc, rendre) { return () => { const v = sc.cam.layers.mask; sc.cam.layers.mask = 0; try { rendre(); } finally { sc.cam.layers.mask = v; } }; }

