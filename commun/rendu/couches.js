// Fourrures et herbes en couches, dessinées du bout des poils vers la peau : la carte graphique écarte d'office ce qui est déjà caché, au lieu de l'éclairer
// puis de le recouvrir. L'image est la même, car ces matières sont opaques. Rend la hauteur de chaque couche ; `sur` garde les `n` plus basses de `sur` couches.
export const couches = (n, sur = n) => new Float32Array(sur).map((_, i) => i < n ? (n - i) / sur : 0);

// garde les `n` couches les plus proches de la peau
export function garder(g, n) { const a = g.attributes.couche; n = Math.min(n, a.count); a.array.set(couches(n, a.count)); a.needsUpdate = true; g.instanceCount = n; }
