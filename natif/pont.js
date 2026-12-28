// Ce que les applications Android et iOS font à la place du navigateur : partager une image, revenir en arrière, montrer l'accueil.
// Copié dans natif/www/ et chargé en tête de chaque page par outils/embarquer.mjs. Sans application autour, il ne fait rien.
(() => {
  const C = window.Capacitor; if (!C?.isNativePlatform?.()) return;
  const appeler = (greffon, action, options = {}) => C.nativePromise(greffon, action, options);
  document.documentElement.dataset.natif = C.getPlatform(); // « ios » ou « android »

  /* ── La musique sur iPhone : Capacitor livre les fichiers audio sans code de réponse (0 au lieu de 200), et les jeux les croient absents ── */
  if (C.getPlatform() === 'ios') { const demander = window.fetch.bind(window); window.fetch = async (...a) => { const r = await demander(...a); return r.status === 0 && r.type !== 'opaque' ? new Response(await r.arrayBuffer(), { status: 200, headers: r.headers }) : r; }; }

  /* ── L'écran de lancement s'efface quand la page est prête ── */
  const effacer = () => appeler('SplashScreen', 'hide', { fadeOutDuration: 300 }).catch(() => {}), h = document.documentElement;
  if ('pret' in h.dataset) effacer(); else { const o = new MutationObserver(() => { if ('pret' in h.dataset) { o.disconnect(); effacer(); } }); o.observe(h, { attributes: true, attributeFilter: ['data-pret'] }); }

  /* ── Garder ou envoyer une image : la feuille de partage du téléphone ── */
  const base64 = f => new Promise((ok, non) => { const l = new FileReader(); l.onload = () => ok(String(l.result).split(',')[1]); l.onerror = () => non(l.error); l.readAsDataURL(f); });
  async function partager({ files = [], title, text } = {}) {
    const adresses = []; for (const f of files) adresses.push((await appeler('Filesystem', 'writeFile', { path: 'partage/' + f.name.replace(/[^\p{L}\p{N}._-]+/gu, '-'), data: await base64(f), directory: 'CACHE', recursive: true })).uri);
    try { await appeler('Share', 'share', { title, text, files: adresses }); } catch (e) { throw /cancel/i.test(e?.message) ? new DOMException('Partage annulé', 'AbortError') : e; }
  }
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: d => !!d?.files?.length });
  Object.defineProperty(navigator, 'share', { configurable: true, value: partager });
  // une application ne sait pas télécharger un lien : on partage le fichier qu'il désigne
  addEventListener('click', async e => {
    const a = e.target.closest?.('a[download]'); if (!a || e.defaultPrevented) return; e.preventDefault();
    try { const b = await (await fetch(a.href)).blob(); await partager({ files: [new File([b], a.download || 'image.png', { type: b.type })] }); } catch (x) { if (x.name !== 'AbortError') console.warn(x); }
  });

  /* ── Game Center, sur iPhone et iPad : à l'accueil, on envoie ce qui a changé depuis la dernière fois ── */
  // record(jeu) part dans le classement « …record.hop » ; Vroum n'en a pas, ses circuits ne se comparent pas entre eux
  const CLASSEMENTS = { badaboum: 10, chut: 1, clac: 1, cling: 1, ding: 1, gloups: 1, hop: 1, miam: 1, ouf: 1, oups: 1, paf: 1, patatras: 1, plouf: 1, pop: 1, psst: 1, splatch: 1, tofu: 100, tralala: 1, zou: 1 }; // ce par quoi multiplier : un classement ne prend que des entiers
  const ANCIENS = { paf: 'padel', patatras: 'skate' }, PAQUET = 'com.appmoi.larecre.', PALIERS = [5, 10, 20];
  const accueil = () => /\/app\/(index\.html)?$/.test(location.pathname), lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  async function envoyerRecords() {
    if (!(await appeler('Records', 'connecter')).connecte) return; appeler('Records', 'bouton', { visible: accueil() }).catch(() => {});
    const E = lire('natif:envoyes', {}), envoi = async (cle, v, action, options) => { if (E[cle] >= v) return; await appeler('Records', action, options); E[cle] = v; localStorage.setItem('natif:envoyes', JSON.stringify(E)); };
    const T = []; let n = 0; for (const [jeu, par] of Object.entries(CLASSEMENTS)) { const v = Math.round(lire((ANCIENS[jeu] || jeu) + ':record', 0) * par); if (v > 0) { n++; T.push(envoi(jeu, v, 'record', { classement: PAQUET + 'record.' + jeu, valeur: v })); } }
    const vus = Object.keys(lire('recre:vus', {})).length;
    for (const [nom, fait] of [['decouvertes', vus], ['records', n]]) for (const p of PALIERS) { if (nom === 'records' && p > 10) continue; const part = Math.min(100, Math.floor(fait / p * 100)); if (part) T.push(envoi(nom + p, part, 'succes', { id: `${PAQUET}succes.${nom}.${p}`, part })); }
    await Promise.allSettled(T); // un envoi raté sera retenté au prochain passage par l'accueil
  }
  if (C.getPlatform() === 'ios') { if (accueil()) addEventListener('load', () => envoyerRecords().catch(() => {})); else appeler('Records', 'bouton', { visible: false }).catch(() => {}); }

  /* ── Bouton retour d'Android : fermer, mettre en pause, revenir à l'accueil, puis quitter ── */
  if (C.getPlatform() !== 'android') return;
  const visible = q => [...document.querySelectorAll(q)].find(x => x.getClientRects().length), touche = code => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code, key: code, cancelable: true })); };
  C.nativeCallback('App', 'addListener', { eventName: 'backButton' }, () => {
    const boite = [...document.querySelectorAll('dialog[open]')].at(-1); if (boite) { if (boite.dispatchEvent(new Event('cancel', { cancelable: true }))) boite.close(); return; }
    if (accueil()) { appeler('App', 'minimizeApp'); return; }
    if (document.body.dataset.st === 'play') { visible('.rond.pause')?.click(); return; }
    if ((document.body.dataset.screen || 'home') !== 'home') { touche('Escape'); return; } // Froufrou : l'atelier ramène à son accueil
    const sortie = visible('.maison, #recre'); if (sortie) sortie.click(); else touche('Escape');
  });
})();
