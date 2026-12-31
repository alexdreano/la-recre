// « Couic » : le héros, tout moelleux, les tranches qui se sauvent sur leurs petits pieds, et la ligne qui annonce le couteau.
import { THREE, PI, C, V, U, BRUIT, greffe, peint, pose, fusion, boule, tore, nappe, maille, borne, doux, mou, RoundedBoxGeometry, MAT, LISERE } from './formes.js';

const NOIR = () => new THREE.MeshPhysicalMaterial({ color: '#2a1626', roughness: .1, clearcoat: 1, clearcoatRoughness: .04 });
let com; const communs = () => com ||= { noir: NOIR(), eclat: new THREE.MeshBasicMaterial({ color: '#fff' }), blanc: new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .2, clearcoat: .8 }), joue: new THREE.MeshStandardMaterial({ color: '#ff8f92', roughness: .8, transparent: true, opacity: .8 }), bouche: new THREE.MeshStandardMaterial({ color: '#8f2f45', roughness: .6 }), langue: new THREE.MeshStandardMaterial({ color: '#ff8a96', roughness: .5 }), trait: new THREE.MeshStandardMaterial({ color: '#3a1d2c', roughness: .5 }), goutte: new THREE.MeshPhysicalMaterial({ color: '#9fdcff', roughness: .05, transparent: true, opacity: .85, clearcoat: 1 }) };
// chair ivoire : un peu translucide, luisante, avec le grain de la toile qui l'a moulée
const chair = () => greffe(new THREE.MeshPhysicalMaterial({ color: '#fff3dc', roughness: .4, clearcoat: .65, clearcoatRoughness: .22, sheen: .3, sheenColor: C('#ffd9b0') }), { entete: 'varying vec3 vO;', couleur: 'float gt=bn(vO.xz*22.+vO.y*19.); diffuseColor.rgb*=.965+.05*gt; diffuseColor.rgb*=1.-.13*smoothstep(.62,.8,bn(vO.xy*34.+vO.z*27.))*smoothstep(.5,.7,bn(vO.xy*6.+vO.z*4.));',
  sortie: LISERE + 'vec3 nS=inverseTransformDirection(normal,viewMatrix); outgoingLight+=vec3(1.,.70,.46)*uSol*diffuseColor.rgb*(.04+.09*pow(1.-abs(nS.y),2.))+vec3(1.,.80,.62)*.03; outgoingLight+=diffuseColor.rgb*vec3(1.,.70,.42)*.24*uLampe*uLampe;' });
const mollir = (m, u) => { const b = m.onBeforeCompile, k = m.customProgramCacheKey?.call(m) || ''; m.onBeforeCompile = (s, r) => { b?.call(m, s, r); s.uniforms.uSk = u; s.vertexShader = 'uniform vec3 uSk; varying vec3 vO;\n' + s.vertexShader.replace('#include <project_vertex>', 'vO=position; { float wy=(modelMatrix*vec4(transformed,1.)).y; transformed.x+=uSk.x*wy*wy; transformed.x*=1.+uSk.y*sin(wy*3.4+uSk.z); transformed.z*=1.+uSk.y*sin(wy*3.4+uSk.z); }\n#include <project_vertex>'); }; m.customProgramCacheKey = () => 'mou' + k; return m; };

