// « Clac » : le déroulement. Choix de l'adversaire, paquet, manches (cartes, places, chamaillerie), cartes gagnées, pause et interface.
import { E, bouton } from './cadre.js';
import { lire, ecrire, audio } from './son.js';
import { CARTES, FAMILLES, PALIERS, ROLES, DEPART, PAQUET, JOUEURS } from './cartes.js';
import { REG, Match, composer, familles, muscle, trouver, conseil, ranger } from './regles.js';
import { creerMonde } from './monde.js';
import { creerTable, HAUT } from './table.js';
import { creerMusique, DUREES } from './musique.js';
import { COEUR, PATTE, ETOILE, embleme, role, etoiles } from './dessins.js';

const FL = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 4l-8 8 8 8' : 'M9 4l8 8-8 8'}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`, CADENAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="4" y="10.500" width="16" height="11" rx="3.500" fill="currentColor"/></svg>', COCHE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L19.500 7" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const GRANDS = new Set(['girafe', 'flamant', 'elephant', 'cerf', 'vache', 'ours', 'kangourou']); // jamais au milieu, sur l'accueil : ils cacheraient le joueur
const TOUTES = [...DEPART, ...JOUEURS.flatMap(j => j.prix)], jsonDe = (k, d) => { try { return JSON.parse(lire(k)) ?? d; } catch { return d; } };

