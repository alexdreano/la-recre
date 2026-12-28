// Transforme une géométrie brute en maillage articulé.
import * as THREE from '../vendor/three.min.js';
import { weights, girth, armSide, J } from './body.js';
import { sstep } from './sdf.js';
const c = Math.cos(.56), s = Math.sin(.56);
export function rig(g, kind = 'body') {
  const n = g.n, b = new THREE.BufferGeometry(), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), mo = new Float32Array(n * 3), aP = new Float32Array(g.pos);
  const head = kind === 'head' || kind === 'headfix' || kind === 'hair';
  for (let i = 0; i < n; i++) {
    const x = g.pos[i * 3], y = g.pos[i * 3 + 1], z = g.pos[i * 3 + 2];
    if (kind === 'hair') hairW(y, si, sw, i * 4); else weights(x, y, z, kind === 'headfix' ? 'head' : kind, si, sw, i * 4);
    if (kind !== 'hair') girth(x, y, z, kind, mo, i * 3);
    if (!head && kind === 'body' && Math.abs(x) > .1 && y > .7) { // motifs alignés sur la manche
      const m = sstep(-.01, .03, armSide(x, y, z)); if (m > 0) { const q = Math.sign(x), dx = Math.abs(x) - J.arm[0], dy = y - J.arm[1]; aP[i * 3] = x + m * q * (dx * c + dy * s - dx); aP[i * 3 + 1] = y + m * (-dx * s + dy * c - dy); }
    }
  }
  const A = (k, a, z, C = THREE.BufferAttribute) => b.setAttribute(k, new C(a instanceof Array ? new Float32Array(a) : a, z));
  A('position', g.pos, 3); A('normal', g.nor, 3); A('uv', g.uv, 2); A('aP', aP, 3); A('aSh', g.sh, 1); A('aTip', g.tip, 1); A('skinIndex', si, 4); A('skinWeight', sw, 4);
  if (kind === 'hair') { // direction de la mèche
    const T = new Float32Array(n * 3), P = g.pos, U = g.uv, I = g.idx;
    for (let i = 0; i < I.length; i += 3) { const a = I[i], q = I[i + 1], r = I[i + 2], u1 = U[q * 2] - U[a * 2], v1 = U[q * 2 + 1] - U[a * 2 + 1], u2 = U[r * 2] - U[a * 2], v2 = U[r * 2 + 1] - U[a * 2 + 1], D = u1 * v2 - u2 * v1, k = D < 0 ? -1 : 1; for (let j = 0; j < 3; j++) { const t = k * ((P[r * 3 + j] - P[a * 3 + j]) * u1 - (P[q * 3 + j] - P[a * 3 + j]) * u2); T[a * 3 + j] += t; T[q * 3 + j] += t; T[r * 3 + j] += t; } }
    for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(T[i], T[i + 1], T[i + 2]) || 1; T[i] /= l; T[i + 1] /= l; T[i + 2] /= l; } b.setAttribute('aT', new THREE.BufferAttribute(T, 3));
  }
  b.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(g.idx) : new Uint16Array(g.idx), 1));
  b.morphAttributes.position = [new THREE.BufferAttribute(mo, 3)]; b.morphTargetsRelative = true;
  return b;
}
function hairW(y, si, sw, o) { // les longueurs suivent un peu le buste
  const t = sstep(1.44, 1.22, y) * .85; si[o] = 4; si[o + 1] = 2; sw[o] = 1 - t; sw[o + 1] = t;
}
