/**
 * First Bite (@firstbite.np) — Lenis Smooth Scroll, GSAP ScrollTrigger Story Choreography,
 * Live 3D Box Customizer, Accessible Enquiry Tray & Motion Toggle.
 */

// Single continuous master scroll coordinate shared with js/scene.js
window.FB_SCROLL_Y = window.scrollY || 0;

const isTouch = document.documentElement.classList.contains('touch');
const isMotionOff = () => document.documentElement.classList.contains('motion-off');

// =========================================================================
// 1. PARALLEL BOOT: Preloader Animation + Three.js Scene Import
// =========================================================================
const loaderEl = document.getElementById('loader');
const loaderFill = document.getElementById('loader-fill');
const loaderPct = document.getElementById('loader-pct');
let loaderExited = false;
let sceneReady = false;
const bootStart = performance.now();

function runPreloaderVisual() {
  if (!loaderEl || isMotionOff()) {
    if (loaderEl) loaderEl.classList.add('is-done');
    return;
  }
  const ring = loaderEl.querySelector('.seal-ring');
  const fill = loaderEl.querySelector('.seal-fill');
  const cookie = loaderEl.querySelector('.seal-cookie');
  const chips = loaderEl.querySelectorAll('.seal-chip');

  // Path-then-fill SVG reveal (svg-hand-drawn-preview craft!)
  if (window.gsap) {
    const tl = gsap.timeline();
    tl.to(ring,   { strokeDashoffset: 0, duration: 0.55, ease: 'power2.out' }, 0)
      .to(fill,   { opacity: 1, duration: 0.35, ease: 'power2.out' }, 0.25)
      .to(cookie, { strokeDashoffset: 0, duration: 0.55, ease: 'power2.inOut' }, 0.25)
      .to(chips,  { opacity: 1, duration: 0.22, stagger: 0.05 }, 0.65);
  }

  let pct = 0;
  const tick = () => {
    if (loaderExited) return;
    const elapsed = performance.now() - bootStart;
    const target = sceneReady ? 100 : Math.min(88, Math.floor((elapsed / 1200) * 88));
    pct += (target - pct) * 0.22;
    if (sceneReady && pct > 98.5) pct = 100;
    const shown = Math.round(pct);
    if (loaderPct) loaderPct.textContent = String(shown).padStart(2, '0');
    if (loaderFill) loaderFill.style.width = `${shown}%`;

    const minHold = 450;
    const failsafe = isTouch ? 2600 : 2400;
    if ((sceneReady && elapsed >= minHold && shown >= 99) || elapsed >= failsafe) {
      exitLoader();
    } else {
      requestAnimationFrame(tick);
    }
  };
  requestAnimationFrame(tick);
}

function exitLoader() {
  if (loaderExited) return;
  loaderExited = true;
  if (loaderPct) loaderPct.textContent = '100';
  if (loaderFill) loaderFill.style.width = '100%';
  if (loaderEl) {
    loaderEl.classList.add('is-leaving');
    setTimeout(() => loaderEl.classList.add('is-done'), 560);
  }
  animateHeroEntrance();
}

// Start Three.js load in parallel immediately (never serial!)
if (!isMotionOff()) {
  import('./scene.js')
    .then((m) => m.initScene())
    .then(() => { sceneReady = true; })
    .catch((err) => {
      console.warn('3D scene fallback to poster:', err);
      sceneReady = true;
    });
} else {
  sceneReady = true;
}

// =========================================================================
// 2. HERO ENTRANCE & CUSTOM FINE-POINTER CURSOR
// =========================================================================
function animateHeroEntrance() {
  if (isMotionOff() || !window.gsap) return;
  gsap.from('#hero .word', {
    yPercent: 112,
    opacity: 0,
    duration: 0.85,
    stagger: 0.06,
    ease: 'expo.out',
    clearProps: 'transform,opacity',
  });
  gsap.from('#hero .hero__script, #hero .hero__bottom-right', {
    y: 22,
    opacity: 0,
    duration: 0.72,
    stagger: 0.1,
    delay: 0.16,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
  });
  gsap.from('.nav__inner', {
    y: -14,
    opacity: 0,
    duration: 0.65,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
  });
  const flourish = document.querySelector('.script-flourish path');
  if (flourish) {
    gsap.fromTo(flourish, { strokeDashoffset: 220 }, { strokeDashoffset: 0, duration: 0.9, delay: 0.35, ease: 'power2.out' });
  }
}

