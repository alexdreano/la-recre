// Pencher le plateau en penchant l'appareil. Le « plat » est la position où on le tient en commençant : à la main, sur les genoux ou allongé, tout marche.
// On suit la direction du bas, vue de l'appareil : pas d'angle qui saute, et tourner sur soi-même ne change rien.
const PLEIN = Math.sin(17 * Math.PI / 180), MORT = .07, POSE = 450; // penché de 17° : plateau penché à fond ; en dessous d'un degré environ : à plat ; le temps, en ms, de trouver le plat
const POMME = /Apple/.test(globalThis.navigator?.vendor), E = globalThis.DeviceOrientationEvent, rad = Math.PI / 180, unite = v => { const l = Math.hypot(...v); return l > 1e-6 ? v.map(x => x / l) : null; }, scal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], tourne = () => (globalThis.screen?.orientation?.angle ?? globalThis.orientation ?? 0) * rad;

// la direction du bas dans l'appareil (x à droite, y en haut, z vers les yeux), d'après deviceorientation
export const bas = (beta, gamma) => { const b = beta * rad, g = gamma * rad; return [Math.cos(b) * Math.sin(g), -Math.sin(b), -Math.cos(b) * Math.cos(g)]; };
// de combien on a penché depuis le plat : [vers la droite, vers soi], de -1 à 1. `angle` : l'écran tourné, en radians
export function pente(ici, plat, angle = 0) {
  const c = Math.cos(angle), s = Math.sin(angle), droite = [c, -s, 0], d = scal(droite, plat), haut = [s, c, 0];
  // tenu sur la tranche, la droite de l'écran suit le bas : on part alors du haut de l'écran
  let x = Math.abs(d) < .94 ? unite(droite.map((v, i) => v - plat[i] * d)) : null, z; if (x) z = croix(plat, x); else { const h = scal(haut, plat); z = unite(haut.map((v, i) => plat[i] * h - v)); x = croix(z, plat); }
  let a = scal(ici, x) / PLEIN, b = scal(ici, z) / PLEIN; const l = Math.hypot(a, b); if (l < MORT) return [0, 0]; const k = Math.min(1, (l - MORT) / (1 - MORT)) / l; return [a * k, b * k];
}

export function creerInclinaison() {
  let ici = null, plat = null, fin = 0, vu = 0, sens = 0, ecoute = false, garde = null, eveil = false;
  const recevoir = (v, doux) => { const t = performance.now(), k = ici ? 1 - Math.exp(-Math.min(200, t - vu) / doux) : 1; ici = unite(ici ? ici.map((x, i) => x + (v[i] - x) * k) : v) || v; vu = t; };
  let tourneur = false; const surTour = e => { if (e.beta === null || e.gamma === null || e.beta === undefined) return; tourneur = true; recevoir(bas(e.beta, e.gamma), 35); };
  // sans gyroscope, certains téléphones Android ne donnent que l'accéléromètre : au repos il montre le haut (à l'envers chez Apple, qui a toujours un gyroscope)
  const surForce = e => { const a = e.accelerationIncludingGravity; if (tourneur || POMME || !a || a.x === null) return; const v = unite([-a.x, -a.y, -a.z]); if (v) recevoir(v, 90); };
  const ecouter = () => { if (ecoute) return; ecoute = true; addEventListener('deviceorientation', surTour); addEventListener('devicemotion', surForce); };
  // pendant la partie, on ne touche plus l'écran : il ne doit ni s'éteindre ni tourner
  const veiller = async () => { if (!eveil || document.hidden || garde && !garde.released) return; try { garde = await navigator.wakeLock.request('screen'); if (!eveil) garde.release(); } catch { /* refusé, ou inconnu ici */ } };
  const tenir = () => { if (!eveil) return; try { screen.orientation.lock(screen.orientation.type).catch(() => {}); } catch { /* iPhone */ } };
  document.addEventListener('visibilitychange', veiller); document.addEventListener('fullscreenchange', tenir);
  return {
    possible: !!E && isSecureContext,
    get vivant() { return !!ici; }, // un appareil immobile n'envoie plus rien : la dernière mesure reste bonne
    // à appeler pendant un appui : l'iPhone demande la permission. Rend faux si elle est refusée
    async demander() { try { if (E.requestPermission && await E.requestPermission() !== 'granted') return false; } catch { return false; } ecouter(); return true; },
    // la position de maintenant devient le plat
    poser() { plat = null; fin = performance.now() + POSE; sens = tourne(); eveil = true; veiller(); tenir(); },
    lacher() { if (!eveil) return; eveil = false; garde?.release?.().catch?.(() => {}); garde = null; try { screen.orientation.unlock(); } catch { /* iPhone */ } },
    lire() { if (!ici) return null; const a = tourne(); if (a !== sens) { sens = a; plat = null; fin = performance.now() + POSE; } if (!plat || performance.now() < fin) { plat = ici; return [0, 0]; } return pente(ici, plat, a); },
    destroy() { this.lacher(); removeEventListener('deviceorientation', surTour); removeEventListener('devicemotion', surForce); document.removeEventListener('visibilitychange', veiller); document.removeEventListener('fullscreenchange', tenir); },
  };
}
