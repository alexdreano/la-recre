// La même mesure pour le jeu et pour le moteur Rust : intervalle entre deux images à l'écran, temps passé dans le code, puis coût d'une rafale de dix images, carte graphique comprise.
//   mesurer({ duree, dessiner(n), finir() })   dessiner : une image ; finir : attend que la carte graphique ait terminé
export const definition = (l, h) => { const r = Math.min(devicePixelRatio, 1.75, Math.sqrt(1.2e6 / (l * h))); return [Math.floor(l * r), Math.floor(h * r)]; }; // celle du jeu sur téléphone (terrain.js)
export const dire = o => parent.postMessage({ paf: 1, ...o }, '*');
export async function mesurer({ duree, dessiner, finir }) {
  const F = [], T = [], tranches = []; let avant = 0, debut = 0, n = 0, vu = 0, caches = 0; const cache = () => { if (document.hidden) caches++; }; document.addEventListener('visibilitychange', cache);
  await new Promise((ok, non) => { const pas = t => { try { debut ||= t; const s = (t - debut) / 1000, a = performance.now(); dessiner(n++); if (s > 4 && avant && t - avant < 1000) { F.push(t - avant); T.push(performance.now() - a); } avant = t; if (t - vu > 500) { vu = t; const x = F.slice(-60); dire({ etat: 'mesure', ips: x.length ? Math.round(1000 * x.length / x.reduce((a, b) => a + b)) : 0, reste: Math.max(0, Math.round(duree + 4 - s)) }); } s > duree + 4 ? ok() : requestAnimationFrame(pas); } catch (e) { non(e); } }; requestAnimationFrame(pas); });
  document.removeEventListener('visibilitychange', cache); const couts = []; for (let k = 0; k < 6; k++) { dire({ etat: 'rafale', reste: 6 - k }); await finir(); const a = performance.now(); for (let i = 0; i < 10; i++) dessiner(n++); await finir(); couts.push((performance.now() - a) / 10); await new Promise(r => setTimeout(r, 120)); }
  let som = 0, nb = 0; for (const x of F) { som += x; nb++; if (som >= 10000) { tranches.push(Math.round(nb / som * 1000)); som = nb = 0; } } const tri = a => [...a].sort((x, y) => x - y), O = tri(F), q = p => +(O[Math.floor((O.length - 1) * p)] || 0).toFixed(1);
  return { ips: +(F.length / F.reduce((a, b) => a + b, 0) * 1000).toFixed(1), mediane: q(.5), p95: q(.95), p99: q(.99), code: +(tri(T)[T.length >> 1] || 0).toFixed(2), rafale: +tri(couts)[2].toFixed(1), tranches, caches };
}
export const P = new URLSearchParams(location.search), duree = +P.get('duree') || 30;
export const lancer = f => f().then(r => dire({ etat: 'fini', ...r }), e => (console.error(e), dire({ etat: 'erreur', texte: String(e?.stack || e).slice(0, 700) })));
