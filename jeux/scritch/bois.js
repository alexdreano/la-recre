// Matières : le bois est calculé une fois par la carte graphique, puis réutilisé partout.
import * as THREE from 'three';

const BRUIT = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n2(p); p=p*2.03+17.1; a*=.5; } return s; }`;
export { BRUIT };

const tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), camP = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scP = new THREE.Scene(); scP.add(tri); tri.frustumCulled = false;
export function passe(R, mat, cible) { tri.material = mat; const a = R.autoClear; R.autoClear = false; R.setRenderTarget(cible); R.render(scP, camP); R.setRenderTarget(null); R.autoClear = a; }

// `dim` en unités du monde ; lames : largeur d'une planche (0 = une seule pièce)
export function bois(R, { px, py, dim, lames = 0, clair, moyen, fonce, seed = 0, relief = false }) {
  const rt = new THREE.WebGLRenderTarget(px, py, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false, colorSpace: relief ? THREE.NoColorSpace : THREE.SRGBColorSpace });
  const t = rt.texture; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  const m = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { d: { value: new THREE.Vector2(...dim) }, l: { value: lames }, s: { value: seed }, a: { value: new THREE.Color(clair) }, b: { value: new THREE.Color(moyen) }, c: { value: new THREE.Color(fonce) } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: BRUIT + /* glsl */`
    varying vec2 v; uniform vec2 d; uniform float l,s; uniform vec3 a,b,c;
    void main(){
      vec2 p=v*d; float id=0., joint=1., bord=0.;
      if(l>0.){ id=floor(p.y/l); float f=fract(p.y/l); float e=min(f,1.-f)*l; joint=smoothstep(.0,.022,e); bord=1.-smoothstep(.0,.09,e); }
      float g=h21(vec2(id,s+3.)); vec2 q=p+vec2(g*37.+s*11.,g*19.+s*5.);
      // les veines ondulent et contournent quelques noeuds
      float dev=fbm(vec2(q.x*.34,q.y*1.5))*1.15+fbm(q*vec2(1.1,3.2))*.16;
      vec2 cn=vec2(floor(q.x/5.3)+.5,0.)*5.3; cn.y=q.y-p.y+(id+.35+.3*h21(vec2(cn.x,id)))*max(l,1.6); cn.x+=(h21(vec2(cn.x,id+7.))-.5)*3.;
      float no=h21(vec2(cn.x,id+1.))>.62?1.:0.; vec2 dn=(q-cn)*vec2(.55,1.35); float rn=length(dn); float inf=no*exp(-rn*rn*9.);
      float an=(q.y*1.25+dev+inf*.85)*8.5; float w=.5+.5*sin(an*1.7+sin(an*.6)*1.4); w=pow(w,1.7);
      float fib=n2(vec2(q.x*2.4,q.y*95.))*.55+n2(vec2(q.x*7.,q.y*210.))*.45;
      float pore=smoothstep(.76,.97,n2(vec2(q.x*4.2,q.y*70.)))*(.35+.65*w);
      float tache=fbm(q*vec2(.45,.9));
      ${relief ? `float h=.62-.22*w-.2*pore+.12*fib; h*=mix(.35,1.,joint); h-=bord*.12; float r=.40+.22*w+.16*pore+.12*tache; gl_FragColor=vec4(h,clamp(r,0.,1.),0.,1.);`
        : `vec3 col=mix(a,b,clamp(w*.62+tache*.42-.1,0.,1.)); col=mix(col,c,clamp(pore*.5+inf*.8*smoothstep(.55,.0,rn)+(fib-.5)*.2,0.,.9)); col*=.86+.3*g+.12*(fib-.5); col*=mix(.22,1.,joint)*(1.-bord*.2); gl_FragColor=vec4(col,1.);`}
    }` });
  passe(R, m, rt); m.dispose(); return t;
}

// Copie le bois clair dans un canevas : les faces imprimées y piochent leur fond.
export function planche(R, taille = 1024) {
  const o = { px: taille, py: taille, dim: [4.4, 4.4], clair: '#f7d9a6', moyen: '#e8b67a', fonce: '#b06f3c', seed: 4 }, rt = new THREE.WebGLRenderTarget(taille, taille, { depthBuffer: false });
  const t = bois(R, o), m = new THREE.ShaderMaterial({ uniforms: { t: { value: t } }, depthTest: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor=vec4(pow(texture2D(t,v).rgb,vec3(1./2.2)),1.); }' });
  passe(R, m, rt); const d = new Uint8Array(taille * taille * 4); R.readRenderTargetPixels(rt, 0, 0, taille, taille, d); rt.dispose(); m.dispose();
  const c = toile(taille, taille); c.x.putImageData(new ImageData(new Uint8ClampedArray(d.buffer), taille, taille), 0, 0); c.tex3 = t; return c;
}
export function toile(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.x = c.getContext('2d'); return c; }
export function texture(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function rond(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); }
