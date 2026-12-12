/* TOWNES: subtle scroll reveals for below-the-fold content only, plus the FAQ accordion.
   Nothing is hidden in CSS except collapsed FAQ panels once JS is on (.js .faq-a).
   Initial reveal states are set here, only for elements that start below the viewport,
   so above-the-fold content, reduced motion and no-JS stay static and visible. */
(function () {
  var root = document.documentElement;
  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove('js'); return; } // keep FAQ answers readable
  gsap.registerPlugin(ScrollTrigger);

  var ctx = gsap.context(function () {
    var mm = gsap.matchMedia();

    // Scroll reveals: only when motion is allowed.
    mm.add('(prefers-reduced-motion: no-preference)', function () {
      var vh = window.innerHeight;
      function belowFold(el) { return el.getBoundingClientRect().top >= vh; }

      function reveal(targets, trigger, stagger) {
        targets = targets.filter(belowFold);
        if (!targets.length) return;
        gsap.set(targets, { autoAlpha: 0, y: 20 });
        gsap.to(targets, {
          autoAlpha: 1, y: 0, duration: 0.8, ease: 'power2.out',
          stagger: stagger || 0,
          scrollTrigger: { trigger: trigger, start: 'top 88%', once: true },
          onComplete: function () { gsap.set(targets, { clearProps: 'transform,opacity,visibility' }); }
        });
      }

      var ritual = document.querySelector('section:not(.dark):not(:has(.faq))');
      if (ritual) {
        reveal(Array.prototype.slice.call(ritual.querySelectorAll('.wrap > .mono, .wrap > h2')), ritual, 0.08);
        reveal(Array.prototype.slice.call(ritual.querySelectorAll('.step')), ritual.querySelector('.steps'), 0.12);
      }
      var dark = document.querySelector('section.dark');
      if (dark) {
        reveal(Array.prototype.slice.call(dark.querySelectorAll('.wrap > *')), dark, 0.1);
      }
      var faq = document.querySelector('.faq');
      if (faq) {
        reveal(Array.prototype.slice.call(faq.querySelectorAll(':scope > .mono, :scope > h2')), faq, 0.08);
        reveal(Array.prototype.slice.call(faq.querySelectorAll('.faq-item')), faq.querySelector('.faq-item'), 0.06);
      }
    });

    // FAQ accordion: runs for everyone; reduced motion just makes it instant.
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)' }, function (c) {
      var instant = !c.conditions.motion;
      var items = gsap.utils.toArray('.faq-item').map(function (el) {
        return {
          el: el,
          btn: el.querySelector('.faq-q'),
          panel: el.querySelector('.faq-a'),
          inner: el.querySelector('.faq-a-in'),
          icon: el.querySelector('.faq-ic'),
          tl: null,
          open: false
        };
      });
      if (!items.length) return;

      function setA11y(it, open) {
        it.btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) { it.panel.removeAttribute('aria-hidden'); it.panel.removeAttribute('inert'); }
        else { it.panel.setAttribute('aria-hidden', 'true'); it.panel.setAttribute('inert', ''); }
      }

      // Collapsed start state (CSS .js .faq-a already sets height 0 before paint).
      items.forEach(function (it) {
        it.open = false;
        setA11y(it, false);
        gsap.set(it.panel, { height: 0 });
        gsap.set(it.inner, { autoAlpha: 0 });
        gsap.set(it.icon, { rotation: 0 });
      });

      function refresh() { ScrollTrigger.refresh(); }

      function openItem(it) {
        if (it.tl) it.tl.kill();
        it.open = true;
        setA11y(it, true);
        it.tl = gsap.timeline({ onComplete: function () { gsap.set(it.panel, { height: 'auto' }); refresh(); } });
        it.tl.to(it.panel, { height: 'auto', duration: instant ? 0 : 0.35, ease: 'power2.out', overwrite: 'auto' }, 0)
             .to(it.inner, { autoAlpha: 1, duration: instant ? 0 : 0.35, ease: 'power2.out', overwrite: 'auto' }, 0)
             .to(it.icon, { rotation: 45, duration: instant ? 0 : 0.35, ease: 'power2.out', overwrite: 'auto' }, 0);
      }

      function closeItem(it) {
        if (it.tl) it.tl.kill();
        it.open = false;
        setA11y(it, false);
        it.tl = gsap.timeline({ onComplete: refresh });
        it.tl.to(it.panel, { height: 0, duration: instant ? 0 : 0.3, ease: 'power2.inOut', overwrite: 'auto' }, 0)
             .to(it.inner, { autoAlpha: 0, duration: instant ? 0 : 0.22, ease: 'power2.inOut', overwrite: 'auto' }, 0)
             .to(it.icon, { rotation: 0, duration: instant ? 0 : 0.3, ease: 'power2.inOut', overwrite: 'auto' }, 0);
      }

      function onClick(it) {
        if (it.open) { closeItem(it); return; }
        items.forEach(function (o) { if (o !== it && o.open) closeItem(o); });
        openItem(it);
      }

      var handlers = items.map(function (it) {
        var h = function () { onClick(it); };
        it.btn.addEventListener('click', h);
        return h;
      });

      return function () {
        items.forEach(function (it, i) {
          it.btn.removeEventListener('click', handlers[i]);
          if (it.tl) it.tl.kill();
        });
      };
    });
  });
})();
