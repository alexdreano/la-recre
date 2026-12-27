// Scène de « Plouf » : ciel, eau, lumière et petites vies. Les rives sont dans rives.js, la grenouille dans perso.js.
import { THREE, U, BRUIT, PI, LONG, NB, PAS, FLEURS, rnd, C, V, toile, greffe, LISERE } from './formes.js';
import { troncon } from './rives.js';
import { nenuphar, matFeuille, lotus, champignon, tortue, libellule } from './flore.js';
import { frelon, carnivore, brochet } from './dangers.js';
export { creerGrenouille } from './perso.js';
export { THREE, PAS, FLEURS };

// l'horizon s'arrondit doucement (vue du jeu seulement, pas les ombres)
THREE.ShaderChunk.project_vertex += '\nif (projectionMatrix[2][3] < -.5) { mvPosition.y -= .0022 * mvPosition.z * mvPosition.z; gl_Position = projectionMatrix * mvPosition; }\n';
// une ambiance par couronne terminée : ciel haut, brume, eau profonde, eau claire, soleil, lumière du ciel, lumière du sol, forces, nuit, pluie, portée de la vue
const AMB = [
  ['#3f9fe8', '#ffe3b8', '#0b6b74', '#46c4ae', '#ffd49a', '#cfe4ff', '#a9c477', 3.2, 1.15, 0, 0, 122],
  ['#2583e0', '#cfeefb', '#075f96', '#3fc3dc', '#fff0cf', '#d8eeff', '#9fc781', 3.5, 1.2, 0, 0, 122],
  ['#6f79d6', '#ffb27a', '#3d4f96', '#f09a86', '#ffa95e', '#ffd2bd', '#c98f6a', 3.4, 1.05, 0, 0, 122],
  ['#4a3fa6', '#ff93a8', '#40307f', '#b57fdc', '#ff9f9a', '#cdbcff', '#b0789c', 2.7, 1.1, .3, 0, 122],
  ['#111a55', '#4452b0', '#0b1450', '#3566c9', '#b4c8ff', '#8c9dff', '#3c4a8a', 1.9, 1.25, 1, 0, 122],
  // les mares difficiles : orage, braise, brume, tempête ; elles reviennent ensuite à tour de rôle
  ['#3c5266', '#8fa6ad', '#123c46', '#3f8a8c', '#dfe8e0', '#a9bcc8', '#5f7a66', 1.7, 1.0, .1, 1, 70],
  ['#3a1230', '#ff6a3c', '#3a0f24', '#d8503f', '#ff8a4a', '#ff9a86', '#7a3038', 2.6, 1.0, .3, 0, 90],
  ['#2c6b6a', '#a9dcc0', '#0d4a48', '#63c7a2', '#e6ffd9', '#bfeedd', '#5f9a7c', 1.9, 1.1, .2, 0, 42],
  ['#1b1040', '#6a48ae', '#120d38', '#7a4fd0', '#c9a6ff', '#a08cff', '#4a3a80', 2.0, 1.25, .8, 1, 58],
].map(a => a.map(v => typeof v === 'string' ? C(v) : v));

