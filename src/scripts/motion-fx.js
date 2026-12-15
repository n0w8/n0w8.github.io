// ============================================================
// NORDWEG Motion - Effekt-Schicht (nur Desktop mit Maus)
// GSAP ScrollTrigger + SplitText + Lenis. Wird von motion.js per
// dynamischem import() nachgeladen, sobald der Browser Zeit hat.
// Auf Handys und bei "Bewegung reduzieren" laedt diese Datei nie.
// ============================================================
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

// ---------- 1) Lenis + ScrollTrigger verheiraten ----------
const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
  syncTouch: false,
});
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
document.documentElement.classList.add('has-lenis');

document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a) return;
  const ziel = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
  if (ziel) { e.preventDefault(); lenis.scrollTo(ziel, { offset: -90 }); }
});

// ---------- 2) HERO: Kamera-Fahrt beim Wegscrollen (Scrub) ----------
const hero = document.querySelector('.hero');
if (hero) {
  const bg = hero.querySelector('.hero-bg');
  const inhalt = hero.querySelector('.hero-inner');
  if (bg) gsap.fromTo(bg, { scale: 1.16, yPercent: -4 }, {
    scale: 1.28, yPercent: 8, ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
  });
  if (inhalt) gsap.to(inhalt, {
    yPercent: -18, opacity: 0, scale: 0.94, ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: '75% top', scrub: true },
  });
}

// ---------- 3) SplitText: Abschnitts-Ueberschriften zeichenweise ----------
// Artikel-Titel (h1) bewusst NICHT mehr: er ist oft das LCP-Element und soll
// sofort stehen. Nur Ueberschriften, die beim Laden noch unter dem Rand liegen.
document.fonts.ready.then(() => {
  document.querySelectorAll('.section-title, h1.page-title').forEach((el) => {
    if (el.closest('.hero')) return;
    if (el.getBoundingClientRect().top < innerHeight) return; // schon sichtbar: nicht wegblenden
    const split = new SplitText(el, { type: 'words,chars', wordsClass: 'st-wort', charsClass: 'st-zeichen' });
    gsap.from(split.chars, {
      yPercent: 130, rotate: 4, opacity: 0,
      duration: 0.9, ease: 'power4.out', stagger: 0.018,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });
});

// ---------- 4) Karten-Bilder: Clip-Reveal mit Scrub ----------
// (Artikel-Titelbild nicht mehr - LCP-Element, steht sofort.)
document.querySelectorAll('.card-media img').forEach((img) => {
  if (img.getBoundingClientRect().top < innerHeight) return;
  gsap.fromTo(img,
    { clipPath: 'inset(10% 6% 10% 6%)', scale: 1.18 },
    { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, ease: 'none',
      scrollTrigger: { trigger: img, start: 'top 95%', end: 'top 45%', scrub: 0.6 } });
});

// ---------- 5) Riesige Konturwoerter wandern quer (Scrub) ----------
document.querySelectorAll('.giant-word').forEach((el, i) => {
  gsap.fromTo(el, { xPercent: i % 2 ? 14 : -14 }, {
    xPercent: i % 2 ? -14 : 14, ease: 'none',
    scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
  });
});

// ---------- 6) [data-parallax] via ScrollTrigger ----------
document.querySelectorAll('[data-parallax]').forEach((el) => {
  if (el.classList.contains('hero-bg')) return; // Hero hat eigene Fahrt
  const staerke = parseFloat(el.dataset.parallax || '0.15') * 100;
  gsap.fromTo(el, { yPercent: staerke * 0.6, scale: el.dataset.parallaxScale || 1.1 }, {
    yPercent: -staerke * 0.6, ease: 'none',
    scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
  });
});

// ---------- 7) Velocity: Marquee reagiert auf Scrollgeschwindigkeit ----------
const track = document.querySelector('.marquee-track');
if (track) {
  track.style.animation = 'none'; // CSS-Marquee aus, GSAP uebernimmt
  const tween = gsap.to(track, { xPercent: -50, ease: 'none', duration: 22, repeat: -1 });
  lenis.on('scroll', ({ velocity }) => {
    const v = gsap.utils.clamp(-4, 4, 1 + Math.abs(velocity) * 0.22);
    gsap.to(tween, { timeScale: velocity < 0 ? -v : v, duration: 0.3, overwrite: true });
  });
}

// ---------- 8) Velocity-Skew auf Karten-Grids (entschaerft 4.10.2026) ----------
const grids = [...document.querySelectorAll('.post-grid, .cat-grid, .artist-grid')];
if (grids.length) {
  const setter = grids.map((g) => gsap.quickTo(g, 'skewY', { duration: 0.5, ease: 'power2.out' }));
  let letzter = 0;
  lenis.on('scroll', ({ velocity }) => {
    const ziel = gsap.utils.clamp(-0.7, 0.7, velocity * 0.05);
    if (Math.abs(ziel - letzter) < 0.02) return;
    letzter = ziel;
    for (const s of setter) s(ziel);
  });
}

// ---------- 9) Magnetic-Buttons ----------
document.querySelectorAll('[data-magnetic]').forEach((el) => {
  const staerke = parseFloat(el.dataset.magnetic || '0.35');
  el.addEventListener('mousemove', (e) => {
    const r = el.getBoundingClientRect();
    gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * staerke, y: (e.clientY - r.top - r.height / 2) * staerke, duration: 0.4, ease: 'power3.out' });
  });
  el.addEventListener('mouseleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.5)' }));
});

// ---------- 10) Zahlen-Counter ----------
document.querySelectorAll('[data-count]').forEach((el) => {
  const ziel = parseFloat(el.dataset.count);
  gsap.fromTo(el, { textContent: 0 }, {
    textContent: ziel, duration: 1.6, ease: 'power3.out', snap: { textContent: 1 },
    onUpdate() { el.textContent = Math.round(parseFloat(el.textContent)).toLocaleString('de-AT'); },
    scrollTrigger: { trigger: el, start: 'top 85%', once: true },
  });
});