/* ── Un visage : deux grands yeux, des joues, une bouche. Le même pour le petit tofu et pour ses tranches. ── */
function visage() {
  const m = communs(), g = new THREE.Group(), M = (geo, mat, x, y, z, s) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); if (s) o.scale.set(...s); return o; }, b = boule(1, 22), arc = (a, l) => new THREE.TorusGeometry(a, .021, 8, 18, l);
  const yeux = [-1, 1].map(s => { const o = new THREE.Group(); o.position.x = s * .27; const n = M(b, m.noir, 0, 0, 0, [.108, .13, .06]), w = M(b, m.blanc, 0, 0, -.01, [.165, .175, .05]), a = M(b, m.eclat, .034, .05, .048, [.038, .042, .02]), c = M(b, m.eclat, -.034, -.045, .052, [.018, .02, .01]); o.add(w, n, a, c); g.add(o); return { o, n, w, a, c, s }; });
  const plis = [-1, 1].map(s => { const p = M(arc(.1, PI), m.trait, s * .27, -.03, .03); g.add(p); return p; }), ouch = [-1, 1].map(s => { const o = new THREE.Group(); for (const q of [-1, 1]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(.021, .13, 4, 8), m.trait); l.rotation.z = PI / 2 + q * s * .5; l.position.y = -q * .038; o.add(l); } o.position.set(s * .27, 0, .03); g.add(o); return o; });
  for (const s of [-1, 1]) g.add(M(b, m.joue, s * .44, -.15, -.004, [.088, .056, .03]));
  const bouche = M(b, m.bouche, 0, -.17, .005, [.07, .03, .03]), langue = M(b, m.langue, 0, -.2, .02, [.04, .02, .02]), sourire = M(arc(.065, PI), m.trait, 0, -.125, .02); sourire.rotation.z = PI; const goutte = M(new THREE.LatheGeometry([[0, -.07], [.045, -.045], [.052, -.01], [.028, .04], [0, .1]].map(p => new THREE.Vector2(...p)), 16), m.goutte, .5, .2, .03); g.add(bouche, langue, sourire, goutte);
  let e = 'ok', clin = 1.5, la = 0;
  return { g, noeuds: { g, yeux: yeux.map(({ o, n, w, a, c }) => ({ o, n, w, a, c })), plis, ouch, bouche, langue, sourire, goutte }, dire(x) { e = x; }, get humeur() { return e; }, tick(dt, T, regard = 0, haut = 0) {
    clin -= dt; if (clin < 0) clin = 1.4 + Math.random() * 3; const k = mou(dt, 26), rire = e === 'cool' || e === 'joie', aie = e === 'aie', peur = e === 'peur';
    yeux.forEach(y => { y.o.visible = !rire && !aie; y.w.visible = peur; const sy = clin < .11 && !peur ? .1 : 1, r = peur ? .52 : 1; y.o.scale.y += (sy - y.o.scale.y) * mou(dt, 45); y.n.scale.set(.108 * (peur ? .6 : 1), .13 * (peur ? .56 : 1), .06); y.o.position.y = Math.sin(peur ? T * 40 : 0) * .006; y.n.position.set(regard * .03, haut * .03, 0); y.a.position.set(.034 * r + regard * .03, .05 * r + haut * .03, .05); y.c.position.set(-.034 * r + regard * .03, -.045 * r + haut * .03, .053); y.a.scale.set(.038 * r, .042 * r, .02); });
    plis.forEach(p => p.visible = rire); ouch.forEach(p => p.visible = aie); const ouvert = aie ? .095 : peur ? .05 : e === 'joie' ? .075 : 0; la += (ouvert - la) * k; bouche.visible = la > .012; bouche.scale.set(peur ? .085 : .068, la, .03); bouche.position.y = -.17 - (peur ? Math.sin(T * 34) * .008 : 0); langue.visible = la > .055; langue.position.y = -.17 - la * .5; sourire.visible = !bouche.visible; goutte.visible = peur; goutte.position.y = .2 - (T * .9 % 1) * .22; goutte.scale.setScalar(1 - (T * .9 % 1) * .5);
  } };
}
const pied = () => { const g = boule(1, 16).scale(.115, .075, .15).translate(0, .05, .05); return g; };

