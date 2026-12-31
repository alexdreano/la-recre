// « Ouste » : un jeu de rôle au tour par tour, sans violence.
// Règles, scènes, caméras et image viennent de rust/ (source : outils/scene-test/ouste). Ici : fiches, tableau de bord, écrans, touches et sons.
import { E, bouton } from './cadre.js';
import { audio } from './son.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';
import { creerMusique } from './musique.js';
import { HEROS, GESTES, RONCHONS, ETATS, PAYS, N, MAX, IDS, DURETES, remplir, etape } from './catalogue.js';
import * as X from './ecrans.js';
import { I, signe, iconeGeste, famille } from './icones.js';

const CLE = 'ouste:partie', DENSITE = 1.5, tete = X.tete, borne = (v, a, b) => Math.max(a, Math.min(b, v));
const lire = () => { try { return localStorage.getItem(CLE); } catch { return null; } }, garderPartie = t => { try { localStorage.setItem(CLE, t); } catch { /* stockage indisponible */ } };
const passee = () => { try { const p = JSON.parse(lire()); return p?.v === 2 && p.equipe.length && p.equipe.every(id => p.heros[id]) ? { fait: 0, ici: 0, calmes: 0, niveau: 1, ...p } : null; } catch { return null; } };
/* ── Ce qui se dit pendant un combat et sur le sentier ── */
const MENACE = { foncer: 'fonce sur', souffler: 'souffle sur', sauter: 'saute sur' }, SORT = { deux: 'deux fois', chipe: 'et veut des étoiles', endort: 'pour l’endormir', mouille: 'pour le tremper', gele: 'pour le geler' };
const PLAINTE = { faim: 'a faim', ennui: 's’ennuie', chaud: 'a trop chaud', fatigue: 'n’arrive pas à dormir', peur: 'a peur du noir' }, CRI = { faim: 'J’ai FAIM !', ennui: 'Pff… je m’ennuie !', chaud: 'J’ai trop CHAUD !', fatigue: 'Je veux DORMIR !', peur: 'J’ai PEUR du noir !' };
const DIRE = {
  ultime: ['Mon ultime est prêt !'], mieux: ['Oh… ça va beaucoup mieux !'], merci: ['Hi hi, merci !', 'Ah, ça fait du bien !', 'Tu es rigolo, toi !', 'Je me sens tout léger !', 'Oh ! Merci !'],
  val: ['Il fait gris, sans lui…', 'Regardez, une éclaircie !', 'Ça sent la mousse.'], plage: ['J’ai du sable partout.', 'Écoutez la mer !', 'Oh, un coquillage !'], grotte: ['Ohé ! … ohé !', 'Ça brille, là-haut.', 'Restons ensemble.'], cimes: ['Brrr !', 'Ma truffe est gelée.', 'Quelle vue !'], nuages: ['C’est tout mou !', 'Ne regardez pas en bas.', 'On y est presque !'],
  ...Object.fromEntries(Object.entries(CRI).map(([k, t]) => ['cri-' + k, ['Et maintenant… ' + t.charAt(0).toLowerCase() + t.slice(1)]])),
};
const MOTS = { parfait: () => 'Parfait !', bien: () => 'Bien !', zzz: () => 'Zzz…', bee: () => 'Bouche bée !', amoi: () => 'À moi !', propre: () => 'Tout propre !', tient: () => 'Il tient bon !', manque: () => 'Il manque des noisettes…', etoiles: n => `+${n} étoiles`, noisettes: n => `+${n} noisettes`, chipe: n => `${n} étoile${n > 1 ? 's' : ''} chipée${n > 1 ? 's' : ''} !` };
const nombre = n => ({ protege: 'Protégé', esquive: 'Esquivé !' })[n] ?? n.replace('~', ' <em>bof…</em>');

