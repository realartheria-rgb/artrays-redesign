(() => {
  'use strict';

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (hasGsap) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  /* ------------------------------------------------------------------------
     1. Cinematic ART RAYS SVG Motion Preloader (8-ray spring + prism sweep)
     ------------------------------------------------------------------------ */
  const preloader = document.getElementById('loadingScreen');
  const preloaderCurve = document.getElementById('loadingCurve');
  const preloaderSvg = document.getElementById('art-rays-preloader-svg');

  if (preloader && preloaderSvg) {
    if (reducedMotion) {
      preloader.style.display = 'none';
    } else {
      const SVG_NS = 'http://www.w3.org/2000/svg';
      const X_ANCHORS = [14, 78, 142, 206];
      const BASELINE_Y = 142;
      const RAY_COUNT = 8;
      const COPPER_INDEX = 3;

      const raysGroup = document.getElementById('preloader-emblem-rays');
      const maskRaysGroup = document.getElementById('preloader-mask-rays');
      const prismBeam = document.getElementById('preloader-prism-beam');
      const wmPaths = Array.from(preloaderSvg.querySelectorAll('.pl-wm-path'));

      const rays = [];
      for (let i = 0; i < RAY_COUNT; i++) {
        const t = 1 - i / 7;
        const targetY = [
          BASELINE_Y - t * 64,
          BASELINE_Y - t * 128,
          BASELINE_Y - t * 64,
          BASELINE_Y - t * 128
        ];
        const poly = document.createElementNS(SVG_NS, 'polyline');
        poly.setAttribute('stroke-width', '4.4');
        poly.setAttribute('stroke-linecap', 'round');
        poly.setAttribute('stroke-linejoin', 'round');
        poly.setAttribute('fill', 'none');
        poly.setAttribute('stroke', i === COPPER_INDEX ? '#ff4e16' : '#ffffff');
        if (i === COPPER_INDEX) {
          poly.setAttribute('filter', 'url(#preloader-copper-glow)');
        }
        const maskPoly = document.createElementNS(SVG_NS, 'polyline');
        raysGroup.appendChild(poly);
        maskRaysGroup.appendChild(maskPoly);
        rays.push({ index: i, t, targetY, poly, maskPoly, morph: 0, morphVel: 0, morphTarget: 0, draw: 0 });
      }

      const wordmarkItems = wmPaths.map((pathEl) => {
        const len = pathEl.getTotalLength();
        const group = pathEl.closest('.pl-letter');
        const letterIdx = parseInt(group.getAttribute('data-letter'), 10);
        pathEl.style.strokeDasharray = `${len} ${len}`;
        pathEl.style.strokeDashoffset = `${len}`;
        return { el: pathEl, len, letterIdx };
      });

      const easeOutExpo = (x) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x));
      const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      const clamp01 = (v) => Math.max(0, Math.min(1, v));

      let dismissed = false;
      let rafId = null;
      let beamActive = false;
      let beamX = -260;
      const startTime = performance.now();
      let lastTime = startTime;

      const dismiss = () => {
        if (dismissed) return;
        dismissed = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (hasGsap) {
          const tl = window.gsap.timeline({
            onComplete: () => { preloader.style.display = 'none'; }
          });
          tl.to(preloaderCurve, { height: 0, duration: 0.85, ease: 'power4.inOut' }, 0)
            .to(preloader, { yPercent: -115, duration: 0.9, ease: 'power4.inOut' }, 0)
            .fromTo('.once-in', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.1, ease: 'expo.out' }, 0.28);
        } else {
          preloader.style.display = 'none';
        }
      };

      preloader.addEventListener('click', dismiss);

      const tick = (now) => {
        if (dismissed) return;
        const dt = Math.min(0.033, (now - lastTime) / 1000);
        lastTime = now;
        const elapsed = (now - startTime) / 1000;

        // Phase A: Horizon baseline
        const baseRay = rays[7];
        baseRay.draw = easeOutExpo(clamp01(elapsed / 0.45));
        baseRay.morphTarget = 1;

        // Phase B: Accent ray ignites
        const copperRay = rays[COPPER_INDEX];
        copperRay.draw = easeOutExpo(clamp01((elapsed - 0.2) / 0.55));
        copperRay.morphTarget = elapsed >= 0.35 ? 1 : 0;
        copperRay.poly.style.opacity = clamp01(copperRay.draw * 1.4).toFixed(3);

        // Phase C: Harmonic cascade
        rays.forEach((ray) => {
          if (ray.index === 7 || ray.index === COPPER_INDEX) return;
          const dist = Math.abs(ray.index - COPPER_INDEX);
          const delay = 0.4 + dist * 0.065;
          ray.draw = easeOutExpo(clamp01((elapsed - (delay - 0.1)) / 0.48));
          ray.morphTarget = elapsed >= delay ? 1 : 0;
        });

        // Phase D: Wordmark stroke reveal
        wordmarkItems.forEach((item) => {
          const delay = 0.65 + item.letterIdx * 0.08;
          const eased = easeInOutCubic(clamp01((elapsed - delay) / 0.52));
          item.el.style.strokeDashoffset = `${(item.len * (1 - eased)).toFixed(2)}`;
        });

        // Phase E: Optical prism sweep
        if (elapsed >= 1.25 && !beamActive && beamX < 0) {
          beamActive = true;
          prismBeam.setAttribute('opacity', '1');
        }
        if (beamActive) {
          beamX += 980 * dt;
          prismBeam.setAttribute('x', beamX.toFixed(1));
          if (beamX > 880) {
            beamActive = false;
            prismBeam.setAttribute('opacity', '0');
          }
        }

        // Update ray spring physics
        rays.forEach((ray) => {
          const stiffness = ray.index === COPPER_INDEX ? 175 : 155;
          const damping = ray.index === COPPER_INDEX ? 15 : 13.5;
          const force = (ray.morphTarget - ray.morph) * stiffness;
          ray.morphVel = (ray.morphVel + force * dt) * Math.exp(-damping * dt);
          ray.morph += ray.morphVel * dt;

          const y0 = BASELINE_Y + (ray.targetY[0] - BASELINE_Y) * ray.morph;
          const y1 = BASELINE_Y + (ray.targetY[1] - BASELINE_Y) * ray.morph;
          const y2 = BASELINE_Y + (ray.targetY[2] - BASELINE_Y) * ray.morph;
          const y3 = BASELINE_Y + (ray.targetY[3] - BASELINE_Y) * ray.morph;

          const pts = `${X_ANCHORS[0]},${y0.toFixed(2)} ${X_ANCHORS[1]},${y1.toFixed(2)} ${X_ANCHORS[2]},${y2.toFixed(2)} ${X_ANCHORS[3]},${y3.toFixed(2)}`;
          ray.poly.setAttribute('points', pts);
          ray.maskPoly.setAttribute('points', pts);

          const approxLen =
            Math.hypot(X_ANCHORS[1] - X_ANCHORS[0], y1 - y0) +
            Math.hypot(X_ANCHORS[2] - X_ANCHORS[1], y2 - y1) +
            Math.hypot(X_ANCHORS[3] - X_ANCHORS[2], y3 - y2);

          if (ray.draw >= 0.999) {
            ray.poly.style.strokeDasharray = 'none';
            ray.poly.style.strokeDashoffset = '0';
          } else if (ray.index === 7) {
            const visible = approxLen * ray.draw;
            const gap = approxLen - visible;
            ray.poly.style.strokeDasharray = `${visible.toFixed(1)} ${approxLen.toFixed(1)}`;
            ray.poly.style.strokeDashoffset = `${(-gap * 0.5).toFixed(1)}`;
          } else {
            const visible = approxLen * ray.draw;
            ray.poly.style.strokeDasharray = `${visible.toFixed(1)} ${approxLen.toFixed(1)}`;
            ray.poly.style.strokeDashoffset = '0';
          }
        });

        if (elapsed >= 2.25) {
          dismiss();
          return;
        }
        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    }
  }

  /* ------------------------------------------------------------------------
     1B. Smooth Multi-Page Transition Curtain (Level 1 <-> Level 2 <-> Level 3)
     ------------------------------------------------------------------------ */
  const pageCurtain = document.getElementById('pageCurtain');
  window.addEventListener('pageshow', () => {
    if (pageCurtain) pageCurtain.classList.remove('is-active');
  });
  if (pageCurtain && !reducedMotion) {
    document.querySelectorAll('a[href]').forEach((a) => {
      const href = a.getAttribute('href') || '';
      if (
        !href ||
        href.startsWith('#') ||
        href.startsWith('mailto:') ||
        href.startsWith('tel:') ||
        href.startsWith('http') ||
        a.target === '_blank'
      ) {
        return;
      }
      a.addEventListener('click', (e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
        e.preventDefault();
        pageCurtain.classList.add('is-active');
        setTimeout(() => {
          window.location.href = href;
        }, 320);
      });
    });
  }

  /* ------------------------------------------------------------------------
     1C. Level-2 Catalog Filters + Copy Requisites Helper
     ------------------------------------------------------------------------ */
  const filterPills = Array.from(document.querySelectorAll('[data-filter-cat]'));
  const catalogCards = Array.from(document.querySelectorAll('.catalog-card[data-cat]'));
  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const cat = pill.getAttribute('data-filter-cat');
      filterPills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-pressed', String(active));
      });
      catalogCards.forEach((card) => {
        const match = cat === 'all' || card.getAttribute('data-cat') === cat;
        card.classList.toggle('is-hidden', !match);
      });
    });
  });

  const copyReqBtn = document.getElementById('copyRequisitesBtn');
  if (copyReqBtn) {
    copyReqBtn.addEventListener('click', async () => {
      const text = 'ООО «АПБ «Арт Рэйс»\nИНН 9718229925\nОГРН 1237700471227\n107076, Россия, г. Москва, ул. Краснобогатырская, д. 44, с. 1\nТел.: +7 495 532 53 52\nEmail: info@artrays.ru';
      try {
        await navigator.clipboard.writeText(text);
        const orig = copyReqBtn.textContent;
        copyReqBtn.textContent = 'Реквизиты скопированы ✓';
        setTimeout(() => { copyReqBtn.textContent = orig; }, 2200);
      } catch (_err) {
        /* ignore */
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. Sticky Header + Top Scroll Progress Bar
     ------------------------------------------------------------------------ */
  const header = document.getElementById('siteHeader');
  const progressBar = document.getElementById('scrollProgressBar');

  const updateScrollChrome = () => {
    const y = window.scrollY || 0;
    if (header) header.classList.toggle('is-scrolled', y > 28);
    if (progressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, y / maxScroll))})`;
    }
  };
  window.addEventListener('scroll', updateScrollChrome, { passive: true });
  updateScrollChrome();

  /* ------------------------------------------------------------------------
     3. Studio Cursor Follower (GSAP quickTo)
     ------------------------------------------------------------------------ */
  const cursorBadge = document.getElementById('cursorBadge');
  if (cursorBadge && hasGsap && window.matchMedia('(hover: hover) and (min-width: 1024px)').matches) {
    const moveX = window.gsap.quickTo(cursorBadge, 'left', { duration: 0.28, ease: 'power3.out' });
    const moveY = window.gsap.quickTo(cursorBadge, 'top', { duration: 0.28, ease: 'power3.out' });
    window.addEventListener('mousemove', (e) => {
      moveX(e.clientX);
      moveY(e.clientY);
    }, { passive: true });

    document.querySelectorAll('[data-cursor]').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        cursorBadge.textContent = el.getAttribute('data-cursor') || 'Смотреть';
        window.gsap.to(cursorBadge, { scale: 1, opacity: 1, duration: 0.26, ease: 'power3.out' });
      });
      el.addEventListener('mouseleave', () => {
        window.gsap.to(cursorBadge, { scale: 0, opacity: 0, duration: 0.22, ease: 'power2.in' });
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. GSAP ScrollTrigger Choreography (svet-expert.com signature motion!)
     ------------------------------------------------------------------------ */
  if (hasGsap && !reducedMotion) {
    const mm = window.gsap.matchMedia();

    // 4A. Hero Clean Parallax Scrub (locks painted oil canvas to photo!)
    const heroPaintLayer = document.querySelector('.hero-clean__paint-layer') || document.querySelector('.hero-clean__media img');
    if (heroPaintLayer) {
      window.gsap.fromTo(
        heroPaintLayer,
        { scale: 1.02, yPercent: 0 },
        {
          scale: 1.12,
          yPercent: 8,
          ease: 'none',
          scrollTrigger: { trigger: '.hero-clean', start: 'top top', end: 'bottom top', scrub: true }
        }
      );
    }

    // 4A-2. Full-Width Cinema Break Scroll Aperture Expand
    const cinemaViewport = document.getElementById('showreelViewport');
    if (cinemaViewport) {
      window.gsap.fromTo(
        cinemaViewport,
        { clipPath: 'inset(5% 6% 5% 6% round 14px)', scale: 0.96 },
        {
          clipPath: 'inset(0% 0% 0% 0% round 0px)',
          scale: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '#showreel',
            start: 'top 88%',
            end: 'top 25%',
            scrub: 0.6
          }
        }
      );
    }

    // 4B. Staggered Scroll Reveals for Sections, Cards, Lists
    window.gsap.utils.toArray('.section__head, .project-band__info, .dual-card, .home-teaser-list li, .dir-row').forEach((el, i) => {
      window.gsap.fromTo(
        el,
        { y: 32, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 90%', once: true }
        }
      );
    });

    window.gsap.utils.toArray('.plate').forEach((plate, i) => {
      window.gsap.fromTo(
        plate,
        { y: 44, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          delay: (i % 2) * 0.12,
          ease: 'power3.out',
          scrollTrigger: { trigger: plate, start: 'top 88%', once: true }
        }
      );
      const media = plate.querySelector('.plate__media');
      const img = plate.querySelector('.plate__media img');
      if (media) {
        window.gsap.fromTo(
          media,
          { clipPath: 'inset(14% 0% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 1.0,
            ease: 'power3.out',
            scrollTrigger: { trigger: plate, start: 'top 88%', once: true }
          }
        );
      }
      if (img) {
        window.gsap.fromTo(
          img,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: 'none',
            scrollTrigger: { trigger: plate, start: 'top bottom', end: 'bottom top', scrub: true }
          }
        );
      }
    });

    // Staggered dual-list items & footer columns
    window.gsap.utils.toArray('.dual-list').forEach((list) => {
      const items = list.querySelectorAll('li');
      window.gsap.fromTo(
        items,
        { x: -18, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.07,
          ease: 'power2.out',
          scrollTrigger: { trigger: list, start: 'top 88%', once: true }
        }
      );
    });

    const footerCols = window.gsap.utils.toArray('.footer__top > div');
    if (footerCols.length) {
      window.gsap.fromTo(
        footerCols,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.footer', start: 'top 92%', once: true }
        }
      );
    }

    // 4C. Animated drawing hairlines (width/scaleX 0 -> 1 on viewport enter)
    window.gsap.utils.toArray('.project-band__top-line, .dir-row__border').forEach((line) => {
      window.gsap.fromTo(
        line,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: line, start: 'top 92%', once: true }
        }
      );
    });

    // 4D. Editorial plates gentle parallax scrub
    window.gsap.utils.toArray('.plate--offset').forEach((plate) => {
      window.gsap.fromTo(
        plate,
        { y: 40 },
        {
          y: -24,
          ease: 'none',
          scrollTrigger: { trigger: plate, start: 'top bottom', end: 'bottom top', scrub: 0.8 }
        }
      );
    });

    // 4E. Opposite-direction kinetic marquee scrubbed by scroll (exact svet-expert.com bf()!)
    const trackLeft = document.getElementById('kineticLeft');
    const trackRight = document.getElementById('kineticRight');
    const kineticSec = document.getElementById('kineticSection');
    if (kineticSec && trackLeft && trackRight) {
      window.gsap.fromTo(
        trackLeft,
        { xPercent: 0 },
        {
          xPercent: -22,
          ease: 'none',
          scrollTrigger: { trigger: kineticSec, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
        }
      );
      window.gsap.fromTo(
        trackRight,
        { xPercent: -24 },
        {
          xPercent: 0,
          ease: 'none',
          scrollTrigger: { trigger: kineticSec, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
        }
      );
    }

    // 4F. Manifesto progressive light-up on scroll ("Эпоха освещения")
    window.gsap.utils.toArray('.manifesto-line').forEach((line) => {
      window.ScrollTrigger.create({
        trigger: line,
        start: 'top 82%',
        onEnter: () => line.classList.add('is-lit'),
        onEnterBack: () => line.classList.add('is-lit')
      });
    });

    // 4G. Skyline & Production image subtle scrub parallax
    const skylineImg = document.querySelector('.skyline-parallax img');
    if (skylineImg) {
      window.gsap.fromTo(
        skylineImg,
        { scale: 1.08, yPercent: -4 },
        {
          scale: 1,
          yPercent: 4,
          ease: 'none',
          scrollTrigger: { trigger: '.skyline-parallax', start: 'top bottom', end: 'bottom top', scrub: true }
        }
      );
    }

    // 4H. Count-up KPI numbers in Production block
    document.querySelectorAll('[data-count-to]').forEach((el) => {
      const target = parseInt(el.getAttribute('data-count-to'), 10);
      const prefix = el.getAttribute('data-prefix') || '';
      const suffix = el.getAttribute('data-suffix') || '';
      const obj = { val: 0 };
      window.ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          window.gsap.to(obj, {
            val: target,
            duration: 1.4,
            ease: 'power3.out',
            onUpdate: () => {
              el.textContent = `${prefix}${Math.round(obj.val)}${suffix}`;
            }
          });
        }
      });
    });
  } else {
    // Fallback if reduced-motion: light all manifesto lines immediately
    document.querySelectorAll('.manifesto-line').forEach((l) => l.classList.add('is-lit'));
  }

  /* ------------------------------------------------------------------------
     4I-0. Interactive Oil-Painting Brushstroke Canvas on Hero Photo
     ------------------------------------------------------------------------ */
  const heroOilCanvas = document.getElementById('heroOilCanvas');
  const heroPaintSource = document.getElementById('heroPaintSource');
  const heroOilReset = document.getElementById('heroOilReset');
  const heroSectionForPaint = document.getElementById('begin');

  if (heroOilCanvas && heroPaintSource && heroSectionForPaint && !reducedMotion) {
    const octx = heroOilCanvas.getContext('2d');
    const sampleCanvas = document.createElement('canvas');
    const sctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    let samplePixels = null;
    let sw = 0;
    let sh = 0;
    let cw = 0;
    let ch = 0;
    let lastPx = null;
    let lastPy = null;
    let lastAngle = -0.35;
    let strokeCount = 0;
    let resetShown = false;

    const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

    // Draw source image using exact CSS object-fit: cover; object-position: center 52%
    const rebuildSampleBuffer = () => {
      const natW = heroPaintSource.naturalWidth;
      const natH = heroPaintSource.naturalHeight;
      if (!natW || !natH || !cw || !ch) return;

      // Sample buffer at half resolution for fast lookups
      const scaleDown = Math.min(1, 900 / cw);
      sw = Math.max(1, Math.round(cw * scaleDown));
      sh = Math.max(1, Math.round(ch * scaleDown));
      sampleCanvas.width = sw;
      sampleCanvas.height = sh;

      const imgRatio = natW / natH;
      const boxRatio = sw / sh;
      let sx = 0, sy = 0, sWidth = natW, sHeight = natH;
      if (imgRatio > boxRatio) {
        sWidth = natH * boxRatio;
        sx = (natW - sWidth) * 0.5;
      } else {
        sHeight = natW / boxRatio;
        sy = (natH - sHeight) * 0.52;
      }
      sctx.drawImage(heroPaintSource, sx, sy, sWidth, sHeight, 0, 0, sw, sh);
      try {
        samplePixels = sctx.getImageData(0, 0, sw, sh).data;
      } catch (err) {
        // Fallback when opened over file:// where canvas may be tainted
        samplePixels = null;
      }
    };

    const resizeOil = () => {
      const rect = heroOilCanvas.parentElement.getBoundingClientRect();
      const nw = Math.max(1, Math.floor(rect.width));
      const nh = Math.max(1, Math.floor(rect.height));
      if (nw === cw && nh === ch) return;

      // Preserve existing painted strokes on resize
      let snapshot = null;
      if (cw > 0 && ch > 0 && strokeCount > 0) {
        snapshot = document.createElement('canvas');
        snapshot.width = cw;
        snapshot.height = ch;
        snapshot.getContext('2d').drawImage(heroOilCanvas, 0, 0);
      }

      cw = heroOilCanvas.width = nw;
      ch = heroOilCanvas.height = nh;
      if (snapshot) {
        octx.drawImage(snapshot, 0, 0, nw, nh);
      }
      rebuildSampleBuffer();
    };

    const sampleColor = (x, y) => {
      if (samplePixels && sw > 0 && sh > 0) {
        const ix = clamp(Math.floor((x / cw) * sw), 0, sw - 1);
        const iy = clamp(Math.floor((y / ch) * sh), 0, sh - 1);
        const idx = (iy * sw + ix) * 4;
        const r = samplePixels[idx];
        const g = samplePixels[idx + 1];
        const b = samplePixels[idx + 2];
        // Slight oil-pigment richness & warmth boost
        const avg = (r + g + b) / 3;
        const sat = 1.38;
        return [
          clamp(Math.round(avg + (r - avg) * sat + 10), 0, 255),
          clamp(Math.round(avg + (g - avg) * sat + 4), 0, 255),
          clamp(Math.round(avg + (b - avg) * sat - 4), 0, 255)
        ];
      }
      // Graceful warm architectural palette fallback
      const t = clamp(y / Math.max(1, ch), 0, 1);
      return [
        Math.round(160 - t * 90 + (Math.random() - 0.5) * 35),
        Math.round(98 - t * 58 + (Math.random() - 0.5) * 24),
        Math.round(52 - t * 30 + (Math.random() - 0.5) * 18)
      ];
    };

    // Draw one rich multi-bristle impasto oil brushstroke along movement vector
    const paintStroke = (x, y, angle, speed) => {
      const len = clamp(24 + speed * 0.9 + Math.random() * 20, 24, 68);
      const thick = clamp(16 + Math.random() * 14 - speed * 0.08, 13, 30);
      const jitterAngle = angle + (Math.random() - 0.5) * 0.24;

      const [r, g, b] = sampleColor(x, y);
      // Slight painterly pigment shift per dab
      const shift = (Math.random() - 0.5) * 24;
      const br = clamp(Math.round(r + shift), 0, 255);
      const bg = clamp(Math.round(g + shift * 0.72), 0, 255);
      const bb = clamp(Math.round(b + shift * 0.45), 0, 255);

      octx.save();
      octx.translate(x, y);
      octx.rotate(jitterAngle);

      // 1) Deep impasto edge shadow (paint thickness relief)
      octx.fillStyle = `rgba(${Math.max(0, br - 36)},${Math.max(0, bg - 30)},${Math.max(0, bb - 24)},0.34)`;
      octx.beginPath();
      octx.ellipse(1.5, 2.5, len * 0.52, thick * 0.5, 0, 0, Math.PI * 2);
      octx.fill();

      // 2) Thick opaque oil paint body
      octx.fillStyle = `rgba(${br},${bg},${bb},0.78)`;
      octx.beginPath();
      octx.ellipse(0, 0, len * 0.5, thick * 0.46, 0, 0, Math.PI * 2);
      octx.fill();

      // 3) Hog-bristle ridges pulled along the stroke
      const bristles = 6;
      for (let i = 0; i < bristles; i++) {
        const f = i / (bristles - 1) - 0.5;
        const oy = f * thick * 0.82;
        const delta = (i % 2 === 0 ? 1 : -1) * (14 + Math.random() * 18);
        const tr = clamp(Math.round(br + delta), 0, 255);
        const tg = clamp(Math.round(bg + delta * 0.85), 0, 255);
        const tb = clamp(Math.round(bb + delta * 0.65), 0, 255);
        octx.strokeStyle = `rgba(${tr},${tg},${tb},${(0.45 + Math.random() * 0.35).toFixed(2)})`;
        octx.lineWidth = 1.6 + Math.random() * 2.2;
        octx.lineCap = 'round';
        octx.beginPath();
        const x0 = -len * (0.44 + Math.random() * 0.08);
        const x1 = len * (0.44 + Math.random() * 0.1);
        octx.moveTo(x0, oy + (Math.random() - 0.5) * 1.4);
        octx.quadraticCurveTo(0, oy + (Math.random() - 0.5) * 3.2, x1, oy + (Math.random() - 0.5) * 1.6);
        octx.stroke();
      }

      // 4) Glossy wet-oil specular ridge highlight
      const hr = clamp(br + 48, 0, 255);
      const hg = clamp(bg + 38, 0, 255);
      const hb = clamp(bb + 26, 0, 255);
      octx.strokeStyle = `rgba(${hr},${hg},${hb},0.32)`;
      octx.lineWidth = 1.4;
      octx.lineCap = 'round';
      octx.beginPath();
      octx.moveTo(-len * 0.32, -thick * 0.24);
      octx.quadraticCurveTo(0, -thick * 0.32, len * 0.28, -thick * 0.18);
      octx.stroke();

      octx.restore();

      strokeCount += 1;
      if (!resetShown && strokeCount >= 12 && heroOilReset) {
        resetShown = true;
        heroOilReset.classList.add('is-visible');
      }
    };

    const handlePaintMove = (clientX, clientY) => {
      if (!cw || !ch) resizeOil();
      const rect = heroOilCanvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / Math.max(1, rect.width)) * cw;
      const y = ((clientY - rect.top) / Math.max(1, rect.height)) * ch;
      if (x < -40 || x > cw + 40 || y < -40 || y > ch + 40) return;

      if (lastPx === null || lastPy === null) {
        lastPx = x;
        lastPy = y;
        paintStroke(x, y, lastAngle, 8);
        return;
      }

      const dx = x - lastPx;
      const dy = y - lastPy;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) return;

      const angle = Math.atan2(dy, dx);
      lastAngle = angle;

      // Interpolate along fast cursor sweeps so strokes remain seamless and lush
      const steps = Math.min(8, Math.max(1, Math.floor(dist / 12)));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const ix = lastPx + dx * t + (Math.random() - 0.5) * 6;
        const iy = lastPy + dy * t + (Math.random() - 0.5) * 6;
        paintStroke(ix, iy, angle, dist);
        // Subtle companion dab offset for fuller canvas coverage
        if (Math.random() < 0.55) {
          paintStroke(
            ix + (Math.random() - 0.5) * 26,
            iy + (Math.random() - 0.5) * 26,
            angle + (Math.random() - 0.5) * 0.32,
            dist * 0.7
          );
        }
      }

      lastPx = x;
      lastPy = y;
    };

    heroSectionForPaint.addEventListener('pointermove', (e) => {
      handlePaintMove(e.clientX, e.clientY);
    }, { passive: true });

    heroSectionForPaint.addEventListener('pointerleave', () => {
      lastPx = null;
      lastPy = null;
    }, { passive: true });

    if (heroOilReset) {
      heroOilReset.addEventListener('click', (e) => {
        e.stopPropagation();
        octx.clearRect(0, 0, cw, ch);
        strokeCount = 0;
        resetShown = false;
        lastPx = null;
        lastPy = null;
        heroOilReset.classList.remove('is-visible');
      });
    }

    if (heroPaintSource.complete) {
      resizeOil();
    } else {
      heroPaintSource.addEventListener('load', resizeOil, { once: true });
      resizeOil();
    }
    window.addEventListener('resize', resizeOil, { passive: true });
  }

  /* ------------------------------------------------------------------------
     4I. Full-Width Showreel Progress + Ambient Light + Hero Volumetric Canvas
     ------------------------------------------------------------------------ */
  const heroBgVideo = document.getElementById('heroBgVideo');
  const showreelProgressBar = document.getElementById('showreelProgressBar');
  if (heroBgVideo) {
    heroBgVideo.muted = true;
    heroBgVideo.defaultMuted = true;
    heroBgVideo.playsInline = true;
    heroBgVideo.loop = true;

    heroBgVideo.addEventListener('timeupdate', () => {
      const dur = heroBgVideo.duration || 93.23;
      const cur = heroBgVideo.currentTime || 0;
      if (showreelProgressBar) {
        showreelProgressBar.style.width = `${Math.min(100, (cur / dur) * 100).toFixed(2)}%`;
      }
    });

    if (reducedMotion) {
      heroBgVideo.pause();
    } else {
      const startPlay = () => {
        const p = heroBgVideo.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      };
      if (heroBgVideo.readyState >= 2) {
        startPlay();
      } else {
        heroBgVideo.addEventListener('canplay', startPlay, { once: true });
      }
    }
  }

  const ambientLight = document.getElementById('ambientLight');
  if (ambientLight && !reducedMotion) {
    window.addEventListener('pointermove', (e) => {
      ambientLight.style.setProperty('--mouse-x', `${((e.clientX / window.innerWidth) * 100).toFixed(1)}%`);
      ambientLight.style.setProperty('--mouse-y', `${((e.clientY / window.innerHeight) * 100).toFixed(1)}%`);
    }, { passive: true });
  }

  const lightCanvas = document.getElementById('heroLightCanvas');
  if (lightCanvas && !reducedMotion) {
    const ctx = lightCanvas.getContext('2d');
    let w = 0;
    let h = 0;
    let mx = 0.55;
    let my = 0.42;
    let tmx = 0.55;
    let tmy = 0.42;

    const resize = () => {
      const rect = lightCanvas.parentElement.getBoundingClientRect();
      w = lightCanvas.width = Math.max(1, Math.floor(rect.width));
      h = lightCanvas.height = Math.max(1, Math.floor(rect.height));
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const heroEl = document.getElementById('begin');
    if (heroEl) {
      heroEl.addEventListener('pointermove', (e) => {
        const r = heroEl.getBoundingClientRect();
        tmx = (e.clientX - r.left) / Math.max(1, r.width);
        tmy = (e.clientY - r.top) / Math.max(1, r.height);
      }, { passive: true });
    }

    const motes = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 0.037) % 1,
      y: (i * 0.071) % 1,
      r: 0.8 + (i % 3) * 0.7,
      vy: 0.00018 + (i % 4) * 0.00008,
      vx: ((i % 2 === 0 ? 1 : -1) * 0.00006),
      a: 0.18 + (i % 5) * 0.08
    }));

    const drawLight = (now) => {
      mx += (tmx - mx) * 0.06;
      my += (tmy - my) * 0.06;
      ctx.clearRect(0, 0, w, h);

      // Volumetric architectural light beams
      const pulse = 0.85 + Math.sin(now * 0.0012) * 0.15;
      const cx = w * mx;
      const cy = h * my;

      const spot = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.42);
      spot.addColorStop(0, `rgba(255, 118, 59, ${(0.18 * pulse).toFixed(3)})`);
      spot.addColorStop(0.45, `rgba(255, 78, 22, ${(0.07 * pulse).toFixed(3)})`);
      spot.addColorStop(1, 'rgba(255, 78, 22, 0)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, w, h);

      // Diagonal architectural beam sweep
      ctx.save();
      ctx.translate(w * 0.62 + (mx - 0.5) * 90, -h * 0.1);
      ctx.rotate(0.32 + (mx - 0.5) * 0.08);
      const beamGrad = ctx.createLinearGradient(0, 0, 0, h * 1.3);
      beamGrad.addColorStop(0, 'rgba(255, 118, 59, 0.14)');
      beamGrad.addColorStop(0.6, 'rgba(255, 78, 22, 0.04)');
      beamGrad.addColorStop(1, 'rgba(255, 78, 22, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(-60, 0);
      ctx.lineTo(60, 0);
      ctx.lineTo(260, h * 1.3);
      ctx.lineTo(-260, h * 1.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Floating light motes
      motes.forEach((m) => {
        m.y -= m.vy;
        m.x += m.vx;
        if (m.y < 0) m.y = 1;
        if (m.x < 0) m.x = 1;
        if (m.x > 1) m.x = 0;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 180, 130, ${m.a})`;
        ctx.fill();
      });

      requestAnimationFrame(drawLight);
    };
    requestAnimationFrame(drawLight);
  }

  if (!reducedMotion && window.matchMedia('(hover: hover) and (min-width: 1024px)').matches) {
    // 3D Tilt + Spotlight Glow on .plate and .dual-card
    document.querySelectorAll('.plate, .dual-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / Math.max(1, r.width);
        const py = (e.clientY - r.top) / Math.max(1, r.height);
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        if (card.classList.contains('plate')) {
          const rx = (0.5 - py) * 5;
          const ry = (px - 0.5) * 6;
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        }
      });
      card.addEventListener('pointerleave', () => {
        if (card.classList.contains('plate')) {
          card.style.transform = '';
        }
      });
    });

    // Magnetic pull on .wipe-btn
    document.querySelectorAll('.wipe-btn').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
        btn.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. Cursor-Follow Floating Image Directory (exact svet-expert.com vf()!)
     ------------------------------------------------------------------------ */
  const floatPreview = document.getElementById('dirFloatPreview');
  const floatPreviewImg = document.getElementById('dirFloatPreviewImg');
  const dirRows = document.querySelectorAll('.dir-row');

  if (floatPreview && floatPreviewImg && dirRows.length && window.matchMedia('(hover: hover) and (min-width: 1024px)').matches) {
    const movePreviewX = hasGsap ? window.gsap.quickTo(floatPreview, 'left', { duration: 0.32, ease: 'power3.out' }) : null;
    const movePreviewY = hasGsap ? window.gsap.quickTo(floatPreview, 'top', { duration: 0.32, ease: 'power3.out' }) : null;

    dirRows.forEach((row) => {
      row.addEventListener('mouseenter', (e) => {
        const src = row.getAttribute('data-preview');
        if (src) floatPreviewImg.setAttribute('src', src);
        floatPreview.classList.add('is-visible');
        if (movePreviewX && movePreviewY) {
          movePreviewX(e.clientX + 210);
          movePreviewY(e.clientY);
        }
      });
      row.addEventListener('mousemove', (e) => {
        const x = Math.min(window.innerWidth - 200, e.clientX + 210);
        const y = Math.min(window.innerHeight - 150, Math.max(150, e.clientY));
        if (movePreviewX && movePreviewY) {
          movePreviewX(x);
          movePreviewY(y);
        } else {
          floatPreview.style.left = `${x}px`;
          floatPreview.style.top = `${y}px`;
        }
      });
      row.addEventListener('mouseleave', () => {
        floatPreview.classList.remove('is-visible');
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. Top Drawers (Виды освещения, Связаться, Mobile Menu)
     ------------------------------------------------------------------------ */
  const backdrop = document.getElementById('drawerBackdrop');
  const drawers = {
    services: document.getElementById('drawerServices'),
    connect: document.getElementById('drawerConnect'),
    mobile: document.getElementById('drawerMobile')
  };
  let activeDrawer = null;
  let lastFocused = null;

  function syncBurgerLabel(open) {
    document.querySelectorAll('[data-drawer-toggle="mobile"]').forEach((b) => {
      b.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    });
  }

  function closeAllDrawers() {
    const hadOpen = activeDrawer !== null;
    const restore = lastFocused;
    Object.values(drawers).forEach((el) => el && el.classList.remove('is-open'));
    document.querySelectorAll('[data-drawer-toggle]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    if (backdrop) backdrop.classList.remove('is-open');
    if (header) header.classList.remove('drawer-open');
    document.body.classList.remove('no-scroll');
    syncBurgerLabel(false);
    activeDrawer = null;
    lastFocused = null;
    if (hadOpen && restore && document.contains(restore)) restore.focus();
  }

  function openDrawer(name, prefill) {
    if (activeDrawer === name && !prefill) {
      closeAllDrawers();
      return;
    }
    closeAllDrawers();
    lastFocused = document.activeElement;
    const target = drawers[name];
    if (!target) return;
    target.classList.add('is-open');
    if (backdrop) backdrop.classList.add('is-open');
    if (header) header.classList.add('drawer-open');
    document.body.classList.add('no-scroll');
    document.querySelectorAll(`[data-drawer-toggle="${name}"]`).forEach((b) => b.setAttribute('aria-expanded', 'true'));
    activeDrawer = name;
    if (name === 'mobile') syncBurgerLabel(true);
    const firstFocusable = target.querySelector('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
    if (firstFocusable) firstFocusable.focus();

    if (name === 'connect' && prefill) {
      const comment = target.querySelector('textarea[name="comment"]');
      if (comment) comment.value = `Интересует направление: ${prefill}`;
    }
  }

  document.querySelectorAll('[data-drawer-toggle]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      openDrawer(el.getAttribute('data-drawer-toggle'), el.getAttribute('data-prefill'));
    });
  });

  if (backdrop) backdrop.addEventListener('click', closeAllDrawers);
  document.querySelectorAll('[data-close-drawer]').forEach((el) => el.addEventListener('click', closeAllDrawers));

  // Drawer Services live image preview
  const dPreviewImg = document.getElementById('drawerPreviewImg');
  const dPreviewCap = document.getElementById('drawerPreviewCaption');
  document.querySelectorAll('.drawer-service-link').forEach((link) => {
    const sync = () => {
      document.querySelectorAll('.drawer-service-link').forEach((l) => l.classList.remove('is-active'));
      link.classList.add('is-active');
      if (dPreviewImg && link.dataset.img) dPreviewImg.src = link.dataset.img;
      if (dPreviewCap && link.dataset.desc) dPreviewCap.textContent = link.dataset.desc;
    };
    link.addEventListener('mouseenter', sync);
    link.addEventListener('focus', sync);
    link.addEventListener('click', closeAllDrawers);
  });

  /* ------------------------------------------------------------------------
     7. Interactive Stages + Accordion (svet-expert.com .stages + .drop-down)
     ------------------------------------------------------------------------ */
  const stageBtns = Array.from(document.querySelectorAll('.stages-pag__btn'));
  const stageSlides = Array.from(document.querySelectorAll('.stage-slide'));
  const stagePhotos = Array.from(document.querySelectorAll('.stages-photo-frame img'));

  function setStage(idx) {
    stageBtns.forEach((b, i) => {
      const active = i === idx;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    stageSlides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
    stagePhotos.forEach((p, i) => p.classList.toggle('is-active', i === idx));
  }

  stageBtns.forEach((btn, i) => btn.addEventListener('click', () => setStage(i)));

  document.querySelectorAll('.acc-item__trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.acc-item');
      const group = item?.closest('.accordion');
      if (!item || !group) return;
      const wasOpen = item.classList.contains('is-open');
      group.querySelectorAll('.acc-item').forEach((el) => {
        el.classList.remove('is-open');
        el.querySelector('.acc-item__trigger')?.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ------------------------------------------------------------------------
     8. Case Detail & Legal Modals
     ------------------------------------------------------------------------ */
  const caseModal = document.getElementById('modalCase');
  const caseModalTitle = document.getElementById('modalCaseTitle');
  const caseModalBody = document.getElementById('modalCaseBody');
  const modals = {
    privacy: document.getElementById('modalPrivacy'),
    terms: document.getElementById('modalTerms'),
    caseDetail: caseModal
  };

  let lastModalFocus = null;

  function closeModals() {
    const anyOpen = Object.values(modals).some((m) => m && m.classList.contains('is-open'));
    const restore = lastModalFocus;
    Object.values(modals).forEach((m) => m && m.classList.remove('is-open'));
    if (!activeDrawer) document.body.classList.remove('no-scroll');
    lastModalFocus = null;
    if (anyOpen && restore && document.contains(restore)) restore.focus();
  }

  document.querySelectorAll('.plate[data-case-title]').forEach((plate) => {
    plate.addEventListener('click', () => {
      if (!caseModal || !caseModalTitle || !caseModalBody) return;
      const title = plate.getAttribute('data-case-title') || '';
      const img = plate.getAttribute('data-case-img') || '';
      const scope = plate.getAttribute('data-case-scope') || '';
      const points = (plate.getAttribute('data-case-points') || '').split('|').filter(Boolean);

      caseModalTitle.textContent = title;
      caseModalBody.innerHTML =
        `<img src="${esc(img)}" alt="${esc(title)}" />` +
        `<p>${esc(scope)}</p>` +
        `<h4>Состав работ и инженерные решения</h4>` +
        `<ul>${points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` +
        `<button type="button" class="wipe-btn wipe-btn--lg" id="caseOrderBtn">Обсудить аналогичный объект →</button>`;

      document.getElementById('caseOrderBtn')?.addEventListener('click', () => {
        closeModals();
        openDrawer('connect', title);
      });

      lastModalFocus = document.activeElement;
      caseModal.classList.add('is-open');
      document.body.classList.add('no-scroll');
      caseModal.querySelector('.modal__close')?.focus();
    });
  });

  document.querySelectorAll('[data-open-modal]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const m = modals[btn.getAttribute('data-open-modal')];
      if (!m) return;
      lastModalFocus = document.activeElement;
      m.classList.add('is-open');
      document.body.classList.add('no-scroll');
      m.querySelector('.modal__close')?.focus();
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', closeModals));
  Object.values(modals).forEach((m) => m && m.addEventListener('click', (e) => { if (e.target === m) closeModals(); }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModals(); closeAllDrawers(); } });

  /* ------------------------------------------------------------------------
     9. Real Form Delivery (FormSubmit AJAX -> info@artrays.ru + mailto fallback)
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.file-drop input[type="file"]').forEach((input) => {
    input.addEventListener('change', () => {
      const lbl = input.closest('.file-drop')?.querySelector('.file-drop__name');
      if (lbl) lbl.textContent = input.files?.[0]?.name || 'Прикрепить файл (ТЗ, проект, чертежи)';
    });
  });

  document.querySelectorAll('form[data-inquiry-form]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = form.querySelector('.form__status');
      const submitBtn = form.querySelector('button[type="submit"]');
      const origText = submitBtn ? submitBtn.textContent : 'Отправить';

      const fd = new FormData(form);
      const name = (fd.get('name') || '').toString().trim();
      const phone = (fd.get('phone') || '').toString().trim();
      const email = (fd.get('email') || '').toString().trim();
      const topic = (fd.get('topic') || 'Заказать проект').toString().trim();
      const comment = (fd.get('comment') || '').toString().trim();
      const fileInput = form.querySelector('input[type="file"]');

      const honey = fd.get('_honey');
      if (honey && String(honey).trim() !== '') {
        form.reset();
        return;
      }

      const mailtoHref =
        `mailto:info@artrays.ru?subject=${encodeURIComponent('ArtRays — ' + topic)}` +
        `&body=${encodeURIComponent(`Имя: ${name}\nТелефон: ${phone}\nEmail: ${email || '—'}\nТема: ${topic}\n\n${comment}`)}`;

      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Отправляем…'; }

      const payload = new FormData();
      payload.append('Имя', name);
      payload.append('Телефон', phone);
      payload.append('Email', email || 'Не указан');
      payload.append('Тема заявки', topic);
      payload.append('Комментарий', comment || '—');
      payload.append('_subject', `ArtRays: ${topic} (${name || phone})`);
      payload.append('_template', 'table');
      payload.append('_captcha', 'false');
      if (fileInput?.files?.[0]) payload.append('attachment', fileInput.files[0]);

      let ok = false;
      const ctrl = new AbortController();
      const netTimer = setTimeout(() => ctrl.abort(), 15000);
      try {
        const res = await fetch('https://formsubmit.co/ajax/info@artrays.ru', {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: payload,
          signal: ctrl.signal
        });
        ok = res.ok;
      } catch (_err) {
        ok = false;
      } finally {
        clearTimeout(netTimer);
      }

      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = origText; }
      if (status) {
        status.innerHTML = ok
          ? `Спасибо, <strong>${esc(name) || 'коллега'}</strong>! Заявка по теме «${esc(topic)}» отправлена на <strong>info@artrays.ru</strong>. Свяжемся с вами по номеру ${esc(phone)}.`
          : `Не удалось отправить автоматически. Откройте готовое письмо: <a href="${mailtoHref}" style="color:#ff763b;text-decoration:underline;">info@artrays.ru</a> или позвоните <a href="tel:+74955325352" style="color:#ff763b;text-decoration:underline;">+7 495 532 53 52</a>.`;
        status.classList.add('is-visible');
      }
      if (ok) {
        form.reset();
        const lbl = form.querySelector('.file-drop__name');
        if (lbl) lbl.textContent = 'Прикрепить файл (ТЗ, проект, чертежи)';
      }
    });
  });
})();