export function start(root, { best, garder, tactile, done }) {
  const Q = new URLSearchParams(location.search), leger = tactile, vis = {};
  const pions = '<span class="pions"><i></i><i></i><i></i></span>', ui = E('jeu clac', `<div class="vies"></div>
    <div class="bord"><div class="camp moi"><div class="capsule cap">${pions}</div><div class="fams"></div></div><div class="camp lui"><div class="capsule cap"><span class="tete"></span><b></b>${pions}</div><div class="fams"></div></div></div>
    <div class="annonce"></div><div class="info"></div>
    <div class="bas"><p class="consigne"></p><div class="mes"></div><div class="actes"><button type="button" class="autres" data-touche="KeyX">Autres cartes${tactile ? '' : ' <kbd>X</kbd>'}</button><button type="button" class="partir" data-touche="Space">C’est parti !${tactile ? '' : ' <kbd>Espace</kbd>'}</button></div></div>
    <button type="button" class="vite" data-touche="Space" aria-label="Plus vite"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5l9 7-9 7zM12 5l9 7-9 7z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>
    <div class="panneau"></div><div class="rideau"></div><div class="charge">On mélange les cartes…</div>`); root.append(ui); ui.dataset.st = 'load';
  const $ = s => ui.querySelector(s), $$ = s => [...ui.querySelectorAll(s)], panel = $('.panneau'), rideau = $('.rideau'), mainD = $('.mes'), info = $('.info');
  const M = creerMonde(root, leger), T = creerTable(M, leger), son = creerMusique();
  let st = 'load', ph = '', t = 0, tp = 0, last = 0, id = 0, mort = false, J = null, C = null, vite = false, sel = 0, tab = null, reste = 0;

  /* ── Ce qu'on garde ── cartes gagnées, paquet, victoires chez chaque joueur, défaites de suite, victoires d'affilée */
  const S = { cartes: jsonDe('clac:cartes', []).filter?.(c => CARTES[c]) || [], paquet: jsonDe('clac:paquet', DEPART), battus: jsonDe('clac:battus', []), perdus: +lire('clac:defaites') || 0, serie: Math.max(0, +lire('clac:serie') || 0), record: best, du: lire('clac:du') };
  for (const c of DEPART) if (!S.cartes.includes(c)) S.cartes.push(c); if (!Array.isArray(S.battus)) S.battus = []; const bat = j => +S.battus[j] || 0, paquetSur = () => { S.paquet = [...new Set(Array.isArray(S.paquet) ? S.paquet : [])].filter(c => S.cartes.includes(c)).slice(0, PAQUET); for (const c of S.cartes) if (S.paquet.length < PAQUET && !S.paquet.includes(c)) S.paquet.push(c); }; paquetSur();
  const sauver = () => { ecrire('clac:cartes', JSON.stringify(S.cartes)); ecrire('clac:paquet', JSON.stringify(S.paquet)); ecrire('clac:battus', JSON.stringify(S.battus)); ecrire('clac:defaites', String(S.perdus)); ecrire('clac:serie', String(S.serie)); ecrire('clac:du', S.du || ''); };
  const prixDe = j => JOUEURS[j].prix.filter(c => !S.cartes.includes(c)), ouvert = j => j === 0 || bat(j - 1) > 0 || Q.has('tous');
  if (S.du) { const p = prixDe(JOUEURS.findIndex(j => j.id === S.du))[0]; if (p) S.cartes.push(p); S.du = ''; sauver(); } // partie fermée avant d'avoir choisi sa carte
  let qui = JOUEURS.findIndex((_, j) => ouvert(j) && !bat(j)); if (qui < 0) qui = Math.max(0, S.battus.indexOf(Math.min(...JOUEURS.map((_, j) => bat(j))))); if (Q.get('joueur')) qui = Math.max(0, JOUEURS.findIndex(j => j.id === Q.get('joueur')));
  const setSt = s => { st = s; ui.dataset.st = s; }, phase = p => { ph = p; tp = 0; ui.dataset.ph = p; };

  /* ── Une carte dessinée : portrait, famille, énergie, force, pouvoir ── les portraits se photographient un par un, sans bloquer */
  const attente = []; const portrait = c => { const q = document.createElement('canvas'); q.width = q.height = 220; q.dataset.c = c; attente.push(q); return q; };
  function photographier(n = 1) { while (n-- && attente.length) { const q = attente.shift(); if (!q.isConnected && attente.length > 40) continue; q.getContext('2d').drawImage(T.portrait(q.dataset.c), 0, 0); q.classList.add('vu'); } }
  const chiffre = (c, et) => [Math.round(CARTES[c].pv * REG.pv[et - 1]), Math.round(CARTES[c].f * REG.f[et - 1] * 10) / 10 | 0];
  const pastille = (r, texte = ROLES[r].nom, cls = '') => `<span class="role ${cls}" style="--c:${ROLES[r].c}" title="${ROLES[r].nom} : ${ROLES[r].dit}">${role(r)}${texte ? `<b>${texte}</b>` : ''}</span>`;
  function carte(c, { et = 1, cls = '', tag = 'div', mini = false, plus = '' } = {}) { const k = CARTES[c], F = FAMILLES[k.fam], [a, b] = chiffre(c, et), e = E('cj ' + (mini ? 'mini ' : '') + cls, `<span class="im"></span><i class="em">${embleme(k.fam)}</i>${plus ? `<em class="plus">${plus}</em>` : ''}${pastille(k.role, mini ? '' : undefined)}${mini ? '' : `<b>${k.nom}</b><span class="nb">${COEUR}<u>${a}</u>${PATTE}<u>${b}</u></span><span class="dit">${k.dit.replace(/ ([:!?])/g, '\u00a0$1')}</span>`}`, tag); if (tag === 'button') { e.type = 'button'; e.setAttribute('aria-label', `${k.nom}, ${ROLES[k.role].nom}`); } e.style.setProperty('--f', F.c); e.style.setProperty('--fd', F.f); e.dataset.c = c; e.querySelector('.im').append(portrait(c)); return e; }
  const cachee = (tag = 'div', mini = true) => { const e = E('cj dos ' + (mini ? 'mini' : ''), `<span class="im">${CADENAS}</span>`, tag); if (tag === 'button') { e.type = 'button'; e.setAttribute('aria-label', 'Carte à gagner'); } return e; };
  const pastilles = eq => { const f = familles(eq); return Object.keys(FAMILLES).filter(k => f[k].n).map(k => `<span class="fam r${f[k].rang}" style="--f:${FAMILLES[k].c};--fd:${FAMILLES[k].f}" title="${FAMILLES[k].nom} : ${FAMILLES[k].dit}">${embleme(k)}${Array.from({ length: PALIERS[1] }, (_, i) => `<i class="${i < f[k].n ? 'on' : ''}"></i>`).join('')}${f[k].rang ? `<small>${FAMILLES[k].dit}</small>` : ''}</span>`).join(''); };
  const annonce = (h, cls = '') => { $('.annonce').innerHTML = h ? `<div class="mot ${cls}">${h}</div>` : ''; };

  /* ── Tableau de bord et étiquettes au-dessus des figurines ── */
  const vuF = ['', '']; function bord() { if (!J) return; ['.moi', '.lui'].forEach((s, i) => { $$(s + ' .pions i').forEach((p, k) => p.classList.toggle('on', k < J.v[i])); const h = pastilles(J.eq[i]), r = Object.values(familles(J.eq[i])).reduce((a, f) => a + f.rang, 0); if (h !== vuF[i]) { if (!i && r > (vuF.r || 0) && st === 'play') son.bruit('famille'); if (!i) vuF.r = r; vuF[i] = h; $(s + ' .fams').innerHTML = h; } }); }
  const etiquettes = new Map(); function vies() {
    const on = st === 'play' && ph !== 'rideau' || st === 'pause'; for (const [u, e] of etiquettes) if (!T.unites.includes(u) || !on) { e.remove(); etiquettes.delete(u); } if (!on) return;
    for (const u of T.unites) { let e = etiquettes.get(u); if (!e) { e = E('vie c' + u.camp, `<span></span><div><i></i><s></s></div>`); $('.vies').append(e); etiquettes.set(u, e); } if (e.et !== u.et) { e.et = u.et; e.firstChild.innerHTML = pastille(CARTES[u.id].role, '') + (u.et > 1 ? etoiles(u.et) : ''); } const q = C?.u.find(q => q.i === u.camp && q.ou === u.ou), [x, y] = T.ecran(u); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; e.classList.toggle('ko', u.ko); e.classList.toggle('bar', !!q && (ph === 'combat' || ph === 'suspens')); if (q) { const a = Math.max(0, q.pv / q.max); e.lastChild.firstChild.style.width = a * 100 + '%'; e.lastChild.lastChild.style.width = Math.min(1, q.abri / q.max) * 100 + '%'; } }
  }

  /* ── Un match ── */
  let ferme = 0, apres = null; const fermer = f => { apres = f; ferme = .36; rideau.className = 'rideau ferme'; son.bruit('rideau'); };
  function commencer() { if (!ouvert(qui)) return son.bruit('non'); audio.unlock(); paquetSur(); const j = JOUEURS[qui]; panel.replaceChildren(); setSt('play'); phase('rideau'); fermer(() => { T.vider(); T.aller(j); T.humeur('bonjour', 1.4); son.lieu(j.lieu); son.elan(0); J = new Match({ paquet: S.paquet, adv: j, muscle: muscle(qui, bat(qui), S.perdus), graine: Q.has('graine') ? +Q.get('graine') : undefined }); vuF[0] = vuF[1] = ''; vuF.r = 0; $('.lui b').textContent = j.nom; const c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(T.tete(j), 0, 0); $('.lui .tete').replaceChildren(c); ui.style.setProperty('--lui', j.c); C = null; manche(); }); }
  let depots = []; function manche() {
    const L = J.ouvrir(); C = null; T.ranger(J.eq); son.elan(0); vite = false; phase('mise'); sel = 0; tab = null; bord();
    // l'adversaire pose ses cartes à découvert, l'une après l'autre
    depots = L.map((p, i) => ({ at: .55 + i * .6, p })); donner(.5);
  }
  function donner(d = 0) { mainD.replaceChildren(...J.main.map((c, i) => { if (!c) return E('vide'); const k = trouver(J.eq[0], c), e = carte(c, { tag: 'button', et: k < 0 ? 1 : J.eq[0][k].et + 1, cls: 'jouable', plus: k < 0 ? '' : `+${ETOILE}` }); e.dataset.touche = 'Digit' + (i + 1); e.style.animationDelay = d + i * .1 + 's'; if (!tactile) e.append(E('num', i + 1, 'kbd')); prise(e, i); return e; })); son.bruit('donne', J.main.length); consigne(); }
  function consigne() { if (!J) return; const n = J.reste, tout = !n; ui.classList.toggle('pret', tout); $('.consigne').textContent = tout ? (J.manche === 1 ? 'Change-les de place si tu veux : ceux de devant protègent les autres.' : 'Tout le monde est bien placé ?') : n > 1 ? 'Choisis 2 cartes' : 'Encore une !'; $('.autres').disabled = !J.relance || J.pris > 0; choisir(); }
  function choisir() { const L = [...mainD.children]; if (J?.reste && !J.main[sel]) sel = J.main.findIndex(Boolean); L.forEach((e, i) => e.classList.toggle('sel', !tactile && !tab && i === sel && !!J.main[i])); T.survol = tab ? { camp: 0, ou: tab.ou } : null; T.vise = !!tab?.tenu || !!glisse?.on; }
  function prendre(i, ou) { if (st !== 'play' || ph !== 'mise' || !J.main[i]) return; if (!J.reste) return son.bruit('non'); const r = J.prendre(i, ou), e = mainD.children[i]; info.classList.remove('on'); if (r.q === 'etoile') { const u = T.unite(0, r.ou); u?.etoile(J.eq[0][r.ou].et); son.bruit('etoile'); } else T.poser(0, r.ou, r.id, 1, true); e.classList.add('partie'); e.disabled = true; delete e.dataset.touche; if (!J.reste) for (const c of mainD.children) c.classList.add('fini'); if (r.q === 'etoile') T.humeur('suspens', .8); bord(); consigne(); }
  T.dire = (q, u) => { if (q === 'clac') { son.clac(u.camp ? 1 + u.ou % 3 : 3 + u.ou % 3); bord(); } };
  function relancer() { if (st !== 'play' || ph !== 'mise') return; if (!J.relancer()) return son.bruit('non'); donner(); }
  function partir() { if (J.reste || depots.length || T.unites.some(u => u.vol < 1)) return; C = J.combat(); T.combat(C); glisse = null; tab = null; choisir(); info.classList.remove('on'); phase('suspens'); reste = 0; annonce('Clac !', 'go'); son.bruit('depart'); son.elan(1); T.humeur('suspens', 2); }
  function jouer(dt) { reste += dt; while (reste >= REG.pas && !C.fini) { reste -= REG.pas; C.pas(); while (C.ev.length) { const e = C.ev.shift(); T.evt(e); const u = C.u[e.u ?? e.v]; son.jeu(e, u?.i === 0); if (e.q === 'dodo') T.humeur(C.u[e.v].i ? 'triste' : 'joie', .9); } } if (C.fini) { const g = C.gagnant, w = J.finir(g); phase('bilan'); ui.dataset.fin = w ? 1 : ''; annonce(g ? 'Manche perdue…' : 'Manche gagnée !', 'c' + g); son.bruit(g ? 'perdu' : 'gagne'); son.elan(0); T.humeur(g ? 'joie' : 'triste', 3); bord(); const p = $$(`${g ? '.lui' : '.moi'} .pions i`)[J.v[g] - 1]; p?.classList.add('neuf'); setTimeout(() => p?.classList.remove('neuf'), 1200); } }

  /* ── Fin de match : une carte à choisir chez celui qu'on vient de battre ── */
  let offre = []; function finir() {
    const g = J.gagnant === 0, j = JOUEURS[qui]; C = null; let rec = false; if (g) { S.battus[qui] = bat(qui) + 1; for (let i = 0; i < qui; i++) S.battus[i] ??= 0; S.perdus = 0; S.serie++; if (S.serie > S.record) { S.record = S.serie; garder(S.serie); rec = S.serie > 1; } } else { S.perdus++; S.serie = 0; }
    offre = g ? prixDe(qui) : []; if (offre.length) S.du = j.id; sauver(); J.rec = rec; setSt('end'); phase('fin'); annonce(''); sel = 0; T.humeur(g ? 'triste' : 'joie', g ? 2.2 : 4); son.bruit(g ? 'match' : 'perdu');
    const serie = rec ? `Nouveau record : ${S.serie} victoires d’affilée !` : g && S.serie > 1 ? `${S.serie} victoires d’affilée` : S.record > 1 ? `Ton record : ${S.record} victoires d’affilée` : '';
    if (offre.length) { const c = E('carte gain', `<h2 class="phrase">${offre.length > 1 ? 'Gagné ! Choisis ta carte' : 'Gagné ! Une nouvelle carte'}</h2><div class="choixc"></div>${serie ? `<p class="record">${serie}</p>` : ''}${offre.length > 1 ? '' : `<p class="go">${bouton('Space', 'Je la prends', 'Espace', 1)}</p>`}`); c.querySelector('.choixc').append(...offre.map((x, i) => { const e = carte(x, { tag: 'button', cls: 'jouable' }); e.dataset.touche = 'Digit' + (i + 1); return e; })); panel.replaceChildren(c); viser(); } else suite(g, serie);
  }
  const viser = () => [...panel.querySelectorAll('.choixc .cj')].forEach((e, i) => e.classList.toggle('sel', !tactile && offre.length > 1 && i === sel));
  function gagner(i) { const c = offre[i]; if (!c) return; S.cartes.push(c); S.du = ''; offre = []; sauver(); son.bruit('carte'); suite(true, '', c); }
  // le prochain adversaire : le premier qu'on n'a pas encore battu
  const prochain = () => { const n = JOUEURS.findIndex((_, j) => ouvert(j) && !bat(j)); return n < 0 ? (qui + 1) % JOUEURS.length : n; };
  function suite(g, serie, c) { const fini = g && qui === JOUEURS.length - 1 && bat(qui) === 1, n = g ? prochain() : qui, e = E('carte gain', `<h2 class="phrase">${c ? CARTES[c].nom + ' rejoint tes cartes !' : g ? 'Gagné !' : 'Presque !'}</h2>${c ? '<div class="choixc un"></div>' : ''}<p>${fini ? 'Tu as battu tout le monde ! Ils demandent tous une revanche.' : g ? (n !== qui ? `${JOUEURS[n].nom} t’attend.` : '') : `${JOUEURS[qui].nom} gagne ce match. Et avec un autre paquet ?`}</p>${serie ? `<p class="record">${serie}</p>` : ''}<p class="go">${bouton('Space', g ? 'Joueur suivant' : 'Rejouer', 'Espace', 1)}${bouton('KeyC', 'Mon paquet', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</p>`); if (c) e.querySelector('.choixc').append(carte(c, { cls: 'neuve' })); panel.replaceChildren(e); if (c) T.humeur('bonjour', 1.6); }

  /* ── L'accueil : qui est en face ? ── */
  function accueil(saut) {
    setSt('intro'); phase('vitrine'); J = null; C = null; T.vider(); T.aller(JOUEURS[qui]); M.neuf = true; son.lieu(JOUEURS[qui].lieu); son.elan(0); annonce('');
    // quelques figurines sur la table, pour donner envie
    const j = JOUEURS[qui], v = saut ? .1 : 0; [...S.paquet].slice(0, 3).forEach((c, i) => T.poser(0, i, c, 1, v ? v + i * .12 : false)); const L = j.paquet.slice(0, 3).sort((a, b) => GRANDS.has(a) - GRANDS.has(b)); [L[1], L[0], L[2]].forEach((c, i) => T.poser(1, i, c, 1, v ? v + .1 + i * .12 : false)); fiche();
  }
  function fiche() {
    const j = JOUEURS[qui], ok = ouvert(qui), n = bat(qui), c = E('carte accueil', `<h2>Clac</h2><div class="rival"><button type="button" data-touche="ArrowLeft" aria-label="Joueur précédent"${qui ? '' : ' disabled'}>${FL(-1)}</button><div><b>${j.nom}</b><p>${ok ? j.dit : `Bats d’abord ${JOUEURS[qui - 1].nom}.`}</p></div><button type="button" data-touche="ArrowRight" aria-label="Joueur suivant"${qui < JOUEURS.length - 1 ? '' : ' disabled'}>${FL(1)}</button></div><div class="points">${JOUEURS.map((_, i) => `<i class="${bat(i) ? 'on' : ''}${i === qui ? ' ici' : ''}${ouvert(i) ? '' : ' non'}"></i>`).join('')}</div><div class="prix"><span>${prixDe(qui).length ? 'À gagner' : 'Revanche n° ' + n}</span></div><p class="go">${ok ? bouton('Space', n ? 'Revanche' : 'Jouer', 'Espace', 1) : ''}${bouton('KeyC', 'Mon paquet', 'C')}</p>${S.record > 1 ? `<p class="record">Ton record : ${S.record} victoires d’affilée</p>` : ''}`);
    c.querySelector('.prix').append(...j.prix.map(x => { const q = ok ? carte(x, { mini: true }) : cachee(); if (S.cartes.includes(x)) { q.classList.add('eue'); q.append(E('ok', COCHE, 'em')); } return q; })); panel.replaceChildren(c);
  }
  function changer(d) { const n = qui + d; if (n < 0 || n >= JOUEURS.length) return son.bruit('non'); son.bruit('clic'); qui = n; if (JOUEURS[n].lieu !== JOUEURS[n - d].lieu) { phase('rideau'); fermer(() => accueil(true)); fiche(); } else accueil(true); }

  /* ── Mon paquet : six cartes parmi celles qu'on possède ── */
  let retour = null, cur = 0; function album() { retour = st === 'end' ? 'end' : 'intro'; setSt('choix'); phase('vitrine'); cur = Math.max(0, TOUTES.indexOf(S.paquet[0]));
    const c = E('carte album', `<h2 class="phrase">Mon paquet</h2><div class="cols"><div><div class="six"></div><div class="fams"></div><p class="lire"></p><div class="tous"></div></div><div class="detail"></div></div><p class="go">${bouton('Space', 'C’est bon', 'Espace', 1)}${bouton('KeyI', 'Une idée ?', 'I')}</p>`); c.querySelector('.tous').append(...TOUTES.map((x, i) => { const e = S.cartes.includes(x) ? carte(x, { mini: true, tag: 'button' }) : cachee('button'); e.dataset.i = i; return e; }));
    c.addEventListener('click', e => { const b = e.target.closest('[data-i]'), s = e.target.closest('.six [data-c]'); if (b) { cur = +b.dataset.i; basculer(TOUTES[cur]); } else if (s) { cur = TOUTES.indexOf(s.dataset.c); basculer(s.dataset.c); } }); c.addEventListener('pointerover', e => { const b = e.target.closest?.('[data-i]'); if (b && e.pointerType === 'mouse') { cur = +b.dataset.i; majAlbum(); } }); panel.replaceChildren(c); majAlbum(); }
  function majAlbum() { const c = panel.firstChild, x = TOUTES[cur], n = S.paquet.length; c.querySelector('.six').replaceChildren(...Array.from({ length: PAQUET }, (_, i) => S.paquet[i] ? carte(S.paquet[i], { mini: true }) : E('cj mini trou'))); c.querySelector('.fams').innerHTML = pastilles(S.paquet.map(id => ({ id }))) + '<span class="roles">' + Object.keys(ROLES).map(r => pastille(r, `${S.paquet.filter(x => CARTES[x].role === r).length}<small> ${ROLES[r].nom}</small>`)).join('') + '</span>'; c.querySelector('.lire').innerHTML = S.cartes.includes(x) ? `${pastille(CARTES[x].role)}<span><b>${CARTES[x].nom}</b> ${CARTES[x].dit}</span>` : '<span>Une carte à gagner.</span>'; [...c.querySelectorAll('.tous .cj')].forEach((e, i) => { e.classList.toggle('dedans', S.paquet.includes(TOUTES[i])); e.classList.toggle('sel', i === cur); }); const d = c.querySelector('.detail'); if (d.dataset.x !== x) { d.dataset.x = x; const j = JOUEURS.find(j => j.prix.includes(x)); d.replaceChildren(S.cartes.includes(x) ? carte(x) : E('perdue', `${CADENAS}<p>À gagner chez ${ouvert(JOUEURS.indexOf(j)) ? j.nom : 'un joueur plus loin'}</p>`)); } const b = c.querySelector('.go button'); b.disabled = n < PAQUET; b.firstChild.textContent = n < PAQUET ? `Encore ${PAQUET - n}` : 'C’est bon'; }
  function basculer(x) { if (!S.cartes.includes(x)) { son.bruit('non'); return majAlbum(); } const k = S.paquet.indexOf(x); if (k >= 0) S.paquet.splice(k, 1); else if (S.paquet.length < PAQUET) S.paquet.push(x); else { son.bruit('non'); return majAlbum(); } son.bruit(k >= 0 ? 'echange' : 'clic'); majAlbum(); }
  function quitterAlbum() { if (S.paquet.length < PAQUET) return son.bruit('non'); sauver(); son.bruit('clic'); if (retour === 'end' && J?.gagnant === 0) qui = prochain(); accueil(); }

  function pause() { if (st !== 'play') return; lacher(); setSt('pause'); son.pause(true); panel.replaceChildren(E('carte', `<h2>Pause</h2><p class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', 'Recommencer', 'R')}${bouton('KeyC', 'Changer de joueur', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</p>`)); }
  function reprendre() { if (st !== 'pause') return; panel.replaceChildren(); setSt('play'); son.pause(false); }

  /* ── Le doigt et la souris : faire glisser une carte sur la table, déplacer une figurine, toucher pour lire ── */
  let glisse = null, avale = false; const R0 = () => root.getBoundingClientRect(), pt = e => { const r = R0(); return [e.clientX - r.left, e.clientY - r.top]; };
  function prise(e, i) { e.addEventListener('pointerdown', a => { if (ph !== 'mise' || !J.main[i] || !J.reste) return; const [x, y] = pt(a); glisse = { i, e, x, y, on: false, id: a.pointerId }; }); e.addEventListener('pointerenter', a => { if (a.pointerType === 'mouse' && J?.main[i]) { sel = i; tab = null; choisir(); } }); }
  function table(e) { if (st !== 'play' || e.target.closest?.('button,a')) return; const [x, y] = pt(e), c = T.sous(x, y), u = c && T.unite(c.camp, c.ou); info.classList.remove('on'); if (!u) return; glisse = { u, ou: c.ou, x, y, on: false, id: e.pointerId, fixe: c.camp === 1 || ph !== 'mise' }; }
  function bouge(e) {
    if (!glisse) { if (e.pointerType === 'mouse' && st === 'play' && ph === 'mise') { const [x, y] = pt(e), c = e.target.closest?.('.bas,.bord,button') ? null : T.sous(x, y), u = c && T.unite(c.camp, c.ou); u ? lireU(u) : info.classList.remove('on'); root.style.cursor = u ? 'pointer' : ''; } return; } if (e.pointerId !== glisse.id) return;
    const [x, y] = pt(e), g = glisse; if (!g.on) { if (g.fixe || Math.hypot(x - g.x, y - g.y) < 9) return; g.on = true; info.classList.remove('on'); tab = null; if (g.u) g.u.tenu = true; else { g.f = g.e.cloneNode(true); g.f.querySelector('canvas')?.getContext('2d').drawImage(g.e.querySelector('canvas'), 0, 0); g.f.className = 'cj vol'; g.f.removeAttribute('data-touche'); g.f.style.width = g.e.offsetWidth + 'px'; ui.append(g.f); g.e.classList.add('tenue'); } }
    const c = T.sous(x, y); g.but = c && !c.camp ? c.ou : null; T.vise = true; T.survol = g.but == null ? null : { camp: 0, ou: g.but }; if (g.f) g.f.style.transform = `translate(${x}px,${y}px) translate(-50%,-62%) rotate(${Math.max(-14, Math.min(14, (x - (g.px ?? x)) * 1.2))}deg) scale(.82)`; g.px = x; if (g.u) { const q = g.but ?? g.ou, [a, b] = [(q % 3 - 1) * 1.36, q > 2 ? 1.78 : .64]; g.u.p.set(a, 0, b); }
  }
  function lache(e) {
    const g = glisse; if (!g || e.pointerId !== g.id) return; glisse = null; T.vise = false; T.survol = null; if (g.f) { g.f.remove(); g.e.classList.remove('tenue'); }
    if (!g.on) { if (g.u) lireU(g.u, true); return; } avale = true; setTimeout(() => avale = false, 60); if (e.type === 'pointercancel') { if (g.u) { g.u.tenu = false; T.ranger(J.eq); } return; }
    if (g.u) { g.u.tenu = false; if (g.but != null && J.echanger(g.ou, g.but)) son.bruit('echange'); T.ranger(J.eq); } else if (g.but != null) prendre(g.i, g.but); choisir();
  }
  const lacher = () => { if (glisse?.f) { glisse.f.remove(); glisse.e.classList.remove('tenue'); } if (glisse?.u) { glisse.u.tenu = false; if (ph === 'mise') T.ranger(J.eq); } glisse = null; T.vise = false; vite = false; };
  let lu = null; function lireU(u) { if (u.vol < 1) return; const cle = u.id + u.et; if (lu !== cle) { lu = cle; info.replaceChildren(carte(u.id, { et: u.et })); photographier(3); } const [x, y] = T.ecran(u, u.sommet * .6), w = info.offsetWidth, h = info.offsetHeight, d = 46; info.style.left = Math.max(8, x + d + w > M.w - 8 ? x - d - w : x + d) + 'px'; info.style.top = Math.max(64, Math.min(M.h - h - 8, y - h * .5)) + 'px'; info.classList.add('on'); }
  const clic = e => { if (avale) { e.stopPropagation(); e.preventDefault(); avale = false; } }; root.addEventListener('click', clic, true); root.addEventListener('pointerdown', table); addEventListener('pointermove', bouge); addEventListener('pointerup', lache); addEventListener('pointercancel', lache);

  /* ── Clavier ── */
  function bas(e) {
    const k = e.code; if (mort) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k) && !e.ctrlKey && !e.metaKey) e.preventDefault(); if (e.repeat && k !== 'ArrowLeft' && k !== 'ArrowRight' || e.ctrlKey || e.metaKey || st === 'load' || ferme) return; const go = k === 'Space' || k === 'Enter' || k === 'NumpadEnter', n = /^(Digit|Numpad)[1-3]$/.test(k) ? +k.at(-1) - 1 : -1;
    if (st === 'play') {
      if (k === 'Escape' || k === 'KeyP') return pause(); if (ph === 'combat') { if (go) vite = !vite; ui.classList.toggle('rapide', vite); return; } if (ph === 'bilan' && go && tp > .6) return void (tp = 9); if (ph !== 'mise') return;
      if (n >= 0) return prendre(n); if (k === 'KeyX') return relancer(); const dx = +(k === 'ArrowRight') - +(k === 'ArrowLeft'), dy = +(k === 'ArrowDown') - +(k === 'ArrowUp');
      if (tab) { // le curseur est sur la table
        if (dx || dy) { const co = Math.max(0, Math.min(2, tab.ou % 3 + dx)), li = (tab.ou > 2 ? 1 : 0) + dy; if (li > 1) { if (!tab.tenu) { tab = null; info.classList.remove('on'); } return choisir(); } const ou = co + 3 * Math.max(0, li); if (tab.tenu && ou !== tab.ou) { J.echanger(tab.ou, ou); T.ranger(J.eq); son.bruit('clic'); } tab.ou = ou; const u = T.unite(0, ou); u && !tab.tenu ? lireU(u) : info.classList.remove('on'); return choisir(); }
        if (go && k !== 'Space') { const u = T.unite(0, tab.ou); if (!u) return; tab.tenu = !tab.tenu; u.tenu = tab.tenu; if (!tab.tenu) son.bruit('echange'); info.classList.remove('on'); return choisir(); } if (k === 'Space') { for (const u of T.unites) u.tenu = false; tab = null; info.classList.remove('on'); choisir(); }
      } else if (dy < 0) { if (J.eq[0].some(Boolean)) { tab = { ou: J.eq[0].findIndex(Boolean) }; lireU(T.unite(0, tab.ou)); choisir(); } return; }
      if (dx && J.reste) { let i = sel; do i = (i + dx + J.main.length) % J.main.length; while (!J.main[i]); sel = i; son.bruit('clic'); return choisir(); } if (go) J.reste ? prendre(sel) : partir(); return;
    }
    if (k === 'Escape') { if (st === 'choix') { paquetSur(); return quitterAlbum(); } if (offre.length) gagner(sel); return done({ score: S.record }); }
    if (st === 'intro') { if (go) commencer(); else if (k === 'KeyC') { son.bruit('clic'); album(); } else if (k === 'ArrowLeft' || k === 'ArrowRight') changer(k === 'ArrowLeft' ? -1 : 1); }
    else if (st === 'choix') { const co = Math.max(1, getComputedStyle(panel.querySelector('.tous')).gridTemplateColumns.split(' ').length), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -co, ArrowDown: co }[k]; if (d) { cur = (cur + d + TOUTES.length) % TOUTES.length; son.bruit('clic'); majAlbum(); } else if (k === 'Enter') basculer(TOUTES[cur]); else if (k === 'Space' || k === 'KeyC') quitterAlbum(); else if (k === 'KeyI') { S.paquet = composer(S.cartes); son.bruit('donne', 6); majAlbum(); } }
    else if (st === 'pause') { if (go) reprendre(); else if (k === 'KeyR') { son.pause(false); S.serie = 0; sauver(); commencer(); } else if (k === 'KeyC') { son.pause(false); S.serie = 0; sauver(); accueil(); } }
    else if (st === 'end') { if (offre.length) { if (n >= 0 && offre[n]) gagner(n); else if (k === 'ArrowLeft' || k === 'ArrowRight') { sel = (sel + 1) % offre.length; son.bruit('clic'); viser(); } else if (go && tp > .5) gagner(sel); } else if (go) { if (J.gagnant === 0) { qui = prochain(); fermer(() => accueil(true)); phase('rideau'); } else commencer(); } else if (k === 'KeyC') album(); }
  }
  addEventListener('keydown', bas); addEventListener('blur', lacher);

  /* ── À chaque image ── */
  function pas(dt) {
    t += dt; tp += dt; if (ferme > 0) { ferme -= dt; if (ferme <= 0) { ferme = 0; apres?.(); apres = null; rideau.className = 'rideau ouvre'; } }
    if (st === 'pause') return; if (st === 'play') {
      if (ph === 'mise') for (const d of [...depots]) if (tp >= d.at) { depots.splice(depots.indexOf(d), 1); T.humeur('pose', .5); const { p } = d, ou = trouver(J.eq[1], p.id), u = T.unites.find(u => u.camp && u.id === p.id); if (u) { u.etoile(Math.min(REG.etoiles, u.et + 1)); son.bruit('etoile'); } else T.poser(1, ou, p.id, 1, true); if (!depots.length) { for (const u of T.unites) if (u.camp) { u.ou = trouver(J.eq[1], u.id); u.p.set((u.ou % 3 - 1) * 1.36, 0, -(u.ou > 2 ? 1.78 : .64)); } bord(); } }
      if (ph === 'suspens' && tp > .85) { phase('combat'); annonce(''); ui.classList.remove('rapide'); } if (ph === 'combat') jouer(dt * (vite ? 2.2 : 1)); if (ph === 'bilan' && tp > 2.6) { annonce(''); if (J.gagnant >= 0) finir(); else manche(); }
    }
    if (!['combat', 'suspens'].includes(ph)) photographier(attente.length > 12 ? 2 : 1); T.anime(dt * (vite && ph === 'combat' ? 2.2 : 1), t);
  }
  // ce que la caméra doit montrer, et la place prise par les fiches et les cartes
  function cadrage() {
    const haut = M.h > M.w * .8, b = { c: [0, HAUT + .35, -.42], el: .8, l: 5.9, h: 5.5, fov: 30, vif: 3.2 }; if (vis.cam) return { ...b, ...vis.cam };
    if (st === 'play' || st === 'pause') { b.sec = T.secousse; if (ph === 'mise' || ph === 'rideau') { if (haut) { b.haut = .1; b.bas = tactile ? .3 : .37; b.el = .86; b.l = 5.4; } else { b.c = [0, HAUT + .4, -.6]; b.el = .74; b.dx = -Math.min(.2, 260 / M.w); b.l = 6; b.haut = M.h < 520 ? .05 : .03; b.bas = .02; b.h = 5.1; } } else { b.c = [0, HAUT + .45, -.55]; b.el = haut ? .82 : .66; b.l = haut ? 5 : 5.6; b.h = 5; b.haut = haut ? .08 : .06; b.bas = .05; b.vif = 2; } }
    else { b.c = [0, HAUT + .75, -2]; b.el = .3; b.az = Math.sin(t * .15) * .1; b.l = st === 'choix' ? 5 : 4.9; b.h = 4.3; b.vif = 2.4; if (haut) { b.bas = st === 'choix' ? .6 : .48; b.haut = .05; b.l = 4.4; } else b.dx = st === 'choix' ? .3 : .22; } return b;
  }
  function dessiner(dt) { const d = M.cadrer(cadrage(), M.neuf ? 9 : dt); M.neuf = false; M.centrer(0, HAUT, -.4, 6.4); M.rendre(t, dt >= 9 ? 0 : dt, d + 5); vies(); }
  let moy = 16, lent = 0; const pourvoir = (dt, brut) => { moy += (Math.min(brut, 80) - moy) * .04; if (vis.off || t < 3 || document.hidden) return; lent = moy > (leger ? 25 : 21) ? lent + dt : Math.max(0, lent - dt * 2); if (lent > 2.5) { lent = 0; moy = 16; const f = M.moins(); T.finesse(f); if (f < .8) for (const u of T.unites) u.b.couches(3); } };
  function boucle(x) { if (mort) return; id = requestAnimationFrame(boucle); const brut = x - last, dt = Math.min(.05, brut / 1000 || 0); last = x; pas(dt); dessiner(st === 'pause' ? 0 : dt); pourvoir(dt, brut); }
  const go = () => { cancelAnimationFrame(id); last = performance.now(); id = requestAnimationFrame(boucle); };

  const dbg = { vis, pret: false, T, M, son, S, carte, get J() { return J; }, get C() { return C; }, get ph() { return ph; }, accueil, album, photographier,
    // begin(0 à 8) ouvre un match ; robot() choisit et place les cartes ; sim(secondes, vrai) joue tout seul ; go() relance l'affichage
    begin(j = qui, g) { qui = j; if (g) this.avoir(g); commencer(); return this.sim(1.6); }, robot() { while (J.reste) prendre(J.main.indexOf(conseil(J.eq[0], J.main, 1, Math.random))); ranger(J.eq[0]); },
    sim(s, auto) { for (let i = 0; i < Math.round(s * 30); i++) { if (auto && st === 'play' && ph === 'mise' && tp > 1.6) { if (J.reste) this.robot(); else if (tp > 2.8) { T.ranger(J.eq); partir(); } } pas(1 / 30); } dessiner(9); return { st, ph, manche: J?.manche, v: J?.v, t: C?.t }; },
    avoir(n = 24) { S.cartes = TOUTES.slice(0, n); S.battus = JOUEURS.map((_, i) => +(6 + i * 2 < n)); }, voir() { photographier(99); dessiner(9); }, partir, go, sc: { S: M.S, cam: M.cams[0], R: M.R }, DUREES };
  (async () => { try { await Promise.race([document.fonts?.load?.('900 40px Grandstander'), new Promise(r => setTimeout(r, 1500))]); } catch { /* police de secours */ } await new Promise(r => setTimeout(r, 30)); accueil(); photographier(4); dessiner(9); await new Promise(r => setTimeout(r, 0)); $('.charge').remove(); dbg.pret = true; go(); })().catch(e => { console.error(e); done({ error: e }); });
  return { etat: () => st, bilan: () => ({ score: S.serie, choix: JOUEURS[qui].id, gagne: st === 'end' ? J?.gagnant === 0 : undefined }), pause, reprendre, sonNeuf: () => son.neuf(), dbg, destroy() { mort = true; cancelAnimationFrame(id); removeEventListener('keydown', bas); removeEventListener('blur', lacher); root.removeEventListener('click', clic, true); root.removeEventListener('pointerdown', table); removeEventListener('pointermove', bouge); removeEventListener('pointerup', lache); removeEventListener('pointercancel', lache); son.arret(); T.destroy(); M.destroy(); ui.remove(); } };
}
