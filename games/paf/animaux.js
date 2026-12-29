// Moins de dessins par animal : les pièces de même matière sont réunies en un seul maillage, et chacune continue de suivre son articulation (un squelette à une articulation par sommet).
// Les tubes du corps, qui changent de forme à chaque image, écrivent dans un tampon commun. Le jeu et les gestes ne changent pas : ils bougent toujours les mêmes objets.
//   regrouper(joueur)   joueur : un `Joueur` de perso.js, une fois construit
import * as THREE from 'three';
const NUL = new Float32Array(16), M = new THREE.Matrix4(), M3 = new THREE.Matrix3(), v = new THREE.Vector3();

// les articulations sont les objets du jeu ; une pièce cachée est réduite à rien
class Squelette extends THREE.Skeleton {
  constructor(os, racine) { super(os, os.map(() => new THREE.Matrix4())); this.racine = racine; }
  update() { this.bones.forEach((b, i) => { let vu = true; for (let p = b; p && p !== this.racine; p = p.parent) if (!p.visible) { vu = false; break; } this.boneMatrices.set(vu ? b.matrixWorld.elements : NUL, i * 16); }); if (this.boneTexture) this.boneTexture.needsUpdate = true; }
}

export function regrouper(j) {
  const { g, corps, tete } = j, tubes = [j.tronc, ...j.bras, ...j.jambes, j.queue].filter(Boolean), tm = new Set(tubes.map(t => t.m)), poils = new Map(j.fourrures.map(o => [o.parent, o])); g.updateMatrixWorld(true);
  // pièces que le jeu déplace lui-même ; les autres sont fixes dans leur groupe
  const seules = new Set([...j.pieds, ...j.poignets, j.moue, j.pompon, j.vrille, ...j.sour.children].filter(Boolean)), os = [], place = new Map();
  const articulation = o => { let b = o; const m = new THREE.Matrix4(); while (!(seules.has(b) || b.isGroup)) { b.updateMatrix(); m.premultiply(b.matrix); b = b.parent; } if (!place.has(b)) { place.set(b, os.length); os.push(b); } return [place.get(b), m]; };
  const pieces = []; g.traverse(o => { if (o.isMesh && !tm.has(o) && !tm.has(o.parent) && !j.fourrures.includes(o) && o.parent !== j.raq) pieces.push(o); });

  // réunit des pièces : [objet, { couleur, poil }] ; couleur remplit les sommets quand la matière n'en a pas
  const unir = (L, m, { carte = false, couleur = null, poil = false, ombre = false, recoit = true } = {}) => {
    const P = [], N = [], U = [], C = [], G = [], Q = [], S = [], ix = []; let n = 0;
    for (const o of L) { const a = o.geometry.attributes, k = a.position.count, [i, mat] = articulation(o), f = poil && poils.get(o), uni = f && poilDe(f), c = couleur?.(o); M3.getNormalMatrix(mat);
      for (let e = 0; e < k; e++) { v.fromBufferAttribute(a.position, e).applyMatrix4(mat); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, e).applyMatrix3(M3).normalize(); N.push(v.x, v.y, v.z); if (carte) U.push(a.uv.getX(e), a.uv.getY(e)); if (c) C.push(...c); else if (a.color) C.push(a.color.getX(e), a.color.getY(e), a.color.getZ(e)); S.push(i, 0, 0, 0); if (f) { G.push(a.grain.getX(e) * uni.dens, a.grain.getY(e) * uni.dens, a.grain.getZ(e) * uni.dens, a.grain.getW(e)); Q.push(...uni.peigne, uni.long); } }
      if (o.geometry.index) for (const e of o.geometry.index.array) ix.push(e + n); else for (let e = 0; e < k; e++) ix.push(e + n); n += k; }
    const geo = poil ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(), at = (nom, t, k) => { if (t.length) geo.setAttribute(nom, new THREE.Float32BufferAttribute(t, k)); }; at('position', P, 3); at('normal', N, 3); at('uv', U, 2); at('color', C, C.length / n); at('grain', G, 4); at('peigne', Q, 4); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(S, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(S.map((_, i) => i % 4 ? 0 : 1), 4)); geo.setIndex(ix);
    const o = new THREE.SkinnedMesh(geo, m); o.frustumCulled = false; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .7, 0), 1.2); o.castShadow = ombre; o.receiveShadow = recoit; o.renderOrder = L[0].renderOrder; return o;
  };
  // réglages d'une fourrure, lus dans sa matière
  const lus = new Map(j.fourrures.map(f => { const s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; f.material.onBeforeCompile(s); return [f, { long: s.uniforms.uP.value.x, dens: s.uniforms.uP.value.y, peigne: s.uniforms.uG.value.toArray() }]; })), poilDe = f => lus.get(f);
  // la place dans le monde (vM) se calcule avant l'articulation : la refaire après. Longueur, densité et sens des poils passent dans les sommets
  const adapter = (m, { poil = false } = {}) => { if (m.adapte) return m; m.adapte = true; const av = m.onBeforeCompile, cle = m.customProgramCacheKey(), greffe = cle.length > 40; m.onBeforeCompile = (s, r) => { av.call(m, s, r); if (greffe) s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\n vM=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif');
      if (poil) { s.uniforms.uP = { value: new THREE.Vector2(1, 1) }; const a = s.vertexShader; s.vertexShader = a.replace('uniform vec3 uG;', 'attribute vec4 peigne;').replace('uG*couche', 'peigne.xyz*couche').replace('*uP.x*', '*peigne.w*'); if ((s.vertexShader.match(/peigne/g) || []).length !== 3) throw new Error('animaux.js : la fourrure a changé'); } }; m.customProgramCacheKey = () => 'uni' + poil + cle; m.needsUpdate = true; return m; };
  const enPoils = (geo, f) => { const a = f.geometry.attributes.couche; geo.setAttribute('couche', new THREE.InstancedBufferAttribute(a.array.slice(), 1)); geo.instanceCount = f.geometry.instanceCount; };

  const neuves = [], pris = new Set(), prendre = f => pieces.filter(o => !pris.has(o) && f(o)).map(o => (pris.add(o), o)), poses = (L, m, o) => { if (L.length) neuves.push(unir(L, m, o)); return neuves.at(-1); };
  const matieres = f => o => f(o.material), [m0] = [j.mat], fourres = [];
  { const L = prendre(o => o.material === m0), avec = L.filter(o => poils.has(o)); poses(L, adapter(m0), { ombre: true }); if (avec.length) { const f = poils.get(avec[0]), o = unir(avec, adapter(f.material, { poil: true }), { poil: true }); enPoils(o.geometry, f); o.userData.poil = f.userData.poil; neuves.push(o); fourres.push(o); } }
  { const uni = j.pieds[0].material; poses(prendre(o => o.material === uni), adapter(uni), { ombre: true }); }
  poses(prendre(matieres(m => m === j.brillant)), j.brillant); // truffe et moustaches : leur ombre se perd dans celle de la tête
  // joues et iris : même tache douce, couleurs différentes
  { const L = prendre(matieres(m => m.isMeshBasicMaterial && m.map)), m = new THREE.MeshBasicMaterial({ map: L[0].material.map, vertexColors: true, transparent: true, depthWrite: false }); const o = poses(L, m, { carte: true, recoit: false, couleur: o => [...o.material.color.toArray(), o.material.opacity] }); o.renderOrder = 3; }
  { const L = prendre(matieres(m => m.isMeshBasicMaterial)); poses(L, L[0].material, { recoit: false }); }
  { const L = prendre(matieres(m => m.isMeshPhysicalMaterial)); poses(L, L[0].material); }
  // bouche, langue, sourcils : une matière mate commune
  poses(prendre(matieres(m => m.isMeshStandardMaterial)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), { recoit: false, couleur: o => o.material.color.toArray() });
  const reste = pieces.filter(o => !pris.has(o)); if (reste.length) throw new Error('animaux.js : ' + reste.length + ' pièces oubliées');

  /* tubes : positions et normales écrites au même endroit, à la suite */
  { const n = tubes.reduce((s, t) => s + t.g.attributes.position.count, 0), geo = new THREE.BufferGeometry(), A = { position: 3, normal: 3, color: 3, grain: 4, peigne: 4 }, T = Object.fromEntries(Object.entries(A).map(([k, w]) => [k, new Float32Array(n * w)])), ix = []; let a = 0;
    for (const t of tubes) { const q = t.g.attributes, k = q.position.count, p = poilDe(poils.get(t.m)); for (const nom of ['position', 'normal', 'color', 'grain']) T[nom].set(q[nom].array, a * A[nom]); for (let i = a; i < a + k; i++) { for (let c = 0; c < 3; c++) T.grain[i * 4 + c] *= p.dens; T.peigne.set([...p.peigne, p.long], i * 4); } for (const e of t.g.index.array) ix.push(e + a); for (const nom of ['position', 'normal']) q[nom].array = T[nom].subarray(a * 3, (a + k) * 3); a += k; }
    const at = Object.fromEntries(Object.entries(A).map(([k, w]) => [k, new THREE.BufferAttribute(T[k], w)])); at.position.setUsage(THREE.DynamicDrawUsage); at.normal.setUsage(THREE.DynamicDrawUsage); for (const k of ['position', 'normal', 'color']) geo.setAttribute(k, at[k]); geo.setIndex(ix);
    const peau = new THREE.Mesh(geo, m0), f0 = poils.get(tubes[0].m), g2 = new THREE.InstancedBufferGeometry(); g2.index = geo.index; for (const k in at) g2.setAttribute(k, at[k]); enPoils(g2, f0); const poil = new THREE.Mesh(g2, adapter(f0.material, { poil: true })); poil.userData.poil = f0.userData.poil; peau.castShadow = peau.receiveShadow = poil.receiveShadow = true; peau.frustumCulled = poil.frustumCulled = false;
    for (const t of tubes) { poils.get(t.m).geometry.dispose(); t.g.dispose(); t.m.removeFromParent(); } corps.add(peau, poil); fourres.push(poil); const anime = j.anime; j.anime = function (...x) { anime.apply(this, x); at.position.needsUpdate = at.normal.needsUpdate = true; }; }

  /* les anciennes pièces deviennent de simples repères */
  for (const o of pieces) { poils.get(o)?.removeFromParent(); if (seules.has(o)) o.layers.mask = 0; else { o.removeFromParent(); } }
  // raquette : le manche est déjà dans l'ombre de la main
  j.raq.children.at(-1).castShadow = false;
  const sq = new Squelette(os, g); for (const o of neuves) { g.add(o); o.updateMatrixWorld(true); o.bind(sq, new THREE.Matrix4()); } j.fourrures = fourres; const libere = j.libere; j.libere = function () { libere.call(this); sq.dispose(); }; return { dessins: neuves.length + 2 + j.raq.children.length };
}
