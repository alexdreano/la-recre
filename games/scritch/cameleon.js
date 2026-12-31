// Le caméléon de l'atelier : il prend la couleur choisie, surveille le dessin d'un œil et le reste de l'autre, et gobe les paillettes.
import * as THREE from 'three';
import { BRUIT } from './bois.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), borne = (v, a, b) => Math.max(a, Math.min(b, v)), hasard = (a, b) => a + Math.random() * (b - a), HAUT = V(0, 1, 0);

// un tube qui s'affine : queue et doigts
function fuseau(pts, rayon, n = 90, m = 16) {
  const c = new THREE.CatmullRomCurve3(pts), F = c.computeFrenetFrames(n, false), po = [], no = [], ix = [];
  for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), r = rayon(i / n); for (let j = 0; j <= m; j++) { const a = j / m * 6.28318, d = F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); po.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r); no.push(d.x, d.y, d.z); if (i < n && j < m) { const q = i * (m + 1) + j; ix.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(po, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setIndex(ix); return g;
}

export function creerCameleon() {
  const g = new THREE.Group(), corps = new THREE.Group(); g.add(corps); const teinte = { value: new THREE.Color('#2fae62') }, autre = { value: new THREE.Color('#ffc61a') }, onde = { value: 2 }, neuve = { value: new THREE.Color('#2fae62') };
  const peau = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .42, clearcoat: .55, clearcoatRoughness: .3, sheen: .4, sheenRoughness: .5, shadowSide: THREE.DoubleSide });
  peau.onBeforeCompile = s => { // petites écailles, rayures, et la nouvelle couleur qui gagne tout le corps depuis la tête
    Object.assign(s.uniforms, { teinte, autre, onde, neuve }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)); vG=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + BRUIT + 'varying vec3 vO,vG; uniform vec3 teinte,autre,neuve; uniform float onde; float ecaille(vec2 p){ p*=17.; p.x+=.5*mod(floor(p.y),2.); vec2 c=fract(p)-.5; return smoothstep(.5,.12,length(c)); } float ec(){ vec3 n=abs(normalize(cross(dFdx(vO),dFdy(vO))))+.001; n=pow(n,vec3(6.)); n/=n.x+n.y+n.z; return ecaille(vO.yz)*n.x+ecaille(vO.xz)*n.y+ecaille(vO.xy)*n.z; }')
      .replace('#include <map_fragment>', 'float eca=ec(); float ray=smoothstep(.55,.75,sin(vO.z*13.+2.*n2(vO.xy*5.)+vO.y*3.)*.5+.5); float pas=smoothstep(onde-.35,onde,fract(vO.x*.0)+length(vO)*.9+.35*n2(vO.xz*6.)); vec3 base=mix(neuve,teinte,pas); diffuseColor.rgb=base*(.70+.42*eca)+vec3(.035)*eca; diffuseColor.rgb=mix(diffuseColor.rgb,mix(base,autre,.55)*(.85+.3*eca),ray*.42);')
      .replace('#include <normal_fragment_maps>', 'float eh=ec(); vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition); vec3 r1=cross(dy,normal),r2=cross(normal,dx); float de=dot(dx,r1); vec3 gr=sign(de)*(dFdx(eh)*r1+dFdy(eh)*r2)*.02; normal=normalize(abs(de)*normal-gr);');
  };
  const laque = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .8, clearcoatRoughness: .12, ...o });
  const add = (geo, m, x = 0, y = 0, z = 0, p = corps, s = null) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); if (s) k.scale.set(...s); k.castShadow = k.receiveShadow = true; p.add(k); return k; }, boule = new THREE.SphereGeometry(1, 40, 28), petite = new THREE.SphereGeometry(1, 18, 12);
  const ventre = laque('#fff0cf', { roughness: .55, clearcoat: .2 }), joue = laque('#ff8a96', { roughness: .8, clearcoat: 0 }), ambre = laque('#ffc94d', { roughness: .4 });
  add(boule, peau, 0, .47, -.2, corps, [.45, .46, .62]); add(boule, ventre, 0, .40, .16, corps, [.33, .36, .33]);
  // crête du dos, puis la queue enroulée à plat
  for (let i = 0; i < 6; i++) { const a = i / 5; add(petite, ambre, 0, .93 - a * a * .32, .02 - a * .75, corps, [.055, .095 - a * .03, .085]); }
  const q = [V(0, .42, -.62), V(-.08, .3, -.92), V(-.42, .2, -1.08)]; for (let i = 0; i <= 26; i++) { const a = -2.05 - i * .36, r = .46 * (1 - i / 29) ** .9; q.push(V(-.62 + Math.cos(a) * r * -1 - .06, .17 + i * .004, -.62 + Math.sin(a) * r)); }
  const queue = add(fuseau(q, t => .21 * (1 - t) ** .72 + .035, 150, 18), peau); 
  for (const s of [-1, 1]) for (const [z, y] of [[.2, .3], [-.5, .26]]) { add(fuseau([V(s * .3, y + .08, z), V(s * .55, y + .02, z + .03), V(s * .56, .1, z + .12)], t => .125 - t * .035, 16, 14), peau); for (const d of [-1, 1]) add(petite, peau, s * .56 + d * .075, .085, z + .19, corps, [.09, .08, .14]); }
  const tete = new THREE.Group(); tete.position.set(0, .86, .2); corps.add(tete); const INC = -.62; tete.rotation.x = INC;
  add(boule, peau, 0, 0, 0, tete, [.47, .4, .45]); add(boule, peau, 0, -.09, .27, tete, [.37, .23, .27]); add(boule, ventre, 0, -.19, .2, tete, [.34, .17, .28]); add(boule, peau, 0, .28, -.24, tete, [.2, .33, .32]).rotation.x = -.5; for (let i = 0; i < 4; i++) add(petite, ambre, 0, .5 + .1 * Math.sin(i * .9), -.06 - i * .16, tete, [.05, .075, .07]);
  for (const s of [-1, 1]) { add(petite, joue, s * .31, -.045, .345, tete, [.1, .065, .06]); add(petite, laque('#1c3a2a'), s * .055, .06, .515, tete, [.016, .013, .01]); }
  const bouche = add(new THREE.TorusGeometry(.2, .017, 10, 34, 2.1), laque('#5a1f2c', { roughness: .5, clearcoat: 0 }), 0, .03, .445, tete); bouche.rotation.set(.5, 0, Math.PI + (Math.PI - 2.1) / 2); bouche.scale.set(1.1, .85, 1);
  const yeux = [-1, 1].map(s => {
    const o = new THREE.Group(); o.position.set(s * .33, .2, .13); tete.add(o); add(boule, peau, 0, 0, 0, o, [.255, .255, .255]); const ir = new THREE.Group(); o.add(ir); add(new THREE.TorusGeometry(.17, .045, 12, 34), peau, 0, 0, .185, ir); add(boule, laque('#fffdf6', { roughness: .1 }), 0, 0, .1, ir, [.185, .185, .185]);
    const pu = add(boule, laque('#20131f', { roughness: .05, clearcoat: 1 }), 0, 0, .185, ir, [.128, .128, .115]); add(boule, ambre, 0, 0, .17, ir, [.146, .146, .105]); const bl = new THREE.MeshBasicMaterial({ color: '#fff' }), e1 = add(petite, bl, -.042, .055, .285, ir, [.038, .038, .02]), e2 = add(petite, bl, .045, -.04, .288, ir, [.018, .018, .01]); e1.castShadow = e2.castShadow = false;
    const pa = add(new THREE.SphereGeometry(.262, 30, 16, 0, 6.2832, 0, 1.45), peau, 0, 0, 0, ir); return { s, o, ir, pu, pa, but: V(0, 0, 1), dir: V(0, 0, 1), t: 0 };
  });
  const lg = new THREE.Group(), rose = laque('#ff6f8a', { roughness: .22 }), brin = new THREE.Mesh(new THREE.CylinderGeometry(.035, .05, 1, 12).rotateX(Math.PI / 2).translate(0, 0, .5), rose), bout = new THREE.Mesh(new THREE.SphereGeometry(.11, 20, 14), rose); lg.add(brin, bout); lg.visible = false;
  const pts = []; for (const [x, y, z] of [[.6, .02, .4], [.6, .02, -.75], [.45, .9, -.1], [.45, 1.25, .1], [.3, .9, .55], [.3, .3, .5], [.35, .4, -.8]]) pts.push(x, y - .5, z, -x, y - .5, z); pts.push(-1.05, -.45, -.9, -1.05, -.3, -.4);
  corps.position.y = -.5;

  const o = { id: 'cameleon', type: 'cameleon', mesh: g, corps, tete, yeux, langue: lg, bouche, teinte, reglages: { teinte, autre, onde, neuve }, dim: [1.4, 1.1, 1.5], forme: P => P.ColliderDesc.convexHull(new Float32Array(pts.map(v => v * (o.ech || 1)))), dens: .6, frot: .7, reb: .25, amA: 1.4, son: 'mou', ton: 4, sommeil: 0, cache: 0, peur: 0, joie: 0, ecr: 0, vEcr: 0 };
  let clin = 2, tL = null, T = 0, couleur = '#2fae62', bille = 0, dansT = 0; const tmp = V(), q2 = new THREE.Quaternion();
  o.colorer = (c, force) => { if (c === couleur && !force) return; if (onde.value < 1.8) teinte.value.copy(neuve.value); couleur = c; neuve.value.set(c); { const h = {}; neuve.value.getHSL(h); if (h.l < .05) neuve.value.setHSL(h.h, .3, .055); } onde.value = 0; o.vEcr = -3; };
  o.tirer = (but, fin) => { if (tL) return false; tL = { t: 0, but: but.clone(), fin }; return true; }; o.danser = (d = 1.4) => { dansT = d; }; o.bondir = f => { o.vEcr = f; };
  o.vivre = (dt, { vise, camPos, actif }) => {
    T += dt; onde.value += dt * 1.9; if (onde.value > 2 && onde.value < 2.1) teinte.value.copy(neuve.value); const inv = q2.copy(o.rot).invert(); dansT = Math.max(0, dansT - dt); o.peur = Math.max(0, o.peur - dt * .7); o.joie = Math.max(0, o.joie - dt);
    o.vEcr += (-o.ecr * 190 - o.vEcr * 9) * dt; o.ecr = borne(o.ecr + o.vEcr * dt, -.35, .35); const re = Math.sin(T * (o.sommeil > .5 ? 1.3 : 2.3)) * .014; corps.scale.set(1 - o.ecr * .5, 1 + o.ecr + re, 1 - o.ecr * .5);
    corps.rotation.z = dansT > 0 ? Math.sin(T * 11) * .13 * Math.min(1, dansT * 2) : corps.rotation.z * Math.exp(-dt * 8); corps.position.y = -.5 + (dansT > 0 ? Math.abs(Math.sin(T * 11)) * .1 : 0);
    // la tête accompagne le regard ; chaque œil vit sa vie
    const l = tmp.copy(vise).sub(o.pos).applyQuaternion(inv), cap = borne(Math.atan2(l.x, Math.max(.4, l.z + 1.2)), -.75, .75) * (1 - o.sommeil); tete.rotation.y += (cap * .7 - tete.rotation.y) * Math.min(1, dt * 5); tete.rotation.x += (INC + o.sommeil * .5 + (tL ? .3 : 0) + Math.sin(T * 1.1) * .02 - tete.rotation.x) * Math.min(1, dt * 7); tete.rotation.z = Math.sin(T * .7) * .04;
    clin -= dt; if (clin < 0) clin = Math.random() < .2 ? .24 : hasard(1.6, 4.6); const cl = clin < .15 ? Math.sin(borne(clin / .15, 0, 1) * Math.PI) : 0; bille -= dt;
    for (const y of yeux) {
      y.t -= dt; const oeil = camPos.clone().sub(o.pos).normalize().applyQuaternion(inv).applyQuaternion(tete.quaternion.clone().invert()); if (y.t < 0) { y.t = hasard(.6, 2.6); y.libre = Math.random() < (actif ? .22 : .6) ? V(y.s * hasard(-.1, 1.2), hasard(-.5, .7), hasard(-.2, .6)) : null; }
      const d = y.libre && !o.peur ? y.libre : l.clone().setY(l.y * .3).normalize().applyQuaternion(tete.quaternion.clone().invert()).multiplyScalar(.95); y.but.copy(oeil).add(d.multiplyScalar(.62)).normalize(); y.dir.lerp(y.but, Math.min(1, dt * 11)).normalize(); y.ir.quaternion.setFromUnitVectors(V(0, 0, 1), y.dir);
      const f = Math.max(cl, o.sommeil * .96, o.joie > 0 ? .28 : 0); y.pa.rotation.x = -.62 + f * 1.55 - o.peur * .4; const k = 1 + o.peur * .16; y.pu.scale.setScalar(.128 * (o.peur > .3 ? .72 : 1)); y.o.scale.setScalar(k);
    }
    if (tL) { tL.t += dt; const k = tL.t / .42, a = k < .4 ? Math.sin(k / .4 * Math.PI / 2) : k < 1 ? Math.cos((k - .4) / .6 * Math.PI / 2) : 0, dep = V(0, -.1, .5).applyMatrix4(tete.matrixWorld), d = tL.but.clone().sub(dep), L = Math.max(.01, d.length() * a); lg.visible = k < 1; lg.position.copy(dep); lg.quaternion.setFromUnitVectors(V(0, 0, 1), d.normalize()); brin.scale.set(1, 1, L); bout.position.z = L; if (k > .4 && !tL.pris) { tL.pris = 1; tL.fin?.(); } if (k >= 1) { tL = null; o.vEcr = 2.4; o.joie = 1; } }
  };
  return o;
}
