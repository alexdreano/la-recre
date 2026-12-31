// Pour `exporter.mjs jeu <lieu>` : cuit un lieu de Paf ouvert dans le navigateur, le met en forme pour le moteur Rust, et dit ce qui y bouge.
// Le bord de mer, lui, est bâti en Rust (modeles/decor) : rien de ceci ne le concerne.
import * as THREE from 'three';
import { alleger } from './leger.js';
const enfants = () => jeu.dbg.sc.S.children, tir = (nom, sinon) => { if (!sinon) throw new Error('lieux.js : introuvable, ' + nom); return sinon; };
// une matière calculée par le moteur Rust : ici, il ne faut que son nom (exporter.mjs le lit dans le programme) et ses réglages de dessin
const nommee = (nom, o = {}) => new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `void main(){ float ${nom}_rust=1.; gl_FragColor=vec4(${nom}_rust); }`, ...o });
// une normale tient en deux nombres (octaèdre dépliée) : les effets du moteur lisent `uv`, pas les normales
export function normalesEnUv(g) { const n = g.attributes.normal, a = new Float32Array(n.count * 2); for (let i = 0; i < n.count; i++) { let [x, y, z] = [n.getX(i), n.getY(i), n.getZ(i)]; const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= l; y /= l; z /= l; if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]; a.set([x, y], i * 2); } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); g.deleteAttribute('normal'); return g; }

export async function preparerLieu(Simp) {
  const { sc } = jeu.dbg, { S } = sc, tournees = new Set();
  // une image tournée d'un quart de tour (les planches de la terrasse) : le moteur ne connaît que la répétition, on tourne donc les coordonnées
  S.traverse(o => { const m = o.material?.map; if (!m || Math.abs(m.rotation - Math.PI / 2) > 1e-6 || tournees.has(o.geometry)) return; const u = o.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), -u.getX(i)); u.needsUpdate = true; tournees.add(o.geometry); }); S.traverse(o => { const m = o.material?.map; if (m && tournees.has(o.geometry)) m.rotation = 0; });
  const L = await alleger(jeu.dbg, Simp);
  // sable et récif : leur lumière est cuite, leur dessin (rides, reflets qui dansent) reste calculé point par point
  for (const l of L.lots) if (l.dessin) { const o = L.rendus[l.nom], n = l.n, p = new Float32Array(n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { p[i * 3 + j] = l.org[j] + l.place[i * 4 + j] * l.pas[j]; c[i * 3 + j] = Math.sqrt(l.lumiere[i * 4 + j] * l.lumiere[i * 4 + 3] / 65025 * 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(l.index, 1)); const m = nommee(l.dessin.couleur.includes('sin(vM.x*3.1') ? 'sable' : 'recif'); o.geometry = g; o.material = m; o.name = 'dessin'; }
  // bancs de poissons : un dessin par banc, tout son mouvement est calculé par la carte graphique (lieux/ocean.wgsl)
  for (const o of enfants().filter(o => o.isInstancedMesh && o.u?.L)) { const { sens, a0, d, y, b } = o.u, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', o.geometry.attributes.position.clone()); g.setAttribute('normal', o.geometry.attributes.normal.clone()); g.setAttribute('color', o.geometry.attributes.color.clone()); normalesEnUv(g); const E = o.u.L.map(e => e[3]), taille = (Math.min(...E) + Math.max(...E)) / 2; g.setAttribute('s', new THREE.InstancedBufferAttribute(Float32Array.from(E, (_, i) => i), 1)); g.instanceCount = E.length;
    const m = nommee('poisson', { side: THREE.DoubleSide, uniforms: { banc: { value: new THREE.Vector4(a0, d, y, b) }, sens: { value: sens }, grand: { value: taille } } }), q = new THREE.Mesh(g, m); q.frustumCulled = false; q.poissons = true; S.add(q); o.removeFromParent(); }
  for (const o of enfants().filter(o => o.isMesh && o.material.fragmentShader?.includes('vY<-.02'))) if (o.geometry.attributes.normal) normalesEnUv(o.geometry);
  return L;
}
// ce qui bouge dans chaque lieu : { genre, objets, n } ; le moteur Rust refait les mêmes mouvements (paf/lieux.rs)
export function vivants(lieu) {
  const L = enfants(), V = [], u = (genre, objets, n = []) => V.push({ genre, objets, n: n.map(Number) }), points = L.filter(o => o.isPoints && o.material.isPointsMaterial);
  if (lieu === 'serre') {
    const p = L.filter(o => o.isGroup && o.a && Array.isArray(o.u)), b = L.filter(o => o.isSprite && o.position.z < -26 && o.position.y < 2), t = L.filter(o => o.isMesh && Math.abs(o.position.y - .38) < .03 && o.position.z < -16 && o.scale.x > 1.2); if (p.length !== 7 || b.length !== 3 || t.length !== 7) throw new Error(`lieux.js : serre ${p.length} ${b.length} ${t.length}`);
    for (const o of p) u('papillon', [...o.a, o.children[2]], [...o.u, o.scale.x]); b.forEach((o, i) => u('embruns', [o], [i])); t.forEach((o, i) => u('lotus', [o], [i, o.position.x, o.position.z, o.scale.x]));
  } else if (lieu === 'aurore') {
    const f = L.filter(o => o.isSprite && o.u?.length === 5); if (points.length !== 3 || !f.length || f.length % 5) throw new Error(`lieux.js : aurore ${points.length} ${f.length}`);
    points.forEach((o, i) => u('halos', [o], [[.48, .05, 4.3, 0], [.5, .1, 1.7, 0], [.62, .1, 6, 3.7]][i])); for (const o of f) u('fumee', [o], o.u);
  } else if (lieu === 'ocean') {
    const t = tir('tortue', L.find(o => o.isGroup && o.p?.length === 4)), m = L.filter(o => o.isMesh && 'y' in o && o.material.fragmentShader?.includes('vY<-.02')), w = tir('baleine', L.find(o => o.isGroup && o.q)); if (points.length !== 1 || m.length !== 5) throw new Error(`lieux.js : océan ${points.length} ${m.length}`);
    u('halos', [points[0]], [.3, .08, 1.2, 0]); u('tortue', [t.children[0], ...t.p], t.p.flatMap(o => [o.position.x, o.position.y, o.position.z, o.s])); m.forEach((o, i) => u('meduse', [o], [i, o.position.x, o.y, o.position.z, o.scale.x])); u('baleine', w.children, [w.scale.x, ...w.children.flatMap(o => [o.position.x, o.position.y, o.position.z, o.scale.x, o === w.q ? 1 : 0])]);
  }
  return V;
}
