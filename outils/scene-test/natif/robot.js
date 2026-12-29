// Joue tout seul dans les applications d'essai, et note ce qui se passe avec NOTER(texte), fourni par l'application.
addEventListener('error', e => NOTER('✗ ' + e.message)); addEventListener('unhandledrejection', e => NOTER('✗ ' + (e.reason?.message || e.reason)));
(async () => {
  const dors = s => new Promise(r => setTimeout(r, s * 1000)); for (let i = 0; i < 900 && !(window.jeu && jeu.dbg.st === 'choix'); i++) await dors(.1); const d = jeu.dbg, h = document.documentElement.dataset; NOTER('ouvert ' + (h.moteur || 'js') + ' ' + (h.panne || '') + ' ' + (d.moteur?.carte || '')); if (!d.moteur) return NOTER('FIN');
  d.vis.off = true; await dors(8); NOTER('portraits ' + document.querySelectorAll('.pd-board canvas').length); NOTER('ETAPE accueil'); await dors(8);
  // le temps du jeu avance par « passer », pas par l'horloge : un simulateur sans vraie carte graphique met des secondes à dessiner une image
  d.pick(1); await d.moteur.moyen(); NOTER('jeu ' + d.st); let long = 0; for (let i = 0; i < 400 && d.st === 'play' && !(long >= 4 && i > 60 && d.M.repere); i++) { d.robot(); await d.moteur.passer(6); d.image(0); long = Math.max(long, d.M?.echange || 0); } NOTER(`échange le plus long ${long}, points ${d.M.p.join('-')}, jeux ${d.M.g.join('-')}`); if (!long) NOTER('✗ aucun échange'); await dors(6); NOTER('ETAPE jeu'); await dors(6);
  d.moteur.reduire(.67); await dors(8); NOTER('image réduite à 67 % : ' + await d.moteur.moyen()); NOTER('ETAPE reduite'); await dors(6); d.moteur.reduire(1);
  jeu.pause(); await d.moteur.moyen(); await dors(1); const a = d.moteur.tableau().join(); await dors(1); NOTER((d.st === 'pause' && a === d.moteur.tableau().join() ? '✓' : '✗') + ' pause'); NOTER('ETAPE pause'); await dors(6); jeu.reprendre(); await d.moteur.moyen(); NOTER('reprise ' + d.st); NOTER('FIN');
})();
