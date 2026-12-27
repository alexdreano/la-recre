// Les trois lieux : une terrasse sous la glycine au couchant, un bateau sous la lune, un village dans la neige du matin.
// Les bas-côtés sont faits de quatre tronçons différents qui se replacent devant à mesure qu'on avance : le chemin n'a pas de fin.
import { THREE, U, BRUIT, PI, C, P3, F, rnd, borne, tire, unir, boule, tour, tube, rouleau, pave, tore, nappe, maille, greffe, LISERE, BOIS, MAT, VERNIS, ACIER, Feuilles, eclat, lueur, peint, pose } from './formes.js';
import { arbre, buisson, grappes, sapin, matieres, poser, semer, TONS } from './flore.js';
import { CREME, GLACE } from './plats.js';
export const NOMS = ['terrasse', 'bateau', 'neige'], M = 4.95, TR = 16, NT = 4, NP = 7; // M : bord du chemin ; TR : longueur d'un tronçon ; NT tronçons différents, posés NP fois

// haut, milieu et bas du ciel, montagnes, soleil, eau, puis lumières : ciel, sol, principale, forces, nuit, direction du soleil
const AMB = [
  { haut: '#3f63d8', clair: '#ff9fa8', bas: '#ffcf96', mont: '#8a5fb8', sol: '#ffb45e', eau: '#2f7fb8', hemi: ['#ffe0d8', '#c9846e', 1.15], lampe: ['#ffb56e', 3.5, [-11, 10, -3]], contre: ['#9fb4ff', .75], nuit: .12, astre: [-.36, .17, -1], brume: ['#ffc09a', 34, 120], env: .55, image: { eclat: .62, sat: 1.12, ombre: '#5a2a5c' } },
  { haut: '#0f1660', clair: '#3338a8', bas: '#8f6fe0', mont: '#2a2a80', sol: '#c4d2ff', eau: '#14206e', hemi: ['#9aa4ff', '#6a4a9a', 1.35], lampe: ['#b4c6ff', 1.9, [7, 13, 1]], contre: ['#ff9f6a', .9], nuit: 1, astre: [.3, .26, -1], brume: ['#5a4fc0', 40, 150], env: .6, image: { eclat: .85, sat: 1.12, ombre: '#1c1460' } },
  { haut: '#2f7fe8', clair: '#9fd0ff', bas: '#ffdcd8', mont: '#7f9fe0', sol: '#fff0cf', eau: '#7fc8f0', hemi: ['#d6e6ff', '#b9a4d8', 1.05], lampe: ['#ffe2b8', 3.1, [-9, 11, 5]], contre: ['#ffb8d0', .5], nuit: 0, astre: [-.42, .22, -1], brume: ['#e4e4ff', 34, 120], env: .5, image: { eclat: .42, sat: 1.14, ombre: '#33458c' } },
];
const tous = G => { G.traverse(o => { if (o.isMesh && !o.material.transparent) o.receiveShadow = true; }); return G; };

