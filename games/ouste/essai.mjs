// node games/ouste/essai.mjs [parties] : des robots jouent toute l'aventure, pour régler la difficulté et la durée. « détail » montre chaque étape.
import { HEROS, GESTES, RONCHONS, POUVOIRS, BESOINS, ETATS } from './regles.js';
import { OBJETS, prix } from './equipement.js';
import { PLAN, CHAPITRES, partieNeuve, combattre, gagner, franchir, rejoindre, apprendre, proposer, butin, rayon, porter, coutLecon, COMBATS } from './aventure.js';
const N = +process.argv[2] || 150, detail = process.argv.includes('détail'); let erreurs = 0; const verifie = (ok, t) => { if (!ok) { erreurs++; console.log('✗', t); } };
// contrôles : tout ce qui est cité existe
for (const g in GESTES) { const G = GESTES[g]; verifie(G.scene && G.nom && G.dit, 'geste ' + g); for (const k in { ...G.met, ...G.apres }) verifie(ETATS[k], `état ${k} de ${g}`); } for (const h in POUVOIRS) { verifie(POUVOIRS[h].length === 8, h); for (const g of [...POUVOIRS[h], HEROS[h].base, HEROS[h].ultime]) verifie(GESTES[g], g); } for (const e of PLAN) { for (const q of e.qui || []) verifie(RONCHONS[q], q); for (const [q] of [...e.avant || [], ...e.apres || []]) verifie(HEROS[q] || RONCHONS[q], q); } for (const c of CHAPITRES) verifie(c.etapes.length === 10, c.nom);
const equiper = P => { for (const id in P.heros) for (const g of ['outil', 'tenue', 'bonheur']) { const q = P.heros[id], L = P.sac.filter(o => OBJETS[o].genre === g && (!OBJETS[o].pour || OBJETS[o].pour === id)).sort((a, b) => OBJETS[b].rang - OBJETS[a].rang); if (L[0] && (OBJETS[q[g]]?.rang ?? -1) < OBJETS[L[0]].rang && (P.equipe.includes(id) || g === 'outil')) porter(P, id, L[0]); } };
// adresse : chance de réussir l'anneau ; tete : chance de choisir le bon geste, la bonne équipe
function jouer(adresse, tete, S, durete = 1) {
  const P = partieNeuve(durete), an = () => Math.random() < adresse ? (Math.random() < .55 ? 2 : 1) : 0; let temps = 0;
  for (const e of PLAN) {
    const s = S[e.c * 10 + e.n]; if (e.arrive) rejoindre(P, e.arrive); temps += 9 + ((e.avant?.length || 0) + (e.apres?.length || 0)) * 3.5; const lecon = id => { const L = proposer(P, id); if (L.length) apprendre(P, id, L[Math.random() * L.length | 0]); temps += 9; };
    if (e.combat) {
      if (Object.keys(P.heros).length > 3 && Math.random() < tete) { const v = {}; for (const q of e.qui) for (const b of RONCHONS[q].besoins || [RONCHONS[q].besoin]) v[BESOINS[b]] = (v[BESOINS[b]] || 0) + 1; P.equipe = Object.keys(P.heros).map(id => [(v[HEROS[id].genre] || 0) + (id === 'biscotte' ? .8 : 0) + (id === 'mousse' ? .4 : 0), id]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]); } equiper(P);
      for (let essais = 1; ; essais++) {
        const C = combattre(P, e), ult = new Set(); let t = 0, sec = 9;
        while (!C.fini && t++ < 400) { const a = C.suivant(), { passe } = C.debut(a); if (passe) { sec += 1.2; continue; } if (C.fini) break; if (a.heros) { let q = Math.random() < tete ? C.conseil(a) : { g: C.gestes(a).filter(g => C.peut(a, g)).sort(() => Math.random() - .5)[0], cible: C.grognons[Math.random() * C.grognons.length | 0] }; if (GESTES[q.g].ultime) { ult.add(a.id); s.ult++; } const p = C.lancer(a, q.g, q.cible); for (let i = 0; i < p.n && !C.fini; i++) C.coup(p, i, an()); sec += 5.4 + p.n * .5; s.heros++; } else { const p = C.preparer(a); if (!p.n) { C.manie(p); sec += 2.6; } else { for (let i = 0; i < p.n && !C.fini; i++) C.subir(p, an(), i); if (C.changer(a)) sec += 1.4; sec += 3.6 + p.n * .5; } } }
        verifie(t < 400, `combat sans fin : ${e.nom}`); temps += sec; s.sec += sec; s.tours += t; s.n++; for (const h of C.E) P.heros[h.id].ult = h.ult; if (C.fini === 'gagne') { if (essais === 1) s.net++; s.reste += C.E.reduce((x, h) => x + h.pv / h.max, 0) / C.E.length; break; } P.suite++; if (essais > 12) { S.bloque = (S.bloque || 0) + 1; return null; }
      }
      const r = gagner(P, e); r.eleves.forEach(lecon); if (e.butin || e.genre === 'chef') { const L = butin(P, e.c); if (L.length) P.sac.push(L[Math.random() * L.length | 0]); temps += 9; }
    } else if (e.genre === 'coffre') { const L = butin(P, e.c); P.sac.push(L[0]); temps += 6; } else if (e.genre === 'choix') { if (Math.random() < .5) lecon(P.equipe[Math.random() * P.equipe.length | 0]); else { const L = butin(P, e.c, e.options.find(o => o[2].objet)[2].objet); if (L[0]) P.sac.push(L[0]); } }
    else { temps += 45; for (; ;) { const L = rayon(P, e.c).filter(o => o !== 'lecon' && prix(o) <= P.noix).sort((a, b) => (OBJETS[b].genre === 'outil' && P.equipe.includes(OBJETS[b].pour)) - (OBJETS[a].genre === 'outil' && P.equipe.includes(OBJETS[a].pour))); if (!L.length) { if (P.noix >= coutLecon(e.c)) { P.noix -= coutLecon(e.c); lecon(P.equipe[0]); } break; } P.noix -= prix(L[0]); P.sac.push(L[0]); } }
    s.niv += P.niveau; franchir(P, e);
  }
  return { temps, P };
}
for (const [nom, a, t, d] of [['débutant', .3, .45, 1], ['enfant à l’aise', .55, .75, 1], ['habile', .85, 1, 1], ['débutant, tranquille', .3, .45, 0], ['habile, corsé', .85, 1, 2]]) {
  const S = PLAN.map(() => ({ n: 0, net: 0, sec: 0, tours: 0, niv: 0, heros: 0, ult: 0, reste: 0 })), R = []; for (let i = 0; i < N; i++) { const r = jouer(a, t, S, d); if (r) R.push(r); } const moy = f => R.reduce((s, r) => s + f(r), 0) / (R.length || 1), C = PLAN.filter(e => e.combat);
  console.log(`\n${nom} : ${(moy(r => r.temps) / 60).toFixed(0)} min, niveau final ${moy(r => r.P.niveau).toFixed(1)}, ${S.bloque || 0} bloqués sur ${N}`); for (let c = 0; c < 5; c++) { const L = PLAN.map((e, i) => [e, S[i]]).filter(([e]) => e.c === c && e.combat); console.log('  ' + CHAPITRES[c].id.padEnd(8), 'du premier coup :', L.map(([, s]) => String(Math.round(s.net * 100 / N)).padStart(3)).join(' '), ' | secondes :', L.map(([, s]) => String(Math.round(s.sec / s.n)).padStart(3)).join(' ')); if (detail) console.log('           niveau', L.map(([, s]) => (s.niv / N).toFixed(1)).join(' '), '| sourire restant', L.map(([, s]) => (s.reste / N).toFixed(2)).join(' '), '| ultimes', L.map(([, s]) => (s.ult / s.n).toFixed(1)).join(' ')); }
}
console.log(erreurs ? `\n✗ ${erreurs} erreurs` : `\n✓ ${COMBATS} combats, tout se finit`); process.exitCode = erreurs ? 1 : 0;
