// « Pfiou » : le sol de la clairière et la brume. Les dalles, l'eau, la glace et les flaques sont peintes d'après une petite carte ; la brume de coton s'envole quand la lanterne approche.
import { enRust } from '../../commun/rendu/peintre.js';
import { THREE, PI, C, V, U, BRUIT, COTE, greffe, FINIR, borne, mou, semer, rnd } from './formes.js';
import { LARG } from './regles.js';
const { max, floor, abs, hypot } = Math, MARGE = 3, FIN = 8, uCoin = { value: new THREE.Vector2() };

const mSol = () => greffe(new THREE.MeshStandardMaterial({ roughness: 1 }), {
  entete: `uniform sampler2D uPlan; uniform vec3 uS1,uS2,uS3,uEau1,uEau2; uniform vec2 uCoin; float haut0,brille,eau,glace;`,
  couleur: `vec2 uv=(vM.xz-uCadre.xy)*uCadre.zw; vec4 pl=texture2D(uPlan,uv); vec2 p=vM.xz; float n=bf(p*1.1),n2=bn(p*6.),n3=bn(p*.6+5.); brille=.92; haut0=n2*.35+n*.4;
vec3 c=mix(uS2,uS1,smoothstep(.22,.7,n+.18*n2)); c=mix(c,uS3,smoothstep(.55,.95,n3)*.5);
if(uMonde>.5&&uMonde<1.5){ float k; float d=pierres(p*.9,k); c*=mix(.72,1.,smoothstep(.02,.12,d))*(.86+.28*k); haut0+=smoothstep(.02,.14,d)*.8; }
if(uMonde>2.5){ float t=bf(p*1.6); c=mix(uS2,uS1,smoothstep(.12,.62,t)); c=mix(c,uS3,smoothstep(.5,.75,t)); haut0=t*2.; }
// les cases : des dalles douces, un peu plus claires, pour compter ses pas d'un coup d'œil
vec2 q=abs(fract((p-uCoin)/${COTE.toFixed(2)})-.5); float r=length(max(q-.27,0.))+(n2-.5)*.035, t=smoothstep(.205,.165,r)*pl.a; c*=mix(1.-.26*pl.a,1.10,t); c=mix(c,uS3,t*.13); haut0+=t*.9;
float ba=(bn(p*2.6)-.5)*.16; eau=smoothstep(.44,.54,pl.r+ba); glace=smoothstep(.40,.50,pl.g+ba*.7); float fl=smoothstep(.40,.50,pl.b+ba); float bo=max(smoothstep(.25,.5,pl.r+ba)*(1.-eau),max(smoothstep(.22,.42,pl.g+ba)*(1.-glace),smoothstep(.2,.42,pl.b+ba)*(1.-fl))); c*=1.-.35*bo;
if(eau>.01){ vec3 e; if(uMonde>2.5){ e=mix(uEau1,uEau1*.5,smoothstep(.5,1.,pl.r)); vec2 s=p*7.,i=floor(s); float l=smoothstep(.22,.0,length(fract(s)-.5-(b2(i)-.5)*.5))*step(.72,b1(i)); e+=l*(1.+sin(uT*2.+b1(i)*40.))*vec3(.9,.9,1.2); e=mix(e,uS3,smoothstep(.62,.5,pl.r+ba)*.8); }
 else { float ca=pow(1.-abs(bn(p*2.1+vec2(uT*.3,uT*.2))-bn(p*2.1-vec2(uT*.2,uT*.3)+9.)),9.); e=mix(uEau2,uEau1,smoothstep(.5,.95,pl.r)); e+=ca*.35*uEau2; e=mix(e,vec3(1.),smoothstep(.60,.52,pl.r+ba)*.45); } c=mix(c,e,eau); haut0*=1.-eau; brille=mix(brille,.14,eau); }
if(glace>.01){ float k; float d=pierres(p*.75+3.,k); vec3 g=mix(uEau1,uEau2,.35+.5*bn(p*1.2)); g=mix(g,vec3(1.),smoothstep(.05,.0,d)*.55+smoothstep(.75,.95,bn(p*vec2(9.,1.5)))*.25); c=mix(c,g,glace); haut0*=1.-glace; brille=mix(brille,.08,glace); }
if(fl>.01&&uMonde<1.5){ float o=sin(length(fract((p-uCoin)/${COTE.toFixed(2)})-.5)*34.-uT*2.6)*.5+.5; vec3 e=mix(uEau1,uEau2,.32+.12*o); c=mix(c,e,fl*.86); haut0*=1.-fl; brille=mix(brille,.1,fl); eau=max(eau,fl*.8); }
diffuseColor.rgb=c;`,
  rugueux: 'roughnessFactor=brille;',
  relief: '{ float am=.030/(1.+length(fwidth(vM))*22.); vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition); float hx=dFdx(haut0)*am,hy=dFdy(haut0)*am; vec3 r1=cross(py,normal),r2=cross(normal,px); float de=dot(px,r1); normal=normalize(abs(de)*normal-sign(de)*(hx*r1+hy*r2)); }',
  sortie: FINIR + `{ float mi=max(eau,glace); if(mi>.01){ vec3 vi=normalize(vM-cameraPosition),nw=normalize(nM+vec3(bn(p*3.+uT*.5)-.5,0.,bn(p*3.-uT*.4+7.)-.5)*.22*eau); vec3 rf=reflect(vi,nw); float f=.10+.5*pow(1.-max(dot(-vi,nw),0.),3.); outgoingLight=mix(outgoingLight,mix(uBas,uHaut,smoothstep(.1,.8,rf.y))*1.1,f*mi*(.4+.6*eV)); for(int i=0;i<${U.uFeu.value.length};i++){ if(uFeu[i].w<.01) continue; vec3 d=normalize(uFeu[i].xyz-vM); outgoingLight+=uFeuC[i]*pow(max(dot(rf,d),0.),60.)*mi*.9*min(uFeu[i].w,1.); } } }`,
  uni: { uCoin },
});

