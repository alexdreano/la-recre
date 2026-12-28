// Les supports : chacun a son grain, son corps, sa façon de boire et de laisser couler.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BRUIT, toile, texture } from './bois.js';
import { PLEIN } from './encre.js';

const sRGB = c => new THREE.Color(c);
// couvre : part opaque minimale des couleurs (on voit clair sur du sombre) · boire : l'eau s'étale · coule : pente ressentie · buvard : l'encre des feutres file dans les fibres
export const SUPPORTS = [
  { id: 'papier', nom: 'Papier', heure: 'jour', air: 'atelier', couvre: 0, boire: 1, coule: 0, buvard: .16, relief: 1, mat: .92, pente: 0, ep: .035, bruit: 1,
    f: 'float g=n2(p*11.)*.42+n2(p*23.+7.)*.34+n2(p*52.)*.24; g=smoothstep(.2,.8,g); float fi=n2(p*vec2(3.,90.))*n2(p*vec2(70.,4.)+9.); c=vec3(.895,.868,.80)*(.955+.05*g)+(fbm(p*1.3)-.5)*.02; c-=smoothstep(.62,.8,fi)*.035; h=g;' },
  { id: 'carton', nom: 'Carton', heure: 'soir', air: 'atelier', couvre: .42, boire: .5, coule: 0, buvard: .5, relief: .7, mat: .95, pente: 0, ep: .2, seche: .006, bruit: .8,
    f: 'float on=.5+.5*cos(p.x*41.); float fi=n2(p*vec2(9.,120.))*.5+n2(p*vec2(130.,14.)+5.)*.5; c=mix(vec3(.52,.325,.155),vec3(.60,.395,.205),fi*.7+.3*fbm(p*2.)); c*=.93+.07*on; c=mix(c,vec3(.30,.17,.08),smoothstep(.74,.9,n2(p*vec2(19.,64.))*.6+n2(p*41.)*.4)*.26); c=mix(c,vec3(.78,.60,.40),smoothstep(.72,.88,n2(p*vec2(66.,23.)+40.)*.6+n2(p*37.+9.)*.4)*.22); h=.34+.2*on+.34*fi;' },
  { id: 'toile', nom: 'Toile', heure: 'jour', air: 'chevalet', couvre: .1, boire: .35, coule: .75, buvard: .12, relief: 1.25, mat: .88, pente: .11, ep: .3, bruit: 1.25,
    f: 'vec2 q=p*23.+(fbm(p*2.)-.5)*.5; vec2 t=abs(fract(q)-.5)*2.; float ch=mod(floor(q.x)+floor(q.y),2.); float a=sqrt(1.-t.x*t.x*.92),b=sqrt(1.-t.y*t.y*.92); float g=ch>.5?a*(.62+.38*(1.-t.y*t.y)):b*(.62+.38*(1.-t.x*t.x)); g*=.86+.28*n2(vec2(floor(q.x)*.7,q.y*.13))*n2(vec2(q.x*.13,floor(q.y)*.7)+4.)*2.; c=vec3(.89,.872,.825)*(.90+.1*g); h=clamp(g*.9,0.,1.);' },
  { id: 'tableau', nom: 'Tableau noir', heure: 'soir', air: 'chevalet', couvre: .86, boire: 0, coule: .9, buvard: .03, relief: .35, mat: .82, pente: .11, ep: .16, seche: .007, bruit: 1.1,
    f: 'float g=n2(p*48.)*.5+n2(p*105.)*.5; float tr=fbm(p*vec2(.5,1.6)+vec2(3.,p.x*.25)); float vo=fbm(vec2(p.x*.7+p.y*.3,p.y*7.)); c=mix(vec3(.010,.036,.029),vec3(.021,.060,.049),tr); c+=vec3(.05,.056,.053)*smoothstep(.42,.8,tr)*smoothstep(.35,.7,vo)*.55; h=.25+.5*g;' },
  { id: 'vitre', nom: 'Vitre embuée', heure: 'nuit', air: 'pluie', vitre: true, couvre: .8, boire: 0, coule: 1.1, buvard: 0, relief: 0, mat: .3, pente: .11, ep: .16, seche: .004, bruit: .7,
    f: 'c=vec3(.93); h=.62+.1*n2(p*30.);' },
  { id: 'galet', nom: 'Galet', heure: 'jour', air: 'pluie', galet: true, couvre: .5, boire: .25, coule: 0, buvard: .05, relief: .45, mat: .74, pente: 0, ep: .9, seche: .005, bruit: 1,
    f: 'float g=n2(p*60.)*.5+n2(p*130.)*.5,t=fbm(p*.8+4.); c=mix(vec3(.46,.455,.45),vec3(.66,.645,.61),t); c=mix(c,vec3(.17,.18,.2),smoothstep(.74,.82,n2(p*37.))*.55); c=mix(c,vec3(.86,.85,.82),smoothstep(.76,.84,n2(p*51.+20.))*.6); float ve=abs(p.y*.8+p.x*.42+(fbm(p*1.1)-.5)*1.7-1.1); c=mix(c,vec3(.88,.86,.82),smoothstep(.10,.03,ve)*.75); c=mix(c,vec3(.88,.86,.82),smoothstep(.03,.0,abs(ve-.32))*.5); h=.28+.5*g;' },
];

