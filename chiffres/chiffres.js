// Page publique des chiffres : tout vient de GET /stats (un résumé par jour), relu chaque minute. #plouf ouvre le détail d'un jeu.
import { SERVEUR, lireChiffres } from '../portail/donnees.js';
import { JEUX } from './noms.js';

const $ = s => document.querySelector(s), tout = $('#tout'), bulle = $('#bulle'), BLEU = '#1f6d76', CORAIL = '#e07a3c';
const E = (t, c, ...d) => { const e = document.createElement(t); if (c) e.className = c; e.append(...d.filter(x => x != null && x !== '')); return e; };
const nf = n => Math.round(n).toLocaleString('fr-FR'), un = n => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 }), s = (n, mot) => `${nf(n)} ${mot}${Math.round(n) > 1 ? 's' : ''}`, pc = (a, b) => b ? Math.min(100, Math.round(100 * a / b)) + ' %' : '–';
const duree = t => t >= 36000 ? nf(t / 3600) + ' h' : t >= 3600 ? `${Math.floor(t / 3600)} h ${String(Math.floor(t % 3600 / 60)).padStart(2, '0')}` : t >= 60 ? `${Math.floor(t / 60)} min${t < 600 ? ' ' + String(Math.floor(t % 60)).padStart(2, '0') : ''}` : `${Math.round(t)} s`;
const date = (j, o = { day: 'numeric', month: 'short' }) => new Date(j).toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' }), moins = (j, n) => new Date(Date.parse(j) - n * 864e5).toISOString().slice(0, 10);
const PERIODES = [[1, "Aujourd'hui"], [7, '7 jours'], [30, '30 jours'], [0, 'Depuis le début']];
let jours = 30, D = null, projets = [], tri = 'parties', dejaVu = '';

/* ── Additionner les jours ── */
function verser(a, b) { for (const [k, v] of Object.entries(b)) if (Array.isArray(v)) { a[k] ||= v.map(() => 0); v.forEach((x, i) => { a[k][i] += x; }); } else if (v && typeof v === 'object') verser(a[k] ||= {}, v); else a[k] = k === 'haut' ? Math.max(a[k] ?? v, v) : k === 'bas' ? Math.min(a[k] ?? v, v) : (a[k] || 0) + v; return a; }
const somme = l => l.reduce((a, j) => verser(a, D.jours[j] || {}), {});
const mini = p => '../' + p.image.replace(/\/img\/(\w+)\.jpg$/, '/img/mini/$1.webp'), idDe = p => p.lien.replace(/\/$/, ''), leJeu = id => projets.find(p => idDe(p) === id);
const clos = g => (g.fins || 0) + (g.abandons || 0), parVisite = g => g.premieres ? g.suivies / g.premieres : 0;

