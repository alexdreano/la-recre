// Le ciel de « Plouf » : dégradé, soleil ou lune, étoiles, aurore, montagnes éclairées et nuages sculptés.
import { auFond } from '../../commun/rendu/ciel.js';
import { THREE, U, BRUIT } from './formes.js';

export function creerCiel() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 uHaut,uMil,uBas,uSol,uMont,uAstre; uniform float uT,uNuit,uAur; ${BRUIT}
    float crete(float x,float k){ float s=0.,a=.6,f=1.; for(int i=0;i<4;i++){ float r=1.-abs(2.*bn(vec2(x*f+k*7.3,k*3.1+float(i)))-1.); s+=a*r*r; a*=.45; f*=2.15; } return s; }
    void main(){ vec3 v=normalize(d); float y=v.y+.14, a=dot(v,uAstre), m=max(a,0.);
      vec3 c=mix(uBas,uMil,smoothstep(.03,.24,y)); c=mix(c,uHaut,smoothstep(.2,.52,y)); c=mix(c,uHaut*.72,smoothstep(.5,1.1,y));
      c+=uSol*(pow(m,6.)*.2+pow(m,36.)*.34+pow(m,300.)*.7)*(1.-uNuit*.62);
      if(uNuit>.12){ vec2 q=vec2(atan(v.x,-v.z)*62.,v.y*72.); float e=b1(floor(q)); vec2 f=fract(q)-.5+(vec2(b1(floor(q)+3.),b1(floor(q)+7.))-.5)*.5; c+=vec3(1.3,1.25,1.1)*step(.9,e)*smoothstep(.02+.17*e*e*e*e,.0,length(f))*smoothstep(.12,.8,uNuit)*smoothstep(.12,.3,y)*(.6+.4*sin(uT*2.+e*400.)); }
      if(uAur>.01){ float az=atan(v.x,-v.z); for(int i=0;i<3;i++){ float o=float(i), b=.2+o*.09+.07*sin(az*2.6+uT*.11+o*2.)+.04*sin(az*6.-uT*.17+o), r=y-b, k=smoothstep(0.,.02,r)*exp(-r*(9.-o*1.5))*(.45+.55*bn(vec2(az*26.+o*9.,uT*.3))); c+=mix(vec3(.1,.95,.7),vec3(1.,.35,.9),clamp(r*4.+o*.25,0.,1.))*k*.7*uAur; } }
      if(a>.9982) c=mix(c,mix(uSol,vec3(1.),.62)*mix(2.6,1.5,uNuit)*(1.-.16*uNuit*smoothstep(.45,.6,bn(v.xy*52.))),smoothstep(.9982,.9986,a));
      // voile de hauts nuages effilés
      vec2 p=v.xz/(max(y,0.)+.2)*vec2(.7,1.7)+uT*.005; if(y>.1){ float f=bf(p+bf(p*.8)*.7); c=mix(c,mix(uMil,mix(uSol,vec3(1.),.6),.6),smoothstep(.52,.86,f)*smoothstep(.1,.3,y)*mix(.4,.16,uNuit)); }
      // trois chaînes de montagnes : arêtes éclairées d'un côté, neige aux sommets, brume au pied
      float az=atan(v.x,-v.z), cote=uAstre.x<0.?-1.:1.; if(y<.26) for(int i=0;i<3;i++){ float o=float(i), x=az*(2.1+o*1.3)+o*9.+3., t=.05-o*.006+(.17-o*.052)*crete(x,o), h=y-.02; if(h<t+.004){ float z=(t-h), g1=crete(x+z*3.*cote,o)-crete(x+z*3.*cote+.05*cote,o), r=bn(vec2(x*9.+z*50.,z*26.+o*5.))-.5; float l=smoothstep(-.09,.09,g1+r*.1);
          vec3 g=mix(uMont*mix(.62,.5,o*.5),mix(uMont,uSol,.42)*1.02,l*(1.-uNuit*.45)); g=mix(g,mix(uMont*1.25+.08,mix(uSol,vec3(1.),.55),l*(1.-uNuit*.5)),smoothstep(.055,.015,z+r*.05)*smoothstep(.11,.17,t)*(1.-o*.4)*.8);
          g=mix(g,uMil,.42-o*.17); g=mix(mix(uBas,uMil,.25),g,smoothstep(-.05,.02+t*.75,h)); c=mix(c,g,smoothstep(t+.0025,t-.0015,h)); } }
      c=mix(c,mix(uBas,uMil,.15),smoothstep(.02,-.06,y-.03));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; auFond(m); return m;
}

