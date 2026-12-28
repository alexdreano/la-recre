// Le lac au bord duquel pousse la glycine : ciel, montagnes, eau qui reflète tout, lotus et canard.
import { brancherBruit } from '../../commun/rendu/bruit.js';
import { auFond } from '../../commun/rendu/ciel.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { THREE, U, BRUIT, PI, FLEURS, rnd, C, V, peint, pose, greffe, fourrure, LISERE } from './formes.js';
import { creerImage } from './image.js';
import { EAU, nenuphar, matFeuille, lotus, rives, glycine, poteau, guirlandes, lampion } from './flore.js';
export { THREE, EAU };

// un ciel par niveau : haut, milieu, horizon, montagnes, soleil, eau, lumière du ciel, lumière du sol, force soleil, force ciel, nuit, soleil x et y
const AMB = [
  ['#2272ee', '#6bb4ff', '#ffcfc8', '#5f79d0', '#ffe2b0', '#1c7fb8', '#cfe0ff', '#d59ad0', 3.7, 1.05, 0, .085, .105],
  ['#1f6be6', '#62b4ff', '#ffe9a8', '#4c74cc', '#ffedb0', '#1478bc', '#cfe4ff', '#b7b27a', 3.9, 1.05, 0, -.06, .085],
  ['#4a35b0', '#f0709a', '#ffb765', '#5a409c', '#ffa35c', '#54409c', '#ffc0cc', '#a4559a', 3.5, .95, .3, .03, .055],
  ['#0b1048', '#2a2a96', '#8a68d8', '#241f70', '#b9ccff', '#131b66', '#8794ff', '#5c3aa8', 1.7, 1.25, 1, -.075, .15],
  ['#0b1656', '#16508c', '#5cc8b4', '#143a70', '#c4ffe8', '#0b4a70', '#86d8f0', '#3f6a9a', 1.7, 1.25, .9, .07, .14],
].map(a => a.map(v => typeof v === 'string' ? C(v) : v));