export const lieu = (i, H) => [(i % LARG - (LARG - 1) / 2) * COTE, (floor(i / LARG) - (H - 1) / 2) * COTE];

export function creerSol(S, leger) {
  const g = new THREE.PlaneGeometry(64, 64, 120, 120).rotateX(-PI / 2), sol = new THREE.Mesh(g, enRust(mSol(), 'sol-nuit')); sol.receiveShadow = true; S.add(sol);
  const boule = new THREE.IcosahedronGeometry(1, leger ? 2 : 3), mB = greffe(new THREE.MeshStandardMaterial({ roughness: 1 }), {
    sommet: '{ vec4 ce=instanceMatrix*vec4(0.,0.,0.,1.); float w=sin(uT*.9+ce.x*1.7+ce.z*2.3)*.045; transformed*=1.+w; vec3 q=(instanceMatrix*vec4(transformed,1.)).xyz; transformed+=normal*(sin(q.x*5.1+q.z*2.3+uT*.3)*sin(q.y*6.3+q.x*1.7)*sin(q.z*5.7+1.3)*.16+sin(q.x*11.+q.y*9.)*sin(q.z*12.+q.y*4.)*.05); }', entete: 'uniform vec3 uBr1,uBr2;',
    couleur: 'float t2=bf(vM.xz*4.6+vM.y*3.7); { vec3 n0=normalize(vNormal),v0=normalize(vViewPosition); if(dot(n0,v0)<.10+.42*t2*t2+.12*b1(floor(gl_FragCoord.xy))) discard; } float t=bf(vM.xz*1.3+vM.y*1.1+uT*.04); diffuseColor.rgb=mix(uBr2,uBr1,smoothstep(.12,1.02,vM.y*.75+.62*t+.22*(t2-.5)));',
    relief: 'normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.52)+(viewMatrix*vec4(t2-.5,0.,.5-t,0.)).xyz*.5);', sortie: 'vec3 nM=inverseTransformDirection(normal,viewMatrix); float fz=1.-max(dot(normalize(cameraPosition-vM),nM),0.); outgoingLight+=uBr1*fz*fz*.30+diffuseColor.rgb*.16; outgoingLight+=diffuseColor.rgb*feux(vM,nM)*.55;', uni: { uBr1: { value: C('#fff') }, uBr2: { value: C('#fff') } } }), uB = {}; enRust(mB, 'brume', { fondu: 3 }); const compile = mB.onBeforeCompile; mB.onBeforeCompile = s => { compile(s); uB.u1 = s.uniforms.uBr1; uB.u2 = s.uniforms.uBr2; }; const c1 = C('#fff'), c2 = C('#fff');
  let brume = null, P = [], val = null, but = null, H = 9, tv = null, dv = null, W = 1, h = 1; const O = new THREE.Object3D();
  function charger(c, A) {
    H = c.H; W = LARG + 2 * MARGE; h = H + 2 * MARGE; const x0 = -(LARG / 2 + MARGE) * COTE, z0 = -(H / 2 + MARGE) * COTE; U.uCadre.value.set(x0, z0, 1 / (W * COTE), 1 / (h * COTE)); uCoin.value.set(x0, z0);
    for (const [k, i] of [['uS1', 0], ['uS2', 1], ['uS3', 2]]) U[k].value.set(A.S[i]); U.uEau1.value.set(A.eau[0]); U.uEau2.value.set(A.eau[1]); U.uMonde.value = A.rang; c1.set(A.brume[0]); c2.set(A.brume[1]);
    // la carte du sol, adoucie pour arrondir les bords
    const w = W * FIN, l = h * FIN, D = new Uint8Array(w * l * 4), K = [0, 1, 2].map(() => new Float32Array(w * l)); for (let b = 0; b < l; b++) for (let a = 0; a < w; a++) { const x = floor(a / FIN) - MARGE, z = floor(b / FIN) - MARGE, i = c.i(x, z), s = i < 0 ? '' : c.sol[i], q = b * w + a; K[0][q] = s === '~' ? 1 : 0; K[1][q] = s === 'g' ? 1 : 0; K[2][q] = s === 'f' ? 1 : 0; D[q * 4 + 3] = i < 0 || s === '#' ? 0 : 255; }
    const flou = d => { for (const [dx, dy] of [[1, 0], [0, 1], [1, 0], [0, 1]]) { const e = d.slice(); for (let b = 2; b < l - 2; b++) for (let a = 2; a < w - 2; a++) { let s = 0; for (let k = -2; k < 3; k++) s += e[(b + k * dy) * w + a + k * dx]; d[b * w + a] = s / 5; } } }; K.forEach((d, k) => { flou(d); for (let q = 0; q < w * l; q++) D[q * 4 + k] = d[q] * 255; });
    U.uPlan.value?.dispose(); const t = U.uPlan.value = new THREE.DataTexture(D, w, l); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; tv?.dispose(); dv = new Uint8Array(W * h * 4); tv = U.uVu.value = new THREE.DataTexture(dv, W, h); tv.minFilter = tv.magFilter = THREE.LinearFilter; val = new Float32Array(W * h); but = new Float32Array(W * h);
    if (brume) { S.remove(brume); brume.dispose(); } semer(c.graine + c.n * 17); P = []; for (let i = 0; i < c.sol.length; i++) { const [x, z] = lieu(i, H); for (let k = 0; k < 5; k++) P.push({ i, x: x + (k < 4 ? k % 2 - .5 : 0) * .72 + rnd(-.16, .16), z: z + (k < 4 ? (k >> 1) - .5 : 0) * .72 + rnd(-.16, .16), y: k < 4 ? rnd(.02, .26) : rnd(.3, .5), s: k < 4 ? rnd(.5, .72) : rnd(.38, .52), r: rnd(0, 6), v: 1, b: 1, a: rnd(0, .25) }); }
    brume = new THREE.InstancedMesh(boule, mB, P.length); brume.frustumCulled = false; brume.receiveShadow = true; brume.renderOrder = -1; /* dessinée avant le sol, qu'elle cache : lui n'est calculé que là où il se voit */ S.add(brume); P.forEach(placer);
  }
  function placer(p, k) { const e = max(0, p.v); O.position.set(p.x, p.y + (1 - e) * .7, p.z); O.rotation.set(0, p.r, 0); O.scale.set(p.s * e, p.s * .82 * e, p.s * e); O.updateMatrix(); brume.setMatrixAt(k, O.matrix); }
  return {
    charger, get H() { return H; }, brumes: [c1, c2], coin: uCoin.value,
    // éclaire des cases ; d'un coup au chargement
    eclairer(L, i0, vite) { for (const i of L) { const d = i0 == null ? 0 : hypot(i % LARG - i0 % LARG, floor(i / LARG) - floor(i0 / LARG)); P.forEach((p, q) => { if (p.i !== i || !p.b) return; p.b = 0; p.a += d * .09; if (vite) { p.v = 0; placer(p, q); } }); but[(floor(i / LARG) + MARGE) * W + i % LARG + MARGE] = 1; } for (let z = 0; z < h; z++) for (let x = 0; x < W; x++) { const i = x >= MARGE && z >= MARGE && x < W - MARGE && z < h - MARGE; if (i) continue; let m = 0; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { const X = x + a, Z = z + b; if (X >= MARGE && Z >= MARGE && X < W - MARGE && Z < h - MARGE && but[Z * W + X] === 1) m = max(m, 1.12 - hypot(a, b) * .36); } but[z * W + x] = borne(m, 0, .8); } if (vite) { for (let q = 0; q < val.length; q++) dv[q * 4] = (val[q] = but[q]) * 255; tv.needsUpdate = brume.instanceMatrix.needsUpdate = true; } },
    tick(dt) { if (!brume) return; if (uB.u1) { uB.u1.value.copy(c1); uB.u2.value.copy(c2); } const k = mou(dt, 5); let bouge = false; for (let q = 0; q < val.length; q++) if (abs(but[q] - val[q]) > .003) { val[q] += (but[q] - val[q]) * k; dv[q * 4] = val[q] * 255; bouge = true; } if (bouge) tv.needsUpdate = true; let m = false; P.forEach((p, q) => { if (p.v === p.b) return; if (p.a > 0) { p.a -= dt; return; } p.v = max(p.b, p.v - dt * 2.8); placer(p, q); m = true; }); if (m) brume.instanceMatrix.needsUpdate = true; },
    destroy() { g.dispose(); sol.material.dispose(); boule.dispose(); mB.dispose(); brume?.dispose(); tv?.dispose(); U.uPlan.value?.dispose(); },
  };
}
