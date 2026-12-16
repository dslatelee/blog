// Progressive enhancements for generated public pages only.
(() => {
  const carousel = document.querySelector('#carouselExampleControls');
  if (carousel && window.bootstrap) {
    const control = document.querySelector('#rotation');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const slides = bootstrap.Carousel.getOrCreateInstance(carousel, {pause:false, interval:8000});
    let running;
    function rotate(on) {
      running = on;
      if (on) slides.cycle(); else slides.pause();
      control.textContent = on ? 'Pause slideshow' : 'Resume slideshow';
      carousel.querySelector('.carousel-inner').setAttribute('aria-live', on ? 'off' : 'polite');
    }
    rotate(!motion.matches);
    motion.addEventListener('change', () => rotate(false));
    carousel.addEventListener('focusin', e => { if (e.target !== control) rotate(false); });
    control.onclick = () => rotate(!running);
    carousel.addEventListener('mouseenter', () => slides.pause());
    carousel.addEventListener('mouseleave', () => { if (running) slides.cycle(); });
  }

  document.querySelectorAll('a.citation-link').forEach(link => {
    if (!link.hasAttribute('aria-label')) link.setAttribute('aria-label', 'Reference ' + link.textContent.trim());
  });
  document.querySelectorAll('.table-responsive,.equation').forEach(box => {
    if (box.scrollWidth > box.clientWidth) box.tabIndex = 0;
  });
  let current, closeTimer;
  function close() {
    clearTimeout(closeTimer);
    if (current) current.classList.remove('show-definition');
    current = null;
  }
  function position() {
    if (!current) return;
    const box = current.getBoundingClientRect();
    const tip = current.querySelector('.wiki-content');
    const left = (box.left + box.right - tip.offsetWidth) / 2;
    tip.style.left = Math.max(8, Math.min(left, innerWidth-tip.offsetWidth-8)) + 'px';
    const above = box.top - tip.offsetHeight - 5;
    tip.style.top = Math.max(8, above >= 8 ? above :
      Math.min(innerHeight-tip.offsetHeight-8, box.bottom+5)) + 'px';
  }
  function show(el) {
    close();
    current = el;
    current.classList.add('show-definition');
    position();
  }
  document.querySelectorAll('.wiki-tooltip').forEach((el,i) => {
    const tip = el.querySelector(':scope > .wiki-content');
    if (!tip) return;
    tip.id = 'definition-' + i;
    tip.setAttribute('role','tooltip');
    el.tabIndex = 0;
    el.classList.add('interactive-tip');
    el.setAttribute('aria-describedby',tip.id);
    el.addEventListener('focus', () => show(el));
    el.addEventListener('blur', () => { if (current === el) close(); });
    el.addEventListener('click', () => show(el));
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(el); });
    el.addEventListener('pointerleave', e => {
      if (current === el && e.pointerType === 'mouse' && document.activeElement !== el)
        closeTimer = setTimeout(close, 350);
    });
    tip.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.addEventListener('pointerdown', e => { if (!current?.contains(e.target)) close(); });
  window.addEventListener('resize',position);
  document.addEventListener('scroll',position,true);
})();
