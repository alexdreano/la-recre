// Ce que les applications Android et iOS font à la place du navigateur : partager une image, revenir en arrière, montrer l'accueil.
// Copié dans natif/www/ et chargé en tête de chaque page par outils/embarquer.mjs. Sans application autour, il ne fait rien.
(() => {
  const C = window.Capacitor; if (!C?.isNativePlatform?.()) return;
  const appeler = (greffon, action, options = {}) => C.nativePromise(greffon, action, options);
  document.documentElement.dataset.natif = C.getPlatform(); // « ios » ou « android »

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

  /* ── Bouton retour d'Android : fermer, mettre en pause, revenir à l'accueil, puis quitter ── */
  if (C.getPlatform() !== 'android') return;
  const visible = q => [...document.querySelectorAll(q)].find(x => x.getClientRects().length), touche = code => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code, key: code, cancelable: true })); };
  C.nativeCallback('App', 'addListener', { eventName: 'backButton' }, () => {
    const boite = [...document.querySelectorAll('dialog[open]')].at(-1); if (boite) { if (boite.dispatchEvent(new Event('cancel', { cancelable: true }))) boite.close(); return; }
    if (/\/app\/(index\.html)?$/.test(location.pathname)) { appeler('App', 'minimizeApp'); return; }
    if (document.body.dataset.st === 'play') { visible('.rond.pause')?.click(); return; }
    const accueil = visible('.maison, #recre'); if (accueil) accueil.click(); else touche('Escape');
  });
})();
