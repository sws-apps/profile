// Immersive motion study V2. Kept separate from the stable portfolio behavior
// so the visual experiment can be reverted as one isolated layer.
(() => {
  const body = document.body;
  const hero = document.getElementById('top');
  const world = document.getElementById('journeyWorld');
  const scene = world?.querySelector('.journey-world__scene');
  const motionIndex = document.getElementById('motionIndex');
  const motionLinks = [...document.querySelectorAll('[data-motion-link]')];
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(pointer: fine)');

  let frame = 0;
  const renderScrollMotion = () => {
    frame = 0;
    const heroHeight = hero?.offsetHeight || window.innerHeight;
    const heroProgress = Math.min(1, Math.max(0, window.scrollY / Math.max(1, heroHeight)));
    body.style.setProperty('--hero-progress', heroProgress.toFixed(3));
    motionIndex?.classList.toggle('is-hidden-on-hero', heroProgress < .58);
  };

  const requestScrollMotion = () => {
    if (!frame) frame = window.requestAnimationFrame(renderScrollMotion);
  };

  renderScrollMotion();
  window.addEventListener('scroll', requestScrollMotion, { passive: true });
  window.addEventListener('resize', requestScrollMotion, { passive: true });

  if (hero && world && scene && !prefersReducedMotion.matches && finePointer.matches) {
    hero.addEventListener('pointermove', (event) => {
      const rect = hero.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - .5) * 2));
      const y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - .5) * 2));
      body.style.setProperty('--motion-x', x.toFixed(3));
      body.style.setProperty('--motion-y', y.toFixed(3));
      scene.style.setProperty('--ry', `${7 + x * 6}deg`);
      scene.style.setProperty('--rx', `${-2 - y * 4}deg`);
    }, { passive: true });

    hero.addEventListener('pointerleave', () => {
      body.style.setProperty('--motion-x', '0');
      body.style.setProperty('--motion-y', '0');
      scene.style.setProperty('--ry', '7deg');
      scene.style.setProperty('--rx', '-2deg');
    });
  }

  const sectionTargets = motionLinks
    .map((link) => document.getElementById(link.dataset.motionLink || ''))
    .filter(Boolean);

  if (sectionTargets.length) {
    const activeSections = new Map();
    const updateActiveSection = () => {
      const visible = [...activeSections.entries()]
        .filter(([, ratio]) => ratio > 0)
        .sort((a, b) => b[1] - a[1]);
      const activeId = visible[0]?.[0] || 'top';
      motionLinks.forEach((link) => {
        const current = link.dataset.motionLink === activeId;
        if (current) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };

    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => activeSections.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0));
      updateActiveSection();
    }, { threshold: [0, .12, .3, .55, .8], rootMargin: '-18% 0px -44% 0px' });

    sectionTargets.forEach((section) => sectionObserver.observe(section));
  }

  // Chapters remain part of the document flow; scroll only changes their depth
  // and focus, so familiar wheel, trackpad, keyboard, and touch navigation work.
  const chapters = [...document.querySelectorAll('.chapter')];
  chapters.forEach((chapter) => {
    const chapterBody = chapter.querySelector('.chapter__body');
    if (chapterBody) chapterBody.dataset.index = chapter.dataset.index || '';
  });
  let chapterFrame = 0;
  const renderChapterMotion = () => {
    chapterFrame = 0;
    const viewportCenter = window.innerHeight * .52;
    chapters.forEach((chapter) => {
      const rect = chapter.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const distance = Math.max(-1.25, Math.min(1.25, (center - viewportCenter) / window.innerHeight));
      const strength = Math.min(1, Math.abs(distance));
      chapter.style.setProperty('--chapter-shift', `${(distance * 24).toFixed(1)}px`);
      chapter.style.setProperty('--chapter-tilt', `${(distance * -2.4).toFixed(2)}deg`);
      chapter.style.setProperty('--chapter-scale', (1 - strength * .025).toFixed(3));
      chapter.style.setProperty('--chapter-image-shift', `${(distance * -7).toFixed(1)}px`);
      chapter.classList.toggle('is-motion-active', Math.abs(distance) < .34);
    });
  };

  const requestChapterMotion = () => {
    if (!chapterFrame) chapterFrame = window.requestAnimationFrame(renderChapterMotion);
  };

  if (chapters.length && !prefersReducedMotion.matches) {
    renderChapterMotion();
    window.addEventListener('scroll', requestChapterMotion, { passive: true });
    window.addEventListener('resize', requestChapterMotion, { passive: true });
  }

  // Pointer depth is progressive enhancement only; the cards remain ordinary
  // links and articles when motion is reduced or a touch pointer is used.
  const depthTargets = [...document.querySelectorAll('.tilt-card, .case-result, .outcome-card, .advocacy-card')];
  depthTargets.forEach((target) => {
    if (!target.classList.contains('tilt-card')) target.classList.add('depth-card');
  });

  if (!prefersReducedMotion.matches && finePointer.matches) {
    depthTargets.forEach((target) => {
      target.addEventListener('pointermove', (event) => {
        const rect = target.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        const intensity = target.classList.contains('project-card') ? 5 : 3;
        target.style.setProperty('--tilt-y', `${(x * intensity).toFixed(2)}deg`);
        target.style.setProperty('--tilt-x', `${(y * -intensity).toFixed(2)}deg`);
      }, { passive: true });

      target.addEventListener('pointerleave', () => {
        target.style.setProperty('--tilt-y', '0deg');
        target.style.setProperty('--tilt-x', '0deg');
      });
    });
  }

  // Keep the primary navigation explicit while also showing current location.
  const primaryLinks = [...document.querySelectorAll('.nav__links a[href^="#"]')];
  const primaryTargets = primaryLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if (primaryTargets.length) {
    const primaryObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        primaryLinks.forEach((link) => {
          const active = link.getAttribute('href') === `#${entry.target.id}`;
          link.classList.toggle('is-active', active);
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { threshold: .12, rootMargin: '-25% 0px -55% 0px' });
    primaryTargets.forEach((target) => primaryObserver.observe(target));
  }
})();
