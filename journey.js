document.body.classList.add('is-ready');

const nav = document.getElementById('nav');
const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');
const progress = document.getElementById('pageProgress');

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

// The contact CTA opens the same concierge as the floating launcher.
document.getElementById('contactChat')?.addEventListener('click', () => {
  document.getElementById('chatLauncher')?.click();
});

document.getElementById('year').textContent = new Date().getFullYear();
