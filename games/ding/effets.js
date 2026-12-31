// Étincelles, feux d'artifice et traînées des billes.
import { THREE, PI, rnd, ARC, lueur } from './formes.js';

export function creerEffets(S, tactile) {
  const N = tactile ? 420 : 800, p = new Float32Array(N * 3), c = new Float32Array(N * 3), v = new Float32Array(N * 3), k = Array.from({ length: N }, () => ({ t: 0, d: 1, g: 0, f: 0, r: 1, b: 1, v: 1 })), g = new THREE.BufferGeometry(), q = new THREE.Color(); let i = 0;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: .62, map: lueur(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 6; S.add(m);
  const une = (x, y, z, vx, vy, vz, d, g, f, coul) => { const n = i++ % N, e = k[n]; p.set([x, y, z], n * 3); v.set([vx, vy, vz], n * 3); q.set(coul); Object.assign(e, { t: d, d, g, f, r: q.r, v: q.g, b: q.b }); };
  const F = { m,
    etincelles(o, n = 10, force = 4, coul) { for (let j = 0; j < n; j++) { const a = rnd(0, 2 * PI), f = force * rnd(.35, 1); une(o.x, o.y, o.z, Math.cos(a) * f, rnd(.5, 1.1) * force, Math.sin(a) * f, rnd(.35, .75), 13, 1.6, coul || ARC[Math.random() * 6 | 0]); } },
    fusee(x, y, z) { const a = ARC[Math.random() * 6 | 0], b = ARC[Math.random() * 6 | 0], n = tactile ? 46 : 80, f = rnd(5, 8); for (let j = 0; j < n; j++) { const h = 1 - 2 * (j + .5) / n, t = j * 2.4, l = Math.sqrt(1 - h * h), r = f * (j % 3 ? 1 : .55); une(x, y, z, Math.cos(t) * l * r, h * r, Math.sin(t) * l * r, rnd(.9, 1.5), 3, 1.7, j % 3 ? a : b); } },
    tick(dt) { let vif = false; for (let n = 0; n < N; n++) { const e = k[n], a = n * 3; if (e.t <= 0) continue; vif = true; e.t -= dt; const f = Math.exp(-e.f * dt); v[a] *= f; v[a + 1] = v[a + 1] * f - e.g * dt; v[a + 2] *= f; p[a] += v[a] * dt; p[a + 1] += v[a + 1] * dt; p[a + 2] += v[a + 2] * dt; const u = Math.max(0, e.t / e.d) * 1.5; c[a] = e.r * u; c[a + 1] = e.v * u; c[a + 2] = e.b * u; } if (vif) g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; },
  };
  return F;
}

const L = 16;
export function creerTrainee(S) { // ruban lumineux couché derrière la bille
  const p = new Float32Array(L * 6), c = new Float32Array(L * 6), g = new THREE.BufferGeometry(), ix = []; for (let i = 0; i < L - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2 })); m.frustumCulled = false; m.renderOrder = 3; S.add(m); let H = [], t = 0; const q = new THREE.Color();
  return { m, vide() { H = []; }, tick(dt, o, vite, coul) { if (H.length && H[0].distanceTo(o) > 3) H = []; t += dt; if (t > .012 || !H.length) { t = 0; H.unshift(o.clone()); H.length > L && H.pop(); } else H[0].copy(o); q.set(coul); for (let i = 0; i < L; i++) { const a = H[Math.min(i, H.length - 1)], b = H[Math.min(i + 1, H.length - 1)], dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 1, w = .23 * (1 - i / L), k = vite * (1 - i / L) ** 1.8 * .55; p.set([a.x - dz / d * w, a.y - .08, a.z + dx / d * w, a.x + dz / d * w, a.y - .08, a.z - dx / d * w], i * 6); for (let j = 0; j < 2; j++) c.set([q.r * k, q.g * k, q.b * k], i * 6 + j * 3); } g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; } };
}
