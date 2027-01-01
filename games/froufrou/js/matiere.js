// Matières des décors : bois, pierre, feuillage, peinture... et le vent. Tout est calculé sur la carte graphique.
import * as THREE from '../vendor/three.min.js';

export const VENT = { value: 0 };
export const BRUIT = `float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float br(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return br(p)*.5+br(p*2.03+7.)*.27+br(p*4.1+3.)*.15+br(p*8.3)*.08; }`;
// relief tiré d'une hauteur calculée au pixel
export const RELIEF = `vec3 relief(vec3 N,float h){ vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r1=cross(b,N),r2=cross(N,a); float d=dot(a,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }`;

// L'ombre fixe du décor s'ajoute à l'ombre de la poupée, sur la même lumière.
{
  const c = THREE.ShaderChunk, a = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )', s = c.lights_fragment_begin, i = s.indexOf(a), j = s.indexOf('RE_Direct( directLight', i);
  if (i > 0 && j > 0) c.lights_fragment_begin = s.slice(0, i) + `float ombreFixe = 1.0;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
if ( receiveShadow ) ombreFixe = getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowIntensity, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] );
#endif
` + s.slice(i, j) + `#if UNROLLED_LOOP_INDEX == 0
directLight.color *= ombreFixe;
#endif
` + s.slice(j);
}

// lisière douce, comme du feutre ou de la pâte à modeler éclairée par le ciel
const LISIERE = k => `{ float fz=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); outgoingLight+=diffuseColor.rgb*(irradiance0+.12)*fz*${k}; }\n#include <opaque_fragment>`;
const IRR = `#include <lights_fragment_maps>\nirradiance0=irradiance*RECIPROCAL_PI;`;

