(() => {
  // ===== 0. Always Start From Top on Refresh + Theme-Matched Preloader Curtain =====
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const navEntry = performance.getEntriesByType?.('navigation')?.[0];
  if (navEntry?.type === 'reload' && location.hash) {
    try { history.replaceState(null, '', location.pathname + location.search); } catch {}
  }
  function forceScrollTop() {
    if (location.hash) return;
    try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }
    catch { window.scrollTo(0, 0); }
  }
  forceScrollTop();

  const isCoarsePointer = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  let lastScrollTs = 0;

  const heroStats = [...document.querySelectorAll('.ln-hero [data-count]')];
  heroStats.forEach(el => {
    el.textContent = `0${el.dataset.suffix || ''}`;
  });
  let heroIntroDone = false;
  let isHeroInView = true;

  const preloader = document.getElementById('lnPreloader');
  const preCount = document.getElementById('lnPreCount');
  const preFill = document.getElementById('lnPreFill');
  const preStatus = document.getElementById('lnPreStatus');
  const preSkip = document.getElementById('lnPreSkip');
  let preFinished = false;
  let preRafId = 0;
  let preHoldTimer = null;

  function finishPreloader() {
    if (preFinished) return;
    preFinished = true;
    if (preRafId) { cancelAnimationFrame(preRafId); preRafId = 0; }
    if (preHoldTimer) { clearTimeout(preHoldTimer); preHoldTimer = null; }
    if (preloader) {
      preloader.classList.add('done');
      preloader.setAttribute('aria-hidden', 'true');
    }
    setTimeout(() => {
      document.body.classList.add('hero-entered');
    }, 220);
    setTimeout(() => {
      runHeroStatsCountUp();
    }, 620);
    setTimeout(() => {
      document.body.classList.add('hero-settled');
      updateScrollUI();
      startHeroAutoShowcase();
    }, 1650);
  }

  if (preloader) {
    const preDur = 2350;
    const preStart = performance.now();
    function tickPreloader(now) {
      if (preFinished) return;
      const t = Math.min(1, (now - preStart) / preDur);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const pct = Math.round(eased * 100);
      if (preCount) preCount.textContent = String(pct).padStart(2, '0');
      if (preFill) preFill.style.width = `${pct}%`;
      if (preStatus) {
        if (pct <= 38) preStatus.textContent = 'MENYIAPKAN PETA KOPI KELILING...';
        else if (pct <= 78) preStatus.textContent = 'MEMUAT 39 LAYAR HIGH-FIDELITY...';
        else preStatus.textContent = 'SIAP DIJELAJAHI ✦';
      }
      if (t < 1) {
        preRafId = requestAnimationFrame(tickPreloader);
      } else {
        preRafId = 0;
        preHoldTimer = setTimeout(finishPreloader, 420);
      }
    }
    preRafId = requestAnimationFrame(tickPreloader);
    preSkip?.addEventListener('click', finishPreloader);
  } else {
    document.body.classList.add('hero-entered', 'hero-settled');
    setTimeout(() => {
      runHeroStatsCountUp();
      startHeroAutoShowcase();
    }, 150);
  }

  // ===== Dashboard V14 Sliding Pill Indicator Engine =====
  const pillSyncCallbacks = [];
  function setupSlidingPill(container, btnSelector) {
    if (!container) return () => {};
    const indicator = document.createElement('span');
    indicator.className = 'sliding-pill-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    container.classList.add('sliding-pill-track');
    container.prepend(indicator);
    container.dataset.pillReady = '1';

    function sync() {
      const active = container.querySelector(`${btnSelector}.active`);
      if (!active) {
        indicator.style.opacity = '0';
        return;
      }
      indicator.style.opacity = '1';
      indicator.style.width = `${active.offsetWidth}px`;
      indicator.style.height = `${active.offsetHeight}px`;
      indicator.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
    }
    sync();
    pillSyncCallbacks.push(sync);
    return sync;
  }

  // ===== 1. Left-Side Always-Visible 3-Mode Theme Rail + Instant Circular Wipe =====
  const root = document.documentElement;
  const themeRail = document.getElementById('themeRail');
  const themeBtns = [...document.querySelectorAll('[data-set-theme]')];
  const themeMeta = {
    light:  { label: 'Light',  toast: 'Mode Light (Latte)',   bar: '#FBF7F1' },
    dark:   { label: 'Dark',   toast: 'Mode Dark (Espresso)', bar: '#130E0B' },
    maroon: { label: 'Maroon', toast: 'Mode Velvet Maroon',   bar: '#280911' }
  };
  let syncThemeRailPill = () => {};

  function commitTheme(valid, notify) {
    if (valid === 'light') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', valid);
    }
    const tc = document.getElementById('themeColorMeta');
    if (tc && themeMeta[valid]?.bar) tc.setAttribute('content', themeMeta[valid].bar);
    themeBtns.forEach(b => b.classList.toggle('active', b.dataset.setTheme === valid));
    syncThemeRailPill();
    try { localStorage.setItem('kopilink-theme', valid); } catch {}
    if (typeof window.__syncVantaTheme === 'function') {
      window.__syncVantaTheme(valid);
    }
    if (notify) {
      const t = document.getElementById('toast');
      if (t) {
        t.textContent = `${themeMeta[valid].toast} aktif`;
        t.classList.add('show');
        clearTimeout(window.__themeToast);
        window.__themeToast = setTimeout(() => t.classList.remove('show'), 1800);
      }
    }
  }

  function applyTheme(mode, notify = false, clickEvent = null) {
    const valid = themeMeta[mode] ? mode : 'light';
    const current = root.getAttribute('data-theme') || 'light';
    if (notify && valid === current) return;

    // Circular expanding wipe from clicked rail button (Dashboard V14 style via View Transitions API)
    if (notify && document.startViewTransition && clickEvent) {
      const x = clickEvent.clientX || 32;
      const y = clickEvent.clientY || window.innerHeight / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      root.classList.add('vt-running');
      const transition = document.startViewTransition(() => commitTheme(valid, true));
      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`
            ]
          },
          {
            duration: 620,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)'
          }
        );
      }).catch(() => {});
      transition.finished.finally(() => {
        root.classList.remove('vt-running');
      });
      return;
    }

    commitTheme(valid, notify);
  }

  const saved = (() => { try { return localStorage.getItem('kopilink-theme'); } catch { return null; } })();
  applyTheme(saved || 'light', false);
  syncThemeRailPill = setupSlidingPill(themeRail, '.rail-btn');
  syncThemeRailPill();

  themeBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      applyTheme(btn.dataset.setTheme, true, e);
    });
  });

  // Mobile menu drawer toggle
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  mobileMenuBtn?.addEventListener('click', () => {
    const open = mobileDrawer?.classList.toggle('open');
    mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    mobileMenuBtn.classList.toggle('is-open', Boolean(open));
  });
  mobileDrawer?.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      mobileDrawer.classList.remove('open');
      if (mobileMenuBtn) {
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileMenuBtn.classList.remove('is-open');
      }
    });
  });
  document.addEventListener('pointerdown', (e) => {
    if (mobileDrawer?.classList.contains('open') && !e.target.closest?.('.nav-wrap')) {
      mobileDrawer.classList.remove('open');
      if (mobileMenuBtn) {
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileMenuBtn.classList.remove('is-open');
      }
    }
  }, { passive: true });

  // ===== 2. Zero-Reflow Cached Scroll Progress, Interactive Navbar, Scroll-Spy & Back-to-Top =====
  const progressBar = document.getElementById('scrollProgress');
  const navbar = document.getElementById('navbar');
  const navBrand = document.getElementById('navBrand');
  const navLinksWrap = document.getElementById('navLinks');
  const navHoverPill = document.getElementById('navHoverPill');
  const navPreviewTip = document.getElementById('navPreviewTip');
  const navPreviewStep = document.getElementById('navPreviewStep');
  const navPreviewText = document.getElementById('navPreviewText');
  const navProgressBtn = document.getElementById('navProgressBtn');
  const navProgressRing = document.getElementById('navProgressRing');
  const navProgressTxt = document.getElementById('navProgressTxt');
  const navProtoCta = document.getElementById('navProtoCta');
  const backTop = document.getElementById('backTop');
  const navLinks = [...document.querySelectorAll('.nav-links a')];
  const mobileLinks = [...document.querySelectorAll('.mobile-drawer a')];
  const secDots = [...document.querySelectorAll('.sec-dot')];
  const allSectionIds = ['hero', 'profil', 'empathize', 'define', 'ideate', 'brand', 'prototype', 'prototipe', 'test', 'refleksi'];
  const allSections = allSectionIds.map(id => document.getElementById(id)).filter(Boolean);
  const heroStageWrap = document.querySelector('.phone-stage-wrap');
  const badgeTop = document.querySelector('.floating-badge.top-left');
  const badgeBot = document.querySelector('.floating-badge.bottom-right');
  const lnWordTop = document.getElementById('lnWordTop');
  const lnWordBot = document.getElementById('lnWordBot');

  const syncNavPill = setupSlidingPill(navLinksWrap, 'a');
  const NAV_RING_CIRC = 97.39;
  let navClickLockUntil = 0;
  let lastPctInt = 0;
  let isProgressHover = false;

  // Hover ghost pill + floating chapter preview tooltip in top navbar
  if (navLinksWrap && navHoverPill) {
    navLinks.forEach(link => {
      link.addEventListener('pointerenter', () => {
        navHoverPill.style.opacity = '1';
        navHoverPill.style.width = `${link.offsetWidth}px`;
        navHoverPill.style.height = `${link.offsetHeight}px`;
        navHoverPill.style.transform = `translate3d(${link.offsetLeft}px, ${link.offsetTop}px, 0)`;

        if (navPreviewTip && navPreviewStep && navPreviewText && navbar) {
          navPreviewStep.textContent = link.dataset.step || '';
          navPreviewText.textContent = link.dataset.preview || link.textContent.trim();
          const centerX = navLinksWrap.offsetLeft + link.offsetLeft + link.offsetWidth / 2;
          const tipW = navPreviewTip.offsetWidth || 200;
          const maxX = Math.max(12, navbar.clientWidth - tipW - 12);
          const tipX = Math.max(12, Math.min(maxX, centerX - tipW / 2));
          navPreviewTip.style.setProperty('--tip-x', `${tipX.toFixed(1)}px`);
          navPreviewTip.classList.add('visible');
        }
      });

      link.addEventListener('click', () => {
        navLinks.forEach(a => a.classList.toggle('active', a === link));
        syncNavPill();
        navProtoCta?.classList.remove('is-active-sec');
        navClickLockUntil = performance.now() + 760;
        setTimeout(() => {
          navClickLockUntil = 0;
          updateScrollUI();
        }, 780);
      });
    });

    navLinksWrap.addEventListener('pointerleave', () => {
      navHoverPill.style.opacity = '0';
      navPreviewTip?.classList.remove('visible');
    });
  }

  navProtoCta?.addEventListener('click', () => {
    navLinks.forEach(a => a.classList.remove('active'));
    syncNavPill();
    navProtoCta.classList.add('is-active-sec');
    navClickLockUntil = performance.now() + 760;
    setTimeout(() => {
      navClickLockUntil = 0;
      updateScrollUI();
    }, 780);
  });

  // Circular scroll progress button hover & click action
  if (navProgressBtn) {
    navProgressBtn.addEventListener('pointerenter', () => {
      isProgressHover = true;
      if (navProgressTxt) navProgressTxt.textContent = (window.scrollY || 0) < 40 ? '↓' : '↑';
    });
    navProgressBtn.addEventListener('pointerleave', () => {
      isProgressHover = false;
      if (navProgressTxt) navProgressTxt.textContent = `${lastPctInt}%`;
    });
    navProgressBtn.addEventListener('click', () => {
      if ((window.scrollY || 0) < 40) {
        document.getElementById('profil')?.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  // Subtle magnetic pull on Brand & CTA
  function bindMagnetic(el, strength = 4) {
    if (!el || window.matchMedia?.('(pointer: coarse)').matches) return;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = ((e.clientX - r.left) / r.width - 0.5) * strength * 2;
      const dy = ((e.clientY - r.top) / r.height - 0.5) * strength * 2;
      el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  }
  bindMagnetic(navBrand, 3.2);
  bindMagnetic(navProtoCta, 4);

  let cachedMaxScroll = 1;
  let sectionPositions = [];
  function measureLayout() {
    cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const sy = window.scrollY || 0;
    sectionPositions = allSections.map(sec => ({
      id: sec.id,
      top: sec.getBoundingClientRect().top + sy
    }));
  }

  let measureTimer = null;
  function scheduleMeasure() {
    clearTimeout(measureTimer);
    measureTimer = setTimeout(measureLayout, 100);
  }

  secDots.forEach(dot => {
    dot.addEventListener('click', () => {
      document.getElementById(dot.dataset.target)?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  let scrollTicking = false;
  let lastActiveId = null;
  let wasScrolled = null;
  let wasBackTop = null;

  function updateScrollUI() {
    scrollTicking = false;
    const scrollTop = window.scrollY || 0;
    const pct = Math.max(0, Math.min(1, scrollTop / cachedMaxScroll));
    if (progressBar) progressBar.style.transform = `scaleX(${pct})`;

    if (navProgressRing) {
      navProgressRing.style.strokeDashoffset = (NAV_RING_CIRC * (1 - pct)).toFixed(2);
    }
    const pctInt = Math.round(pct * 100);
    if (pctInt !== lastPctInt) {
      lastPctInt = pctInt;
      if (navProgressTxt && !isProgressHover) navProgressTxt.textContent = `${pctInt}%`;
      if (navProgressBtn) {
        navProgressBtn.dataset.tip = pctInt < 4 ? 'Mulai jelajahi ↓' : `${pctInt}% dibaca · Ke atas ↑`;
      }
    }

    const isScrolled = scrollTop > 20;
    if (isScrolled !== wasScrolled) {
      wasScrolled = isScrolled;
      navbar?.classList.toggle('scrolled', isScrolled);
      syncNavPill();
      setTimeout(syncNavPill, 340);
    }
    const showBackTop = scrollTop > 420;
    if (showBackTop !== wasBackTop) {
      wasBackTop = showBackTop;
      backTop?.classList.toggle('visible', showBackTop);
    }

    if (scrollTop > 30 && document.body.classList.contains('hero-entered') && !document.body.classList.contains('hero-settled')) {
      document.body.classList.add('hero-settled');
    }

    // Lightweight GPU-only parallax while Hero is in view (desktop only; keep mobile native compositor)
    if (!isCoarsePointer && scrollTop < 900 && document.body.classList.contains('hero-settled')) {
      if (heroStageWrap) heroStageWrap.style.transform = `translate3d(0, ${-scrollTop * 0.05}px, 0)`;
      if (badgeTop) badgeTop.style.transform = `translate3d(0, ${-scrollTop * 0.10}px, 0)`;
      if (badgeBot) badgeBot.style.transform = `translate3d(0, ${scrollTop * 0.05}px, 0)`;
      if (lnWordTop) lnWordTop.style.transform = `translate3d(${-scrollTop * 0.14}px, 0, 0)`;
      if (lnWordBot) lnWordBot.style.transform = `translate3d(${scrollTop * 0.14}px, 0, 0)`;
    }

    let activeId = 'hero';
    const probe = scrollTop + 200;
    for (let i = 0; i < sectionPositions.length; i++) {
      if (sectionPositions[i].top <= probe) activeId = sectionPositions[i].id;
    }
    if (activeId !== lastActiveId && performance.now() >= navClickLockUntil) {
      lastActiveId = activeId;
      const navTargetId = activeId === 'refleksi' ? 'test' : activeId;
      navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${navTargetId}`));
      syncNavPill();
      navProtoCta?.classList.toggle('is-active-sec', activeId === 'prototipe');
      mobileLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${activeId}`));
      secDots.forEach(d => d.classList.toggle('active', d.dataset.target === activeId));
    }
  }

  function onScroll() {
    lastScrollTs = performance.now();
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScrollUI);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  measureLayout();
  updateScrollUI();
  window.addEventListener('load', () => {
    forceScrollTop();
    measureLayout();
    updateScrollUI();
    pillSyncCallbacks.forEach(fn => fn());
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      forceScrollTop();
      updateScrollUI();
    }
  });
  document.querySelectorAll('img').forEach(img => {
    if (!img.complete) img.addEventListener('load', scheduleMeasure, { once: true });
  });

  backTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // ===== 3. Dashboard V14 Style Rolling Number Counter + Staggered Reveal =====
  function animateCounter(el, customDur = 1400, delayMs = 0) {
    const target = parseInt(el.dataset.count, 10);
    if (Number.isNaN(target)) return;
    const suffix = el.dataset.suffix || '';
    if (el.__countDelay) { clearTimeout(el.__countDelay); el.__countDelay = null; }
    if (el.__countRaf) { cancelAnimationFrame(el.__countRaf); el.__countRaf = null; }
    el.textContent = `0${suffix}`;
    el.classList.remove('is-counting');

    const startAnim = () => {
      el.classList.add('is-counting');
      const start = performance.now();
      function tick(now) {
        const t = Math.min(1, (now - start) / customDur);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = `${Math.round(target * eased)}${suffix}`;
        if (t < 1) {
          el.__countRaf = requestAnimationFrame(tick);
        } else {
          el.__countRaf = null;
          el.textContent = `${target}${suffix}`;
          el.classList.remove('is-counting');
        }
      }
      el.__countRaf = requestAnimationFrame(tick);
    };

    if (delayMs > 0) {
      el.__countDelay = setTimeout(() => {
        el.__countDelay = null;
        startAnim();
      }, delayMs);
    } else {
      startAnim();
    }
  }

  function runHeroStatsCountUp() {
    heroIntroDone = true;
    heroStats.forEach((el, idx) => {
      animateCounter(el, 2100, idx * 140);
    });
  }

  const heroMiniStats = document.querySelector('.ln-mini-stats');
  if (heroMiniStats && 'IntersectionObserver' in window) {
    const statsObs = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (!entry || !heroIntroDone) return;
      if (entry.isIntersecting) {
        heroStats.forEach((el, idx) => animateCounter(el, 2100, idx * 140));
      } else {
        heroStats.forEach(el => {
          if (el.__countDelay) { clearTimeout(el.__countDelay); el.__countDelay = null; }
          if (el.__countRaf) { cancelAnimationFrame(el.__countRaf); el.__countRaf = null; }
          el.classList.remove('is-counting');
          el.textContent = `0${el.dataset.suffix || ''}`;
        });
      }
    }, { threshold: 0.25 });
    statsObs.observe(heroMiniStats);
  }

  document.querySelectorAll('.reveal').forEach(group => {
    const kids = group.querySelectorAll('.card, .hmw-card, .figure-card');
    kids.forEach((el, idx) => {
      el.style.setProperty('--stagger', `${Math.min(idx * 55, 330)}ms`);
    });
  });

  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        entry.target.querySelectorAll('[data-count]').forEach(el => animateCounter(el));
        if (entry.target.id === 'screenGrid') {
          revealObs.unobserve(entry.target);
        }
      } else if (entry.target.id !== 'screenGrid') {
        entry.target.classList.remove('in-view');
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

  document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

  // ===== 4. Preloaded Hero Phone Switcher, Auto-Showcase & rAF-Throttled 3D Tilt =====
  const heroCard = document.getElementById('heroPhoneCard');
  const heroImg = document.getElementById('heroPhoneImg');
  const heroCenterStage = document.querySelector('.ln-center-stage');
  const heroSwitcher = document.querySelector('.ln-switcher');
  const liveCaptionText = document.getElementById('lnLiveCaptionText');
  const switchBtns = document.querySelectorAll('.hero-switcher .switch-pill[data-src]');
  const syncHeroPill = setupSlidingPill(heroSwitcher, '.switch-pill');
  let isHoveringHeroStage = false;
  let heroTourTimer = null;

  window.addEventListener('load', () => {
    switchBtns.forEach(btn => {
      if (btn.dataset.src) {
        const preImg = new Image();
        preImg.src = btn.dataset.src;
      }
    });
  });

  function activateHeroScreen(btn) {
    if (!btn) return;
    switchBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    syncHeroPill();
    if (liveCaptionText) {
      const raw = btn.dataset.cap || '';
      const shortLabel = raw.split('—')[1]?.trim() || raw;
      liveCaptionText.textContent = shortLabel;
    }
    if (!heroImg || !heroCard) return;
    heroImg.classList.add('switching');
    setTimeout(() => {
      heroImg.src = btn.dataset.src;
      heroCard.dataset.caption = btn.dataset.cap || '';
      heroImg.classList.remove('switching');
    }, 130);
  }

  function startHeroAutoShowcase() {
    clearInterval(heroTourTimer);
    if (!switchBtns.length) return;
    heroTourTimer = setInterval(() => {
      if (
        !document.body.classList.contains('hero-settled') ||
        !isHeroInView ||
        isHoveringHeroStage ||
        lightbox?.classList.contains('open')
      ) return;
      const list = [...switchBtns];
      const curIdx = list.findIndex(b => b.classList.contains('active'));
      const nextBtn = list[(curIdx + 1) % list.length];
      if (nextBtn) activateHeroScreen(nextBtn);
    }, 4400);
  }

  heroCenterStage?.addEventListener('mouseenter', () => { isHoveringHeroStage = true; });
  heroCenterStage?.addEventListener('mouseleave', () => { isHoveringHeroStage = false; });

  switchBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      activateHeroScreen(btn);
      startHeroAutoShowcase();
    });
  });

  function bindSmoothTilt(el, maxRotX, maxRotY, scaleFactor, onMoveExtra, onLeaveExtra) {
    if (!el || isCoarsePointer) return;
    let rafId = 0;
    let lastE = null;
    el.addEventListener('mousemove', (e) => {
      lastE = e;
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          if (!lastE) return;
          const r = el.getBoundingClientRect();
          const px = (lastE.clientX - r.left) / r.width;
          const py = (lastE.clientY - r.top) / r.height;
          const rx = (0.5 - py) * maxRotX;
          const ry = (px - 0.5) * maxRotY;
          el.classList.add('tilting');
          el.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${scaleFactor})`;
          if (onMoveExtra) onMoveExtra(px, py);
        });
      }
    });
    el.addEventListener('mouseleave', () => {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      lastE = null;
      el.classList.remove('tilting');
      el.style.transform = '';
      if (onLeaveExtra) onLeaveExtra();
    });
  }

  bindSmoothTilt(heroCard, 10, 12, 1.02);

  // ===== 5. Interactive Brand Stage Toggle & Copy Hex Swatches =====
  const logoStage = document.getElementById('logoStage');
  const logoModeBtn = document.getElementById('logoModeBtn');
  logoModeBtn?.addEventListener('click', () => {
    const isDark = logoStage.classList.toggle('stage-dark');
    logoModeBtn.textContent = isDark ? 'Coba Latar Terang' : 'Coba Latar Gelap';
  });

  const toast = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2100);
  }

  document.querySelectorAll('.swatch-btn[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const hex = btn.dataset.copy;
      try { await navigator.clipboard.writeText(hex); } catch {}
      showToast(`Warna ${hex} disalin!`);
    });
  });

  // ===== 6. Interactive Before vs After Draggable Comparison Slider =====
  const compareData = {
    pembeli: {
      title: 'Beranda Pembeli — Wireflow vs High-Fidelity',
      before: 'assets/wireflow/beranda-pembeli-wireflow.png',
      after: 'assets/screens/06-beranda-pembeli.png',
      points: [
        ['1. Pencarian Ramping & Peta Aktif', 'Kotak pencarian abu-abu diubah menjadi search pill ramping ala Gojek yang langsung mengarah ke halaman pencarian ber-header ringkas.'],
        ['2. Logo Asli & Status Kedai Konsisten', 'Kartu placeholder diganti logo kedai asli (More Coffee, Aruna Coffee, Kopi Senja) lengkap dengan status Buka, rating, jarak, dan tombol Lihat semua.'],
        ['3. Anti Manipulasi Check-In Radius 50 m', 'Ditambahkan layar Verifikasi lokasi berbasis radius GPS 50 m beserta kondisi gagal (di luar radius) agar data kunjungan tetap terpercaya.']
      ]
    },
    penjual: {
      title: 'Beranda Penjual — Wireflow vs High-Fidelity',
      before: 'assets/wireflow/beranda-penjual-wireflow.png',
      after: 'assets/screens/20-beranda-penjual.png',
      points: [
        ['1. Status Operasional Buka/Tutup Interaktif', 'Bar status dibuat kontras (hijau Buka vs merah Tutup) yang langsung menonaktifkan GPS dan catatan pelanggan saat lapak ditutup.'],
        ['2. Dashboard KPI & Catatan Pelanggan Aktif', 'Menu duplikat dihapus dan diganti 3 kartu Ringkasan hari ini (Check-In, Rating, Menu aktif) plus pratinjau Catatan pelanggan yang bisa diubah 1 klik.'],
        ['3. Navigasi 4 Tab Standar & Notifikasi Penjual', 'Urutan tab disusun rapi (Beranda · Menu · Jadwal · Lapak) dilengkapi halaman khusus Notifikasi penjual untuk kabar Check-In & ulasan baru.']
      ]
    }
  };

  const compareViewport = document.getElementById('compareViewport');
  const compareBeforeWrap = document.getElementById('compareBeforeWrap');
  const compareHandle = document.getElementById('compareHandle');
  const compareRange = document.getElementById('compareRange');
  const compareBefore = document.getElementById('compareBefore');
  const compareAfter = document.getElementById('compareAfter');
  const compareTitle = document.getElementById('compareTitle');
  const comparePoints = document.getElementById('comparePoints');
  const compareSwitcher = document.querySelector('.compare-head .hero-switcher');
  const syncComparePill = setupSlidingPill(compareSwitcher, '.switch-pill');

  function setComparePos(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    if (compareBeforeWrap) compareBeforeWrap.style.width = `${clamped}%`;
    if (compareHandle) compareHandle.style.left = `${clamped}%`;
    if (compareRange) compareRange.value = clamped;
  }

  function syncCompareImgWidth() {
    if (compareViewport && compareBefore) {
      compareBefore.style.width = `${compareViewport.clientWidth}px`;
    }
  }
  syncCompareImgWidth();

  compareRange?.addEventListener('input', (e) => setComparePos(Number(e.target.value)));

  let dragging = false;
  function moveFromEvent(clientX) {
    if (!compareViewport) return;
    const r = compareViewport.getBoundingClientRect();
    setComparePos(((clientX - r.left) / r.width) * 100);
  }
  compareViewport?.addEventListener('pointerdown', (e) => {
    dragging = true;
    compareViewport.setPointerCapture(e.pointerId);
    moveFromEvent(e.clientX);
  });
  compareViewport?.addEventListener('pointermove', (e) => {
    if (dragging) moveFromEvent(e.clientX);
  });
  compareViewport?.addEventListener('pointerup', () => { dragging = false; });

  document.querySelectorAll('[data-compare]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-compare]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      syncComparePill();
      const d = compareData[btn.dataset.compare];
      if (!d) return;
      if (compareTitle) compareTitle.textContent = d.title;
      if (compareBefore) compareBefore.src = d.before;
      if (compareAfter) compareAfter.src = d.after;
      if (comparePoints) {
        comparePoints.innerHTML = d.points.map(([h, p]) =>
          `<div class="compare-point"><strong>${h}</strong><p>${p}</p></div>`
        ).join('');
      }
      setComparePos(50);
    });
  });

  // ===== 7. Gallery Category Filter with Sliding Pill, Staggered Pop & Rolling Count =====
  const filterPillsWrap = document.querySelector('.filter-pills');
  const filterBtns = document.querySelectorAll('.filter-btn[data-filter]');
  const screenGrid = document.getElementById('screenGrid');
  const screenCards = [...document.querySelectorAll('.screen-card')];
  const galleryCount = document.getElementById('galleryCount');
  const syncFilterPill = setupSlidingPill(filterPillsWrap, '.filter-btn');
  let lastGalleryCount = screenCards.length;

  function rollGalleryCount(targetCount) {
    if (!galleryCount) return;
    const fromCount = lastGalleryCount;
    lastGalleryCount = targetCount;
    const dur = 360;
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      const cur = Math.round(fromCount + (targetCount - fromCount) * eased);
      galleryCount.textContent = `Menampilkan ${cur} layar`;
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      syncFilterPill();
      const f = btn.dataset.filter;
      let visible = 0;
      screenCards.forEach(card => card.classList.remove('filtering-in'));
      if (screenGrid) void screenGrid.offsetWidth;
      screenCards.forEach(card => {
        const cats = (card.dataset.cat || '').split(/\s+/);
        const match = f === 'all' || cats.includes(f);
        card.classList.toggle('hidden', !match);
        if (match) {
          card.style.setProperty('--stagger', `${Math.min(visible * 18, 180)}ms`);
          card.classList.add('filtering-in');
          visible++;
        }
      });
      rollGalleryCount(visible);
      scheduleMeasure();
    });
  });

  // ===== 7b. Click-to-Load Figma Prototype =====
  const loadProtoBtn = document.getElementById('loadProtoBtn');
  const protoFacade = document.getElementById('protoFacade');
  const protoMount = document.getElementById('protoEmbedMount');
  loadProtoBtn?.addEventListener('click', () => {
    if (!protoMount) return;
    const iframe = document.createElement('iframe');
    iframe.className = 'proto-iframe';
    iframe.title = 'Prototipe Interaktif Figma KOPILINK';
    iframe.allowFullscreen = true;
    iframe.src = 'https://www.figma.com/embed?embed_host=share&url=https%3A%2F%2Fwww.figma.com%2Fproto%2FiJQ6IrrQIQPNCtYOYA952r%2FUntitled%3Fnode-id%3D321-2499%26starting-point-node-id%3D321%253A2499%26scaling%3Dscale-down%26hide-ui%3D1';
    protoMount.innerHTML = '';
    protoMount.appendChild(iframe);
    if (protoFacade) protoFacade.style.display = 'none';
    scheduleMeasure();
  });

  // ===== 8. Interactive Lightbox with Zoom, Drag-to-Pan, Prev/Next & Keyboard =====
  const lightbox = document.getElementById('lightbox');
  const lbStage = document.getElementById('lbStage');
  const lbImg = document.getElementById('lbImg');
  const lbCaption = document.getElementById('lbCaption');
  const lbClose = document.getElementById('lbClose');
  const lbPrev = document.getElementById('lbPrev');
  const lbNext = document.getElementById('lbNext');
  const lbZoomIn = document.getElementById('lbZoomIn');
  const lbZoomOut = document.getElementById('lbZoomOut');
  const lbZoomReset = document.getElementById('lbZoomReset');
  const lbZoomVal = document.getElementById('lbZoomVal');

  let zoomItems = [];
  let currentIdx = 0;
  let lbScale = 1;
  let lbX = 0;
  let lbY = 0;
  let lbDrag = false;
  let lbMoved = false;
  let lbStartX = 0;
  let lbStartY = 0;

  function applyLbTransform() {
    if (!lbImg) return;
    if (lbScale <= 1) { lbScale = 1; lbX = 0; lbY = 0; }
    lbImg.style.transform = `translate3d(${lbX}px, ${lbY}px, 0) scale(${lbScale})`;
    lbImg.classList.toggle('zoomed', lbScale > 1);
    if (lbZoomVal) lbZoomVal.textContent = `${Math.round(lbScale * 100)}%`;
  }
  function setLbScale(next) {
    lbScale = Math.max(1, Math.min(3.5, next));
    if (lbScale === 1) { lbX = 0; lbY = 0; }
    applyLbTransform();
  }

  function openLightbox(trigger) {
    zoomItems = [...document.querySelectorAll('[data-zoom]')].filter(el => !el.classList.contains('hidden'));
    currentIdx = Math.max(0, zoomItems.indexOf(trigger));
    renderLightbox();
    lightbox?.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function renderLightbox() {
    const item = zoomItems[currentIdx];
    if (!item || !lbImg) return;
    const img = item.querySelector('img');
    if (img) {
      lbImg.src = img.src;
      lbImg.alt = img.alt || '';
    }
    if (lbCaption) lbCaption.textContent = item.dataset.caption || img?.alt || '';
    lbScale = 1; lbX = 0; lbY = 0;
    applyLbTransform();
  }
  function closeLightbox() {
    lightbox?.classList.remove('open');
    document.body.style.overflow = '';
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-zoom]');
    if (trigger) openLightbox(trigger);
  });
  lbClose?.addEventListener('click', closeLightbox);
  lbPrev?.addEventListener('click', () => {
    if (!zoomItems.length) return;
    currentIdx = (currentIdx - 1 + zoomItems.length) % zoomItems.length;
    renderLightbox();
  });
  lbNext?.addEventListener('click', () => {
    if (!zoomItems.length) return;
    currentIdx = (currentIdx + 1) % zoomItems.length;
    renderLightbox();
  });

  lbZoomIn?.addEventListener('click', () => setLbScale(lbScale + 0.5));
  lbZoomOut?.addEventListener('click', () => setLbScale(lbScale - 0.5));
  lbZoomReset?.addEventListener('click', () => setLbScale(1));

  lbStage?.addEventListener('wheel', (e) => {
    if (!lightbox?.classList.contains('open')) return;
    e.preventDefault();
    setLbScale(lbScale + (e.deltaY < 0 ? 0.25 : -0.25));
  }, { passive: false });

  lbImg?.addEventListener('pointerdown', (e) => {
    lbMoved = false;
    if (lbScale <= 1) return;
    lbDrag = true;
    lbImg.classList.add('dragging');
    lbImg.setPointerCapture(e.pointerId);
    lbStartX = e.clientX - lbX;
    lbStartY = e.clientY - lbY;
  });
  lbImg?.addEventListener('pointermove', (e) => {
    if (!lbDrag) return;
    lbMoved = true;
    lbX = e.clientX - lbStartX;
    lbY = e.clientY - lbStartY;
    applyLbTransform();
  });
  lbImg?.addEventListener('pointerup', () => {
    lbDrag = false;
    lbImg.classList.remove('dragging');
  });
  lbImg?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (lbMoved) return;
    setLbScale(lbScale > 1 ? 1 : 2.2);
  });

  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target === lbStage) closeLightbox();
  });

  // Android / touch swipe left-right inside Lightbox when not zoomed
  let lbTouchX = 0;
  let lbTouchY = 0;
  lbStage?.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    lbTouchX = e.touches[0].clientX;
    lbTouchY = e.touches[0].clientY;
  }, { passive: true });
  lbStage?.addEventListener('touchend', (e) => {
    if (lbScale > 1.02 || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - lbTouchX;
    const dy = e.changedTouches[0].clientY - lbTouchY;
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) lbNext?.click();
      else lbPrev?.click();
    }
  }, { passive: true });
  document.addEventListener('keydown', (e) => {
    if (!lightbox?.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') lbPrev?.click();
    if (e.key === 'ArrowRight') lbNext?.click();
    if (e.key === '+' || e.key === '=') setLbScale(lbScale + 0.5);
    if (e.key === '-') setLbScale(lbScale - 0.5);
    if (e.key === '0') setLbScale(1);
  });

  // ===== 9. Interactive KOPILINK GPS-Signal & Cursor-Aura Canvas (60/120 FPS) =====
  const bgPalettes = {
    light:  { aura: '216, 138, 68', auraAlpha: 0.14, node: '148, 84, 48', line: '162, 96, 61', beacon: '46, 139, 87', ring: '184, 108, 58' },
    dark:   { aura: '224, 164, 88', auraAlpha: 0.13, node: '240, 188, 116', line: '224, 164, 88', beacon: '76, 201, 134', ring: '240, 188, 116' },
    maroon: { aura: '232, 128, 140', auraAlpha: 0.15, node: '245, 195, 150', line: '232, 168, 124', beacon: '108, 224, 162', ring: '245, 195, 150' }
  };
  let activePal = bgPalettes[root.getAttribute('data-theme') || 'light'] || bgPalettes.light;
  window.__syncVantaTheme = (themeKey) => {
    activePal = bgPalettes[themeKey] || bgPalettes.light;
  };

  // Standalone Hero visibility tracking for Hero Phone Auto-Showcase
  const heroEl = document.getElementById('hero');
  if (heroEl && 'IntersectionObserver' in window) {
    const heroViewObs = new IntersectionObserver((entries) => {
      if (entries[0]) isHeroInView = entries[0].isIntersecting;
    }, { threshold: 0.01 });
    heroViewObs.observe(heroEl);
  }

  function initKopilinkInteractiveBg() {
    const canvas = document.getElementById('kopilinkBgCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const topoSvg = document.querySelector('.kl-topo-svg');
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = isCoarsePointer ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);

    let nodes = [];
    const ripples = [];
    let hasPointer = false;
    let targetX = w * 0.5;
    let targetY = h * 0.42;
    let mx = targetX;
    let my = targetY;
    let prevScrollY = window.scrollY || 0;
    let lastBgDrawTs = 0;
    let bgRaf = 0;

    function buildNodes() {
      const targetCount = w < 768 ? 11 : 28;
      const beaconCount = w < 768 ? 3 : 5;
      nodes = [];
      for (let i = 0; i < targetCount; i++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          r: i < beaconCount ? 3.2 : 1.7 + Math.random() * 1.4,
          isBeacon: i < beaconCount,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    function resizeCanvas() {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = isCoarsePointer ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!nodes.length) buildNodes();
    }

    resizeCanvas();

    if (!isCoarsePointer) {
      window.addEventListener('pointermove', (e) => {
        hasPointer = true;
        targetX = e.clientX;
        targetY = e.clientY;
      }, { passive: true });
    }

    document.addEventListener('mouseleave', () => {
      hasPointer = false;
    });

    window.addEventListener('pointerdown', (e) => {
      if (e.target.closest?.('a, button, input, .screen-card, .figure-img-wrap, .scenario-step, .hero-phone-card, .author-photo-card, .compare-viewport, .lightbox')) {
        return;
      }
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        r: 6,
        maxR: 115,
        frame: 0,
        maxFrames: 55
      });
    }, { passive: true });

    function drawFrame(now) {
      bgRaf = 0;
      if (document.hidden) return;
      if (isCoarsePointer && ripples.length === 0) {
        if (now - lastScrollTs < 130 || now - lastBgDrawTs < 42) {
          bgRaf = requestAnimationFrame(drawFrame);
          return;
        }
      }
      lastBgDrawTs = now || performance.now();

      const pal = activePal;
      const curScrollY = window.scrollY || 0;
      const scrollDelta = curScrollY - prevScrollY;
      prevScrollY = curScrollY;

      // Subtle breathing drift on fixed map contour lines (desktop)
      if (topoSvg && !isCoarsePointer && scrollDelta !== 0) {
        const shift = -Math.sin(curScrollY * 0.0012) * 14;
        topoSvg.style.transform = `translate3d(0, ${shift}px, 0)`;
      }

      mx += (targetX - mx) * 0.10;
      my += (targetY - my) * 0.10;

      ctx.clearRect(0, 0, w, h);

      // 1. Soft ambient cursor aura glow
      const auraR = hasPointer ? 260 : 320;
      const gx = hasPointer ? mx : w * 0.5;
      const gy = hasPointer ? my : h * 0.42;
      const aura = ctx.createRadialGradient(gx, gy, 0, gx, gy, auraR);
      aura.addColorStop(0, `rgba(${pal.aura}, ${pal.auraAlpha})`);
      aura.addColorStop(0.55, `rgba(${pal.aura}, ${pal.auraAlpha * 0.35})`);
      aura.addColorStop(1, `rgba(${pal.aura}, 0)`);
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // 2. Update node positions (organic drift + scroll drift + gentle magnetic pull)
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.phase += 0.025;
        n.x += n.vx;
        n.y += n.vy - scrollDelta * 0.16;

        if (hasPointer) {
          const dx = mx - n.x;
          const dy = my - n.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 196 && d2 < 34225) {
            const dist = Math.sqrt(d2);
            const pull = ((185 - dist) / 185) * 0.018;
            n.x += (dx / dist) * pull * 10;
            n.y += (dy / dist) * pull * 10;
          }
        }

        if (n.x < -20) n.x = w + 20;
        else if (n.x > w + 20) n.x = -20;
        if (n.y < -20) n.y = h + 20;
        else if (n.y > h + 20) n.y = -20;
      }

      // 3. Node-to-node proximity constellation (< 145px -> d2 < 21025)
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 21025) {
            const dist = Math.sqrt(d2);
            const alpha = (1 - dist / 145) * 0.20;
            ctx.strokeStyle = `rgba(${pal.line}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // 4. Cursor "Pembeli Radius GPS 50 m" scanner ring + proximity signal links
      if (hasPointer) {
        ctx.save();
        ctx.strokeStyle = `rgba(${pal.ring}, 0.28)`;
        ctx.lineWidth = 1.1;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(mx, my, 52, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          const dx = mx - n.x;
          const dy = my - n.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 34225) {
            const dist = Math.sqrt(d2);
            const alpha = (1 - dist / 185) * 0.34;
            ctx.strokeStyle = n.isBeacon
              ? `rgba(${pal.beacon}, ${(alpha * 1.15).toFixed(3)})`
              : `rgba(${pal.ring}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = n.isBeacon ? 1.2 : 0.9;
            ctx.beginPath();
            ctx.moveTo(mx, my);
            ctx.lineTo(n.x, n.y);
            ctx.stroke();
          }
        }
      }

      // 5. Render nodes + pulsing Active Coffee Cart GPS Beacons
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.isBeacon) {
          const pulse = (Math.sin(n.phase) + 1) * 0.5;
          const haloR = 8 + pulse * 13;
          const haloAlpha = 0.32 - pulse * 0.22;

          ctx.strokeStyle = `rgba(${pal.beacon}, ${haloAlpha.toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(n.x, n.y, haloR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = `rgba(${pal.beacon}, 0.16)`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 7.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(${pal.beacon}, 0.85)`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(${pal.node}, 0.36)`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 6. Click-to-Ping GPS Check-In Radar Ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.frame++;
        const p = rp.frame / rp.maxFrames;
        const eased = 1 - Math.pow(1 - p, 3);
        const curR = 6 + (rp.maxR - 6) * eased;
        const alpha = (1 - p) * 0.55;

        ctx.strokeStyle = `rgba(${pal.beacon}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.8 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, curR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(${pal.ring}, ${(alpha * 0.55).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, curR * 0.55, 0, Math.PI * 2);
        ctx.stroke();

        if (rp.frame >= rp.maxFrames) ripples.splice(i, 1);
      }

      bgRaf = requestAnimationFrame(drawFrame);
    }

    function startBgLoop() {
      if (!bgRaf && !document.hidden) bgRaf = requestAnimationFrame(drawFrame);
    }
    startBgLoop();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (bgRaf) { cancelAnimationFrame(bgRaf); bgRaf = 0; }
      } else {
        startBgLoop();
      }
    });

    let bgResizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(bgResizeTimer);
      bgResizeTimer = setTimeout(() => {
        const prevW = w;
        resizeCanvas();
        if (Math.abs(prevW - w) > 140) buildNodes();
      }, 120);
    });
  }
  initKopilinkInteractiveBg();

  // ===== 10. Rough Notation Hand-Drawn Editorial Highlights on Scroll =====
  function initRoughNotation() {
    if (!window.RoughNotation) return;
    const { annotate } = window.RoughNotation;
    const targets = [...document.querySelectorAll('.sec-title .serif-em')];
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        if (el.dataset.rnDone) return;
        el.dataset.rnDone = '1';
        const idx = targets.indexOf(el);
        const type = idx % 3 === 0 ? 'underline' : (idx % 3 === 1 ? 'box' : 'highlight');
        const isDarkLike = root.getAttribute('data-theme') === 'dark' || root.getAttribute('data-theme') === 'maroon';
        const color = type === 'highlight'
          ? (isDarkLike ? 'rgba(224, 164, 88, 0.22)' : 'rgba(224, 164, 88, 0.32)')
          : (isDarkLike ? '#E8A87C' : '#C8894B');
        const ann = annotate(el, {
          type,
          color,
          strokeWidth: 2,
          padding: type === 'box' ? [2, 6] : 2,
          animationDuration: 750,
          iterations: 2
        });
        setTimeout(() => ann.show(), 180);
        obs.unobserve(el);
      });
    }, { threshold: 0.5 });
    targets.forEach(el => obs.observe(el));
  }
  initRoughNotation();

  // ===== 11. Interactive 3D Tilt + Holographic Glare on Designer Profile Photo =====
  const authorCard = document.getElementById('authorPhotoCard');
  if (authorCard) {
    const glare = authorCard.querySelector('.author-glare');
    bindSmoothTilt(
      authorCard,
      18,
      18,
      1.05,
      (px, py) => {
        if (glare) {
          glare.style.opacity = '1';
          glare.style.background = `radial-gradient(circle at ${px * 100}% ${py * 100}%, rgba(255, 240, 214, 0.42), transparent 62%)`;
        }
      },
      () => {
        if (glare) glare.style.opacity = '0';
      }
    );
  }

  document.querySelectorAll('[data-copy-nim]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const nim = btn.dataset.copyNim;
      try { await navigator.clipboard.writeText(nim); } catch {}
      const lbl = btn.querySelector('.nim-btn-label');
      if (lbl) {
        if (btn.__copyTimer) clearTimeout(btn.__copyTimer);
        btn.classList.add('copied');
        lbl.textContent = `✓ NIM: ${nim}`;
        btn.__copyTimer = setTimeout(() => {
          btn.classList.remove('copied');
          lbl.textContent = `NIM: ${nim}`;
        }, 1600);
      }
    });
  });

  // ===== 12. Delegated Cursor-Following Card Spotlight Sheen (Desktop Pointer Only) =====
  if (!isCoarsePointer) {
    let spotlightRaf = 0;
    let lastSpotEvent = null;
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest?.('.card, .hmw-card, .test-row, .navbar, .author-spotlight');
      if (!card) return;
      lastSpotEvent = { card, x: e.clientX, y: e.clientY };
      if (!spotlightRaf) {
        spotlightRaf = requestAnimationFrame(() => {
          spotlightRaf = 0;
          if (!lastSpotEvent) return;
          const { card: c, x, y } = lastSpotEvent;
          const r = c.getBoundingClientRect();
          c.style.setProperty('--mx', `${x - r.left}px`);
          c.style.setProperty('--my', `${y - r.top}px`);
        });
      }
    }, { passive: true });
  }

  // ===== 13. Debounced Resize Sync (Compare Width, Pills, Cached Scroll Layout) =====
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      syncCompareImgWidth();
      measureLayout();
      pillSyncCallbacks.forEach(fn => fn());
    }, 90);
  });

  // ===== 14. Interactive Tactile Bounce & Ripple on Custom Duotone Icons =====
  document.addEventListener('click', (e) => {
    const ico = e.target.closest?.('.kl-ico');
    if (!ico) return;
    ico.classList.remove('is-popping');
    void ico.offsetWidth;
    ico.classList.add('is-popping');
    ico.addEventListener('animationend', () => ico.classList.remove('is-popping'), { once: true });
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      pillSyncCallbacks.forEach(fn => fn());
      measureLayout();
    });
  }
})();