export async function creerScene(root, leger = false) {
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; root.prepend(R.domElement);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(48, 1, .1, 900); S.fog = new THREE.Fog(0xffffff, 26, 122); const A = AMB[0].map(v => v.clone?.() ?? v); let but = 0;
  const hemi = new THREE.HemisphereLight(), sol = new THREE.DirectionalLight(); sol.castShadow = true; sol.shadow.mapSize.setScalar(leger ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -20, right: 20, top: 22, bottom: -16, near: 1, far: 70 }); sol.shadow.normalBias = .05; sol.shadow.bias = -.0004; sol.shadow.radius = 3.5; const face = new THREE.DirectionalLight(); S.add(hemi, sol, sol.target, face, face.target);
  U.uHaut.value = A[0]; U.uBas.value = A[1]; U.uProf.value = A[2]; U.uClair.value = A[3]; U.uSol.value = A[4]; U.uRonds.value.forEach(v => v.set(0, 0, -99));
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 uHaut,uBas,uSol,uProf,uAstre; uniform float uT,uNuit; ${BRUIT}
    void main(){ vec3 v=normalize(d); float y=v.y+.14, a=dot(v,uAstre), m=max(a,0.); vec3 c=mix(uBas,mix(uBas,uHaut,.6),smoothstep(.02,.2,y)); c=mix(c,uHaut,smoothstep(.16,.42,y)); c=mix(c,uHaut*uHaut*.9+uHaut*.1,smoothstep(.4,1.05,y));
      c+=uSol*(pow(m,7.)*.22+pow(m,60.)*.4)*(1.-uNuit*.55);
      if(uNuit>.01){ vec2 q=vec2(atan(v.x,-v.z)*60.,v.y*70.); float e=b1(floor(q)); vec2 f=fract(q)-.5; c+=step(.955,e)*smoothstep(.24,.0,length(f))*uNuit*smoothstep(.1,.35,y)*(.6+.4*sin(uT*2.+e*400.)); }
      c=mix(c,mix(uSol,vec3(1.),.6)*1.15,smoothstep(.9988,.9990,a));
      // nuages éclairés du côté du soleil
      vec2 p=v.xz/(max(y,0.)+.2)*vec2(.8,1.5)+uT*.006; float f=bf(p),k=smoothstep(.47,.72,f)*smoothstep(.07,.24,y),l=smoothstep(-.02,.17,f-bf(p+uAstre.xz*.2)); vec3 w=mix(mix(uHaut,uBas,.55)*.92,mix(uSol,vec3(1.),.55)*1.06,clamp(l*.8+pow(m,4.)*.5+.12,0.,1.)); c=mix(c,w,k*mix(.86,.3,uNuit));
      // trois lignes de montagnes, noyées dans la brume à leur pied
      float az=atan(v.x,-v.z); for(int i=0;i<3;i++){ float o=float(i); vec2 q=vec2(az*(2.2+o*1.5)+o*9.,o*5.); float t=.115-o*.03+(.15-o*.03)*(bf(q)-.45)+.014*bn(q*9.); vec3 g=mix(mix(uBas,uHaut,.5-o*.06),uProf*.55+vec3(.05,.1,.05),.12+o*.17); g+=uSol*.1*smoothstep(.35,.75,bn(q*vec2(6.,1.)+vec2(0.,y*24.))); float b=smoothstep(t-.15,t,y-.03); g=mix(uBas,g,.25+.75*b); c=mix(c,g,smoothstep(t+.003,t-.003,y-.03)); }
      c=mix(c,mix(uBas,uHaut,.1),smoothstep(.0,-.07,y-.03));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); ciel.frustumCulled = false; S.add(ciel);
  // l'eau : fond visible près des rives, reflet calculé du ciel et des arbres, éclats de soleil
  const me = greffe(new THREE.MeshStandardMaterial({ roughness: .55, envMapIntensity: .15 }), {
    entete: `uniform vec3 uRonds[10]; uniform vec4 uCoul[10];
      vec2 hh(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
      float maille(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),o=.5+.4*sin(uT*.8+6.28*hh(i+g)); float d=length(g+o-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
      float rivage(float x,float z){ return 7.4+sin((z-14.)/44.*12.56637+(x>0.?1.:3.))*.7; }
      float houle(vec2 p){ return bn(p*vec2(.9,.55)+vec2(uT*.25,uT*.5))+.5*bn(p*vec2(2.1,1.3)-vec2(uT*.4,-uT*.6))+.25*bn(p*4.3+uT*.7); }
      vec3 reflet(vec3 p,vec3 r){ float s=r.x<0.?-1.:1., D=(rivage(s,p.z)+1.8-s*p.x)/max(abs(r.x),.002), y=r.y*D, z=p.z+r.z*D, m=max(dot(r,uAstre),0.); vec3 ci=mix(uBas,uHaut,smoothstep(.04,.85,r.y)); ci+=uSol*(pow(m,8.)*.22); float H=1.6+5.4*bn(vec2(z*.17,s*7.))+1.1*bn(vec2(z*.8,s*3.)); vec3 ar=mix(vec3(.05,.2,.13),vec3(.36,.56,.2),clamp(y/H*.8+.35*(bn(vec2(z*1.5,y*1.8))-.4),0.,1.)); ar=mix(ar,vec3(.8,.42,.4),smoothstep(.62,.8,bn(vec2(z*.11+3.,s*11.)))*.5); ar*=mix(uSol*1.05,uHaut*.55,uNuit*.8); ar=mix(ar,uBas,smoothstep(14.,95.,D)); return mix(ci,ar,smoothstep(H+.6,H-.6,y)); }
      float on; float prof;\n`,
    couleur: `prof=rivage(vM.x,vM.z)-abs(vM.x); float lo=smoothstep(55.,8.,length(vM-cameraPosition)); on=0.; vec3 peint=vec3(0.); float pa=0.;
      for(int i=0;i<10;i++){ float t=uT-uRonds[i].z; if(t<3.){ float d=length(vM.xz-uRonds[i].xy), f=uCoul[i].w, k=1.-t/3., R=.8+t*(1.6+f*1.5); on+=(smoothstep(.22,.0,abs(d-R))+smoothstep(.15,.0,abs(d-R*.68))*.6+smoothstep(.1,.0,abs(d-R*.42))*.4)*k*k; float a=smoothstep(R,R-1.4,d)*smoothstep(0.,R,d+R*.35)*k*k*f*1.3; peint+=uCoul[i].rgb*a; pa+=a; } } pa=min(pa,1.);
      float gros=bf(vM.xz*.12+4.); vec3 fo=mix(uClair,uProf,smoothstep(.2,3.4,prof+gros*1.4)); fo=mix(fo,uProf*.62,smoothstep(3.,7.4,prof)*.75); fo=mix(fo,mix(uClair,vec3(.93,.8,.58),.6),smoothstep(1.1,-.1,prof)*.8);
      fo+=uClair*(1.-smoothstep(.0,.16,maille(vM.xz*.7+vec2(0.,uT*.3))))*(.03+.16*smoothstep(3.2,.3,prof))*lo; diffuseColor.rgb=mix(fo,peint/max(pa,.001)*mix(1.,.5,uNuit),pa*mix(.8,.6,uNuit));`,
    sortie: `vec2 pp=vM.xz; float e=.18, h0=houle(pp); vec3 N=normalize(vec3((h0-houle(pp+vec2(e,0.)))*.2+on*.05*sin(uT*9.+pp.x*4.),e*1.6,(h0-houle(pp+vec2(0.,e)))*.2)); vec3 vv=normalize(vM-cameraPosition), rr=reflect(vv,N); rr.y=abs(rr.y)+.02; rr=normalize(rr); float fr=.1+.9*pow(1.-max(-vv.y,0.),2.6);
      vec3 rf=reflet(vM,rr); outgoingLight=mix(outgoingLight,rf,clamp(fr*(1.-pa*.55),0.,.92)); float br=max(dot(rr,normalize(uAstre+vec3(0.,.12,0.))),0.); outgoingLight+=uSol*(pow(br,90.)*.7+pow(br,900.)*2.5)*mix(1.,.8,uNuit);
      float mousse=smoothstep(.34,.0,abs(prof-.12-.12*sin(uT*.9+vM.z*.8))+.12*bn(vM.xz*5.)); outgoingLight=mix(outgoingLight,mix(uSol,vec3(1.),.6)*mix(1.,.45,uNuit),mousse*.42+min(1.,on)*.3);` });
  { const f = me.onBeforeCompile; me.onBeforeCompile = s => { f(s); s.uniforms.uRonds = U.uRonds; s.uniforms.uCoul = U.uCoul; }; }
  const eau = new THREE.Mesh(new THREE.PlaneGeometry(24, 190, 6, 95).rotateX(-PI / 2), me); eau.receiveShadow = true; eau.position.y = -.03; eau.frustumCulled = false; S.add(eau);
  const bouts = Array.from({ length: NB }, (_, i) => { const m = troncon(i, leger); m.position.z = 14 - i * LONG; S.add(m); return m; });
  // lotus posés près des rives, qui s'allument le soir, et leurs petites feuilles
  const NL = 26, lum = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .5, emissive: '#ffb46a', emissiveIntensity: 0, envMapIntensity: .6 }), mfe = matFeuille(), gfe = nenuphar(), lants = new THREE.InstancedMesh(lotus('#ff8fb4', '#fff6f0'), lum, NL), lsoc = new THREE.InstancedMesh(nenuphar(30, 5), mfe[1], NL * 3), LP = Array.from({ length: NL }, (_, i) => ({ x: (i % 2 ? 1 : -1) * rnd(5.75, 6.5), z: -i * 176 / NL + 10 + rnd(-2, 2), a: rnd(0, 6), s: rnd(.8, 1.3) })); for (const m of [lants, lsoc]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; S.add(m); }
  // pétales le jour, lucioles la nuit
  const NP = 120, pet = new THREE.InstancedMesh(new THREE.CircleGeometry(.06, 10).scale(1, .62, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true }), NP), PP = Array.from({ length: NP }, () => ({ x: rnd(-12, 12), y: rnd(0, 9), z: rnd(-34, 8), a: rnd(0, 7), s: rnd(.6, 1.3) })); pet.frustumCulled = false; S.add(pet); const rose = C(0xffd3de), luc = C(0xfff3a0);
  const NG = 160, gou = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ roughness: .3 }), NG), GP = Array.from({ length: NG }, () => ({ t: 0 })); for (let i = 0; i < NG; i++) gou.setColorAt(i, luc); gou.frustumCulled = false; S.add(gou); let gi = 0; const o = new THREE.Object3D(), blanc = C('#ffffff');
  const geo = { feuille: gfe, champi: champignon() }, gf = FLEURS.map(f => lotus(f)), mp = greffe(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .45, clearcoat: .4, clearcoatRoughness: .3, side: THREE.DoubleSide, envMapIntensity: .7 }), { sortie: LISERE });
  const creer = { piege: carnivore(mp, gfe, mfe[1]), frelon: frelon(mp), brochet: brochet(mp) };
  // pluie des mares d'orage, avec un éclair de temps en temps
  const NQ = leger ? 130 : 280, plu = new THREE.InstancedMesh(new THREE.CylinderGeometry(.011, .011, .85, 3), new THREE.MeshBasicMaterial({ color: '#e4f4ff', transparent: true, depthWrite: false }), NQ), QP = Array.from({ length: NQ }, () => ({ x: rnd(-11, 11), y: rnd(0, 11), z: rnd(-26, 7), v: rnd(17, 24) })); plu.frustumCulled = false; S.add(plu); let flash = 0;
  // halo du soleil par-dessus le paysage, comme dans un objectif
  const eclat = new THREE.Sprite(new THREE.SpriteMaterial({ map: toile(256, 256, g => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, '#ffffff'); q.addColorStop(.12, '#ffffffa0'); q.addColorStop(.4, '#ffffff30'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }), transparent: true, depthTest: false, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); eclat.renderOrder = 9; eclat.scale.setScalar(150); S.add(eclat);
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(.62, 32).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x0d4f4a, transparent: true, opacity: .28, depthWrite: false })); ombre.renderOrder = 2; S.add(ombre);
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#ffffffee'); q.addColorStop(.22, '#ffffff88'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })(), gl = new THREE.SphereGeometry(.13, 18, 14);
  const rosé = new THREE.MeshStandardMaterial({ color: '#ff6f8f', roughness: .3 }), langue = new THREE.Mesh(new THREE.CylinderGeometry(.045, .055, 1, 12), rosé), bout = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), rosé); langue.visible = bout.visible = false; S.add(langue, bout);
  // carpes qui remontent la rivière avec la grenouille
  const NK = 9, kg = (() => { const s = new THREE.Shape(); s.moveTo(0, .75); s.bezierCurveTo(.3, .6, .3, .1, .08, -.5); s.lineTo(.3, -.95); s.quadraticCurveTo(0, -.75, -.3, -.95); s.lineTo(-.08, -.5); s.bezierCurveTo(-.3, .1, -.3, .6, 0, .75); const g = new THREE.ShapeGeometry(s, 14), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, .5 + p.getX(i) * 1.6, (p.getY(i) + .95) / 1.7); return g.rotateX(-PI / 2); })(), koi = new THREE.InstancedMesh(kg, new THREE.MeshBasicMaterial({ map: toile(128, 256, (g, W, H) => { const q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(.15, '#b9b9b9'); q.addColorStop(.5, '#fff'); q.addColorStop(.85, '#b9b9b9'); g.fillStyle = q; g.fillRect(0, 0, W, H); for (const [x, y, r] of [[60, 60, 26], [74, 120, 20], [54, 170, 16]]) { g.fillStyle = '#ff6a2c'; g.beginPath(); g.ellipse(x, y, r, r * 1.3, .4, 0, 7); g.fill(); } }), color: 0xffffff, transparent: true, opacity: .42, depthWrite: false }), NK), KP = Array.from({ length: NK }, (_, i) => ({ x: rnd(-4.5, 4.5), z: -i * 5, v: rnd(2.6, 4.4), a: rnd(0, 6), s: rnd(.6, 1.15) })); KP.forEach((_, i) => koi.setColorAt(i, C(['#ffffff', '#ffc27a', '#ffffff'][i % 3]))); koi.frustumCulled = false; koi.renderOrder = 1; S.add(koi);
  let T = 0, ri = 0; // ce qui sort du champ repasse de l'autre côté, en avançant comme en revenant au départ
  const boucle = (v, haut, tour) => v - tour * Math.ceil((v - haut) / tour);
  const envs = [], env = n => { if (envs[n]) return envs[n]; const garde = A.slice(0, 5).map(c => c.clone()), nu = U.uNuit.value, es = new THREE.Scene(), d = new THREE.Mesh(ciel.geometry, ciel.material), s = new THREE.Mesh(new THREE.CircleGeometry(400, 24), new THREE.MeshBasicMaterial({ color: AMB[n][3].clone().multiplyScalar(.7) })); s.rotation.x = -PI / 2; s.position.y = -8; es.add(d, s); for (let i = 0; i < 5; i++) A[i].copy(AMB[n][i]); U.uNuit.value = AMB[n][9]; const pm = new THREE.PMREMGenerator(R); envs[n] = pm.fromScene(es, .02, .1, 900).texture; pm.dispose(); garde.forEach((c, i) => A[i].copy(c)); U.uNuit.value = nu; return envs[n]; };
  const taille = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }; taille(); addEventListener('resize', taille);
  return {
    R, S, cam, ombre, U,
    ambiance(n, net) { but = n < AMB.length ? n : 5 + (n - 5) % (AMB.length - 5); S.environment = env(but); if (net) AMB[but].forEach((v, i) => v.isColor ? A[i].copy(v) : A[i] = v); },
    plateforme(type, r, rose) { if (type === 'piege') { const t = creer.piege(); t.scale.setScalar(r); S.add(t); return t; } if (type === 'barque') { const t = tortue(mp); t.scale.setScalar(r); S.add(t); return t; } const m = new THREE.Mesh(geo[type], type === 'feuille' ? mfe[rose ? 3 : Math.random() * 3 | 0] : mp); m.scale.set(r, type === 'feuille' ? 1.05 : r * .9, r); m.castShadow = m.receiveShadow = true; if (type === 'feuille') m.rotation.y = rnd(0, 6.3); S.add(m); return m; },
    fleur(i) { const m = new THREE.Mesh(gf[i], mp); m.castShadow = true; m.scale.setScalar(1.25); S.add(m); return m; },
    rond(x, z, coul, force = 0) { ri = (ri + 1) % 10; U.uRonds.value[ri].set(x, z, T); const q = C(coul || '#ffffff'); U.uCoul.value[ri].set(q.r, q.g, q.b, force); },
    luciole(coul) { const m = new THREE.Group(), b = new THREE.Mesh(gl, new THREE.MeshBasicMaterial({ color: C(coul).lerp(blanc, .55) })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: coul, transparent: true, depthWrite: false, fog: false })); h.scale.setScalar(1.25); m.add(b, h); m.halo = h; S.add(m); return m; },
    danger(type) { const m = creer[type](); S.add(m); return m; },
    eclair() { flash = 1; }, get pluie() { return A[10]; },
    libellule() { const m = libellule(); S.add(m); return m; },
    langue(de, a, k) { langue.visible = bout.visible = k > 0; if (!langue.visible) return; o.position.copy(de).lerp(a, k); bout.position.copy(o.position); langue.position.copy(de).add(o.position).multiplyScalar(.5); langue.scale.set(1, Math.max(.01, de.distanceTo(o.position)), 1); langue.quaternion.setFromUnitVectors(V(0, 1, 0), o.position.sub(de).normalize()); },
    gouttes(x, y, z, n, f = 1, coul) { for (let i = 0; i < n; i++) { gi = (gi + 1) % NG; const a = rnd(0, 7), v = rnd(.6, 2.4) * f; Object.assign(GP[gi], { x, y, z, vx: Math.cos(a) * v, vy: rnd(2, 5) * f, vz: Math.sin(a) * v, t: rnd(.5, .95), s: rnd(.04, .1) }); gou.setColorAt(gi, coul ? C(coul) : blanc); } gou.instanceColor.needsUpdate = true; },
    tick(dt, x, z) {
      T += dt; U.uT.value = T; const k = 1 - Math.exp(-dt * 1.1); AMB[but].forEach((v, i) => v.isColor ? A[i].lerp(v, k) : A[i] += (v - A[i]) * k); U.uNuit.value = A[9]; S.fog.color.copy(A[1]).lerp(A[0], .1); sol.color.copy(A[4]); sol.intensity = A[7] * 1.25; face.color.copy(A[5]).lerp(A[4], .5); face.intensity = A[7] * .34; S.environmentIntensity = .75 - A[9] * .2; hemi.color.copy(A[5]); hemi.groundColor.copy(A[6]); flash = Math.max(0, flash - dt * 2.2); hemi.intensity = A[8] * 1.05 * (1 + flash * 1.1); S.fog.far = A[11]; S.fog.near = A[11] * .213; lum.emissiveIntensity = A[9] * .45; eclat.position.copy(cam.position).addScaledVector(U.uAstre.value, 200); eclat.material.color.copy(A[4]); eclat.material.opacity = .3 - A[9] * .12;
      ciel.position.copy(cam.position); eau.position.z = Math.round(z / 2) * 2 - 76; sol.target.position.set(0, 0, z - 5); sol.position.set(-15, 17, z - 12); face.position.set(4, 9, z + 14); face.target.position.set(0, 0, z - 4); face.target.updateMatrixWorld(); for (const b of bouts) { b.position.z = boucle(b.position.z, z + 14 + LONG, NB * LONG); const pres = b.position.z > z - 34; for (const m of b.ombres) m.castShadow = pres; }
      LP.forEach((l, i) => { l.z = boucle(l.z, z + 12, 176); const y = Math.sin(T * 1.4 + l.a) * .02; o.position.set(l.x, .13 + y, l.z); o.rotation.set(Math.sin(T + l.a) * .05, l.a, Math.cos(T * 1.2 + l.a) * .05); o.scale.setScalar(l.s); o.updateMatrix(); lants.setMatrixAt(i, o.matrix); for (let k = 0; k < 3; k++) { const w = l.a + k * 2.2, r = k ? .7 : 0; o.position.set(l.x + Math.cos(w) * r, -.05 + y, l.z + Math.sin(w) * r * 1.3); o.rotation.set(0, w * 2, 0); o.scale.setScalar(l.s * (k ? .4 : .55)); o.updateMatrix(); lsoc.setMatrixAt(i * 3 + k, o.matrix); } }); lants.instanceMatrix.needsUpdate = lsoc.instanceMatrix.needsUpdate = true;
      pet.material.color.copy(rose).lerp(luc, A[9]); PP.forEach((p, i) => { p.a += dt; p.y -= dt * p.s * .7 * (1 - A[9]); p.x += (Math.sin(p.a) * .5 + .25 * (1 - A[9])) * dt; if (p.y < 0) p.y = 9; if (p.x > 12) p.x = -12; p.z = boucle(p.z, z + 9, 42); o.position.set(p.x, p.y, p.z); o.rotation.set(p.a * 1.6, p.a, p.a * .4); o.scale.setScalar(p.s * (1 - A[9] * .45 + A[9] * .35 * Math.sin(p.a * 3))); o.updateMatrix(); pet.setMatrixAt(i, o.matrix); }); pet.instanceMatrix.needsUpdate = true;
      KP.forEach((p, i) => { p.a += dt; p.z -= p.v * dt; const w = Math.sin(p.a * .8) * .5; p.x += Math.max(-4.6, Math.min(4.6, p.x - Math.sin(w) * p.v * dt)) - p.x; if (p.z > z + 9) p.z = z - rnd(30, 44); if (p.z < z - 48) p.z = z + 8; o.position.set(p.x, .03, p.z); o.rotation.set(0, w + Math.sin(p.a * 7) * .13, 0); o.scale.set(p.s * (1 + Math.sin(p.a * 7) * .06), 1, p.s); o.updateMatrix(); koi.setMatrixAt(i, o.matrix); }); koi.instanceMatrix.needsUpdate = true; mp.emissive.copy(A[3]).multiplyScalar(A[9] * .3);
      plu.visible = A[10] > .02; if (plu.visible) { plu.material.opacity = A[10] * .38; QP.forEach((p, i) => { p.y -= p.v * dt; if (p.y < 0) { p.y += 11; p.x = rnd(-11, 11); } p.z = boucle(p.z, z + 7, 33); o.position.set(p.x + p.y * .12, p.y, p.z); o.rotation.set(0, 0, -.12); o.scale.setScalar(1); o.updateMatrix(); plu.setMatrixAt(i, o.matrix); }); plu.instanceMatrix.needsUpdate = true; }
      GP.forEach((p, i) => { if (p.t > 0) { p.t -= dt; p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; o.position.set(p.x, p.y, p.z); o.scale.setScalar(p.s * Math.min(1, p.t * 5)); } else o.scale.setScalar(0); o.updateMatrix(); gou.setMatrixAt(i, o.matrix); }); gou.instanceMatrix.needsUpdate = true;
    },
    destroy() { removeEventListener('resize', taille); R.dispose(); R.forceContextLoss(); R.domElement.remove(); },
  };
}
