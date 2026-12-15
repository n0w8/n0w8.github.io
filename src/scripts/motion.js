// ============================================================
// NORDWEG Motion - Kern (laeuft auf jeder Seite, sehr klein)
// Seit 15.12.2026 aufgeteilt: Handys bekommen nur diesen Kern
// (Fortschrittsbalken, Header, Einblenden, Klick-zum-Laden fuer
// Spotify/YouTube). Die schwere GSAP/Lenis-Schicht (motion-fx.js,
// ca. 140 KB) laedt nur am Desktop mit Maus nach, wenn der Browser
// Zeit hat. Grund: mobil LCP ca. 11 s, zu viel JavaScript.
// Progressive Enhancement: ohne JS ist ALLES sichtbar.
// ============================================================

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const desktop = window.matchMedia('(pointer: fine) and (min-width: 900px)').matches;

// ---------- Fortschritt + Header (immer, auch reduced) ----------
const progress = document.querySelector('.scroll-progress');
const header = document.querySelector('header');
let lastY = 0;
let ticking = false;
function onScroll() {
  ticking = false;
  const y = window.scrollY;
  if (progress) {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
  }
  if (header) {
    header.classList.toggle('is-scrolled', y > 40);
    header.classList.toggle('is-hidden', y > 300 && y > lastY + 4);
    if (Math.abs(y - lastY) > 4) lastY = y;
  }
}
addEventListener('scroll', () => {
  if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
}, { passive: true });
onScroll();

// ---------- Reveal-Observer (Basis-Einblendungen) ----------
const ziele = document.querySelectorAll('.reveal, .stagger');
if (reduced || !('IntersectionObserver' in window)) {
  ziele.forEach((el) => el.classList.add('is-visible'));
} else {
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
  ziele.forEach((el) => io.observe(el));
}

// ---------- Spotify/YouTube erst auf Klick laden ----------
// Vorher luden die Player sofort (ca. 1,8 MB fremdes JavaScript pro Artikel
// und Daten an Spotify/Google ohne Zutun des Lesers). Jetzt steht dort ein
// Knopf; erst der Klick setzt das iframe ein. Kein Ton ohne Klick.
document.addEventListener('click', (e) => {
  const btn = e.target.closest && e.target.closest('[data-embed-src]');
  if (!btn) return;
  const box = btn.closest('.embed-facade') || btn.parentElement;
  const f = document.createElement('iframe');
  f.src = btn.dataset.embedSrc;
  f.title = btn.dataset.embedTitle || '';
  f.allow = btn.dataset.embedAllow || 'clipboard-write; encrypted-media; fullscreen; picture-in-picture';
  f.allowFullscreen = true;
  f.setAttribute('frameborder', '0');
  box.replaceChildren(f);
  box.classList.add('is-loaded');
});

// ---------- Sicherheitsnetz: nichts bleibt unsichtbar ----------
setTimeout(() => {
  document.querySelectorAll('.reveal:not(.is-visible), .stagger:not(.is-visible)').forEach((el) => el.classList.add('is-visible'));
}, 3000);

// ---------- Desktop: GSAP/Lenis-Schicht nachladen ----------
if (desktop && !reduced) {
  const laden = () => import('./motion-fx.js');
  if ('requestIdleCallback' in window) requestIdleCallback(laden, { timeout: 2500 });
  else setTimeout(laden, 600);
}
