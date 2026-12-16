(() => {
  // ===== 0. Cinematic Preloader Curtain (Lando Norris style) =====
  const preloader = document.getElementById('lnPreloader');
  const preCount = document.getElementById('lnPreCount');
  const preFill = document.getElementById('lnPreFill');
  if (preloader) {
    let val = 0;
    const preStep = setInterval(() => {
      val = Math.min(100, val + Math.floor(Math.random() * 18) + 14);
      if (preCount) preCount.textContent = String(val).padStart(2, '0');
      if (preFill) preFill.style.width = `${val}%`;
      if (val >= 100) {
        clearInterval(preStep);
        setTimeout(() => preloader.classList.add('done'), 160);
      }
    }, 65);
  }

  // ===== 1. Left-Side Always-Visible 3-Mode Theme Rail + Circular Wipe Transition =====
  const root = document.documentElement;
  const themeBtns = [...document.querySelectorAll('[data-set-theme]')];
  const themeMeta = {
    light:  { label: 'Light',  toast: 'Mode Light (Latte)' },
    dark:   { label: 'Dark',   toast: 'Mode Dark (Espresso)' },
    maroon: { label: 'Maroon', toast: 'Mode Velvet Maroon' }
  };

  function commitTheme(valid, notify) {
    if (valid === 'light') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', valid);
    }
    themeBtns.forEach(b => b.classList.toggle('active', b.dataset.setTheme === valid));
    try { localStorage.setItem('kopilink-theme', valid); } catch {}
    if (typeof window.__syncVantaTheme === 'function') window.__syncVantaTheme(valid);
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
      return;
    }

    commitTheme(valid, notify);
  }

  const saved = (() => { try { return localStorage.getItem('kopilink-theme'); } catch { return null; } })();
  applyTheme(saved || 'light', false);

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
    mobileMenuBtn.textContent = open ? '✕' : '☰';
  });
  mobileDrawer?.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      mobileDrawer.classList.remove('open');
      if (mobileMenuBtn) { mobileMenuBtn.setAttribute('aria-expanded', 'false'); mobileMenuBtn.textContent = '☰'; }
    });
  });

  // ===== 2. Scroll Progress, Navbar Elevation, Scroll-Spy & Back-to-Top =====
  const progressBar = document.getElementById('scrollProgress');
  const navbar = document.getElementById('navbar');
  const backTop = document.getElementById('backTop');
  const navLinks = [...document.querySelectorAll('.nav-links a')];
  const secDots = [...document.querySelectorAll('.sec-dot')];
  const allSectionIds = ['hero', 'profil', 'empathize', 'define', 'ideate', 'brand', 'prototype', 'prototipe', 'test', 'refleksi'];
  const allSections = allSectionIds.map(id => document.getElementById(id)).filter(Boolean);
  const heroStageWrap = document.querySelector('.phone-stage-wrap');
  const badgeTop = document.querySelector('.floating-badge.top-left');
  const badgeBot = document.querySelector('.floating-badge.bottom-right');
  const lnWordTop = document.getElementById('lnWordTop');
  const lnWordBot = document.getElementById('lnWordBot');

  secDots.forEach(dot => {
    dot.addEventListener('click', () => {
      document.getElementById(dot.dataset.target)?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  let scrollTicking = false;
  function updateScrollUI() {
    scrollTicking = false;
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(100, (scrollTop / maxScroll) * 100) : 0;
    if (progressBar) progressBar.style.width = `${pct}%`;
    navbar?.classList.toggle('scrolled', scrollTop > 20);
    backTop?.classList.toggle('visible', scrollTop > 420);

    // Lightweight GPU-only parallax while Hero is in view (Lando-style kinetic split text)
    if (scrollTop < 880) {
      if (heroStageWrap) heroStageWrap.style.transform = `translate3d(0, ${-scrollTop * 0.05}px, 0)`;
      if (badgeTop) badgeTop.style.transform = `translate3d(0, ${-scrollTop * 0.10}px, 0)`;
      if (badgeBot) badgeBot.style.transform = `translate3d(0, ${scrollTop * 0.05}px, 0)`;
      if (lnWordTop) lnWordTop.style.transform = `translate3d(${-scrollTop * 0.14}px, 0, 0)`;
      if (lnWordBot) lnWordBot.style.transform = `translate3d(${scrollTop * 0.14}px, 0, 0)`;
    }

    let activeId = 'hero';
    for (const sec of allSections) {
      if (sec.getBoundingClientRect().top <= 200) activeId = sec.id;
    }
    navLinks.forEach(a => {
      a.classList.toggle('active', a.getAttribute('href') === `#${activeId}`);
    });
    secDots.forEach(d => {
      d.classList.toggle('active', d.dataset.target === activeId);
    });
  }
  function onScroll() {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScrollUI);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  updateScrollUI();

  backTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // ===== 3. Dashboard V14 Style Rolling Number Counter + Staggered Spring Reveal =====
  function animateCounter(el) {
    const target = parseInt(el.dataset.count, 10);
    if (Number.isNaN(target)) return;
    const suffix = el.dataset.suffix || '';
    const dur = 820;
    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  // Immediately roll hero stats right after preloader lifts
  setTimeout(() => {
    document.querySelectorAll('.ln-hero [data-count]').forEach(animateCounter);
  }, 620);

  document.querySelectorAll('.reveal').forEach(group => {
    const kids = group.querySelectorAll('.card, .hmw-card, .figure-card, .screen-card');
    kids.forEach((el, idx) => {
      el.style.setProperty('--stagger', `${Math.min(idx * 55, 330)}ms`);
    });
  });

  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        entry.target.querySelectorAll('[data-count]').forEach(animateCounter);
      } else {
        entry.target.classList.remove('in-view');
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

  document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

  // ===== 4. Interactive Hero Phone Switcher + Subtle 3D Tilt =====
  const heroCard = document.getElementById('heroPhoneCard');
  const heroImg = document.getElementById('heroPhoneImg');
  const switchBtns = document.querySelectorAll('.hero-switcher .switch-pill[data-src]');

  switchBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      switchBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (!heroImg || !heroCard) return;
      heroImg.classList.add('switching');
      setTimeout(() => {
        heroImg.src = btn.dataset.src;
        heroCard.dataset.caption = btn.dataset.cap || '';
        heroImg.classList.remove('switching');
      }, 150);
    });
  });

  if (heroCard) {
    heroCard.addEventListener('mousemove', (e) => {
      const r = heroCard.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      heroCard.style.transform = `rotateY(${x * 12}deg) rotateX(${-y * 10}deg) translateY(-4px)`;
    });
    heroCard.addEventListener('mouseleave', () => {
      heroCard.style.transform = '';
    });
  }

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
  window.addEventListener('resize', syncCompareImgWidth);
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

  // ===== 7. Gallery Category Filter =====
  const filterBtns = document.querySelectorAll('.filter-btn[data-filter]');
  const screenCards = [...document.querySelectorAll('.screen-card')];
  const galleryCount = document.getElementById('galleryCount');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const f = btn.dataset.filter;
      let visible = 0;
      screenCards.forEach(card => {
        const cats = (card.dataset.cat || '').split(/\s+/);
        const match = f === 'all' || cats.includes(f);
        card.classList.toggle('hidden', !match);
        if (match) visible++;
      });
      if (galleryCount) galleryCount.textContent = `Menampilkan ${visible} layar`;
    });
  });

  // ===== 7b. Click-to-Load Figma Prototype (prevents lag on initial page scroll) =====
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
  document.addEventListener('keydown', (e) => {
    if (!lightbox?.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') lbPrev?.click();
    if (e.key === 'ArrowRight') lbNext?.click();
    if (e.key === '+' || e.key === '=') setLbScale(lbScale + 0.5);
    if (e.key === '-') setLbScale(lbScale - 0.5);
    if (e.key === '0') setLbScale(1);
  });

  // ===== 9. Vanta.js NET Interactive Hero Background (Theme-Synced) =====
  const vantaPalettes = {
    light:  { color: 0xA2603D, backgroundColor: 0xF3E9DC },
    dark:   { color: 0xE0A458, backgroundColor: 0x15100D },
    maroon: { color: 0xE8A87C, backgroundColor: 0x2B0B12 }
  };
  let vantaInstance = null;
  function initVanta(themeKey) {
    const el = document.getElementById('vantaBg');
    if (!el || !window.VANTA || !window.VANTA.NET) return;
    const pal = vantaPalettes[themeKey] || vantaPalettes.light;
    if (vantaInstance) {
      try { vantaInstance.destroy(); } catch {}
      vantaInstance = null;
    }
    try {
      vantaInstance = window.VANTA.NET({
        el,
        mouseControls: true,
        touchControls: true,
        gyroControls: false,
        minHeight: 200.0,
        minWidth: 200.0,
        scale: 1.0,
        scaleMobile: 1.0,
        color: pal.color,
        backgroundColor: pal.backgroundColor,
        points: 8.0,
        maxDistance: 21.0,
        spacing: 19.0,
        showDots: true
      });
    } catch {}
  }
  window.__syncVantaTheme = (themeKey) => initVanta(themeKey);
  const currentThemeKey = root.getAttribute('data-theme') || 'light';
  initVanta(currentThemeKey);

  // ===== 10. Rough Notation Hand-Drawn Editorial Highlights on Scroll =====
  function initRoughNotation() {
    if (!window.RoughNotation) return;
    const { annotate } = window.RoughNotation;
    const targets = [...document.querySelectorAll('.sec-title .serif-em')];
    const styles = ['underline', 'highlight', 'box', 'circle'];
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
    authorCard.addEventListener('mousemove', (e) => {
      const r = authorCard.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const rx = (0.5 - py) * 18;
      const ry = (px - 0.5) * 18;
      authorCard.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.05)`;
      if (glare) {
        glare.style.opacity = '1';
        glare.style.background = `radial-gradient(circle at ${px * 100}% ${py * 100}%, rgba(255, 240, 214, 0.42), transparent 62%)`;
      }
    });
    authorCard.addEventListener('mouseleave', () => {
      authorCard.style.transform = '';
      if (glare) glare.style.opacity = '0';
    });
  }

  document.querySelectorAll('[data-copy-nim]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const nim = btn.dataset.copyNim;
      try { await navigator.clipboard.writeText(nim); } catch {}
      showToast(`NIM ${nim} berhasil disalin!`);
    });
  });
})();
