(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Preloader Curtain (cycles ArtRays keywords like svet-expert.com)
     ------------------------------------------------------------------------ */
  const preloader = document.getElementById('preloader');
  const preloaderWord = document.getElementById('preloaderWord');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (preloader && preloaderWord) {
    const alreadySeen = sessionStorage.getItem('artrays_intro_seen') === '1';
    if (reducedMotion || alreadySeen) {
      preloader.classList.add('is-hidden');
    } else {
      const words = [
        'Освещение',
        'Архитектура',
        'Мосты и дороги',
        'Парки и фасады',
        'Art Rays'
      ];
      let idx = 0;
      const closePreloader = () => {
        preloader.classList.add('is-hidden');
        sessionStorage.setItem('artrays_intro_seen', '1');
        setTimeout(() => { preloader.style.display = 'none'; }, 700);
      };
      preloader.addEventListener('click', closePreloader);
      const timer = setInterval(() => {
        idx += 1;
        if (idx >= words.length) {
          clearInterval(timer);
          setTimeout(closePreloader, 180);
          return;
        }
        preloaderWord.style.opacity = '0';
        setTimeout(() => {
          preloaderWord.innerHTML = `${words[idx]}<span class="accent-dot">.</span>`;
          preloaderWord.style.opacity = '1';
        }, 90);
      }, 220);
    }
  }

  /* ------------------------------------------------------------------------
     2. Sticky Header Scroll State
     ------------------------------------------------------------------------ */
  const header = document.getElementById('siteHeader');
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------------------------------
     3. Top Drawers (Виды освещения, Связаться, Mobile Menu)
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
    document.querySelectorAll('[data-drawer-toggle]').forEach((btn) => {
      btn.setAttribute('aria-expanded', 'false');
    });
    if (backdrop) backdrop.classList.remove('is-open');
    if (header) header.classList.remove('drawer-open');
    document.body.classList.remove('no-scroll');
    activeDrawer = null;
  }

  function openDrawer(name, prefillTopic) {
    if (activeDrawer === name && !prefillTopic) {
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
    document.querySelectorAll(`[data-drawer-toggle="${name}"]`).forEach((btn) => {
      btn.setAttribute('aria-expanded', 'true');
    });
    activeDrawer = name;

    if (name === 'connect' && prefillTopic) {
      const commentField = target.querySelector('textarea[name="comment"]');
      if (commentField && !commentField.value.trim()) {
        commentField.value = `Интересует направление: ${prefillTopic}`;
      }
    }
  }

  document.querySelectorAll('[data-drawer-toggle]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openDrawer(btn.getAttribute('data-drawer-toggle'), btn.getAttribute('data-prefill'));
    });
  });

  if (backdrop) {
    backdrop.addEventListener('click', closeAllDrawers);
  }

  document.querySelectorAll('[data-close-drawer]').forEach((el) => {
    el.addEventListener('click', closeAllDrawers);
  });

  // Hover image preview inside Services top drawer
  const previewImg = document.getElementById('drawerPreviewImg');
  const previewCaption = document.getElementById('drawerPreviewCaption');
  document.querySelectorAll('.drawer-service-link').forEach((link) => {
    const updatePreview = () => {
      document.querySelectorAll('.drawer-service-link').forEach((l) => l.classList.remove('is-active'));
      link.classList.add('is-active');
      if (previewImg && link.dataset.img) previewImg.src = link.dataset.img;
      if (previewCaption && link.dataset.desc) previewCaption.textContent = link.dataset.desc;
    };
    link.addEventListener('mouseenter', updatePreview);
    link.addEventListener('focus', updatePreview);
    link.addEventListener('click', () => {
      closeAllDrawers();
    });
  });

  /* ------------------------------------------------------------------------
     4. Stages of Work (Interactive 5-stage switcher)
     ------------------------------------------------------------------------ */
  const stageTabs = Array.from(document.querySelectorAll('.stage-tab'));
  const stagePanels = Array.from(document.querySelectorAll('.stage-panel'));

  function activateStage(index) {
    const safeIdx = ((index % stageTabs.length) + stageTabs.length) % stageTabs.length;
    stageTabs.forEach((tab, i) => {
      const active = i === safeIdx;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    stagePanels.forEach((panel, i) => {
      panel.classList.toggle('is-active', i === safeIdx);
    });
  }

  stageTabs.forEach((tab, i) => {
    tab.addEventListener('click', () => activateStage(i));
  });

  document.querySelectorAll('[data-stage-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = stageTabs.findIndex((t) => t.classList.contains('is-active'));
      const delta = parseInt(btn.getAttribute('data-stage-step'), 10) || 1;
      activateStage(current + delta);
    });
  });

  /* ------------------------------------------------------------------------
     5. Portfolio Filters & Case Detail Modal
     ------------------------------------------------------------------------ */
  const filterButtons = Array.from(document.querySelectorAll('[data-case-filter]'));
  const caseCards = Array.from(document.querySelectorAll('.case-card'));

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-case-filter');
      filterButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      caseCards.forEach((card) => {
        const match = cat === 'all' || card.getAttribute('data-category') === cat;
        card.classList.toggle('is-hidden', !match);
      });
    });
  });

  const caseModal = document.getElementById('modalCase');
  const caseModalTitle = document.getElementById('modalCaseTitle');
  const caseModalBody = document.getElementById('modalCaseBody');

  document.querySelectorAll('[data-open-case]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.case-card');
      if (!card || !caseModal || !caseModalTitle || !caseModalBody) return;
      const title = card.getAttribute('data-case-title') || '';
      const img = card.getAttribute('data-case-img') || '';
      const scope = card.getAttribute('data-case-scope') || '';
      const points = (card.getAttribute('data-case-points') || '').split('|').filter(Boolean);

      caseModalTitle.textContent = title;
      caseModalBody.innerHTML =
        `<img src="${img}" alt="${title}" class="case-modal__img" />` +
        `<p>${scope}</p>` +
        `<h4>Состав работ и инженерные решения</h4>` +
        `<ul class="case-modal__list">${points.map((p) => `<li>${p}</li>`).join('')}</ul>` +
        `<div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:20px;">` +
        `<button type="button" class="btn btn--primary" id="caseModalOrderBtn">Запросить расчёт по аналогу</button>` +
        `</div>`;

      const orderBtn = document.getElementById('caseModalOrderBtn');
      if (orderBtn) {
        orderBtn.addEventListener('click', () => {
          closeModals();
          openDrawer('connect', title);
        });
      }

      caseModal.classList.add('is-open');
      document.body.classList.add('no-scroll');
    });
  });

  /* ------------------------------------------------------------------------
     6. Legal & Case Modals
     ------------------------------------------------------------------------ */
  const modals = {
    privacy: document.getElementById('modalPrivacy'),
    terms: document.getElementById('modalTerms'),
    caseDetail: caseModal
  };

  function closeModals() {
    Object.values(modals).forEach((m) => m && m.classList.remove('is-open'));
    if (!activeDrawer) document.body.classList.remove('no-scroll');
  }

  document.querySelectorAll('[data-open-modal]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const m = modals[btn.getAttribute('data-open-modal')];
      if (!m) return;
      m.classList.add('is-open');
      document.body.classList.add('no-scroll');
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeModals);
  });

  Object.values(modals).forEach((m) => {
    if (!m) return;
    m.addEventListener('click', (e) => {
      if (e.target === m) closeModals();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModals();
      closeAllDrawers();
    }
  });

  /* ------------------------------------------------------------------------
     7. Real Form Delivery (FormSubmit AJAX -> info@artrays.ru + mailto fallback)
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.file-drop input[type="file"]').forEach((input) => {
    input.addEventListener('change', () => {
      const label = input.closest('.file-drop')?.querySelector('.file-drop__name');
      if (label) {
        label.textContent = input.files?.[0]?.name || 'Прикрепить файл (ТЗ, проект, чертежи)';
      }
    });
  });

  document.querySelectorAll('form[data-inquiry-form]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = form.querySelector('.form__status');
      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn ? submitBtn.textContent : 'Отправить';

      const formData = new FormData(form);
      const name = (formData.get('name') || '').toString().trim();
      const phone = (formData.get('phone') || '').toString().trim();
      const email = (formData.get('email') || '').toString().trim();
      const topic = (formData.get('topic') || 'Заказать проект').toString().trim();
      const comment = (formData.get('comment') || '').toString().trim();
      const fileInput = form.querySelector('input[type="file"]');
      const fileName = fileInput?.files?.[0]?.name || '';

      const mailtoHref =
        `mailto:info@artrays.ru?subject=${encodeURIComponent('ArtRays — ' + topic)}` +
        `&body=${encodeURIComponent(
          `Имя: ${name}\nТелефон: ${phone}\nEmail: ${email || '—'}\nТема: ${topic}\nФайл: ${fileName || '—'}\n\nКомментарий:\n${comment}`
        )}`;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Отправляем…';
      }

      const payload = new FormData();
      payload.append('Имя', name);
      payload.append('Телефон', phone);
      payload.append('Email', email || 'Не указан');
      payload.append('Тема заявки', topic);
      payload.append('Комментарий', comment || '—');
      payload.append('_subject', `ArtRays: ${topic} (${name || phone})`);
      payload.append('_template', 'table');
      payload.append('_captcha', 'false');
      if (fileInput?.files?.[0]) {
        payload.append('attachment', fileInput.files[0]);
      }

      let delivered = false;
      try {
        const resp = await fetch('https://formsubmit.co/ajax/info@artrays.ru', {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: payload
        });
        if (resp.ok) {
          delivered = true;
        }
      } catch (_err) {
        delivered = false;
      }

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }

      if (status) {
        if (delivered) {
          status.innerHTML =
            `Спасибо, <strong>${name || 'коллега'}</strong>! Заявка по теме «${topic}» отправлена на <strong>info@artrays.ru</strong>. ` +
            `Мы свяжемся с вами по номеру ${phone}.`;
        } else {
          status.innerHTML =
            `Не удалось отправить автоматически (проверьте сеть). Вы можете сразу открыть готовое письмо: ` +
            `<a href="${mailtoHref}" style="color:#ff763b;text-decoration:underline;">отправить на info@artrays.ru</a> ` +
            `или позвонить <a href="tel:+74955325352" style="color:#ff763b;text-decoration:underline;">+7 495 532 53 52</a>.`;
        }
        status.classList.add('is-visible');
      }

      if (delivered) {
        form.reset();
        const fileLabel = form.querySelector('.file-drop__name');
        if (fileLabel) fileLabel.textContent = 'Прикрепить файл (ТЗ, проект, чертежи)';
      }
    });
  });

  /* ------------------------------------------------------------------------
     7. Safe Scroll Reveal (Observer with immediate viewport check)
     ------------------------------------------------------------------------ */
  if (!reducedMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-reveal');
    const items = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 }
    );
    items.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        el.classList.add('is-visible');
      } else {
        observer.observe(el);
      }
    });
  }
})();
