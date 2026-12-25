import '@fontsource-variable/antonio';
import '@fontsource-variable/hanken-grotesk';
import '@fontsource/mrs-saint-delafield';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { createNet } from './net.js';
import { createNav } from './nav.js';
import { createSpider } from './spider.js';
import { createTrail } from './trail.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = gsap.utils.clamp(0, 1), root = document.documentElement;
let net = null;
try { net = createNet($('#net')); net.spider = createSpider(net); } catch (e) { console.warn('WebGL is not available, so the net is off.', e); }

const trail = calm ? null : createTrail($('#trail'));

let lenis = null;
if (!calm) {
  lenis = new Lenis({ lerp: 0.09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}

// The projects section is pinned while its cards slide, so its real place is the wrapper ScrollTrigger puts around it.
const nav = createNav(document, (section) => {
  const y = (section.closest('.pin-spacer') || section).getBoundingClientRect().top + scrollY;
  if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo(0, y);
});

// Opening: the word rises, the net weaves the figure, then the name arrives.
if (net) net.u.uReveal.value = calm ? 1 : 0;
if (!calm) {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from('.word span', { yPercent: 40, scaleY: 0.2, opacity: 0, duration: 1.4, stagger: 0.06 });
  if (net) tl.to(net.u.uReveal, { value: 1, duration: 2.2, ease: 'power2.inOut' }, 0.2);
  tl.from('.ln i', { yPercent: 105, duration: 1.1, stagger: 0.1 }, 1)
    .from('.intro .script', { clipPath: 'inset(-40% 100% -40% 0%)', duration: 1.3, ease: 'power2.inOut' }, 1.1)
    .from('.role,.bio,.place,.side', { opacity: 0, duration: 1, stagger: 0.08 }, 1.4);
}

const mm = gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)', () => {
  // The letters of the big word leave at different speeds.
  $$('.word span').forEach((l, i) => gsap.to(l.parentElement.children[i], { y: () => -innerHeight * (0.1 + ((i * 37) % 50) / 90), ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } }));
  gsap.from('.rule', { scaleX: 0, ease: 'none', scrollTrigger: { trigger: '.projects', start: 'top 80%', end: 'top 10%', scrub: true } });
  gsap.from('.contact h2', { letterSpacing: '.12em', opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top 80%', end: 'top 10%', scrub: true } });
});
let ride = 0;
mm.add('(min-width: 861px) and (prefers-reduced-motion: no-preference)', () => {
  const track = $('.track'), dist = () => track.scrollWidth - (innerWidth - 2 * parseFloat(getComputedStyle($('.projects')).paddingLeft));
  gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.projects', start: 'top top', end: () => '+=' + dist() * 1.15, pin: true, scrub: true, invalidateOnRefresh: true, onUpdate: (s) => { ride = s.progress; } } });
  return () => { ride = 0; };
});
mm.add('(max-width: 860px), (prefers-reduced-motion: reduce)', () => { $('.projects').style.overflowX = innerWidth > 860 ? 'auto' : ''; });
$$('.process li').forEach((li) => ScrollTrigger.create({ trigger: li, start: 'top 68%', onToggle: (s) => li.classList.toggle('on', s.isActive || s.progress === 1), end: 'max' }));

// Cards lean towards the pointer.
if (!calm && matchMedia('(hover: hover)').matches) $$('.card').forEach((c) => {
  const x = gsap.quickTo(c, 'rotationY', { duration: 0.6, ease: 'power3' }), y = gsap.quickTo(c, 'rotationX', { duration: 0.6, ease: 'power3' });
  c.addEventListener('pointermove', (e) => { const b = c.getBoundingClientRect(); x(((e.clientX - b.left) / b.width - 0.5) * 9); y(-((e.clientY - b.top) / b.height - 0.5) * 7); });
  c.addEventListener('pointerleave', () => { x(0); y(0); });
});

const mouse = { x: 9, y: 9, tx: 9, ty: 9, on: false, touch: false, at: 0 };
addEventListener('pointermove', (e) => {
  mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = 1 - (e.clientY / innerHeight) * 2;
  mouse.touch = e.pointerType === 'touch'; mouse.at = performance.now();
  if (!mouse.on) { mouse.x = mouse.tx; mouse.y = mouse.ty; mouse.on = true; }
}, { passive: true });
document.addEventListener('pointerleave', () => { mouse.on = false; });
const wave = (x, y) => {
  net.u.uPulseAt.value.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);
  gsap.fromTo(net.u.uPulse, { value: 0.002 }, { value: 1, duration: 1.5, ease: 'power2.out', overwrite: true, onComplete: () => { net.u.uPulse.value = 0; } });
};
// Links, cards and the menu keep their clicks, and small text can still be selected. Everywhere else the net is free to grab.
const open = (el, x, y) => {
  if (!el.closest || el.closest('a,button,.bar,.card')) return false;
  const text = el.closest('p,li,h3'); if (!text) return true;
  const r = document.createRange(); r.selectNodeContents(text);
  return ![...r.getClientRects()].some((b) => x > b.left - 4 && x < b.right + 4 && y > b.top && y < b.bottom);
};
let pull = null;
addEventListener('pointerdown', (e) => {
  if (!net) return;
  net.spider.poke(e.clientX, e.clientY, calm);
  if (calm) return;
  wave(e.clientX, e.clientY);
  if (pull || !e.isPrimary || e.button || !open(e.target, e.clientX, e.clientY) || !net.grab(e.clientX, e.clientY)) return;
  pull = { id: e.pointerId, x: e.clientX, y: e.clientY, spot: { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 } };
  root.classList.add('pulling');
});
const letGo = (e) => {
  if (!pull || (e.pointerId !== undefined && e.pointerId !== pull.id)) return;
  const { x, y } = pull; pull = null; root.classList.remove('pulling');
  if (net.release() > 0.15) { wave(x, y); trail.burst(x, y); }
};
addEventListener('pointermove', (e) => {
  if (!pull || e.pointerId !== pull.id) return;
  if (!e.buttons) { letGo(e); return; }
  pull.x = e.clientX; pull.y = e.clientY; net.drag(pull.x, pull.y);
}, { passive: true });
addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo); addEventListener('blur', letGo);
document.addEventListener('selectstart', (e) => { if (pull) e.preventDefault(); });
addEventListener('click', (e) => { if (net && net.spider.call(e.clientX, e.clientY)) getSelection().removeAllRanges(); });
// Follow the canvas itself: on phones the window can report a wider size while the page is still loading.
if (net) new ResizeObserver(() => net.resize($('#net').clientWidth, $('#net').clientHeight)).observe($('#net'));

