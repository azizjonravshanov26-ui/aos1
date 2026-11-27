/* ==========================================================
   AI FUTURE — interactions & animations
   ========================================================== */
(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ---------------- Loading screen ---------------- */
  const loader = $('#loader');
  const loaderBar = $('#loaderBar');
  const loaderPercent = $('#loaderPercent');
  let loadProgress = 0, loaderRunning = false;

  function runLoader() {
    if (loaderRunning || !loader || loader.classList.contains('hidden')) return;
    if (reducedMotion) { finishLoader(); return; }
    loaderRunning = true;
    const start = performance.now();
    const duration = 1300;
    function step(now) {
      const t = Math.min((now - start) / duration, 1);
      loadProgress = Math.round((1 - Math.pow(1 - t, 3)) * 100);
      loaderBar.style.width = loadProgress + '%';
      loaderPercent.textContent = loadProgress;
      if (t < 1) requestAnimationFrame(step);
      else setTimeout(finishLoader, 220);
    }
    requestAnimationFrame(step);
  }
  function finishLoader() {
    if (!loader || loader.classList.contains('hidden')) return;
    loader.classList.add('hidden');
    document.body.classList.add('loaded');
    revealHeroWords();
  }
  window.addEventListener('load', () => {
    if (loader && !loader.classList.contains('hidden')) runLoader();
  });
  setTimeout(() => { if (loader && !loader.classList.contains('hidden')) runLoader(); }, 1800);

  /* ---------------- Reveal on scroll ---------------- */
  const revealSelectors = '.reveal, .reveal-left, .reveal-right, .reveal-scale';
  const revealEls = $$(revealSelectors);
  revealEls.forEach(el => {
    if (el.style.getPropertyValue('--delay') === '' && el.hasAttribute('data-delay')) {
      el.style.setProperty('--delay', (parseFloat(el.dataset.delay) * 0.12).toFixed(2) + 's');
    }
  });

  function revealHeroWords() {
    $$('.hero__title .word').forEach(w => w.classList.add('is-visible'));
  }

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(el => {
      if (!el.classList.contains('word')) revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  /* ---------------- Scroll progress, navbar, parallax ---------------- */
  const navbar = $('#navbar');
  const progress = $('#scrollProgress');
  const parallaxEls = $$('[data-parallax]');
  let ticking = false;

  function onScroll() {
    const y = window.scrollY || window.pageYOffset;
    navbar.classList.toggle('scrolled', y > 40);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    if (!reducedMotion) {
      parallaxEls.forEach(el => {
        const factor = parseFloat(el.dataset.parallax) || 0.2;
        el.style.transform = 'translate3d(0,' + (y * factor).toFixed(1) + 'px,0)';
      });
    }
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* ---------------- Active navigation link ---------------- */
  const navLinks = $$('.nav-link');
  const sections = ['home', 'about', 'ai', 'robots', 'cities', 'tech', 'faq', 'feedback']
    .map(id => document.getElementById(id)).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === '#' + id));
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(s => navObserver.observe(s));
  }

  /* ---------------- Mobile menu ---------------- */
  const menuToggle = $('#menuToggle');
  const navContainer = $('#navLinks');
  function closeMenu() {
    navContainer.classList.remove('open');
    menuToggle.classList.remove('active');
    menuToggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
  }
  menuToggle.addEventListener('click', () => {
    const open = !navContainer.classList.contains('open');
    navContainer.classList.toggle('open', open);
    menuToggle.classList.toggle('active', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  });
  $$('#navLinks a').forEach(a => a.addEventListener('click', closeMenu));
  window.addEventListener('resize', () => { if (window.innerWidth > 980) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* ---------------- Cursor following glow ---------------- */
  const cursorGlow = $('#cursorGlow');
  if (finePointer && !reducedMotion && cursorGlow) {
    window.addEventListener('mousemove', e => {
      cursorGlow.style.left = e.clientX + 'px';
      cursorGlow.style.top = e.clientY + 'px';
      cursorGlow.style.opacity = '1';
    }, { passive: true });
    document.addEventListener('mouseleave', () => { cursorGlow.style.opacity = '0'; });
  }

  /* ---------------- Hero particle canvas ---------------- */
  const canvas = $('#particleCanvas');
  if (canvas && !reducedMotion) {
    const ctx = canvas.getContext('2d');
    let particles = [];
    let w = 0, h = 0, dpr = 1, raf = null;

    function resizeCanvas() {
      const rect = canvas.parentElement.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width; h = rect.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = w < 700 ? 34 : w < 1100 ? 55 : 80;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - .5) * .32, vy: (Math.random() - .5) * .32,
        r: Math.random() * 1.7 + .5,
        a: Math.random() * .5 + .2,
        hue: Math.random() > .5 ? '125,211,252' : '192,132,252'
      }));
    }

    function drawParticles() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + p.hue + ',' + p.a + ')';
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(' + p.hue + ',.7)';
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x, dy = p.y - q.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < 13000) {
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(125,180,255,' + (0.11 * (1 - dist2 / 13000)) + ')';
            ctx.lineWidth = .6;
            ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(drawParticles);
    }
    resizeCanvas();
    drawParticles();
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resizeCanvas, 200);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { cancelAnimationFrame(raf); raf = null; }
      else if (!raf) drawParticles();
    });
  }

  /* ---------------- Animated counters ---------------- */
  const counters = $$('[data-count]');
  function animateCounter(el) {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const duration = 1400;
    const start = performance.now();
    const format = n => Number.isInteger(target) ? Math.round(n) : n.toFixed(1);
    function frame(now) {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = format(target * eased) + suffix;
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  if ('IntersectionObserver' in window) {
    const countObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { animateCounter(entry.target); obs.unobserve(entry.target); }
      });
    }, { threshold: .6 });
    counters.forEach(c => countObserver.observe(c));
  } else counters.forEach(animateCounter);

  /* ---------------- 3D tilt cards ---------------- */
  if (finePointer && !reducedMotion && window.innerWidth > 900) {
    $$('.tilt').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - .5;
        const py = (e.clientY - r.top) / r.height - .5;
        card.style.transition = 'transform .12s ease-out, border-color .35s, box-shadow .35s';
        card.style.transform = 'perspective(900px) rotateX(' + (-py * 9).toFixed(2) + 'deg) rotateY(' + (px * 9).toFixed(2) + 'deg) translateY(-6px)';
      });
      card.addEventListener('mouseleave', () => {
        card.style.transition = '';
        card.style.transform = '';
      });
    });
  }

  /* ---------------- Robot showcase tabs ---------------- */
  const robotMainImg = $('#robotMainImg');
  const robotTabs = $$('.robot-tab');
  robotTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      if (tab.classList.contains('active')) return;
      robotTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      $('#robotTitle').textContent = tab.dataset.title;
      $('#robotDesc').textContent = tab.dataset.desc;
      $('#robotTag').textContent = tab.dataset.tag;
      $('#robotCounter').textContent = String(index + 1).padStart(2, '0');
      if (robotMainImg) {
        const next = new Image();
        const swap = () => {
          robotMainImg.style.opacity = '0';
          setTimeout(() => {
            robotMainImg.src = tab.dataset.img;
            robotMainImg.style.opacity = '1';
          }, 180);
        };
        next.onload = swap;
        next.onerror = swap;
        next.src = tab.dataset.img;
      }
    });
  });

  /* ---------------- FAQ accordion ---------------- */
  $$('.faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const willOpen = !item.classList.contains('open');
      $$('.faq-item').forEach(i => {
        i.classList.remove('open');
        $('.faq-q', i).setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ---------------- Tech search + filters ---------------- */
  const searchInput = $('#techSearch');
  const techCards = $$('.tech-card');
  const filterButtons = $$('.filter');
  const noResults = $('#noResults');
  let activeFilter = 'all';

  function applyTechFilters() {
    const query = (searchInput ? searchInput.value : '').trim().toLocaleLowerCase('uz');
    let visible = 0;
    techCards.forEach(card => {
      const matchesFilter = activeFilter === 'all' || card.dataset.category === activeFilter;
      const haystack = (card.textContent + ' ' + (card.querySelector('.tech-card__cat')?.textContent || '')).toLocaleLowerCase('uz');
      const matchesQuery = !query || haystack.includes(query);
      const show = matchesFilter && matchesQuery;
      card.classList.toggle('hidden', !show);
      if (show) { card.classList.add('is-visible'); visible++; }
    });
    noResults.classList.toggle('show', visible === 0);
  }
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      applyTechFilters();
    });
  });
  if (searchInput) searchInput.addEventListener('input', applyTechFilters);

  /* ---------------- Info modal ---------------- */
  const modal = $('#infoModal');
  const modalTitle = $('#modalTitle');
  const modalText = $('#modalText');
  function openModal(title, text) {
    modalTitle.textContent = title;
    modalText.textContent = text;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }
  $$('.card-link').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.ai-card');
      openModal($('h3', card).textContent, btn.dataset.info);
    });
  });
  $$('[data-close-modal]').forEach(el => el.addEventListener('click', closeModal));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  /* ---------------- Telegram integration ---------------- */
  const TELEGRAM_TOKEN = '9221340635:AAE7x3kvAWaqdxdy5GFylcRxt7w2WwDQoog';
  const TELEGRAM_CHAT = '-1005917192182';
  const TELEGRAM_ENDPOINT = 'https://api.telegram.org/bot' + TELEGRAM_TOKEN + '/sendMessage';

  const topicLabels = {
    ai: 'Sun\'iy intellekt',
    robots: 'Robotlar',
    cities: 'Kelajak shaharlari',
    tech: 'Texnologiyalar',
    other: 'Boshqa'
  };

  function tgEscape(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  async function sendToTelegram(text) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(TELEGRAM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT,
          text: text,
          parse_mode: 'HTML',
          disable_web_page_preview: true
        }),
        signal: controller.signal
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        throw new Error(result.description || 'HTTP ' + response.status);
      }
      return true;
    } finally {
      clearTimeout(timeout);
    }
  }

  function setStatus(el, message, color) {
    el.style.color = color;
    el.textContent = message;
  }
  function clearStatusLater(el, delay) {
    setTimeout(() => { el.textContent = ''; }, delay);
  }

  /* ---------------- Forms ---------------- */
  const feedbackForm = $('#feedbackForm');
  const formStatus = $('#formStatus');
  const feedbackBtn = $('button[type="submit"]', feedbackForm);
  const originalBtnHTML = feedbackBtn.innerHTML;

  feedbackForm.addEventListener('submit', async e => {
    e.preventDefault();
    let valid = true;
    const fields = $$('input, select, textarea', feedbackForm);
    fields.forEach(field => {
      const ok = field.checkValidity() && field.value.trim() !== '';
      field.classList.toggle('error', !ok);
      if (!ok) valid = false;
    });
    if (!valid) {
      setStatus(formStatus, 'Iltimos, barcha maydonlarni to\'ldiring.', '#f87171');
      return;
    }

    const data = new FormData(feedbackForm);
    const message =
      '🤖 <b>AI FUTURE — yangi fikr</b>\n\n' +
      '👤 Ism: ' + tgEscape(data.get('name')) + '\n' +
      '📧 Email: ' + tgEscape(data.get('email')) + '\n' +
      '🏷 Mavzu: ' + tgEscape(topicLabels[data.get('topic')] || data.get('topic')) + '\n\n' +
      '💬 Xabar:\n' + tgEscape(data.get('message')) + '\n\n' +
      '🌐 Sahifa: ' + tgEscape(window.location.href) + '\n' +
      '🕐 Vaqt: ' + tgEscape(new Date().toLocaleString('uz-UZ'));

    feedbackBtn.disabled = true;
    feedbackBtn.textContent = 'Yuborilmoqda...';
    setStatus(formStatus, 'Xabaringiz Telegram kanaliga yuborilmoqda...', '#8fa4ff');

    try {
      await sendToTelegram(message);
      setStatus(formStatus, 'Rahmat! Xabaringiz yuborildi. Tez orada javob beramiz. ✓', '#4ade80');
      feedbackForm.reset();
      clearStatusLater(formStatus, 7000);
    } catch (err) {
      console.error('Telegram yuborish xatosi:', err);
      setStatus(formStatus, 'Yuborish amalga oshmadi: ' + (err.name === 'AbortError' ? 'vaqt tugadi' : 'tarmoq xatosi') + '. Qaytadan urinib ko\'ring.', '#f87171');
    } finally {
      feedbackBtn.disabled = false;
      feedbackBtn.innerHTML = originalBtnHTML;
    }
  });
  $$('input, select, textarea', feedbackForm).forEach(field => {
    field.addEventListener('input', () => {
      field.classList.remove('error');
      if (formStatus.textContent) formStatus.textContent = '';
    });
  });

  const newsletter = $('#newsletterForm');
  const newsletterStatus = $('#newsletterStatus');
  const newsBtn = $('button[type="submit"]', newsletter);
  newsletter.addEventListener('submit', async e => {
    e.preventDefault();
    const input = $('input', newsletter);
    if (!input.checkValidity() || !input.value.trim()) {
      newsletterStatus.textContent = 'To\'g\'ri email manzilini kiriting.';
      return;
    }
    const email = input.value.trim();
    newsBtn.disabled = true;
    newsletterStatus.textContent = 'Yuborilmoqda...';
    try {
      await sendToTelegram('📨 <b>AI FUTURE — yangi obuna</b>\n\nEmail: ' + tgEscape(email) + '\n🕐 ' + tgEscape(new Date().toLocaleString('uz-UZ')));
      newsletterStatus.textContent = 'Obuna bo\'ldingiz! Yangiliklar sizga yetib boradi. ✦';
      newsletter.reset();
      clearStatusLater(newsletterStatus, 6000);
    } catch (err) {
      console.error('Telegram yuborish xatosi:', err);
      newsletterStatus.textContent = 'Obuna amalga oshmadi, qaytadan urinib ko\'ring.';
    } finally {
      newsBtn.disabled = false;
    }
  });
})();
