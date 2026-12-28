// « Dodo » : ce qu'on voit par la fenêtre. Quatre nuits : la lune, la pluie sur la vitre, la neige, les lucioles.
import { THREE, C, BRUIT } from './formes.js';

export const NUITS = [
  { haut: '#0d1a66', bas: '#7a6cf0', nue: '#b9a4ff', sol: '#232a72' },
  { haut: '#0c2c4c', bas: '#3f8fa8', nue: '#6fb7c8', sol: '#123a4e' },
  { haut: '#1b2f7a', bas: '#d79ad8', nue: '#ffd0e4', sol: '#dfe6ff' },
  { haut: '#062a3e', bas: '#3aa886', nue: '#8fe0b0', sol: '#0c3a34' },
];
export function creerCiel() {
  return new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: 0 }, a: { value: C('#000') }, b: { value: C('#000') }, n: { value: C('#000') }, s: { value: C('#000') }, tard: { value: 0 }, vis: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec3 w; varying vec2 v; void main(){ v=uv; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: BRUIT + /* glsl */`
    varying vec3 w; varying vec2 v; uniform float t,k,tard; uniform vec3 a,b,n,s; uniform vec2 vis;
    float toits(vec2 p,float e,float g){ float x=p.x*e+g,i=floor(x),f=fract(x)-.5,h=.3+.55*h21(vec2(i,g)); return h+.34*(1.-abs(f)*2.)*step(.35,h21(vec2(i,g+4.))); }
    float sapin(vec2 p,float e,float g){ float x=p.x*e+g,i=floor(x),f=abs(fract(x)-.5)*2.,h=.5+.9*h21(vec2(i,g)); float y=p.y*e; float d=0.; for(int q=0;q<4;q++){ float yy=h*(.1+.26*float(q)); d=max(d,step(yy,y)*step(f,(1.-(y-yy)/(h*.34))*(.62-.13*float(q)))); } return d; }
    vec3 fond(vec2 p,float net){ // p en unités du monde ; net : contours nets ou flous
      float h=clamp((p.y-1.)/6.,0.,1.); vec3 c=mix(b,a,pow(h,.62)); c*=1.-tard*.25; float nu=fbm(vec2(p.x*.34+t*.012,p.y*.9)); c=mix(c,n,smoothstep(.48,.85,nu)*(.55-h*.3));
      if(k<.5||(k>1.5&&k<2.5)||k>2.5){ vec2 g=p*2.3,i=floor(g); float r=h21(i); vec2 o=fract(g)-.5-(vec2(h21(i+3.),h21(i+9.))-.5)*.7; c+=step(.55,r)*smoothstep(.075*r*(1.+.4/net),.0,length(o))*(.6+.4*sin(t*(1.+r*2.)+r*40.))*vec3(1.7,1.55,1.3)*smoothstep(.12,.5,h); }
      if(k<.5||k>2.5){ vec2 m=p-vec2(k<.5?.35:-.9,5.05+tard*.35); m.x=mod(m.x+5.5,11.)-5.5; float d=length(m),R=k<.5?.86:.5; vec3 lc=vec3(1.55,1.42,1.08)*(1.-.16*smoothstep(.22,.17,length(m-vec2(.24,.22)))-.13*smoothstep(.3,.24,length(m+vec2(.26,.18)))-.1*smoothstep(.14,.1,length(m-vec2(-.2,.42)))); c=mix(c,lc,smoothstep(R+.02/net,R-.02/net,d)); c+=vec3(.62,.6,1.)*exp(-max(0.,d-R)*1.15)*.42; }
      if(k>1.5&&k<2.5){ float au=fbm(vec2(p.x*.5+t*.03,1.))*1.6+4.2; float q=p.y-au; c+=vec3(.25,.9,.75)*exp(-abs(q)*1.6)*step(0.,q)*(.35+.25*sin(p.x*6.+t*.6+fbm(p*2.)*5.))*.8; }
      for(int l=0;l<3;l++){ float f=float(l),y=2.45-f*.55+.5*sin(p.x*(.45+f*.2)+f*2.3)+.1*sin(p.x*1.9+f); vec3 co=mix(mix(b,s,.45+f*.28),s,.25*f)*(k>1.5&&k<2.5?1.12-f*.02:.8-f*.14); float ob=0.;
        if(k<1.5){ float to=toits(p,.95+f*.22,f*3.7+1.); ob=step(p.y,y+to*(1.1-f*.15)); vec2 fe=vec2(fract(p.x*(.95+f*.22)+f*3.7+1.)-.5,p.y-y-.16); vec2 fi=abs(vec2(mod(fe.x+.25,.25)-.125,mod(fe.y,.34)-.17))-vec2(.05,.08); float al=step(.45+tard*.35,h21(floor(vec2((p.x*(.95+f*.22)+f*3.7+1.)*4.,fe.y/.34))+f)); c=mix(c,co,smoothstep(.0,.03/net,y+to*(1.1-f*.15)-p.y)); c+=vec3(1.5,.92,.4)*al*step(max(fi.x,fi.y),0.)*step(p.y,y+.62)*step(y-.1,p.y)*(k<.5?1.:.8); }
        else if(k<2.5){ float sa=sapin(vec2(p.x,p.y-y+.05),1.05-f*.14,f*2.7); c=mix(c,mix(vec3(.16,.27,.42),vec3(.92,.95,1.05),smoothstep(.35,.8,n2(p*vec2(5.,9.))+.25*sin(p.y*16.)))*(.82-f*.1),sa*.96); c=mix(c,co*(.9+.2*n2(p*3.)),smoothstep(-.02,.03,y-p.y)); }
        else { float x=p.x*1.4+f*2.,fo=y+.55*fbm(vec2(x*1.3,f*4.))+.35*abs(sin(x*2.2+f))+.12*n2(vec2(x*9.,f)); c=mix(c,co*(.85+.35*n2(p*vec2(6.,5.))),smoothstep(.0,.05/net,fo-p.y)); } }
      if(k>2.5) for(int i=0;i<16;i++){ float f=float(i),q=t*(.12+.05*h21(vec2(f,1.)))+f*7.; vec2 o=vec2(-4.6+9.2*h21(vec2(f,3.))+sin(q*1.7)*.8,1.4+2.6*h21(vec2(f,5.))+cos(q*2.3)*.5); vec2 pp=p; pp.x=mod(pp.x+5.5,11.)-5.5; float d=length(pp-o),e=pow(.5+.5*sin(t*(1.2+h21(vec2(f,8.)))+f*2.),2.); c+=vec3(1.5,1.6,.45)*e*(smoothstep(.055,.02,d)*1.6+.05/(d*d*24.+.12)); }
      return c; }
    void main(){ vec2 p=vec2(w.x+vis.x*.5,w.y+vis.y*.3); vec3 c;
      if(k>.5&&k<1.5){ // la pluie : des perles immobiles et des gouttes qui glissent, où la ville se retourne
        vec2 d=vec2(0.); float gl=0.; vec2 q=w.xy; for(int l=0;l<2;l++){ float f=float(l),e=2.4+f*1.7; vec2 g=q*vec2(e,e*.42); float col=floor(g.x); g.y+=t*(.12+.16*h21(vec2(col,f)))+h21(vec2(col,f+3.))*7.; vec2 i=vec2(col,floor(g.y)),u=fract(g)-.5; float r=h21(i+f*9.); if(r>.35){ float x=(r-.5)*.5+sin(g.y*6.+r*9.)*.06,y=.32*sin(t*.7+r*20.)*.6; vec2 o=vec2(u.x-x,(u.y-y)*2.4); float s=.13+.07*r,di=length(o*vec2(1.,o.y>0.?.75:1.25)); float m=smoothstep(s,s*.6,di); d+=o*m*3.2; gl=max(gl,m*smoothstep(.09,.0,length(o-vec2(-.04,.05)))); float tr=smoothstep(.05,.0,abs(u.x-x))*step(y,u.y)*smoothstep(.5,.1,u.y-y)*.5; d.x+=(u.x-x)*tr*5.; } }
        { vec2 g=q*7.5,i=floor(g),u=fract(g)-.5-(vec2(h21(i),h21(i+7.))-.5)*.6; float r=h21(i+2.),m=smoothstep(.2*r+.03,.1*r,length(u))*step(.4,r); d+=u*m*2.4; gl=max(gl,m*smoothstep(.09,.0,length(u-vec2(-.05,.06)))*.7); }
        float bu=smoothstep(.55,.2,v.y)*.16+.1; c=mix(fond(p-d*1.1,.22+length(d)*1.5),n,bu); c+=gl*vec3(.7,.85,1.); c+=vec3(.8,.9,1.)*step(.9975,fract(sin(floor(t*.21)*91.7)*431.))*0.; }
      else { c=fond(p,1.); if(k>1.5&&k<2.5) for(int l=0;l<4;l++){ float f=float(l),e=1.5+f*1.1; vec2 g=w.xy*e+vec2(sin(t*.35+f+w.y*.8)*.35,t*(.34+.1*f)); vec2 i=floor(g),u=fract(g)-.5-(vec2(h21(i),h21(i+5.))-.5)*.7; float r=h21(i+f*3.); c=mix(c,vec3(1.12),smoothstep(.12*r+.02,.02,length(u))*step(.3,r)*(.95-f*.14)); }
        if(k>1.5&&k<2.5){ float gi=smoothstep(.62,1.,max(abs(v.x-.5),abs(v.y-.5))*2.*(.86+.3*fbm(w.xy*3.))); c=mix(c,vec3(.92,.97,1.1),gi*.7); } }
      gl_FragColor=vec4(c,1.); }` });
}
export const reglerCiel = (m, i) => { const u = m.uniforms, N = NUITS[i]; u.k.value = i; u.a.value.set(N.haut); u.b.value.set(N.bas); u.n.value.set(N.nue); u.s.value.set(N.sol); };
