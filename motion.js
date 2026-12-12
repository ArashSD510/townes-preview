/* TOWNES: subtle scroll reveals for below-the-fold content only.
   Nothing is hidden in CSS. Initial states are set here, only for elements that
   start below the viewport, so above-the-fold content, reduced motion and no-JS stay static and visible. */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  var ctx = gsap.context(function () {
    var mm = gsap.matchMedia();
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
        reveal(Array.prototype.slice.call(faq.querySelectorAll('details')), faq.querySelector('details'), 0.06);
      }
    });
  });
})();
