/* TOWNES motion (v3, local preview branch).
   Rules: hero/header/form never animate. Transform and opacity only.
   Nothing hidden in CSS except collapsed FAQ panels and stacked gallery slides once JS is on.
   Reduced motion: no pin, no scrub, instant transitions. No JS: everything static and readable. */
(function () {
  var root = document.documentElement;
  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove('js'); return; }
  gsap.registerPlugin(ScrollTrigger);
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  gsap.context(function () {
    var mm = gsap.matchMedia();
    var MOTION = '(prefers-reduced-motion: no-preference)';

    // 1) Below-the-fold reveals (all widths, motion allowed).
    mm.add(MOTION, function () {
      var vh = window.innerHeight;
      function below(el) { return el.getBoundingClientRect().top >= vh; }
      function reveal(targets, trigger, stagger) {
        targets = targets.filter(below);
        if (!targets.length || !trigger) return;
        gsap.set(targets, { autoAlpha: 0, y: 18 });
        gsap.to(targets, {
          autoAlpha: 1, y: 0, duration: 0.8, ease: 'power2.out', stagger: stagger || 0,
          scrollTrigger: { trigger: trigger, start: 'top 86%', once: true },
          onComplete: function () { gsap.set(targets, { clearProps: 'transform,opacity,visibility' }); }
        });
      }
      var what = $('#what');
      reveal($$('.wrap > .mono, .wrap > h2', what), what, 0.08);
      $$('.irow', what).forEach(function (r) { reveal([r], r, 0); });
      var st = $('.statement');
      reveal($$('.lbl, .big', st), st, 0.1);
      reveal($$('.st-lines p', st), $('.st-lines', st), 0.12);
      var spec = $('.spec-sec');
      reveal($$('.lbl, h2', spec).filter(function (e) { return !e.classList.contains('spec-note'); }), spec, 0.08);
      reveal($$('dl.spec > div', spec), $('dl.spec', spec), 0.04);
      // Line drawing: parts fade in one after another (opacity and a small lift only).
      var svg = $('.spec-svg');
      if (svg && below(svg)) {
        var parts = $$('.ln', svg);
        var finalOps = parts.map(function (p) { return p.getAttribute('opacity') || 1; });
        gsap.set(parts, { opacity: 0, y: 6 });
        gsap.to(parts, {
          opacity: function (i) { return finalOps[i]; }, y: 0, duration: 0.7, ease: 'power2.out', stagger: 0.07,
          scrollTrigger: { trigger: svg, start: 'top 80%', once: true }
        });
      }
      var faq = $('.faq');
      if (faq) {
        reveal($$(':scope > .mono, :scope > h2', faq), faq, 0.08);
        reveal($$('.faq-item', faq), $('.faq-item', faq), 0.06);
      }
    });

    // 2) Story beside the sticky gallery. Desktop: steps brighten as they reach the middle.
    //    Mobile: simple one-time reveals.
    mm.add({
      desk: MOTION + ' and (min-width: 900px)',
      mob: MOTION + ' and (max-width: 899px)'
    }, function (c) {
      var steps = $$('.story-step');
      var vh = window.innerHeight;
      if (c.conditions.desk) {
        steps.forEach(function (s) {
          if (s.getBoundingClientRect().top < vh * 0.6) return; // already in view: leave as is
          gsap.set(s, { opacity: 0.18 });
          ScrollTrigger.create({
            trigger: s, start: 'top 62%',
            onEnter: function () { gsap.to(s, { opacity: 1, duration: 0.6, ease: 'power2.out', overwrite: 'auto' }); },
            onLeaveBack: function () { gsap.to(s, { opacity: 0.18, duration: 0.4, ease: 'power2.out', overwrite: 'auto' }); }
          });
        });
      } else {
        steps.forEach(function (s) {
          if (s.getBoundingClientRect().top < vh) return;
          gsap.set(s, { autoAlpha: 0, y: 18 });
          gsap.to(s, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out',
            scrollTrigger: { trigger: s, start: 'top 88%', once: true },
            onComplete: function () { gsap.set(s, { clearProps: 'transform,opacity,visibility' }); } });
        });
      }
      return function () { gsap.set(steps, { clearProps: 'opacity,transform,visibility' }); };
    });

    // 3) One handoff (desktop only): the statement slides up over the briefly pinned dark section.
    mm.add(MOTION + ' and (min-width: 900px) and (min-height: 600px)', function () {
      var dark = $('#what');
      if (!dark || dark.offsetHeight > window.innerHeight * 0.95) return; // too tall to pin cleanly
      var len = function () { return '+=' + dark.offsetHeight; };
      ScrollTrigger.create({ trigger: dark, start: 'top top', end: len, pin: true, pinSpacing: false, invalidateOnRefresh: true });
      gsap.to($('.wrap', dark), {
        opacity: 0.4, scale: 0.98, transformOrigin: '50% 0%', ease: 'none',
        scrollTrigger: { trigger: dark, start: 'top top', end: len, scrub: true, invalidateOnRefresh: true }
      });
    });

    // 4) Gallery: thin arrows or swipe, seamless loop, slide always moves in the arrow's direction.
    mm.add({ motion: MOTION, reduce: '(prefers-reduced-motion: reduce)' }, function (c) {
      var g = $('[data-gallery]'); if (!g) return;
      var instant = !c.conditions.motion;
      var frame = $('.gal-frame', g), slides = $$('.gal-slide', g), n = slides.length;
      var cap = $('.gal-cap', g), count = $('.gal-count', g), bar = $('.gal-bar span', g);
      var prevB = $('.gal-prev', g), nextB = $('.gal-next', g);
      var idx = 0, tl = null, D = instant ? 0 : 0.65;
      var pad = function (k) { return (k < 10 ? '0' : '') + k; };
      gsap.set(bar, { width: (100 / n) + '%' });
      function label() {
        cap.textContent = slides[idx].getAttribute('data-cap');
        count.textContent = pad(idx + 1) + ' / ' + pad(n);
        gsap.to(bar, { xPercent: idx * 100, duration: D * 0.8, ease: 'power2.out', overwrite: 'auto' });
        slides.forEach(function (s, i) { s.setAttribute('aria-hidden', i === idx ? 'false' : 'true'); });
      }
      slides.forEach(function (s, i) { gsap.set(s, { xPercent: 0, autoAlpha: i === 0 ? 1 : 0 }); });
      label();
      function finish() { if (tl) { var t = tl; tl = null; t.progress(1); t.kill(); } }
      // dir: +1 next (new slide enters from the right), -1 previous (enters from the left).
      function go(dir, fromCur, fromNext) {
        finish();
        var cur = slides[idx], to = (idx + dir + n) % n, nx = slides[to];
        slides.forEach(function (s) { if (s !== cur && s !== nx) gsap.set(s, { autoAlpha: 0, xPercent: 0 }); });
        gsap.set(nx, { autoAlpha: 1, xPercent: fromNext != null ? fromNext : dir * 100 });
        gsap.set(cur, { xPercent: fromCur || 0 });
        idx = to; label();
        tl = gsap.timeline({ onComplete: function () { gsap.set(cur, { autoAlpha: 0, xPercent: 0 }); tl = null; } });
        tl.to(cur, { xPercent: -dir * 100, duration: D, ease: 'power3.inOut' }, 0)
          .to(nx, { xPercent: 0, duration: D, ease: 'power3.inOut' }, 0);
      }
      var onPrev = function () { go(-1); }, onNext = function () { go(1); };
      var onKey = function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      };
      prevB.addEventListener('click', onPrev); nextB.addEventListener('click', onNext);
      frame.addEventListener('keydown', onKey);

      // Swipe / drag: the slide follows the finger, then completes or snaps back.
      var sx = 0, sy = 0, dx = 0, t0 = 0, drag = false, down = false, nb = null, nbDir = 0;
      function onDown(e) {
        if (e.target.closest('.gal-arrow') || (e.pointerType === 'mouse' && e.button !== 0)) return;
        finish(); down = true; drag = false; sx = e.clientX; sy = e.clientY; dx = 0; t0 = performance.now();
      }
      function onMove(e) {
        if (!down) return;
        var mx = e.clientX - sx, my = e.clientY - sy;
        if (!drag) {
          if (Math.abs(mx) < 8) return;
          if (Math.abs(my) > Math.abs(mx)) { down = false; return; } // vertical scroll wins
          drag = true; try { frame.setPointerCapture(e.pointerId); } catch (x) {}
        }
        dx = mx;
        var w = frame.clientWidth, pct = dx / w * 100, d = dx < 0 ? 1 : -1;
        if (d !== nbDir) {
          if (nb) gsap.set(nb, { autoAlpha: 0, xPercent: 0 });
          nbDir = d; nb = slides[(idx + d + n) % n];
        }
        gsap.set(slides[idx], { xPercent: pct });
        gsap.set(nb, { autoAlpha: 1, xPercent: d * 100 + pct });
      }
      function onUp() {
        if (!down) return; down = false;
        if (!drag) return;
        var w = frame.clientWidth, pct = dx / w * 100, v = Math.abs(dx) / Math.max(1, performance.now() - t0);
        var d = nbDir, cur = slides[idx], other = nb;
        nb = null; nbDir = 0;
        if (Math.abs(dx) > w * 0.18 || v > 0.5) {
          go(d, pct, d * 100 + pct);
        } else {
          tl = gsap.timeline({ onComplete: function () { gsap.set(other, { autoAlpha: 0, xPercent: 0 }); tl = null; } });
          tl.to(cur, { xPercent: 0, duration: instant ? 0 : 0.35, ease: 'power2.out' }, 0)
            .to(other, { xPercent: d * 100, duration: instant ? 0 : 0.35, ease: 'power2.out' }, 0);
        }
        drag = false;
      }
      frame.addEventListener('pointerdown', onDown);
      frame.addEventListener('pointermove', onMove);
      frame.addEventListener('pointerup', onUp);
      frame.addEventListener('pointercancel', onUp);
      window.__townesGallery = { go: go, index: function () { return idx; } }; // used by local tests only

      return function () {
        finish();
        prevB.removeEventListener('click', onPrev); nextB.removeEventListener('click', onNext);
        frame.removeEventListener('keydown', onKey);
        frame.removeEventListener('pointerdown', onDown); frame.removeEventListener('pointermove', onMove);
        frame.removeEventListener('pointerup', onUp); frame.removeEventListener('pointercancel', onUp);
      };
    });

    // 5) FAQ accordion (unchanged behavior): button + region, single open, instant for reduced motion.
    mm.add({ motion: MOTION, reduce: '(prefers-reduced-motion: reduce)' }, function (c) {
      var instant = !c.conditions.motion;
      var items = $$('.faq-item').map(function (el) {
        return { el: el, btn: $('.faq-q', el), panel: $('.faq-a', el), inner: $('.faq-a-in', el), icon: $('.faq-ic', el), tl: null, open: false };
      });
      if (!items.length) return;
      function setA11y(it, open) {
        it.btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) { it.panel.removeAttribute('aria-hidden'); it.panel.removeAttribute('inert'); }
        else { it.panel.setAttribute('aria-hidden', 'true'); it.panel.setAttribute('inert', ''); }
      }
      items.forEach(function (it) {
        it.open = false; setA11y(it, false);
        gsap.set(it.panel, { height: 0 }); gsap.set(it.inner, { autoAlpha: 0 }); gsap.set(it.icon, { rotation: 0 });
      });
      function refresh() { ScrollTrigger.refresh(); }
      function openItem(it) {
        if (it.tl) it.tl.kill();
        it.open = true; setA11y(it, true);
        it.tl = gsap.timeline({ onComplete: function () { gsap.set(it.panel, { height: 'auto' }); refresh(); } });
        it.tl.to(it.panel, { height: 'auto', duration: instant ? 0 : 0.35, ease: 'power2.out', overwrite: 'auto' }, 0)
             .to(it.inner, { autoAlpha: 1, duration: instant ? 0 : 0.35, ease: 'power2.out', overwrite: 'auto' }, 0)
             .to(it.icon, { rotation: 45, duration: instant ? 0 : 0.35, ease: 'power2.out', overwrite: 'auto' }, 0);
      }
      function closeItem(it) {
        if (it.tl) it.tl.kill();
        it.open = false; setA11y(it, false);
        it.tl = gsap.timeline({ onComplete: refresh });
        it.tl.to(it.panel, { height: 0, duration: instant ? 0 : 0.3, ease: 'power2.inOut', overwrite: 'auto' }, 0)
             .to(it.inner, { autoAlpha: 0, duration: instant ? 0 : 0.22, ease: 'power2.inOut', overwrite: 'auto' }, 0)
             .to(it.icon, { rotation: 0, duration: instant ? 0 : 0.3, ease: 'power2.inOut', overwrite: 'auto' }, 0);
      }
      var handlers = items.map(function (it) {
        var h = function () {
          if (it.open) { closeItem(it); return; }
          items.forEach(function (o) { if (o !== it && o.open) closeItem(o); });
          openItem(it);
        };
        it.btn.addEventListener('click', h); return h;
      });
      return function () { items.forEach(function (it, i) { it.btn.removeEventListener('click', handlers[i]); if (it.tl) it.tl.kill(); }); };
    });

    // Re-measure after images and fonts settle.
    var refresh = function () { ScrollTrigger.refresh(); };
    window.addEventListener('load', refresh, { once: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    $$('img[loading="lazy"]').forEach(function (im) { if (!im.complete) im.addEventListener('load', refresh, { once: true }); });
  });
})();
