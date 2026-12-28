// Le moteur de dessin, sur la carte graphique. Tout est en « unités » de la table ; l'origine est au centre de la feuille.
// D : couleur de la surface (et part couverte) · M : matière (relief, peinture fraîche, paillettes, poudre ou buée essuyée) · A : aquarelle encore mouillée (pigment, eau) · S : le support nu (couleur, grain)
import * as THREE from 'three';
import { BRUIT } from './bois.js';

const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), borne = (v, a, b) => Math.max(a, Math.min(b, v)), DEMI = THREE.HalfFloatType;
export const PLEIN = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const MEL = 'vec3 mel(vec3 a,vec3 b,float k){ a=max(a,.012); b=max(b,.012); return mix(mix(a,b,k),exp(mix(log(a),log(b),k)),.8); }'; // mélange de pigments : jaune et bleu font du vert

/* ── La trace laissée par un outil en un point : une recette par matière ── */
const TRACES = {
  // le crayon n'accroche que les bosses du papier ; appuyé, il descend dans les creux
  crayon: { f: 'float f=n2(s*vec2(64.,57.))*.45+n2(s*128.)*.55, se=mix(.58,.2,P); float g=smoothstep(se-.12,se+.3,h*.46+f*.54); a=(1.-smoothstep(.3,1.,e))*g*mix(.2,.62,P);' },
  craie: { f: 'float f=n2(s*vec2(46.,52.))*.5+n2(s*118.)*.5, se=mix(.57,.33,P); float g=smoothstep(se-.05,se+.3,h*.4+f*.6); float b=e+(n2(s*26.+D.z*9.)-.5)*.22; a=(1.-smoothstep(.62,1.02,b))*g*mix(.24,.6,P);' },
  feutre: { max: 1, f: 'float fi=n2(s*vec2(38.,64.))*.6+n2(s*vec2(150.,90.))*.4; float b=e+(fi-.5)*boit; a=(1.-smoothstep(1.-flou/r,1.,b))*(.95+.05*fi)*mix(.93,1.,P);' },
  eau: { max: 1, f: 'float b=e+(n2(s*8.)-.5)*.3+(h-.5)*.22; a=1.-smoothstep(.72,1.,b);' },
  goutte: { max: 1, f: 'float an=atan(q.y,q.x); float b=e*(1.+.07*sin(an*3.+D.z*20.)+.035*sin(an*5.+D.z*50.)); a=1.-smoothstep(.86-flou/r,.92,b);' },
  gomme: { f: 'vec2 k=vec2(dot(q,D.xy),dot(q,vec2(-D.y,D.x))); a=(1.-smoothstep(.6,1.,length(k*vec2(1.,.92))))*(.22+.3*P)*(.72+.28*h);' },
  eponge: { f: 'float po=smoothstep(.2,.52,n2(q*4.+3.)*.6+n2(q*9.)*.4); a=(1.-smoothstep(.74,1.,e+(n2(q*3.)-.5)*.2))*(.18+.62*po)*.5;' },
  tampon: { max: 1, f: 'vec2 k=vec2(dot(q,D.xy),dot(q,vec2(-D.y,D.x))); vec2 t=k*.5+.5; float m=texture2D(tT,vec2((clamp(t.x,.01,.99)+D.w)/8.,clamp(t.y,.01,.99))).r*step(abs(t.x-.5),.49)*step(abs(t.y-.5),.49); float u=n2(s*7.+D.z*30.)*.6+n2(s*34.)*.4; a=smoothstep(.25,.6,m)*smoothstep(.02,.34,u*.68+h*.16+.16*P);' },
  paillette: { f: 'vec2 c=floor(s*58.); vec2 l=fract(s*58.)-.5; float n=h21(c+floor(D.z*97.)); a=step(1.-.2*P*(1.-e*e),n)*step(e,1.)*step(max(abs(l.x),abs(l.y)),.46);' },
  lisse: { max: 1, f: 'a=1.-smoothstep(.6,1.,e+(n2(s*20.)-.5)*.12);' },
};

