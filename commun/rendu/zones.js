// Une série d'objets répétés (herbe, fleurs, arbres) découpée en zones : celles qui sont hors de la vue ne sont plus dessinées.
// `serie` est un InstancedMesh déjà rempli, qui ne bouge plus. Le hasard, les places et les couleurs restent les mêmes.
import * as THREE from 'three';
const SOMMETS = 60000, ZONES = 16;

// marge : de combien le vent peut écarter un sommet, en mètres
export function enZones(serie, marge = 1) {
  const n = serie.count, sommets = serie.geometry.index?.count ?? serie.geometry.attributes.position.count, lot = Math.max(24, SOMMETS / sommets, n / ZONES), G = new THREE.Group(), lots = [];
  const M = serie.instanceMatrix.array, T = serie.instanceColor?.array, couper = L => {
    if (L.length <= lot) return void lots.push(L);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const i of L) { const x = M[i * 16 + 12], z = M[i * 16 + 14]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const a = x1 - x0 > z1 - z0 ? 12 : 14, tri = [...L].sort((i, j) => M[i * 16 + a] - M[j * 16 + a] || i - j), m = tri.length >> 1, ordre = (i, j) => i - j;
    couper(tri.slice(0, m).sort(ordre)); couper(tri.slice(m).sort(ordre)); // l'ordre de départ est gardé dans chaque zone
  };
  couper(Array.from({ length: n }, (_, i) => i));
  for (const L of lots) {
    const z = new THREE.InstancedMesh(serie.geometry, serie.material, L.length); L.forEach((i, k) => { z.instanceMatrix.array.set(M.subarray(i * 16, i * 16 + 16), k * 16); });
    if (T) { z.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 3), 3); L.forEach((i, k) => z.instanceColor.array.set(T.subarray(i * 3, i * 3 + 3), k * 3)); }
    z.castShadow = serie.castShadow; z.receiveShadow = serie.receiveShadow; z.renderOrder = serie.renderOrder; z.layers.mask = serie.layers.mask; if (serie.customDepthMaterial) z.customDepthMaterial = serie.customDepthMaterial;
    z.computeBoundingSphere(); z.boundingSphere.radius += marge; G.add(z);
  }
  G.position.copy(serie.position); G.quaternion.copy(serie.quaternion); G.scale.copy(serie.scale);
  // ne garder que les `max` premiers objets de la série de départ, comme le faisait `serie.count`
  let limite = n; G.limiter = max => { if (max === limite) return; limite = max; G.children.forEach((z, k) => { const L = lots[k]; let a = 0, b = L.length; while (a < b) { const c = a + b >> 1; if (L[c] < max) a = c + 1; else b = c; } z.count = a; z.visible = a > 0; }); };
  serie.dispose(); return G;
}