// le galet : un dessus bombé, un contour irrégulier
export const contour = a => 1 + .035 * Math.sin(a * 2 + .7) + .03 * Math.sin(a * 3 + 2.1) + .012 * Math.sin(a * 5);
export function bombe(x, z, L, h) { const a = Math.atan2(z / h, x / L), r = Math.hypot(x / L, z / h) * 2 / (.99 * contour(a)); return r >= 1 ? 0 : (1 - r ** 3.4) ** .5; }

export function creerSupports(R, encre, tactile) {
  const peint = {};
  // le support nu, calculé à la bonne taille
  const peindre = (s, L, h) => rt => { const m = peint[s.id] ||= encre.mat({ d: new THREE.Vector2() }, 'uniform vec2 d; void main(){ vec2 p=(v-.5)*d+31.; vec3 c; float h; ' + s.f + ' gl_FragColor=vec4(c,h); }'); m.uniforms.d.value.set(L, h); encre.tirer(m, rt); };

  /* ── La matière de la feuille : ce que l'on a peint, éclairé en relief ── */
  const U = { ...encre.partages, relief: { value: 1 }, fT: { value: 0 }, vitre: { value: 0 }, tFond: { value: null }, matite: { value: .9 }, voile: { value: 1 }, adapte: { value: new THREE.Vector3(1, 1, 1) } }, ADAPTE = { jour: [.99, 1, 1.05], soir: [.94, 1.02, 1.17], nuit: [.95, 1.01, 1.14] }; // l'œil corrige la teinte de la lampe : le blanc du papier reste blanc
  const face = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); face.defines = { USE_UV: '' };
  face.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + BRUIT + /* glsl */`uniform sampler2D tS,tD,tM,tA,tFond; uniform vec2 px,dim; uniform float relief,fT,vitre,matite,voile; uniform vec3 adapte; vec4 gD,gM,gA; float gS;
      float haut(vec2 u){ vec4 M=texture2D(tM,u); return texture2D(tS,u).a*relief*(1.-min(M.r*1.15,.8))*.016+M.r*.062+texture2D(tA,u).a*.012+M.b*.012; }`)
      .replace('#include <map_fragment>', /* glsl */`gD=texture2D(tD,vUv); gM=texture2D(tM,vUv); gA=texture2D(tA,vUv); gS=texture2D(tS,vUv).a; vec3 alb=gD.rgb*exp(-gA.rgb); float eau=smoothstep(.03,.4,gA.a); alb*=1.-.13*eau*(1.-vitre);
        float buee=0.; if(vitre>.5){ float cl=gM.a; vec2 q=vUv*dim; float gr=n2(q*70.)*.5+n2(q*150.)*.5; buee=(1.-smoothstep(.15,.85,cl+(gr-.5)*.25*step(.02,cl)))*(.80+.12*fbm(q*1.1)+.1*(gr-.5)); buee=mix(1.,buee,voile);
          vec2 par=(vViewPosition.xy/vViewPosition.z)*.03; float dh=haut(vUv+vec2(px.x,0.))-haut(vUv-vec2(px.x,0.)),dv=haut(vUv+vec2(0.,px.y))-haut(vUv-vec2(0.,px.y)); vec3 net=texture2D(tFond,vUv+par-vec2(dh,dv)*2.).rgb, mou=textureLod(tFond,vUv+par,5.).rgb; mou=mou*.42+vec3(.36,.40,.45);
          vec3 fond=mix(net,mou,buee); float cou=gD.a*(1.-.22*(1.-min(1.,gM.r*4.))); diffuseColor.rgb=mix(vec3(.02),alb*adapte,cou); gFond=fond*(1.-cou); gCou=cou; } else diffuseColor.rgb=alb*adapte;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(matite,.36,smoothstep(.12,.4,gM.r)*(.4+.6*gM.g)); roughnessFactor=mix(roughnessFactor,.1,eau*.85); if(vitre>.5) roughnessFactor=mix(mix(.08,.5,buee),roughnessFactor,gCou);')
      .replace('#include <normal_fragment_maps>', /* glsl */`{ vec2 o=px*.7; float a=haut(vUv+vec2(o.x,0.))-haut(vUv-vec2(o.x,0.)),b=haut(vUv+vec2(0.,o.y))-haut(vUv-vec2(0.,o.y)); vec2 g=vec2(a/(2.*o.x*dim.x),b/(2.*o.y*dim.y)); g=g/(1.+length(g)*.55); vec3 T=normalize(dFdx(-vViewPosition)*dFdy(vUv.y)-dFdy(-vViewPosition)*dFdx(vUv.y)),B=normalize(cross(normal,T)); T=cross(B,normal); normal=normalize(normal-T*g.x-B*g.y); }`)
      .replace('#include <emissivemap_fragment>', /* glsl */`if(vitre>.5) totalEmissiveRadiance+=gFond; { float pa=gM.b; if(pa>.3){ vec2 c=floor(vUv*dim*58.); float n=h21(c),m=h21(c+19.); vec3 N=normalize(vec3(n-.5,m-.5,.55)); vec3 w=normalize(vec3(sin(fT*.7+n*40.),cos(fT*.9+m*40.),1.2)); float e=pow(max(dot(N,normalize(w+vec3(vUv-.5,0.)*1.4)),0.),26.); totalEmissiveRadiance+=(gD.rgb*.8+.25)*e*2.6*pa; roughnessFactor=.3; } }`)
      .replace('void main() {', 'vec3 gFond; float gCou; void main() {');
  };

  /* ── Le jardin derrière la vitre : lumières floues, branches, crépuscule ── */
  let fondV = null; function jardin() {
    if (fondV) return fondV; fondV = new THREE.WebGLRenderTarget(1024, 768, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping });
    const m = encre.mat({}, /* glsl */`void main(){ vec2 p=v*vec2(1.333,1.); vec3 c=mix(vec3(.95,.36,.20),vec3(.12,.13,.42),smoothstep(.28,.86,v.y+.1*fbm(p*3.))); c=mix(c,vec3(1.,.62,.30),exp(-pow((v.y-.36)*6.,2.))*.7);
      float col=.30+.10*fbm(vec2(p.x*2.6,1.))+.035*n2(vec2(p.x*22.,3.)); c=mix(c,vec3(.10,.09,.26),smoothstep(.012,-.012,v.y-col-.09)*.85); c=mix(c,vec3(.022,.045,.10),smoothstep(.015,-.015,v.y-col+.02));
      c=mix(c,vec3(.012,.03,.05)+.02*fbm(p*9.),smoothstep(.02,-.05,v.y-.16-.05*fbm(vec2(p.x*7.,8.))));
      for(int i=0;i<34;i++){ float f=float(i),a=h21(vec2(f,1.)),b=h21(vec2(f,2.)),d=h21(vec2(f,3.)); vec2 q=vec2(a*1.333,.05+.36*b*b+.06*d); float r=.012+.032*d; float e=length(p-q)/r; float k=(1.-smoothstep(.86,1.,e))*(.55+.45*smoothstep(.5,.95,e)); vec3 co=d<.35?vec3(1.,.62,.22):d<.6?vec3(1.,.32,.30):d<.8?vec3(.35,.85,.75):vec3(1.,.85,.55); c+=co*k*(.35+.5*b); }
      vec2 l=p-vec2(1.02,.80); c=mix(c,vec3(1.25,1.12,.86),1.-smoothstep(.062,.068,length(l))); c+=vec3(.5,.42,.4)*exp(-dot(l,l)*26.)*.5; for(int i=0;i<40;i++){ float f=float(i); vec2 q=vec2(h21(vec2(f,7.))*1.333,.58+.42*h21(vec2(f,8.))); c+=vec3(1.,.95,.85)*smoothstep(.0045,.0,length(p-q))*.9; }
      gl_FragColor=vec4(c*.82,1.); }`); encre.tirer(m, fondV); return fondV;
  }

  /* ── Le corps de chaque support ── */
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o }), hetre = std('#fff', { roughness: .55 });
  const ombre = m => { m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return m; };
  function corps(s, L, h, bois) {
    const g = new THREE.Group(), add = (geo, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); g.add(k); return k; }, e = s.ep; let cadre = 0;
    if (s.galet) {
      const N = tactile ? 72 : 110, M = 34, po = [], uv = [], ix = [], bas = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = i / N * 6.28318, r = j / M, k = r * .99 * contour(a) / 2, x = Math.cos(a) * k * L, z = Math.sin(a) * k * h; po.push(x, e * .45 + (1 - r ** 3.4) ** .5 * e * .55, z); uv.push(x / L + .5, .5 - z / h); if (j < M && i < N) { const q = j * (N + 1) + i; ix.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); } }
      const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(po, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); f.setIndex(ix); f.computeVertexNormals(); add(f, face);
      const p2 = [], i2 = []; for (let j = 0; j <= 10; j++) for (let i = 0; i <= N; i++) { const a = i / N * 6.28318, t = j / 10, k = .99 * contour(a) / 2 * Math.cos(t * 1.25) ** .5; p2.push(Math.cos(a) * k * L, e * .45 * (1 - Math.sin(t * 1.5708)), Math.sin(a) * k * h); if (j < 10 && i < N) { const q = j * (N + 1) + i; i2.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); } }
      const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); d.setIndex(i2); d.computeVertexNormals(); add(d, std('#b3afa8')); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, k = .99 * contour(a) / 2; bas.push(Math.cos(a) * k * L, e * .45, Math.sin(a) * k * h, Math.cos(a) * k * L * .72, e * .86, Math.sin(a) * k * h * .72, Math.cos(a) * k * L * .8, .01, Math.sin(a) * k * h * .8); } g.userData.points = bas;
    } else {
      const geo = new THREE.PlaneGeometry(L, h, 48, 36).rotateX(-Math.PI / 2), po = geo.attributes.position; if (s.id === 'papier') { for (let i = 0; i < po.count; i++) { const x = po.getX(i) / L * 2, z = po.getZ(i) / h * 2, c = Math.max(0, Math.abs(x) + Math.abs(z) - 1.66); po.setY(i, c * c * (x > 0 && z > 0 ? 2.2 : 1.1) + .008 * Math.sin(x * 5 + z * 3)); } geo.computeVertexNormals(); }
      add(geo, face, 0, e + .004, 0);
      if (s.id === 'papier') { const b = geo.clone(); add(b, std('#d8cfba', { side: THREE.DoubleSide }), 0, e - .012, 0); const ruban = std('#7fc4c0', { transparent: true, opacity: .9, roughness: .9 }); for (const [x, z, r] of [[-1, -1, .75], [1, -1, -.75]]) { const t = add(new THREE.PlaneGeometry(1.0, .3).rotateX(-Math.PI / 2), ruban, x * (L / 2 - .1), e + .05, z * (h / 2 - .1)); t.rotation.y = r; } }
      if (s.id === 'carton') { const c = toile(1024, 48), x = c.x; x.fillStyle = '#8a5a30'; x.fillRect(0, 0, 1024, 48); x.strokeStyle = '#d2a56c'; x.lineWidth = 6; x.beginPath(); for (let i = 0; i <= 1024; i += 3) x.lineTo(i, 24 + Math.sin(i / 1024 * 6.2832 * 22) * 15); x.stroke(); x.lineWidth = 9; x.strokeRect(-9, 2, 1050, 44); const t = texture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.x = L / 3.4; const ch = std('#fff', { map: t }), li = std('#b98a55'); const b = add(new THREE.BoxGeometry(L, e, h), [li, li, li, li, ch, ch], 0, e / 2, 0); b.castShadow = true; }
      if (s.id === 'toile') { add(new RoundedBoxGeometry(L + .05, e, h + .05, 4, .05), std('#e9e3d6', { roughness: .95 }), 0, e / 2 - .012, 0); const cl = std('#b9bcc4', { metalness: .9, roughness: .35 }); for (const c of [-1, 1]) for (let i = -2; i <= 2; i++) { add(new THREE.BoxGeometry(.2, .05, .035), cl, i * L / 5.2, e * .5, c * (h / 2 + .03)); } for (const c of [-1, 1]) for (let i = -1; i <= 1; i++) add(new THREE.BoxGeometry(.035, .05, .2), cl, c * (L / 2 + .03), e * .5, i * h / 3.4); }
      if (s.id === 'tableau' || s.id === 'vitre') {
        const v = s.id === 'vitre', q = cadre = v ? .3 : .27, y = e / 2 + .05, H2 = e + .2, m = v ? new THREE.MeshPhysicalMaterial({ color: '#f3ede0', roughness: .42, clearcoat: .4, bumpMap: bois.relief, bumpScale: .5 }) : new THREE.MeshPhysicalMaterial({ map: bois.clair, roughness: .5, clearcoat: .3, clearcoatRoughness: .3 });
        const barre = (l, p, x, z, r) => { const b = add(new RoundedBoxGeometry(l, H2, p, 4, .055), m, x, y, z); b.rotation.y = r; const u = b.geometry.attributes.uv, o = b.geometry.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, o.getX(i) / 4.4 + x * .13 + .5, (o.getZ(i) + o.getY(i)) / 4.4 + z * .17 + .5); return b; };
        barre(L + q * 2, q, 0, -h / 2 - q / 2, 0); barre(L + q * 2, q, 0, h / 2 + q / 2, 0); barre(h, q, -L / 2 - q / 2, 0, Math.PI / 2); barre(h, q, L / 2 + q / 2, 0, Math.PI / 2); add(new THREE.BoxGeometry(L + .1, e, h + .1), std(v ? '#39405a' : '#2a201c'), 0, e / 2 - .01, 0);
        const la = new THREE.MeshPhysicalMaterial({ color: '#d9a94e', metalness: .95, roughness: .25 }); if (v) { const p = add(new THREE.CylinderGeometry(.1, .1, .1, 24), la, L / 2 + q / 2, e + .2, 0); const po = add(new RoundedBoxGeometry(.12, .09, .72, 4, .04), la, L / 2 + q / 2, e + .28, .26); po.castShadow = p.castShadow = true; } else for (const a of [-1, 1]) for (const b of [-1, 1]) add(new THREE.SphereGeometry(.055, 16, 10), la, a * (L / 2 + q / 2), e + .155, b * (h / 2 + q / 2)).scale.y = .5;
      }
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); g.userData.cadre = cadre; return g;
  }
  return { U, face, corps, peindre, regler(s) { U.relief.value = s.relief; U.matite.value = s.mat; U.adapte.value.set(...ADAPTE[s.heure]); U.vitre.value = s.vitre ? 1 : 0; if (s.vitre) U.tFond.value = jardin().texture; }, get jardin() { return jardin(); } };
}
