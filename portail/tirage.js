// Le tirage au sort : les jeux défilent, ralentissent, et l'un d'eux gagne. Sa fiche s'ouvre alors, avec le choix de jouer ou de relancer.
// Sur la table de cubes, c'est le dé qui s'en charge (cubes.js) ; les deux tirent avec la même fonction.
import { $, E, mini, calme } from './liste.js';
import { idDe } from './carnet.js';
let dernier = null;
export function tirer(P) { // vraiment au hasard : chaque jeu a la même chance, sauf celui qui vient de sortir
  const L = P.length > 1 ? P.filter(p => p !== dernier) : P, max = Math.floor(2 ** 32 / L.length) * L.length, t = new Uint32Array(1); do crypto.getRandomValues(t); while (t[0] >= max); return dernier = L[t[0] % L.length];
}
const muet = () => { try { return localStorage.getItem('recre:muet') === '1'; } catch { return false; } };
export function creerTirage(o) { // o.P est relu à chaque tirage : sans réseau, l'application n'y laisse que les jeux téléchargés
  const { racine, fiche } = o;
  const d = E('dialog'); d.id = 'tirage'; d.setAttribute('aria-label', 'Tirage au sort'); d.innerHTML = '<p class="t-dit" role="status">Et le jeu est…</p><div class="t-piste"><ul class="t-ruban"></ul></div><button type="button" class="bouton clair t-stop">Annuler</button>'; document.body.append(d);
  const ruban = $('.t-ruban', d); let anim = null, son = null, jeton = 0;
  const note = (f, v = .1, l = .14, dans = 0) => { if (muet()) return; try { son ||= new AudioContext(); const t = son.currentTime + dans, o = son.createOscillator(), g = son.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + l); o.connect(g).connect(son.destination); o.start(t); o.stop(t + l + .02); } catch { /* pas de son */ } };
  function confettis() { if (calme) return; const C = ['#dd4b3a', '#2f7fb5', '#2f9468', '#d2487f', '#ffc24a', '#7a57c4']; for (let i = 0; i < 46; i++) { const c = E('i', 't-conf'), a = Math.random() * 6.283, r = 130 + Math.random() * 330; c.style.background = C[i % 6]; d.append(c); c.animate([{ transform: 'translate(-50%,-50%) scale(.4)' }, { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r * .7 - 90}px) rotate(${Math.random() * 500}deg)`, offset: .45, easing: 'ease-in' }, { transform: `translate(${Math.cos(a) * r * 1.15}px, ${Math.sin(a) * r * .7 + 330}px) rotate(${Math.random() * 1100}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => c.remove(); } }
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  async function lancer() {
    const P = o.P; if (d.open || !P.length) return; const p = tirer(P), moi = ++jeton, suite = () => fiche.ouvrir(p, { relancer: lancer }); if (calme) return suite();
    const n = 34, L = []; let sac = []; for (let i = 0; i < n + 4; i++) { if (!sac.length) sac = [...P].sort(() => Math.random() - .5); let q = sac.pop(); if (q === L.at(-1)) q = sac.pop() || q; L.push(q); } L[n] = p; if (L[n - 1] === p) L[n - 1] = P.find(q => q !== p) || p; if (L[n + 1] === p) L[n + 1] = P.find(q => q !== p) || p;
    ruban.replaceChildren(...L.map(q => { const im = E('img'), l = E('li', '', im, E('b', '', q.titre)); im.src = mini(q, racine); im.alt = ''; l.style.setProperty('--c', q.couleur); return l; })); d.classList.remove('gagne'); d.showModal(); $('.t-dit', d).textContent = 'Et le jeu est…'; $('.t-stop', d).blur();
    await Promise.all([...ruban.querySelectorAll('img')].slice(0, 5).map(i => i.decode?.().catch(() => { }))); if (moi !== jeton) return; const pas = ruban.children[1].offsetLeft - ruban.children[0].offsetLeft, but = -(n * pas + (Math.random() - .5) * pas * .5);
    anim = ruban.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${but}px)` }], { duration: 3300, easing: 'cubic-bezier(.16,.62,.12,1)', fill: 'forwards' }); let av = 0;
    const toc = () => { if (moi !== jeton || !anim) return; const x = -new DOMMatrixReadOnly(getComputedStyle(ruban).transform).m41, i = Math.round(x / pas); if (i !== av) { av = i; note([523, 587, 659, 784, 880][i % 5], .05, .09); } if (anim.playState === 'running') requestAnimationFrame(toc); }; toc();
    try { await anim.finished; } catch { return; } if (moi !== jeton) return; ruban.animate([{ transform: `translateX(${but}px)` }, { transform: `translateX(${-n * pas}px)` }], { duration: 240, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'forwards' });
    ruban.children[n].classList.add('elu'); d.classList.add('gagne'); $('.t-dit', d).textContent = p.titre + ' !'; [523, 659, 784, 1047].forEach((f, i) => note(f, .11, .5, i * .08)); confettis(); await attendre(1050); if (moi !== jeton) return;
    fiche.ouvrir(p, { relancer: lancer, depuis: ruban.children[n].querySelector('img'), avant: () => d.close() });
  }
  const arreter = () => { jeton++; anim?.cancel(); anim = null; if (d.open) d.close(); }; $('.t-stop', d).onclick = arreter; d.addEventListener('cancel', e => { e.preventDefault(); arreter(); });
  document.addEventListener('click', e => { const b = e.target.closest?.('.tirer'); if (b) { e.preventDefault(); lancer(); } }); return { lancer };
}
