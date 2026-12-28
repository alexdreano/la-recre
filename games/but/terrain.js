// « But » : la scène. Lumières, sol peint par calcul (herbe drue, sable, neige), lignes, miroir d'eau, et le changement de lieu.
import { brancherBruit } from '../../commun/rendu/bruit.js';
import { auFond } from '../../commun/rendu/ciel.js';
import { THREE, PI, C, V, U, MONDE, FIN, borne, rnd, rond, halo, greffe, matiere, BRUIT as BR } from './formes.js';
import { creerImage } from './image.js';
import '../../commun/rendu/lumieres.js';
import { couches as hauteurs } from '../../commun/rendu/couches.js';
const DECORS = { pre: () => import('./decor-pre.js'), plage: () => import('./decor-plage.js'), neige: () => import('./decor-neige.js'), nuit: () => import('./decor-nuit.js') };

/* ── Miroir d'eau : l'arrière-plan (calque 1) est redessiné à l'envers, en petit ── */
function creerMiroir(R, S, cam, y, leger) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), c = new THREE.PerspectiveCamera(), mat = new THREE.Matrix4(), p = V(), q = V(), h = V(), biais = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); c.layers.set(1);
  return { uni: { tMir: { value: rt.texture }, mMir: { value: mat } }, taille(w, h) { const k = leger ? 4 : 2.5; rt.setSize(Math.max(4, w / k | 0), Math.max(4, h / k | 0)); }, jeter() { rt.dispose(); },
    voir() { cam.updateMatrixWorld(); p.setFromMatrixPosition(cam.matrixWorld); q.set(0, 0, -1).applyQuaternion(cam.quaternion).add(p); h.set(0, 1, 0).applyQuaternion(cam.quaternion); p.y = 2 * y - p.y; q.y = 2 * y - q.y; h.y *= -1; c.position.copy(p); c.up.copy(h); c.lookAt(q); c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mat.copy(biais).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      const a = R.shadowMap.autoUpdate, b = R.shadowMap.needsUpdate; R.shadowMap.autoUpdate = R.shadowMap.needsUpdate = false; R.setRenderTarget(rt); R.clear(); R.render(S, c); R.setRenderTarget(null); R.shadowMap.autoUpdate = a; R.shadowMap.needsUpdate = b; } };
}

/* ── Les lignes, communes à tous les terrains : ligne de but, petite et grande surface, point de tir ── */
export const LIGNES = `float trait(float d,float h){ float w=fwidth(d)*.8+.002; return smoothstep(h+w,h-w,d); }
float lignes(vec2 p){ float a=trait(abs(p.y),.055)*step(abs(p.x),8.2); vec2 q=abs(vec2(p.x,p.y)); a=max(a,trait(max(abs(q.x-3.9)-0.,0.),.05)*step(p.y,3.05)*step(0.,p.y)); a=max(a,trait(abs(p.y-3.),.05)*step(q.x,3.95)); a=max(a,trait(abs(q.x-7.1),.05)*step(p.y,13.05)*step(0.,p.y)); a=max(a,trait(abs(p.y-13.),.05)*step(q.x,7.15)); float r=length(p-vec2(0.,10.)); a=max(a,trait(r,.1)); a=max(a,trait(abs(r-4.6),.05)*step(13.,p.y)); return a; }`;