/* ── Petits outils d'affichage ── */
function dire(e, texte) { e.tabIndex = 0; e.setAttribute('role', 'img'); e.setAttribute('aria-label', texte); const voir = () => { const r = e.getBoundingClientRect(), i = e.querySelector('i'); bulle.textContent = texte; bulle.hidden = false; const w = bulle.offsetWidth / 2 + 6; bulle.style.left = Math.min(document.documentElement.clientWidth - w, Math.max(w, r.x + r.width / 2)) + 'px'; bulle.style.top = Math.max(44, i ? i.getBoundingClientRect().top : r.top) + 'px'; }; e.onpointerenter = e.onfocus = voir; e.onpointerleave = e.onblur = () => { bulle.hidden = true; }; return e; }
addEventListener('scroll', () => { bulle.hidden = true; }, { passive: true });
const fiche = (titre, dit, classe, ...d) => E('section', classe, E('h2', '', titre), dit && E('p', 'dit', dit), ...d), rien = () => E('p', 'rien', 'Pas encore assez de parties.');
function colonnes(L, noms) { // [nom, valeur(s), texte]
  const max = Math.max(1, ...L.map(l => [l[1]].flat().reduce((a, b) => a + b, 0))), g = E('div', 'colonnes');
  for (const [, v, t] of L) { const c = E('div', 'col'); [v].flat().map((x, i) => [x, i]).filter(x => x[0]).reverse().forEach(([x, i]) => { const b = E('i', i ? 'b' : ''); b.style.height = `max(3px, ${98 * x / max}%)`; c.append(b); }); g.append(dire(c, t)); }
  const d = E('div', ''); if (noms) d.append(E('p', 'legende', ...noms.map((n, i) => { const k = E('i'); k.style.setProperty('--k', i ? CORAIL : BLEU); return E('span', '', k, n); })));
  d.append(g, L.length < 8 ? E('div', 'axe serre', ...L.map(l => E('span', '', l[0]))) : E('div', 'axe', E('span', '', L[0][0]), L.length > 8 ? E('span', '', L[L.length >> 1][0]) : '', E('span', '', L.at(-1)[0]))); return d;
}
function lignes(L, n = 8) { L = L.filter(l => l[1]).sort((a, b) => b[1] - a[1]); if (!L.length) return rien(); const t = L.reduce((a, l) => a + l[1], 0), max = L[0][1], d = E('div'); if (L.length > n) L = [...L.slice(0, n - 1), ['Autres', L.slice(n - 1).reduce((a, l) => a + l[1], 0)]]; for (const [nom, v] of L) { const b = E('i', 'barre'); b.style.width = 100 * v / Math.max(max, v) + '%'; const x = E('div', 'ligne', E('span', '', nom), E('div', '', b), E('b', '', pc(v, t))); x.title = `${nom} : ${nf(v)}`; d.append(x); } return d; }
const objet = o => Object.entries(o || {}), nomme = (o, N) => objet(o).filter(([k]) => N[k]).map(([k, v]) => [N[k], v]);
const cases = L => { const K = ['#ffd1a8', '#a9dff0', '#f7bcd3', '#bfe8b8']; return E('div', 'marelle', ...L.map(([v, t, p], i) => { const c = E('div', 'case', E('b', '', v), E('span', '', t), p ? E('small', '', p) : ''); c.style.setProperty('--k', K[i % 4]); return c; })); };
const pilules = (L, actif, faire, classe = '') => E('nav', classe, ...L.map(([k, t]) => { const b = E('button', 'pilule', t); b.type = 'button'; b.setAttribute('aria-pressed', k === actif); b.onclick = () => faire(k); return b; }));
function table(tetes, L) { const t = E('table', '', E('tr', '', ...tetes.map(x => E('th', '', x))), ...L.map(l => E('tr', '', ...l.map(x => E('td', '', x))))); return E('div', 'defile', t); }

/* ── Scores, dans l'unité du jeu ── */
const score = (id, v) => { const u = JEUX[id]?.unite || 'points'; return v == null || Number.isNaN(v) ? '–' : u === 'temps' ? duree(v) : `${v >= 100 ? nf(v) : un(v)} ${v < 2 ? u.replace(/s$/, '') : u}`; }, record = (id, g) => JEUX[id]?.mieux === 'bas' ? g.bas : g.haut;