export function creerTofu() {
  const g = new THREE.Group(), corps = new THREE.Group(), U3 = { value: V() }, H = 1.2, D = 1.15, mat = mollir(chair(), U3), vert = mollir(greffe(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .4, clearcoat: .5, side: 2 }), { sortie: LISERE }), U3); g.add(corps);
  const F = visage(); corps.add(F.g); let L = -.8, R = .8, bloc = null, dessus = null;
  const membres = [-1, 1].map(s => { const m = maille(boule(1, 16).scale(.1, .17, .1).translate(0, -.1, 0), mat); corps.add(m); return m; }), pieds = [-1, 1].map(s => { const m = maille(pied(), mat); g.add(m); return m; });
  // une petite pousse sur la tête : elle le rend reconnaissable même tout fin
  const pousse = new THREE.Group(); { const f = s => nappe((u, v) => { const k = Math.sin(PI * Math.pow(u, .7)) * .12, w = (v - .5) * 2; return [s * u * .36, .1 + .2 * Math.sin(u * 2.2) + Math.abs(w) * k * .35, w * k]; }, 12, 6); pousse.add(maille(fusion([peint(f(1), '#59b544', (q, x) => q.lerp(C('#b8ea6a'), Math.abs(x) * 2)), peint(f(-1), '#4aa63e', (q, x) => q.lerp(C('#a4e060'), Math.abs(x) * 2)), peint(new THREE.CylinderGeometry(.018, .026, .14, 8).translate(0, .05, 0), '#7cc95a')]), vert)); } corps.add(pousse); let pv = 0, pa = 0;
  const cibo = [[-.44, .16, .1], [-.2, -.26, .5], [.26, .24, 1.2], [.5, -.16, 2], [-.6, -.3, 1], [.62, .3, .4], [-.16, .34, 2.2]];
  function build() {
    if (bloc) { corps.remove(bloc, dessus); bloc.geometry.dispose(); dessus.geometry.dispose(); } const w = R - L, c = (L + R) / 2, r = Math.min(.17, w * .32); bloc = maille(new RoundedBoxGeometry(w, H, D, 6, r), mat); bloc.position.y = H / 2; const l = []; for (const [x, z, a] of cibo) if (x > L + .12 && x < R - .12) { l.push(peint(pose(new THREE.TorusGeometry(.075, .032, 8, 16), x - c, H + .02, z, 0, 1, PI / 2 + .1 * Math.sin(a * 9), a), '#7ecb4f', (q, a2, b) => q.lerp(C('#d8f59a'), .4))); } l.push(peint(pose(boule(.02, 8), 0, H - .05, 0), '#fff3dc')); dessus = maille(fusion(l), vert); corps.add(bloc, dessus);
    const k = Math.min(1, w * .9 / 1.12); F.g.scale.setScalar(k); F.g.position.set(0, H * .56, D / 2 + .005); membres.forEach((m, i) => { m.position.set((i ? 1 : -1) * (w / 2 + .01), H * .5, .12); }); pousse.position.set(0, H - .02, 0); pousse.scale.setScalar(.72 + .28 * k);
  }
  build(); const pas = { v: 0 };
  return {
    g, F, H, D, U3, cibo: cibo.map(c => c[0]),
    // pour le relevé : les rondelles d'oignon une par une, que la coupe montre ou cache
    noeuds() { corps.remove(dessus); const ronds = cibo.map(([x, z, a]) => { const m = maille(peint(pose(new THREE.TorusGeometry(.075, .032, 8, 16), 0, H + .02, z, 0, 1, PI / 2 + .1 * Math.sin(a * 9), a), '#7ecb4f', (q, a2, b) => q.lerp(C('#d8f59a'), .4)), vert); corps.add(m); return m; }); return { g, corps, F: F.noeuds, bloc, ronds, membres, pieds, pousse, mat }; },
    face: e => F.dire(e), get w() { return R - L; }, reset() { L = -.8; R = .8; build(); },
    // Coupe à l'abscisse locale lx. Renvoie le morceau tombé { w, cx } (positions relatives à l'ancien centre).
    cut(lx) { const c = (L + R) / 2, w = R - L; let x = Math.max(-w / 2 + .14, Math.min(w / 2 - .14, lx)); const keepLeft = x > 0; const off = keepLeft ? { w: w / 2 - x, cx: (x + w / 2) / 2 } : { w: x + w / 2, cx: (x - w / 2) / 2 }; if (keepLeft) R = c + x; else L = c + x; const shift = (L + R) / 2 - c; build(); return { ...off, shift, dir: keepLeft ? 1 : -1 }; },
    // e : { v vitesse, choc 0..1, regard, danger }
    vivre(dt, T, e) {
      const s = U3.value; s.x += (-e.v * .016 - s.x) * mou(dt, 16); s.y += (.012 + e.choc * .07 - s.y) * mou(dt, 12); s.z = T * (e.choc > .05 ? 26 : 3.2);
      pv += ((-e.v * .07 - pa) * 160 - pv * 7) * dt; pa = borne(pa + pv * dt, -1, 1); pousse.rotation.z = pa - s.x * 1.6; pousse.rotation.x = Math.sin(T * 2.2) * .06; pousse.rotation.y = Math.sin(T * .8) * .3; pousse.position.x = s.x * H * H;
      F.g.position.x = s.x * (H * .56) ** 2; const w = R - L, vit = Math.min(1, Math.abs(e.v) / 5); pas.v += dt * (6 + Math.abs(e.v) * 2.4) * (vit > .05 ? 1 : 0);
      pieds.forEach((p, i) => { const q = i ? 1 : -1, a = Math.sin(pas.v + i * PI); p.position.set(q * Math.min(.34, w * .24), Math.max(0, a) * .1 * vit, D / 2 - .12); p.rotation.set(0, borne(e.v * .1, -1, 1), 0); const k = Math.min(1, w / .7); p.scale.set(k, 1, 1); });
      const leve = e.danger || F.humeur === 'joie' ? 1 : 0; membres.forEach((m, i) => { const q = i ? 1 : -1, b = leve ? q * (2.5 + Math.sin(T * 26 + i) * .25) : q * (.45 + vit * .5 + Math.sin(T * 3) * .08); m.rotation.z += (b - m.rotation.z) * mou(dt, 16); m.position.x = q * (w / 2 - .005) + s.x * .36; });
      F.tick(dt, T, borne(e.regard, -1, 1), .7);
    },
    // une tranche tombée : elle a déjà son propre visage et se sauve en trottinant
    tranche(w) {
      w = Math.max(.24, w); const o = new THREE.Group(), c = new THREE.Group(), u = { value: V(0, .02, 0) }, m = mollir(chair(), u), b = maille(new RoundedBoxGeometry(w, H, D, 5, Math.min(.14, w * .33)), m); c.add(b); const f = visage(), k = Math.min(1, w * .9 / 1.12); f.g.scale.set(Math.max(.26, k), Math.max(.42, k), Math.max(.42, k)); f.g.position.set(0, H * .1, D / 2 + .005); f.dire('aie'); c.add(f.g); const p = [-1, 1].map(s => { const q = maille(pied(), m); q.position.set(s * Math.min(.3, Math.max(.08, w * .28)), -H / 2, D / 2 - .16); q.scale.setScalar(Math.min(1, .5 + w)); c.add(q); return q; }); o.add(c);
      return { m: o, c, f, p, u, w, b, mat: m, jeter() { o.traverse(q => q.geometry?.dispose()); m.dispose(); } };
    },
  };
}

