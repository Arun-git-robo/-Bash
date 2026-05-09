const scrollTrack = document.getElementById('scrollTrack');
const scene = document.getElementById('scene');
const heroStage = document.getElementById('heroStage');
const heroImage = document.getElementById('heroImage');
const wallpaperView = document.getElementById('wallpaperView');
const screenFocus = document.getElementById('screenFocus');
const animatedElements = document.querySelectorAll('[data-animate]');

const state = {
  px: 0,
  py: 0,
  tx: 0,
  ty: 0,
  p: 0,
  tp: 0,
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function map(value, inMin, inMax, outMin, outMax) {
  const t = clamp((value - inMin) / (inMax - inMin), 0, 1);
  return outMin + (outMax - outMin) * t;
}

function easeInOut(value) {
  return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

function getSectionProgress(value, start, end) {
  return clamp((value - start) / (end - start), 0, 1);
}

function onPointerMove(event) {
  const rect = scene.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;

  state.tx = (x - 0.5) * 2;
  state.ty = (y - 0.5) * 2;
}

function resetPointer() {
  state.tx = 0;
  state.ty = 0;
}

function updateScrollProgress() {
  const rect = scrollTrack.getBoundingClientRect();
  const maxScroll = scrollTrack.offsetHeight - window.innerHeight;
  const scrolled = clamp(-rect.top, 0, maxScroll);
  state.tp = maxScroll > 0 ? scrolled / maxScroll : 0;
}

function render() {
  state.px += (state.tx - state.px) * 0.09;
  state.py += (state.ty - state.py) * 0.09;
  state.p += (state.tp - state.p) * 0.08;

  const pointerDepth = 1 - state.p * 0.45;
  const tiltX = state.py * 7 * pointerDepth;
  const tiltY = state.px * -10 * pointerDepth;
  const driftX = state.px * -26 * pointerDepth;
  const driftY = state.py * -22 * pointerDepth;

  const zoomProgress = easeInOut(getSectionProgress(state.p, 0.12, 0.72));
  const heroScale = map(zoomProgress, 0, 1, 1.02, 2.9);
  const heroShiftX = map(zoomProgress, 0, 1, 0, -36);
  const heroShiftY = map(zoomProgress, 0, 1, 0, -278);

  const revealProgress = easeInOut(getSectionProgress(state.p, 0.62, 0.98));

  heroStage.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
  heroImage.style.transform = `translateX(${driftX + heroShiftX}px) translateY(${driftY + heroShiftY}px) scale(${heroScale})`;
  heroImage.style.opacity = String(1 - revealProgress * 0.94);

  screenFocus.style.opacity = String(map(zoomProgress, 0.25, 1, 0, 0.9) * (1 - revealProgress));
  screenFocus.style.transform = `scale(${map(zoomProgress, 0, 1, 0.94, 1.12)})`;

  wallpaperView.style.opacity = String(revealProgress);
  wallpaperView.style.transform = `scale(${map(revealProgress, 0, 1, 1.18, 1)})`;

  requestAnimationFrame(render);
}

window.addEventListener('resize', updateScrollProgress);
window.addEventListener('scroll', updateScrollProgress, { passive: true });
scene.addEventListener('pointermove', onPointerMove);
scene.addEventListener('pointerleave', resetPointer);
scene.addEventListener('pointercancel', resetPointer);

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const element = entry.target;
        const siblings = Array.from(element.parentElement.querySelectorAll('[data-animate]'));
        const index = siblings.indexOf(element);
        element.style.transitionDelay = `${index * 90}ms`;
        element.classList.add('in-view');
        revealObserver.unobserve(element);
      });
    },
    { threshold: 0.2 }
  );

  animatedElements.forEach((element) => revealObserver.observe(element));
} else {
  animatedElements.forEach((element) => element.classList.add('in-view'));
}

updateScrollProgress();
render();