/* ── Quatre cumulus calculés une seule fois par la carte graphique : relief en rouge et vert, creux en bleu ── */
function cuire(R) {
  const t = new THREE.WebGLRenderTarget(2048, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), S = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const m = new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; ${BRUIT}
    void main(){ vec2 c=floor(v*2.),f=fract(v*2.); float k=c.x+c.y*2.; vec2 p=vec2(f.x*2.-1.,f.y); p+=(vec2(bf(p*5.+k*9.),bf(p*5.+31.+k*9.))-.48)*.085; p+=(vec2(bn(p*22.+k),bn(p*22.+9.))-.5)*.016;
      float z=-9.,a=0.; vec3 n=vec3(0.,0.,1.); for(int i=0;i<64;i++){ float r1=b1(vec2(float(i),k+1.)),r2=b1(vec2(float(i),k+7.)),r3=b1(vec2(float(i),k+13.)); float x=(r1*2.-1.)*.74,e=pow(max(1.-x*x/.6,0.),.7)*(.26+.36*bn(vec2(x*2.2+k*5.,k))); float r=mix(.075,.19,r3*r3)*(1.15-.55*abs(x)); vec2 q=vec2(x,.2+r2*e); vec2 d=p-q; float l=length(d); if(l<r){ float h=sqrt(r*r-l*l),zz=h+(r1*7.-floor(r1*7.))*.07-r2*.06; if(zz>z){ z=zz; n=vec3(d,h)/r; } } a=max(a,smoothstep(r,r*.84,l)); }
      vec3 g=normalize(vec3(p.x*.9,(p.y-.36)*2.,.7)); n=normalize(n*.62+g*.6); a*=smoothstep(.09,.27,p.y+.05*bn(p*9.)); gl_FragColor=vec4(n.xy*.5+.5,clamp(z*3.+.35,0.,1.),a); }` });
  S.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); const av = R.toneMapping; R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(t); R.setClearColor(0, 0); R.clear(); R.render(S, cam); R.setRenderTarget(null); R.toneMapping = av; m.dispose(); return t;
}
// posés tout autour du ciel : [direction, hauteur, largeur, dessin]
const PLACES = [[-.92, .19, 210, 0], [-.52, .3, 170, 1], [-.2, .43, 230, 2], [.14, .56, 130, 3], [.68, .4, 210, 0], [.95, .2, 230, 2], [1.12, .37, 240, 1], [-1.2, .4, 250, 3], [.55, .58, 260, 1], [-.55, .62, 280, 0], [-.78, .1, 90, 1], [.62, .1, 90, 2]];
export function creerNuages(R) {
  const t = cuire(R), p = [], uv = [], d = [], ix = []; PLACES.forEach(([a, h, w, k], i) => { const x = Math.sin(a) * 420, y = h * 420 - 60, z = -Math.cos(a) * 420, X = Math.cos(a) * w / 2, Z = Math.sin(a) * w / 2, f = i % 2 ? -1 : 1, o = i * 4; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(x + u * X, y + v * w * .5, z + u * Z); uv.push((k % 2 + .5 + u * .5 * f) / 2, ((k >> 1) + v) / 2); d.push(i * 1.7, f); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('don', new THREE.Float32BufferAttribute(d, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, tN: { value: t.texture } }, vertexShader: 'attribute vec2 don; varying vec2 v; varying vec2 e; varying vec3 d; uniform float uT; void main(){ v=uv; e=don; vec3 q=position; q.x+=sin(uT*.012+don.x)*16.; d=q; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }', fragmentShader: `varying vec2 v; varying vec2 e; varying vec3 d; uniform sampler2D tN; uniform vec3 uNua,uNuo,uSol,uBas,uMil,uAstre; uniform float uCouv,uNuit;
    void main(){ vec4 t=texture2D(tN,v); vec3 w=normalize(d); float a=t.a*uCouv*smoothstep(.0,.1,w.y+.1); if(a<.004) discard; vec2 n=t.rg*2.-1.; n.x*=e.y; vec2 s=normalize(uAstre.xy-w.xy*.6+vec2(0.,.35)); float l=dot(n,s), m=max(dot(w,uAstre),0.); vec3 c=mix(uNuo,uNua,smoothstep(-.4,.62,l+(t.b-.6)*.35)); c+=uSol*(pow(smoothstep(.3,1.,l),2.)*.3+pow(m,24.)*(1.-t.a*.6)*.8); c=mix(c,mix(uBas,uMil,.4),smoothstep(.32,.0,w.y)*.5); gl_FragColor=vec4(c,a*mix(.95,.7,uNuit)); }` }));
  m.frustumCulled = false; m.renderOrder = -9; m.userData.fin = () => t.dispose(); return m;
}