/* ── La ligne du couteau : elle se remplit du cuisinier vers le tofu ; pleine, le couteau tombe ── */
const SV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const SF = `varying vec2 vUv; uniform float uF,uA,uT,uW,uK,uL; ${BRUIT}
void main(){ float x=abs(vUv.x-.5)*uX2, v=vUv.y, l=v*uL; vec3 rouge=vec3(1.,.045,.12); vec4 r=vec4(0.);
 if(uW>0.){ // annonce : un ruban corail bordé de crème, des tirets qui avancent, puis le remplissage
   float bout=smoothstep(0.,.35,l)*smoothstep(uL,uL-.35,l); float ruban=smoothstep(.17,.15,x), bord=smoothstep(.235,.215,x); float ti=smoothstep(.40,.44,abs(fract(l*.9-uT*1.6)-.5)*-1.+.72);
   float plein=smoothstep(uK+.012,uK-.004,v), tete=exp(-abs(v-uK)*uL*2.6)*step(.02,uK); float ombre=smoothstep(.85,.1,x)*.34;
   vec3 c=vec3(.22,.02,.06); float a=ombre; c=mix(c,vec3(1.,.93,.80),bord); a=mix(a,.92,bord); vec3 q=mix(mix(vec3(1.,.70,.58),vec3(1.,.36,.32),ti),rouge*1.45,plein); c=mix(c,q,ruban); a=mix(a,1.,ruban);
   c+=vec3(1.,.55,.3)*tete*ruban*1.6; r=vec4(c,a*bout*min(1.,uW*1.6)); }
 else { if(v>uF) discard; float b=(uF-v)*uL; float j=(bn(vec2(l*7.,uT*3.))-.5)*.09; float xx=abs((vUv.x-.5)*uX2+j); float co=smoothstep(.12,.02,xx), gl=exp(-xx*6.), tr=exp(-b*.5), he=exp(-b*2.2); vec3 c=mix(rouge*1.2,vec3(2.2,1.9,1.5),clamp(co*tr+he,0.,1.)); r=vec4(c,(co*(.35+tr*.65)+gl*tr*.7+he*gl*1.2)*uA); }
 gl_FragColor=r; }`.replaceAll('uX2', '1.8');
