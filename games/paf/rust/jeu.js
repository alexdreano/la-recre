// Paf dans le moteur Rust : règles, animaux et image viennent de moteur_bg.wasm (outils/scene-test/moteur), la scène de paf.bin (bord de mer), ou de serre.bin, aurore.bin et ocean.bin, suivis des animaux d'animaux.bin. Ici : fiches, tableau de score, touches, sons. Même contrat et mêmes écrans que ../jeu.js.
// Dans l'application, natif.js remplace moteur.js : même moteur, sans navigateur entre lui et la carte graphique.
// Demande WebGPU ; sans lui, ou à la moindre erreur, main.js garde le jeu en JavaScript. Se refait avec `node outils/scene-test/web/construire.mjs`.
import { audio, lire, ecrire } from '../son.js';
import { creerMusique, bruits } from '../musique.js';
import { E, bouton, tactile as doigt } from '../cadre.js';
import { creerFinesse } from '../../../commun/rendu/finesse.js';
import { present, Jeu as Natif } from './natif.js';
import { charger as ouvrirMoteur, avance, journal, jalon, guetter } from './charger.js';
const NIVEAUX = ['Facile', 'Moyen', 'Difficile'], JEUX = 2, PTS = ['0', '15', '30', '40'], G = 1, D = 2, H = 4, B = 8, PORTRAIT = 144, CAMERAS = ['Vue de loin', 'Vue de près', 'Derrière l’épaule'];

const taille = (l, h, q = 1) => { const r = Math.min(devicePixelRatio, doigt ? 1.75 : 2, Math.sqrt((doigt ? 1.2e6 : 2.2e6) / (l * h))) * q; return [Math.max(1, Math.floor(l * r)), Math.max(1, Math.floor(h * r))]; };
// ce que l'appareil dit de lui, pour comprendre un refus
async function etatGpu() { try { if (!navigator.gpu) return `navigator.gpu absent${isSecureContext ? '' : ', page non sécurisée'}`; const a = await navigator.gpu.requestAdapter(); if (!a) return 'aucune carte proposée'; return ['maxTextureDimension2D', 'maxInterStageShaderVariables', 'maxColorAttachmentBytesPerSample', 'maxUniformBufferBindingSize'].map(k => a.limits[k]).join('/') + ' ' + [...a.features].length; } catch (e) { return String(e?.message || e); } }
// charge tout et dessine une première image : un appareil qui n'y arrive pas se voit ici, avant la partie. Rend la fonction `start` du jeu
// quatre lieux, tirés au hasard comme dans ../terrain.js : jamais deux fois le même de suite ; ?decor=serre force
const LIEUX = { mer: ['paf.bin'], serre: ['serre.bin', 'animaux.bin'], aurore: ['aurore.bin', 'animaux.bin'], ocean: ['ocean.bin', 'animaux.bin'] };
function tirerLieu() { const noms = Object.keys(LIEUX), force = new URLSearchParams(location.search).get('decor') || document.documentElement.dataset.decor, avant = lire('padel:decor'), reste = noms.filter(n => n !== avant); return noms.includes(force) ? force : reste[Math.random() * reste.length | 0]; }
export async function preparer(root) {
  const lieu = tirerLieu();
  const attente = E('jeu padel', '<div class="charge">On gonfle les balles…</div>'); root.append(attente); const toile = document.createElement('canvas'); root.prepend(toile); [toile.width, toile.height] = taille(root.clientWidth || innerWidth, root.clientHeight || innerHeight);
  let lent; try {
    /* la toute première fois, la carte graphique traduit le jeu : cela peut durer, on patiente plutôt que de tout jeter */ const dire = () => { const { faits, tous } = avance(); attente.firstElementChild.textContent = 'Première partie : on installe le court…' + (tous && !present ? ` ${faits} sur ${tous}` : ''); lent = setTimeout(dire, 500); }; lent = setTimeout(dire, 6000); const trop = new Promise((_, non) => setTimeout(non, 90000, new Error('trop long'))), perte = new Promise((_, non) => guetter(non)), charger = async () => { if (present) return Natif.ouvrir(toile, LIEUX[lieu]); const j = await ouvrirMoteur(toile, LIEUX[lieu]); const q = new URLSearchParams(location.search); ['animal', 'autre'].forEach((k, i) => q.has(k) && j.imposer(i, q.get(k))); j.avancer(0, 0); j.dessiner(); jalon('image demandée'); if (document.documentElement.dataset.dessin !== 'webgl') await j.attendre(); /* sans WebGPU, la réponse ne viendrait qu'à l'image suivante */ jalon('image finie'); if (j.perdue) throw new Error(j.perdue); return j; };
    const j = await Promise.race([charger(), trop, perte]); ecrire('padel:decor', lieu); return (r, o) => start(r, o, j, toile, lieu);
  } catch (e) { toile.remove(); throw new Error(`${e?.message || e} [${await etatGpu()}]${present ? '' : ' ' + journal()}`, { cause: e }); } finally { guetter(null); clearTimeout(lent); attente.remove(); }
}

