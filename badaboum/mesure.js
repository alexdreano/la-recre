// Mesure anonyme des parties : début, fin ou abandon, durée, score. Ni cookie, ni identifiant, ni rien de ce que le joueur écrit.
const ADRESSE = 'https://recre-mesure.la-recre.workers.dev/partie', PUBLIC = location.hostname === 'alexdreano.github.io' && !/[?&]test/.test(location.search);
const JEU = location.pathname.match(/([a-z0-9-]+)\/[^/]*$/)?.[1] || '';

export function envoyer(type, plus = {}) {
  const e = { jeu: JEU, type, tactile: matchMedia('(hover: none) and (pointer: coarse)').matches, debout: innerHeight > innerWidth, ...plus };
  dispatchEvent(new CustomEvent('mesure', { detail: e })); // pour vérifier en local, où rien n'est envoyé
  if (PUBLIC) try { navigator.sendBeacon(ADRESSE, JSON.stringify(e)); } catch { /* tant pis : le jeu passe avant */ }
}

// cible : l'élément dont un attribut change avec l'état ; etat() : 'play', 'pause', 'end'… ; bilan() : { score, choix, gagne, libre }
export function suivre(cible, etat, bilan = () => ({})) {
  let avant = '', ouverte = false, joue = 0, depuis = 0, neuf = false;
  const lire = () => { try { const { score, choix, gagne, libre } = bilan() || {}; return { score: Number.isFinite(score) ? Math.round(score * 100) / 100 : undefined, choix, gagne, libre }; } catch { return {}; } };
  const compter = () => { if (depuis) joue += performance.now() - depuis; depuis = 0; };
  const clore = type => { if (!ouverte) return; compter(); ouverte = false; const { libre, ...b } = lire(); envoyer(libre ? 'fin' : type, { ...b, duree: Math.round(joue / 1000) }); }; // libre : un jeu sans fin, le quitter le termine
  const suite = () => {
    const st = etat(); if (st === avant) return; const reprise = avant === 'pause' && !neuf; avant = st; neuf = false; compter();
    if (st === 'play') { if (!ouverte || !reprise) { clore('quitte'); ouverte = true; joue = 0; envoyer('debut', { choix: lire().choix }); } depuis = performance.now(); }
    else if (st === 'end') clore('fin'); else if (st !== 'pause' && st !== 'dying') clore('quitte');
  };
  addEventListener('keydown', e => { if (e.code === 'KeyR' && avant === 'pause') neuf = true; }, true); // « Recommencer » : une nouvelle partie, pas une reprise ; « avant », car le jeu a pu déjà traiter la touche
  document.addEventListener('visibilitychange', () => { compter(); if (!document.hidden && avant === 'play') depuis = performance.now(); });
  addEventListener('pagehide', () => clore('quitte')); new MutationObserver(suite).observe(cible, { attributeFilter: ['data-st', 'data-screen'] }); suite();
}