export function decorMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, envMapIntensity: .8, ...o }), fort = o.metalness > .3 ? 0 : 1;
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec3 aL; attribute vec3 aM; varying vec3 vL; varying vec3 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=aL; vM=aM;');
    s.fragmentShader = `varying vec3 vL; varying vec3 vM; vec3 irradiance0=vec3(0.);\n${BRUIT}\n` + s.fragmentShader.replace('void main() {', RELIEF + '\nvoid main() {').replace('#include <color_fragment>', `#include <color_fragment>
      float px=length(fwidth(vL)), haut=0., net1=clamp(1.4-px*30.,0.,1.), net2=clamp(1.4-px*90.,0.,1.); vec3 mt=vM*${fort.toFixed(1)}; float pe=${fort.toFixed(1)}-max(mt.x,max(mt.y,mt.z));
      { float a=fb(vL*2.3); diffuseColor.rgb*=1.+(a-.5)*.22*${fort.toFixed(1)};
        if(mt.x>.02){ vec3 q=vL*vec3(26.,1.7,26.); q.xz+=br(vL*vec3(3.,1.1,3.))*3.5; float v=br(q), w=br(vL*vec3(120.,5.,120.)); diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.66,.60,.58),vec3(1.16,1.14,1.08),v*.75+w*.25),mt.x*net1); haut+=(v*.0035+w*.0012*net2)*mt.x*net1; }
        if(mt.y>.02){ float v=br(vL*13.), w=br(vL*31.); diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.60,.70,.72),vec3(1.22,1.18,.92),v*.6+w*.4),mt.y*net1); haut+=(v*.03+w*.014)*mt.y*net1; }
        if(mt.z>.02){ float v=br(vL*9.), w=br(vL*47.); diffuseColor.rgb*=mix(1.,.80+.22*v+.18*w,mt.z*net1); haut+=(v*.008+w*.0025*net2)*mt.z*net1; }
        if(pe>.02){ float w=br(vL*vec3(60.,17.,60.)); diffuseColor.rgb*=mix(1.,.955+.09*w,pe*net2); haut+=w*.0006*pe*net2; } }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(haut!=0.) normal=relief(normal,haut);')
      .replace('#include <lights_fragment_maps>', IRR).replace('#include <opaque_fragment>', LISIERE((fort * .7).toFixed(2)));
  };
  m.customProgramCacheKey = () => 'decor' + fort; return m;
}
// Sols naturels : herbe, sable, neige, terre
export function solMat(o = {}, genre = 0) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide, envMapIntensity: .7, ...o });
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
    s.fragmentShader = `varying vec3 vL; vec3 irradiance0=vec3(0.);\n${BRUIT}\n` + s.fragmentShader.replace('void main() {', RELIEF + '\nvoid main() {').replace('#include <color_fragment>', `#include <color_fragment>
      float px=length(fwidth(vL)), haut=0., net1=clamp(1.4-px*24.,0.,1.), net2=clamp(1.4-px*70.,0.,1.); float gr=fb(vL*vec3(.8,.8,.8)), v=br(vL*vec3(11.,3.,11.)), w=br(vL*vec3(44.,9.,44.));
      ${genre === 1 ? /* sable, neige */ `float rd=sin(vL.z*21.+vL.x*3.+(fb(vL*1.3)-.5)*17.)*.5+.5; diffuseColor.rgb*=1.+(gr-.5)*.16+(rd-.5)*.05*net1; haut=(rd*.010+w*.004*net2)*net1; diffuseColor.rgb+=step(.988,h31(floor(vL*vec3(150.,1.,150.))))*.5*net2;`
      : `diffuseColor.rgb*=mix(vec3(.74,.80,.86),vec3(1.2,1.16,1.),gr*.55+v*.27*net1+w*.18*net1); haut=(v*.018+w*.009*net2)*net1;`}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(haut!=0.) normal=relief(normal,haut);')
      .replace('#include <lights_fragment_maps>', IRR).replace('#include <opaque_fragment>', LISIERE('.5'));
  };
  m.customProgramCacheKey = () => 'sol' + genre; return m;
}
// Feuilles, herbes, algues : le vent les bouge, la lumière les traverse
export function vegetal(o = {}, { vent = .05, haut = false, dir = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .82, envMapIntensity: .7, ...o });
  m.onBeforeCompile = s => {
    s.uniforms.tv = VENT;
    s.vertexShader = 'uniform float tv; varying float vH;\n' + (dir ? 'attribute vec3 aN;\n' : '') + s.vertexShader.replace('#include <beginnormal_vertex>', dir ? '#include <beginnormal_vertex>\nobjectNormal=normalize(aN*vec3(1.)+objectNormal*.0001);' : '#include <beginnormal_vertex>')
      .replace('#include <defaultnormal_vertex>', dir ? 'vec3 transformedNormal=normalMatrix*objectNormal;' : '#include <defaultnormal_vertex>')
      .replace('#include <project_vertex>', `vH=${haut ? 'position.y' : dir ? '.5+.5*aN.y' : '1.'}; vec4 mvPosition=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        mvPosition=instanceMatrix*mvPosition; vec3 b0=instanceMatrix[3].xyz; float ph=b0.x*.9+b0.z*.7; float k=${haut ? 'position.y*position.y' : '1.'}*${vent.toFixed(3)};
        mvPosition.x+=k*(sin(tv*1.3+ph)*.7+sin(tv*2.9+ph*2.7+b0.y*3.)*.3); mvPosition.z+=k*.6*cos(tv*1.1+ph*1.3); ${haut ? '' : 'mvPosition.y+=k*.4*sin(tv*3.7+ph*9.);'}
        #endif
        mvPosition=modelViewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = 'varying float vH;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb*=mix(${haut ? '.42,1.18' : dir ? '.90,1.14' : '1.,1.'},smoothstep(0.,1.,vH));`)
      .replace('#include <normal_fragment_begin>', dir || haut ? 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;' : '#include <normal_fragment_begin>')
      .replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 2
        { vec3 L=directionalLights[2].direction; outgoingLight+=diffuseColor.rgb*directionalLights[2].color*pow(saturate(dot(-normalize(vViewPosition),L)*.5+.5),3.)*.22*vH; }
        #endif
        outgoingLight+=diffuseColor.rgb*${dir ? '.13' : '.03'};
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'veg' + vent + haut + dir; return m;
}
