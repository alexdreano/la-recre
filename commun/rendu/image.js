// L'image finale, commune aux jeux en 3D : la scène est dessinée à part, ses lointains sont adoucis, ses lumières rayonnent, puis les couleurs sont étalonnées.
// Ici la mécanique, la même partout ; chaque jeu garde ses distances, ses réglages et ses effets dans son propre image.js.
import * as THREE from 'three';

// de combien un point est loin (0 à 1), selon sa distance et trois paliers
export const LOIN = 'float loin(vec2 u){ float d=dist(u); return .35*smoothstep(net.x,net.y,d)+.65*smoothstep(net.y,net.z,d); }';
// la même chose, et le bas du décor se fond aussi sous une certaine hauteur
export const LOIN_ET_BAS = 'uniform mat4 inv; uniform float bas; float loin(vec2 u){ float d=dist(u); vec4 m=inv*vec4(u*2.-1.,texture2D(tP,u).x*2.-1.,1.); return max(.35*smoothstep(net.x,net.y,d)+.65*smoothstep(net.y,net.z,d),bas*smoothstep(-.75,-1.7,m.y/m.w)); }';
// et ce qui est tout près de la caméra (quatrième palier)
export const LOIN_ET_PRES = 'float loin(vec2 u){ float d=dist(u); return max(.4*smoothstep(net.x,net.y,d)+.6*smoothstep(net.y,net.z,d),smoothstep(net.w,net.w*.62,d)); }';

/* loin   : le calcul de l'éloignement (LOIN, ou celui du jeu)     flou  : ses réglages en plus, { nom: valeur }
   lisse  : échantillons par point pour les bords                  part  : les lointains sont calculés sur une image `part` fois plus petite
   uni    : réglages en plus pour la dernière passe                 filer : couleurs avant les lointains   teinter : après les lueurs   cadrer : le bord assombri */