// la vague de coupe : un croissant de lumière qui file sur la planche
const CV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', CF = `varying vec2 vUv; uniform float uT; ${BRUIT} void main(){ vec2 p=vec2((vUv.x-.5)*2.,vUv.y); float h=1.-abs(p.x)*1.15; float bo=.16*(bn(vec2(p.x*4.,uT*13.))-.5); float w=.52*(1.-p.y)*(1.-.45*p.y)+.02; float d=abs(p.x+bo*p.y)-w; float a=smoothstep(.05,-.05,d)*smoothstep(1.,.72,p.y); float co=smoothstep(.0,-.24,d); vec3 c=mix(vec3(1.7,.16,.16),vec3(2.4,2.1,1.6),co); float g=exp(-max(d,0.)*6.)*.45*(1.-p.y); gl_FragColor=vec4(mix(vec3(1.6,.3,.2),c,a),max(a*.95,g)); }`;
export class Slash {
  constructor(S, x0, z0, x1, z1) {
    this.x0 = x0; this.z0 = z0; this.x1 = x1; this.z1 = z1; const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
    this.u = { uF: { value: 0 }, uA: { value: 1 }, uT: U.uT, uW: { value: .01 }, uK: { value: 0 }, uL: { value: l } };
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, l), new THREE.ShaderMaterial({ vertexShader: SV, fragmentShader: SF, transparent: true, depthWrite: false, uniforms: this.u }));
    this.m.rotation.order = 'YXZ'; this.m.rotation.set(-PI / 2, Math.atan2(-dx, -dz), 0); this.m.position.set((x0 + x1) / 2, .035, (z0 + z1) / 2); this.m.renderOrder = 3;
    this.b = new THREE.Mesh(new THREE.PlaneGeometry(.95, 1.9).translate(0, .95, 0), new THREE.ShaderMaterial({ vertexShader: CV, fragmentShader: CF, transparent: true, depthWrite: false, side: 2, uniforms: { uT: U.uT } })); this.b.visible = false; this.b.renderOrder = 4; S.add(this.m, this.b); this.S = S;
  }
  at(z) { return this.x0 + (this.x1 - this.x0) * (z - this.z0) / (this.z1 - this.z0); }
  // k : 0 quand la ligne apparaît, 1 quand le couteau tombe
  warn(k) { this.u.uW.value = Math.min(1, .35 + k * 4); this.u.uK.value = k; }
  go() { this.u.uW.value = 0; this.b.visible = true; }
  set(f, a) { this.u.uF.value = f; this.u.uA.value = a; const z = this.z0 + (this.z1 - this.z0) * Math.min(1, f); this.z = z; this.b.position.set(this.at(z), 0, z); this.b.visible = f < 1; this.b.scale.y = .85 + Math.random() * .3; }
  kill() { this.S.remove(this.m, this.b); this.m.geometry.dispose(); this.m.material.dispose(); this.b.geometry.dispose(); this.b.material.dispose(); }
}
