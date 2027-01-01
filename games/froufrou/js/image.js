// L'image finale : creux ombrés, lointains flous, lumières qui rayonnent, couleurs étalonnées.
import * as THREE from '../vendor/three.min.js';
import { LOW } from './sdf.js';

export function creerImage(R) {
  if (R.rust) { const I = R.rust.chaine(R); return { taille: I.taille, rendre(Sc, c, d, o = {}) { R.setRenderTarget(I.A); R.render(Sc, c); I.finir(c, o.net || [d + 1.6, d + 9, d + 46], { flou: o.flou ?? 4.6, eclat: o.eclat ?? .8, sat: o.sat ?? 1.1, ombre: o.ombre || '#3a1a5c', expo: o.expo ?? 1 }); } }; }
  const cible = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const A = cible({ depthBuffer: true, samples: devicePixelRatio > 1.4 ? 2 : 4 }), loin = cible(), flou = cible(), q1 = cible(), q2 = cible(), h1 = cible(), h2 = cible(), o1 = cible({ type: undefined }), o2 = cible({ type: undefined }); A.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const S = new THREE.Scene(), ecran = new THREE.Mesh(g); ecran.frustumCulled = false; S.add(ecran);
  const passe = (uni, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(uni).map(([k, v]) => [k, { value: v }])), vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; ' + f });
  const PROF = 'uniform sampler2D tP; uniform vec2 cz; uniform vec3 net; float dist(vec2 u){ float z=texture2D(tP,u).x*2.-1.; return 2.*cz.x*cz.y/(cz.y+cz.x-z*(cz.y-cz.x)); } float loin(vec2 u){ float d=dist(u); return .45*smoothstep(net.x,net.y,d)+.55*smoothstep(net.y,net.z,d); }';
  const N = LOW ? 14 : 28, K = LOW ? 7 : 12, V2 = () => new THREE.Vector2(), V3 = () => new THREE.Vector3();
  const p = {
    creux: passe({ tP: A.depthTexture, inv: new THREE.Matrix4(), px: V2(), ech: 1, cz: V2() }, `uniform sampler2D tP; uniform mat4 inv; uniform vec2 px,cz; uniform float ech;
      vec3 pos(vec2 u){ vec4 q=inv*vec4(u*2.-1.,texture2D(tP,u).x*2.-1.,1.); return q.xyz/q.w; }
      void main(){ vec3 c=pos(v); if(-c.z>60.){ gl_FragColor=vec4(1.); return; } vec3 a=pos(v+vec2(px.x,0.))-c, a2=c-pos(v-vec2(px.x,0.)), b=pos(v+vec2(0.,px.y))-c, b2=c-pos(v-vec2(0.,px.y)); if(abs(a2.z)<abs(a.z)) a=a2; if(abs(b2.z)<abs(b.z)) b=b2; vec3 n=normalize(cross(a,b));
        float h=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283, r=.42, s=0.; float e=min(r*ech/-c.z,.12);
        for(int i=0;i<${K};i++){ float f=(float(i)+.5)/${K}.; float w=h+float(i)*2.39996; vec2 o=vec2(cos(w),sin(w))*sqrt(f)*e; o.x*=px.x/px.y; vec3 q=pos(v+o)-c; float d=length(q)+1e-4; s+=max(0.,dot(n,q)/d-.12)*smoothstep(r*1.8,r*.3,d); }
        gl_FragColor=vec4(vec3(clamp(1.-s*2.1/${K}.,0.,1.)),1.); }`),
    lisse: passe({ tC: null, tP: A.depthTexture, px: V2(), cz: V2() }, `uniform sampler2D tC,tP; uniform vec2 px,cz; float dist(vec2 u){ float z=texture2D(tP,u).x*2.-1.; return 2.*cz.x*cz.y/(cz.y+cz.x-z*(cz.y-cz.x)); }
      void main(){ float d=dist(v),s=0.,w=0.; for(int i=-2;i<3;i++) for(int j=-2;j<3;j++){ vec2 u=v+px*vec2(float(i),float(j))*1.3; float k=1./(1.+abs(dist(u)-d)*14.); s+=texture2D(tC,u).r*k; w+=k; } gl_FragColor=vec4(vec3(s/w),1.); }`),
    // on ne garde que ce qui est loin : la poupée ne bave pas sur le fond
    loin: passe({ tC: null, tP: A.depthTexture, cz: V2(), net: V3() }, PROF + 'uniform sampler2D tC; void main(){ float l=loin(v); gl_FragColor=vec4(min(texture2D(tC,v).rgb,vec3(7.))*l,l); }'),
    flou: passe({ tC: null, px: V2(), r: 5 }, `uniform sampler2D tC; uniform vec2 px; uniform float r; void main(){ vec4 s=texture2D(tC,v); float k=max(s.a,.2); for(int i=1;i<${N};i++){ float f=float(i),a=f*2.39996,d=sqrt(f/${N}.); s+=texture2D(tC,v+vec2(cos(a),sin(a))*d*r*k*px); } gl_FragColor=s; }`),
    vif: passe({ tC: null, px: V2() }, 'uniform sampler2D tC; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec3 a=min(texture2D(tC,v+px*vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)).rgb,vec3(8.)); float m=max(a.r,max(a.g,a.b)); c+=a*smoothstep(1.08,2.6,m)/(1.+m*.25); } gl_FragColor=vec4(c*.25,1.); }'),
    gauss: passe({ tC: null, px: V2() }, 'uniform sampler2D tC; uniform vec2 px; void main(){ vec3 c=texture2D(tC,v).rgb*.2; c+=(texture2D(tC,v+px*1.4).rgb+texture2D(tC,v-px*1.4).rgb)*.24; c+=(texture2D(tC,v+px*3.3).rgb+texture2D(tC,v-px*3.3).rgb)*.115; c+=(texture2D(tC,v+px*5.3).rgb+texture2D(tC,v-px*5.3).rgb)*.045; gl_FragColor=vec4(c,1.); }'),
    fin: passe({ tC: null, tL: null, tQ: null, tH: null, tO: null, tP: A.depthTexture, cz: V2(), net: V3(), eclat: .8, sat: 1.1, ombre: new THREE.Color('#3a1a5c'), rap: 1, expo: 1 }, PROF + `uniform sampler2D tC,tL,tQ,tH,tO; uniform float eclat,sat,rap,expo; uniform vec3 ombre;
      void main(){ vec3 c=texture2D(tC,v).rgb; float o=texture2D(tO,v).r; c*=mix(mix(ombre,vec3(1.),.18),vec3(1.),o); vec4 f=texture2D(tL,v); float l=loin(v); if(f.a>.01) c=mix(c,f.rgb/f.a,smoothstep(.02,.4,l));
        c+=(texture2D(tQ,v).rgb*.45+texture2D(tH,v).rgb*.8)*eclat; c*=expo; float y=dot(c,vec3(.25,.6,.15)); c=max(mix(vec3(y),c,sat),0.); vec3 b=min(c,1.); c=mix(c,c*b*(3.-2.*b)+max(c-1.,0.),.3);
        vec2 w=(v-.5)*vec2(min(rap,1.4),1.); c=mix(c,c*mix(ombre,vec3(1.),.5),smoothstep(.45,1.,length(w))*.5); gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/255.; }`),
  };
  let W = 4, H = 4; const tirer = (m, t) => { ecran.material = m; R.setRenderTarget(t); R.render(S, cam); };
  return {
    taille(w, h) { w = Math.max(4, w | 0); h = Math.max(4, h | 0); if (w === W && h === H) return; W = w; H = h; A.setSize(w, h); for (const [t, k] of [[loin, 2], [flou, 2], [o1, 2], [o2, 2], [q1, 4], [q2, 4], [h1, 10], [h2, 10]]) t.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); },
    rendre(Sc, c, d, o = {}) {
      R.setRenderTarget(A); R.clear(); R.render(Sc, c); const net = o.net || [d + 1.6, d + 9, d + 46];
      for (const m of [p.loin, p.fin, p.creux, p.lisse]) { m.uniforms.net?.value.set(...net); m.uniforms.cz.value.set(c.near, c.far); }
      const a = p.creux.uniforms; a.inv.value.copy(c.projectionMatrixInverse); a.px.value.set(1 / W, 1 / H); a.ech.value = c.projectionMatrix.elements[5] * .5; tirer(p.creux, o1); p.lisse.uniforms.tC.value = o1.texture; p.lisse.uniforms.px.value.set(1 / o1.width, 1 / o1.height); tirer(p.lisse, o2);
      p.loin.uniforms.tC.value = A.texture; tirer(p.loin, loin);
      p.flou.uniforms.tC.value = loin.texture; p.flou.uniforms.px.value.set(1 / loin.width, 1 / loin.height); p.flou.uniforms.r.value = (o.flou ?? 4.6) * loin.height / 400; tirer(p.flou, flou);
      p.vif.uniforms.tC.value = A.texture; p.vif.uniforms.px.value.set(1 / W, 1 / H); tirer(p.vif, q1);
      const gs = (a, b, x, y) => { p.gauss.uniforms.tC.value = a.texture; p.gauss.uniforms.px.value.set(x / b.width, y / b.height); tirer(p.gauss, b); };
      gs(q1, q2, 1, 0); gs(q2, q1, 0, 1); gs(q1, h1, 1, 0); gs(h1, h2, 0, 1); gs(h2, h1, 1.7, 0); gs(h1, h2, 0, 1.7);
      const u = p.fin.uniforms; u.tC.value = A.texture; u.tL.value = flou.texture; u.tQ.value = q1.texture; u.tH.value = h2.texture; u.tO.value = o2.texture; u.rap.value = W / H; u.eclat.value = o.eclat ?? .8; u.sat.value = o.sat ?? 1.1; u.expo.value = o.expo ?? 1; u.ombre.value.set(o.ombre || '#3a1a5c'); tirer(p.fin, null);
    },
  };
}