/* ── Ciel : dégradé, astre, nuages, montagnes ── */
function ciel(S) {
  const uMont = { value: C('#fff') }, uNeige = { value: 0 }, m = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({ side: 1, depthWrite: false, fog: false, uniforms: { ...U, uMont, uNeige }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d; uniform vec3 uHaut,uBas,uClair,uSol,uMont,uAstre; uniform float uT,uNuit,uNeige; ${BRUIT}
    void main(){ vec3 v=normalize(d); vec2 p=vec2(atan(v.x,-v.z),v.y/max(.05,length(v.xz))); vec3 c=mix(uBas,uClair,smoothstep(.0,.2,p.y)); c=mix(c,uHaut,smoothstep(.12,.55,p.y));
      vec3 A=normalize(uAstre); float r=length(p-vec2(atan(A.x,-A.z),A.y/length(A.xz))); c+=uSol*(.5*exp(-r*9.)+.22*exp(-r*2.6))*(1.-uNuit*.45);
      if(uNuit>.5){ vec2 g=p*46.; float e=b1(floor(g)); vec2 f=fract(g)-.5+vec2(b1(floor(g)+3.),b1(floor(g)+7.))*.5-.25; c+=step(.84,e)*smoothstep(.13,.0,length(f))*smoothstep(.08,.24,p.y)*(.6+.5*sin(uT*1.6+e*90.)); }
      c=mix(c,mix(uSol,vec3(1.),.45)*1.3,1.-smoothstep(.046,.049,r));
      vec2 q=vec2(p.x*2.6+uT*.004,p.y*8.); float n=bf(q+bf(q*.7)*.8),n2=bf(q+vec2(.0,.28)+bf(q*.7)*.8); float k=smoothstep(.45,.7,n)*smoothstep(.05,.16,p.y)*(1.-smoothstep(.5,1.4,p.y)*.6); vec3 w=mix(mix(uClair,uHaut,.35),mix(uSol,vec3(1.),.6),clamp((n-n2)*4.+.55,0.,1.)); c=mix(c,w,k*mix(.9,.35,uNuit)*(1.-.7*(1.-smoothstep(.04,.1,r))));
      for(int i=0;i<3;i++){ float o=float(i),x=p.x*(3.4+o*2.)+o*11.; float t=.10-o*.034+(.17-o*.045)*(bf(vec2(x,o*5.))-.40)*(1.+uNeige*.8); float m=smoothstep(t+.002,t-.002,p.y); vec3 g=mix(uBas,uMont,.4+o*.17); g+=uSol*.1*smoothstep(.4,.8,bn(vec2(x*5.+p.y*60.,p.y*34.)))*(1.-uNuit*.6); g=mix(g,mix(vec3(1.),uClair,.25),uNeige*smoothstep(.02,.07,p.y-t+.09+.05*bn(vec2(x*9.,p.y*30.)))); g=mix(uBas,g,.35+.65*smoothstep(-.02,t,p.y)); c=mix(c,g,m);
        if(uNuit>.5&&i==2){ vec2 z=vec2(p.x*90.,p.y*170.); float e=b1(floor(z)); c+=m*step(.9,e)*smoothstep(.42,.1,length(fract(z)-.5))*smoothstep(-.012,.006,p.y)*vec3(1.4,.85,.4); } }
      gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false; m.renderOrder = -5; m.uMont = uMont; m.uNeige = uNeige; S.add(m); return m;
}
// l'eau : reflets du ciel, rides, chemin de lumière sous l'astre
const mer = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vM; void main(){ vM=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vM,1.); }', fragmentShader: `varying vec3 vM; uniform float uT,uNuit; uniform vec3 uHaut,uBas,uProf,uClair,uSol,uAstre; ${BRUIT}
    float ho(vec2 p){ return bn(p*vec2(.5,1.1)+vec2(uT*.25,uT*.5))+.5*bn(p*vec2(1.4,2.6)+vec2(-uT*.4,uT*.7)); }
    void main(){ vec2 p=vM.xz; float D=length(cameraPosition-vM),h=ho(p); vec3 n=normalize(vec3(h-ho(p+vec2(.2,0.)),.5+D*.012,h-ho(p+vec2(0.,.2)))),v=normalize(cameraPosition-vM),r=reflect(-v,n); float f=.16+.84*pow(1.-max(dot(n,v),0.),3.); vec3 c=mix(uProf*.8,uProf*1.8+.02,h*.65); c=mix(c,mix(uBas,mix(uClair,uHaut,smoothstep(.2,.7,r.y)),smoothstep(.0,.3,r.y)),f*.62);
      vec3 A=normalize(uAstre); float s=max(dot(normalize(vec3(r.x,abs(r.y),r.z)),A),0.); c+=uSol*(pow(s,40.)*.9+pow(s,8.)*.1+step(1.02,h)*pow(s,14.)*1.6); c+=vec3(1.)*smoothstep(1.2,1.36,h)*.3*(1.-uNuit*.5)*smoothstep(60.,10.,D); c=mix(c,uBas,smoothstep(70.,190.,D)*.7); gl_FragColor=vec4(c,1.); }` })); return m; };

/* ── Sols ── */
const SOLS = [
  // dalles de terre cuite, joints clairs, ombres de feuillage qui bougent
  () => greffe(new THREE.MeshPhysicalMaterial({ roughness: .62, clearcoat: .25, clearcoatRoughness: .45, envMapIntensity: .6 }), { couleur: `vec2 q=vM.xz*vec2(1.05,1.05); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q),f=abs(fract(q)-.5); float j=smoothstep(.455,.485,max(f.x,f.y)+.012*bn(vM.xz*9.)),r=b1(id); vec3 k=mix(vec3(.80,.47,.35),vec3(.92,.62,.46),r); k=mix(k,vec3(.95,.74,.58),step(.86,b1(id+7.))); k*=.86+.26*bf(vM.xz*2.6+id)+.10*bn(vM.xz*22.); k=mix(k,vec3(.93,.76,.60)*(.85+.2*bn(vM.xz*12.)),j);
      float o=bf(vM.xz*vec2(.8,1.1)+vec2(sin(uT*.5)*.12,uT*.03)); k*=mix(vec3(.80,.70,.88),vec3(1.06,1.03,.98),smoothstep(.40,.56,o)); k*=1.-.28*smoothstep(3.9,4.8,abs(vM.x)); diffuseColor.rgb=k*k;` }),
  // pont verni : lattes, joints noirs, flaques de lumière chaude des lanternes
  () => greffe(new THREE.MeshPhysicalMaterial({ roughness: .3, clearcoat: .85, clearcoatRoughness: .2, envMapIntensity: .9 }), { couleur: `float lx=vM.x*2.6,i=floor(lx),fx=abs(fract(lx)-.5); float lz=vM.z*.22+b1(vec2(i,3.))*7.,fz=abs(fract(lz)-.5); float r=b1(vec2(i,floor(lz))); vec2 w=vec2(vM.x*7.,vM.z*.55)+r*19.; float v=bf(w+bf(w*.5)*1.6); vec3 k=mix(vec3(.52,.31,.24),vec3(.84,.56,.38),.25+.5*r+.35*sin(v*22.)*.5); k*=.85+.3*bn(vec2(vM.x*60.,vM.z*2.)); k=mix(k,vec3(.13,.09,.16),max(smoothstep(.452,.478,fx),smoothstep(.493,.497,fz))); k*=1.-.35*smoothstep(3.6,4.7,abs(vM.x)); diffuseColor.rgb=k*k*1.25;`,
      sortie: 'float ec=mod(vM.z,8.)-4.; vec2 e1=vec2(abs(vM.x)-4.5,ec); outgoingLight+=diffuseColor.rgb*vec3(1.7,.85,.36)*exp(-dot(e1,e1)*.16)*1.5;' }),
  // planches blondes, neige poussée sur les bords, traces de givre
  () => greffe(new THREE.MeshPhysicalMaterial({ roughness: .55, clearcoat: .3, clearcoatRoughness: .4, envMapIntensity: .55 }), { couleur: `float lz=vM.z*1.9,i=floor(lz),fz=abs(fract(lz)-.5),lx=vM.x*.21+b1(vec2(i,5.))*5.,fx=abs(fract(lx)-.5),r=b1(vec2(i,floor(lx))); vec2 w=vec2(vM.z*7.,vM.x*.6)+r*17.; float v=bf(w+bf(w*.5)*1.6); vec3 k=mix(vec3(.80,.50,.32),vec3(.96,.70,.47),.3+.45*r+.16*sin(v*24.)); k*=.9+.18*bn(vec2(vM.z*60.,vM.x*2.)); k=mix(k,vec3(.42,.25,.24),max(smoothstep(.455,.48,fz),smoothstep(.494,.498,fx)));
      float n=bf(vM.xz*.9)*1.5+bn(vM.xz*4.)*.22,b=smoothstep(3.1,4.5,abs(vM.x)+n*1.3-.75); b=max(b,smoothstep(.74,.80,bf(vM.xz*.55+9.))*.8); vec3 ne=mix(vec3(.80,.87,1.),vec3(1.),bn(vM.xz*3.)); ne+=.5*step(.985,b1(floor(vM.xz*46.)))*step(.3,sin(uT*2.+vM.x*9.)); k=mix(k,ne,b); diffuseColor.rgb=k*k;` }),
];

/* ── Bas-côtés ── */
const S1 = [-1, 1];
function terrasse(G, i, leger) { // à gauche la mer, à droite le jardin ; muret, jardinières, treille de glycine
  const L = [], Fe = new Feuilles(), b = [], w = [], v = [], q = leger ? .5 : 1, X = M + .28;
  for (const s of S1) for (let k = 0; k < TR / 1.0; k++) { const z = -k - .5, h = .3; for (let e = 0; e < 2; e++) b.push(F(pave(.42 + rnd(-.03, .03), h, .96 + rnd(-.02, .02), .06, 1, 1), tire(['#f0cfa8', '#e6bd94', '#f6dcbc', '#dfb18c']), [s * X, .16 + e * .3, z + (e ? .45 : 0)])); if (k % 2) b.push(F(pave(.58, .1, 1.98, .04, 1, 1), '#fff0da', [s * X, .67, z + .5])); }
  // pots et massifs sur le muret
  for (const s of S1) for (let k = 0; k < 4; k++) { const z = -1.5 - k * 4 - rnd(0, 1.2), t = tire(['rose', 'corail', 'blanc', 'lilas']); v.push(F(tour([[.01, 0], [.2, 0], [.29, .3], [.33, .32], [.33, .38], [.27, .38], [.25, .3]], 26), tire(['#d9744a', '#4f9fc0', '#e8925c']), [s * X, .72, z])); buisson(L, Fe, s * X, 1.05, z, .36, t, 1, 110 * q); buisson(L, Fe, s * (X + .05), 1.02, z + .3, .22, 'haie', 0, 50 * q); }
  // treille : poteaux, poutres et grappes, des deux côtés
  for (const s of S1) { const x = s * (M + .95); if (s < 0 && i % 2) continue; for (const z of [-1, -9]) { w.push(F(pave(.24, 3.7, .24, .03), '#fff0de', [x, 1.85, z]), F(pave(.36, .5, .36, .04), '#f4d9bc', [x, .25, z]), F(pave(2.3, .16, .18, .03), '#fff0de', [x + s * .3, 3.75, z])); } w.push(F(pave(.16, .2, TR, .03), '#f7e2cb', [x - s * .5, 3.88, -8]), F(pave(.16, .2, TR, .03), '#f7e2cb', [x + s * .75, 3.88, -8]));
    for (let k = 0; k < 7; k++) { const z = -1.2 - k * 2.25; Fe.boules([[x + rnd(-.5, .6), 4.0, z, .72]], 58 * q, .5, TONS.haie, 0, .02); grappes(Fe, x - s * rnd(-.1, .45), 3.7, z, 3, q); L.push(pose(peint(new THREE.IcosahedronGeometry(.45, 1), '#3f9050'), x, 4.0, z)); } }
  // jardin à droite, pente fleurie vers la mer à gauche
  const es = ['rose', 'vert', 'blanc', 'or', 'frais', 'lilas']; for (let k = 0; k < 4; k++) { const z = -2 - k * 4 + rnd(-1, 1); arbre(L, Fe, 10.5 + rnd(0, 8), -.3, z, rnd(1, 1.5), es[(i * 2 + k) % 6], .3 * q); if (k % 2) arbre(L, Fe, 21 + rnd(0, 8), -.3, z, rnd(1.3, 1.9), es[(i + k * 3) % 6], .14 * q); }
  if (i % 2) for (const z of [-4, -11]) { const x = -8.2 - rnd(0, 1.4); for (let e = 0; e < 7; e++) Fe.boules([[x, .0 + e * .72, z, .62 - e * .075]], 44 * q, .42, TONS.sapin, 0, .015); L.push(pose(peint(new THREE.ConeGeometry(.52, 5.2, 10), '#246a55'), x, 2.0, z)); }
  for (let k = 0; k < 9; k++) { const z = -rnd(0, TR), t = tire(['rose', 'lilas', 'frais', 'corail', 'glycine', 'blanc', 'haie']); buisson(L, Fe, 7.3 + rnd(0, 2.4), -.15, z, rnd(.5, .95), t, ['frais', 'haie'].includes(t) ? 0 : 1, 100 * q); const u = tire(['rose', 'haie', 'corail', 'olive']); buisson(L, Fe, -6.9 - rnd(0, 2.2), -.5, -rnd(0, TR), rnd(.5, .9), u, ['haie', 'olive'].includes(u) ? 0 : 1, 90 * q); }
  poser(G, L, Fe); const me = (l, m) => G.add(maille(unir(l), m)); me(b, MAT); me(v, GLACE); me(w, BOIS);
  const pre = maille(nappe((u, a) => [5.3 + a * 60, -.12 + .5 * a * a * 6 + .15 * Math.sin(u * PI * 4 + a * 20) * Math.min(1, a * 6), -TR * u + .01], 20, 24), matieres().pre); { const n = pre.geometry.attributes.position, c = []; for (let k = 0; k < n.count; k++) C('#7fbf45').lerp(C('#4f9f55'), .5 + .5 * Math.sin(n.getX(k) * .4)).toArray(c, k * 3); pre.geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const pe = pre.geometry.clone(), pp = pe.attributes.position; for (let k = 0; k < pp.count; k++) { const a = (pp.getX(k) - 5.3) / 60; pp.setXYZ(k, -5.3 - a * 6.5, -.12 - 5.2 * a ** 1.5 - .12 * Math.sin(k), pp.getZ(k)); } pe.index.array.reverse(); pe.computeVertexNormals(); G.add(pre, maille(pe, matieres().pre)); }
  const H = [], Fl = []; for (let k = 0; k < 260 * q; k++) { const x = 5.7 + rnd(0, 1) ** 1.5 * 9; H.push([x, -.12, -rnd(0, TR), rnd(.4, .8), tire(['#8bd043', '#66bd4c', '#b2e052'])]); } for (let k = 0; k < 70 * q; k++) Fl.push([5.8 + rnd(0, 6), -.1, -rnd(0, TR), rnd(1, 1.7), tire(['#ff8fb1', '#ffffff', '#ffd45e', '#b79bff'])]); semer(G, H, Fl);
}
function bateau(G, i, leger) { // bastingage blanc, lanternes, bouées, palmiers en pot, transats
  const b = [], o = [], v = [], L = [], Fe = new Feuilles(), q = leger ? .5 : 1, X = M;
  for (const s of S1) {
    b.push(F(pave(.5, .5, TR, .05), '#f4f0ff', [s * (X + .22), .1, -8]), F(pave(.34, .1, TR, .04), '#b5673e', [s * (X + .15), 1.12, -8])); for (const y of [.5, .72, .93]) b.push(F(rouleau(.022, .022, TR, 8), '#ffffff', [s * (X + .15), y, -8], { r: [PI / 2, 0, 0] })); for (let k = 0; k < 8; k++) b.push(F(tour([[.09, 0], [.05, .06], [.035, .3], [.055, .5], [.035, .7]], 14), '#ffffff', [s * (X + .15), .36, -1 - k * 2]));
    b.push(F(pave(.16, 5, TR, .02), '#3a3f9a', [s * (X + .5), -2.3, -8]), F(pave(.18, .2, TR, .02), '#ffcf7a', [s * (X + .51), -.35, -8]));
    for (const z of [-4, -12]) { const x = s * (X + .15); b.push(F(tour([[.15, 0], [.09, .08], [.05, .3], [.045, 2.1], [.09, 2.16], [.03, 2.2]], 18), '#f7e3c4', [x, 1.12, z])); o.push(F(tour([[.13, 0], [.15, .03], [.15, .05]], 18), '#ffcf7a', [x, 3.3, z]), F(tour([[.19, 0], [.1, .12], [.02, .2]], 18), '#ffcf7a', [x, 3.72, z])); const g = new THREE.Mesh(boule(.19, 20), LAMPE()); g.position.set(x, 3.53, z); const h = eclat('#ff9f4a', 3.4, .62), h2 = eclat('#ffd9a0', 1.1, .7); h.position.copy(g.position); h2.position.copy(g.position); G.add(g, h, h2); G.lampes.push(h); }
    // bouée ou guirlande de fanions
    const zb = -8 + (i % 2 ? 1.2 : -1); b.push(F(tore(.34, .1, 36, 14), '#fff', [s * (X - .05), .72, zb], { r: [0, PI / 2, 0], fn: (c, x, y) => { if (Math.sin(Math.atan2(y, x) * 4) > .3) c.set('#ff5a5a'); } }));
    for (const z of [-1.6, -14.4]) { const x = s * (X + .75), P = [x - s * .6, z]; v.push(F(tour([[.01, 0], [.2, 0], [.27, .4], [.3, .42], [.3, .48], [.25, .48]], 26), i % 2 ? '#ff8a6a' : '#4fa0d8', [P[0] + s * .12, .34, z])); for (let k = 0; k < 9; k++) { const a = k * .7, r = .55 + .2 * (k % 2); L.push(F(nappe((u, w) => { const e = (w - .5) * .17 * Math.sin(PI * Math.min(1, u * .9 + .1)), R = u * r, y = .85 + .75 * u - .95 * u * u * (k % 2 ? 1 : .7); return [P[0] + s * .12 + Math.cos(a) * R - Math.sin(a) * e, y, z + Math.sin(a) * R + Math.cos(a) * e]; }, 7, 2), k % 3 ? '#3f9f6a' : '#7fd07a')); } }
    const fan = []; for (let k = 0; k < 16; k++) { const z = -4 - 8 * k / 16, a = k / 16, y = 3.3 - .9 * 4 * a * (1 - a); fan.push(F(nappe((u, w) => [s * (X + .15), y - w * .3, z - .1 - (u - .5) * .3 * (1 - w) - .1], 2, 3), ['#ff6f61', '#ffd27a', '#6fb8ff', '#ff9fc4'][k % 4])); } b.push(...fan, F(tube(Array.from({ length: 11 }, (_, k) => [s * (X + .15), 3.3 - .9 * 4 * (k / 10) * (1 - k / 10), -4 - .8 * k]), .012, 30, 4), '#fff'));
  }
  const me = (l, m) => l.length && G.add(maille(unir(l), m)); me(b, VERNIS); me(o, ACIER); me(v, GLACE); me(L, MAT);
}
let mLp; const LAMPE = () => mLp ||= new THREE.MeshBasicMaterial({ color: C('#ffd08a').multiplyScalar(1.9) });
function neige(G, i, leger) { // clôture enneigée, sapins, chalets aux fenêtres allumées, bonshommes de neige
  const L = [], Fe = new Feuilles(), b = [], n = [], q = leger ? .5 : 1, X = M + .15;
  for (const s of S1) {
    for (let k = 0; k < 8; k++) { const z = -1 - k * 2; b.push(F(pave(.17, 1.05, .17, .03), '#b5764a', [s * X, .5, z])); n.push(F(boule(.15, 14), '#ffffff', [s * X, 1.05, z], { s: [1, .62, 1] })); } for (const y of [.42, .82]) { b.push(F(pave(.09, .15, TR, .03), '#c9865a', [s * X, y, -8])); n.push(F(tube(Array.from({ length: 17 }, (_, k) => [s * X, y + .09 + .015 * Math.sin(k * 1.9 + s), -k]), .055, 48, 7), '#fbfdff')); }
    n.push(F(nappe((u, v) => { const a = v * PI * .5; return [s * (X - .42 + v * 1.9), .34 * Math.sin(a) * (.8 + .35 * Math.sin(u * 22 + s) * Math.sin(u * PI * 2 + 1)) - .02, s > 0 ? -TR * u : -TR * (1 - u)]; }, 44, 8), '#fafcff'));
    for (let k = 0; k < 3; k++) { const z = -2 - k * 5 - rnd(0, 2); sapin(L, Fe, s * (7.6 + rnd(0, 1.8)), .1, z, rnd(.75, 1.15), q); if (k < 2) sapin(L, Fe, s * (13 + rnd(0, 7)), .4, z - 2, rnd(1.2, 1.8), .5 * q); }
    const zl = s < 0 ? -4 : -12, xl = s * (X + .5); b.push(F(tour([[.13, 0], [.08, .1], [.045, .4], [.04, 2.5], [.08, 2.55]], 16), '#4a5a8a', [xl, 0, zl]), F(tour([[.2, 0], [.12, .1], [.02, .16]], 6), '#4a5a8a', [xl, 2.95, zl])); n.push(F(boule(.19, 14), '#fff', [xl, 3.08, zl], { s: [1, .4, 1] })); const g = new THREE.Mesh(tour([[.09, 0], [.15, .38]], 6), LAMPE()); g.position.set(xl, 2.57, zl); const h = eclat('#ffb45c', 1.7, .4); h.position.set(xl, 2.76, zl); G.add(g, h);
  }
  // un chalet d'un côté, un bonhomme de neige de l'autre
  const s = i % 2 ? 1 : -1, x = s * 11.2, z = -8; { const c = [], W = 4.2, D = 4.6; for (let k = 0; k < 9; k++) c.push(F(rouleau(.17, .17, D, 10), k % 2 ? '#b5683f' : '#c67a4c', [x - s * W / 2, .3 + k * .3, z], { r: [PI / 2, 0, 0] })); c.push(F(pave(W - .1, 2.9, D - .2, .05), '#a85f3a', [x, 1.5, z])); for (const e of S1) c.push(F(new THREE.CylinderGeometry(.01, 2.32, 1.5, 4, 1).rotateY(PI / 4), '#b5683f', [x, 3.6, z + e * .8], { s: [1.0, 1, 1.0] })); b.push(...c);
    for (const e of S1) n.push(F(pave(3.5, .3, D + 1, .12), '#fbfdff', [x + e * 1.35, 3.78, z], { r: [0, 0, -e * .6] })); b.push(F(pave(.6, 1.5, .6, .05), '#c98a78', [x + .8, 4.4, z + 1])); n.push(F(pave(.74, .2, .74, .08), '#fff', [x + .8, 5.2, z + 1]));
    for (const e of [-1.2, 1.2]) { const f = new THREE.Mesh(pave(.05, .85, .8, .02), LAMPE()); f.position.set(x - s * (W / 2 + .17), 1.75, z + e); G.add(f); b.push(F(pave(.09, .95, .07, .02), '#fff0de', [x - s * (W / 2 + .2), 1.75, z + e]), F(pave(.09, .07, .9, .02), '#fff0de', [x - s * (W / 2 + .2), 1.75, z + e]), ...S1.map(d => F(pave(.07, .95, .3, .02), ['#e2574a', '#4a9f8a'][i >> 1], [x - s * (W / 2 + .2), 1.75, z + e + d * .6]))); n.push(F(pave(.24, .12, 1.0, .05), '#fff', [x - s * (W / 2 + .2), 1.28, z + e])); const h = eclat('#ffb45c', 2.4, .35); h.position.set(x - s * (W / 2 + .5), 1.75, z + e); G.add(h); }
    G.fumee = P3(x + .8, 5.5, z + 1); }
  { const a = -s * 6.6, c = -7.4 + rnd(-1, 1), v = []; n.push(F(boule(.52, 24), '#fff', [a, .5, c]), F(boule(.38, 22), '#fff', [a, 1.18, c]), F(boule(.28, 20), '#fff', [a, 1.7, c])); v.push(F(new THREE.ConeGeometry(.05, .3, 10), '#ff8a3c', [a + s * .33, 1.7, c + .1], { r: [0, 0, -s * PI / 2] }), F(tore(.27, .075, 24, 8), '#e2405a', [a, 1.45, c], { r: [PI / 2, 0, 0] }), F(rouleau(.2, .22, .3, 18), '#3a3f6a', [a, 2.03, c]), F(rouleau(.34, .34, .04, 20), '#3a3f6a', [a, 1.88, c])); for (const e of S1) v.push(F(boule(.035, 10), '#2a2440', [a + s * .25, 1.8, c + e * .1])); G.add(maille(unir(v), VERNIS)); }
  poser(G, L, Fe); G.add(maille(unir(b), BOIS), maille(unir(n), CREME));
  for (const e of S1) { const g = nappe((u, v) => [e * (X + .9 + v * 60), .1 + 5 * v * v * 3 + .16 * Math.sin(u * PI * 4) * Math.sin(v * 40) * Math.min(1, v * 9), e > 0 ? -TR * u + .01 : -TR * (1 - u) - .01], 16, 24), t = maille(g, MNEIGE()); G.add(t); }
}
let mNe; const MNEIGE = () => mNe ||= greffe(new THREE.MeshStandardMaterial({ color: '#fbfdff', roughness: .8, envMapIntensity: .5, side: 2 }), { couleur: 'float ne=bf(vM.xz*.5); diffuseColor.rgb*=mix(vec3(.84,.89,1.),vec3(1.03),ne+.15); diffuseColor.rgb+=.4*step(.987,b1(floor(vM.xz*30.)))*step(.2,sin(uT*2.+vM.x*7.));' });
const COTES = [terrasse, bateau, neige];

/* ── Pétales, lucioles ou flocons : ils suivent la caméra ── */
function poussiere(S, leger) {
  const n = leger ? 140 : 300, p = new Float32Array(n * 3).map(() => Math.random()), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const u = { uT: U.uT, uC: { value: C('#fff') }, uC2: { value: C('#fff') }, uK: { value: new THREE.Vector4(.3, 9, 0, 1) }, uO: { value: P3() }, uEch: { value: 800 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `uniform float uT,uEch; uniform vec4 uK; uniform vec3 uO; varying float vA,vR; void main(){ vec3 B=vec3(22.,9.,30.),q=position; float s=.6+.8*fract(q.x*37.); q=q*B; q.y-=uT*uK.x*s; q.x+=sin(uT*.7*s+q.z)*.8+uT*uK.z; q.z+=cos(uT*.5*s+q.x)*.5; q=mod(q-uO,B)+uO-vec3(11.,.5,24.); vec4 m=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; vR=fract(position.y*51.)*6.28+uT*s*1.4; vA=mix(1.,.5+.5*sin(uT*2.2*s+position.z*40.),uK.w)*smoothstep(1.5,4.5,-m.z)*smoothstep(-.1,.5,q.y); gl_PointSize=uK.y*s*uEch/900./-m.z*8.; }`,
    fragmentShader: `uniform vec3 uC,uC2; uniform vec4 uK; varying float vA,vR; void main(){ vec2 p=gl_PointCoord-.5; float a; if(uK.w>.5) a=pow(max(0.,1.-length(p)*2.),2.2)*1.6; else if(uK.z>.2){ float c=cos(vR),s=sin(vR); p=mat2(c,-s,s,c)*p; p.y*=1.6+.8*sin(vR*1.7); a=smoothstep(.46,.38,length(p)); } else a=smoothstep(.5,.2,length(p)); gl_FragColor=vec4(mix(uC,uC2,smoothstep(-.3,.3,p.x)),a*vA*.92); if(gl_FragColor.a<.01) discard; }` })); m.frustumCulled = false; m.renderOrder = 4; S.add(m); m.u = u; return m;
}
const GRAINS = [['#ff9fd0', '#f0c8ff', .38, 13, .28, 0], ['#ffd27a', '#ffe9b0', .05, 13, .05, 1], ['#ffffff', '#ffffff', .75, 7.5, .1, 0]];

export function creerLieux(R, S, leger) {
  const voute = ciel(S), eau = mer(); eau.position.y = -5; S.add(eau); const hemi = new THREE.HemisphereLight(), sol = new THREE.DirectionalLight(), contre = new THREE.DirectionalLight(), chaud = new THREE.PointLight('#ffa85c', 0, 11, 1.6); S.fog = new THREE.Fog('#fff', 30, 110);
  sol.castShadow = true; sol.shadow.mapSize.setScalar(leger ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -13, right: 13, top: 17, bottom: -13, near: 1, far: 50 }); sol.shadow.bias = -.0005; sol.shadow.normalBias = .035; sol.shadow.radius = 5; S.add(hemi, sol, sol.target, contre, contre.target, chaud);
  const plancher = new THREE.Mesh(new THREE.PlaneGeometry(2 * M + .7, 130).rotateX(-PI / 2), null); plancher.receiveShadow = true; S.add(plancher); const poudre = poussiere(S, leger), faits = [], pm = new THREE.PMREMGenerator(R); let L = -1, cur = null;
  const D = { get L() { return L; }, sol, poudre,
    aller(l) { // premier passage : on construit ; ensuite, on ressort le même décor
      if (cur) cur.G.visible = false; L = l; const A = AMB[l]; [[U.uHaut, 'haut'], [U.uClair, 'clair'], [U.uBas, 'bas'], [U.uSol, 'sol'], [U.uProf, 'eau']].forEach(([u, k]) => u.value.set(A[k])); U.uNuit.value = A.nuit; U.uAstre.value.set(...A.astre).normalize(); voute.uMont.value.set(A.mont); voute.uNeige.value = l === 2 ? 1 : 0;
      hemi.color.set(A.hemi[0]); hemi.groundColor.set(A.hemi[1]); hemi.intensity = A.hemi[2]; sol.color.set(A.lampe[0]); sol.intensity = A.lampe[1]; contre.color.set(A.contre[0]); contre.intensity = A.contre[1]; chaud.intensity = l === 1 ? 15 : 0; S.fog.color.set(A.brume[0]); S.fog.near = A.brume[1]; S.fog.far = A.brume[2]; eau.visible = l < 2;
      const g = GRAINS[l], u = poudre.u; u.uC.value.set(g[0]); u.uC2.value.set(g[1]); u.uK.value.set(g[2], g[3], g[4], g[5]);
      cur = faits[l]; if (!cur) { const G = new THREE.Group(), T = Array.from({ length: NT }, (_, i) => { const t = new THREE.Group(); t.lampes = []; COTES[l](t, i, leger); tous(t); G.add(t); return t; }); for (let i = NT; i < NP; i++) { const t = T[i % NT].clone(); G.add(t); T.push(t); } S.add(G);
        const E = new THREE.Scene(); E.add(new THREE.Mesh(voute.geometry, voute.material)); const p = (c, k, x, y, z, a, b) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(a, b), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: 2 })); q.position.set(x, y, z); q.lookAt(0, 0, 0); E.add(q); }; p(A.lampe[0], l === 1 ? 2.2 : 4.5, -40, 45, 10, 34, 24); p('#fff', 1.4, 44, 38, -10, 16, 26); if (l === 1) for (let k = 0; k < 6; k++) p('#ffb060', 9, (k % 2 ? 1 : -1) * 26, 14, -30 + k * 14, 5, 5); const s = new THREE.Mesh(new THREE.CircleGeometry(280, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: A.hemi[1] })); s.position.y = -12; E.add(s);
        cur = faits[l] = { G, T, sol: SOLS[l](), env: pm.fromScene(E, .02, .1, 900).texture }; } cur.G.visible = true; plancher.material = cur.sol; S.environment = cur.env; S.environmentIntensity = A.env; },
    tick(z, x, cam) { // z : position du serveur
      const A = AMB[L], z0 = Math.ceil((z + 13) / TR); cur.T.forEach((t, i) => { t.position.z = (z0 - (((z0 - i) % NP) + NP) % NP) * TR; }); plancher.position.z = z - 50; voute.position.copy(cam.position); eau.position.z = z - 60; poudre.u.uO.value.set(cam.position.x, 0, z - 2); chaud.position.set(x + 1.2, 3.2, z + 1.4);
      const d = A.lampe[2]; sol.target.position.set(0, 0, z - 4.5); sol.position.set(d[0], d[1] + 3, z - 4.5 + d[2]); contre.target.position.copy(sol.target.position); contre.position.set(-d[0], 5, z + 8);
      for (const t of cur.T) t.lampes?.forEach((h, i) => { h.material.opacity = .56 + .07 * Math.sin(U.uT.value * 3 + i * 2); }); },
    get image() { return AMB[L].image; } };
  return D;
}
