// Immersive motion study V2. Kept separate from the stable portfolio behavior
// so the visual experiment can be reverted as one isolated layer.
(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(pointer: fine)');

  const trailMotion = window.matchMedia('(any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  let trailLayer;
  let lastPoint;
  let dotIndex = 0;

  function resetTrail() {
    lastPoint = undefined;
    trailLayer?.replaceChildren();
  }

  function updateTrailLayer() {
    resetTrail();
    if (!trailMotion.matches) {
      trailLayer?.remove();
      trailLayer = undefined;
      return;
    }
    if (trailLayer) return;

    trailLayer = document.createElement('div');
    trailLayer.className = 'pointer-trail';
    trailLayer.setAttribute('aria-hidden', 'true');
    trailLayer.addEventListener('animationend', (event) => {
      if (event.target !== trailLayer) event.target.remove();
    });
    document.body.append(trailLayer);
  }

  function tracePointer(event) {
    if (!trailLayer || event.pointerType !== 'mouse') return;
    const point = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    if (!lastPoint || point.time - lastPoint.time > 160) {
      lastPoint = point;
      return;
    }

    const dx = point.x - lastPoint.x;
    const dy = point.y - lastPoint.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 8) return;

    const steps = Math.min(5, Math.floor(distance / 8));
    const marks = document.createDocumentFragment();
    for (let step = 1; step <= steps; step++) {
      const position = step / steps;
      const dot = document.createElement('span');
      dot.className = 'pointer-trail__dot';
      if (++dotIndex % 5 === 0) dot.classList.add('pointer-trail__dot--gold');
      dot.style.left = `${lastPoint.x + dx * position}px`;
      dot.style.top = `${lastPoint.y + dy * position}px`;
      marks.append(dot);
    }

    trailLayer.append(marks);
    while (trailLayer.childElementCount > 24) trailLayer.firstElementChild.remove();
    lastPoint = point;
  }

  updateTrailLayer();
  trailMotion.addEventListener('change', updateTrailLayer);
  window.addEventListener('pointermove', tracePointer, { passive: true });
  document.documentElement.addEventListener('pointerleave', resetTrail);
  window.addEventListener('blur', resetTrail);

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

  const sectionLinks = [...document.querySelectorAll('.nav__links a[href^="#"]')]
    .map((link) => ({ link, section: document.getElementById(link.hash.slice(1)) }))
    .filter(({ section }) => section);

  let navFrame = 0;
  let activeLink;
  function updateActiveSection() {
    navFrame = 0;
    const readingLine = window.innerHeight * .25;
    const active = sectionLinks.findLast(({ section }) => section.getBoundingClientRect().top <= readingLine);
    if (active?.link === activeLink) return;

    activeLink?.classList.remove('is-active');
    activeLink?.removeAttribute('aria-current');
    activeLink = active?.link;
    activeLink?.classList.add('is-active');
    activeLink?.setAttribute('aria-current', 'location');
  }

  function requestActiveSection() {
    if (!navFrame) navFrame = window.requestAnimationFrame(updateActiveSection);
  }

  updateActiveSection();
  window.addEventListener('scroll', requestActiveSection, { passive: true });
  window.addEventListener('resize', requestActiveSection);
})();