export const preparer = async (root, tactile) => {
  const Q = new URLSearchParams(location.search), ici = passee()?.ici || 0; await document.fonts?.load('800 20px Grandstander').catch(() => { });
  const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: DENSITE, lieu: IDS[ici / N | 0] || 'val' }); remplir(JSON.parse(s.moteur.donnees())); return (r, o) => start(r, o, s, Q);
};

function start(root, { best, garder, tactile, done }, { moteur, toile, changerScene }) {
  const ui = E('jeu ouste', `<div class="charge">Un instant…</div><div class="voile" aria-hidden="true"></div>
    <div class="file" aria-hidden="true"></div><p class="phrase" aria-live="polite"></p><div class="plaintes"></div><div class="mots"></div><div class="anneau"><i></i><b></b></div>
    <div class="bas"><div class="equipe"></div><div class="coin"><div class="etoiles"></div><div class="info"></div><div class="gestes"></div></div></div>
    <div class="haut"></div><div class="sentier"></div><div class="dialogue" aria-live="polite"></div><div class="ecran"></div><div class="rideau"><b></b><span></span></div><div class="panneau"></div>`); ui.dataset.st = 'load'; root.append(ui);
  const $ = q => ui.querySelector(q), st = () => ui.dataset.st, etat = v => { ui.dataset.st = v; }, tac = tactile ? '' : 1, vis = {}, L = () => root.clientWidth || innerWidth, H = () => root.clientHeight || innerHeight;
  // tableau : temps écoulé, anneau (x, y, taille), Ronchons calmés, difficulté, étapes franchies, étape, niveau, combat à recommencer, en combat, heure
  let T = moteur.tableau(), musique = null, durete = 1, commence = false, attend = null, robot = -1, fini = false; const garde = () => T[9] > 0;

  /* ── Mots, bulles, annonces : posés sur l'image à la place que dit le moteur ── */
  const volants = [];
  const voler = (e, plus) => { $('.mots').append(e); volants.push({ e, t: 0, dy: 0, ...plus }); }, annonce = (t, cl = '') => voler(E('annonce ' + cl, t), { vie: 1.7, fixe: 1 });
  function tickMots(dt) {
    const l = L(), h = H(); for (let i = volants.length; i--;) {
      const v = volants[i]; v.t += dt; if (v.t > v.vie) { v.e.remove(); volants.splice(i, 1); continue; } if (v.t > v.vie - .25) v.e.classList.add('part'); if (v.fixe) continue; const [x, y] = moteur.tete(v.a, v.effet ? 1.08 : v.parole ? 1.12 : .95), m = v.effet ? 80 : v.parole ? 120 : 60;
      v.e.style.transform = `translate(${borne(x, m, l - m)}px,${v.effet ? borne(y, 172, h - 190) : v.parole ? Math.max(118, y) : Math.max(70, y - 46 * (1 - (1 - Math.min(1, v.t)) ** 3)) + v.dy}px)`;
    }
  }
  // un effet se voit au-dessus de celui qui le reçoit : le signe, le nombre, et sa jauge qui bouge
  function effet(a, cl, s, n, avant, met, pv, max, heros) {
    const deja = volants.filter(v => v.effet && v.a === a && v.t < .9).length, e = E('effet ' + cl, `${n === '' && !s ? '' : `<span class="nb">${I[s]}<b>${nombre(n)}</b></span>`}${met.map(k => `<span class="etat ${ETATS[k][1] === (heros ? 1 : 0) ? 'bon' : 'mal'}">${signe(k)}${ETATS[k][0]}</span>`).join('')}${avant == null ? '' : `<span class="jauge ${heros ? 'rire' : 'grogne'}"><u style="width:${avant / max * 100}%"></u><i style="width:${avant / max * 100}%"></i></span>`}`); if (deja) e.style.marginTop = -deja * 26 + 'px'; voler(e, { a, vie: 1.5, effet: 1 });
    if (avant != null) { e.offsetWidth; e.querySelector('.jauge i').style.width = e.querySelector('.jauge u').style.width = pv / max * 100 + '%'; }
  }

  /* ── Tableau de bord du combat ── */
  const jauge = (d, cl) => `<span class="jauge ${cl}"><i style="width:${d.pv / d.max * 100}%"></i></span>`, etats = (d, ami) => `<span class="etats">${d.etats.map(k => k === 'bulle' ? `<i class="bon bulle" title="Bulle">${signe('bulle')}${d.bulle > 1 ? `<b>${d.bulle}</b>` : ''}</i>` : `<i class="${ETATS[k][1] === ami ? 'bon' : 'mal'} ${k}" title="${ETATS[k][0]}">${signe(k)}</i>`).join('')}</span>`;
  function bord(B) {
    if (!B) { $('.equipe').innerHTML = $('.file').innerHTML = $('.etoiles').innerHTML = ''; return; }
    $('.equipe').innerHTML = B.amis.map(d => `<div class="ami${d.joue ? ' joue' : ''}${d.pv ? '' : ' boude'}${d.bulle ? ' protege' : ''}${d.ult >= 100 ? ' plein' : ''}" data-id="${d.id}" style="--u:${d.ult}"><span class="rond-ult">${tete(d.id)}</span><div><strong>${HEROS[d.id].nom}${d.pv ? '' : ' boude'}</strong>${jauge(d, 'rire')}<small>${d.pv || ''}</small></div>${etats(d, 1)}</div>`).join('');
    $('.file').innerHTML = (B.tour ? `<span class="un ${B.tour[0] ? 'a' : 'r'}">${tete(B.tour[1])}</span>` : '') + B.file.map(([h, id], i) => `<span class="${h ? 'a' : 'r'}${!i && !B.tour ? ' un' : ''}">${tete(id)}</span>`).join('');
    $('.etoiles').innerHTML = Array.from({ length: MAX }, (_, i) => `<i class="${i < B.etoiles ? 'on' : ''}">${I.etoile}</i>`).join(''); const l = $('.plaintes').children; B.eux.forEach((d, i) => { if (!l[i]) return; l[i].querySelector('.etats').outerHTML = etats(d, 0); l[i].querySelector('.jauge i').style.width = d.pv / d.max * 100 + '%'; });
  }
  function plaintes(l, neuf) { $('.plaintes').innerHTML = l.map(([id, b, fort], i) => `<button type="button" class="plainte${fort ? ' fort' : ''}" data-r="${i}" aria-label="${RONCHONS[id].nom}, ${PLAINTE[b]}"><span class="besoin">${X.besoin(b)}</span>${jauge({ pv: 1, max: 1 }, 'grogne')}<span class="etats"></span></button>`).join(''); if (neuf) $('.plainte')?.classList.add('neuf'); }
  function placer() { const p = moteur.plaintes(), l = $('.plaintes').children; for (let i = 0; i < l.length && 3 * i < p.length; i++) { const e = l[i], q = p[3 * i + 2]; e.style.transform = `translate(${p[3 * i]}px,${p[3 * i + 1]}px)`; ['vise', 'tous', 'fin', 'juste'].forEach((c, k) => e.classList.toggle(c, !!(q & 1 << k))); } }
  function boutons({ gestes, geste, ult, rang, cible }) {
    $('.gestes').innerHTML = gestes.map(([g, ok], i) => { const q = GESTES[g]; return `<button type="button" data-g="${g}" class="geste ${q.genre}${geste === g ? ' on' : ''}${q.ultime ? ' ultime' : ''}${q.ultime && ok ? ' plein' : ''}"${ok ? '' : ' disabled'} aria-label="${q.nom}"${q.ultime ? ` style="--u:${ult}"` : ''}><span class="ico">${iconeGeste(g)}</span>${q.ultime ? `<small>${ok ? 'Ultime' : Math.floor(ult) + ' %'}</small>` : q.cout ? X.etoiles(q.cout) : '<small>Gratuit</small>'}${tac ? `<kbd>${i + 1}</kbd>` : ''}</button>`; }).join('');
    const q = GESTES[geste], [cl, s, m] = famille(geste); $('.info').innerHTML = `<div><b>${q.nom}${rang > 1 ? ` <em>${'+'.repeat(rang - 1)}</em>` : ''}</b><span class="sorte ${cl}">${I[s]}${m}</span><small>${q.dit}</small></div><button type="button" class="lancer ${q.genre}">C’est parti !${tac ? ' <kbd>Espace</kbd>' : ''}</button>`;
    phrase(cible ? `<b>${RONCHONS[cible[0]].nom}</b> ${PLAINTE[cible[1]]}${cible[2] ? ' : c’est parfait !' : '…'}` : `<b>${q.nom}</b> · ${q.dit}`);
  }
  const phrase = t => { const e = $('.phrase'); ui.classList.remove('dit'); if (e.innerHTML !== t || e.classList.contains('fait')) { e.className = 'phrase'; e.innerHTML = t; e.classList.toggle('vu', !!t); } };
  // le bandeau dit qui fait quoi à qui, dans la couleur du geste
  function bandeau(cl, s, qui, texte, vises = []) { const e = $('.phrase'); e.className = 'phrase vu fait ' + cl; ui.classList.add('dit'); e.innerHTML = `${tete(qui)}<span class="signe">${I[s]}</span><span>${texte}</span>${vises.map(d => tete(d)).join('')}`; }
  const BANDEAUX = {
    geste(id, g, cible) { const q = GESTES[g], [cl, s] = famille(g); bandeau(cl, s, id, `<b>${q.nom}</b>${q.vise === 'un' ? '' : ' · ' + q.dit}`, cible ? [cible] : []); },
    manie(id, genre, cible, soi) { bandeau('danger', 'poing', id, `<b>${RONCHONS[id].nom}</b> ${{ rale: 'remonte tout le monde !', console: `console ${soi ? 'sa mauvaise humeur' : RONCHONS[cible]?.nom}`, tetu: 'fait la tête : il devient têtu !' }[genre]}`); },
    menace(id, facon, genre, tous, ids) { const r = `<b>${RONCHONS[id].nom}</b>`; bandeau('danger', 'poing', id, tous ? `${r} se fâche contre <b>tout le monde</b> !` : `${r} ${MENACE[facon]} <b>${HEROS[ids[0]].nom}</b>${SORT[genre] ? ' ' + SORT[genre] : ''} !`, ids); for (const e of $('.equipe').children) e.classList.toggle('vise', ids.includes(e.dataset.id)); },
  };

  /* ── Choisir à l'écran : un cadre au doigt et à la souris, un surligné au clavier ── */
  let menu = null; const LA = () => [...$('.ecran').querySelectorAll('[data-a]:not(:disabled)')];
  function surligner(b, voir = true) { if (!menu) return; for (const e of LA()) e.classList.toggle('ici', e === b); menu.b = b; if (voir) b?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }
  function repondre(b) { if (!menu || !b?.isConnected) return; menu = null; moteur.repondre(b.dataset.a); }
  // les écrans qui ne prennent pas (P, …) tels que le moteur les envoie
  const ECRANS = {
    perdu: (P, n) => X.perdu(n), choix(P, c, n) { const e = PAYS[c].etapes[n]; return X.choix(e.nom, e.options); }, butin: (P, l, t) => X.butin(l, t === 'coffre' ? 'Dans le coffre…' : t ? PAYS[t[0]].etapes[t[1]].options[t[2]][1] : undefined),
    equipe: (P, id, avis) => X.equipe(P, id, { trois: 'Trois au plus : laisses-en un d’abord', un: 'Il faut au moins un ami' }[avis] || ''),
  };
  function ecran(nom, args, sur, P) { const e = $('.ecran'); e.innerHTML = (ECRANS[nom] || X[nom])(P, ...args); menu = {}; const l = LA(); surligner(l.find(b => b.dataset.a === sur) || l.find(b => b.classList.contains('main')) || l[0]); }
  function bouger(k) { // le bouton le plus proche dans la direction de la flèche
    const L = LA(), b = menu.b; if (!L.length) return; if (!b?.isConnected) return surligner(L[0]); const a = b.getBoundingClientRect(), X0 = a.left + a.width / 2, Y0 = a.top + a.height / 2, h = k === 'ArrowLeft' || k === 'ArrowRight', s = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1; let m = 1e9, v = null;
    for (const e of L) { if (e === b) continue; const q = e.getBoundingClientRect(), dx = q.left + q.width / 2 - X0, dy = q.top + q.height / 2 - Y0, d = (h ? dx : dy) * s, t = Math.abs(h ? dy : dx); if (d < 6) continue; const n = d + t * (h ? 3 : 1.2); if (n < m) { m = n; v = e; } } if (v) { surligner(v); musique?.son.pas(); }
  }

  /* ── Le sentier ── */
  function haut(P) {
    const k = P.ici, e = etape(k), k0 = k - k % N, fait = k < P.fait, suivant = fait && k + 1 < 5 * N, ouvert = j => j >= 0 && j < 5 * N && j <= P.fait, b = (code, h, cl, nom, ok = true) => `<button type="button" class="${cl}" data-touche="${code}"${ok ? '' : ' disabled'}${nom ? ` aria-label="${nom}"` : ''}>${h}</button>`, K = t => tac ? `<kbd>${t}</kbd>` : '';
    $('.haut').innerHTML = `<div class="lieu-dit"><small>${PAYS[k / N | 0].nom}</small><b>${e.nom}</b><span class="points">${Array.from({ length: N }, (_, i) => { const j = k0 + i; return `<i class="${j < P.fait ? 'fait ' : ''}${j === k ? 'ici ' : ''}${etape(j).genre}"></i>`; }).join('')}</span></div><div class="avoir"><span class="capsule niv"><small>Niveau</small>${P.niveau}<i style="width:${P.xp / P.cap * 100}%"></i></span><span class="capsule">${I.noix}${P.noix}</span></div>`;
    const but = fait ? suivant ? 'En route !' : 'Revoir le Soleil' : { marchand: 'Entrer', coffre: 'Ouvrir', choix: 'Regarder' }[e.genre] || 'C’est parti !';
    $('.sentier').innerHTML = `<div class="menus">${b('KeyE', `${I.equipe}<span>Équipe</span>${K('E')}`, 'rondin')}${P.fait >= N ? b('KeyC', `${I.carte}<span>Carte</span>${K('C')}`, 'rondin') : ''}</div><div class="pas">${b('ArrowLeft', '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>', 'fleche', 'Revenir', ouvert(k - 1))}<div>${fait && (e.combat || e.genre === 'marchand') ? b('KeyD', `${e.combat ? 'Rejouer' : 'La boutique'}${K('D')}`, 'second') : ''}${b('Space', but + K('Espace'), 'aller')}</div>${b('ArrowRight', '<svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8"/></svg>', 'fleche', 'Avancer', fait && suivant)}</div>`;
  }

  /* ── Ce que le moteur raconte ── */
  let part = 0; const FAITS = {
    son(n, ...a) { musique?.son[n]?.(...a); }, air(n) { musique?.air(n); }, creux() { musique?.creux(); }, phase(p) { ui.dataset.ph = p; }, voile(c) { const e = $('.voile'); e.className = 'voile'; e.offsetWidth; e.className = 'voile ' + c; }, tour(eux) { if (eux) ui.dataset.tour = 'eux'; else delete ui.dataset.tour; }, phrase: () => phrase(''),
    bandeau(q, ...a) { BANDEAUX[q](...a); }, effet, bord, plaintes, boutons, haut, ecran, fermer() { menu = null; $('.ecran').innerHTML = ''; }, sauver(t) { if (commence) garderPartie(t); }, garder(n) { garder(n); },
    anneau(rouge) { const q = $('.anneau'); clearTimeout(part); q.className = 'anneau ' + (rouge ? 'rouge' : 'or'); q.querySelector('b').textContent = rouge ? 'Esquive !' : 'Appuie !'; }, note(n) { $('.anneau').classList.add('n' + n); }, anneau_fin() { clearTimeout(part); part = setTimeout(() => $('.anneau').classList.remove('vu'), 130); },
    mot(a, t, cl, dy, n) { voler(E('mot-vol ' + cl, MOTS[t](n), 'span'), { a, dy, vie: 1.15 }); }, dire(a, t, n, vie) { voler(E('parole', `<span>${DIRE[t][n % DIRE[t].length]}</span>`), { a, vie, parole: 1 }); },
    annonce(q, id) { q === 'chef' ? annonce(RONCHONS[id].nom) : annonce({ encore: 'On remet ça !', ouste: 'Ouste, la mauvaise humeur !', sourire: 'Quel sourire !', bravo: 'Bravo !' }[q], q === 'sourire' || q === 'bravo' ? 'or' : ''); }, ultime(id, g) { voler(E('ultime ' + GESTES[g].genre, `${tete(id, 'geant')}<b>${GESTES[g].nom}</b>`), { vie: 1.35, fixe: 1 }); },
    replique(q, c, n, avant, i, calme) { const e = PAYS[c].etapes[n], t = (avant ? e.avant : e.apres)[i]; $('.dialogue').innerHTML = `<div class="replique${HEROS[q] ? ' ami-dit' : ''}">${tete(q, 'geant', calme)}<div><b>${(HEROS[q] || RONCHONS[q]).nom}</b><p>${t}</p></div><span class="suite">${tac ? '<kbd>Espace</kbd>' : '▸'}</span></div>`; }, replique_fin() { $('.dialogue').innerHTML = ''; },
    rideau(c) { const r = $('.rideau'); r.innerHTML = `<b>${PAYS[c].nom}</b><span>Chapitre ${c + 1}</span>`; r.classList.add('vu'); }, rideau_fin() { $('.rideau').classList.remove('vu'); }, lieu(nom) { attend = voyager(nom); },
    vide() { menu = null; for (const v of volants) v.e.remove(); volants.length = 0; $('.anneau').classList.remove('vu'); $('.dialogue').innerHTML = $('.ecran').innerHTML = $('.plaintes').innerHTML = ''; $('.rideau').classList.remove('vu'); delete ui.dataset.tour; phrase(''); bord(null); },
    fin(P) { const mn = Math.round(P.temps / 60); etat('end'); fiche(`<h2 class="long">Bonjour, Soleil !</h2><p>Il s’est levé, et tous les Ronchons sourient.</p><p class="record">${P.calmes} Ronchons calmés · niveau ${P.niveau}${mn > 1 ? ` · ${mn > 59 ? (mn / 60 | 0) + ' h ' + String(mn % 60).padStart(2, '0') : mn + ' min'}` : ''}</p><div class="go">${bouton('Space', 'Se promener encore', 'Espace', 1)}${bouton('Escape', 'La Récré', 'Échap')}</div>`); },
  };
  // le pays suivant arrive derrière le rideau ; l'image attend qu'il soit là
  async function voyager(nom) { vue.arreter(); for (let i = 1; !fini; i = Math.min(8, 2 * i)) try { await changerScene(nom); break; } catch (e) { console.warn(`Le pays « ${nom} » n'est pas arrivé, nouvel essai.`, e); await new Promise(r => setTimeout(r, 1000 * i)); } attend = null; if (!fini) vue.partir(); }
  function image(dt) {
    const k = vis.auto ?? -1; if (k !== robot) moteur.robot(robot = k); if (attend) return; moteur.avancer(dt, 0); T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x);
    if (T[3] > 0) { const q = $('.anneau'); q.style.translate = `${T[1]}px ${T[2]}px`; q.firstElementChild.style.scale = T[3]; q.classList.add('vu'); } tickMots(T[0]); if (T[10]) placer();
  }

  /* ── Fiches ── */
  const fiche = h => { $('.panneau').innerHTML = `<div class="carte">${h}</div>`; }; let ancienne = null, choisit = false;
  function intro() {
    ancienne = passee(); etat('intro'); choisit = false; const p = ancienne; if (!p) return nouvelle();
    fiche(`<h2>Ouste !</h2><p>${p.fini ? 'Le Soleil est revenu. Il reste des Ronchons à faire rire !' : `Tu en es au chapitre ${Math.min(5, (p.fait / N | 0) + 1)} : ${PAYS[Math.min(4, p.fait / N | 0)].nom}.`}</p><p class="record">Niveau ${p.niveau} · ${p.calmes} Ronchons calmés</p><div class="go">${bouton('Space', 'Continuer', 'Espace', 1)}${bouton('KeyN', 'Nouvelle aventure', 'N')}</div>`);
  }
  function nouvelle() { choisit = true; fiche(`<h2>Ouste !</h2><p>Le Soleil a disparu, et tout le monde râle. Pars le chercher, et rends le sourire aux Ronchons.</p>${ancienne ? '<p class="record">La partie en cours sera remplacée.</p>' : best ? `<p class="record">Record : ${best} Ronchons calmés</p>` : ''}<div class="choix">${DURETES.map((n, i) => `<button type="button" data-touche="Digit${i + 1}"${i === durete ? ' class="on"' : ''}>${n}</button>`).join('')}</div><div class="go">${bouton('Space', 'Jouer', 'Espace', 1)}${ancienne ? bouton('Escape', 'Retour', 'Échap') : ''}</div>`); }
  const jouer = () => { commence = true; musique ||= creerMusique(); musique.pause(false); etat('play'); };
  // lancer la partie : celle qu'on a gardée (en texte), ou une nouvelle
  function begin(texte) { moteur.commencer(durete, texte || undefined); jouer(); image(0); return attend || Promise.resolve(); }
  const recommencer = quoi => { moteur.recommencer(quoi); jouer(); image(0); };
  function pause() { if (st() !== 'play') return; etat('pause'); moteur.pause(true); musique?.pause(true); garderPartie(moteur.garder()); fiche(`<h2>Pause</h2><p>${garde() ? 'Le combat t’attend.' : 'Ton aventure est gardée.'}</p><div class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${garde() ? bouton('KeyR', 'Recommencer', 'R') + bouton('KeyS', 'Revenir au sentier', 'S') : ''}${bouton('Escape', 'La Récré', 'Échap')}</div>`); }
  function reprendre() { if (st() !== 'pause') return; etat('play'); moteur.pause(false); musique?.pause(false); vue.reprendre(); }
  const quitter = () => { if (commence) { garder(T[4]); garderPartie(moteur.garder()); } done({ score: T[4] || 0 }); };

  /* ── Commandes : clavier, souris et doigt ── */
  function clavier(e) {
    if (e.repeat) return; const k = e.code, s = st(); if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(k)) e.preventDefault(); const ok = k === 'Space' || k === 'Enter'; if (ok) audio.unlock();
    if (s === 'intro') { if (choisit) { const d = { Digit1: 0, Digit2: 1, Digit3: 2 }[k] ?? (k === 'ArrowLeft' ? Math.max(0, durete - 1) : k === 'ArrowRight' ? Math.min(2, durete + 1) : null); if (d != null) { durete = d; nouvelle(); } else if (ok) begin(); else if (k === 'Escape') ancienne ? intro() : quitter(); } else if (ok) begin(lire()); else if (k === 'KeyN') nouvelle(); else if (k === 'Escape') quitter(); return; }
    if (s === 'pause') { if (ok) reprendre(); else if (k === 'KeyR' && garde()) recommencer('garde'); else if (k === 'KeyS' && garde()) recommencer('monde'); else if (k === 'Escape') quitter(); return; } if (s === 'end') { if (ok) { etat('play'); moteur.touche(k); } else if (k === 'Escape') quitter(); return; } if (s !== 'play') return;
    if (menu) { if (ok) repondre(menu.b); else if (k.startsWith('Arrow')) bouger(k); else if (k === 'Escape' || k === 'KeyP') { const b = LA().find(b => ['fermer', 'retour'].includes(b.dataset.a)); if (b) repondre(b); else pause(); } return; }
    if (k === 'Escape' || k === 'KeyP') pause(); else moteur.touche(k);
  }
  function toucher(e) {
    if (st() !== 'play' || e.target.closest('.rond,.maison,[data-touche]')) return; audio.unlock(); if (menu) return; const g = e.target.closest('.geste'), p = e.target.closest('.plainte'), q = root.getBoundingClientRect();
    moteur.toucher(e.target.closest('.lancer') ? 'lancer' : g ? g.disabled ? 'info' : 'g:' + g.dataset.g : e.target.closest('.info') ? 'info' : p ? 'r:' + p.dataset.r : '', e.clientX - q.left, e.clientY - q.top);
  }
  const cliquer = e => { const b = e.target.closest('[data-a]'); if (menu && b && !b.disabled) { audio.unlock(); b.blur(); repondre(b); } }, survoler = e => { const b = e.target.closest?.('[data-a]'); if (menu && b && !b.disabled && e.pointerType === 'mouse') surligner(b, false); };
  addEventListener('keydown', clavier); ui.addEventListener('pointerdown', toucher); $('.ecran').addEventListener('click', cliquer); $('.ecran').addEventListener('pointerover', survoler);

  moteur.accueil(lire() || undefined); const vue = piloter(root, moteur, toile, { image, arret: () => st() === 'pause' || !!vis.fige, densite: DENSITE, tactile }); intro(); vue.partir();
  const pas = (s, joue) => { for (let t = 0; t < s && !attend && (!joue || st() === 'play'); t += 1 / 30) image(1 / 30); };
  return {
    etat: st, bilan: () => ({ score: T[4] || 0, choix: ['tranquille', 'normal', 'corse'][T[5]], gagne: st() === 'end' }), pause, reprendre, sonNeuf() { musique?.neuf(); },
    destroy() { fini = true; vue.detruire(); removeEventListener('keydown', clavier); musique?.arret(); ui.remove(); },
    // essais : sim(secondes, adresse) joue tout seul, `await attend` quand un pays arrive ; vis.auto joue en temps réel ; stop() arrête l'affichage, image() en dessine une ; aller(pays, étape) ouvre une partie toute prête
    dbg: {
      vis, moteur, toile, lieux: IDS, begin: (p, direct) => direct ? recommencer(direct === 'monde' ? 'monde' : 'garde') : begin(p && (typeof p === 'string' ? p : JSON.stringify(p))), get T() { return T; }, get P() { return JSON.parse(moteur.garder()); }, get phase() { return ui.dataset.ph; }, get attend() { return attend; }, stop() { vis.fige = true; }, go() { vis.fige = false; vue.partir(); },
      vue: (n, a = 0, b = 0) => moteur.vue(n, a, b), soleil: v => moteur.soleil(v), partie: (ch = 0, n = 0, dur = 1) => JSON.parse(moteur.partie(ch, n, dur)), aller(ch, n, dur) { return begin(moteur.partie(ch, n, dur ?? 1)); },
      sim(s, adresse = 1) { vis.auto = adresse; pas(s, true); vis.auto = undefined; const P = this.P; return { st: st(), ph: ui.dataset.ph, fait: P.fait, niveau: P.niveau, calmes: P.calmes, pays: attend ? 'en route' : IDS[P.ici / N | 0] }; }, avance: s => pas(s), image() { moteur.dessiner(); }, portraits: async () => { const f = await (await fetch(new URL('img/portraits.webp', import.meta.url))).blob(); return new Promise(r => { const l = new FileReader(); l.onload = () => r(l.result); l.readAsDataURL(f); }); }, // la planche livrée, plus redessinée
    },
  };
}