function initCursorAndMagnetics() {
  if (isTouch || isMotionOff() || !window.gsap) return;
  const dot = document.getElementById('cursor-dot');
  if (!dot) return;

  const xTo = gsap.quickTo(dot, 'x', { duration: 0.18, ease: 'power3.out' });
  const yTo = gsap.quickTo(dot, 'y', { duration: 0.18, ease: 'power3.out' });
  let shown = false;

  window.addEventListener('pointermove', (e) => {
    if (!shown) {
      shown = true;
      dot.classList.add('is-visible');
    }
    xTo(e.clientX);
    yTo(e.clientY);
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', () => {
    shown = false;
    dot.classList.remove('is-visible');
  });
  window.addEventListener('scroll', () => {
    if (shown) {
      shown = false;
      dot.classList.remove('is-visible');
    }
  }, { passive: true });

  document.querySelectorAll('a, button').forEach((el) => {
    el.addEventListener('pointerenter', () => dot.classList.add('is-hover'));
    el.addEventListener('pointerleave', () => dot.classList.remove('is-hover'));
  });

  document.querySelectorAll('.magnetic').forEach((btn) => {
    const bx = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
    const by = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      bx(((e.clientX - r.left) / r.width - 0.5) * 14);
      by(((e.clientY - r.top) / r.height - 0.5) * 10);
    });
    btn.addEventListener('pointerleave', () => { bx(0); by(0); });
  });
}

// =========================================================================
// 3. LENIS + GSAP SCROLLTRIGGER STORY CHOREOGRAPHY (Top-to-Bottom Order!)
// =========================================================================
let lenis = null;

