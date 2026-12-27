// Le ballon de la cour : on tape dedans, il rebondit sur les cartes et fait chanter les cases de la marelle.
const ballon = document.querySelector('#ballon'), peau = ballon.querySelector('.peau'), cases = [...document.querySelectorAll('.marelle i')];
const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66], calme = matchMedia('(prefers-reduced-motion: reduce)');
let x = 0, y = 0, vx = 0, vy = 0, r = 30, angle = 0, avant = 0, anim = 0, audio = null, murs = [], sol = [], bouge = false;

const muet = () => { try { return localStorage.getItem('recre:muet') === '1'; } catch { return false; } };
function son(f, vol = .16, duree = .5) {
  if (!audio || muet()) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + duree);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + duree);
}
// Les navigateurs n'autorisent le son qu'après un clic ou une touche.
function reveiller() { try { audio ??= new AudioContext(); audio.resume(); } catch { /* sans son */ } }

function sauter(e, classe) { if (e.classList.contains(classe)) return false; e.classList.add(classe); setTimeout(() => e.classList.remove(classe), 420); return true; }
function chanter(i) { if (sauter(cases[i], 'saute')) son(NOTES[i % NOTES.length]); }
cases.forEach((c, i) => c.addEventListener('pointerdown', () => { reveiller(); chanter(i); }));

const boite = e => { const b = e.getBoundingClientRect(); return { e, g: b.left + scrollX, d: b.right + scrollX, h: b.top + scrollY, b: b.bottom + scrollY }; };
function mesurer() { murs = [...document.querySelectorAll('.carte')].map(boite); sol = cases.map(boite); r = ballon.offsetWidth / 2; }
function poser() { ballon.style.transform = `translate(${x - r}px, ${y - r}px)`; peau.style.transform = `rotate(${angle}rad)`; }
function placer() { // à droite de la marelle, là où il reste de la place
  mesurer(); const ligne = innerWidth < 700 ? sol[1] : sol.at(-1);
  x = Math.min(ligne.d + r * 2.4, document.documentElement.clientWidth - r - 8); y = (ligne.h + ligne.b) / 2; vx = vy = 0; poser();
}

function pas(t) {
  const dt = Math.min(.032, (t - avant) / 1000 || .016), L = document.documentElement.clientWidth, H = document.documentElement.scrollHeight; avant = t;
  for (let k = 0; k < 3; k++) {
    x += vx * dt / 3; y += vy * dt / 3;
    if (x < r) { x = r; vx = Math.abs(vx) * .85; } if (x > L - r) { x = L - r; vx = -Math.abs(vx) * .85; }
    if (y < r) { y = r; vy = Math.abs(vy) * .85; } if (y > H - r) { y = H - r; vy = -Math.abs(vy) * .85; }
    for (const m of murs) {
      const px = Math.max(m.g, Math.min(x, m.d)), py = Math.max(m.h, Math.min(y, m.b)), dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
      if (d >= r || !d) continue;
      const nx = dx / d, ny = dy / d, v = vx * nx + vy * ny; x = px + nx * r; y = py + ny * r;
      if (v < 0) { vx -= 1.85 * v * nx; vy -= 1.85 * v * ny; if (v < -60 && sauter(m.e, 'touchee')) son(150, .22, .18); }
    }
  }
  sol.forEach((c, i) => { const dedans = x > c.g && x < c.d && y > c.h && y < c.b; if (dedans && !c.sur) chanter(i); c.sur = dedans; });
  const f = Math.exp(-dt * .75); vx *= f; vy *= f; angle += (vx || vy) * dt / r * .7; poser();
  if (Math.hypot(vx, vy) > 14) anim = requestAnimationFrame(pas); else anim = 0;
}
function taper(e) {
  reveiller(); mesurer(); bouge = true; son(210, .25, .16);
  // Au clavier, pas de point de contact : le ballon part vers la marelle.
  let dx = -1, dy = (Math.random() - .5) * .3;
  if (e.detail) { dx = x - e.pageX; dy = y - e.pageY; if (Math.hypot(dx, dy) < 5) { dx = -1; dy = .25; } }
  const d = Math.hypot(dx, dy), v = calme.matches ? 350 : 1050; vx = dx / d * v; vy = dy / d * v;
  if (!anim) { avant = performance.now(); anim = requestAnimationFrame(pas); }
}
ballon.addEventListener('click', taper);

ballon.hidden = false; placer(); document.fonts?.ready.then(() => bouge || placer());
new ResizeObserver(() => { mesurer(); if (!anim) placer(); }).observe(document.querySelector('header'));
addEventListener('resize', placer);
