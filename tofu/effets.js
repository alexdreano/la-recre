// « Petit Tofu » : bouffées, étoiles et éclats. Une seule réserve de points.
import { THREE } from './formes.js';
export function creerEffets(S, leger) {
  const N = leger ? 320 : 640, p = new Float32Array(N * 3), c = new Float32Array(N * 4), s = new Float32Array(N * 3), L = Array.from({ length: N }, () => ({ v: 0 })), g = new THREE.BufferGeometry(), q = new THREE.Color(); let n = 0; const u = { uH: { value: 800 } };
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('teinte', new THREE.BufferAttribute(c, 4)); g.setAttribute('forme', new THREE.BufferAttribute(s, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'attribute vec4 teinte; attribute vec3 forme; varying vec4 t; varying vec3 f; uniform float uH; void main(){ t=teinte; f=forme; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=forme.x*uH*projectionMatrix[1][1]*.5/-q.z; }', fragmentShader: `varying vec4 t; varying vec3 f; void main(){ vec2 q=gl_PointCoord-.5; float a=f.z,ca=cos(a),sa=sin(a); q=mat2(ca,-sa,sa,ca)*q; float k; if(f.y<.5) k=smoothstep(.5,.1,length(q)); else if(f.y<1.5){ float r=length(q),b=atan(q.y,q.x); k=smoothstep(.02,-.02,r-(.24+.12*cos(b*5.))); } else { q.y/=.25+.75*abs(cos(a*2.3)); k=step(max(abs(q.x)*1.5,abs(q.y)),.3); } if(k*t.a<.01) discard; gl_FragColor=vec4(t.rgb,t.a*k);
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 6; S.add(m);
  const un = o => { L[n] = { v: o.v ?? .6, d: o.v ?? .6, x: o.x, y: o.y, z: o.z ?? .3, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g ?? 0, f: o.f ?? 1.5, t: o.t ?? .3, k: o.k || 0, a: Math.random() * 6, va: o.va || 0, o: o.o ?? .9, gr: o.gr ?? 0, c: q.set(o.c || '#fff').toArray() }; n = (n + 1) % N; }, r = (a, b) => a + Math.random() * (b - a);
  return {
    un, u, points: m,
    // petite bouffée ronde, au sol ou aux oreilles du cuisinier
    bouffee(x, y, z, n = 6, k = 1, c = '#fff6ea') { for (let i = 0; i < n; i++) { const a = r(0, 6.28); un({ x: x + Math.cos(a) * .15 * k, y: y + r(0, .1), z: z + r(-.1, .1), vx: Math.cos(a) * r(.6, 2) * k, vy: r(.3, 1.5) * k, vz: Math.sin(a) * r(.2, .9) * k, v: r(.35, .7), t: r(.3, .6) * k, gr: .7 * k, c, o: .55, f: 2.6 }); } },
    etoiles(x, y, z, n, cols, force = 1) { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r(-.2, .2), v = r(2, 4.2) * force; un({ x, y, z, vx: Math.cos(a) * v, vy: Math.abs(Math.sin(a)) * v + 1.4, vz: r(-.6, .6), g: 5, v: r(.5, .95), t: r(.22, .42), k: 1, va: r(-8, 8), c: cols[i % cols.length], f: 1.6, o: 1 }); } },
    tick(dt) { for (let i = 0; i < N; i++) { const o = L[i], j = i * 3; if (o.v <= 0) { s[j] = 0; c[i * 4 + 3] = 0; continue; } o.v -= dt; const e = Math.exp(-o.f * dt); o.vx *= e; o.vz *= e; o.vy = o.vy * e - o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.a += o.va * dt; o.t += o.gr * dt; p[j] = o.x; p[j + 1] = o.y; p[j + 2] = o.z; const u = Math.max(0, o.v / o.d); s[j] = o.t * (o.k === 1 ? .4 + .6 * u : 1); s[j + 1] = o.k; s[j + 2] = o.a; c[i * 4] = o.c[0]; c[i * 4 + 1] = o.c[1]; c[i * 4 + 2] = o.c[2]; c[i * 4 + 3] = o.o * Math.min(1, u * 2.5); } g.attributes.position.needsUpdate = g.attributes.teinte.needsUpdate = g.attributes.forme.needsUpdate = true; },
  };
}
