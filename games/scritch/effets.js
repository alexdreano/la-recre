// Poussière de craie, miettes de gomme, copeaux, paillettes en l'air : un seul nuage de points.
import * as THREE from 'three';
export function creerEffets(S, tactile) {
  const N = tactile ? 260 : 520, P = Array.from({ length: N }, () => ({ s: 0, v: new THREE.Vector3() })), g = new THREE.BufferGeometry(), po = new Float32Array(N * 3).fill(-99), co = new Float32Array(N * 3), ta = new Float32Array(N * 2); let i = 0; const c = new THREE.Color();
  g.setAttribute('position', new THREE.BufferAttribute(po, 3)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); g.setAttribute('t', new THREE.BufferAttribute(ta, 2));
  // genre : 0 poussière douce, 1 petit éclat carré, 2 paillette, 3 goutte ronde
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, uniforms: { h: { value: 800 }, T: { value: 0 } }, vertexShader: 'attribute vec2 t; varying vec3 c; varying float g; uniform float h; void main(){ c=color; g=t.y; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=max(t.x*h/-m.z,t.x>0.?1.5:0.); }',
    fragmentShader: 'varying vec3 c; varying float g; uniform float T; void main(){ vec2 p=gl_PointCoord-.5; float k=fract(g)*20.,a; vec3 q=c; if(g<1.) a=(1.-smoothstep(.05,.5,length(p)))*.42; else if(g<2.){ float r=k+T*2.; p=mat2(cos(r),-sin(r),sin(r),cos(r))*p; a=step(max(abs(p.x)*1.5,abs(p.y)),.34); q*=.75+.5*(p.y+.5); } else if(g<3.){ a=step(max(abs(p.x),abs(p.y)),.36); q=c*.7+vec3(1.4)*pow(.5+.5*sin(T*9.+k*6.),8.); } else { a=1.-smoothstep(.42,.5,length(p)); q=c*(.8+.5*smoothstep(.3,.0,length(p-vec2(-.13,-.13)))); } if(a<.02) discard; gl_FragColor=vec4(q,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const n = new THREE.Points(g, m); n.frustumCulled = false; n.renderOrder = 6; S.add(n); const h = (a, b) => a + Math.random() * (b - a);
  return {
    m, n, jet(p, nb, { c: coul = '#fff', v = 1, haut = 1, t = .1, d = .7, genre = 0, g: gr = genre ? 9 : -.2, dir = null, sol = .03, etale = .08, dure = 0 } = {}) {
      for (let k = 0; k < nb; k++) { i = (i + 1) % N; const q = P[i], a = Math.random() * 6.283, f = v * h(.25, 1); po[i * 3] = p.x + h(-etale, etale); po[i * 3 + 1] = Math.max(sol, p.y + h(0, etale)); po[i * 3 + 2] = p.z + h(-etale, etale); q.v.set(Math.cos(a) * f + (dir?.x || 0), haut * h(.4, 1.2), Math.sin(a) * f + (dir?.z || 0)); q.t = 0; q.d = (d + dure) * h(.7, 1.3); q.s = t * h(.6, 1.3); q.g = gr; q.sol = sol; ta[i * 2 + 1] = genre + Math.random() * .95; c.set(Array.isArray(coul) ? coul[Math.random() * coul.length | 0] : coul); co.set([c.r, c.g, c.b], i * 3); }
      g.attributes.color.needsUpdate = true;
    },
    vivre(dt) { let vu = false; m.uniforms.T.value += dt; for (let k = 0; k < N; k++) { const q = P[k]; if (!q.s) continue; vu = true; q.t += dt; if (q.t > q.d) { q.s = 0; ta[k * 2] = 0; continue; } q.v.y -= q.g * dt; const f = Math.exp(-dt * (q.g > 1 ? 1.2 : 3)); q.v.x *= f; q.v.z *= f; po[k * 3] += q.v.x * dt; po[k * 3 + 1] += q.v.y * dt; po[k * 3 + 2] += q.v.z * dt; if (po[k * 3 + 1] < q.sol) { po[k * 3 + 1] = q.sol; q.v.y *= -.25; q.v.x *= .6; q.v.z *= .6; } ta[k * 2] = q.s * Math.min(1, (1 - q.t / q.d) * 3); } if (vu) for (const a of ['position', 't']) g.attributes[a].needsUpdate = true; },
    // souffle : ce qui traîne s'envole
    souffler(x, z, r = 1.2) { for (let k = 0; k < N; k++) { const q = P[k]; if (!q.s) continue; const a = po[k * 3] - x, b = po[k * 3 + 2] - z, d = Math.hypot(a, b); if (d < r) { q.v.x += a / (d + .1) * 3; q.v.z += b / (d + .1) * 3; q.v.y += 1; } } },
  };
}
