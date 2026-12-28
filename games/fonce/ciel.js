// « Fonce » : les cinq moments de la journée, un par lieu, et le ciel qui glisse de l'un à l'autre.
import { auFond } from '../../commun/rendu/ciel.js';
import { THREE, U, BRUIT, C, V, borne, doux } from './formes.js';
import { LIEUX, LONG } from './parcours.js';

// ciel (haut, milieu, bas), montagnes, soleil, eau, lumières [couleur, force], direction du soleil, neige et relief au loin, nuit, brume, image finale
export const AMB = {
  marche: { haut: '#2f86e6', clair: '#9fdcf2', bas: '#ffe0ae', mont: '#7fa3c8', sol: '#ffd18a', eau: '#2f9fb8', hemi: ['#d8ecff', '#d89a68', 1.05], lampe: ['#ffd6a0', 3.5, [-9, 12, 1]], contre: ['#9fd0ff', .5], astre: [-.42, .3, -1], neige: 0, pic: .1, nuit: 0, brume: [46, 172], env: .6, image: { eclat: .42, sat: 1.13, ombre: '#5a2f4c' }, pou: '#ffe2b8' },
  port: { haut: '#1268dc', clair: '#6cc4ff', bas: '#d9f3ff', mont: '#5f9fd0', sol: '#fff0c8', eau: '#0f8fb0', hemi: ['#d2ecff', '#b8b49a', 1.2], lampe: ['#fff0d2', 3.5, [7, 14, 2]], contre: ['#8fd8ff', .5], astre: [.4, .5, -1], neige: 0, pic: .25, nuit: 0, brume: [56, 180], env: .7, image: { eclat: .34, sat: 1.16, ombre: '#123f7c' }, pou: '#fff4dc' },
  vignes: { haut: '#5468d8', clair: '#ff9aa0', bas: '#ffca8a', mont: '#a0608c', sol: '#ffb060', eau: '#c0708c', hemi: ['#d9d0ff', '#a8886c', 1.35], lampe: ['#ffc088', 3.3, [-11, 9, -2]], contre: ['#a9a4ff', .75], astre: [-.3, .17, -1], neige: 0, pic: .05, nuit: .08, brume: [44, 168], env: .55, image: { eclat: .5, sat: 1.12, ombre: '#5a214c' }, pou: '#ffcf96' },
  neige: { haut: '#3548b8', clair: '#b88ae6', bas: '#ffb6c8', mont: '#7a7fd0', sol: '#ffb3a6', eau: '#7f9fe0', hemi: ['#d4d4ff', '#a08ad0', 1.12], lampe: ['#ffc2b4', 2.7, [9, 11, 0]], contre: ['#8fb4ff', .8], astre: [.36, .2, -1], neige: 1, pic: 1, nuit: .42, brume: [42, 162], env: .6, image: { eclat: .62, sat: 1.14, ombre: '#2c2f86' }, pou: '#ffffff' },
  fete: { haut: '#0b1050', clair: '#2b2c98', bas: '#8a4fd0', mont: '#2a2478', sol: '#c8ceff', eau: '#1c2478', hemi: ['#a2a6ff', '#8a4f9c', 1.5], lampe: ['#bcc6ff', 1.9, [-7, 13, 2]], contre: ['#ff8fb4', 1.0], astre: [-.3, .34, -1], neige: 0, pic: .2, nuit: 1, brume: [48, 176], env: .75, image: { eclat: .8, sat: 1.14, ombre: '#1a1058' }, pou: '#ffc8e0' },
};
export function creerCiel() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 40, 24), new THREE.ShaderMaterial({ side: 1, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d; uniform vec3 uHaut,uBas,uClair,uSol,uMont,uAstre0; uniform float uT,uNuit,uNeige,uPic; ${BRUIT}
    float crete(float x,float o){ float a=bf(vec2(x,o*5.)),b=1.-abs(2.*bn(vec2(x*.62,o*3.+2.))-1.); b=.16+b*.56+.2*(1.-abs(2.*bn(vec2(x*1.5,o*7.))-1.))+.07*bn(vec2(x*5.,o*4.)); return mix(a,b,uPic); }
    void main(){ vec3 v=normalize(d); vec2 p=vec2(atan(v.x,-v.z),v.y/max(.05,length(v.xz))); vec3 c=mix(uBas,uClair,smoothstep(.0,.26,p.y)); c=mix(c,uHaut,smoothstep(.14,.8,p.y));
      vec3 A=normalize(uAstre0); float r=length(p-vec2(atan(A.x,-A.z),A.y/length(A.xz))); c+=uSol*(.55*exp(-r*8.)+.26*exp(-r*2.4))*(1.-uNuit*.5);
      if(uNuit>.3){ vec2 g=p*44.; float e=b1(floor(g)); vec2 f=fract(g)-.5+vec2(b1(floor(g)+3.),b1(floor(g)+7.))*.5-.25; c+=step(.86,e)*smoothstep(.12,.0,length(f))*smoothstep(.1,.3,p.y)*(.7+.5*sin(uT*1.6+e*90.))*smoothstep(.35,1.,uNuit)*1.3; }
      c=mix(c,mix(uSol,vec3(1.),.45)*mix(1.7,1.25,uNuit),1.-smoothstep(.05,.054,r));
      // nuages : de gros volumes, éclairés du côté du soleil
      vec2 q=vec2(p.x*2.3+uT*.005,p.y*5.2); if(p.y>.07){ vec2 w=vec2(bf(q*.8+3.),bf(q*.8+9.)); float n=bf(q+w*1.3); if(n>.5){ float n2=bf(q+w*1.3+normalize(vec2(atan(A.x,-A.z)-p.x,.35))*.22); float k=smoothstep(.5,.66,n)*smoothstep(.07,.2,p.y)*(1.-smoothstep(.75,1.5,p.y)*.7); float lu=clamp((n-n2)*5.+.55,0.,1.); vec3 nu=mix(mix(uClair,uHaut,.42),mix(uSol,vec3(1.),.62)*1.06,lu); c=mix(c,nu,k*mix(.94,.42,uNuit)*(1.-.75*(1.-smoothstep(.05,.12,r)))); } }
      // quatre rangs de collines ou de pics, de plus en plus proches
      if(p.y<.36) for(int i=0;i<4;i++){ float o=float(i),x=p.x*(2.8+o*1.7)+o*11.,tour=6.28319*(2.8+o*1.7),dos=smoothstep(2.5,3.14159,p.x); float cr=crete(x,o); if(dos>0.) cr=mix(cr,crete(x-tour,o),dos); float t=.125-o*.033+(.2-o*.036)*(cr-.42)*(1.+uPic*.9); float m=smoothstep(t+.0018,t-.0018,p.y); vec3 g=mix(uBas,uMont,.34+o*.17); float pe=bn(vec2(x*5.+p.y*50.,p.y*30.)); g*=.92+.16*pe; g+=uSol*.12*smoothstep(.45,.8,pe)*(1.-uNuit*.6);
        g=mix(g,mix(vec3(1.,.97,1.),uClair,.3)*mix(1.,.6,uNuit),uNeige*smoothstep(.0,.03,p.y-t+.075+.05*bn(vec2(x*3.4+p.y*20.,p.y*26.-x)))); g=mix(uBas,g,.32+.68*smoothstep(-.03,t,p.y)); c=mix(c,g,m);
        if(uNuit>.3&&i>1){ vec2 z=vec2(p.x*96.,p.y*180.); float e=b1(floor(z)+o); c+=m*step(.91,e)*smoothstep(.42,.1,length(fract(z)-.5))*smoothstep(-.012,.006,p.y)*vec3(1.5,.9,.45)*smoothstep(.3,.9,uNuit); } }
      gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false; auFond(m); return m;
}
// l'ambiance à la distance s : le lieu, le suivant, et la part du suivant
export function lieuEn(s, depart) { const j = Math.floor(Math.max(0, s) / LONG), q = s - j * LONG, k = LIEUX.length, a = (depart + j) % k; return q > LONG - 34 ? [LIEUX[a], LIEUX[(a + 1) % k], .5 * doux(LONG - 34, LONG, q)] : q < 34 && j ? [LIEUX[(a + k - 1) % k], LIEUX[a], .5 + .5 * doux(0, 34, q)] : [LIEUX[a], LIEUX[a], 0]; }
const c1 = C(0), v1 = V(), v2 = V(), mel = (o, a, b, k) => o.set(a).lerp(c1.set(b), k), lin = (a, b, k) => a + (b - a) * k;
export function eclairer(L, s, depart, cap, img) { // L : { hemi, sol, contre, S }
  const [a, b, k] = lieuEn(s, depart), A = AMB[a], B = AMB[b]; mel(U.uHaut.value, A.haut, B.haut, k); mel(U.uClair.value, A.clair, B.clair, k); mel(U.uBas.value, A.bas, B.bas, k); mel(U.uMont.value, A.mont, B.mont, k); mel(U.uSol.value, A.sol, B.sol, k); mel(U.uEau.value, A.eau, B.eau, k); U.uNuit.value = lin(A.nuit, B.nuit, k); U.uNeige.value = lin(A.neige, B.neige, k); U.uPic.value = lin(A.pic, B.pic, k); U.uBrume.value.set(lin(A.brume[0], B.brume[0], k), lin(A.brume[1], B.brume[1], k));
  v1.set(...A.astre).normalize(); v2.set(...B.astre).normalize(); U.uAstre0.value.copy(v1).lerp(v2, k).normalize(); U.uAstre.value.copy(U.uAstre0.value).applyAxisAngle(v1.set(0, 1, 0), cap);
  mel(L.hemi.color, A.hemi[0], B.hemi[0], k); mel(L.hemi.groundColor, A.hemi[1], B.hemi[1], k); L.hemi.intensity = lin(A.hemi[2], B.hemi[2], k); mel(L.sol.color, A.lampe[0], B.lampe[0], k); L.sol.intensity = lin(A.lampe[1], B.lampe[1], k); mel(L.contre.color, A.contre[0], B.contre[0], k); L.contre.intensity = lin(A.contre[1], B.contre[1], k); L.S.environmentIntensity = lin(A.env, B.env, k);
  L.dir.set(...A.lampe[2]).lerp(v1.set(...B.lampe[2]), k).applyAxisAngle(v1.set(0, 1, 0), cap * .6);
  img.eclat = lin(A.image.eclat, B.image.eclat, k); img.sat = lin(A.image.sat, B.image.sat, k); img.ombre = k < .5 ? A.image.ombre : B.image.ombre; return k < .5 ? a : b;
}
