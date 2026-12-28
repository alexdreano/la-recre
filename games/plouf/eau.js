// L'eau de « Plouf » : un vrai miroir ridé par le courant, un fond clair près des rives, et les ronds colorés que peint chaque bond.
import { THREE, U, PI, greffe } from './formes.js';
const NIV = -.03;

export function creerEau(R, leger) {
  const cible = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: false }), mir = new THREE.PerspectiveCamera(), uni = { tR: { value: cible.texture }, uVR: { value: new THREE.Matrix4() }, uPR: { value: new THREE.Matrix4() } };
  const m = greffe(new THREE.MeshStandardMaterial({ roughness: .6, envMapIntensity: .1 }), {
    entete: `uniform vec3 uRonds[10]; uniform vec4 uCoul[10]; uniform sampler2D tR; uniform mat4 uVR,uPR;
      vec2 hh(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
      float maille(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),o=.5+.4*sin(uT*.8+6.28*hh(i+g)); float d=length(g+o-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
      float rivage(float x,float z){ return 7.4+sin((z-14.)/44.*12.56637+(x>0.?1.:3.))*.7; }
      float houle(vec2 p){ return bn(p*vec2(.55,1.25)+vec2(uT*.16,uT*.5))+.45*bn(p*vec2(1.5,3.1)-vec2(uT*.3,-uT*.62))+.2*bn(p*vec2(3.4,6.3)+vec2(-uT*.4,uT*.9)); }
      vec3 miroir(vec3 p,vec2 g){ vec4 w=uVR*vec4(p.x,${NIV.toFixed(2)},p.z,1.); w.y-=.0022*w.z*w.z; vec4 c=uPR*w; vec2 u=c.xy/c.w*.5+.5; u+=g; return texture2D(tR,clamp(u,.003,.997)).rgb; }
      float on; float prof;\n`,
    couleur: `prof=rivage(vM.x,vM.z)-abs(vM.x); float lo=smoothstep(60.,8.,length(vM-cameraPosition)); on=0.; vec3 peint=vec3(0.); float pa=0.; vec2 rid=vec2(0.);
      for(int i=0;i<10;i++){ float t=uT-uRonds[i].z; if(t<3.){ vec2 e=vM.xz-uRonds[i].xy; float d=length(e), f=uCoul[i].w, k=1.-t/3., R=.8+t*(1.6+f*1.5); float a1=(smoothstep(.2,.0,abs(d-R))+smoothstep(.14,.0,abs(d-R*.7))*.6+smoothstep(.1,.0,abs(d-R*.44))*.4)*k*k; on+=a1; rid+=e/max(d,.01)*a1*sin(d*9.-uT*8.); float a=smoothstep(R+.1,R-1.2,d)*smoothstep(0.,R,d+R*.45)*k*k*f*1.1; peint+=uCoul[i].rgb*a; pa+=a; } } pa=min(pa,1.);
      float gros=bf(vM.xz*.12+4.), creux=smoothstep(.3,4.4,prof+gros*1.5); vec3 fo=mix(uClair,uProf,creux); fo=mix(fo,mix(uClair,vec3(.98,.88,.66)*mix(1.,.45,uNuit),.55),smoothstep(1.3,-.1,prof)*.85);
      float mai=1.-smoothstep(.0,.15,maille(vM.xz*.62+vec2(bn(vM.xz*.9)*.5,uT*.22))); fo+=mix(uClair,uSol,.4)*mai*(.05+.24*smoothstep(4.4,.4,prof))*lo*mix(1.,.5,uNuit);
      diffuseColor.rgb=mix(fo,peint/max(pa,.001)*mix(.95,.6,uNuit),pa*.74);`,
    sortie: `vec2 pp=vM.xz; float e=.14, D=length(vM-cameraPosition), h0=houle(pp); vec2 g=vec2(h0-houle(pp+vec2(e,0.)),h0-houle(pp+vec2(0.,e)))+rid*.12; vec3 vv=(vM-cameraPosition)/D; float fr=.16+.84*pow(1.-max(-vv.y,0.),2.7);
      vec3 rf=miroir(vM,g*vec2(.1,.34)*min(1.,16./D)); float lr=dot(rf,vec3(.3,.6,.1)); rf=mix(vec3(lr),rf,1.12);
      outgoingLight=outgoingLight*mix(1.05,.7,fr)+peint*.1; outgoingLight=mix(outgoingLight,rf*mix(vec3(1.),uClair*.5+.55,.25),clamp(fr*(1.-pa*.6),0.,.94));
      vec3 N=normalize(vec3(g.x*1.1,.42,g.y*1.1)), rr=reflect(vv,N); rr.y=abs(rr.y); float br=max(dot(normalize(rr),normalize(uAstre+vec3(0.,.1,0.))),0.); outgoingLight+=uSol*(pow(br,70.)*.5+pow(br,700.)*3.4)*mix(1.,.8,uNuit);
      float et=step(.985,b1(floor(pp*vec2(5.,9.))+floor(uT*2.+b1(floor(pp*vec2(5.,9.)))*7.)))*smoothstep(.5,.0,length(fract(pp*vec2(5.,9.))-.5))*smoothstep(1.02,1.25,h0); outgoingLight+=uSol*et*2.2*lo;
      float mousse=smoothstep(.3,.0,abs(prof-.12-.12*sin(uT*.9+vM.z*.8))+.14*bn(vM.xz*5.)); outgoingLight=mix(outgoingLight,mix(uSol,vec3(1.),.6)*mix(1.,.5,uNuit),mousse*.4+min(1.,on)*.34);` });
  const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); Object.assign(s.uniforms, uni, { uRonds: U.uRonds, uCoul: U.uCoul }); };
  const eau = new THREE.Mesh(new THREE.PlaneGeometry(24, 190, 6, 95).rotateX(-PI / 2), m); eau.receiveShadow = true; eau.position.y = NIV; eau.frustumCulled = false;
  const p = new THREE.Vector3(), v = new THREE.Vector3(), haut = new THREE.Vector3(), M = new THREE.Matrix4(); let pair = 0;
  return {
    eau,
    taille(w, h) { const k = Math.min(1, (leger ? 420 : 900) / Math.max(w, h)) * (leger ? 1 : .8); const a = w * k | 0, b = h * k | 0; if (a !== cible.width || b !== cible.height) { cible.setSize(a, b); pair = 0; } },
    // la vallée vue depuis le dessous de l'eau ; une image sur deux suffit, les rides cachent la différence
    refleter(S, cam) {
      if (pair++ % (leger ? 3 : 2)) return false; cam.updateMatrixWorld(); p.setFromMatrixPosition(cam.matrixWorld); v.set(0, 0, -1).transformDirection(cam.matrixWorld); haut.set(0, 1, 0).transformDirection(cam.matrixWorld);
      p.y = 2 * NIV - p.y; v.y *= -1; haut.y *= -1; haut.multiplyScalar(1); M.lookAt(p, v.add(p), haut); mir.quaternion.setFromRotationMatrix(M); mir.position.copy(p); mir.near = cam.near; mir.far = cam.far; mir.projectionMatrix.copy(cam.projectionMatrix); mir.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mir.updateMatrixWorld();
      uni.uVR.value.copy(mir.matrixWorldInverse); uni.uPR.value.copy(mir.projectionMatrix); eau.visible = false; R.setRenderTarget(cible); R.clear(); R.render(S, mir); R.setRenderTarget(null); eau.visible = true; return true;
    },
    neuf() { pair = 0; }, detruire() { cible.dispose(); },
  };
}
