// Ajouté à chaque page de la vraie application par visite.mjs, pour l'essai seulement : elle visite l'accueil puis quelques jeux, joue un peu, et note ce qu'elle voit.
(() => {
  const L = ['app', 'paf', 'paf-leger', 'paf-rust', 'paf-unity', 'hop'], K = 'visite', lire = () => { try { return JSON.parse(localStorage.getItem(K)) || []; } catch { return []; } }, N = lire(), E = [], dors = s => new Promise(r => setTimeout(r, s * 1000)), ici = L[N.length]; if (N.length > L.length) return;
  addEventListener('error', e => E.push(String(e.message).slice(0, 160))); addEventListener('unhandledrejection', e => { const m = String(e.reason?.message || e.reason).slice(0, 160); if (!/ransition/.test(m)) E.push(m); }); // passer vite d'une page à l'autre coupe leur animation
  const adresse = j => j === 'app' ? '/app/index.html' : `/games/${j}/index.html?test`, montrer = () => { const p = document.createElement('pre'); p.style.cssText = 'position:fixed;inset:0;z-index:99999;margin:0;padding:70px 14px;background:#fff;color:#111;font:13px/1.35 monospace;white-space:pre-wrap;overflow:auto'; p.textContent = 'VISITE FINIE\n' + N.join('\n'); document.body.append(p); };
  addEventListener('load', async () => {
    if (N.length >= L.length) { montrer(); console.log('VISITE FINIE'); return; }
    if (!location.pathname.includes(ici === 'app' ? '/app/' : `/games/${ici}/`)) { if (!location.pathname.includes('/app/') && !location.pathname.includes('/games/')) return; location.href = adresse(ici); return; }
    let st = '', n = 0; if (ici === 'app') { await dors(6); st = document.querySelectorAll('.carte').length + ' cartes'; } else {
      for (; n < 240 && (!(st = document.body.dataset.st) || st === 'load'); n++) await dors(.5); if (window.jeu?.dbg?.vis) jeu.dbg.vis.off = true; await dors(2); const v = document.querySelector('.version'); let dit = v?.textContent || ''; if (v?.classList.contains('raison')) { v.click(); dit = v.textContent; }
      for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: 'Space' })); await dors(4); for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: 'Space' })); await dors(14); st = `${st} → ${document.body.dataset.st} · ${dit}`; }
    const ligne = `${!E.length && /cartes|play|end/.test(st) ? 'OK' : 'KO'} ${ici} : ${st} ${E.join(' | ')}`; console.log('VISITE ' + ligne); N.push(ligne); localStorage.setItem(K, JSON.stringify(N)); location.href = N.length < L.length ? adresse(L[N.length]) : '/app/index.html';
  });
})();