export function creerEncre(R, { tactile }) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scP = new THREE.Scene(), carre = new THREE.PlaneGeometry(2, 2), ecran = new THREE.Mesh(carre); ecran.frustumCulled = false; scP.add(ecran);
  const mat = (uni, f, o = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: PLEIN, ...o, uniforms: Object.fromEntries(Object.entries(uni).map(([k, v]) => [k, { value: v }])), fragmentShader: BRUIT + MEL + 'varying vec2 v; ' + f });
  const melange = (s, d, sa = s, da = d, eq = THREE.AddEquation) => ({ blending: THREE.CustomBlending, blendSrc: s, blendDst: d, blendSrcAlpha: sa, blendDstAlpha: da, blendEquation: eq, blendEquationAlpha: eq });
  const { OneFactor: UN, ZeroFactor: ZERO, SrcAlphaFactor: SA, OneMinusSrcAlphaFactor: RSA, DstColorFactor: DC } = THREE;
  function tirer(m, rt, z, objet) {
    const o = objet || ecran; if (!objet) ecran.material = m; ecran.visible = !objet; if (objet) scP.add(objet); if (rt) { rt.scissorTest = !!z; if (z) rt.scissor.set(z.x, z.y, z.w, z.h); else rt.scissor.set(0, 0, rt.width, rt.height); }
    const a = R.autoClear; R.autoClear = false; R.setRenderTarget(rt); R.render(scP, cam); R.setRenderTarget(null); R.autoClear = a; if (objet) scP.remove(objet);
  }
  const rt = (w, h, type = DEMI, o = {}) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, ...o });
  const OCT = THREE.UnsignedByteType;

  let W = 0, H = 0, L = 1, h = 1, k = 1, T = {}, sup = null; const dim = V2(1, 1);
  const u8 = { tS: { value: null }, tD: { value: null }, tM: { value: null }, tA: { value: null }, dim: { value: dim }, px: { value: V2() } }; // partagés
  const lie = m => { for (const c in u8) if (c in m.uniforms) m.uniforms[c] = u8[c]; return m; };

  /* ── Traces : des centaines de points dessinés d'un seul coup dans un masque ── */
  const MAXT = 1600, gT = new THREE.InstancedBufferGeometry(); gT.setAttribute('position', carre.attributes.position); gT.setIndex(carre.index); const aP = new THREE.InstancedBufferAttribute(new Float32Array(MAXT * 4), 4), aD = new THREE.InstancedBufferAttribute(new Float32Array(MAXT * 4), 4); aP.setUsage(THREE.DynamicDrawUsage); aD.setUsage(THREE.DynamicDrawUsage); gT.setAttribute('aP', aP); gT.setAttribute('aD', aD);
  const tampons = { value: null }, boit = { value: .1 }, flou = { value: .01 }, traces = {};
  for (const n in TRACES) traces[n] = lie(new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, ...(TRACES[n].max ? melange(UN, UN, UN, UN, THREE.MaxEquation) : melange(UN, RSA)), uniforms: { tS: 0, dim: 0, tT: tampons, boit, flou },
    vertexShader: 'attribute vec4 aP,aD; uniform vec2 dim; varying vec2 q,s; varying vec4 D; varying float P,r; void main(){ q=position.xy*1.3; r=aP.z; s=aP.xy+q*r; D=aD; P=aP.w; gl_Position=vec4(s/dim*2.,0.,1.); }',
    fragmentShader: BRUIT + `varying vec2 q,s; varying vec4 D; varying float P,r; uniform sampler2D tS,tT; uniform vec2 dim; uniform float boit,flou; void main(){ float h=texture2D(tS,s/dim+.5).a,e=length(q),a=0.; ${TRACES[n].f} if(a<=.001) discard; gl_FragColor=vec4(a); }`,
  }));
  const nuee = new THREE.Mesh(gT, traces.crayon); nuee.frustumCulled = false;

  /* ── Du masque à la feuille ── */
  const DELTA = 'uniform sampler2D tD,tM,tS,m0,m1; uniform vec3 c; uniform float couvre,force,vitre; uniform vec4 mt; uniform int mode; float delta(){ float a=texture2D(m0,v).r,b=texture2D(m1,v).r; return clamp((b-a)/max(1.-a,.004),0.,1.); } ';
  const uC = () => ({ tD: null, tM: null, tS: null, m0: null, m1: null, c: new THREE.Color(), couvre: 0, force: 1, vitre: 0, mt: new THREE.Vector4(), mode: 0 });
  const poseD = lie(mat(uC(), DELTA + /* glsl */`void main(){ float d=delta(); vec4 D=texture2D(tD,v),S=texture2D(tS,v);
    if(mode==0){ vec3 t=mix(D.rgb*c,c,couvre); D.rgb=mix(D.rgb,t,d*force); D.a+=(1.-D.a)*d*force; }
    else if(mode==1){ D.rgb=mix(D.rgb,S.rgb,d*force); D.a*=1.-d*force; }
    else { vec2 n=floor(v*vec2(1900.,1500.)/7.); vec3 g=mix(c,vec3(1.,.96,.86),.12+.3*h21(n)); D.rgb=mix(D.rgb,g,d); D.a=max(D.a,d); }
    gl_FragColor=D; }`));
  const poseM = lie(mat(uC(), DELTA + /* glsl */`void main(){ float d=delta(); vec4 M=texture2D(tM,v);
    if(mode==0){ M.r=mix(M.r,mt.x<0.?M.r:mt.x*(.75+.25*texture2D(tS,v).a),d); M.g=mix(M.g,mt.y,d); M.b*=1.-d*mt.w; M.a=mix(M.a,vitre>.5?1.:mt.z,d); }
    else if(mode==1){ M.rgb*=1.-d*force; M.a=mix(M.a,vitre>.5?1.:M.a*(1.-force),d); }
    else { M.b=max(M.b,d); M.r=max(M.r,d*.3); M.g=mix(M.g,0.,d); if(vitre>.5) M.a=max(M.a,d); }
    gl_FragColor=M; }`));
  const copie = mat({ t: null }, 'uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,v); }');

  /* ── Le pinceau : 64 poils, chacun porte sa couleur et sa charge ; ils ramassent la peinture fraîche et la reposent plus loin ── */
  const NP = 64, RG = 8, poils = [rt(NP, RG), rt(NP, RG)], cote = new Array(RG).fill(0), CADRE = 'uniform vec2 dim,a,b,t,n; uniform float r,rang; ';
  const prise = lie(mat({ tB: null, tD: null, tM: null, dim: 0, a: V2(), b: V2(), t: V2(), n: V2(), r: 1, rang: 0, prend: .3, perte: .01, poudre: 0, vide: 0, src: new THREE.Vector4(), met: 0 }, 'uniform sampler2D tB,tD,tM; uniform float prend,perte,poudre,vide,met; uniform vec4 src; ' + CADRE + /* glsl */`void main(){
    float x=(v.x-.5)*2.,j=h21(vec2(floor(v.x*64.),3.)); vec4 B=texture2D(tB,vec2(v.x,(rang+.5)/8.));
    if(met>0.){ float w=clamp(met*(.75+.5*j),0.,1.); B=vec4(mel(B.rgb,src.rgb,B.a<.02&&vide<.5?1.:w),mix(B.a,src.a,met>=.99?1.:w)); gl_FragColor=B; return; }
    vec2 p=(b+n*x*r*.92+t*r*(j-.1)*.5)/dim+.5; vec4 D=texture2D(tD,p),M=texture2D(tM,p); float dedans=step(abs(p.x-.5),.5)*step(abs(p.y-.5),.5), mob=clamp(max(M.g,M.a*poudre),0.,1.)*smoothstep(0.,.25,D.a)*dedans;
    if(vide>.5){ B.rgb=mel(B.rgb,D.rgb,B.a<.02?1.:clamp(mob*prend*(1.1-B.a*.4),0.,1.)); B.a=mix(B.a,mob,mob>B.a?.45:perte*6.); }
    else { B.rgb=mel(B.rgb,D.rgb,mob*prend*(1.15-B.a*.6)); B.a=max(0.,B.a-perte*(.6+.8*j)+mob*perte*.5); }
    gl_FragColor=B; }`));
  const VS = CADRE + 'varying vec2 s; void main(){ vec2 m=(a+b)*.5; float l=length(b-a)*.5+r*1.25; vec2 p=m+t*position.x*l+n*position.y*r*1.25; s=p; gl_Position=vec4(p/dim*2.,0.,1.); }';
  const FS = BRUIT + 'varying vec2 s; uniform sampler2D tB,tS; uniform float vide,force; ' + CADRE + /* glsl */`
    vec4 poil(out float o,out float cr){ vec2 p=s-a; float al=dot(p,t),la=dot(p,n)/r,l=length(b-a),ax=al<0.?al:al>l?al-l:0.,u=clamp(la*.5+.5,.008,.992),i=floor(u*64.),j=h21(vec2(i,7.)),e=sqrt(la*la+ax*ax/(r*r)); vec4 B=texture2D(tB,vec2(u,(rang+.5)/8.)); float g=texture2D(tS,s/dim+.5).a;
      cr=n2(vec2(u*21.,3.))*.62+n2(vec2(u*47.,9.))*.38; float bord=1.-smoothstep(.8,1.,e+(j-.5)*.24);
      if(vide>.5) o=B.a*force*(1.-smoothstep(.35,1.,e)); else { float sec=1.-B.a,d=B.a*1.5+(g-.5)*(.25+1.5*sec)-cr*(.18+.8*sec)-sec*.12; o=smoothstep(0.,.26,d)*bord*step(.004,B.a)*force; } return B; } `;
  const uP = () => Object.fromEntries(Object.entries({ tB: null, tS: null, dim: 0, a: V2(), b: V2(), t: V2(), n: V2(), r: 1, rang: 0, vide: 0, force: 1 }).map(([k, v]) => [k, { value: v }]));
  const poil = (sa, da, f) => lie(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, ...melange(SA, RSA, sa, da), uniforms: uP(), vertexShader: VS, fragmentShader: FS + 'void main(){ float o,cr; vec4 B=poil(o,cr); if(o<.003) discard; ' + f + ' }' }));
  const poilD = poil(UN, RSA, 'gl_FragColor=vec4(B.rgb,o);'), poilM = vitre => poil(vitre ? UN : ZERO, RSA, 'gl_FragColor=vec4(vide>.5?.12:(.3+.7*cr)*(.35+.65*B.a),vide>.5?.7:1.,0.,o*(vide>.5?.35:1.));');
  const poilMn = poilM(false), poilMv = poilM(true), ruban = new THREE.Mesh(carre); ruban.frustumCulled = false;

  /* ── L'aquarelle : l'eau s'étale par capillarité, emporte le pigment et sèche d'abord sur les bords ── */
  const verseA = lie(mat({ tA: null, m0: null, m1: null, c: new THREE.Color(), eau: .8, pig: .5 }, 'uniform sampler2D tA,m0,m1; uniform vec3 c; uniform float eau,pig; void main(){ float d=max(0.,texture2D(m1,v).r-texture2D(m0,v).r); vec4 A=texture2D(tA,v); A.a=min(1.5,A.a+d*eau); A.rgb+=d*pig*-log(max(c,.02)); gl_FragColor=A; }'));
  const couleA = lie(mat({ tA: null, tS: null, px: 0, pente: 0, seche: .0022, boire: 1 }, 'uniform sampler2D tA,tS; uniform vec2 px; uniform float pente,seche,boire; ' + /* glsl */`
    void main(){ vec4 A=texture2D(tA,v); float h=texture2D(tS,v).a,w=A.a,mi=w; vec3 p=A.rgb; vec4 N=A;
      for(int i=0;i<4;i++){ vec2 o=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1); vec4 B=texture2D(tA,v+o*px); float hn=texture2D(tS,v+o*px).a,wn=B.a; mi=min(mi,wn);
        float haut=max(w,wn),bas=min(w,wn); float seuil=bas>.03?1.:smoothstep(.34,.6,haut-(wn>w?h:hn)*.22)*boire; float ouvre=seuil*smoothstep(.02,.25,haut);
        float f=(wn-w+(hn-h)*.16*bas)*.17*ouvre; f+=o.y*pente*.16*(o.y>0.?wn*smoothstep(.45,.9,wn):w*smoothstep(.45,.9,w));
        f=clamp(f,-w*.22,wn*.22); N.a+=f; N.rgb+=f>0.?B.rgb*f/max(wn,.02):p*f/max(w,.02); N.rgb+=(B.rgb-p)*.075*min(1.,bas*1.4); }
      float bord=smoothstep(.0,.35,w-mi); N.a=max(0.,N.a-seche*(1.+bord*5.)); if(N.a<=0.&&max(N.r,max(N.g,N.b))<.004) N=vec4(0.); gl_FragColor=max(N,0.); }`));
  const TAUX = 'float taux(float w){ return mix(.5,.022,smoothstep(.0,.3,w)); } ';
  const seche = lie(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, ...melange(ZERO, THREE.SrcColorFactor, UN, RSA), uniforms: { tA: 0 }, vertexShader: PLEIN, fragmentShader: TAUX + 'varying vec2 v; uniform sampler2D tA; void main(){ vec4 A=texture2D(tA,v); vec3 d=A.rgb*taux(A.a); gl_FragColor=vec4(exp(-d),min(1.,max(d.r,max(d.g,d.b))*2.)); }' }));
  const resteA = lie(mat({ tA: null }, TAUX + 'uniform sampler2D tA; void main(){ vec4 A=texture2D(tA,v); A.rgb*=1.-taux(A.a); gl_FragColor=A; }'));
  const vieillir = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, ...melange(ZERO, THREE.SrcColorFactor, ZERO, UN), uniforms: {}, vertexShader: PLEIN, fragmentShader: 'void main(){ gl_FragColor=vec4(1.,.965,1.,1.); }' }); // la gouache sèche peu à peu

  /* ── Garder, reprendre, revenir en arrière ── */
  const versOctet = lie(mat({ tD: null, tM: null, tA: null, quoi: 0, d: V2(), e: V2(1, 1) }, 'uniform sampler2D tD,tM,tA; uniform vec2 d,e; uniform int quoi; void main(){ vec2 p=d+v*e; if(quoi==0){ vec4 D=texture2D(tD,p); gl_FragColor=vec4(sqrt(clamp(D.rgb*exp(-texture2D(tA,p).rgb),0.,1.)),D.a); } else gl_FragColor=clamp(texture2D(tM,p),0.,1.); }'));
  const deOctet = mat({ t: null, quoi: 0, d: V2(), e: V2(1, 1) }, 'uniform sampler2D t; uniform vec2 d,e; uniform int quoi; void main(){ vec4 D=texture2D(t,(v-d)/e); if(quoi==0) D.rgb*=D.rgb; gl_FragColor=D; }');
  const zero = mat({}, 'void main(){ gl_FragColor=vec4(0.); }'), nu = lie(mat({ tS: null }, 'uniform sampler2D tS; void main(){ gl_FragColor=vec4(texture2D(tS,v).rgb,0.); }'));
  let passe = [], futur = [], change = null, eau = null, quant = 0; const BUDGET = tactile ? 9e6 : 26e6;
  const union = (z, a) => { if (!z) return { ...a }; const x = Math.min(z.x, a.x), y = Math.min(z.y, a.y); return { x, y, w: Math.max(z.x + z.w, a.x + a.w) - x, h: Math.max(z.y + z.h, a.y + a.h) - y }; };
  const cadre = (x0, y0, x1, y1, m = 2) => { const a = borne(Math.floor((x0 / L + .5) * W) - m, 0, W), b = borne(Math.floor((y0 / h + .5) * H) - m, 0, H), c = borne(Math.ceil((x1 / L + .5) * W) + m, 0, W), d = borne(Math.ceil((y1 / h + .5) * H) + m, 0, H); return c > a && d > b ? { x: a, y: b, w: c - a, h: d - b } : null; };
  const moitie = z => { const x = Math.floor(z.x / 2), y = Math.floor(z.y / 2); return { x, y, w: Math.ceil((z.x + z.w) / 2) - x, h: Math.ceil((z.y + z.h) / 2) - y }; };
  const toucher = z => { change = union(change, z); api.version++; };
  function photo(z) { const e = { z, D: rt(z.w, z.h, OCT), M: rt(z.w, z.h, OCT) }; return e; }
  function coder(e, src) { const u = versOctet.uniforms, z = e.z; u.d.value.set(z.x / W, z.y / H); u.e.value.set(z.w / W, z.h / H); if (src) { u8.tD.value = src.D.texture; u8.tM.value = src.M.texture; } for (const q of [0, 1]) { u.quoi.value = q; tirer(versOctet, q ? e.M : e.D); } if (src) { u8.tD.value = T.D.texture; u8.tM.value = T.M.texture; } }
  function copier(de, vers, z) { copie.uniforms.t.value = de.texture; tirer(copie, vers, z); }
  const jeter = l => { for (const e of l.splice(0)) { e.D.dispose(); e.M.dispose(); } };
  function valider() { // la dernière action entre dans l'historique
    if (!change) return false; const z = change, e = photo(z); change = null; if (eau) change = { ...eau };
    const c = extrait; for (const [a, b] of [[T.vD, e.D], [T.vM, e.M]]) { c.uniforms.t.value = a.texture; c.uniforms.d.value.set(z.x / W, z.y / H); c.uniforms.e.value.set(z.w / W, z.h / H); tirer(c, b); }
    u8.tA.value = T.A.texture; const v = versOctet.uniforms; v.d.value.set(0, 0); v.e.value.set(1, 1); v.quoi.value = 0; tirer(versOctet, T.vD, z); v.quoi.value = 1; tirer(versOctet, T.vM, z);
    jeter(futur); passe.push(e); let s = passe.reduce((a, e) => a + e.z.w * e.z.h, 0); while (passe.length > 1 && (s > BUDGET || passe.length > 60)) { const o = passe.shift(); s -= o.z.w * o.z.h; o.D.dispose(); o.M.dispose(); } return true;
  }
  const extrait = mat({ t: null, d: V2(), e: V2(1, 1) }, 'uniform sampler2D t; uniform vec2 d,e; void main(){ gl_FragColor=texture2D(t,d+v*e); }');
  function remettre(e) { const z = e.z, u = deOctet.uniforms; u.d.value.set(z.x / W, z.y / H); u.e.value.set(z.w / W, z.h / H); for (const [q, a, b, c] of [[0, e.D, T.D, T.vD], [1, e.M, T.M, T.vM]]) { u.t.value = a.texture; u.quoi.value = q; tirer(deOctet, b, z); u.quoi.value = 2; tirer(deOctet, c, z); } const m = moitie(z); tirer(zero, T.A, m); tirer(zero, T.A2, m); }
  function voyager(de, vers) { if (change) { if (de === futur) { if (!eau) return null; } else valider(); } const e = de.pop(); if (!e) return null; if (eau) { copierSec(eau); eau = null; } const z = e.z, n = photo(z); coder(n); remettre(e); e.D.dispose(); e.M.dispose(); vers.push(n); change = null; eau = null; api.version++; return z; }

  const api = {
    version: 0, tampons, get W() { return W; }, get H() { return H; }, get T() { return T; }, get L() { return L; }, get h() { return h; }, k: () => k, tirer, mat, lie, partages: u8,
    // une feuille neuve de L × h unités ; `sup` : support (voir supports.js), `peindre(rtS)` dessine le support nu
    feuille(l2, h2, densite, s, peindre) {
      sup = s; L = l2; h = h2; dim.set(L, h); const w = Math.round(L * densite / 4) * 4, hh = Math.round(h * densite / 4) * 4; k = w / L;
      if (w !== W || hh !== H) { for (const n in T) T[n].dispose(); W = w; H = hh; const a = Math.ceil(W / 2), b = Math.ceil(H / 2); T = { D: rt(W, H), D2: rt(W, H), M: rt(W, H), M2: rt(W, H), S: rt(W, H), A: rt(a, b), A2: rt(a, b), m0: rt(W, H, OCT), m1: rt(W, H, OCT), vD: rt(W, H, OCT), vM: rt(W, H, OCT) }; }
      u8.tS.value = T.S.texture; u8.tD.value = T.D.texture; u8.tM.value = T.M.texture; u8.tA.value = T.A.texture; u8.px.value.set(2 / W, 2 / H); flou.value = 1.6 / k; peindre(T.S); jeter(passe); jeter(futur); this.nettoyer(); change = null;
      const v = versOctet.uniforms; v.d.value.set(0, 0); v.e.value.set(1, 1); for (const [q, t] of [[0, T.vD], [1, T.vM]]) { v.quoi.value = q; tirer(versOctet, t); }
    },
    nettoyer() { tirer(nu, T.D); for (const t of [T.M, T.A, T.A2, T.m0, T.m1]) tirer(zero, t); eau = null; toucher({ x: 0, y: 0, w: W, h: H }); },
    debut() { valider(); tirer(zero, T.m0); tirer(zero, T.m1); },
    masqueNeuf() { tirer(zero, T.m0); tirer(zero, T.m1); },
    // points : tableau de [x, y, rayon, pression, dx, dy, graine, extra] ; o : la façon de les fondre dans la feuille
    poser(genre, pts, o) {
      for (let i0 = 0; i0 < pts.length; i0 += MAXT) {
        const n = Math.min(MAXT, pts.length - i0); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < n; i++) { const p = pts[i0 + i], r = p[2] * 1.3; aP.array.set([p[0], p[1], p[2], p[3]], i * 4); aD.array.set([p[4] ?? 1, p[5] ?? 0, p[6] ?? 0, p[7] ?? 0], i * 4); x0 = Math.min(x0, p[0] - r); y0 = Math.min(y0, p[1] - r); x1 = Math.max(x1, p[0] + r); y1 = Math.max(y1, p[1] + r); }
        const z = cadre(x0, y0, x1, y1); if (!z) continue; aP.clearUpdateRanges(); aD.clearUpdateRanges(); aP.addUpdateRange(0, n * 4); aD.addUpdateRange(0, n * 4); aP.needsUpdate = aD.needsUpdate = true; gT.instanceCount = n; boit.value = o.boit ?? .1; nuee.material = traces[genre]; tirer(null, T.m1, z, nuee);
        if (o.eau) { // l'aquarelle verse dans la couche mouillée
          const u = verseA.uniforms, m = moitie(z); u.m0.value = T.m0.texture; u.m1.value = T.m1.texture; u.c.value.copy(o.c); u.eau.value = o.eau; u.pig.value = o.pig; tirer(verseA, T.A2, m); copier(T.A2, T.A, m); eau = union(eau, z); quant = 0;
        }
        if (o.mode !== undefined) {
          for (const [P, a, b] of [[poseD, T.D, T.D2], [poseM, T.M, T.M2]]) { const u = P.uniforms; u.m0.value = T.m0.texture; u.m1.value = T.m1.texture; u.mode.value = o.mode; if (o.c) u.c.value.copy(o.c); u.couvre.value = o.couvre ?? 0; u.force.value = o.force ?? 1; u.vitre.value = sup.vitre ? 1 : 0; u.mt.value.set(...(o.matiere || [-1, 0, 0, 0])); tirer(P, b, z); copier(b, a, z); }
        }
        copier(T.m1, T.m0, z); toucher(z);
      }
    },
    charger(rang, c, a, met = 1, vide = false) { const u = prise.uniforms, s = cote[rang]; u.tB.value = poils[s].texture; u.rang.value = rang; u.met.value = met; u.vide.value = vide ? 1 : 0; u.src.value.set(c.r, c.g, c.b, a); tirer(prise, poils[1 - s], { x: 0, y: rang, w: NP, h: 1 }); cote[rang] = 1 - s; },
    // un petit bout de coup de pinceau, de a à b ; t : direction des poils
    brosser(rang, ax, ay, bx, by, tx, ty, r, { prend = .3, perte = .01, poudre = 0, vide = false, force = 1 } = {}) {
      const z = cadre(Math.min(ax, bx) - r * 1.3, Math.min(ay, by) - r * 1.3, Math.max(ax, bx) + r * 1.3, Math.max(ay, by) + r * 1.3); const s = cote[rang], regle = u => { u.a.value.set(ax, ay); u.b.value.set(bx, by); u.t.value.set(tx, ty); u.n.value.set(-ty, tx); u.r.value = r; u.rang.value = rang; u.vide.value = vide ? 1 : 0; };
      const u = prise.uniforms; regle(u); u.met.value = 0; u.tB.value = poils[s].texture; u.prend.value = prend; u.perte.value = perte; u.poudre.value = poudre; tirer(prise, poils[1 - s], { x: 0, y: rang, w: NP, h: 1 }); cote[rang] = 1 - s; if (!z) return;
      for (const [m, t] of [[poilD, T.D], [sup.vitre ? poilMv : poilMn, T.M]]) { regle(m.uniforms); m.uniforms.tB.value = poils[1 - s].texture; m.uniforms.force.value = force; ruban.material = m; tirer(null, t, z, ruban); } toucher(z);
    },
    get mouille() { return !!eau; },
    // à chaque image : l'eau coule et sèche
    vivre(dt) {
      if (this.frais > 0 && (this.tF = (this.tF || 0) + dt) > .5) { this.tF = 0; this.frais -= .5; tirer(vieillir, T.M); }
      if (!eau) return false; const g = 26, u = couleA.uniforms; eau = cadreDe({ x: eau.x - g / 9, y: eau.y - (sup.pente ? 5 : g / 9), w: eau.w + g / 4.5, h: eau.h + (sup.pente ? 8 : g / 4.5) }); const m = moitie(eau); u.pente.value = sup.coule || 0; u.boire.value = sup.boire ?? 1; u.seche.value = (sup.seche || .0022) * Math.min(1.6, dt * 60);
      for (let i = 0; i < (tactile ? 2 : 3); i++) { u8.tA.value = T.A.texture; tirer(couleA, T.A2, m); [T.A, T.A2] = [T.A2, T.A]; }
      u8.tA.value = T.A.texture; if (++this.nS % 3 === 0) { tirer(seche, T.D, eau); tirer(resteA, T.A2, m); copier(T.A2, T.A, m); } copier(T.A, T.A2, m); u8.tA.value = T.A.texture; toucher(eau); quant += dt; if (quant > 7.5) { // tout est sec
        const v = versOctet.uniforms; v.d.value.set(0, 0); v.e.value.set(1, 1); v.quoi.value = 0; copierSec(eau); eau = null; } return true;
    }, nS: 0, frais: 0,
    valider, annuler: () => voyager(passe, futur), retablir: () => voyager(futur, passe), get peutAnnuler() { return passe.length > 0 || !!change; }, get peutRetablir() { return futur.length > 0; }, oublier() { jeter(passe); jeter(futur); change = null; const v = versOctet.uniforms; v.d.value.set(0, 0); v.e.value.set(1, 1); for (const [q, t] of [[0, T.vD], [1, T.vM]]) { v.quoi.value = q; tirer(versOctet, t); } },
    destroy() { jeter(passe); jeter(futur); for (const n in T) T[n].dispose(); poils.forEach(p => p.dispose()); },
  };
  const cadreDe = z => { const x = borne(Math.floor(z.x), 0, W), y = borne(Math.floor(z.y), 0, H); return { x, y, w: borne(Math.ceil(z.x + z.w), 0, W) - x, h: borne(Math.ceil(z.y + z.h), 0, H) - y }; };
  const finA = lie(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, ...melange(ZERO, THREE.SrcColorFactor, ZERO, UN), uniforms: { tA: 0 }, vertexShader: PLEIN, fragmentShader: 'varying vec2 v; uniform sampler2D tA; void main(){ gl_FragColor=vec4(exp(-texture2D(tA,v).rgb),1.); }' }));
  function copierSec(z) { tirer(finA, T.D, z); const m = moitie(z); tirer(zero, T.A, m); tirer(zero, T.A2, m); }
  return api;
}