function start(root, { best = 0, garder, tactile, done }, moteur, toile, lieu) {
  const camp = c => `<div class="capsule ${c}"><span class="tete"></span><b>0</b><span class="jeux">${'<i></i>'.repeat(JEUX)}</span></div>`, ui = E('jeu padel', `<div class="pd-board">${camp('me')}${camp('foe')}</div><div class="pd-call"></div><div class="pd-tip"></div><div class="panneau"></div>`); root.append(ui);
  const $ = s => ui.querySelector(s), panel = $('.panneau'), callEl = $('.pd-call'), tipEl = $('.pd-tip'), zik = creerMusique(), vis = {}; let st = 'load', touches = 0, raf = 0, last = 0, mort = false, fini = false, foe = 0, record = best, vue = +(lire('padel:camera') ?? (doigt ? 1 : 0)) % 3 || 0, tip = '', M = null, tirage = 0;
  { const n = Number((lire('padel:choix') || '0').split(',').pop()); if (NIVEAUX[n]) foe = n; }
  const setSt = s => { st = s; ui.dataset.st = s; moteur.marche?.(s !== 'pause' && s !== 'over', vis.tout); if (moteur.cadence && /pause|end/.test(s)) moteur.cadence().then(v => { const [ips, finesse] = v.split(',').map(Number); if (ips) dispatchEvent(new CustomEvent('mesure', { detail: { type: 'natif', ips, finesse } })); }).catch(() => { }); }, call = (t, c = '') => { callEl.replaceChildren(E('c ' + c, t)); }, setTip = t => { if (t !== tip) { tip = t; tipEl.innerHTML = t && `<span class="capsule">${t}</span>`; } };
  const lireTableau = () => { const t = moteur.tableau(); M = t.length ? { p: [t[0], t[1]], g: [t[2], t[3]], srv: t[4], echange: t[5], tient: t[6], repere: !!t[7], phase: ['service', 'jeu', 'fini'][t[8]], pourMoi: !!t[9], loin: t[10], vers: [t[11], t[12]] } : null; };

  // le portrait de chaque animal sert d'icône au tableau de score
  async function portraits() { const n = ++tirage, P = [0, 1].map(i => moteur.portrait(i, PORTRAIT)); ['.me', '.foe'].forEach(async (q, i) => $(q).style.setProperty('--camp', await moteur.camp(i))); for (const [i, q] of [[0, '.me'], [1, '.foe']]) { const d = await P[i].catch(() => null); if (!d || n !== tirage || mort) return; const c = document.createElement('canvas'); c.width = c.height = PORTRAIT; c.getContext('2d').putImageData(new ImageData(d, PORTRAIT, PORTRAIT), 0, 0); $(q + ' .tete').replaceChildren(c); icones(); } }
  const icones = () => panel.querySelectorAll('.res span').forEach((e, i) => { const o = $((i ? '.foe' : '.me') + ' canvas'); if (!o || e.firstChild) return; const t = document.createElement('canvas'); t.width = t.height = o.width; t.getContext('2d').drawImage(o, 0, 0); e.append(t); });
  function tableau() { ['.me', '.foe'].forEach((c, i) => { const e = $(c), b = e.querySelector('b'), t = PTS[M.p[i]]; if (b.textContent !== t) { b.textContent = t; b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); } e.querySelectorAll('.jeux i').forEach((j, k) => j.classList.toggle('on', k < M.g[i])); e.classList.toggle('srv', M.srv === i); }); }

  // la caméra : un bouton sous la pause, ou V
  const cam = E('rond pd-cam', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="7" width="13" height="10.5" rx="3"/><path d="M15.5 11l5.5-3v8.5l-5.5-3"/></svg>'); cam.setAttribute('role', 'button'); cam.setAttribute('aria-label', 'Changer de caméra'); ui.append(cam);
  function filmer(n, dire) { vue = n % CAMERAS.length; moteur.camera?.(vue); if (!dire) return; ecrire('padel:camera', String(vue)); bruits.clic(); cam.querySelector('i')?.remove(); const i = document.createElement('i'); i.textContent = CAMERAS[vue]; cam.append(i); setTimeout(() => i.remove(), 1700); }
  cam.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); filmer(vue + 1, true); }); filmer(vue); if (!moteur.camera) cam.remove();

  /* ── Écrans ── */
  function choisir(premier) {
    if (!premier) moteur.choisir(); portraits(); setSt('choix'); setTip(''); callEl.replaceChildren(); M = null;
    const c = E('carte', `<h2>Paf</h2><div class="choix">${NIVEAUX.map(n => `<button type="button">${n}</button>`).join('')}</div>
      <dl>${tactile ? '<dt>Joystick</dt><dd>courir et viser</dd><dt><kbd>Frapper</kbd></dt><dd>quand la balle arrive</dd>' : '<dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd>courir et viser</dd><dt><kbd>Espace</kbd></dt><dd>frapper</dd><dt><kbd>F</kbd></dt><dd>lober</dd><dt><kbd>V</kbd></dt><dd>changer de caméra</dd>'}</dl>${record ? `<p class="record">Ton record : ${record.toLocaleString('fr-FR')}</p>` : ''}<p class="go">${bouton('Space', 'Jouer', 'Espace', 1)}</p>`);
    c.querySelectorAll('.choix button').forEach((b, i) => { b.onclick = () => { b.blur(); audio.unlock(); bruits.clic(); regler(i); }; }); panel.replaceChildren(c); regler(foe);
  }
  function regler(i) { foe = i; ecrire('padel:choix', String(i)); panel.querySelectorAll('.choix button').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); }); }
  function commencer() { audio.unlock(); const neufs = st === 'end'; moteur.commencer(foe); if (neufs) portraits(); touches = 0; panel.replaceChildren(); setSt('play'); servir(); }
  function servir() { lireTableau(); if (M.p[0] === 3 && M.p[1] === 3) call('Point en or !', 'gold'); else callEl.replaceChildren(); setTip(M.srv ? '' : tactile ? 'Place-toi, puis <kbd>Frapper</kbd> pour servir' : '<kbd>←</kbd><kbd>→</kbd> pour te placer, <kbd>Espace</kbd> pour servir'); tableau(); }
  function finir({ gagne, points }) {
    setSt('end'); setTip(''); const mieux = points > record; record = Math.max(record, points); garder(record); callEl.replaceChildren(); gagne ? bruits.victoire() : bruits.defaite();
    panel.replaceChildren(E('carte', `<h2>${gagne ? 'Victoire' : 'Perdu'}</h2><div class="res"><span></span><b>${M.g[0]} – ${M.g[1]}</b><span></span></div><p>${points.toLocaleString('fr-FR')} points</p><p class="record">${mieux ? 'Nouveau record !' : `Ton record : ${record.toLocaleString('fr-FR')}`}</p><p class="go">${bouton('Space', 'Rejouer', 'Espace', 1)}${bouton('KeyC', 'Niveau', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</p>`));
    icones();
  }

  /* ── À chaque image : ce que le moteur dit avoir vu devient sons et annonces ── */
  function suivre() {
    const avant = M?.tient; lireTableau();
    for (const f of JSON.parse(moteur.faits())) {
      if (f.quoi === 'frappe') { bruits.frappe(f.coup, f.echange, f.moi); setTip(''); if (f.coup === 'smash') { call('Smash !', f.moi ? 'good' : 'bad'); setTimeout(() => M?.phase === 'jeu' && callEl.replaceChildren(), 500); } }
      else if (f.quoi === 'sol') bruits.sol(f.force); else if (f.quoi === 'mur') bruits.mur(false, f.force); else if (f.quoi === 'grillage') bruits.mur(true, f.force); else if (f.quoi === 'filet') bruits.filet(f.force); else if (f.quoi === 'pas') bruits.pas(f.force, f.moi); else if (f.quoi === 'let') { setTip(''); call('Filet ! On rejoue'); } else if (f.quoi === 'rate' && f.moi) audio.noise({ dur: .16, vol: .06, type: 'bandpass', f: 480, q: .8, attack: .04 });
      else if (f.quoi === 'point') { setTip(''); call(f.jeu ? f.moi ? 'Jeu pour toi !' : 'Jeu pour ton rival' : f.dit, f.moi ? 'good' : 'bad'); tableau(); f.jeu ? bruits.jeu(f.moi) : bruits.point(f.moi); } else if (f.quoi === 'fin') return finir(f);
    }
    if (M.tient && !avant) servir(); else if (M.phase === 'jeu' && M.echange < 5 && M.g[0] + M.g[1] === 0) setTip(M.repere ? `Va dans le cercle, puis <kbd>${tactile ? 'Frapper' : 'Espace'}</kbd> quand il se referme` : '');
  }
  const image = dt => { if (st === 'pause') return; moteur.avancer(dt, touches); if (st === 'play') suivre(); }; let aTailler = false;
  let q = 1; const mesurer = () => { const [l, h] = taille(root.clientWidth || innerWidth, root.clientHeight || innerHeight, q); if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; moteur.tailler(l, h); } }, finesse = creerFinesse(k => { q = k; aTailler = true; }), retailler = () => { aTailler = true; }; addEventListener('resize', retailler); mesurer();
  function boucle(t) {
    raf = requestAnimationFrame(boucle); const dt = Math.max(0, (t - last) / 1000); last = t; /* changer la taille efface la toile : toujours juste avant de redessiner, sinon un éclair noir */ if (aTailler) { aTailler = false; mesurer(); } image(dt); moteur.dessiner(); zik.vivre(st, lieu); finesse.image(t, st !== 'pause');
    if (moteur.perdue) { console.warn('Paf : carte graphique perdue, on recharge.', moteur.perdue); cancelAnimationFrame(raf); const f = () => document.hidden ? document.addEventListener('visibilitychange', f, { once: true }) : location.reload(); setTimeout(f, 300); } // la carte graphique a oublié la scène (téléphone en veille)
  }
  const pause = () => { if (st !== 'play') return; setSt('pause'); touches = 0; panel.replaceChildren(E('carte', `<h2>Pause</h2><p class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', 'Recommencer', 'R')}${bouton('KeyC', 'Niveau', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</p>`)); }, reprendre = () => { setSt('play'); panel.replaceChildren(); last = performance.now(); };

  /* ── Touches ── */
  const MAP = { ArrowLeft: G, ArrowRight: D, ArrowUp: H, ArrowDown: B, KeyA: G, KeyD: D, KeyW: H, KeyS: B }, quitter = () => { if (fini) return; fini = true; zik.arreter(); setSt('over'); done({}); }, frapper = lob => moteur.frapper(lob, touches);
  const kd = e => { const c = e.code; if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault(); if (e.repeat || st === 'load') return;
    if (st === 'play') { if (MAP[c]) touches |= MAP[c]; else if (c === 'Space') frapper(false); else if (c === 'KeyF' || c === 'KeyX') frapper(true); else if (c === 'KeyV' && moteur.camera) filmer(vue + 1, true); else if (c === 'Escape' || c === 'KeyP') pause(); return; }
    if (st === 'choix') { const m = MAP[c]; if (m) { audio.unlock(); bruits.clic(); regler((foe + (m === B || m === D ? 1 : 2)) % 3); } else if (c === 'Space' || c === 'Enter') { audio.unlock(); bruits.ok(); commencer(); } else if (c === 'Escape') quitter(); return; }
    if (c === 'Space' || c === 'Enter') { if (st === 'pause') reprendre(); else if (st === 'end') { bruits.ok(); commencer(); } } else if (c === 'KeyR' && st === 'pause') { bruits.ok(); commencer(); } else if (c === 'KeyC' && (st === 'pause' || st === 'end')) choisir(); else if (c === 'Escape' && (st === 'pause' || st === 'end')) quitter(); };
  const ku = e => { touches &= ~(MAP[e.code] || 0); }; addEventListener('keydown', kd); addEventListener('keyup', ku);
  zik.air(lieu); setTimeout(() => { if (mort) return; choisir(true); last = performance.now(); raf = requestAnimationFrame(boucle); });
  // un robot : court vers le cercle et frappe quand la balle est là
  const robot = () => { if (!M) return; touches = 0; if (M.tient === 1) return frapper(false); if (M.repere) { const [x, z] = M.vers; touches = (x < -.5 ? G : x > .5 ? D : 0) | (z < -.5 ? H : z > .5 ? B : 0); } if (M.pourMoi && M.loin < 1.7) frapper(false); };
  return {
    bilan: () => ({ score: M?.g[0], gagne: M?.g[0] > M?.g[1], choix: NIVEAUX[foe] }), etat: () => st, pause, reprendre, sonNeuf() { },
    destroy() { mort = true; cancelAnimationFrame(raf); zik.arreter(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', retailler); ui.remove(); toile.remove(); },
    dbg: { vis, lieu, moteur, toile, robot, finesse(k) { q = k; aTailler = true; }, filmer, haute() { moteur.balle_haute?.(); }, image, get M() { return M; }, get st() { return st; }, pick(i) { regler(i); choisir(); commencer(); }, frapper, go() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(boucle); }, arret() { cancelAnimationFrame(raf); }, sim(s, joue = true) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; try { for (let i = 0; i < s * 60 && st === 'play'; i++) { if (joue) robot(); image(1 / 60); } } finally { audio.ctx = cx; } moteur.dessiner(); return { st, g: M?.g.join('-'), p: M?.p.join('-'), echange: M?.echange }; } },
  };
}
