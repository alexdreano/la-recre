// Lumières de Three.js r170, même image et moins de calculs : une lampe éteinte ou trop loin, une face tournée de l'autre côté et un point tout à l'ombre
// n'ajoutaient que des zéros, après le calcul complet du reflet et des ombres. À importer avant de créer le rendu ; la version de Three.js est vérifiée.
// Seulement dans les jeux où une mesure le justifie : 5 à 11 % de gagné dans But, Gloups, Hop, Ouf, Scritch et Zou, 2 % dans Toc Toc, mais 2 à 6 % de perdu dans Dodo, Tofu ou Psst, où le tri coûte plus que ce qu'il évite.
import { ShaderChunk } from 'three';

const remplace = (t, a, b) => { if (!t.includes(a)) throw new Error('lumieres.js : Three.js a changé, « ' + a.slice(0, 40) + ' » est introuvable'); return t.replaceAll(a, b); };
let t = ShaderChunk.lights_fragment_begin;
if (!t.includes('FAIT_FACE')) {
  t = remplace(t, 'IncidentLight directLight;', `IncidentLight directLight;
#undef FAIT_FACE
#if defined( STANDARD ) && ! defined( USE_CLEARCOAT )
	#define FAIT_FACE ( dot( geometryNormal, directLight.direction ) > 0.0 )
#else
	#define FAIT_FACE true
#endif`); // le vernis a sa propre normale : il garde le calcul complet
  t = remplace(t, '( directLight.visible && receiveShadow )', '( directLight.visible && receiveShadow && FAIT_FACE )');
  ShaderChunk.lights_fragment_begin = remplace(t, 'RE_Direct( directLight,', 'if ( FAIT_FACE && directLight.color != vec3( 0.0 ) ) RE_Direct( directLight,');
}
