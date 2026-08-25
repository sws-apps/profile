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

// The dimensional interaction is intentionally confined to the hero.
const journeyWorld = document.getElementById('journeyWorld');
const journeyScene = journeyWorld?.querySelector('.journey-world__scene');
if (journeyWorld && journeyScene && !reducedMotion.matches && window.matchMedia('(pointer: fine)').matches) {
  journeyWorld.addEventListener('pointermove', (event) => {
    const rect = journeyWorld.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    journeyScene.style.setProperty('--ry', `${x * 12 + 4}deg`);
    journeyScene.style.setProperty('--rx', `${y * -8 - 2}deg`);
  }, { passive: true });
  journeyWorld.addEventListener('pointerleave', () => {
    journeyScene.style.setProperty('--ry', '6deg');
    journeyScene.style.setProperty('--rx', '-2deg');
  });
}

// Three visual directions share the same content, preserving easy comparison.
const themes = ['editorial', 'human', 'civic'];
const themeColors = { editorial: '#080c12', human: '#1b1110', civic: '#06192a' };
const requestedTheme = new URLSearchParams(window.location.search).get('theme');
let savedTheme = '';
try { savedTheme = window.localStorage.getItem('kat-portfolio-theme') || ''; } catch (_) { savedTheme = ''; }

const setTheme = (theme, updateUrl = true) => {
  const normalizedTheme = theme === 'orbit' ? 'editorial' : theme;
  const safeTheme = themes.includes(normalizedTheme) ? normalizedTheme : 'editorial';
  document.body.dataset.theme = safeTheme;
  themeMeta?.setAttribute('content', themeColors[safeTheme]);
  document.querySelectorAll('[data-set-theme]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.setTheme === safeTheme));
  });
  try { window.localStorage.setItem('kat-portfolio-theme', safeTheme); } catch (_) { /* preference remains session-only */ }
  if (updateUrl && window.history?.replaceState) {
    const url = new URL(window.location.href);
    if (safeTheme === 'editorial') url.searchParams.delete('theme');
    else url.searchParams.set('theme', safeTheme);
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }
};

setTheme(requestedTheme === 'orbit' || themes.includes(requestedTheme) ? requestedTheme : savedTheme, false);
document.querySelectorAll('[data-set-theme]').forEach((button) => {
  button.addEventListener('click', () => setTheme(button.dataset.setTheme));
});

// The contact CTA opens the same concierge as the floating launcher.
document.getElementById('contactChat')?.addEventListener('click', () => {
  document.getElementById('chatLauncher')?.click();
});

document.getElementById('year').textContent = new Date().getFullYear();
