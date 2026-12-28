// Le rendu de « Zou » : ciel, mer, soleil et heures du jour.
import { auFond } from '../../commun/rendu/ciel.js';
import { THREE, U, BRUIT, AIR, PI, MER, C, V, peinture, ombreSouple, planche, lueur, borne, rnd } from './formes.js';
import '../../commun/rendu/lumieres.js';

// une heure par étape : maison, village, mer, puis le soir, la nuit et l'aube
//        haut, horizon, soleil, eau profonde, eau claire, ciel et sol diffus, forces, nuit, azimut, hauteur
const HEURES = [
  ['#2f97ea', '#d4f0f6', '#ffdcae', '#0b69a0', '#4fd6cf', '#cfe6ff', '#e8c9a4', 3.7, 1.5, 0, 62, 31],
  ['#1c84e6', '#c4edf8', '#ffedcc', '#0a66a4', '#4cdcd2', '#d2eaff', '#d8c39c', 3.7, 1.45, 0, 44, 40],
  ['#4a86dc', '#ffcfae', '#ffb26a', '#12649c', '#54d2c8', '#e0d8f4', '#e0b08c', 3.7, 1.35, 0, 30, 15],
  ['#5546b4', '#ff9d92', '#ff9a66', '#3a3f92', '#8f8fe0', '#c9b4f2', '#c08a80', 3.1, 1.25, .62, 58, 17],
  ['#0f1a62', '#4a62c4', '#a9c2ff', '#0a1c5c', '#2f7fc8', '#7f95f2', '#4a5290', 1.7, 1.35, 1, 40, 34],
  ['#3c4cb0', '#ffb4c0', '#ffc2a4', '#2a4a98', '#7fc0e0', '#ccc4fa', '#c49aa4', 2.6, 1.3, .3, 26, 11],
].map(a => a.map(v => typeof v === 'string' ? C(v) : v));
const astre = (az, el, v = V()) => v.set(Math.sin(az * PI / 180) * Math.cos(el * PI / 180), Math.sin(el * PI / 180), -Math.cos(az * PI / 180) * Math.cos(el * PI / 180));