export function creerDecor(root, leger = false) {
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); brancherBruit(R); R.setPixelRatio(Math.min(devicePixelRatio, 1.5)); const img = creerImage(R, leger), dessus = new THREE.Scene(); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.04; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; root.prepend(R.domElement);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 700); S.fog = new THREE.Fog(0xffffff, 48, 215); const A = AMB[0].map(v => v.clone?.() ?? v), uMont = { value: A[3] }, uEau = { value: A[5] }, uAur = { value: 0 }; let but = 0;
  U.uHaut.value = A[0]; U.uBas.value = A[2]; U.uProf.value = A[5]; U.uClair.value = A[1]; U.uSol.value = A[4]; U.uRonds.value.forEach(v => v.set(0, 0, -99));
  const hemi = new THREE.HemisphereLight(), sol = new THREE.DirectionalLight(), face = new THREE.DirectionalLight(); sol.position.set(-13, 20, 13); sol.target.position.set(0, 2, -6); sol.castShadow = true; sol.shadow.mapSize.setScalar(leger ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -24, right: 24, top: 20, bottom: -18, near: 1, far: 70 }); sol.shadow.normalBias = .06; sol.shadow.bias = -.0005; sol.shadow.radius = 4; face.position.set(6, 5, 22); S.add(hemi, sol, sol.target, face);

  /* ── Ciel : dégradé, soleil doux, nuages, trois lignes de montagnes noyées de brume ── */
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, uMont, uAur }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 uHaut,uBas,uClair,uSol,uMont,uAstre;uniform float uT,uNuit,uAur;${BRUIT}
    void main(){vec3 v=normalize(d);vec2 p=vec2(v.x,v.y)/max(.05,abs(v.z));vec3 c=mix(uBas,uClair,smoothstep(.0,.15,p.y));c=mix(c,uHaut,smoothstep(.11,.36,p.y));c=mix(c,uHaut*.82,smoothstep(.36,.9,p.y));
      vec2 s=uAstre.xy/abs(uAstre.z);float r=length(p-s);c+=uSol*(.42*exp(-r*11.)+.16*exp(-r*3.6))*(1.-uNuit*.45);
      if(uNuit>.02){vec2 g=p*62.;float e=b1(floor(g));vec2 f=fract(g)-.5+vec2(b1(floor(g)+3.),b1(floor(g)+7.))*.5-.25;c+=step(.87,e)*smoothstep(.12,.0,length(f))*uNuit*smoothstep(.04,.14,p.y)*(.55+.45*sin(uT*1.6+e*90.));}
      c=mix(c,mix(uSol,vec3(1.),.45)*1.1,1.-smoothstep(.0275,.0288,r));
      if(uAur>.01){for(int i=0;i<2;i++){float o=float(i),w=.17+o*.05+.03*sin(p.x*7.+uT*.13+o*2.)+.03*bn(vec2(p.x*9.+uT*.1,o*4.));float y=p.y-w;float k=exp(-max(y,0.)*17.)*smoothstep(-.012,.01,y)*(.5+.5*bn(vec2(p.x*46.+uT*.35,o)));c+=uAur*k*mix(vec3(.25,.95,.6),vec3(.62,.4,1.),smoothstep(.0,.13,y))*.62;}}
      // nuages étirés, éclairés par en dessous
      vec2 q=vec2(p.x*3.4+uT*.004,p.y*12.);if(p.y>.05){float pli=bf(q*.7)*.8,n=bf(q+pli),k=smoothstep(.47,.74,n)*smoothstep(.05,.13,p.y)*(1.-smoothstep(.3,.6,p.y)*.6);if(k>0.){float n2=bf(q+vec2(.0,.28)+pli);vec3 w=mix(mix(uClair,uHaut,.3),mix(uSol,vec3(1.),.62),clamp((n-n2)*4.+.55,0.,1.));c=mix(c,w,k*mix(.82,.3,uNuit)*(1.-.7*(1.-smoothstep(.02,.06,r))));}}
      if(p.y<.12) for(int i=0;i<3;i++){float o=float(i),x=p.x*(5.5+o*3.)+o*11.;float t=.066-o*.017+(.075-o*.017)*(bf(vec2(x,o*5.))-.42)+.004*bn(vec2(x*9.,o));float m=smoothstep(t+.0012,t-.0012,p.y);vec3 g=mix(uBas,uMont,.38+o*.19);g+=uSol*.10*smoothstep(.4,.8,bn(vec2(x*5.+p.y*60.,p.y*34.)))*(1.-uNuit*.6);g=mix(uBas,g,.3+.7*smoothstep(-.012,t,p.y));c=mix(c,g,m);}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); ciel.frustumCulled = false; auFond(ciel); S.add(ciel);

  /* ── L'eau : un vrai miroir, ridé par le vent et par ce qui tombe dedans ── */
  const eau = new Reflector(new THREE.PlaneGeometry(320, 180), { textureWidth: leger ? 512 : 768, textureHeight: leger ? 512 : 768, clipBias: .003, multisample: 0, shader: { name: 'Eau', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
    vertexShader: 'uniform mat4 textureMatrix;varying vec4 vU;varying vec3 vM;void main(){vU=textureMatrix*vec4(position,1.);vM=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 color;uniform sampler2D tDiffuse;uniform vec3 uEau,uBas,uClair,uSol;uniform float uT,uNuit;uniform vec3 uRonds[10];uniform vec4 uCoul[10];varying vec4 vU;varying vec3 vM;${BRUIT}
      float houle(vec2 p){return bn(p*vec2(.55,1.5)+vec2(uT*.22,uT*.34))+.5*bn(p*vec2(1.5,3.6)-vec2(uT*.3,-uT*.42));}
      void main(){vec2 p=vM.xz;vec3 vv=cameraPosition-vM;float D=length(vv);vv/=D;float h=houle(p);vec2 g=vec2(h-houle(p+vec2(.12,0.)),h-houle(p+vec2(0.,.12)));float on=0.;vec3 te=vec3(0.);
        for(int i=0;i<10;i++){float t=uT-uRonds[i].z;if(t<2.6){float d=length((p-uRonds[i].xy)*vec2(1.,1.15)),f=uCoul[i].w,k=1.-t/2.6,R=.25+t*(1.15+f*.5);float a=(smoothstep(.13,.0,abs(d-R))+.6*smoothstep(.1,.0,abs(d-R*.6)))*k*k;on+=a*f;te+=uCoul[i].rgb*a*f;}}
        g+=on*.05;vec4 u=vU;u.xy+=g*vec2(.13,.42)*u.w*min(1.,26./D);vec3 re=texture2DProj(tDiffuse,u).rgb;float fr=.42+.58*pow(1.-max(vv.y,0.),3.2);
        vec3 fo=mix(uEau,uClair*uEau*1.5,.35+.4*bn(p*.25));vec3 c=mix(fo,re*mix(vec3(.96,.98,1.),uEau+.55,.22),fr);c+=uSol*smoothstep(.5,1.,h*.67)*.05*(1.-uNuit*.6);c=mix(c,mix(vec3(1.),uSol,.4),min(.75,on*.42))+te*.16;
        c=mix(c,uBas,smoothstep(60.,130.,D)*.35);gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` } });
  Object.assign(eau.material.uniforms, { uEau, uBas: U.uBas, uClair: U.uClair, uSol: U.uSol, uT: U.uT, uNuit: U.uNuit, uRonds: U.uRonds, uCoul: U.uCoul }); eau.rotation.x = -PI / 2; eau.position.set(0, EAU, -45); S.add(eau);
  // le reflet se refait une image sur deux, sans les poils ni les herbes : les rides cachent la différence
  const reflet = eau.onBeforeRender, fins = []; let pair = 0; eau.onBeforeRender = (...a) => { if (pair++ % 2) return; for (const m of fins) m.visible = false; reflet.apply(eau, a); for (const m of fins) m.visible = true; };

  /* ── Rives, arche, nénuphars ── */
  S.add(rives(leger)); const arche = glycine(leger), poteaux = [-1, 1].map(s => { const m = poteau(s); m.choc = 0; arche.add(m); return m; }); S.add(arche); const ampoules = guirlandes(arche, leger), lampes = [[-7.9, 1.9, 1, '#ffb45c'], [8.3, .9, 1.1, '#ff8fa8'], [-8.9, -5, 1.1, '#ff9ed0'], [6.9, -6.5, 1.1, '#ffc25c'], [-2.2, -16, 1.3, '#ffb45c'], [3.8, -24, 1.4, '#ff9ed0']].map(([x, z, k, c]) => { const l = lampion(c); l.position.set(x, EAU, z); l.scale.setScalar(k); S.add(l); return l; });
  const mf = matFeuille(), gf = nenuphar(), petal = greffe(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .45, clearcoat: .3, clearcoatRoughness: .4, side: THREE.DoubleSide, envMapIntensity: .7, emissive: '#ff9fc0', emissiveIntensity: 0 }), { sortie: LISERE }), flot = [];
  const pose1 = (g, m, x, y, z, s, a, sy = s) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.y = a; q.scale.set(s, sy, s); q.castShadow = q.receiveShadow = true; S.add(q); flot.push({ q, y, a: rnd(0, 6) }); return q; };
  for (const [x, z, s, a] of [[-5.9, 1.8, 1.05, .4], [-7.4, .3, .8, 2.2], [-6.9, 3.3, .7, 4], [5.9, 1.4, 1.1, 5.4], [7.3, 2.8, .85, 1.2], [4.3, 3.6, .75, 2.6], [2.9, 1.2, .62, 3.9], [7.9, -.6, .7, .9], [-1.9, 3.9, .6, 1.7], [-4.2, 5.8, 1, 3], [1.6, 6.4, .8, .2], [4.6, 8.2, 1.15, 4.6], [-1.4, 9.6, .95, 5.2], [-4.9, 11.2, 1.2, 1], [3.1, 12.6, 1, 2.1], [-6.6, -6, .8, 2], [6.4, -9, .9, 4], [-3.4, -13, .8, 1], [2.6, -19, 1, 3]]) pose1(gf, mf[Math.random() * 3 | 0], x, EAU - .04, z, s, a, .7);
  const L2 = [lotus('#ff8fb8', '#fff4f6'), lotus('#c79bff', '#fbf4ff'), lotus('#ffffff', '#fffdf6')]; for (const [x, z, s, i] of [[-6.1, 1.7, .95, 0], [6.1, 1.5, 1.05, 1], [4.4, 3.5, .7, 2], [-4.3, 5.7, .85, 2], [4.7, 8, 1, 0], [-1.3, 9.6, .8, 1], [-7.4, .3, .65, 1], [7.4, 2.7, .7, 0], [-6.6, -6, .8, 0]]) pose1(L2[i], petal, x, EAU + .02, z, s, rnd(0, 6));
  // le lotus du milieu tient la bulle à lancer
  const coeur = new THREE.Group(); S.add(coeur); { const f = new THREE.Mesh(gf, mf[0]); f.scale.set(1.5, .9, 1.5); f.position.y = EAU - .03; f.rotation.y = 2.6; f.receiveShadow = true; S.add(f); const l = new THREE.Mesh(lotus('#ff86b0', '#fff6f4', 11), petal); l.scale.set(2.15, 1.75, 2.15); l.position.y = -.92; l.rotation.y = .14; coeur.add(l); coeur.f = f; }

  /* ── Le canard, qui porte la bulle suivante sur la tête ── */
  const peaux = [], canard = new THREE.Group(), tete = new THREE.Group(); S.add(canard); { const sat = (c, r = .55) => greffe(new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: .25, clearcoatRoughness: .5, envMapIntensity: .6 }), { sortie: LISERE }), j = sat('#ffc93a'), ail = sat('#ffc53f'), o = sat('#ff7a2e', .4), n = new THREE.MeshPhysicalMaterial({ color: '#20122c', roughness: .15, clearcoat: 1, envMapIntensity: .45 }), M = (g, m, x, y, z, p) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.receiveShadow = true; p.add(q); return q; };
    const c = new THREE.SphereGeometry(1, 48, 36), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), t = Math.max(0, -x - .3); p.setXYZ(i, x * 1.02, y * .74 + t * t * 1.35, p.getZ(i) * .82 * (1 - t * .6)); } c.computeVertexNormals(); const duvet = { long: .13, dens: 27, peigne: [-.35, -.35, 0] }; fourrure(M(c, j, 0, 0, 0, canard), duvet); for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(.5, 30, 22), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const t = Math.max(0, -a.getX(i)); a.setY(i, a.getY(i) + t * t * .5); } g.computeVertexNormals(); const w = M(g, ail, -.2, .1, s * .7, canard); fourrure(w, { ...duvet, teinte: '#ffb92e' }); w.scale.set(1.2, .68, .34); w.rotation.set(s * -.18, s * .14, .12); }
    tete.position.set(.4, .98, 0); canard.add(tete); { const h = M(new THREE.SphereGeometry(.65, 40, 30), j, 0, 0, 0, tete); h.scale.set(1, .96, 1); fourrure(h, { long: .1, dens: 34, peigne: [-.3, .1, 0], grain: (x, y, z) => { const o = Math.hypot(x - .43, y - .13, Math.abs(z) - .4), b = Math.hypot(x - .63, y + .12, z * .8); return Math.min(1, Math.max(0, (o - .2) * 9)) * Math.min(1, Math.max(0, (b - .3) * 7)); } }); } const bec = (y, h, r) => { const b = M(new THREE.SphereGeometry(.27, 28, 20), o, .63, y, 0, tete); b.scale.set(1.05, h, 1.1); b.rotation.z = r; return b; }; tete.haut = bec(-.07, .36, .14); tete.bas = bec(-.17, .24, -.1);
    tete.yeux = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(.43, .13, s * .4); e.rotation.y = -s * .76; tete.add(e); M(new THREE.SphereGeometry(.15, 24, 18), n, 0, 0, 0, e).scale.set(.55, 1.2, 1); M(new THREE.SphereGeometry(.05, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff' }), .07, .07, .04, e); return e; }); for (const s of [-1, 1]) M(new THREE.SphereGeometry(.13, 18, 14), new THREE.MeshStandardMaterial({ color: '#ffa07a', roughness: .9 }), .39, -.13, s * .46, tete).scale.set(.4, .62, .95); canard.scale.setScalar(.88); canard.traverse(o => { const m = o.material; if (m?.emissive && m !== n) { m.emissive.copy(m.color); peaux.push(m); } }); }

  /* ── Pétales au vent, lucioles la nuit ── */
  const NP = leger ? 60 : 110, pet = new THREE.InstancedMesh(new THREE.CircleGeometry(.075, 12).scale(1, .62, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false }), NP), PP = Array.from({ length: NP }, () => ({ x: rnd(-15, 15), y: rnd(-1, 15), z: rnd(-14, 4), a: rnd(0, 7), s: rnd(.6, 1.3) })), rose = C('#ffd0e2'), luc = C('#fff0a0'), O = new THREE.Object3D(); pet.frustumCulled = false; S.add(pet); S.traverse(o => { if (o.userData.poil || o.userData.fin) fins.push(o); });
  const envs = [], env = n => { if (envs[n]) return envs[n]; const garde = [0, 1, 2, 3, 4].map(i => A[i].clone()), nu = U.uNuit.value, as = U.uAstre.value.clone(), e = new THREE.Scene(), b = new THREE.Mesh(new THREE.CircleGeometry(300, 24), new THREE.MeshBasicMaterial({ color: AMB[n][5].clone().lerp(AMB[n][2], .4) })); b.rotation.x = -PI / 2; b.position.y = -8; e.add(new THREE.Mesh(ciel.geometry, ciel.material), b); for (let i = 0; i < 5; i++) A[i].copy(AMB[n][i]); U.uNuit.value = 0; const p = new THREE.PMREMGenerator(R); envs[n] = p.fromScene(e, .03, .1, 900).texture; p.dispose(); garde.forEach((c, i) => A[i].copy(c)); U.uNuit.value = nu; U.uAstre.value.copy(as); return envs[n]; };
  const lumiere = () => { U.uNuit.value = A[10]; U.uAstre.value.set(A[11], A[12], -1).normalize(); S.fog.color.copy(A[2]).lerp(A[1], .25); sol.color.copy(A[4]); sol.intensity = A[8]; face.color.copy(A[6]).lerp(A[4], .5); face.intensity = A[8] * .3; hemi.color.copy(A[6]); hemi.groundColor.copy(A[7]); hemi.intensity = A[9]; S.environmentIntensity = .7 - A[10] * .2; petal.emissiveIntensity = A[10] * .3; for (const m of peaux) m.emissiveIntensity = .05 + A[10] * .24; ampoules.material.color.setScalar(1.15 + A[10] * 1.5); for (const l of lampes) l.lueur.color.copy(l.teinte).multiplyScalar(1 + A[10] * 1.5); pet.material.color.copy(rose).lerp(luc, A[10]); };
  const taille = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; R.setSize(w, h, false); const q = R.getDrawingBufferSize(new THREE.Vector2()); img.taille(q.x, q.y); cam.aspect = w / h; cam.updateProjectionMatrix(); }; taille(); addEventListener('resize', taille); const dpr0 = R.getPixelRatio();
  R.shadowMap.autoUpdate = false; let ri = 0, T = 0; const q = C('#fff');
  return { S, R, cam, canard, tete, coeur, poteaux, arche, eau, dessus, taille, affiner(k) { R.setPixelRatio(dpr0 * k); taille(); }, get nuit() { return A[10]; },
    rendre() { img.rendre(S, cam, cam.position.z, { net: 7, flou: 2.6, eclat: .62 + A[10] * .3, sat: 1.14 }); R.autoClear = false; R.render(dessus, cam); R.autoClear = true; },
    hauteur(y) { arche.position.y = y; R.shadowMap.needsUpdate = true; },
    ambiance(n, net) { but = n % AMB.length; S.environment = env(but); if (net) { AMB[but].forEach((v, i) => v.isColor ? A[i].copy(v) : A[i] = v); uAur.value = but === 4 ? 1 : 0; lumiere(); } },
    rond(x, z, c, f = 1) { ri = (ri + 1) % 10; U.uRonds.value[ri].set(x, z, T); q.set(c); U.uCoul.value[ri].set(q.r, q.g, q.b, f); },
    tick(dt, t) { T = t; U.uT.value = t; const k = 1 - Math.exp(-dt * 1.1); AMB[but].forEach((v, i) => v.isColor ? A[i].lerp(v, k) : A[i] += (v - A[i]) * k); uAur.value += ((but === 4 ? 1 : 0) - uAur.value) * k; lumiere();
      for (const m of poteaux) { m.choc = Math.max(0, m.choc - dt * 3); m.rotation.z = Math.sin(m.choc * 24) * m.choc * .004; m.material.emissiveIntensity = m.choc * .5; }
      lampes.forEach((l, i) => { l.position.y = EAU + Math.sin(t * 1.1 + i * 2) * .03; l.rotation.z = Math.sin(t * .8 + i) * .03; }); for (const f of flot) { f.q.position.y = f.y + Math.sin(t * 1.2 + f.a) * .018; f.q.rotation.x = Math.sin(t * .9 + f.a) * .025; }
      PP.forEach((p, i) => { p.a += dt; p.y -= dt * p.s * .55 * (1 - A[10] * .95); p.x += (Math.sin(p.a) * .35 + .3 * (1 - A[10])) * dt; if (p.y < EAU) p.y = 14; if (p.x > 15) p.x = -15; O.position.set(p.x, p.y, p.z); O.rotation.set(p.a * 1.5, p.a, p.a * .4); O.scale.setScalar(p.s * (1 - A[10] * .4 + A[10] * .4 * Math.sin(p.a * 2.4))); O.updateMatrix(); pet.setMatrixAt(i, O.matrix); }); pet.instanceMatrix.needsUpdate = true; },
    detruire() { removeEventListener('resize', taille); eau.dispose(); img.destroy(); S.traverse(o => { o.geometry?.dispose(); }); R.dispose(); R.forceContextLoss(); R.domElement.remove(); } };
}
