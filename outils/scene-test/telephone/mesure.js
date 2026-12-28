// Joue un match tout seul, mesure la fluidité, envoie le résultat, puis passe à l'essai suivant.
const P = new URLSearchParams(location.search), suite = P.get('essai').split(','), n = +P.get('n') || 0, version = suite[n], duree = +P.get('duree') || 60, attends = ms => new Promise(r => setTimeout(r, ms));
const T = document.createElement('div'); T.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 8px);transform:translateX(-50%);z-index:99;font:700 15px system-ui;color:#fff;background:#1c1b4bd9;padding:8px 14px;border-radius:14px;text-align:center;pointer-events:none;white-space:nowrap'; document.body.append(T);
const nom = { actuel: 'Paf actuel', leger: 'Paf allégé' }[version], dire = t => { T.textContent = `${nom} (${n + 1}/${suite.length}) · ${t}`; }, envoyer = o => fetch('/resultat', { method: 'POST', body: JSON.stringify(o) }).catch(() => { });
const base = { serie: P.get('serie'), version, rang: n, duree, appareil: navigator.userAgent, ecran: [innerWidth, innerHeight, devicePixelRatio] }; let caches = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) caches++; });
const passer = () => { P.set('n', n + 1); location.replace(n + 1 < suite.length ? `${location.pathname}?${P}` : `/?fini=${P.get('serie')}`); };
addEventListener('error', e => envoyer({ ...base, erreur: String(e.message).slice(0, 500) })); addEventListener('unhandledrejection', e => envoyer({ ...base, erreur: String(e.reason).slice(0, 500) }));
try {
  dire('chargement'); while (!window.jeu || jeu.dbg.st === 'load' || !jeu.dbg.sc) await attends(100);
  const d = jeu.dbg, sc = d.sc, gl = sc.R.getContext(); d.vis.off = true; d.pick(1); await attends(1500); let preparation = 0;
  if (version === 'leger') { dire('préparation du décor'); await attends(60); const t = performance.now(), { alleger } = await import('/outils/scene-test/leger.js'), { MeshoptSimplifier } = await import('/meshopt/meshopt_simplifier.js'); const L = await alleger(d, MeshoptSimplifier); sc.rendre = L.rendre; preparation = Math.round(performance.now() - t); }
  const robot = () => { if (d.st !== 'play') { if (d.st === 'end' || d.st === 'choix') d.pick(1); return; } if (d.B?.hold === d.me || d.B?.last === 1) d.swing('drive'); };
  dire('mise en route'); d.go(); const F = []; let avant = 0, debut = 0, vu = 0, photo = '';
  await new Promise(fini => { const pas = t => { robot(); if (!debut) debut = t; const s = (t - debut) / 1000; if (s > 4 && avant && t - avant < 1000) F.push(t - avant); avant = t; if (t - vu > 500) { vu = t; const x = F.slice(-60), m = x.reduce((a, b) => a + b, 0) / x.length; dire(`${x.length ? Math.round(1000 / m) : '…'} images/s · ${Math.max(0, Math.round(duree + 4 - s))} s`); } s > duree + 4 ? fini() : requestAnimationFrame(pas); }; requestAnimationFrame(pas); });
  // sans la limite de l'écran : combien coûte vraiment une image, carte graphique comprise
  dire('coût réel'); await attends(80); const un = new Uint8Array(4), couts = [], finir = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, un);
  for (let k = 0; k < 6; k++) { finir(); const t = performance.now(); for (let i = 0; i < 10; i++) { robot(); d.frame(1 / 60); sc.rendre(); } finir(); couts.push((performance.now() - t) / 10); await attends(120); }
  if (n < 2) { sc.rendre(); photo = gl.canvas.toDataURL('image/jpeg', .85); }
  const O = [...F].sort((a, b) => a - b), q = p => +(O[Math.floor((O.length - 1) * p)] || 0).toFixed(1), tranches = []; let somme = 0, nb = 0; for (const x of F) { somme += x; nb++; if (somme >= 10000) { tranches.push(Math.round(nb / somme * 1000)); somme = nb = 0; } }
  await envoyer({ ...base, preparation, ips: +(F.length / F.reduce((a, b) => a + b, 0) * 1000).toFixed(1), mediane: q(.5), p95: q(.95), p99: q(.99), lentes: +(F.filter(x => x > 20).length / F.length).toFixed(3), cout: +couts.sort((a, b) => a - b)[2].toFixed(1), toile: [gl.canvas.width, gl.canvas.height], tranches, caches, photo }); passer();
} catch (e) { dire('erreur, essai suivant'); await envoyer({ ...base, erreur: String(e?.stack || e).slice(0, 700) }); await attends(1500); passer(); }
