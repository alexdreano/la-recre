// « Fonce » : poussière, pétales, étincelles, confettis, neige, lucioles et feux d'artifice. Tout est calculé par la carte graphique ; rien n'est créé pendant la course.
import { THREE, U, C, COURBE, PI, leger } from './formes.js';
import { LIEUX } from './parcours.js';
const N = leger ? 420 : 760, rnd = (a, b) => a + Math.random() * (b - a), tire = l => l[Math.random() * l.length | 0];
const quad = () => { const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.attributes.position = p.attributes.position; g.attributes.uv = p.attributes.uv; return g; };
export const FETES = ['#ff5f7f', '#ffd23f', '#4fc8d8', '#fff2dc', '#a87fff', '#7fe06a'];
export function creerEffets(S) {
  const g = quad(), at = (k, n) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(N * n), n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; }, a0 = at('a0', 4), a1 = at('a1', 4), a2 = at('a2', 4), a3 = at('a3', 4); for (let i = 0; i < N; i++) a0.setW(i, -99); g.instanceCount = N;
  // a0 : place et naissance ; a1 : élan et durée ; a2 : couleur et taille ; a3 : genre, pesanteur, frein, hasard
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: 2, uniforms: U, vertexShader: COURBE + `attribute vec4 a0,a1,a2,a3; uniform float uT,uS; varying vec2 v; varying vec4 k; varying float ge,ag,ha;
    void main(){ v=uv-.5; float t=uT-a0.w; ag=t/a1.w; ge=a3.x; ha=a3.w; if(t<0.||ag>1.){ gl_Position=vec4(2.,2.,2.,1.); return; } float f=a3.z>0.?(1.-exp(-t*a3.z))/a3.z:t; vec3 p=a0.xyz+a1.xyz*f+vec3(0.,-.5*a3.y*t*t,0.); if(ge>.5&&ge<1.5) p.x+=sin(t*3.+ha*20.)*.16; p.y=max(p.y,.03); p.z+=uS; k=vec4(a2.rgb,1.);
      float s=a2.w; if(ge<.5) s*=.5+1.4*sqrt(ag); else if(ge<1.5) s*=smoothstep(1.,.8,ag); else if(ge<2.5) s*=1.-ag; else if(ge<3.5) s*=1.-ag*ag; else if(ge<4.5) s*=.3+2.2*sqrt(ag); vec2 q=position.xy*s; vec4 M=viewMatrix*vec4(courbe(p),1.);
      if(ge>.5&&ge<1.5){ float w=t*(5.+ha*7.)+ha*40.,c=cos(w),e=sin(w); q.x*=cos(w*.7+ha*9.); q=vec2(q.x*c-q.y*e,q.x*e+q.y*c); } if(ge>3.5&&ge<4.5){ M=viewMatrix*vec4(courbe(p+vec3(q.x,0.,q.y)),1.); q=vec2(0.); }
      if(ge>1.5&&ge<2.5){ vec3 d=mat3(viewMatrix)*(a1.xyz*exp(-t*a3.z)-vec3(0.,a3.y*t,0.)); vec2 n=normalize(d.xy+1e-4); float l=1.+min(3.,length(d.xy)*.12); q=n*q.y*l+vec2(-n.y,n.x)*q.x; } M.xy+=q*(ge>1.5?1.:smoothstep(1.,4.5,-M.z)); gl_Position=projectionMatrix*M; }`,
    fragmentShader: `varying vec2 v; varying vec4 k; varying float ge,ag,ha; uniform vec3 uSol,uHaut; uniform float uNuit; void main(){ float r=length(v)*2.,a=0.,ad=0.; vec3 c=k.rgb;
      if(ge<.5){ a=smoothstep(1.,.15,r)*.42*(1.-ag)*smoothstep(0.,.08,ag); c*=mix(uSol,vec3(1.),.6)*mix(1.,.5,uNuit); }
      else if(ge<1.5){ a=smoothstep(.5,.44,abs(v.y)*(ha>.5?1.:1.+1.6*v.x*v.x*4.))*step(abs(v.x),.46); c*=(.72+.34*v.y+.3*ha)*mix(1.15,.95,uNuit); }
      else if(ge<2.5){ float b=max(0.,1.-r); a=b*b*1.6+pow(b,7.)*3.; ad=1.; }
      else if(ge<3.5){ a=smoothstep(1.,.86,r); c*=.75+.5*smoothstep(.7,.0,length(v-vec2(-.12,.16))*2.); c+=smoothstep(.24,.1,length(v-vec2(-.14,.18))*2.)*.8; }
      else if(ge<4.5){ a=smoothstep(1.,.93,r)*smoothstep(.62,.9,r)*(1.-ag)*.85; ad=.6; }
      else { vec2 q=abs(v)*2.; float e=max(0.,1.-q.x*3.-q.y*.8)+max(0.,1.-q.y*3.-q.x*.8); a=(e*1.4+max(0.,1.-r)*.4)*sin(ag*3.14); ad=1.; }
      gl_FragColor=vec4(c*a,a*(1.-ad)); }` });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 8; S.add(M); let n = 0, sale = false; const col = {}, q = C(0);
  const rgb = c => col[c] ||= (q.set(c), [q.r, q.g, q.b]);
  /* genres : 0 poussière, 1 pétale ou confetti, 2 étincelle, 3 goutte, 4 anneau, 5 éclat */
  const un = (ge, x, y, z, vx, vy, vz, vie, taille, c, pe = 0, fr = 0, delai = 0) => { const i = n++ % N, k = rgb(c); a0.setXYZW(i, x, y, z - U.uS.value, U.uT.value + delai); a1.setXYZW(i, vx, vy, vz, vie); a2.setXYZW(i, k[0], k[1], k[2], taille); a3.setXYZW(i, ge, pe, fr, Math.random()); sale = true; };

  /* l'air du lieu : pétales au marché, embruns au port, feuilles et lucioles dans les vignes, neige, confettis à la fête */
  const NA = leger ? 170 : 380, ga = quad(), pa = new Float32Array(NA * 4); for (let i = 0; i < pa.length; i++) pa[i] = Math.random(); ga.setAttribute('h', new THREE.InstancedBufferAttribute(pa, 4)); ga.instanceCount = NA; const ua = { ...U, w: { value: [0, 0, 0, 0, 0] } };
  const A = new THREE.Mesh(ga, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: ua, vertexShader: COURBE + `attribute vec4 h; uniform float uT,uS,w[5]; varying vec2 v; varying vec3 c; varying float ge,f,ha; void main(){ v=uv-.5; ha=h.w; float a=fract(h.w*7.31),s=0.,pal=fract(h.w*31.7); int L=0; for(int i=0;i<5;i++){ if(a<w[i]){ L=i; s=1.; break; } a-=w[i]; } if(s<.5){ gl_Position=vec4(2.,2.,2.,1.); return; }
      vec3 ch=L==3?vec3(-.5,-2.3,.3):L==0?vec3(-.7,-.7,.2):L==1?vec3(.5,.1,0.):L==2?vec3(-.5,-.55,.2):vec3(.3,-1.1,.1); vec3 b=vec3(26.,11.,52.); vec3 p=h.xyz*b+ch*uT*(.7+.6*h.w)+vec3(0.,0.,uS); p=vec3(mod(p.x,b.x)-13.,mod(p.y,b.y),mod(p.z,b.z)-46.); p.x+=sin(uT*(1.+h.w)+h.x*40.)*.5; ge=0.; float t=.1; c=vec3(1.);
      if(L==0){ ge=1.; t=.15; c=pal<.5?vec3(1.,.35,.55):pal<.8?vec3(1.,.72,.8):vec3(1.,.8,.35); if(h.w>.55){ ge=2.; t=.07; c=vec3(1.,.85,.55)*.5; } } else if(L==1){ ge=2.; t=.075; c=vec3(1.,.97,.85)*.55; } else if(L==2){ if(pal<.45){ ge=1.; t=.17; c=pal<.2?vec3(.95,.45,.12):vec3(.95,.72,.2); } else { ge=2.; t=.15; p.y*=.45; c=vec3(1.,.85,.35)*(.5+.5*sin(uT*3.+h.x*50.)); } } else if(L==3){ t=.07+.07*h.w; } else { ge=1.; t=.12; c=pal<.25?vec3(1.,.3,.45):pal<.5?vec3(1.,.8,.2):pal<.75?vec3(.3,.8,.95):vec3(.7,.45,1.); if(h.w>.6){ ge=2.; t=.1; c=vec3(1.,.75,.4)*.7; } }
      vec4 M=viewMatrix*vec4(courbe(p),1.); f=smoothstep(1.2,3.5,-M.z)*smoothstep(48.,34.,-M.z)*smoothstep(0.,.5,p.y); vec2 q=position.xy*t; if(ge>.5&&ge<1.5){ float W=uT*(2.+h.w*4.)+h.x*40.; q.x*=cos(W); float C=cos(W*.6),E=sin(W*.6); q=vec2(q.x*C-q.y*E,q.x*E+q.y*C); } M.xy+=q; gl_Position=projectionMatrix*M; }`,
    fragmentShader: `varying vec2 v; varying vec3 c; varying float ge,f,ha; uniform vec3 uSol; uniform float uNuit; void main(){ float r=length(v)*2.,a,ad=0.; vec3 k=c; if(ge<.5) a=smoothstep(1.,.3,r)*.92; else if(ge<1.5){ a=smoothstep(.5,.42,abs(v.y)*(1.+5.*v.x*v.x))*step(abs(v.x),.48); k*=.85+.4*v.y; k*=mix(1.1,.9,uNuit); } else { float b=max(0.,1.-r); a=b*b+pow(b,6.)*2.; ad=1.; } a*=f; gl_FragColor=vec4(k*a,a*(1.-ad)); }` })); A.frustumCulled = false; A.renderOrder = 8; S.add(A);
  let feu = 1, feux = 0;
  return {
    un, U: ua, M, A,
    pas(x, z, c) { for (let i = 0; i < 2; i++) un(0, x + rnd(-.12, .12), .06, z + .2, rnd(-.4, .4), rnd(.4, 1), rnd(.5, 2), rnd(.35, .6), rnd(.22, .36), c, 0, 2); },
    pose(x, y, k, c) { for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; un(0, x + Math.cos(a) * .2, y + .08, Math.sin(a) * .2, Math.cos(a) * 2.6 * k, rnd(.3, 1), Math.sin(a) * 2.6 * k, .5, .42, c, 0, 4); } un(4, x, y + .05, 0, 0, 0, 0, .35, 1.5 * k, '#fff4dc'); },
    glisse(x, y, c) { un(0, x + rnd(-.3, .3), y + .08, .3, rnd(-1.2, 1.2), rnd(.6, 1.6), rnd(1, 4), .5, .4, c, 0, 2.5); if (Math.random() < .5) un(2, x + rnd(-.25, .25), y + .06, .2, rnd(-2, 2), rnd(1, 3.4), rnd(2, 7), .35, .12, '#ffd27a', 9); },
    fruit(x, y, z, c) { un(5, x, y, z, 0, 0, 0, .3, .95, '#fff0b8'); for (let i = 0; i < 5; i++) un(3, x, y, z, rnd(-2.6, 2.6), rnd(1, 4.4), rnd(-3, 0), .45, rnd(.07, .15), c, 12); },
    eclat(x, y, z, c, n_ = 26, f = 1) { for (let i = 0; i < n_; i++) un(3, x + rnd(-.5, .5), y + rnd(-.3, .5), z, rnd(-6, 6) * f, rnd(2, 9) * f, rnd(-9, 3) * f, rnd(.5, .9), rnd(.1, .3), tire(c), 17); for (let i = 0; i < 6; i++) un(0, x + rnd(-.6, .6), y, z, rnd(-3, 3), rnd(.5, 2.5), rnd(-3, 2), .7, 1.1, '#ffe8cc', 0, 3); },
    bois(x, y, z) { for (let i = 0; i < 16; i++) un(1, x + rnd(-.6, .6), y + rnd(0, .8), z, rnd(-6, 6), rnd(2, 9), rnd(-8, 3), rnd(.6, 1.1), rnd(.14, .34), tire(['#c98a4f', '#a5623a', '#e0b070']), 17); },
    plumes(x, y, z, c) { for (let i = 0; i < 16; i++) un(1, x + rnd(-.3, .3), y + rnd(0, .6), z, rnd(-3, 3), rnd(1.5, 5), rnd(-2, 3), rnd(1.2, 2.2), rnd(.14, .28), tire(c), 2.6, 1.6); },
    fete(x, y, z, n_ = 50, l = 6) { for (let i = 0; i < n_; i++) un(1, x + rnd(-l, l) * .5, y + rnd(-.5, 1), z + rnd(-3, 1), rnd(-4, 4), rnd(2, 8), rnd(-7, 0), rnd(1.6, 2.6), rnd(.14, .24), tire(FETES), 5, 1.1); },
    anneau(x, y, z, c, s = 3) { un(4, x, y, z, 0, 0, 0, .55, s, c); }, etoile(x, y, z, c, s = .6) { un(5, x, y, z, rnd(-.4, .4), rnd(.2, 1), 0, .5, s, c); },
    artifice(x, y, z) { const c = tire(['#ff7fa8', '#ffd86a', '#7fe8ff', '#b89aff', '#9fff9a']), c2 = tire(FETES), n_ = leger ? 34 : 60, v = rnd(7, 11); for (let i = 0; i < n_; i++) { const h = 1 - 2 * (i + .5) / n_, a = i * 2.4, q_ = Math.sqrt(1 - h * h); un(2, x, y, z, Math.cos(a) * q_ * v, h * v, Math.sin(a) * q_ * v, rnd(1.1, 1.7), rnd(1, 1.6), i % 4 ? c : c2, 2.4, 1.6); } un(5, x, y, z, 0, 0, 0, .3, 12, '#fff4dc'); },
    // lieux a et b, part k du second
    tick(dt, a, b, k, court) { const w = ua.w.value; w.fill(0); const F = [.8, .5, .75, 1, .75]; w[LIEUX.indexOf(a)] += (1 - k) * F[LIEUX.indexOf(a)]; w[LIEUX.indexOf(b)] += k * F[LIEUX.indexOf(b)]; const nuit = (a === 'fete' ? 1 - k : 0) + (b === 'fete' ? k : 0); if (nuit > .5) { feu -= dt; if (feu < 0) { feu = rnd(.7, 2.2); feux++; this.artifice(rnd(-26, 26), rnd(15, 25), -rnd(58, 92)); } } if (sale) { for (const q of [a0, a1, a2, a3]) q.needsUpdate = true; sale = false; } },
    get feux() { return feux; },
  };
}