/* ── Morceaux de page ── */
function evolution(L, id, titre = 'Jour après jour') {
  const v = j => { const J = D.jours[j]?.jeux || {}; return id ? J[id]?.parties || 0 : projets.reduce((a, p) => a + (J[idDe(p)]?.parties || 0), 0); };
  let C = L.map(j => [date(j), v(j), `${date(j, { weekday: 'long', day: 'numeric', month: 'long' })} : ${s(v(j), 'partie')}`]);
  if (L.length > 70) { C = []; for (let i = 0; i < L.length; i += 7) { const n = L.slice(i, i + 7).reduce((a, j) => a + v(j), 0); C.push([date(L[i]), n, `Semaine du ${date(L[i])} : ${s(n, 'partie')}`]); } titre = 'Semaine après semaine'; }
  return L.length > 1 && C.some(c => c[1]) ? fiche(titre, 'Le nombre de parties lancées.', 'large', colonnes(C)) : '';
}
const heures = h => colonnes(h.map((n, i) => [i + ' h', n, `De ${i} h à ${i + 1} h : ${s(n, 'partie')}`]));
const TR = [['0–10 s', 'moins de 10 s'], ['–30 s', '10 à 30 s'], ['–1 min', '30 s à 1 min'], ['–2 min', '1 à 2 min'], ['–5 min', '2 à 5 min'], ['et plus', 'plus de 5 min']];
const longueurs = g => { const f = g.tFins || Array(6).fill(0), a = g.tAbandons || Array(6).fill(0); return colonnes(TR.map(([c, t], i) => [c, [f[i], a[i]], `${t} : ${s(f[i], 'terminée')}, ${s(a[i], 'abandonnée')}`]), ['Terminées', 'Abandonnées']); };
function parcours(g) {
  const L = [['ouvrent un jeu', g.ouvertures], ['attendent la fin du chargement', g.pretes], ['lancent une partie', g.premieres], ['en relancent une', g.rejouees]]; if (!g.ouvertures) return rien();
  return E('div', 'etapes', ...L.map(([t, v]) => { const b = E('i', 'barre'); b.style.width = Math.min(100, 100 * (v || 0) / g.ouvertures) + '%'; return E('div', 'etape', E('b', '', pc(v || 0, g.ouvertures)), E('div', '', t, b)); }));
}
function semaine(L) {
  const M = Array.from({ length: 7 }, () => Array(24).fill(0)), N = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'], P = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']; for (const j of L) for (const g of Object.values(D.jours[j]?.jeux || {})) g.heures?.forEach((n, h) => { M[(new Date(j).getUTCDay() + 6) % 7][h] += n; });
  const max = Math.max(1, ...M.flat()), d = E('div', 'chaud'); M.forEach((l, i) => { d.append(E('span', '', N[i])); l.forEach((n, h) => { const c = E('i'); c.style.background = n ? `color-mix(in oklab, ${BLEU} ${Math.round(14 + 86 * n / max)}%, #fff)` : '#eff5f5'; d.append(dire(c, `${P[i]}, ${h} h : ${s(n, 'partie')}`)); }); });
  d.append(E('span'), ...[0, 6, 12, 18].map(h => E('span', 'h', h + ' h'))); return d;
}
const appareils = A => table(['', 'Chargement', 'Images par seconde', 'Parties qui rament'], [['tactile', 'Téléphone, tablette'], ['ordinateur', 'Ordinateur']].filter(([k]) => A?.[k]).map(([k, t]) => { const a = A[k]; return [t, a.attentes ? un(a.attente / a.attentes) + ' s' : '–', a.mesurees ? nf(a.ips / a.mesurees) : '–', pc(a.rament || 0, a.mesurees)]; }));

