// Le visage vivant : yeux, cils, sourcils et bouche sont dessinés par la matière de la tête, donc animables en continu.
import * as THREE from '../vendor/three.min.js';
import { BRUIT } from './matiere.js';
import { HC } from './body.js';

// peau : lumière qui passe un peu au travers, duvet clair sur les bords
export const PEAU = `{ vec3 Vv=normalize(vViewPosition); float fr=pow(1.-saturate(dot(normal,Vv)),3.); outgoingLight+=diffuseColor.rgb*fr*vec3(.42,.26,.22)*peauM;
  #if NUM_DIR_LIGHTS > 0
  { float nl=dot(normal,directionalLights[0].direction); float ss=smoothstep(-.45,.1,nl)*smoothstep(.55,.0,nl); outgoingLight+=diffuseColor.rgb*directionalLights[0].color*vec3(.24,.085,.055)*ss*.26*peauM; }
  #endif
}\noutgoingLight=mix(vec3(dot(outgoingLight,vec3(.3,.59,.11))),outgoingLight,1.-.16*peauM)*mix(vec3(1.),vec3(1.07,.965,1.03),peauM);
#include <opaque_fragment>`;

const GL = `varying vec3 vF; uniform vec4 uOeil; uniform vec2 uReg; uniform vec3 uIris,uLev,uSour,uFard; uniform float uFa,uH; uniform vec4 uBou; float peauM=1.; float lisseM=0.; vec3 emiM=vec3(0.);
${BRUIT}
vec3 visage(vec3 c, vec3 p){
  if(p.z<.015) return c; float s=p.x>0.?1.:-1., px=length(fwidth(p.xy))*.75; vec3 peau=c;
  // ---- oeil : repère tourné, extérieur vers +x
  vec2 e=vec2(p.x*s-.0432,p.y+.0045); float ti=mix(.10,.03,uH); e=vec2(e.x*cos(ti)+e.y*sin(ti),-e.x*sin(ti)+e.y*cos(ti)); e/=mix(1.,.90,uH);
  float A=.0272,u=e.x/A,k=max(0.,1.-u*u),ou=s>0.?uOeil.x:uOeil.y,j=uOeil.z, base=.0022*u;
  float hT=mix(.0212,.0168,uH)*pow(k,.56)*(1.+.08*u), hB=mix(.0186,.0158,uH)*pow(k,.60);
  float cl=base+k*mix(-.0095,.0088,j), top=mix(cl,base+hT,ou), bot=mix(cl,base-hB+j*.0062*k,ou);
  // fard et paupière
  float at=e.y-top, z1=smoothstep(1.55,.7,abs(u-.12));
  if(uFa>0.) c=mix(c,uFard,uFa*z1*smoothstep(.019,.002,e.y-(base+hT*.98))*smoothstep(-.001,.001,e.y-(mix(cl,base+hT,ou)))*.8);
  c*=1.-.16*z1*smoothstep(.0085,.0,at)*step(0.,at);
  float pl=base+hT*1.02+.0060; c=mix(c,c*vec3(.62,.46,.44),.62*(1.-uH*.45)*smoothstep(1.02,.7,abs(u))*smoothstep(.0009+px,.0,abs(e.y-pl)));
  c*=1.-.10*smoothstep(1.1,.3,abs(u))*smoothstep(.007,.0,bot-e.y)*step(e.y,bot);
  float ins=smoothstep(-px,px,top-e.y)*smoothstep(-px,px,e.y-bot)*step(abs(u),1.);
  if(ins>0.){ vec2 g=vec2(-.0008+uReg.x*s,.0024+uReg.y), q=e-g; float R=mix(.0202,.0180,uH),d=length(q)/R,y=q.y/R; vec3 w=vec3(.93,.91,.93)*mix(.70,1.,smoothstep(1.02,.45,abs(u)));
    vec2 n=q/max(length(q),1e-5); float f=br(vec3(n*9.,d*2.5))*.6+br(vec3(n*21.,d*4.))*.4; vec3 ir=uIris*mix(1.75,.42,smoothstep(-.75,.75,y))*(.66+.68*f); ir+=uIris*(uIris*.6+.5)*smoothstep(.95,.62,d)*smoothstep(.50,.72,d)*smoothstep(-.05,-.8,y)*1.5; ir*=mix(1.,.16,smoothstep(.80,.99,d)); ir=mix(ir,vec3(.010,.006,.016),smoothstep(.50,.42,d));
    vec3 o=mix(w,ir,smoothstep(1.+px/R*1.2,1.-px/R*1.2,d)); o*=mix(vec3(.40,.34,.44),vec3(1.),smoothstep(-.0005,.0085,top-e.y)); c=mix(c,o,ins); peauM*=1.-ins; lisseM=max(lisseM,ins);
    vec2 h=q-vec2(s*.0062,.0066); float b=smoothstep(.0050+px,.0050-px,length(h*vec2(1.,.88))); h=q+vec2(s*.0064,.0068); b+=.75*smoothstep(.0024+px,.0024-px,length(h)); h=q+vec2(s*.0090,.0022); b+=.4*smoothstep(.0012+px,.0012-px,length(h)); emiM+=vec3(1.25)*b*ins*smoothstep(0.,.003,top-e.y); }
  // cils
  float x1=u<1.?top:.0022+(u-1.)*.0095, th=mix(mix(.0013,.0044,smoothstep(-1.,.75,u)),mix(.0012,.0023,smoothstep(-1.,.6,u)),uH); if(u>1.) th*=mix(max(0.,1.-(u-1.)*2.9),0.,uH); float dl=e.y-x1, li=smoothstep(-px-.0004,px,dl)*smoothstep(th+px,th-px,dl)*step(-1.02,u)*step(.00005,th);
  if(uH<.5&&u>-.75&&dl>0.){ float L=mix(.0034,.0112,smoothstep(-.6,.95,u)), v=dl/L, uu=u-dl*(10.+22.*max(u,0.)); float t=abs(fract(uu*5.4+.2)-.5); if(uu<1.12) li=max(li,smoothstep(.09,-.02,t-.40*(1.-v)*(1.-v*.4))*step(v,1.)); }
  c=mix(c,vec3(.022,.011,.017),li*.97); lisseM*=1.-li;
  float lb=smoothstep(.0010+px,.0,abs(e.y-bot))*step(abs(u),1.)*smoothstep(-.9,.6,u)*(1.-uH*.5); c=mix(c,vec3(.16,.07,.075),lb*.62*max(ou,.2));
  // sourcil
  { float v=(p.x*s-.0172)/mix(.0545,.0560,uH), yb=mix(.0370,.0345,uH)+uBou.z*.0062+mix(.0095,.0062,uH)*(1.-pow((v-.58)/.62,2.))-.006+mix(.0052,.0022,uH)*pow(max(0.,1.-v),1.6)-uBou.w*.006*(1.-v), t=mix(mix(.0036,.0010,v),mix(.0054,.0016,v),uH)*smoothstep(-.03,.10,v)*smoothstep(1.03,.9,v); float q=p.y-yb+(br(vec3(p.x*900.,p.y*260.,0.))-.5)*.0011; float m=smoothstep(t+px+.0004,t-px-.0004,abs(q))*step(0.,v)*step(v,1.03); c=mix(c,uSour*(.72+.55*br(vec3(p.x*1500.-p.y*700.,p.y*300.,3.))),m*.88); }
  // bouche
  { float so=uBou.x, op=uBou.y, W=(.0212+.0046*max(so,0.)-.004*op*(1.-max(so,0.)))*(1.+uH*.10), m=p.x/W, kk=max(0.,1.-m*m), bs=-.0705+(.0012+so*.0068)*m*m-so*.0012;
    float hu=(.0060-.0016*exp(-m*m*26.))*pow(kk,.85)*mix(1.,.72,uH), hl=.0074*pow(kk,.70)*mix(1.,.86,uH), a=bs+op*.0018*kk, b=bs-op*.0150*pow(kk,.62), y=p.y;
    float lv=smoothstep(-px,px,a+hu-y)*smoothstep(-px,px,y-(b-hl))*step(abs(m),1.); float dd=y>a?(y-a)/max(hu,1e-4):(b-y)/max(hl,1e-4); vec3 lc=uLev*(y>bs?mix(.92,.74,dd):mix(1.12,.86,dd)); c=mix(c,lc,lv*.96); lisseM=max(lisseM,lv*.32*(1.-uH*.6)); peauM*=1.-lv*.4;
    float iv=smoothstep(-px,px,a-y)*smoothstep(-px,px,y-b)*step(abs(m),1.); if(op>.02){ vec3 i=mix(vec3(.20,.028,.045),vec3(.80,.24,.27),smoothstep(b+.0065,b+.001,y+m*m*.004)); i=mix(i,vec3(.96,.94,.92),smoothstep(a-.0052-px,a-.0052+px,y)*smoothstep(.96,.8,abs(m))); c=mix(c,i,iv); }
    float tr=smoothstep(.0008+px,.0,abs(y-bs))*step(abs(m),1.)*(1.-smoothstep(.0,.12,op)); c=mix(c,uLev*vec3(.26,.14,.16),tr*.85); float co=length((p.xy-vec2(s*W*1.01,-.0705+.0012+so*.0056))*vec2(1.,.9)); c*=1.-.30*smoothstep(.0042,.0,co);
    emiM+=vec3(.20)*smoothstep(.0085,.0,length((p.xy-vec2(.0042,b-hl*.42))*vec2(1.,3.6)))*lv*(1.-uH*.8); }
  return c;
}`;

export function visageMat(map) {
  const C = () => ({ value: new THREE.Color() }), m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map, roughness: .50, sheen: .4, sheenRoughness: .45, clearcoat: .10, clearcoatRoughness: .12 }); m.sheenColor.set('#ffae98').multiplyScalar(.32);
  const U = { uOeil: { value: new THREE.Vector4(1, 1, 0, 0) }, uReg: { value: new THREE.Vector2() }, uIris: C(), uLev: C(), uSour: C(), uFard: C(), uFa: { value: 0 }, uH: { value: 0 }, uBou: { value: new THREE.Vector4() } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec3 aP; varying vec3 vF;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvF=aP-vec3(${HC.map(v => v.toFixed(4)).join()});`);
    s.fragmentShader = GL + '\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=visage(diffuseColor.rgb,vF);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,lisseM);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=mix(material.clearcoat,1.,lisseM); material.sheenColor*=peauM;')
      .replace('#include <opaque_fragment>', 'outgoingLight+=emiM;\n' + PEAU);
  };
  m.customProgramCacheKey = () => 'visage'; m.userData.U = U; return m;
}