function initScrollStory() {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  if (window.MotionPathPlugin) gsap.registerPlugin(MotionPathPlugin);
  ScrollTrigger.config({ ignoreMobileResize: true });

  if (!isMotionOff() && window.Lenis) {
    lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
    });
    lenis.on('scroll', (e) => {
      window.FB_SCROLL_Y = e.scroll;
      ScrollTrigger.update();
    });
    gsap.ticker.add((time) => { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  // Keep master scroll coordinate synced on native touch/programmatic scroll too!
  window.addEventListener('scroll', () => {
    window.FB_SCROLL_Y = window.scrollY;
  }, { passive: true });

  // Smooth anchor scrolling
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      closeDrawer();
      if (lenis) lenis.scrollTo(target, { offset: 0 });
      else target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Nav hide-on-scroll-down / solid-after-60px + top-right persistent FAB pill
  const nav = document.getElementById('site-nav');
  const fab = document.getElementById('fab-order');
  let lastY = window.scrollY;
  let navHidden = false;

  function syncNavBar() {
    const y = window.scrollY;
    const solid = y > 60;
    nav.classList.toggle('is-solid', solid);
    if (y > 220 && y > lastY + 8) {
      navHidden = true;
      nav.classList.add('is-hidden');
    } else if (y < lastY - 8 || y <= 140) {
      navHidden = false;
      nav.classList.remove('is-hidden');
    }
    if (fab) {
      fab.classList.toggle('is-visible', navHidden || trayState.items.length > 0);
    }
    lastY = y;
  }
  window.addEventListener('scroll', syncNavBar, { passive: true });
  syncNavBar();

  if (isMotionOff()) {
    // Make scrubbed statement visible immediately when Motion is Off
    document.querySelectorAll('.statement > span').forEach((s) => { s.style.opacity = '1'; });
    return;
  }

  // ---- CONTINUOUS EDITORIAL COPY CHOREOGRAPHY SYNCED TO SINGLE 3D TRACK ----
  // Hero corner copy fades completely out BEFORE bottom card reaches the fixed 3D box (zero ghost overlap!)
  gsap.to('#hero .hero__top-left, #hero .hero__bottom-right', {
    y: -24,
    opacity: 0,
    ease: 'power1.out',
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: 'bottom 64%',
      scrub: 0.35,
    },
  });

  // Single timeline for Unveil copy (delays enter until Hero has cleared; crisp rhythmic handoff!)
  const unveilTl = gsap.timeline({
    scrollTrigger: {
      trigger: '#unveil',
      start: 'top 26%',
      end: 'bottom 60%',
      scrub: 0.45,
    },
  });
  unveilTl
    .fromTo('#unveil .unveil__top-left, #unveil .unveil__bottom-right',
      { y: 18, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.14, ease: 'power2.out' }
    )
    .to('#unveil .unveil__top-left, #unveil .unveil__bottom-right', { y: 0, opacity: 1, duration: 0.70 })
    .to('#unveil .unveil__top-left, #unveil .unveil__bottom-right', { y: -18, opacity: 0, duration: 0.16, ease: 'power2.in' });

  // Single timeline for Anatomy HUD (fades in cleanly once pinned at top — never half-clipped at bottom!)
  const anatTl = gsap.timeline({
    scrollTrigger: {
      trigger: '#anatomy',
      start: 'top 22%',
      end: 'bottom 82%',
      scrub: 0.45,
    },
  });
  anatTl
    .fromTo('#anatomy .anatomy__hud',
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.11, ease: 'power2.out' }
    )
    .to('#anatomy .anatomy__hud', { opacity: 1, y: 0, duration: 0.77 })
    .to('#anatomy .anatomy__hud', { opacity: 0, y: -14, duration: 0.12, ease: 'power2.in' });

  // Customizer panel arrives smoothly AFTER the 3D box has already cleared into the right lane
  gsap.fromTo('#customizer .customizer__panel',
    { opacity: 0, y: 24 },
    {
      opacity: 1,
      y: 0,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: '#customizer',
        start: 'top 68%',
        end: 'top 28%',
        scrub: 0.4,
      },
    }
  );

  // Clickable Index 01–06 buttons jump smoothly to the exact measured landmark slice!
  document.querySelectorAll('#anatomy-index .idx-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.layer || 0);
      const lm = window.FB_LM;
      const startY = lm ? lm.yAnatIn : document.getElementById('anatomy').offsetTop;
      const endY = lm ? lm.yAnatOut : (startY + document.getElementById('anatomy').offsetHeight - window.innerHeight);
      const targetScroll = startY + ((idx + 0.5) / 6) * (endY - startY);
      if (lenis) lenis.scrollTo(targetScroll);
      else window.scrollTo({ top: targetScroll, behavior: 'smooth' });
    });
  });

  // ---- SECTION 5: Scrubbed Editorial Statement + Counters ----
  const words = gsap.utils.toArray('#statement-text > span');
  if (words.length) {
    gsap.to(words, {
      opacity: 1,
      stagger: 0.05,
      ease: 'none',
      scrollTrigger: {
        trigger: '#promise',
        start: 'top 76%',
        end: 'center 42%',
        scrub: 0.6,
      },
    });
  }
  document.querySelectorAll('.chip').forEach((chip) => {
    gsap.fromTo(chip, { '--chip-scale': 0 }, {
      '--chip-scale': 1,
      duration: 0.7,
      ease: 'power3.out',
      scrollTrigger: { trigger: chip, start: 'top 84%', once: true },
    });
  });

  document.querySelectorAll('.stat-num[data-count]').forEach((el) => {
    const endVal = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const obj = { val: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: 'top 95%',
      once: true,
      onEnter: () => {
        gsap.to(obj, {
          val: endVal,
          duration: 0.45,
          ease: 'power3.out',
          onUpdate: () => { el.textContent = `${Math.round(obj.val)}${suffix}`; },
          onComplete: () => { el.textContent = `${endVal}${suffix}`; },
        });
      },
    });
  });

  // ---- SECTION 6: Menu Cards Staggered Reveal (no CSS transform transition clash!) ----
  ScrollTrigger.batch('.cookie-card', {
    start: 'top 88%',
    once: true,
    onEnter: (batch) => {
      gsap.from(batch, {
        y: 28,
        opacity: 0,
        duration: 0.65,
        stagger: 0.07,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
  });

  // ---- SECTION 7: Process Strip Stagger ----
  gsap.from('.step-card', {
    y: 26,
    opacity: 0,
    duration: 0.65,
    stagger: 0.1,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
    scrollTrigger: { trigger: '.process-steps', start: 'top 86%', once: true },
  });

  // ---- SECTION 8: Pinned Horizontal Craft Gallery (Desktop Fine Pointer ONLY!) ----
  if (!isTouch) {
    const viewport = document.getElementById('gallery-viewport');
    const track = document.getElementById('gallery-track');
    if (viewport && track) {
      let maxShift = 0;
      const measureTrack = () => {
        maxShift = Math.max(0, track.scrollWidth - viewport.clientWidth + 48);
      };
      measureTrack();
      ScrollTrigger.addEventListener('refreshInit', measureTrack);

      gsap.to(track, {
        x: () => -maxShift,
        ease: 'none',
        scrollTrigger: {
          trigger: '#gallery',
          pin: true,
          start: 'top top',
          end: () => `+=${Math.min(Math.max(maxShift, 600), 2200)}`,
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });
    }
  } else {
    const hint = document.getElementById('gallery-hint');
    if (hint) hint.textContent = 'Swipe sideways to explore →';
  }

  // ---- SECTION 9: Lalitpur -> Kathmandu MotionPath Delivery Route ----
  const routeBox = document.getElementById('route-box');
  const routePath = document.getElementById('route-path');
  if (routeBox && routePath && window.MotionPathPlugin) {
    gsap.to(routeBox, {
      motionPath: {
        path: routePath,
        align: routePath,
        alignOrigin: [0.5, 0.5],
        autoRotate: true,
      },
      ease: 'none',
      scrollTrigger: {
        trigger: '#delivery',
        start: 'top 78%',
        end: 'bottom 45%',
        scrub: 0.8,
      },
    });
  }

  // ---- SECTION 10: Footer Giant Letters Rise ----
  gsap.from('#footer-wordmark span', {
    yPercent: 95,
    opacity: 0,
    duration: 0.72,
    stagger: 0.04,
    ease: 'expo.out',
    clearProps: 'transform,opacity',
    scrollTrigger: { trigger: '#footer', start: 'top 86%', once: true },
  });

  // Active nav link highlight (created AFTER all pins so positions are exact!)
  const navLinks = Array.from(document.querySelectorAll('.nav__links a'));
  navLinks.forEach((link) => {
    const id = link.getAttribute('href');
    const sec = id ? document.querySelector(id) : null;
    if (!sec) return;
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 52%',
      end: 'bottom 52%',
      onToggle: (self) => {
        if (self.isActive) {
          navLinks.forEach((l) => l.classList.toggle('is-active', l === link));
        }
      },
    });
  });

  // Mobile quick bar appears cleanly AFTER #hero and hides during #customizer & #footer so CTAs are never covered!
  const mobileBar = document.getElementById('mobile-bar');
  if (mobileBar) {
    let pastHero = false;
    let inCust = false;
    let inFooter = false;
    const syncMobBar = () => {
      mobileBar.classList.toggle('is-hidden', !pastHero || inCust || inFooter);
    };
    ScrollTrigger.create({
      trigger: '#hero',
      start: 'bottom 78%',
      onEnter: () => { pastHero = true; syncMobBar(); },
      onLeaveBack: () => { pastHero = false; syncMobBar(); },
    });
    ScrollTrigger.create({
      trigger: '#customizer',
      start: 'top 72%',
      end: 'bottom 60%',
      onToggle: (self) => { inCust = self.isActive; syncMobBar(); },
    });
    ScrollTrigger.create({
      trigger: '#footer',
      start: 'top 92%',
      onEnter: () => { inFooter = true; syncMobBar(); },
      onLeaveBack: () => { inFooter = false; syncMobBar(); },
    });
  }

  // Keep 3D leader line anchors fresh after fonts/layout refresh
  ScrollTrigger.addEventListener('refresh', () => {
    if (window.FB_SCENE) window.FB_SCENE.remeasure();
  });
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

// =========================================================================
// 4. REAL REELS VISIBILITY AUTO-PLAY (Only highest visible video plays!)
// =========================================================================
function initReelsObserver() {
  const videos = Array.from(document.querySelectorAll('.reel-video'));
  if (!videos.length || !('IntersectionObserver' in window)) return;
  const ratios = new Map();

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => ratios.set(e.target, e.intersectionRatio));
    let bestVid = null;
    let bestRatio = 0.25;
    ratios.forEach((r, v) => {
      if (r > bestRatio) { bestRatio = r; bestVid = v; }
    });
    videos.forEach((v) => {
      if (!isMotionOff() && (v === bestVid || (!isTouch && (ratios.get(v) || 0) > 0.35))) {
        v.play().catch(() => {});
      } else {
        v.pause();
      }
    });
  }, { threshold: [0, 0.25, 0.5, 0.75] });

  videos.forEach((v) => io.observe(v));
}