function retenir(R, T) {
  const L = projets.map(p => ({ p, g: R[idDe(p)] || {} })), idees = [], ajoute = (titre, valeur, x) => { const i = E('img'); i.src = mini(x.p); i.alt = ''; i.loading = 'lazy'; const b = E('button', 'idee', i, E('div', '', E('span', '', titre), E('b', '', x.p.titre), E('span', '', valeur))); b.type = 'button'; b.style.setProperty('--c', x.p.couleur); b.onclick = () => { location.hash = idDe(x.p); }; idees.push(b); };
  const haut = (f, min) => L.filter(min).sort((a, b) => f(b) - f(a))[0]; let x;
  if (x = haut(l => l.g.parties, l => l.g.parties >= 5)) ajoute('Le plus joué', s(x.g.parties, 'partie'), x);
  if (x = haut(l => parVisite(l.g), l => l.g.premieres >= 5)) ajoute('Celui qu\'on relance', `${un(parVisite(x.g))} parties d'affilée`, x);
  if (x = haut(l => l.g.duree / clos(l.g), l => clos(l.g) >= 5)) ajoute('Les plus longues parties', duree(x.g.duree / clos(x.g)) + ' en moyenne', x);
  if (x = haut(l => l.g.fins / clos(l.g), l => l.g.fins >= 5 && idDe(l.p) !== 'patatras')) ajoute('Le plus souvent fini', pc(x.g.fins, clos(x.g)) + ' des parties', x);
  const H = Array(24).fill(0); for (const { g } of L) g.heures?.forEach((n, i) => { H[i] += n; }); const m = H.indexOf(Math.max(...H));
  if (T.parties >= 20) { const r = E('div', 'rond'); r.innerHTML = '<svg viewBox="0 0 40 40" fill="none" stroke="#15323a" stroke-width="4" stroke-linecap="round"><circle cx="20" cy="20" r="16"/><path d="M20 11v9l6 4"/></svg>'; idees.push(E('div', 'idee', r, E('div', '', E('span', '', 'L\'heure de la récré'), E('b', '', `${m} h`), E('span', '', 'on y joue le plus')))); }
  return idees.length ? fiche('À retenir', '', 'large', E('div', 'idees', ...idees)) : '';
}
const TRIS = { parties: ['Les plus joués', g => g.parties || 0, g => s(g.parties, 'partie')], duree: ['Temps joué', g => g.duree || 0, g => duree(g.duree)], relance: ['Les plus relancés', g => g.premieres >= 3 ? parVisite(g) : 0, g => un(parVisite(g)) + ' de suite'], fini: ['Les plus finis', g => clos(g) >= 3 ? (g.fins || 0) / clos(g) : 0, g => pc(g.fins || 0, clos(g))] };
function palmares(R) {
  const [, f, dit] = TRIS[tri], L = projets.map(p => [p, R[idDe(p)] || {}]).filter(([, g]) => f(g) > 0).sort((a, b) => f(b[1]) - f(a[1])), max = L.length ? f(L[0][1]) : 1;
  return fiche('Le palmarès', 'Touche un jeu pour voir tous ses chiffres.', 'large', pilules(Object.entries(TRIS).map(([k, t]) => [k, t[0]]), tri, k => { tri = k; const y = scrollY; montrer(); scrollTo(0, y); }), L.length ? E('ol', 'rangs', ...L.map(([p, g], i) => { const im = E('img'), b = E('i', 'barre'); im.src = mini(p); im.alt = ''; im.loading = 'lazy'; b.style.width = 100 * f(g) / max + '%'; const r = E('button', 'rang', E('em', '', String(i + 1)), im, E('span', '', p.titre), b, E('b', '', dit(g))); r.type = 'button'; r.onclick = () => { location.hash = idDe(p); }; return E('li', '', r); })) : rien());
}
function coulisses() {
  let moi = null; try { moi = localStorage.getItem('recre:moi'); } catch { /* stockage indisponible */ }
  const b = E('button', 'pilule action', moi ? 'Compter à nouveau cet appareil' : 'Ne pas compter cet appareil'); b.type = 'button'; b.onclick = () => { try { moi ? localStorage.removeItem('recre:moi') : localStorage.setItem('recre:moi', '1'); } catch { /* stockage indisponible */ } const y = scrollY; montrer(); scrollTo(0, y); };
  const lien = (t, h) => { const a = E('a', '', t); a.href = h; return a; };
  return fiche('Comment on compte', '', 'large', E('div', '',
    E('p', '', 'Personne n\'est reconnu : ni compte, ni cookie, ni identifiant, ni adresse IP enregistrée. Deux visites de la même personne sont juste deux visites.'),
    E('h3', '', 'Ce qui est noté'), E('ul', 'clair', E('li', '', 'le jeu ouvert, puis le début et la fin de chaque partie, avec sa durée, son score et les réglages choisis'), E('li', '', 'le temps de chargement et la fluidité, pour repérer les jeux à améliorer'), E('li', '', 'à l\'arrivée sur le site : le pays, le type d\'appareil et de navigateur, et la famille du site d\'où l\'on vient')),
    E('p', '', 'Cloudflare, qui héberge ce compteur, mesure aussi le nombre de visites, sans cookie.'),
    E('h3', '', 'Tout est ouvert'), E('p', '', 'Ces chiffres sont à tout le monde : ', lien('les données complètes', SERVEUR + '/stats?jours=3660'), ' et ', lien('le code du site', 'https://github.com/alexdreano/la-recre'), '. Les bloqueurs de publicité peuvent empêcher de compter certaines parties, et les heures sont celles de Paris.'),
    moi ? E('p', 'dit', 'Cet appareil n\'est pas compté.') : '', b));
}

