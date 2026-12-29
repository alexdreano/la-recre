// « Boing » : ce que les décors prennent à la physique.
export { contour, solide, ouvert, haut, placeTrou, solSous, dist, R, TROU, BORD, PAS } from './physique.js';
export const hypot = Math.hypot;
import { contour } from './physique.js';
// distance à la piste la plus proche, positive dehors ; les bacs qui bougent comptent large
export const loinPiste = (T, x, z) => { let m = 1e9; for (const p of T.pistes) m = Math.min(m, contour(p, x, z) - (p.bouge ? 2 : 0)); return m; };