export function creerChaine(R, leger, { loin: eloigne = LOIN, flou: enPlus = () => ({}), lisse = 4, part = 2, uni = {}, filer = '', teinter = '', cadrer = '' } = {}) {
  if (R.rust) return R.rust.chaine(R);
  const cible = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }), pres = eloigne === LOIN_ET_PRES;
  const A = cible({ depthBuffer: true, samples: lisse }), loin = cible(), flou = cible(), q1 = cible(), q2 = cible(), h1 = cible(), h2 = cible(); A.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const S = new THREE.Scene(), ecran = new THREE.Mesh(g); ecran.frustumCulled = false; S.add(ecran);
  const passe = (uni, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(uni).map(([k, v]) => [k, { value: v }])), vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; ' + f });
  const PROF = `uniform sampler2D tP; uniform vec2 cz; uniform ${pres ? 'vec4' : 'vec3'} net; float dist(vec2 u){ float z=texture2D(tP,u).x*2.-1.; return 2.*cz.x*cz.y/(cz.y+cz.x-z*(cz.y-cz.x)); } ${eloigne}`;
  const profil = () => ({ tC: null, tP: A.depthTexture, cz: new THREE.Vector2(1, 900), net: pres ? new THREE.Vector4() : new THREE.Vector3(), ...enPlus() }), sorte = { number: 'float', object: 'vec3' };
  const p = {
    // on ne garde que ce qui est loin : le premier plan ne bave pas sur le fond
    loin: passe(profil(), PROF + 'uniform sampler2D tC; void main(){ float l=loin(v); gl_FragColor=vec4(min(texture2D(tC,v).rgb,vec3(6.))*l,l); }'),
    flou: passe({ tC: null, px: new THREE.Vector2(), r: 5 }, `uniform sampler2D tC; uniform vec2 px; uniform float r; void main(){ vec4 s=texture2D(tC,v); float k=max(s.a,.25); for(int i=1;i<${leger ? 14 : 26};i++){ float f=float(i),a=f*2.39996,d=sqrt(f/${leger ? '14.' : '26.'}); s+=texture2D(tC,v+vec2(cos(a),sin(a))*d*r*k*px); } gl_FragColor=s; }`),
    vif: passe({ tC: null, px: new THREE.Vector2() }, 'uniform sampler2D tC; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec3 a=min(texture2D(tC,v+px*vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)).rgb,vec3(8.)); float m=max(a.r,max(a.g,a.b)); c+=a*smoothstep(.92,1.7,m)/(1.+m*.25); } gl_FragColor=vec4(c*.25,1.); }'),
    gauss: passe({ tC: null, px: new THREE.Vector2() }, 'uniform sampler2D tC; uniform vec2 px; void main(){ vec3 c=texture2D(tC,v).rgb*.2; c+=(texture2D(tC,v+px*1.4).rgb+texture2D(tC,v-px*1.4).rgb)*.24; c+=(texture2D(tC,v+px*3.3).rgb+texture2D(tC,v-px*3.3).rgb)*.115; c+=(texture2D(tC,v+px*5.3).rgb+texture2D(tC,v-px*5.3).rgb)*.045; gl_FragColor=vec4(c,1.); }'),
    fin: passe({ ...profil(), tL: null, tQ: null, tH: null, eclat: .8, sat: 1.12, ombre: new THREE.Color('#2a1a5c'), rap: 1, ...uni }, PROF + `uniform sampler2D tC,tL,tQ,tH; uniform float eclat,sat,rap; uniform vec3 ombre; ${Object.entries(uni).map(([k, v]) => `uniform ${sorte[typeof v]} ${k};`).join(' ')}
      void main(){ vec3 c=texture2D(tC,v).rgb; vec4 f=texture2D(tL,v); float l=loin(v); ${filer} if(f.a>.01) c=mix(c,f.rgb/f.a,smoothstep(.02,.45,l));
        c+=(texture2D(tQ,v).rgb*.55+texture2D(tH,v).rgb*.75)*eclat; float y=dot(c,vec3(.25,.6,.15)); c=max(mix(vec3(y),c,sat),0.); c=mix(c,c*c*(3.-2.*min(c,1.)),.16*step(max(c.r,max(c.g,c.b)),1.));
        ${teinter} vec2 w=(v-.5)*vec2(min(rap,1.4),1.); ${cadrer} c=mix(c,c*mix(ombre,vec3(1.),.45),smoothstep(.42,1.,length(w))*.55); gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/255.; }`),
  };
  let W = 4, H = 4; const tirer = (m, t) => { ecran.material = m; R.setRenderTarget(t); R.render(S, cam); }, tailles = [[loin, part], [flou, part], [q1, 4], [q2, 4], [h1, 10], [h2, 10]];
  const gs = (a, b, x, y) => { p.gauss.uniforms.tC.value = a.texture; p.gauss.uniforms.px.value.set(x / b.width, y / b.height); tirer(p.gauss, b); };
  return {
    A, // où dessiner la scène, avant de finir l'image
    get W() { return W; }, get H() { return H; },
    taille(w, h) { W = w; H = h; A.setSize(w, h); for (const [t, k] of tailles) t.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); },
    // c : la caméra ; net : les paliers des lointains ; o : { flou, eclat, sat, ombre } du décor ; plus : les réglages propres au jeu
    finir(c, net, o, plus) {
      for (const m of [p.loin, p.fin]) { const u = m.uniforms; u.net.value.set(...net); u.cz.value.set(c.near, c.far); if (u.inv) { u.inv.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); u.bas.value = o.bas || 0; } }
      p.loin.uniforms.tC.value = A.texture; tirer(p.loin, loin);
      p.flou.uniforms.tC.value = loin.texture; p.flou.uniforms.px.value.set(1 / loin.width, 1 / loin.height); p.flou.uniforms.r.value = (o.flou ?? 3.2) * loin.height / 400; tirer(p.flou, flou);
      p.vif.uniforms.tC.value = A.texture; p.vif.uniforms.px.value.set(1 / W, 1 / H); tirer(p.vif, q1);
      gs(q1, q2, 1, 0); gs(q2, q1, 0, 1); gs(q1, h1, 1, 0); gs(h1, h2, 0, 1); gs(h2, h1, 1.6, 0); gs(h1, h2, 0, 1.6);
      const u = p.fin.uniforms; u.tC.value = A.texture; u.tL.value = flou.texture; u.tQ.value = q1.texture; u.tH.value = h2.texture; u.rap.value = W / H; u.eclat.value = o.eclat ?? .8; u.sat.value = o.sat ?? 1.12; if (o.ombre) u.ombre.value.set(o.ombre); for (const k in plus) u[k].value = plus[k]; tirer(p.fin, null);
    },
    destroy() { for (const t of [A, loin, flou, q1, q2, h1, h2]) t.dispose(); A.depthTexture.dispose(); for (const k in p) p[k].dispose(); g.dispose(); },
  };
}
// le bas du décor se fond : à donner à creerChaine avec LOIN_ET_BAS
export const BAS = { loin: LOIN_ET_BAS, flou: () => ({ inv: new THREE.Matrix4(), bas: 0 }) };

// le cas courant : une scène, une caméra. `paliers(d, o)` rend les distances où commence et finit le flou ; `plus(o)`, les réglages propres au jeu
export function imageSimple(R, leger, { paliers, plus, vider = false, ...suite }) {
  const { A, taille, finir, destroy } = creerChaine(R, leger, suite);
  return { A, taille, destroy, rendre(S, c, d, o = {}) { R.setRenderTarget(A); if (vider) R.clear(); R.render(S, c); finir(c, paliers(d, o), o, plus?.(o)); } };
}
