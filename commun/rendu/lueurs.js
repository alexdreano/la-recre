// Les lueurs de Three.js (UnrealBloomPass) sans son composeur : la scène est lissée une seule fois, puis tout se rejoint dans une seule passe à l'écran.
// Le composeur, lui, ajoutait les lueurs sur l'image encore lissée (quatre échantillons par point) et la recopiait à chaque étape : même résultat, bien plus de mémoire remuée.
import * as THREE from 'three';
import { FullScreenQuad } from '../three-0.170.0/jsm/postprocessing/Pass.js';
import { UnrealBloomPass } from '../three-0.170.0/jsm/postprocessing/UnrealBloomPass.js';

/* force, rayon, seuil : ceux d'UnrealBloomPass   part : les lueurs sont calculées sur une image `part` fois plus petite
   ombres : une GTAOPass déjà réglée, facultative   teinter : étalonnage de `c`, la couleur affichée, à la position `u` */
export function creerLueurs(R, S, cam, { force, rayon, seuil, part = 1, ombres = null, teinter = '' }) {
  if (R.rust) { const c = R.rust.chaine(R); return { lueurs: {}, ombres, avec: { lueurs: true, ombres: !!ombres }, taille: c.taille, destroy: c.destroy, rendre() { R.setRenderTarget(c.A); R.render(S, cam); c.finir(cam, [1e4, 2e4, 3e4], { flou: 0, eclat: Math.min(1, .35 + force * .5) }); } }; }
  const cible = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const A = cible({ depthBuffer: true, samples: 4, resolveDepthBuffer: false }), B = ombres && cible(), ecran = new FullScreenQuad(null), lueurs = new UnrealBloomPass(new THREE.Vector2(4, 4), force, rayon, seuil);
  { const { fsQuad } = lueurs, dessine = fsQuad.render.bind(fsQuad); fsQuad.render = r => { if (fsQuad.material !== lueurs.blendMaterial) dessine(r); }; } // la dernière passe les ajoute elle-même
  const passe = (uni, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(uni).map(([k, v]) => [k, { value: v }])), vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; ' + f });
  const fonce = passe({ tC: A.texture, tO: null, k: 1 }, 'uniform sampler2D tC,tO; uniform float k; void main(){ gl_FragColor=vec4(texture2D(tC,u).rgb*mix(vec3(1.),texture2D(tO,u).rgb,k),1.); }');
  const fin = passe({ tC: null, tL: lueurs.renderTargetsHorizontal[0].texture, eclat: 1 }, `uniform sampler2D tC,tL; uniform float eclat; void main(){ vec4 h=texture2D(tL,u); gl_FragColor=vec4(texture2D(tC,u).rgb+h.rgb*h.a*eclat,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    ${teinter && `vec3 c=gl_FragColor.rgb; ${teinter} gl_FragColor=vec4(c,1.);`} }`);
  const tirer = (m, t) => { ecran.material = m; R.setRenderTarget(t); ecran.render(R); };
  return {
    lueurs, ombres, avec: { lueurs: true, ombres: !!ombres },
    taille(w, h) { A.setSize(w, h); lueurs.setSize(Math.ceil(w / part), Math.ceil(h / part)); B?.setSize(w, h); ombres?.setSize(w, h); },
    rendre() {
      R.setRenderTarget(A); R.render(S, cam); let I = A; const { avec } = this;
      if (ombres && avec.ombres) { ombres.output = ombres.constructor.OUTPUT.Off; ombres.render(R, null, null); fonce.uniforms.tO.value = ombres.pdRenderTarget.texture; fonce.uniforms.k.value = ombres.blendIntensity; tirer(fonce, B); I = B; }
      if (avec.lueurs) lueurs.render(R, null, I); fin.uniforms.tC.value = I.texture; fin.uniforms.eclat.value = +avec.lueurs; tirer(fin, null);
    },
    destroy() { A.dispose(); B?.dispose(); lueurs.dispose(); ombres?.dispose(); fonce.dispose(); fin.dispose(); ecran.dispose(); },
  };
}
