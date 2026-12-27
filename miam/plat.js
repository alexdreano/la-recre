// Le plat : une crêpe ou une pizza dont la surface est peinte par les gestes (sauce, fromage, coupes, sucre), puis cuite.
import { THREE, PI, BRUIT, V, C, rnd, borne, doux, vers, nappe } from './formes.js';
import { forme } from './garnitures.js';

export const R = 1.25, NA = 96; // rayon d'un plat, nombre de directions de son bord
const NR = 30, T = 96, ETENDUE = 1.12; // T : finesse de la peinture
const ent = `uniform mat3 normalMatrix; uniform sampler2D uCarte; uniform float uType,uCuit,uDessous,uFonte,uMange,uCru; uniform vec3 uSauce; varying vec3 vP,vNo; varying float vU;\n${BRUIT}`;
const surface = /* glsl */`
vec4 carte(vec2 p){return texture2D(uCarte,p*${(.5 / ETENDUE).toFixed(4)}+.5);}
float fSauce(vec2 p,vec4 m){return smoothstep(.3,.5,m.r+(bn(p*7.)-.5)*.3);}
float fFrom(vec2 p,vec4 m){float f=m.g*uFonte;return smoothstep(.2,.42,f+(bf(p*5.+3.)-.5)*.42*step(.02,f));}
float relief(vec2 p){
  vec4 m=carte(p); float h=0.;
  if(uType<.5){ float c=cel(p*6.5+bn(p*3.)*1.5); h=(.016*smoothstep(.02,.24,c)+.012*bf(p*9.))*(1.-uCru)+fSauce(p,m)*(.03+.012*bn(p*6.)); }
  else { float f=fFrom(p,m); h=.02*bf(p*9.)+fSauce(p,m)*(.022+.03*bn(p*13.)); float b=cel(p*4.6+2.); h=mix(h,.055+.05*bf(p*6.)+.03*smoothstep(.34,.1,b)*uCuit,f); h-=m.b*.09; }
  return h; }
`;