/* ── Les deux vues ── */
function general(L) {
  const S = somme(L), R = S.jeux || {}, T = projets.reduce((a, p) => verser(a, R[idDe(p)] || {}), {}), av = jours && L.length === jours && D.debut <= moins(L[0], jours) ? somme(L.map(j => moins(j, jours))) : null, TA = av && projets.reduce((a, p) => verser(a, av.jeux?.[idDe(p)] || {}), {});
  const ecart = (a, b) => { if (!b || b < 10) return ''; const x = Math.round(100 * (a - b) / b); return x ? `${x > 0 ? '+' : '−'}${Math.abs(x)} % par rapport à avant` : 'comme avant'; };
  const region = new Intl.DisplayNames('fr', { type: 'region' }), pays = c => { try { return /^[A-Z]{2}$/.test(c) && c !== 'XX' ? region.of(c) : 'Inconnu'; } catch { return 'Inconnu'; } };
  return [cases([[nf(T.parties || 0), T.parties > 1 ? 'parties jouées' : 'partie jouée', ecart(T.parties, TA?.parties)], [duree(T.duree || 0), 'de jeu', ecart(T.duree, TA?.duree)], [nf(S.visites || 0), S.visites > 1 ? 'visites' : 'visite', ecart(S.visites, av?.visites)], [clos(T) ? duree(T.duree / clos(T)) : '–', 'par partie', clos(T) ? pc(T.fins || 0, clos(T)) + ' vont au bout' : '']]),
    retenir(R, T), palmares(R), evolution(L),
    fiche('L\'heure de la récré', 'Plus c\'est foncé, plus on joue.', 'large', T.parties ? semaine(L) : rien()),
    fiche('De la porte au jeu', 'Sur 100 jeux ouverts, combien…', '', parcours(T)), fiche('Combien de temps ça dure', 'Les parties, de la plus courte à la plus longue.', '', clos(T) ? longueurs(T) : rien()),
    fiche('Les pays', 'D\'où l\'on vient jouer.', 'tiers', lignes(objet(S.pays).map(([c, n]) => [pays(c), n]))), fiche('Le chemin', 'Comment on arrive ici.', 'tiers', lignes(objet(S.sources))), fiche('Les écrans', 'Sur quoi on joue.', 'tiers', lignes(nomme(S.ecrans, { debout: 'Téléphone debout', couche: 'Téléphone couché', ordinateur: 'Ordinateur' })), E('h3', '', 'Appareils'), lignes(objet(S.systemes), 6)),
    fiche('Est-ce que ça marche bien ?', 'Une partie rame en dessous de 28 images par seconde ; 60 est parfait.', 'deux', S.appareils ? appareils(S.appareils) : rien()), fiche('Les navigateurs', '', 'tiers', lignes(objet(S.navigateurs), 6)),
    fiche('Tout, jeu par jeu', '', 'large', (() => { const d = E('details', '', E('summary', '', 'Ouvrir le grand tableau'), table(['Jeu', 'Parties', 'Temps joué', 'Durée moyenne', 'Terminées', 'De suite', 'Ouvertures', 'Partis sans jouer', 'Chargement', 'Images / s', 'Rament', 'Erreurs'], projets.map(p => [p, R[idDe(p)] || {}]).sort((a, b) => (b[1].parties || 0) - (a[1].parties || 0)).map(([p, g]) => [p.titre, nf(g.parties || 0), duree(g.duree || 0), clos(g) ? duree(g.duree / clos(g)) : '–', pc(g.fins || 0, clos(g)), g.premieres ? un(parVisite(g)) : '–', nf(g.ouvertures || 0), pc(Math.max(0, (g.ouvertures || 0) - (g.premieres || 0)), g.ouvertures), g.attentes ? un(g.attente / g.attentes) + ' s' : '–', g.mesurees ? nf(g.ips / g.mesurees) : '–', pc(g.rament || 0, g.mesurees), nf(g.erreurs || 0)]))); d.open = general.ouvert; d.ontoggle = () => { general.ouvert = d.open; }; return d; })()), coulisses()];
}
function detail(p, L) {
  const id = idDe(p), g = somme(L).jeux?.[id] || {}, im = E('img'), j = E('a', 'jouer', 'Jouer'), t = E('div', 'tete', im, E('div', '', E('h2', '', p.titre), E('p', '', p.texte), j)), retour = E('button', 'pilule tous', '← Tous les jeux'); im.src = mini(p); im.alt = ''; j.href = '../' + p.lien; t.style.setProperty('--c', p.couleur); retour.type = 'button'; retour.style.justifySelf = 'start'; retour.onclick = () => { location.hash = ''; };
  const groupes = Object.entries(JEUX[id]?.choix || {}).map(([titre, N]) => { const o = {}; for (const [c, x] of objet(g.choix)) for (const m of c.split(', ')) if (N[m]) verser(o[m] ||= {}, x); return [titre, N, o]; }).filter(x => objet(x[2]).length);
  return [retour, t, cases([[nf(g.parties || 0), g.parties > 1 ? 'parties jouées' : 'partie jouée', duree(g.duree || 0) + ' de jeu'], [clos(g) ? duree(g.duree / clos(g)) : '–', 'par partie', id !== 'patatras' && clos(g) ? pc(g.fins || 0, clos(g)) + ' vont au bout' : ''], [g.scores ? score(id, g.score / g.scores) : '–', 'en moyenne', g.jugees ? pc(g.gagnees || 0, g.jugees) + ' de victoires' : ''], [score(id, record(id, g)), 'le record', 'tous joueurs confondus']]),
    evolution(L, id), fiche('De la porte au jeu', 'Sur 100 ouvertures, combien…', '', parcours(g)), fiche('Combien de temps ça dure', id === 'patatras' ? 'Ici, on s\'arrête quand on veut.' : 'Parties terminées et abandonnées.', '', clos(g) ? longueurs(g) : rien()),
    ...groupes.map(([titre, N, o]) => fiche(titre, 'La part des parties.', groupes.length > 1 ? '' : 'large', lignes(objet(o).map(([k, x]) => [N[k], x.parties]), 12), titre === 'Personnages' ? '' : table(['', 'Parties', 'Durée', 'Terminées', 'Score moyen'], objet(o).filter(x => x[1].parties).sort((a, b) => b[1].parties - a[1].parties).slice(0, 12).map(([k, x]) => [N[k], nf(x.parties), clos(x) ? duree(x.duree / clos(x)) : '–', pc(x.fins || 0, clos(x)), x.scores ? score(id, x.score / x.scores) : '–'])))),
    fiche('L\'heure de la récré', 'Le nombre de parties, heure par heure.', '', g.heures ? heures(g.heures) : rien()), fiche('Est-ce que ça marche bien ?', 'Ce jeu, tous appareils confondus.', '', table(['Chargement', 'Images par seconde', 'Rament', 'Erreurs'], [[g.attentes ? un(g.attente / g.attentes) + ' s' : '–', g.mesurees ? nf(g.ips / g.mesurees) : '–', pc(g.rament || 0, g.mesurees), nf(g.erreurs || 0)]])), coulisses()];
}
function montrer() {
  if (!D) return; const age = Math.round((Date.parse(D.aujourdhui) - Date.parse(D.debut)) / 864e5) + 1, n = Math.min(jours || age, age), // jamais de jours d'avant le premier comptage
     L = Array.from({ length: n }, (_, i) => moins(D.aujourdhui, n - 1 - i)), id = decodeURIComponent(location.hash.slice(1)), p = leJeu(id), vue = id + jours + tri;
  tout.classList.toggle('calme', vue === dejaVu); dejaVu = vue; bulle.hidden = true;
  $('#periodes').replaceChildren(...pilules(PERIODES, jours, k => { jours = k; montrer(); }).children); document.title = (p ? p.titre + ' en chiffres' : 'Les chiffres') + ' · La Récré';
  $('#intro').textContent = `Tout ce qui se joue ici, ouvert à tous. Compté depuis le ${date(D.debut, { day: 'numeric', month: 'long', year: 'numeric' })}, à jour à ${new Date(D.maj * 1000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.`;
  tout.replaceChildren(...(p ? detail(p, L) : general(L)).filter(Boolean));
}
async function charger() {
  try { const [d, l] = await Promise.all([lireChiffres('/stats?jours=3660'), projets.length ? projets : fetch('../projets.json', { cache: 'no-cache' }).then(r => r.json())]); projets = l.filter(p => p.type === 'jeu' && !p.bientot); if (D && d.maj === D.maj) return; D = d; const f = document.activeElement, y = scrollY; if (tout.contains(f) && f !== document.body) return; montrer(); scrollTo(0, y); }
  catch (e) { console.error(e); if (!D) { const b = E('button', 'pilule', 'Réessayer'); b.onclick = charger; tout.replaceChildren(E('p', 'note', 'Les chiffres font la sieste. ', b)); } }
}
addEventListener('hashchange', () => { montrer(); $('.tete, .marelle')?.scrollIntoView({ block: 'start' }); });
setInterval(() => { if (!document.hidden) charger(); }, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) charger(); });
charger();
