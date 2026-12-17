// Progressive enhancements for generated public pages only.
(() => {
  const carousel = document.querySelector('#carouselExampleControls');
  if (carousel && window.bootstrap) {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const slides = bootstrap.Carousel.getOrCreateInstance(carousel, {pause:false, interval:15000});
    const inner = carousel.querySelector('.carousel-inner');
    // A pointer click leaves the arrow focused long after the pointer leaves.
    // Only keyboard focus should continue pausing the automatic rotation.
    let hovering = matchMedia('(hover: hover)').matches && carousel.matches(':hover');
    function update() {
      const keyboard = carousel.querySelector(':focus-visible');
      const run = inner.childElementCount>1 && !motion.matches && !hovering && !keyboard && !document.hidden;
      if (run) slides.cycle(); else slides.pause();
      inner.setAttribute('aria-live', run ? 'off' : 'polite');
    }
    carousel.addEventListener('pointerenter', e => {
      if (e.pointerType==='mouse') { hovering=true; update(); }
    });
    carousel.addEventListener('pointerleave', () => { hovering=false; update(); });
    for (const event of ['focusin','focusout','keydown','pointerdown','click']) {
      carousel.addEventListener(event, () => requestAnimationFrame(update));
    }
    window.addEventListener('pageshow', update);
    motion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    update();
  }

  document.querySelectorAll('a.citation-link').forEach(link => {
    if (!link.hasAttribute('aria-label')) link.setAttribute('aria-label', 'Reference ' + link.textContent.trim());
  });
  document.querySelectorAll('.table-responsive,.equation').forEach(box => {
    if (box.scrollWidth > box.clientWidth) box.tabIndex = 0;
  });
  document.addEventListener('click', e => {
    const link=e.target.closest('a.ref-number, a.citation-link, .contents a[href^="#"]');
    if (!link) return;
    const target=document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!target) return;
    if (link.matches('.citation-link') && link.id) {
      const number=target.querySelector(':scope > a.ref-number');
      if (number) number.hash=encodeURIComponent(link.id);
    }
    if (!target.matches('a')) target.tabIndex=-1;
    requestAnimationFrame(() => target.focus({preventScroll:true}));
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
