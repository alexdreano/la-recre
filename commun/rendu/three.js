// Three.js, tel que les jeux l'importent (« three » dans leur index.html) : le même, sauf que son rendu devient celui du moteur Rust quand la page l'a branché avant le jeu (version.js).
export * from '../three-0.170.0/build/three.module.min.js';
import * as T from '../three-0.170.0/build/three.module.min.js';
import { peintre } from './branche.js';
export const WebGLRenderer = function (o) { return peintre.rust ? peintre.rust.rendu(true, o) : new T.WebGLRenderer(o); };
// les reflets préparés : le moteur a les siens, il ne lui faut que les couleurs du ciel
export const PMREMGenerator = function (R) { return R.rust ? { fromScene: (S, flou, pres, loin, o) => R.rust.reflets(R, S, o?.position), fromEquirectangular: t => ({ texture: t, dispose() { } }), compileEquirectangularShader() { }, dispose() { } } : new T.PMREMGenerator(R); };