// =========================================================================
// 5. LIVE 3D BUILD-YOUR-BOX CUSTOMIZER + ENQUIRY TRAY DIALOG
// =========================================================================
const custState = {
  flavourKey: 'brown-butter',
  flavourLabel: 'Brown Butter Choc',
  ribbonKey: 'burgundy',
  ribbonLabel: 'Signature Burgundy Ribbon',
  sizeLabel: 'Box of 4 Cookies (400g)',
};

const trayState = { items: [] };
let lastFocusBeforeTray = null;

function updateCustSummary() {
  const el = document.getElementById('cust-summary');
  if (el) el.textContent = `${custState.sizeLabel} · ${custState.flavourLabel} · ${custState.ribbonLabel}`;
}

function initCustomizer() {
  document.querySelectorAll('.pill[data-flavour]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pill[data-flavour]').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-selected', on);
        b.setAttribute('aria-pressed', String(on));
      });
      custState.flavourKey = btn.dataset.flavour;
      custState.flavourLabel = btn.textContent.trim();
      updateCustSummary();
      if (window.FB_SCENE) window.FB_SCENE.setFlavour(custState.flavourKey);
    });
  });

  document.querySelectorAll('.pill[data-ribbon]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pill[data-ribbon]').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-selected', on);
        b.setAttribute('aria-pressed', String(on));
      });
      custState.ribbonKey = btn.dataset.ribbon;
      custState.ribbonLabel = btn.textContent.trim() + ' Ribbon';
      updateCustSummary();
      if (window.FB_SCENE) window.FB_SCENE.setRibbon(custState.ribbonKey);
    });
  });

  document.querySelectorAll('.pill[data-size]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pill[data-size]').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-selected', on);
        b.setAttribute('aria-pressed', String(on));
      });
      custState.sizeLabel = btn.dataset.size;
      updateCustSummary();
    });
  });

  const addCustBtn = document.getElementById('cust-add-btn');
  if (addCustBtn) {
    addCustBtn.addEventListener('click', () => {
      const label = `Custom ${custState.sizeLabel} (${custState.flavourLabel}, ${custState.ribbonLabel})`;
      addItemToTray(label, addCustBtn);
      openTray(addCustBtn);
    });
  }
}

