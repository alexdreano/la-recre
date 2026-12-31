// Lumière, ciel, boules de peinture, gouttelettes et petites pousses de « Splatch ».
import { auFond } from '../../commun/rendu/ciel.js';
import { THREE, PI, rnd, borne, V } from './formes.js';
import { creerPeinture } from './peinture.js';
const MB = 48, MG = 420, MP = 360;

export async function creerScene(root, tactile) {
  await new Promise(r => setTimeout(r, 30)); // laisse le chargement s'afficher
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio || 1, tactile ? 1.75 : 2)); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; root.prepend(R.domElement);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 120), P = creerPeinture(R, tactile);
  // studio de photo : un dôme clair, deux grandes boîtes à lumière qui se reflètent dans la peinture fraîche
  { const e = new THREE.Scene(), d = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: 1, vertexShader: 'varying vec3 v; void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v; void main(){float h=v.y*.5+.5; vec3 c=mix(vec3(.60,.58,.66),vec3(.80,.86,1.0),smoothstep(.2,.9,h)); gl_FragColor=vec4(c,1.);}' })); e.add(d);
    const b = (x, y, z, w, h, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i * .97), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; b(-9, 11, 7, 6, 6, 5); b(10, 7, 6, 2.5, 9, 3); b(2, 14, -6, 9, 3, 3); const g = new THREE.PMREMGenerator(R); S.environment = g.fromScene(e, .02).texture; S.environmentIntensity = .84; g.dispose(); }
  const soleil = new THREE.DirectionalLight('#fff0dc', 2.15); soleil.castShadow = true; soleil.shadow.mapSize.setScalar(tactile ? 1024 : 2048); Object.assign(soleil.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 5, far: 50 }); soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .035; soleil.shadow.radius = 5; S.add(soleil, soleil.target);
  // ciel : gris perle au départ, il prend ses couleurs avec le monde
  const cu = { uH: { value: new THREE.Color() }, uM: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uK: { value: 0 }, uR: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 } };
  const ciel = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: cu, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 v; uniform vec3 uH,uM,uB; uniform float uK,uT; uniform vec2 uR;
    float b1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} void main(){ float y=v.y; vec2 q=(v-.5)*vec2(uR.x/uR.y,1.); float l=length(q-vec2(0.,.02));
    vec3 a=mix(vec3(.80,.835,.90),vec3(.945,.955,.975),smoothstep(.85,.0,l)); vec3 c=mix(mix(uB,uM,smoothstep(0.,.45,y)),uH,smoothstep(.4,1.05,y)); c+=.16*smoothstep(.75,0.,l)*(1.-c);
    vec3 r=mix(a,c,uK); r+=(b1(gl_FragCoord.xy)-.5)/200.; gl_FragColor=vec4(r,1.); }` })); ciel.frustumCulled = false; auFond(ciel); S.add(ciel);

  const O = new THREE.Object3D(), inst = (g, m, n, ombre) => { const q = new THREE.InstancedMesh(g, m, n); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; q.castShadow = ombre; q.count = 0; q.setColorAt(0, new THREE.Color(1, 1, 1)); S.add(q); return q; };
  const luit = new THREE.MeshStandardMaterial({ roughness: .18, envMapIntensity: 1.2 }), mB = inst(new THREE.SphereGeometry(1, 20, 14), luit, MB, true), mG = inst(new THREE.SphereGeometry(1, 9, 7), luit, MG, false), G = [], boules = [], c = new THREE.Color(), v = V();
  let mP = null, pousses = [], sale = true;
  const taille = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cu.uR.value.set(w, h); }; taille(); addEventListener('resize', taille); const dpr0 = R.getPixelRatio();
  return {
    affiner(k) { R.setPixelRatio(dpr0 * k); taille(); },
    R, S, cam, P, G, boules, taille,
    // pour la version Rust : ce que son relevé nomme, et de quoi bâtir chaque monde
    pousse: d => inst(d.pousse(), new THREE.MeshStandardMaterial({ roughness: .45, side: 2 }), MP, true), sansPousse() { if (mP) S.remove(mP); }, noms: { soleil, visee: soleil.target, ciel, cu, mB, mG },
    goutte(p, vit, coul, r = .07, vie = 1, g = -6, gros = 0) { if (G.length >= MG) G.shift(); G.push({ p: p.clone ? p.clone() : V(...p), v: V(...vit), c: coul, r, vie, t: 0, g, gros }); },
    pousser(p, n, coul) { if (!mP || pousses.length >= MP) return; for (const q of pousses) if (q.p.distanceToSquared(p) < .3) return; pousses.push({ p: p.clone(), n: n.clone(), a: rnd(0, 6), s: rnd(.8, 1.35), k: 0, v: 0 }); mP.setColorAt(pousses.length - 1, c.set(coul).lerp(new THREE.Color(1, 1, 1), .12)); mP.instanceColor.needsUpdate = true; mP.count = pousses.length; },
    monde(d) { G.length = boules.length = 0; if (mP) { S.remove(mP); mP.geometry.dispose(); mP.dispose(); } pousses = []; mP = inst(d.pousse(), new THREE.MeshStandardMaterial({ roughness: .45, side: 2 }), MP, true); cu.uH.value.set(d.ciel[0]).convertLinearToSRGB(); cu.uM.value.set(d.ciel[1]).convertLinearToSRGB(); cu.uB.value.set(d.ciel[2]).convertLinearToSRGB(); sale = true; },
    couleurCiel(k) { cu.uK.value = k; }, salir() { sale = true; },
    lumiere(a) { soleil.position.set(Math.sin(a - .75) * 17, 20, Math.cos(a - .75) * 17); sale = true; },
    tick(dt, vif) {
      for (let i = G.length - 1; i >= 0; i--) { const g = G[i]; g.t += dt; if (g.t > g.vie) { G.splice(i, 1); continue; } g.v.y += g.g * dt; if (g.gros) g.v.multiplyScalar(1 - dt * .5); g.p.addScaledVector(g.v, dt); }
      G.forEach((g, i) => { const k = g.t / g.vie, s = g.gros > 0 ? g.r * (1 + g.gros * k) * (1 - k ** 4) : g.r * (1 - k * k), l = g.gros ? 0 : Math.min(1.2, g.v.length() * .07); O.position.copy(g.p); if (l > .05) O.lookAt(v.copy(g.p).add(g.v)); else O.rotation.set(0, 0, 0); O.scale.set(s * (1 - l * .25), s * (1 - l * .25), s * (1 + l)); O.updateMatrix(); mG.setMatrixAt(i, O.matrix); mG.setColorAt(i, c.set(g.c)); }); mG.count = G.length; mG.instanceMatrix.needsUpdate = true; if (mG.instanceColor) mG.instanceColor.needsUpdate = true;
      boules.forEach((b, i) => { O.position.copy(b.p); O.lookAt(v.copy(b.p).add(b.d)); O.scale.set(b.r * .88, b.r * .88, b.r * 1.35); O.updateMatrix(); mB.setMatrixAt(i, O.matrix); mB.setColorAt(i, c.set(b.c)); }); mB.count = Math.min(MB, boules.length); mB.instanceMatrix.needsUpdate = true; if (mB.instanceColor) mB.instanceColor.needsUpdate = true;
      if (mP) { let bouge = false; pousses.forEach((q, i) => { if (q.fini) return; q.v += ((1 - q.k) * 130 - q.v * 9) * dt; q.k += q.v * dt; if (Math.abs(1 - q.k) < .003 && Math.abs(q.v) < .02) q.fini = true; O.position.copy(q.p); O.quaternion.setFromUnitVectors(V(0, 1, 0), q.n); O.rotateY(q.a); O.scale.setScalar(Math.max(.01, q.k) * q.s); O.updateMatrix(); mP.setMatrixAt(i, O.matrix); bouge = true; }); if (bouge) { mP.instanceMatrix.needsUpdate = true; sale = true; } }
      P.tick(); if (sale || vif || boules.length) { R.shadowMap.needsUpdate = true; sale = false; }
    },
    rendre() { R.render(S, cam); },
    destroy() { removeEventListener('resize', taille); P.destroy(); R.dispose(); R.domElement.remove(); },
  };
}