export function creerScene(root, leger) {
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio, leger ? 1.75 : 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; root.prepend(R.domElement);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .15, 1500), A = HEURES[0].map(v => v.clone?.() ?? v); let but = 0, T = 0;
  const hemi = new THREE.HemisphereLight(), sol = new THREE.DirectionalLight(); sol.castShadow = true; sol.shadow.mapSize.setScalar(leger ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 210 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .06; sol.shadow.radius = leger ? 2.5 : 4; S.add(hemi, sol, sol.target);
  U.uHaut.value = A[0]; U.uBas.value = A[1]; U.uSol.value = A[2]; U.uProf.value = A[3]; U.uClair.value = A[4];

  const ciel = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U, uMonts: { value: 1 } }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform float uMonts; ${BRUIT}${AIR}
    void main(){ vec3 v=normalize(d); float a=dot(v,uAstre), m=max(a,0.), y=v.y; vec3 c=air(vec3(v.x,max(y,0.),v.z)); c=mix(c,uHaut*.82,smoothstep(.45,1.,y)*.6);
      if(uNuit>.02){ vec2 q=vec2(atan(v.x,-v.z)*46.,asin(y)*46.); float e=b1(floor(q)); vec2 f=fract(q)-.5; c+=step(.9,e)*smoothstep(.2,.0,length(f))*uNuit*smoothstep(.06,.3,y)*(.55+.45*sin(uT*1.6+e*400.)); }
      c+=uSol*(pow(m,220.)*.9)*(1.-uNuit*.5); c=mix(c,mix(uSol,vec3(1.),.7)*1.2,smoothstep(.9986,.9990,a));
      // nuages peints, éclairés du côté du soleil
      vec2 p=v.xz/(max(y,0.)+.16)*vec2(1.,1.3)*.9+uT*.004; if(y>.03){ float f=bf(p), k=smoothstep(.5,.7,f)*smoothstep(.03,.2,y); if(k>0.){ float l=smoothstep(-.02,.15,f-bf(p+uAstre.xz*.22)); vec3 w=mix(mix(uHaut,uBas,.72)*.94,mix(uSol,vec3(1.),.62)*1.05,clamp(l*.85+pow(m,4.)*.4+.14,0.,1.)); c=mix(c,w,k*mix(.88,.32,uNuit)); } }
      // côtes lointaines, fondues dans l'air
      float az=atan(v.x,-v.z); if(y<.165*uMonts) for(int i=0;i<3;i++){ float o=float(i); vec2 q=vec2(az*(2.4+o*1.6)+o*9.,o*5.+3.); float t=(.105-o*.034)*uMonts*(.35+1.1*bf(q))+.006*bn(q*11.)*uMonts-.004; vec3 g=mix(air(vec3(v.x,.02,v.z)),mix(uHaut,uProf,.45),.2+o*.15); c=mix(c,g,smoothstep(t+.002,t-.002,y)*min(1.,uMonts*2.5)); }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); ciel.frustumCulled = false; auFond(ciel); S.add(ciel);

  // la mer : lagons autour des îlots, reflets du ciel, chemin de soleil, écume
  const uCote = { value: new THREE.Vector2(9e4, 9e4) }, eau = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: { ...U, uCote }, vertexShader: 'varying vec3 vM; void main(){ vM=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vM,1.); }', fragmentShader: `varying vec3 vM; uniform vec3 uIles[10]; uniform vec2 uCote; ${BRUIT}${AIR}
    float houle(vec2 p){ return bn(p*vec2(.16,.26)+vec2(uT*.13,uT*.22))*1.5+.7*bn(p*vec2(.42,.6)-vec2(uT*.3,-uT*.35))+.3*bn(p*1.3+uT*.55)+.12*bn(p*3.1-uT*.8); }
    void main(){ vec3 e=vM-cameraPosition; float l=length(e); vec3 v=e/l; vec2 p=vM.xz; float pr=1e3; for(int i=0;i<10;i++) if(uIles[i].z>0.) pr=min(pr,length(p-uIles[i].xy)-uIles[i].z);
      pr+=(bn(p*.22)-.5)*3.4+(bn(p*.8)-.5)*1.1; float cote=smoothstep(-52.,6.,p.y-uCote.x)*smoothstep(uCote.y+20.,uCote.y,p.y); float bas=max(exp(-max(pr,0.)*.13),cote*.85); float n=bf(p*.02+4.);
      vec3 c=mix(uProf*(.82+.36*n),uClair,smoothstep(.08,.85,bas)); c=mix(c,mix(uClair,vec3(1.,.93,.74),.55),smoothstep(.72,1.05,exp(-max(pr,0.)*.3))*(1.-uNuit*.6)); c+=uClair*.1*smoothstep(.62,.8,bn(p*.1+n*3.));
      float d=.22+l*.006, h=houle(p), k=1.15/(1.+l*.012); vec3 N=normalize(vec3((h-houle(p+vec2(d,0.)))*k,d*3.2,(h-houle(p+vec2(0.,d)))*k)); vec3 r=reflect(v,N); r.y=abs(r.y); float fr=.04+.96*pow(1.-max(dot(-v,N),0.),4.5);
      c*=.78+.34*dot(N,uAstre)+.12; c=mix(c,air(r),clamp(fr*.82,0.,.8)); float s=max(dot(r,uAstre),0.); c+=uSol*(pow(s,70.)*.42+pow(s,620.)*3.2)*(1.-uNuit*.25);
      float bo=pr+sin(uT*.8+bn(p*.15)*6.)*.5; float mo=smoothstep(1.,.1,abs(bo-.5))*.9+smoothstep(.35,.0,abs(bo-2.6-sin(uT*.5)*.8))*.5*bn(p*1.6)+smoothstep(.3,.0,abs(bo-5.-sin(uT*.4+1.)))*.3*bn(p*1.4+5.); mo+=smoothstep(.8,.95,h*.42+.17*bn(p*3.3))*.3*bn(p*1.1)*smoothstep(160.,10.,l); c=mix(c,mix(uSol,vec3(1.),.75)*mix(1.,.55,uNuit),clamp(mo,0.,1.)*.85);
      gl_FragColor=vec4(voile(c,vM),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); eau.position.y = MER; eau.frustumCulled = false; S.add(eau);

  const pl = planche(), mats = { decor: peinture(), feuilles: peinture({ map: pl, alphaTest: .42 }), ombre: ombreSouple(), ombreF: ombreSouple({ map: pl, alphaTest: .42 }) };
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: lueur(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 })); halo.scale.setScalar(360); S.add(halo);

  // reflets des surfaces brillantes : une image du ciel par heure
  const envs = HEURES.map((h, n) => { const garde = A.slice(0, 5).map(c => c.clone()), nu = U.uNuit.value, as = U.uAstre.value.clone(), es = new THREE.Scene(), s = new THREE.Mesh(new THREE.CircleGeometry(700, 24), new THREE.MeshBasicMaterial({ color: h[6].clone().multiplyScalar(.75) })); s.rotation.x = -PI / 2; s.position.y = -12; es.add(new THREE.Mesh(ciel.geometry, ciel.material), s); for (let i = 0; i < 5; i++) A[i].copy(HEURES[n][i]); U.uNuit.value = h[9]; astre(h[10], h[11], U.uAstre.value); const pm = new THREE.PMREMGenerator(R), t = pm.fromScene(es, .03, .1, 1200).texture; pm.dispose(); garde.forEach((c, i) => A[i].copy(c)); U.uNuit.value = nu; U.uAstre.value.copy(as); return t; });
  let env = 0, fondu = 1, dedans = 1; const taille = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }; taille(); addEventListener('resize', taille); const dpr0 = R.getPixelRatio();
  const creme = C(0), X = V(), Y = V(), Zz = V(), P = V();
  return {
    affiner(k) { R.setPixelRatio(dpr0 * k); taille(); },
    R, S, cam, mats, U, uCote, HEURES,
    heure(n, net) { but = n % HEURES.length; if (net) { HEURES[but].forEach((v, i) => v.isColor ? A[i].copy(v) : A[i] = v); env = but; S.environment = envs[but]; } },
    // p : ce que suit la lumière ; ded : 1 dans la maison, 0 dehors ; monts : relief lointain
    tick(dt, p, ded, monts) {
      T += dt; U.uT.value = T; const k = 1 - Math.exp(-dt * .55), d = 1 - Math.exp(-dt * 2.2); HEURES[but].forEach((v, i) => v.isColor ? A[i].lerp(v, k) : A[i] += (v - A[i]) * k); dedans += (ded - dedans) * d; U.uNuit.value = A[9]; astre(A[10], A[11], U.uAstre.value); U.uBrume.value = 1 - dedans * .45; U.uRayon.value = (1 - A[9] * .55); ciel.material.uniforms.uMonts.value += (monts - ciel.material.uniforms.uMonts.value) * k;
      if (env !== but) { fondu -= dt * 1.5; if (fondu <= 0) { env = but; S.environment = envs[env]; } } else fondu = Math.min(1, fondu + dt * 1.5); S.environmentIntensity = Math.max(0, fondu) * (.62 - dedans * .22);
      sol.color.copy(A[2]); sol.intensity = A[7]; hemi.color.copy(A[5]).lerp(creme.copy(A[2]).lerp(A[5], .35), dedans * .7); hemi.groundColor.copy(A[6]); hemi.intensity = A[8] * (1 + dedans * .75); R.toneMappingExposure = 1 + dedans * .12;
      // la zone d'ombre avance par pas entiers, pour que les bords ne tremblent pas
      const L = U.uAstre.value, t = 76 / sol.shadow.mapSize.x; Zz.copy(L); X.crossVectors(V(0, 1, 0), Zz).normalize(); Y.crossVectors(Zz, X); P.set(p.x * .6, p.y - 2, p.z - 20); const a = Math.round(P.dot(X) / t) * t, b = Math.round(P.dot(Y) / t) * t, c = P.dot(Zz); P.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(Zz, c); sol.target.position.copy(P); sol.position.copy(P).addScaledVector(L, 110);
      ciel.position.copy(cam.position); eau.position.x = cam.position.x; eau.position.z = cam.position.z; halo.position.copy(cam.position).addScaledVector(L, 800); halo.material.color.copy(A[2]); halo.material.opacity = .5 - A[9] * .2;
    },
    destroy() { removeEventListener('resize', taille); R.dispose(); R.domElement.remove(); },
  };
}