function flyDotToTray(sourceEl) {
  if (isMotionOff() || !sourceEl || !window.gsap) return;
  const target = document.getElementById('fab-order')?.classList.contains('is-visible')
    ? document.getElementById('fab-order')
    : document.getElementById('nav-order-btn');
  if (!target) return;
  const sr = sourceEl.getBoundingClientRect();
  const tr = target.getBoundingClientRect();
  const dot = document.createElement('span');
  dot.className = 'fly-dot';
  dot.style.left = `${sr.left + sr.width / 2 - 7}px`;
  dot.style.top = `${sr.top + sr.height / 2 - 7}px`;
  document.body.appendChild(dot);

  gsap.to(dot, {
    x: tr.left + tr.width / 2 - (sr.left + sr.width / 2),
    y: tr.top + tr.height / 2 - (sr.top + sr.height / 2),
    scale: 0.45,
    duration: 0.55,
    ease: 'power2.inOut',
    onComplete: () => dot.remove(),
  });
}

function addItemToTray(name, sourceEl) {
  const existing = trayState.items.find((i) => i.name === name);
  if (existing) existing.qty += 1;
  else trayState.items.push({ name, qty: 1 });
  renderTray();
  flyDotToTray(sourceEl);
}

function renderTray() {
  const total = trayState.items.reduce((sum, i) => sum + i.qty, 0);
  const navCount = document.getElementById('nav-count');
  const fab = document.getElementById('fab-order');
  const fabLabel = document.getElementById('fab-order-label');
  const mbarCount = document.getElementById('mbar-count');

  if (navCount) {
    navCount.textContent = String(total);
    navCount.hidden = total === 0;
  }
  if (fabLabel) fabLabel.textContent = total > 0 ? `Enquiry (${total})` : 'Order';
  if (fab && total > 0) fab.classList.add('is-visible');
  if (mbarCount) mbarCount.textContent = total > 0 ? `(${total})` : '';

  const list = document.getElementById('tray-items');
  if (!list) return;
  if (!trayState.items.length) {
    list.innerHTML = '<p class="tray-empty">Your cookie box is empty. Tap <strong>+</strong> on any flavour or build a custom box above.</p>';
    return;
  }
  list.innerHTML = '';
  trayState.items.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'tray-row';
    const nameEl = document.createElement('span');
    nameEl.className = 'tray-row__name';
    nameEl.textContent = item.name;
    const qtyWrap = document.createElement('div');
    qtyWrap.className = 'tray-qty';

    const dec = document.createElement('button');
    dec.type = 'button'; dec.className = 'qty-btn'; dec.textContent = '−';
    dec.setAttribute('aria-label', `Remove one ${item.name}`);
    dec.addEventListener('click', () => {
      item.qty -= 1;
      if (item.qty <= 0) trayState.items.splice(idx, 1);
      renderTray();
    });

    const num = document.createElement('span');
    num.textContent = String(item.qty);

    const inc = document.createElement('button');
    inc.type = 'button'; inc.className = 'qty-btn'; inc.textContent = '+';
    inc.setAttribute('aria-label', `Add one ${item.name}`);
    inc.addEventListener('click', () => { item.qty += 1; renderTray(); });

    qtyWrap.append(dec, num, inc);
    row.append(nameEl, qtyWrap);
    list.appendChild(row);
  });
}

