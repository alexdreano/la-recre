// « Dodo » : la baignoire. L'eau ondule sous le doigt, la mousse s'écarte et se laisse sculpter.
import { THREE, PI, C, V, borne, mel, doux, appr, rnd, matiere, laque, laiton, boule, cyl, tore, tour, fil, met, lot, fusion, sansOmbre } from './formes.js';
import { reglerPelage, matiereMousse } from './pelage.js';

export function creerBain(nb, a, leger) {
  const g = lot(), rx = [2.05, 3.35, 4.45][nb - 1], rz = 1.42, f = lot(), or = laiton();
  const coque = tour([[.02, .1], [.6, .1], [.76, .22], [.92, .8], [.985, 1.2], [1.0, 1.28]], laque(a.bain, { roughness: .22, clearcoat: 1 }), 72), dedans = tour([[.02, .26], [.5, .3], [.7, .56], [.86, 1.0], [.955, 1.3]], matiere({ base: 'MeshPhysicalMaterial', color: '#fff8f0', roughness: .2, clearcoat: 1, side: THREE.BackSide }), 72); for (const o of [coque, dedans]) { o.scale.set(rx, 1, rz); f.add(o); }
  { const P = []; for (let k = 0; k < 48; k++) { const u = k / 48 * 2 * PI; P.push(V(Math.cos(u) * rx * .99, 1.3, Math.sin(u) * rz * .99)); } const r = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), 120, .1, 14, true), laque('#fff8f0', { roughness: .16, clearcoat: 1 })); r.castShadow = r.receiveShadow = true; f.add(r); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { f.add(met(boule(.17, or, 22), x * rx * .58, .16, z * rz * .56), met(cyl(.07, .13, .3, or, 16), x * rx * .58, .14, z * rz * .56, z * -.3, 0, x * .3)); }
  // le robinet
  const bx = -rx - .22; f.add(met(cyl(.075, .075, 2.3, or, 18), bx, 0, -.5), met(boule(.13, or, 20), bx, 2.3, -.5), fil([[bx, 2.3, -.5], [bx + .18, 2.72, -.5], [bx + .55, 2.72, -.5], [bx + .66, 2.36, -.5]], .075, or, 40, 14)); for (const [s, c] of [[-1, '#ff6a5a'], [1, '#4aa8f0']]) { const p = lot(met(cyl(.035, .035, .26, or, 12), 0, 0, 0)); for (let k = 0; k < 4; k++) p.add(met(boule(.06, or, 14), Math.cos(k * PI / 2) * .15, .28, Math.sin(k * PI / 2) * .15)); p.add(met(boule(.075, laque(c), 16), 0, .3, 0)); f.add(met(p, bx + .02, 2.05, -.5 + s * .1, s * 1.2)); }
  g.add(fusion(f));

  /* ── L'eau : une grille d'ondes, calculée à chaque image ── */
  const NX = (leger ? 44 : 62) + nb * 14, NZ = leger ? 30 : 42, N = (NX + 1) * (NZ + 1), geo = new THREE.BufferGeometry(), P = new Float32Array(N * 3), No = new Float32Array(N * 3), G = new Float32Array(N * 4), E = new Float32Array(N * 4), ix = [], h = new Float32Array(N), v = new Float32Array(N), M = new Float32Array(N), M2 = new Float32Array(N), ax = rx * .925, az = rz * .925;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1, w = j / NZ * 2 - 1, k = j * (NX + 1) + i, x = u * Math.sqrt(1 - w * w / 2) * ax, z = w * Math.sqrt(1 - u * u / 2) * az; P.set([x, 0, z], k * 3); No[k * 3 + 1] = 1; G.set([x, 0, z, 1], k * 4); if (i < NX && j < NZ) ix.push(k, k + NX + 1, k + 1, k + 1, k + NX + 1, k + NX + 2); }
  const att = (n, a2, s) => { const b = new THREE.BufferAttribute(a2, s); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, b); return b; }, aP = att('position', P, 3), aN = att('normal', No, 3); geo.setAttribute('grain', new THREE.BufferAttribute(G, 4)); const aE = att('etat', E, 4); geo.setAttribute('etat2', new THREE.BufferAttribute(new Float32Array(N * 4), 4)); geo.setIndex(ix);
  const uE = { uT: { value: 0 } }, mE = new THREE.MeshPhysicalMaterial({ color: '#58c8dc', roughness: .05, clearcoat: 1, clearcoatRoughness: .02, transparent: true, envMapIntensity: 1.6, side: THREE.DoubleSide }); mE.onBeforeCompile = s => { s.uniforms.uT = uE.uT; s.vertexShader = 'varying vec3 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vR=position;'); s.fragmentShader = `varying vec3 vR; uniform float uT; vec2 hh(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
    float vo(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){ vec2 g=vec2(x,y),o=g+.5+.42*sin(uT*.9+6.28*hh(i+g))-f; float d=dot(o,o); if(d<a){b=a;a=d;} else b=min(b,d); } return sqrt(b)-sqrt(a); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n vec2 q=vR.xz*1.9; float ca=smoothstep(.13,.0,vo(q))*.7+smoothstep(.2,.0,vo(q*1.7+3.))*.3; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.95,.98),ca*.55);`).replace('#include <opaque_fragment>', `float fz=1.-abs(dot(normalize(vViewPosition),normal)); diffuseColor.a=clamp(.5+.45*fz*fz+ca*.12+min(.4,max(0.,dot(outgoingLight,vec3(.33))-.75)),0.,1.); outgoingLight+=vec3(.35,.75,.8)*ca*.16;\n#include <opaque_fragment>`); }; mE.customProgramCacheKey = () => 'dodo-eau';
  const eau = new THREE.Mesh(geo, mE); eau.receiveShadow = true; eau.renderOrder = 6; eau.frustumCulled = false; g.add(eau);
  const U = reglerPelage(), mM = matiereMousse(U, { ep: .5, freq: 2.7, cle: 'mousse-eau' }), mou = new THREE.Mesh(geo, mM); mou.castShadow = false; mou.receiveShadow = true; mou.frustumCulled = false; mou.renderOrder = 3; g.add(mou);
  const niveau = 1.02, idx = (i, j) => j * (NX + 1) + i; let t = 0;
  // du point du monde à la case de la grille
  const cases = (x, z, r, fn) => { for (let k = 0; k < N; k++) { const dx = P[k * 3] - x, dz = P[k * 3 + 2] - z, d = dx * dx + dz * dz; if (d < r * r) fn(k, 1 - d / r / r, dx, dz); } };
  const B = {
    g, rx, rz, niveau, plein: 1, places: Array.from({ length: nb }, (_, k) => V((k - (nb - 1) / 2) * 2.1, .4, -.12)), eau, mou, h, M,
    onde(x, z, f = .1, r = .4) { cases(x, z, r, (k, q) => { v[k] -= f * q * q * 9; }); },
    // écarter la mousse avec le doigt : elle s'entasse autour
    ecarter(x, z, r = .34) { let s = 0, n = 0; cases(x, z, r, (k, q) => { const d = M[k] * q * .3; M[k] -= d; s += d; }); cases(x, z, r * 1.8, (k, q) => { if (q < .68) n++; }); if (n) cases(x, z, r * 1.8, (k, q) => { if (q < .68) M[k] = Math.min(1.15, M[k] + s / n * .9); }); },
    mousser(x, z, q0 = .06, r = .6) { cases(x, z, r, (k, q) => { M[k] = Math.min(1.05, M[k] + q0 * q * (.6 + .8 * Math.random())); }); },
    quantite() { let s = 0; for (let k = 0; k < N; k++) s += M[k]; return s / N; }, vider() { M.fill(0); h.fill(0); v.fill(0); },
    tick(dt) {
      t += dt; uE.uT.value = t; U.uT.value = t; if (!g.visible) return; const n = Math.min(3, Math.max(1, Math.round(dt / .016)));
      for (let s = 0; s < n; s++) { for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const k = idx(i, j), c = h[k], l = i ? h[k - 1] : c, r = i < NX ? h[k + 1] : c, b = j ? h[k - NX - 1] : c, d = j < NZ ? h[k + NX + 1] : c; v[k] += (l + r + b + d - 4 * c) * .24; v[k] *= .982; } for (let k = 0; k < N; k++) { h[k] = borne(h[k] + v[k] * .016 * 9, -.22, .3) * .9985; } }
      if (Math.random() < dt * 2.2) B.onde(rnd(-ax, ax) * .7, rnd(-az, az) * .6, .02, .5);
      for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const k = idx(i, j); M2[k] = (M[Math.max(0, i - 1) + j * (NX + 1)] + M[Math.min(NX, i + 1) + j * (NX + 1)] + M[i + Math.max(0, j - 1) * (NX + 1)] + M[i + Math.min(NZ, j + 1) * (NX + 1)]) / 4; }
      const nv = mel(.32, niveau, B.plein), ec = mel(.62, .95, B.plein); for (let k = 0; k < N; k++) { M[k] = Math.max(0, mel(M[k], M2[k], Math.min(1, dt * 1.2)) - dt * .0025); E[k * 4 + 1] = M[k]; P[k * 3] = G[k * 4] * ec; P[k * 3 + 2] = G[k * 4 + 2] * ec; P[k * 3 + 1] = nv + h[k] + .012 * Math.sin(G[k * 4] * 3 + t * 1.4) * Math.cos(G[k * 4 + 2] * 4 + t); }
      for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const k = idx(i, j), a2 = idx(Math.max(0, i - 1), j), b = idx(Math.min(NX, i + 1), j), c = idx(i, Math.max(0, j - 1)), d = idx(i, Math.min(NZ, j + 1)), dx = (P[b * 3 + 1] - P[a2 * 3 + 1]) / (P[b * 3] - P[a2 * 3] || 1), dz = (P[d * 3 + 1] - P[c * 3 + 1]) / (P[d * 3 + 2] - P[c * 3 + 2] || 1), l = 1 / Math.hypot(dx, 1, dz); No[k * 3] = -dx * l; No[k * 3 + 1] = l; No[k * 3 + 2] = -dz * l; }
      aP.needsUpdate = aN.needsUpdate = aE.needsUpdate = true; mou.visible = B.quantite() > .004;
    },
    jeter() { geo.dispose(); mE.dispose(); mM.dispose(); g.traverse(o => o.geometry?.dispose()); g.removeFromParent(); },
  };
  return B;
}
