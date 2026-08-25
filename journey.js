document.body.classList.add('is-ready');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const nav = document.getElementById('nav');
const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');
const progress = document.getElementById('pageProgress');
const themeMeta = document.querySelector('meta[name="theme-color"]');

// Navigation, progress, and section reveals.
const updateScrollState = () => {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0;
  nav?.classList.toggle('scrolled', window.scrollY > 36);
  if (progress) progress.style.transform = `scaleX(${ratio})`;
};
updateScrollState();
window.addEventListener('scroll', updateScrollState, { passive: true });

burger?.addEventListener('click', () => {
  const open = navLinks?.classList.toggle('open') ?? false;
  burger.classList.toggle('x', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.body.classList.toggle('menu-open', open);
});

navLinks?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  navLinks.classList.remove('open');
  burger?.classList.remove('x');
  burger?.setAttribute('aria-expanded', 'false');
  burger?.setAttribute('aria-label', 'Open menu');
  document.body.classList.remove('menu-open');
}));

const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    observer.unobserve(entry.target);
  });
}, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));
document.querySelectorAll('.journey-hero .reveal').forEach((element) => {
  window.setTimeout(() => element.classList.add('is-visible'), 70);
});

// Pointer-responsive depth for the identity world.
const journeyWorld = document.getElementById('journeyWorld');
const journeyScene = journeyWorld?.querySelector('.journey-world__scene');
if (journeyWorld && journeyScene && !reducedMotion.matches) {
  journeyWorld.addEventListener('pointermove', (event) => {
    const rect = journeyWorld.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    journeyScene.style.setProperty('--ry', `${x * 14 - 8}deg`);
    journeyScene.style.setProperty('--rx', `${y * -10 - 5}deg`);
  }, { passive: true });
  journeyWorld.addEventListener('pointerleave', () => {
    journeyScene.style.setProperty('--ry', '-8deg');
    journeyScene.style.setProperty('--rx', '-5deg');
  });
}

// Subtle 3D response on cards. Keyboard focus keeps cards flat and legible.
if (!reducedMotion.matches && window.matchMedia('(pointer: fine)').matches) {
  document.querySelectorAll('.tilt-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty('--tilt-y', `${x * 5}deg`);
      card.style.setProperty('--tilt-x', `${y * -5}deg`);
    }, { passive: true });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--tilt-y', '0deg');
      card.style.setProperty('--tilt-x', '0deg');
    });
  });
}

// Career chapters drive the persistent 3D orbit on larger screens.
const chapters = [...document.querySelectorAll('.chapter')];
const orbit = document.getElementById('storyOrbit');
const orbitYear = document.getElementById('orbitYear');
const orbitRole = document.getElementById('orbitRole');
const orbitIndex = document.getElementById('orbitIndex');

const activateChapter = (chapter) => {
  chapters.forEach((item) => item.classList.toggle('is-active', item === chapter));
  if (orbitYear) orbitYear.textContent = chapter.dataset.year || '';
  if (orbitRole) orbitRole.textContent = chapter.dataset.role || '';
  if (orbitIndex) orbitIndex.textContent = chapter.dataset.index || '';
  const turn = (Number(chapter.dataset.index || 1) - 1) * 58;
  orbit?.style.setProperty('--story-turn', `${turn}deg`);
};

const chapterObserver = new IntersectionObserver((entries) => {
  const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
  if (visible[0]) activateChapter(visible[0].target);
}, { threshold: [0.25, 0.45, 0.7], rootMargin: '-26% 0px -40% 0px' });
chapters.forEach((chapter) => chapterObserver.observe(chapter));

// Three visual directions share the same content, preserving easy comparison.
const themes = ['orbit', 'human', 'civic'];
const themeColors = { orbit: '#080c12', human: '#1b1110', civic: '#06192a' };
const requestedTheme = new URLSearchParams(window.location.search).get('theme');
let savedTheme = '';
try { savedTheme = window.localStorage.getItem('kat-portfolio-theme') || ''; } catch (_) { savedTheme = ''; }

const setTheme = (theme, updateUrl = true) => {
  const safeTheme = themes.includes(theme) ? theme : 'orbit';
  document.body.dataset.theme = safeTheme;
  themeMeta?.setAttribute('content', themeColors[safeTheme]);
  document.querySelectorAll('[data-set-theme]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.setTheme === safeTheme));
  });
  try { window.localStorage.setItem('kat-portfolio-theme', safeTheme); } catch (_) { /* preference remains session-only */ }
  if (updateUrl && window.history?.replaceState) {
    const url = new URL(window.location.href);
    if (safeTheme === 'orbit') url.searchParams.delete('theme');
    else url.searchParams.set('theme', safeTheme);
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }
};

setTheme(themes.includes(requestedTheme) ? requestedTheme : savedTheme, false);
document.querySelectorAll('[data-set-theme]').forEach((button) => {
  button.addEventListener('click', () => setTheme(button.dataset.setTheme));
});

// The contact CTA opens the same concierge as the floating launcher.
document.getElementById('contactChat')?.addEventListener('click', () => {
  document.getElementById('chatLauncher')?.click();
});

document.getElementById('year').textContent = new Date().getFullYear();