export class Plat {
  constructor(type, sauce = '#e02b12', mat) {
    this.type = type; this.g = new THREE.Group(); this.rim = new Float32Array(NA).fill(1); this.items = []; this.gonfle = 0;
    this.px = new Uint8Array(T * T * 4); this.carte = new THREE.DataTexture(this.px, T, T); this.carte.minFilter = this.carte.magFilter = THREE.LinearFilter; this.carte.needsUpdate = true;
    this.u = { uCarte: { value: this.carte }, uType: { value: type === 'pizza' ? 1 : 0 }, uCuit: { value: 0 }, uDessous: { value: 0 }, uFonte: { value: 0 }, uMange: { value: -1 }, uCru: { value: 1 }, uSauce: { value: C(sauce) }, uPli: { value: V() } };
    const N = NR + 1, g = this.geo = new THREE.BufferGeometry(), ix = []; this.pos = new Float32Array((NA + 1) * N * 3); this.au = new Float32Array((NA + 1) * N);
    for (let i = 0; i <= NA; i++) for (let j = 0; j < N; j++) this.au[i * N + j] = 1 - (1 - j / NR) ** 1.7;
    for (let i = 0; i < NA; i++) for (let j = 0; j < NR; j++) { const a = i * N + j, b = a + N; if (j) ix.push(a, a + 1, b); ix.push(b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aU', new THREE.BufferAttribute(this.au, 1)); g.setIndex(ix);
    const m = this.mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .6, envMapIntensity: .8 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = 'attribute float aU; uniform vec3 uPli; varying vec3 vP,vNo; varying float vU;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vP=position/${R}; vNo=normal; vU=aU; float q=dot(position.xz,position.xz); transformed.y+=uPli.x*q+uPli.y*sin(position.x*3.+uPli.z)*sin(position.z*2.4+uPli.z*.7);`);
      s.fragmentShader = ent + surface + s.fragmentShader
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n if(uMange>-.5&&vP.z<uMange*2.5-1.25-.13*abs(sin(vP.x*7.)))discard;`)
        .replace('#include <color_fragment>', /* glsl */`
        vec2 p=vP.xz; vec4 m=carte(p); float rug=.6; vec3 lueur=vec3(0.); vec3 k; float noir=0.;
        float dess=gl_FrontFacing?0.:1.;
        if(uType<.5){ // crêpe
          float cu=mix(uCuit,uDessous,dess), c=cel(p*6.5+bn(p*3.)*1.5), f=bf(p*2.2+4.), g2=bf(p*7.+2.);
          vec3 cru=mix(vec3(1.,.80,.42),vec3(1.,.87,.55),bn(p*5.));
          float an=1.-smoothstep(.0,.16,abs(length(p+vec2(.06,-.04))*2.6+(f-.5)*2.2-1.5)-.12); // l'anneau doré laissé par la poêle
          float ri=1.-abs(2.*bf(p*3.1+vec2(9.,2.))-1.),den=smoothstep(.80,.98,ri+(g2-.5)*.22); float dor=saturate((f-.40)*1.7+(g2-.5)*.9+an*.35+den*.55);
          vec3 cuite=mix(vec3(1.,.76,.36),vec3(.80,.37,.075),dor*saturate(cu*1.05)); cuite=mix(cuite,vec3(.50,.19,.045),smoothstep(.62,.95,dor)*.6);
          cuite=mix(cuite,vec3(1.,.82,.47),smoothstep(.2,.08,c)*.7*smoothstep(.35,.6,g2)); cuite=mix(cuite,vec3(.45,.17,.04),smoothstep(.9,1.,vU+(bn(p*22.)-.5)*.09)*.85);
          k=mix(cru,cuite,smoothstep(.05,.7,cu)); rug=mix(.22,.5,smoothstep(.0,.5,cu)); noir=smoothstep(1.35,1.9,cu+(f-.5)*.5);
          if(dess<.5){ float s=fSauce(p,m); k=mix(k,uSauce*(.82+.35*bn(p*6.)),s); rug=mix(rug,.13,s); }
        } else { // pizza
          float f=bf(p*4.), g2=bf(p*11.+9.), bord=smoothstep(.76,.9,vU);
          vec3 cru=mix(vec3(.97,.86,.66),vec3(1.,.93,.79),g2);
          float d=smoothstep(.1,1.,uCuit)*(.35+.65*bord); vec3 cuite=mix(vec3(1.,.74,.34),vec3(.80,.38,.075),smoothstep(.3,.70,f*.6+g2*.5+bord*.10));
          float lep=smoothstep(.62,.72,bf(p*8.+20.))*bord*smoothstep(.6,1.,uCuit); cuite=mix(cuite,vec3(.24,.10,.03),lep*.8);
          k=mix(cru,cuite,d); rug=mix(.75,.48,d);
          float s=fSauce(p,m), fr=fFrom(p,m); k=mix(k,uSauce*(.7+.5*bn(p*13.)),s); rug=mix(rug,.3,s);
          vec3 fro=mix(vec3(1.,.70,.22),vec3(1.,.88,.52),smoothstep(.3,.65,bf(p*6.+5.)));
          float to=smoothstep(.34,.08,cel(p*4.6+2.)+(g2-.5)*.35)*smoothstep(.55,1.1,uCuit); fro=mix(fro,vec3(.80,.36,.07),to*.85);
          fro=mix(fro,mix(fro,uSauce,.5),smoothstep(.55,.3,m.g)*.45); k=mix(k,fro,fr); rug=mix(rug,.26,fr);
          k=mix(k,vec3(.55,.3,.12),smoothstep(.35,.7,m.b)*.85); noir=smoothstep(1.2,1.75,uCuit+(f-.5)*.7+bord*.12);
          if(dess>.5)k=mix(cru,vec3(.8,.5,.24),uCuit*.5);
          float br=smoothstep(.035,.0,abs(bf(p*5.+uCuit)-.5))*smoothstep(1.62,1.9,uCuit); lueur=vec3(1.,.22,.02)*br*1.6;
        }
        k=mix(k,vec3(1.),smoothstep(.12,.5,m.a+(b1(floor(p*70.))-.5)*.5*step(.04,m.a))*.88*(1.-dess)); rug=mix(rug,.9,smoothstep(.1,.5,m.a));
        k=mix(k,vec3(.028,.022,.026)*(1.+bn(p*30.)),noir); rug=mix(rug,.85,noir);
        diffuseColor.rgb=pow(k,vec3(1.35));`.replace(/borne1/g, 'saturate'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rug;')
        .replace('#include <normal_fragment_maps>', /* glsl */`{ float e=.012,h0=relief(p); vec3 gr=vec3(relief(p+vec2(e,0.))-h0,0.,relief(p+vec2(0.,e))-h0)/e; normal=normalize(normalMatrix*normalize(normalize(vNo)-gr*.85))*(dess>.5?-1.:1.); }`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=lueur+diffuseColor.rgb*vec3(.15,.12,.09);');
    };
    this.m = new THREE.Mesh(g, m); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.g.add(this.m);
    this.matG = mat; this.modele();
  }
  // hauteur de la pâte à la distance u du centre (0..1)
  profil(u, bosse = 1) { const l = this.type === 'crepe' ? .06 : .115, bord = u > 1 - l ? Math.sqrt(Math.max(0, 1 - ((u - 1 + l) / l) ** 2)) : 1; if (this.type === 'crepe') return .012 + .035 * bord; const b = Math.exp(-(((u - .885) / .08) ** 2)); return (.055 + b * (.045 + .1 * this.gonfle * bosse)) * bord + .004; }
  hauteur(x, z) { const d = Math.hypot(x, z) / R; return this.profil(Math.min(.88, d)) + (this.type === 'pizza' ? .035 : .015); }
  modele() { const N = NR + 1, p = this.pos; for (let i = 0; i <= NA; i++) { const a = i / NA * 2 * PI, r = this.rim[i % NA] * R, c = Math.cos(a), s = Math.sin(a), ep = this.type === 'pizza' ? 1 + (1 - this.moyen) * 1.6 : 1, bosse = 1 + .22 * Math.sin(a * 9 + 2 * Math.sin(a * 2)) + .16 * Math.sin(a * 14 + 1); // la croûte gonfle inégalement
      for (let j = 0; j < N; j++) { const n = (i * N + j) * 3, u = this.au[i * N + j], w = this.type === 'pizza' ? 1 + (.012 * Math.sin(a * 5 + 1) + .02 * this.gonfle * (bosse - 1)) * u : 1 + .008 * Math.sin(a * 7) * u; p[n] = c * r * u * w; p[n + 1] = this.profil(u, bosse) * ep; p[n + 2] = -s * r * u * w; } }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals(); const nn = this.geo.attributes.normal; for (let j = 0; j < N; j++) { const a = j, b = NA * N + j; nn.setXYZ(b, nn.getX(a), nn.getY(a), nn.getZ(a)); } }
  get moyen() { let s = 0; for (const r of this.rim) s += r; return s / NA; }
  etale(v) { this.rim.fill(v); this.modele(); }
  // pousse le bord dans une direction : a (angle), l (largeur en radians), q (quantité)
  pousse(a, l, q, max = 1) { for (let i = 0; i < NA; i++) { let d = Math.abs(i / NA * 2 * PI - a) % (2 * PI); if (d > PI) d = 2 * PI - d; const k = Math.exp(-((d / l) ** 2)); this.rim[i] = Math.min(max, this.rim[i] + q * k * (1.15 - this.rim[i] * .75)); } }
  lisse(k) { const r = this.rim, o = r.slice(); for (let i = 0; i < NA; i++) r[i] += ((o[(i + 1) % NA] + o[(i + NA - 1) % NA]) / 2 - r[i]) * k; }
  // peinture : canal 0 sauce, 1 fromage, 2 coupe, 3 sucre
  peins(canal, x, z, ray, force) { const e = R * ETENDUE, s = T / (2 * e), cx = (x + e) * s, cy = (z + e) * s, r = ray * s; for (let j = Math.max(0, cy - r | 0); j <= Math.min(T - 1, cy + r); j++) for (let i = Math.max(0, cx - r | 0); i <= Math.min(T - 1, cx + r); i++) { const d = Math.hypot(i + .5 - cx, j + .5 - cy) / r; if (d >= 1) continue; const X = (i + .5) / s - e, Z = (j + .5) / s - e, lim = canal === 2 ? 1 : 1 - doux(.76, .86, Math.hypot(X, Z) / R); const n = (j * T + i) * 4 + canal; this.px[n] = Math.min(255, this.px[n] + 255 * force * (1 - d * d) * lim); } this.carte.needsUpdate = true; }
  couvert(canal, seuil = 110) { let n = 0, k = 0; for (let j = 0; j < T; j += 2) for (let i = 0; i < T; i += 2) { if (Math.hypot(i / T - .5, j / T - .5) * 2 * ETENDUE > .72) continue; n++; if (this.px[(j * T + i) * 4 + canal] > seuil) k++; } return k / n; }
  remplis(canal, v = 1) { for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const d = Math.hypot(i + .5 - T / 2, j + .5 - T / 2) / T * 2 * ETENDUE, n = (j * T + i) * 4 + canal; this.px[n] = Math.max(this.px[n], 255 * v * (1 - doux(.76, .86, d))); } this.carte.needsUpdate = true; }
  coupe(a) { for (let t = -1; t <= 1; t += .02) this.peins(2, Math.cos(a) * t * R, -Math.sin(a) * t * R, .055, 1); }
  place(i, n) { if (n === 1) return [0, 0]; if (n <= 4) { const a = i / n * 2 * PI + .5, r = n === 2 ? .42 : .52; return [Math.cos(a) * r, Math.sin(a) * r]; } const r = Math.sqrt((i + .5) / n) * .86, a = i * 2.3999 + .6; return [Math.cos(a) * r, Math.sin(a) * r]; }
  pose(k, x, z, ry = rnd(0, 6), ech = 1) { const m = new THREE.Mesh(forme(k), this.matG); m.castShadow = m.receiveShadow = true; m.position.set(x, this.hauteur(x, z), z); m.rotation.y = ry; m.userData = { k, e: ech, v: 0, s: .2 }; m.scale.setScalar(ech); this.items.push(m); this.g.add(m); return m; }
  tick(dt) { for (const m of this.items) { const u = m.userData; u.v += (-u.s * 260 - u.v * 13) * dt; u.s += u.v * dt; const man = this.u.uMange.value, parti = man > -.5 && m.position.z / R < man * 2.5 - 1.25; u.p = vers(u.p ?? 1, parti ? 0 : 1, 16, dt); const e = u.e * Math.max(.001, u.p); m.scale.set(e * (1 + u.s * .5), e * (1 - u.s), e * (1 + u.s * .5)); } }
  finiJoli(cuit = .85) { this.rim.fill(1); this.gonfle = this.type === 'pizza' ? 1 : 0; this.u.uCuit.value = cuit; this.u.uDessous.value = .8; this.u.uFonte.value = 1; this.u.uCru.value = 0; this.modele(); }
  jeter() { this.geo.dispose(); this.mat.dispose(); this.carte.dispose(); this.g.removeFromParent(); }
}

// la chantilly : une torsade qui monte ; v entre 0 et 1.4
export function creme() {
  const g = nappe((u, v) => { const h = v, a = u * 2 * PI, et = .5 * (1 - h) ** .85, vis = 1 + .13 * Math.cos(a * 6 + h * 15), et2 = 1 + .16 * Math.sin(h * 24 - a); const r = et * vis * et2; return [Math.cos(a) * r, h * .95, -Math.sin(a) * r]; }, 90, 60);
  const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: '#fff8ee', side: THREE.DoubleSide, roughness: .38, sheen: .4, emissive: '#5a3a3a', emissiveIntensity: .25 })); m.castShadow = true; m.scale.setScalar(.001); return m;
}