// Tomorrow local date helper (NEVER toISOString() which uses UTC!)
function getTomorrowLocalISO() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  // If tomorrow is Saturday (6), default gracefully to Sunday!
  if (d.getDay() === 6) d.setDate(d.getDate() + 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function buildEnquiryMessage() {
  const name = document.getElementById('tray-name')?.value.trim() || 'A cookie lover';
  const date = document.getElementById('tray-date')?.value || getTomorrowLocalISO();
  const method = document.getElementById('tray-method')?.value || 'Kathmandu Valley Delivery';
  const notes = document.getElementById('tray-notes')?.value.trim() || '';
  const itemsText = trayState.items.length
    ? trayState.items.map((i) => `• ${i.qty}× ${i.name}`).join('\n')
    : `• Custom ${custState.sizeLabel} (${custState.flavourLabel}, ${custState.ribbonLabel})`;

  return `Hi First Bite! I'd love to pre-order:\n${itemsText}\n\nName: ${name}\nDate: ${date}\nMethod: ${method}${notes ? `\nNotes: ${notes}` : ''}\n(Sent via First Bite interactive demo)`;
}

const trayBackdrop = document.getElementById('tray-backdrop');
const trayDialog = document.getElementById('tray-dialog');

function openTray(opener) {
  if (!trayBackdrop) return;
  lastFocusBeforeTray = opener || document.activeElement;
  trayBackdrop.hidden = false;
  document.body.style.overflow = 'hidden';
  if (lenis) lenis.stop();
  renderTray();
  const firstInput = document.getElementById('tray-name');
  if (firstInput) firstInput.focus();
}

function closeTray() {
  if (!trayBackdrop || trayBackdrop.hidden) return;
  trayBackdrop.hidden = true;
  document.body.style.overflow = '';
  if (lenis) lenis.start();
  if (lastFocusBeforeTray && typeof lastFocusBeforeTray.focus === 'function' &&
      getComputedStyle(lastFocusBeforeTray).visibility !== 'hidden') {
    lastFocusBeforeTray.focus();
  } else {
    document.getElementById('nav-order-btn')?.focus();
  }
}

function initTrayAndMenus() {
  const dateInput = document.getElementById('tray-date');
  const toast = document.getElementById('tray-toast');
  if (dateInput) {
    const minStr = getTomorrowLocalISO();
    dateInput.min = minStr;
    dateInput.value = minStr;
    dateInput.addEventListener('change', () => {
      const parts = dateInput.value.split('-').map(Number);
      if (parts.length === 3) {
        const picked = new Date(parts[0], parts[1] - 1, parts[2]);
        if (picked.getDay() === 6) {
          dateInput.setAttribute('aria-invalid', 'true');
          if (toast) toast.textContent = 'First Bite is closed every Saturday — please pick Sunday through Friday!';
        } else {
          dateInput.removeAttribute('aria-invalid');
          if (toast && toast.textContent.includes('Saturday')) toast.textContent = '';
        }
      }
    });
  }

  document.querySelectorAll('[data-add]').forEach((btn) => {
    btn.addEventListener('click', () => addItemToTray(btn.dataset.add, btn));
  });

  ['nav-order-btn', 'fab-order', 'delivery-tray-btn', 'footer-order-btn', 'mbar-tray-btn'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => openTray(el));
  });

  document.getElementById('tray-close')?.addEventListener('click', closeTray);
  trayBackdrop?.addEventListener('click', (e) => {
    if (e.target === trayBackdrop) closeTray();
  });

  // Accessible keyboard focus trap + Esc close inside tray dialog AND mobile drawer
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (trayBackdrop && !trayBackdrop.hidden) closeTray();
      if (drawer && !drawer.hidden) closeDrawer();
    }
    if (e.key === 'Tab') {
      const activeModal = (trayBackdrop && !trayBackdrop.hidden)
        ? trayDialog
        : (drawer && !drawer.hidden ? drawer.querySelector('.drawer__panel') : null);
      if (!activeModal) return;
      const focusables = activeModal.querySelectorAll('button, input, select, textarea, a[href]');
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  });

  document.getElementById('tray-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (dateInput && dateInput.value) {
      const p = dateInput.value.split('-').map(Number);
      if (p.length === 3 && new Date(p[0], p[1] - 1, p[2]).getDay() === 6) {
        dateInput.setAttribute('aria-invalid', 'true');
        if (toast) toast.textContent = 'First Bite is closed every Saturday — please pick Sunday through Friday!';
        dateInput.focus();
        return;
      }
      dateInput.removeAttribute('aria-invalid');
    }
    const msg = encodeURIComponent(buildEnquiryMessage());
    // Demo placeholder Nepal number (clearly labelled in UI)
    window.open(`https://wa.me/9779800000000?text=${msg}`, '_blank', 'noopener');
    if (toast) toast.textContent = 'Opened WhatsApp pre-order draft (demo placeholder number).';
  });

  document.getElementById('tray-copy-ig')?.addEventListener('click', async () => {
    const msg = buildEnquiryMessage();
    try {
      await navigator.clipboard.writeText(msg);
      if (toast) toast.textContent = 'Order copied! Opening @firstbite.np Instagram DM…';
    } catch {
      if (toast) toast.textContent = 'Opening @firstbite.np on Instagram…';
    }
    window.open('https://www.instagram.com/firstbite.np/', '_blank', 'noopener');
  });

  renderTray();
}

