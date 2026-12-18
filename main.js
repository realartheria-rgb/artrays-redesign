(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (hasGsap) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  /* ------------------------------------------------------------------------
     1. Deliberate Cinematic Rounded-Curtain Preloader (~3.4s, svet-expert.com)
     ------------------------------------------------------------------------ */
  const preloader = document.getElementById('loadingScreen');
  const preloaderWord = document.getElementById('loadingWord');
  const preloaderCurve = document.getElementById('loadingCurve');
  const preloaderFill = document.getElementById('loadingFill');
  const preloaderPct = document.getElementById('loadingPct');

  if (preloader && preloaderWord) {
    const words = [
      'Освещение',
      'Архитектура',
      'Мосты и дороги',
      'Парки и фасады',
      'Памятники и ОКН',
      'Art Rays'
    ];
    if (reducedMotion) {
      preloader.style.display = 'none';
    } else {
      let dismissed = false;
      let idx = 0;
      const stepMs = 460;
      const totalSteps = words.length;

      const updateProgress = (step) => {
        const pct = Math.min(100, Math.round((step / totalSteps) * 100));
        if (preloaderFill) preloaderFill.style.width = `${pct}%`;
        if (preloaderPct) preloaderPct.textContent = `${String(pct).padStart(2, '0')}%`;
      };
      updateProgress(1);

      const dismiss = () => {
        if (dismissed) return;
        dismissed = true;
        clearInterval(timer);
        updateProgress(totalSteps);
        if (hasGsap) {
          const tl = window.gsap.timeline({
            onComplete: () => { preloader.style.display = 'none'; }
          });
          tl.to(preloaderCurve, { height: 0, duration: 0.95, ease: 'power4.inOut' }, 0)
            .to(preloader, { yPercent: -115, duration: 1.0, ease: 'power4.inOut' }, 0)
            .fromTo('.once-in', { y: 44, opacity: 0.15 }, { y: 0, opacity: 1, duration: 0.95, stagger: 0.1, ease: 'expo.out' }, 0.3);
        } else {
          preloader.style.display = 'none';
        }
      };

      preloader.addEventListener('click', dismiss);

      const timer = setInterval(() => {
        idx += 1;
        if (idx >= totalSteps) {
          clearInterval(timer);
          setTimeout(dismiss, 520);
          return;
        }
        preloaderWord.classList.add('is-fading');
        setTimeout(() => {
          preloaderWord.innerHTML = `${words[idx]}<span>.</span>`;
          preloaderWord.classList.remove('is-fading');
          updateProgress(idx + 1);
        }, 160);
      }, stepMs);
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
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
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

    // 4A. Pinned Hero Clip-Path Light-Beam Morph + Flying Directions (desktop >= 1024px)
    mm.add('(min-width: 1024px)', () => {
      const heroStage = document.querySelector('.hero-stage');
      const beamClip = document.getElementById('heroBeamClip');
      const beamAura = document.getElementById('heroBeamAura');
      const arrival = document.getElementById('heroArrival');
      const visualWrap = document.getElementById('heroVisualWrap');
      const leftItems = window.gsap.utils.toArray('.fly-item--left');
      const rightItems = window.gsap.utils.toArray('.fly-item--right');
      const pills = window.gsap.utils.toArray('.fly-pill');

      if (!heroStage || !beamClip) return;

      const heroTl = window.gsap.timeline({
        scrollTrigger: {
          trigger: heroStage,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.65
        }
      });

      // Phase 1 (0 -> 0.45): H1 fades out, fullscreen hero morphs into diagonal light-beam slash!
      heroTl
        .to(arrival, { opacity: 0, y: -64, duration: 0.22, ease: 'none' }, 0)
        .fromTo(
          beamClip,
          { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)' },
          { clipPath: 'polygon(53.5% 17%, 61.5% 17%, 46.5% 83%, 38.5% 83%)', duration: 0.48, ease: 'power2.inOut' },
          0.02
        )
        .to(beamAura, { opacity: 1, duration: 0.4, ease: 'power1.out' }, 0.12)
        // Phase 2 (0.22 -> 0.62): Monumental directions fly in from left & right around the beam!
        .fromTo(
          leftItems,
          { xPercent: -140, opacity: 0 },
          { xPercent: 0, opacity: 1, stagger: 0.04, duration: 0.36, ease: 'power3.out' },
          0.2
        )
        .fromTo(
          rightItems,
          { xPercent: 140, opacity: 0 },
          { xPercent: 0, opacity: 1, stagger: 0.04, duration: 0.36, ease: 'power3.out' },
          0.2
        )
        .fromTo(
          pills,
          { y: 70, opacity: 0 },
          { y: 0, opacity: 1, stagger: 0.03, duration: 0.28, ease: 'power2.out' },
          0.36
        )
        // Phase 3 (0.76 -> 1.0): Recede smoothly as Portfolio rises from below
        .to([visualWrap, '.hero-fly-layer'], { scale: 0.86, opacity: 0.15, duration: 0.24, ease: 'none' }, 0.76);
    });

    // 4B. Hovering flying directions swaps the image inside the diagonal light-beam window!
    const heroImg = document.getElementById('heroBeamImg');
    const defaultHeroSrc = heroImg ? heroImg.getAttribute('src') : '';
    document.querySelectorAll('.fly-item[data-hero-img]').forEach((item) => {
      item.addEventListener('mouseenter', () => {
        if (!heroImg) return;
        const src = item.getAttribute('data-hero-img');
        if (src && heroImg.getAttribute('src') !== src) {
          heroImg.setAttribute('src', src);
        }
      });
      item.addEventListener('mouseleave', () => {
        if (heroImg && defaultHeroSrc) {
          heroImg.setAttribute('src', defaultHeroSrc);
        }
      });
    });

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

  function closeAllDrawers() {
    Object.values(drawers).forEach((el) => el && el.classList.remove('is-open'));
    document.querySelectorAll('[data-drawer-toggle]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    if (backdrop) backdrop.classList.remove('is-open');
    if (header) header.classList.remove('drawer-open');
    document.body.classList.remove('no-scroll');
    activeDrawer = null;
  }

  function openDrawer(name, prefill) {
    if (activeDrawer === name && !prefill) {
      closeAllDrawers();
      return;
    }
    closeAllDrawers();
    const target = drawers[name];
    if (!target) return;
    target.classList.add('is-open');
    if (backdrop) backdrop.classList.add('is-open');
    if (header) header.classList.add('drawer-open');
    document.body.classList.add('no-scroll');
    document.querySelectorAll(`[data-drawer-toggle="${name}"]`).forEach((b) => b.setAttribute('aria-expanded', 'true'));
    activeDrawer = name;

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

  function closeModals() {
    Object.values(modals).forEach((m) => m && m.classList.remove('is-open'));
    if (!activeDrawer) document.body.classList.remove('no-scroll');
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
        `<img src="${img}" alt="${title}" />` +
        `<p>${scope}</p>` +
        `<h4>Состав работ и инженерные решения</h4>` +
        `<ul>${points.map((p) => `<li>${p}</li>`).join('')}</ul>` +
        `<button type="button" class="wipe-btn wipe-btn--lg" id="caseOrderBtn">Обсудить аналогичный объект →</button>`;

      document.getElementById('caseOrderBtn')?.addEventListener('click', () => {
        closeModals();
        openDrawer('connect', title);
      });

      caseModal.classList.add('is-open');
      document.body.classList.add('no-scroll');
    });
  });

  document.querySelectorAll('[data-open-modal]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const m = modals[btn.getAttribute('data-open-modal')];
      if (!m) return;
      m.classList.add('is-open');
      document.body.classList.add('no-scroll');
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
      try {
        const res = await fetch('https://formsubmit.co/ajax/info@artrays.ru', {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: payload
        });
        ok = res.ok;
      } catch (_err) {
        ok = false;
      }

      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = origText; }
      if (status) {
        status.innerHTML = ok
          ? `Спасибо, <strong>${name || 'коллега'}</strong>! Заявка по теме «${topic}» отправлена на <strong>info@artrays.ru</strong>. Свяжемся с вами по номеру ${phone}.`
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