const sections = $$('[data-shape]'), quote = $('.quote'), panel = $('.panel'), cards = $('.track');
// Where the red light sits behind each section: x %, y %, strength
const LIGHT = [[58, 42, 0.6], [20, 95, 0.75], [80, 50, 0.6], [50, 50, 0.45], [50, 50, 0], [72, 85, 0.85]];
const clampPull = gsap.utils.clamp(-0.6, 0.6);
let lastY = scrollY, pace = 0;
gsap.ticker.add((time, delta) => {
  const vh = innerHeight, vw = innerWidth;
  nav.update();
  let s = 0; for (let i = 1; i < sections.length; i++) s += clamp((vh * 0.95 - sections[i].getBoundingClientRect().top) / (vh * 0.8));
  const i = Math.min(4, Math.floor(s)), f = s - i, L = (k) => LIGHT[i][k] * (1 - f) + LIGHT[i + 1][k] * f;
  root.style.setProperty('--gx', L(0) + (mouse.on ? mouse.x * 5 : 0) + '%'); root.style.setProperty('--gy', L(1) - (mouse.on ? mouse.y * 5 : 0) + '%'); root.style.setProperty('--ga', L(2));

  // The red panel opens from a strip to full width; the net turns black inside it.
  const q = quote.getBoundingClientRect(), seen = q.top < vh && q.bottom > 0, open = Math.min(clamp((vh - q.top) / (vh * 0.8)), clamp(q.bottom / (vh * 0.8)));
  const side = (1 - open) * vw * 0.36, top = Math.max(0, q.top), bot = Math.min(vh, q.bottom);
  panel.style.visibility = seen ? 'visible' : 'hidden'; if (seen) panel.style.clipPath = `inset(${top}px ${side}px ${vh - bot}px ${side}px)`;
  if (trail) trail.update(delta / 1000, mouse.on && !mouse.touch && !pull ? { x: (mouse.tx + 1) * vw / 2, y: (1 - mouse.ty) * vh / 2 } : null, seen && mouse.on && (1 - mouse.ty) * vh / 2 > top && (1 - mouse.ty) * vh / 2 < bot);
  if (!net) return;
  const u = net.u, d = net.dpr;
  if (seen) u.uPanel.value.set(side * d, (vh - bot) * d, (vw - side) * d, (vh - top) * d); else u.uPanel.value.set(-1, -1, -1, -1);
  mouse.x += (mouse.tx - mouse.x) * 0.12; mouse.y += (mouse.ty - mouse.y) * 0.12;
  u.uMouse.value.set(mouse.on ? mouse.x : 9, mouse.on ? mouse.y : 9);
  // While he is pulled, the net person turns further towards the hand.
  const tugX = pull ? clampPull((pull.x - pull.spot.x * vw / 2 - vw / 2) / vh) : 0, tugY = pull ? clampPull((pull.y - (1 - pull.spot.y) * vh / 2) / vh) : 0;
  u.uLook.value.x += ((mouse.on ? mouse.x * 0.6 : 0) + tugX * 0.7 - u.uLook.value.x) * 0.06; u.uLook.value.y += ((mouse.on ? -mouse.y * 0.26 : 0) + tugY * 0.4 - u.uLook.value.y) * 0.06;
  u.uTime.value = calm ? 0 : time; u.uTravel.value = ride * 9; u.uSpin.value = calm ? 0 : scrollY * 0.0012;
  net.setShape(calm ? Math.round(s) : s);
  // After a tap the spider visits the spot, then goes back to its place.
  const dt = Math.max(1, delta) / 1000; pace += ((scrollY - lastY) / dt - pace) * 0.25; lastY = scrollY;
  if (calm) net.spider.sit(Math.round(s)); else net.track(dt);
  if (!calm && !mouse.touch) root.classList.toggle('can-pull', mouse.on && !pull && net.near((mouse.tx + 1) * vw / 2, (1 - mouse.ty) * vh / 2) >= 0);
  // The spider holds on where it is while you pull.
  if (!calm && u.uReveal.value > 0.95) net.spider.update(dt, pull ? pull.spot : mouse.on && !(mouse.touch && performance.now() - mouse.at > 2500) ? { x: mouse.tx, y: mouse.ty } : null, s, pace, cards.getBoundingClientRect());
  net.render();
});
document.fonts.ready.then(() => ScrollTrigger.refresh());