export function creerScene(root, leger = false) {
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); brancherBruit(R, true); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; root.prepend(R.domElement);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .3, 900), img = creerImage(R, leger), lueur = rond(); S.fog = new THREE.Fog('#fff', 60, 400);
  const hemi = new THREE.HemisphereLight('#fff', '#fff', 1), sol = new THREE.DirectionalLight('#fff', 3), contre = new THREE.DirectionalLight('#fff', 1), face = new THREE.DirectionalLight('#fff', 1); sol.castShadow = true; sol.shadow.mapSize.setScalar(leger ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 13, bottom: -11, near: 1, far: 70 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; sol.shadow.radius = leger ? 3 : 4.5; sol.target.position.set(0, 0, 4); S.add(hemi, sol, sol.target, contre, face); for (const l of [hemi, sol, contre, face]) l.layers.enable(1);
  R.shadowMap.autoUpdate = !leger; let G = null, anime = null, D = null, miroir = null, tic = 0, nom = null, q = 1, net = 26, arriere = null;
  const jeter = g => g.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); } if (o.isInstancedMesh) o.dispose(); });
  const size = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, r = Math.min(devicePixelRatio, leger ? 1.75 : 2, Math.sqrt((leger ? 1.15e6 : 2.3e6) / (w * h))) * q, a = Math.max(4, Math.floor(w * r)), c = Math.max(4, Math.floor(h * r)); R.setPixelRatio(r); R.setSize(w, h, false); img.taille(a, c); miroir?.taille(a, c); U.uH.value = c; cam.aspect = w / h; cam.updateProjectionMatrix(); }; size(); addEventListener('resize', size);

  /* ── Le sol : une grande nappe qui suit le relief du décor. `D.sol3` : { genre, tons, trait, relief } ── */
  function poserSol(D, mk, loin) {
    const s = D.terre3, vec = c => `vec3(${C(c).toArray().map(v => v.toFixed(4)).join()})`, [a, b, c, d] = s.tons.map(vec), t = vec(s.trait), herbe = s.genre === 'herbe';
    // couleur du sol en tout point : la même fonction peint la terre et les brins
    const peau = `${LIGNES} vec3 peau(vec2 p,out float li){ float n=bf(p*.32+3.),m=bf(p*1.7+9.); float ter=smoothstep(1.2,-.4,max(abs(p.x)-8.3,max(p.y-16.,-p.y-3.4))+(m-.5)*1.6); li=lignes(p)*ter; ${herbe ? `
      float bande=smoothstep(-.12,.12,sin(p.y*PI2/3.+.4)); vec3 k=mix(${a},${b},bande*.8+(n-.5)*.7); vec3 pr=mix(${c},${d},smoothstep(.3,.7,n)+(m-.5)*.5); k=mix(pr,k,ter); float us=exp(-dot((p-vec2(0.,.4))*vec2(.55,1.5),(p-vec2(0.,.4))*vec2(.55,1.5)))*.5+exp(-dot(p-vec2(0.,10.4),p-vec2(0.,10.4))*2.2)*.6; k=mix(k,${vec(s.usure)},us*smoothstep(.3,.62,m+us*.35));` : s.genre === 'sable' ? `
      vec3 k=mix(${a},${b},n*.8+(m-.5)*.5); float mouille=smoothstep(-8.,-12.6,p.y+(n-.5)*4.); k=mix(k,${c},mouille); k*=1.-.13*smoothstep(.45,.75,bf(p*vec2(3.,8.)+n*4.))*ter;` : `
      vec3 k=mix(${a},${b},smoothstep(.3,.75,n)); k=mix(k,${c},smoothstep(.55,.32,m)*.45); k=mix(k,${d},ter*.28*(.6+.6*m));`} li*=${s.genre === 'herbe' ? '.93+.14*(m-.5)' : '.72+.4*(m-.3)'}; return k; }`.replace('PI2', '6.2832');
    const g = new THREE.PlaneGeometry(150, 150, leger ? 110 : 190, leger ? 110 : 190).rotateX(-PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { let x = P.getX(i), z = P.getZ(i); x = Math.sign(x) * (Math.abs(x) / 75) ** 1.5 * 95; z = Math.sign(z) * (Math.abs(z) / 75) ** 1.5 * 95 + 4; P.setXYZ(i, x, D.relief(x, z), z); } g.computeVertexNormals();
    const spots = D.lampes?.length ? D.lampes.slice(0, 12).map(([x, z, r, f = 1]) => `{ vec2 q=(vM.xz-vec2(${x.toFixed(2)},${z.toFixed(2)}))/${r.toFixed(2)}; fl+=${f.toFixed(2)}/(1.+dot(q,q)*4.)*smoothstep(1.6,.2,length(q)); }`).join('') : '', lampe = spots ? `float fl=0.; ${spots} outgoingLight+=diffuseColor.rgb*${vec(D.lampe || '#ffb060')}*fl*(1.+.05*sin(uT*3.));` : '';
    const base = greffe(new THREE.MeshStandardMaterial({ roughness: s.lisse ?? .9, envMapIntensity: s.reflet ?? .5 }), { entete: peau, couleur: `float li; vec3 k=peau(vM.xz,li); float gr=smoothstep(.05,.006,fwidth(vM.x)); k*=1.+(bn(vM.xz*vec2(60.,46.))-.5)*${s.genre === 'neige' ? '.08' : '.24'}*gr; diffuseColor.rgb=mix(k${herbe ? '*.72' : ''},${t},li*.95);`,
      normale: `float fw=fwidth(vM.x); float am=smoothstep(.06,.008,fw); vec2 e=vec2(.03,0.); ${herbe ? 'float h0=bn(vM.xz*22.),hx=bn((vM.xz+e.xy)*22.),hz=bn((vM.xz+e.yx)*22.); float pf=.3;' : `
        #define HH(p) (bf((p)*${s.genre === 'sable' ? 'vec2(1.6,4.6)' : '2.2'})*.9+bn((p)*9.)*.35-lignes(p)*.5*${(s.creux ?? 1).toFixed(2)})\nfloat h0=HH(vM.xz),hx=HH(vM.xz+e.xy),hz=HH(vM.xz+e.yx); float pf=${s.genre === 'sable' ? '.75' : '.6'}; am=max(am,.35);`} normal=normalize(normal+(viewMatrix*vec4(h0-hx,0.,h0-hz,0.)).xyz*pf*am);`,
      sortie: (s.genre === 'neige' || s.genre === 'sable' ? `vec2 pq=vM.xz*${s.genre === 'neige' ? 15 : 24}.; float pk=b1(floor(pq)); outgoingLight+=uSol*step(.95,pk)*smoothstep(.32,.05,length(fract(pq)-.5))*pow(.5+.5*sin(uT*1.4+pk*400.+dot(cameraPosition,vec3(3.))),7.)*${s.genre === 'neige' ? '.9' : '.5'}*smoothstep(24.,6.,length(vM-cameraPosition));` : '') + lampe });
    loin(mk(g, base, 0, 0, 0, false));
    if (!herbe) return; // la pelouse : des couches de plus en plus hautes où il ne reste que des brins
    const nc = leger ? 6 : 9, w = 21, l = 24, q0 = new THREE.PlaneGeometry(w, l, 60, 70).rotateX(-PI / 2).translate(0, 0, 6.4), Q = q0.attributes.position; for (let i = 0; i < Q.count; i++) Q.setY(i, D.relief(Q.getX(i), Q.getZ(i)) + .004); const ig = new THREE.InstancedBufferGeometry(); ig.index = q0.index; ig.setAttribute('position', Q); ig.setAttribute('normal', q0.attributes.normal); ig.setAttribute('couche', new THREE.InstancedBufferAttribute(hauteurs(nc), 1)); ig.instanceCount = nc;
    const m = greffe(new THREE.MeshStandardMaterial({ roughness: .8, envMapIntensity: .5, alphaToCoverage: true }), { enteteV: 'attribute float couche; varying float vC;', sommet: `vC=couche; float ha=couche*${(s.haut ?? .085).toFixed(3)}; vec3 po=vec3((sin(uT*1.3+mo.x*.7+mo.z*.4)*.5+.4*sin(uT*2.1+mo.z*1.3))*.022*couche*couche,ha,.018*couche*couche); transformed+=po; mo.xyz+=po;`, entete: 'varying float vC; ' + peau,
      couleur: `vec2 u=vM.xz*46.; u+=.5*vec2(sin(u.y*.31),sin(u.x*.27)); vec2 i=floor(u); float h=b1(i),h2=b1(i+31.); vec2 f=fract(u)-.5-(vec2(h,h2)-.5)*.5; float t=.35+.65*h2; float bord=smoothstep(10.3,8.6,abs(vM.x))*smoothstep(18.2,15.6,vM.z)*smoothstep(-5.4,-3.6,vM.z); t*=bord; float br=.62*(1.-vC/max(t,.01))-length(f); float fw=length(fwidth(u)); float loinA=smoothstep(.7,2.2,fw); float al=clamp(br/max(fw*.6,.03)+.5,0.,1.); al=mix(al,smoothstep(t,t-.45,vC)*.62,loinA); if(al<.05) discard; float li; vec3 k=peau(vM.xz,li); diffuseColor.a=al; k*=(.62+.62*vC)*(.86+.3*h); diffuseColor.rgb=mix(k,${t}*(.8+.25*vC),li*.96);`, sortie: 'vec3 vf=normalize(vM-cameraPosition); outgoingLight+=diffuseColor.rgb*uSol*(.05+pow(max(dot(vf,uAstre),0.),3.)*.4)*vC*uTrans;' + lampe });
    const o = new THREE.Mesh(ig, m); o.frustumCulled = false; o.receiveShadow = true; o.renderOrder = 1; G.add(o);
  }

  async function lieu(n) {
    if (n === nom) return D; const { reglages, monter } = await DECORS[n](); if (G) { jeter(G); G.removeFromParent(); S.environment?.dispose?.(); miroir?.jeter(); miroir = null; } nom = n; D = reglages; G = new THREE.Group(); S.add(G); arriere = new THREE.Group(); G.add(arriere);
    R.toneMappingExposure = D.expo ?? 1; S.fog.color.set(D.brume[0]); S.fog.near = D.brume[1]; S.fog.far = D.brume[2]; U.uHaut.value.set(D.haut); U.uBas.value.set(D.bas); U.uSol.value.set(D.sol[0]); U.uAstre.value.set(...D.astre).normalize(); U.uTrans.value = D.trans ?? 1;
    hemi.color.set(D.haut); hemi.groundColor.set(D.terre); hemi.intensity = D.ciel; sol.color.set(D.sol[0]); sol.intensity = D.sol[1]; sol.position.set(...D.sol[2]); contre.color.set(D.contre[0]); contre.intensity = D.contre[1]; contre.position.set(D.astre[0] * -10, 8, -20); face.color.set(D.face[0]); face.intensity = D.face[1]; face.position.set(...(D.face[2] || [5, 9, 22]));
    const mk = (g, m, x = 0, y = 0, z = 0, ombre = true, dans = G) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = ombre; o.receiveShadow = true; dans.add(o); return o; }, loin = o => { o.traverse(q => q.layers.enable(1)); return o; };
    const env = (ciel, terre, force) => { const es = new THREE.Scene(), s = new THREE.Mesh(new THREE.CircleGeometry(400, 32), new THREE.MeshBasicMaterial({ color: terre })); s.rotation.x = -PI / 2; s.position.y = -3; const c = ciel.clone(); c.layers.enable(0); es.add(c, s); const pm = new THREE.PMREMGenerator(R), a = R.toneMapping; R.toneMapping = THREE.NoToneMapping; S.environment = pm.fromScene(es, .03, .1, 900).texture; R.toneMapping = a; S.environmentIntensity = force; pm.dispose(); };
    // dôme de ciel : f est la fonction GLSL `vec3 ciel(vec3 v)`
    const dome = f => { const d = mk(new THREE.SphereGeometry(600, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform float uT; uniform vec3 uHaut,uBas,uSol,uAstre; ${BR}\nfloat tourB(vec3 v,float k,float o){ vec2 h=normalize(v.xz)*k; return bf(vec2(h.x+o,h.y-o*1.7)); }\n${f}\nvoid main(){ gl_FragColor=vec4(ciel(normalize(d)),1.); ${FIN} }` }), 0, 0, 0, false); d.receiveShadow = false; auFond(d); d.frustumCulled = false; return loin(d); };
    poserSol(D, mk, loin); anime = await monter({ S: G, arriere, R, cam, mk, env, dome, loin, leger, lueur, eau(y) { return (miroir = creerMiroir(R, S, cam, y, leger)).uni; } }); size(); R.shadowMap.needsUpdate = true; return D;
  }
  return { R, S, cam, lueur, lieu, leger, size, get nom() { return nom; }, get D() { return D; },
    vers(garde) { if (arriere) arriere.visible = !garde; }, // quand on garde, la caméra recule derrière le but : ce qui la gênerait disparaît
    affiner(k) { q = k; size(); },
    anime(T, dt, d, saut) { U.uT.value = T; net += (d - net) * (1 - Math.exp(-dt * 3)); if (dt > .3 || saut) net = d; anime?.(T, dt); },
    rendre() { if (leger && tic++ % 2 === 0) R.shadowMap.needsUpdate = true; miroir?.voir(); img.rendre(S, cam, net, D?.image); },
    destroy() { removeEventListener('resize', size); jeter(S); S.environment?.dispose?.(); img.destroy(); miroir?.jeter(); R.dispose(); R.forceContextLoss(); R.domElement.remove(); } };
}
