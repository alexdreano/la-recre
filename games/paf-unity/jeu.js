// « Paf » en Unity : la page garde les fiches, le score, les sons et la musique de games/paf/jeu.js ; Unity calcule la partie et l'image (branche claude/paf-unity, unity/paf/Assets/Paf/Jeu/Partie.cs).
import { audio, lire, ecrire } from '../paf/son.js';
import { creerMusique, bruits } from '../paf/musique.js';
import { E, bouton } from '../paf/cadre.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';

const NIVEAUX = ['Facile', 'Moyen', 'Difficile'], PTS = ['0', '15', '30', '40'], JEUX = 2, ESPECES = ['renard', 'lapin', 'tamia', 'panda', 'raton', 'neige', 'koala', 'roux', 'cochon'];
const JOUEUR = new URL('./Build/', import.meta.url).href;
// les fichiers d'Unity sont livrés compressés (unity/outils/assembler.mjs) et ouverts ici : aucun réglage à demander à l'hébergeur
const sait = f => { try { new DecompressionStream(f); return true; } catch { return false; } };
async function ouvrir(nom, type) { const br = sait('brotli') && !('natif' in document.documentElement.dataset), r = await fetch(JOUEUR + nom + (br ? '.brotli' : '.gzip')); if (!r.ok) throw new Error(nom + ' : ' + r.status); return URL.createObjectURL(await new Response(r.body.pipeThrough(new DecompressionStream(br ? 'brotli' : 'gzip')), { headers: { 'content-type': type } }).blob()); }

