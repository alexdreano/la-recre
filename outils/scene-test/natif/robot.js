// Joue tout seul dans les applications d'essai, et note ce qui se passe avec NOTER(texte), fourni par l'application.
addEventListener('error', e => NOTER('✗ ' + e.message)); addEventListener('unhandledrejection', e => NOTER('✗ ' + (e.reason?.message || e.reason)));
(async () => {
  const dors = s => new Promise(r => setTimeout(r, s * 1000)); for (let i = 0; i < 900 && !(window.jeu && jeu.dbg.st === 'choix'); i++) await dors(.1); const d = jeu.dbg, h = document.documentElement.dataset; NOTER('ouvert ' + (h.moteur || 'js') + ' ' + (h.panne || '') + ' ' + (d.moteur?.carte || '')); if (!d.moteur) return NOTER('FIN');
  d.vis.off = true; await dors(8); NOTER('portraits ' + document.querySelectorAll('.pd-board canvas').length); NOTER('ETAPE accueil'); await dors(8);
  d.vis.tout = true; d.pick(1); NOTER('jeu ' + d.st); let long = 0; for (let i = 0; i < 300 && d.st === 'play'; i++) { d.robot(); long = Math.max(long, d.M?.echange || 0); if (i === 120) NOTER('ETAPE jeu'); await dors(.1); } NOTER(`échange le plus long ${long}, points ${d.M.p.join('-')}, jeux ${d.M.g.join('-')}`); if (!long) NOTER('✗ aucun échange');
  d.moteur.reduire(.67); await dors(1.5); NOTER('image réduite à 67 % : ' + await d.moteur.moyen()); NOTER('ETAPE reduite'); await dors(6); d.moteur.reduire(1);
  jeu.pause(); await dors(.7); const a = d.moteur.tableau().join(); await dors(1); NOTER((d.st === 'pause' && a === d.moteur.tableau().join() ? '✓' : '✗') + ' pause'); NOTER('ETAPE pause'); await dors(6); jeu.reprendre(); await dors(1); NOTER('reprise ' + d.st); NOTER('FIN');
})();