// =========================================================================
// 6. MOBILE DRAWER & WORKING FOOTER MOTION TOGGLE (localStorage)
// =========================================================================
const drawer = document.getElementById('mobile-drawer');
const burger = document.getElementById('nav-burger');

function openDrawer() {
  if (!drawer) return;
  drawer.hidden = false;
  burger?.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
  if (lenis) lenis.stop();
  document.getElementById('drawer-close')?.focus();
}

function closeDrawer() {
  if (!drawer || drawer.hidden) return;
  drawer.hidden = true;
  burger?.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
  if (lenis) lenis.start();
  burger?.focus();
}

function initDrawerAndMotionToggle() {
  burger?.addEventListener('click', openDrawer);
  document.getElementById('drawer-close')?.addEventListener('click', closeDrawer);
  drawer?.addEventListener('click', (e) => { if (e.target === drawer) closeDrawer(); });

  const toggleBtn = document.getElementById('motion-toggle');
  const toggleTxt = document.getElementById('motion-toggle-text');
  const syncToggleUI = () => {
    const off = isMotionOff();
    if (toggleBtn) toggleBtn.setAttribute('aria-pressed', String(!off));
    if (toggleTxt) toggleTxt.textContent = off ? 'Motion: Off' : 'Motion: On';
  };
  syncToggleUI();

  toggleBtn?.addEventListener('click', () => {
    const nextOff = !isMotionOff();
    try { localStorage.setItem('fb_motion', nextOff ? 'off' : 'on'); } catch {}
    window.location.reload();
  });
}

// =========================================================================
// INIT ON DOM READY
// =========================================================================
function boot() {
  runPreloaderVisual();
  initCursorAndMagnetics();
  initScrollStory();
  initReelsObserver();
  initCustomizer();
  initTrayAndMenus();
  initDrawerAndMotionToggle();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