export function start(root, { best = 0, garder, tactile, done }) {
  const camp = c => `<div class="capsule ${c}"><span class="tete"></span><b>0</b><span class="jeux">${'<i></i>'.repeat(JEUX)}</span></div>`, ui = E('jeu padel', `<canvas class="unity" id="unity-canvas" tabindex="-1"></canvas><div class="pd-board">${camp('me')}${camp('foe')}</div><div class="pd-call"></div><div class="pd-tip"></div><div class="panneau"></div><div class="charge">On gonfle les balles…</div>`); root.append(ui);
  const $ = s => ui.querySelector(s), panel = $('.panneau'), callEl = $('.pd-call'), tipEl = $('.pd-tip'), touches = new Set(), zik = creerMusique(); let st = 'load', unity = null, foe = 0, record = best, over = false, dead = false, raf = 0, tip = '', M = { p: [0, 0], g: [0, 0], srv: 0 }, effacer = 0;
  { const n = Number((lire('padel:choix') || '0').split(',').pop()); if (NIVEAUX[n]) foe = n; }
  const setSt = s => { st = s; ui.dataset.st = s; }, dire = c => unity?.SendMessage('Paf', 'Commande', c), call = (t, c = '') => callEl.replaceChildren(...(t ? [E('c ' + c, t)] : [])), setTip = t => { if (t !== tip) { tip = t; tipEl.innerHTML = t && `<span class="capsule">${t}</span>`; } };
  setSt('load');

  /* portraits : deux images, accent noir et accent blanc ; la couleur d'équipe se calcule entre les deux */
  const planche = new Image(), prete = new Promise(ok => { planche.onload = ok; planche.onerror = ok; }); planche.src = new URL('img/portraits.webp', import.meta.url).href;
  const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
  async function portraits(v) {
    const L = v.split(','); await prete; if (dead || !planche.naturalWidth) return; const n = 144;
    for (const [i, q] of ['.me', '.foe'].entries()) { const [espece, accent, tenue] = L.slice(i * 3, i * 3 + 3), k = ESPECES.indexOf(espece) * 2 + (tenue === 'visiere' ? 1 : 0), t = document.createElement('canvas'), g = t.getContext('2d', { willReadFrequently: true }); t.width = n; t.height = n * 2; g.drawImage(planche, k * n, 0, n, n * 2, 0, 0, n, n * 2); const d = g.getImageData(0, 0, n, n * 2), a = [1, 3, 5].map(j => lin(parseInt(accent.slice(j, j + 2), 16))), o = g.createImageData(n, n); for (let p = 0; p < n * n * 4; p++) o.data[p] = p % 4 === 3 ? 255 : 255 * ((d.data[p] / 255) ** 2.2 * (1 - a[p % 4]) + (d.data[p + n * n * 4] / 255) ** 2.2 * a[p % 4]) ** (1 / 2.2); t.height = n; g.putImageData(o, 0, 0); $(q + ' .tete').replaceChildren(t); $(q).style.setProperty('--camp', accent); }
  }

  /* ce que dit Unity */
  const recevoir = {
    pret(v) { portraits(v); }, animaux(v) { portraits(v); },
    frappe(v) { const [genre, n, moi] = v.split(','); bruits.frappe(genre, +n, moi === '1'); if (genre === 'smash') { clearTimeout(effacer); effacer = setTimeout(() => M.phase !== 'fini' && call(''), 500); } M.phase = 'jeu'; },
    choc(v) { const [t, vy, h] = v.split(','); if (t === 'sol') bruits.sol(+vy); else if (t === 'mur') bruits.mur(+h > 3); else if (t === 'filet') bruits.filet(); },
    annonce(v) { const i = v.indexOf('|'); call(v.slice(i + 1), v.slice(0, i)); },
    astuce(v) { const f = tactile ? 'Frapper' : 'Espace'; setTip(v === 'servir' ? `<kbd>${f}</kbd> pour servir` : v === 'cercle' ? `Va dans le cercle, puis <kbd>${f}</kbd> quand il se referme` : ''); },
    tableau(v) { const [a, b, c, d, s] = v.split(',').map(Number); M.p = [a, b]; M.g = [c, d]; M.srv = s; M.phase = ''; ['.me', '.foe'].forEach((q, i) => { const e = $(q), b = e.querySelector('b'), t = PTS[M.p[i]]; if (b.textContent !== t) { b.textContent = t; b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); } e.querySelectorAll('.jeux i').forEach((j, k) => j.classList.toggle('on', k < M.g[i])); e.classList.toggle('srv', M.srv === i); }); },
    point(v) { const [moi, jeu] = v.split(',').map(x => x === '1'); M.phase = 'fini'; jeu ? bruits.jeu(moi) : bruits.point(moi); },
    fin(v) { const [g, s, a, b] = v.split(',').map(Number); M.g = [a, b]; finir(!!g, s); },
  };

  /* fiches, les mêmes que games/paf */
  function choose(neuf = true) {
    if (neuf) dire('choix'); setSt('choix'); setTip(''); call('');
    const c = E('carte', `<h2>Paf</h2><div class="choix">${NIVEAUX.map(n => `<button type="button">${n}</button>`).join('')}</div>
      <dl>${tactile ? '<dt>Joystick</dt><dd>courir et viser</dd><dt><kbd>Frapper</kbd></dt><dd>quand la balle arrive</dd>' : '<dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd>courir et viser</dd><dt><kbd>Espace</kbd></dt><dd>frapper</dd><dt><kbd>F</kbd></dt><dd>lober</dd>'}</dl>${record ? `<p class="record">Ton record : ${record.toLocaleString('fr-FR')}</p>` : ''}<p class="go">${bouton('Space', 'Jouer', 'Espace', 1)}</p>`);
    c.querySelectorAll('.choix button').forEach((b, i) => { b.onclick = () => { b.blur(); audio.unlock(); bruits.clic(); regler(i); }; }); panel.replaceChildren(c); regler(foe);
  }
  function regler(i) { foe = i; dire('niveau ' + i); ecrire('padel:choix', String(i)); panel.querySelectorAll('.choix button').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); }); }
  function begin() { audio.unlock(); touches.clear(); panel.replaceChildren(); setSt('play'); dire('commence'); }
  function finir(won, s) {
    setSt('end'); const rec = s > record; record = Math.max(record, s); garder(record); call(''); setTip(''); won ? bruits.victoire() : bruits.defaite();
    panel.replaceChildren(E('carte', `<h2>${won ? 'Victoire' : 'Perdu'}</h2><div class="res"><span></span><b>${M.g[0]} – ${M.g[1]}</b><span></span></div><p>${s.toLocaleString('fr-FR')} points</p><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${record.toLocaleString('fr-FR')}`}</p><p class="go">${bouton('Space', 'Rejouer', 'Espace', 1)}${bouton('KeyC', 'Niveau', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</p>`));
    panel.querySelectorAll('.res span').forEach((e, i) => { const o = $((i ? '.foe' : '.me') + ' .tete canvas'); if (!o) return; const t = document.createElement('canvas'); t.width = t.height = o.width; t.getContext('2d').drawImage(o, 0, 0); e.append(t); });
  }
  function pause() { if (st !== 'play') return; setSt('pause'); touches.clear(); dire('pause'); panel.replaceChildren(E('carte', `<h2>Pause</h2><p class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', 'Recommencer', 'R')}${bouton('KeyC', 'Niveau', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</p>`)); }
  function resume() { setSt('play'); panel.replaceChildren(); dire('reprend'); }
  const quit = r => { if (over) return; over = true; zik.arreter(); setSt('over'); done(r); };

  /* clavier : le joystick et les boutons du téléphone envoient les mêmes touches */
  const MAP = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 4, ArrowDown: 8, KeyA: 1, KeyD: 2, KeyW: 4, KeyS: 8 }, envoyer = () => dire('touches ' + [...touches].reduce((a, c) => a | MAP[c], 0));
  const kd = e => {
    const c = e.code; if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault(); if (e.repeat || st === 'load') return;
    if (st === 'play') { if (MAP[c]) { touches.add(c); envoyer(); } else if (c === 'Space') dire('frappe'); else if (c === 'KeyF' || c === 'KeyX') dire('lob'); else if (c === 'Escape' || c === 'KeyP') pause(); return; }
    if (st === 'choix') { const m = MAP[c]; if (m) { audio.unlock(); bruits.clic(); regler((foe + (m === 8 || m === 2 ? 1 : 2)) % 3); } else if (c === 'Space' || c === 'Enter') { audio.unlock(); bruits.ok(); begin(); } else if (c === 'Escape') quit({}); return; }
    if (c === 'Space' || c === 'Enter') { if (st === 'pause') resume(); else if (st === 'end') { bruits.ok(); begin(); } } else if (c === 'KeyR' && st === 'pause') { bruits.ok(); begin(); } else if (c === 'KeyC' && (st === 'pause' || st === 'end')) choose(); else if (c === 'Escape' && (st === 'pause' || st === 'end')) quit({});
  }, ku = e => { if (touches.delete(e.code)) envoyer(); }; addEventListener('keydown', kd); addEventListener('keyup', ku);

  /* image : la définition baisse si l'appareil peine, comme dans les autres jeux */
  const finesse = creerFinesse(k => dire('finesse ' + k)), vis = {}; const boucle = t => { raf = requestAnimationFrame(boucle); zik.vivre(st, 'mer'); finesse.image(t, st !== 'load' && st !== 'pause'); compter?.(t); };
  // ?mesure : images par seconde des cinq dernières secondes, pour essayer un vrai téléphone
  let compter = null; if (new URLSearchParams(location.search).has('mesure')) { const e = E('', ''), T = []; e.style.cssText = 'position:absolute;left:50%;top:8px;transform:translateX(-50%);padding:4px 10px;border-radius:9px;background:#0009;color:#fff;font:14px system-ui;z-index:9'; ui.append(e); let vu = 0; compter = t => { T.push(t); while (T[0] < t - 5000) T.shift(); if (t - vu > 500 && T.length > 9) { vu = t; const c = $('.unity'); e.textContent = `${Math.round(1000 * (T.length - 1) / (t - T[0]))} images/s · ${c.width}×${c.height}`; } }; }
  (async () => {
    try {
      const { default: noms } = await import(JOUEUR + 'noms.js'); const adresses = Promise.all([[noms.data, 'application/octet-stream'], [noms.framework, 'text/javascript'], [noms.code, 'application/wasm']].map(([n, t]) => noms.compresse ? ouvrir(n, t) : JOUEUR + n)); await new Promise((ok, non) => { const s = document.createElement('script'); s.src = JOUEUR + noms.loader; s.onload = ok; s.onerror = non; document.head.append(s); });
      const canvas = $('.unity'); const [dataUrl, frameworkUrl, codeUrl] = await adresses; unity = await createUnityInstance(canvas, { dataUrl, frameworkUrl, codeUrl, cacheControl: () => 'no-store', companyName: 'La Récré', productName: 'Paf', productVersion: '1', devicePixelRatio: Math.min(devicePixelRatio || 1, tactile ? 1.75 : 2, Math.sqrt((tactile ? 1.2e6 : 3.1e6) / (innerWidth * innerHeight))), matchWebGLToCanvasSize: true, paf: (q, v) => { if (!dead) recevoir[q]?.(v); }, showBanner: (m, t) => t === 'error' && console.error(m) }); if (dead) return unity.Quit();
      if (noms.compresse) for (const u of [dataUrl, frameworkUrl, codeUrl]) URL.revokeObjectURL(u);
      dire('tactile ' + (tactile ? 1 : 0)); zik.air('mer'); $('.charge').remove(); choose(false); raf = requestAnimationFrame(boucle);
    } catch (e) { console.error(e); $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; setTimeout(() => !dead && done({ error: true }), 2500); }
  })();

  return { bilan: () => ({ score: M.g[0], gagne: M.g[0] > M.g[1], choix: NIVEAUX[foe] }), etat: () => st, pause, reprendre: resume, sonNeuf() { },
    destroy() { dead = true; cancelAnimationFrame(raf); zik.arreter(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); unity?.Quit(); },
    dbg: { vis, dire, get unity() { return unity; }, get M() { return M; }, get st() { return st; }, begin, choose } };
}
