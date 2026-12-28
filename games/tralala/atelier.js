// L'atelier des nuages : huit cumulus calculés en vrai volume (la lumière traverse la vapeur), rangés dans img/nuages.webp.
// Le jeu ne charge pas ce fichier. Pour refaire la planche, dans la console : (await import('/games/tralala/atelier.js')).planche() rend l'image.
// Trois étages en gris, de haut en bas : lumière de face, lumière venue de derrière, épaisseur. Quatre nuages par ligne, deux lignes par étage.
import * as THREE from 'three';
export async function planche(L = 640, H = 400) {
  const R = new THREE.WebGLRenderer({ preserveDrawingBuffer: true }), S = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), c2 = document.createElement('canvas'), W = L * 4; R.setSize(L, H, false); R.outputColorSpace = THREE.LinearSRGBColorSpace; c2.width = W; c2.height = H * 6; const g = c2.getContext('2d');
  const m = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, B: { value: [] }, bande: { value: new THREE.Vector2(0, 1) } }, defines: { NB: 30 }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; uniform float k; uniform vec4 B[NB];
    float h(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
    vec3 h3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
    float bul(vec3 x){ vec3 i=floor(x),f=fract(x); float d=1.; for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){ vec3 g=vec3(a,b,c); vec3 r=g+h3(i+g)-f; d=min(d,dot(r,r)); } return 1.-sqrt(d); }
    float dens(vec3 p, bool fin){ float d=9.; for(int i=0;i<NB;i++){ float e=length((p-B[i].xyz)*vec3(1.,1.08,1.))-B[i].w; float q=clamp(.5+.5*(d-e)/.09,0.,1.); d=mix(d,e,q)-.09*q*(1.-q); }
      if(d>.2) return 0.; vec3 q=p+k*3.7; float b=bul(q*4.6)*.6+(fin?bul(q*10.)*.28+bul(q*21.)*.12:.2); d-=(b-.46)*.24; d-=(n3(q*3.)-.5)*.09; d+=smoothstep(-.2,-.42,p.y)*.35; return smoothstep(.02,-.10,d); }
    float ombre(vec3 p, vec3 l, float s, float a){ float t=0.,d=s*.5; for(int i=0;i<7;i++){ t+=dens(p+l*d,i<3)*s; d+=s; s*=1.35; } return exp(-t*a); }
    void main(){ vec3 o=vec3((v.x*2.-1.)*1.06,-.47+v.y*1.325,1.1), dir=vec3(0.,-.04,-1.); float T=1.; vec2 lu=vec2(0.); vec3 L1=normalize(vec3(-.5,.75,.5)),L2=normalize(vec3(.12,.42,-1.)); float pas=2.2/72.;
      o+=dir*pas*h(vec3(v*977.,k)); for(int i=0;i<72;i++){ vec3 p=o+dir*pas*float(i); float d=dens(p,true); if(d>.01){ float a=1.-exp(-d*pas*34.); float f=ombre(p,L1,.04,15.),r=ombre(p,L2,.05,8.); lu+=T*a*vec2(f*.8+.2*ombre(p,vec3(.1,1.,.1),.05,6.),r); T*=1.-a; if(T<.01) break; } }
      float al=1.-T; vec2 b=smoothstep(vec2(0.),vec2(.07,.08),v)*smoothstep(vec2(0.),vec2(.07,.06),1.-v); al*=b.x*b.y; lu/=max(1.-T,.001); gl_FragColor=vec4(sqrt(lu),al,1.); }` });
  S.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); let g0 = 5; const h = () => (g0 = g0 * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 8; k++) {
    const haut = [.5, .74, .4, .86, .6, .44, .8, .64][k], larg = [.76, .62, .82, .5, .7, .8, .56, .68][k], B = []; for (let i = 0; i < 30; i++) { const x = (h() * 2 - 1) * larg, e = Math.max(0, 1 - (x / larg) ** 2) ** .6, y = i < 12 ? 0 : h() * e; B.push(new THREE.Vector4(x + (k % 2 ? .08 : -.06) * y, -.3 + y * haut * 1.05, (h() - .5) * .5 * e, (.12 + .16 * e * (1 - .45 * y) * (.6 + h() * .7)))); }
    m.uniforms.k.value = k; m.uniforms.B.value = B; R.render(S, cam); await new Promise(r => setTimeout(r, 30)); const t = document.createElement('canvas'); t.width = L; t.height = H; const q = t.getContext('2d', { willReadFrequently: true }); q.drawImage(R.domElement, 0, 0); const im = q.getImageData(0, 0, L, H);
    for (let c = 0; c < 3; c++) { const o = q.createImageData(L, H); for (let i = 0; i < L * H; i++) { const u = im.data[i * 4 + c]; o.data.set([u, u, u, 255], i * 4); } g.putImageData(o, (k % 4) * L, c * 2 * H + (k >> 2) * H); }
  }
  R.dispose(); return new Promise(r => c2.toBlob(r, 'image/webp', .9));
}
