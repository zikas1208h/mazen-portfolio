(function () {
  'use strict';

  var PAGE_LOADED_AT = Date.now();
  var THEME_STORAGE_KEY = 'mh-theme';
  var RL_STORAGE_KEY = 'mh-contact-rl';
  var RL_MAX_HITS = 3;
  var RL_WINDOW_MS = 5 * 60 * 1000;
  var MIN_DWELL_MS = 1500;
  var REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Apply saved theme immediately (zero inline script needed for strict CSP)
  try {
    if (localStorage.getItem(THEME_STORAGE_KEY) === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    }
  } catch (e) {}

  // Runtime-decoded contact details (prevents static HTML/regex scraper harvesting)
  var WA_CODES = [50, 48, 49, 48, 48, 49, 49, 57, 51, 54, 55, 57];
  var WA_DISPLAY_CODES = [43, 50, 48, 32, 49, 48, 48, 32, 49, 49, 57, 32, 51, 54, 55, 57];
  var EMAIL_CODES = [90, 105, 107, 97, 115, 49, 50, 48, 56, 104, 64, 103, 109, 97, 105, 108, 46, 99, 111, 109];

  function decodeChars(codes) {
    return String.fromCharCode.apply(null, codes);
  }

  function getWaNumber() { return decodeChars(WA_CODES); }
  function getWaDisplay() { return decodeChars(WA_DISPLAY_CODES); }
  function getEmail() { return decodeChars(EMAIL_CODES); }

  var ALLOWED_SCOPES = [
    'Mobile App + Backend MVP',
    'Paymob / InstaPay / WhatsApp Integration',
    'Backend Optimization / Concurrency / Algorithm',
    'Agency Subcontract / Freelance Bench'
  ];

  var ALLOWED_TIMELINES = [
    'Within 1–2 weeks',
    '3–4 weeks',
    '1–2 months',
    'Flexible / Exploring'
  ];

  function sanitizeSingleLine(val, maxLen) {
    return String(val || '')
      .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLen);
  }

  function sanitizeMultiline(val, maxLen) {
    return String(val || '')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F<>]/g, '')
      .trim()
      .slice(0, maxLen);
  }

  function checkRateLimit() {
    var now = Date.now();
    var hits = [];
    try {
      var raw = localStorage.getItem(RL_STORAGE_KEY);
      if (raw) hits = JSON.parse(raw);
      if (!Array.isArray(hits)) hits = [];
    } catch (e) {
      hits = [];
    }
    hits = hits.filter(function (ts) { return typeof ts === 'number' && (now - ts) < RL_WINDOW_MS; });
    if (hits.length >= RL_MAX_HITS) {
      var waitSec = Math.ceil((RL_WINDOW_MS - (now - hits[0])) / 1000);
      return { allowed: false, waitSec: waitSec };
    }
    hits.push(now);
    try {
      localStorage.setItem(RL_STORAGE_KEY, JSON.stringify(hits));
    } catch (e) {}
    return { allowed: true, waitSec: 0 };
  }

  /* ------------------------------------------------------------------------
     1. Live Cairo Clock (Africa/Cairo, 24h)
     ------------------------------------------------------------------------ */
  var cairoClockEl = document.getElementById('cairo-clock');
  var clockFmt = null;
  try {
    clockFmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Cairo',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  } catch (e) {}

  function updateClock() {
    if (!cairoClockEl) return;
    if (clockFmt) {
      cairoClockEl.textContent = clockFmt.format(new Date());
    } else {
      var d = new Date();
      var p = function (n) { return n < 10 ? '0' + n : String(n); };
      cairoClockEl.textContent = p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
    }
  }
  updateClock();
  window.setInterval(updateClock, 1000);

  /* ------------------------------------------------------------------------
     2. Invert Theme Toggle (OLED Black default / Paper Light)
     ------------------------------------------------------------------------ */
  var themeToggleBtn = document.getElementById('theme-toggle');
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var redrawModular = null;

  function syncThemeUI() {
    var isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-pressed', String(isLight));
      var label = themeToggleBtn.querySelector('.theme-label');
      if (label) label.textContent = isLight ? 'DARK' : 'INVERT';
    }
    if (themeMeta) themeMeta.setAttribute('content', isLight ? '#F5F5F2' : '#000000');
    if (typeof redrawModular === 'function') redrawModular();
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function () {
      var isLight = document.documentElement.getAttribute('data-theme') === 'light';
      if (isLight) {
        document.documentElement.removeAttribute('data-theme');
        try { localStorage.setItem(THEME_STORAGE_KEY, 'dark'); } catch (e) {}
      } else {
        document.documentElement.setAttribute('data-theme', 'light');
        try { localStorage.setItem(THEME_STORAGE_KEY, 'light'); } catch (e) {}
      }
      syncThemeUI();
    });
  }
  syncThemeUI();

  /* ------------------------------------------------------------------------
     3. Top 2px Scroll Progress Bar
     ------------------------------------------------------------------------ */
  var progressEl = document.getElementById('scroll-progress');
  var progressTicking = false;

  function updateScrollProgress() {
    progressTicking = false;
    if (!progressEl) return;
    var doc = document.documentElement;
    var maxScroll = doc.scrollHeight - doc.clientHeight;
    var ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    progressEl.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
  }

  window.addEventListener('scroll', function () {
    if (!progressTicking) {
      progressTicking = true;
      window.requestAnimationFrame(updateScrollProgress);
    }
  }, { passive: true });
  updateScrollProgress();

  /* ------------------------------------------------------------------------
     4. Full-Height Monochrome Slide-Out Menu Drawer
     ------------------------------------------------------------------------ */
  var menuToggle = document.getElementById('menu-toggle');
  var menuClose = document.getElementById('menu-close');
  var menuDrawer = document.getElementById('menu-drawer');
  var menuBackdrop = document.getElementById('menu-backdrop');

  function setMenuOpen(open) {
    if (!menuDrawer || !menuToggle) return;
    menuDrawer.hidden = !open;
    if (menuBackdrop) menuBackdrop.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    if (open && menuClose) {
      menuClose.focus();
    }
  }

  if (menuToggle && menuDrawer) {
    menuToggle.addEventListener('click', function () {
      setMenuOpen(menuDrawer.hidden);
    });
    if (menuClose) {
      menuClose.addEventListener('click', function () {
        setMenuOpen(false);
        menuToggle.focus();
      });
    }
    if (menuBackdrop) {
      menuBackdrop.addEventListener('click', function () { setMenuOpen(false); });
    }
    menuDrawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setMenuOpen(false); });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !menuDrawer.hidden) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Pixel-Scramble Headline Decode Animation (500ms mechanical reveal)
     ------------------------------------------------------------------------ */
  var scrambleLines = Array.prototype.slice.call(document.querySelectorAll('.scramble-line'));
  var glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/';

  if (!REDUCED_MOTION && scrambleLines.length) {
    scrambleLines.forEach(function (el, lineIndex) {
      var target = el.getAttribute('data-text') || el.textContent;
      var duration = 480 + lineIndex * 110;
      var start = performance.now() + lineIndex * 70;

      function frame(now) {
        if (now < start) {
          window.requestAnimationFrame(frame);
          return;
        }
        var t = Math.min(1, (now - start) / duration);
        var resolvedCount = Math.floor(t * target.length);
        var out = '';
        for (var i = 0; i < target.length; i++) {
          if (i < resolvedCount || target[i] === ' ') {
            out += target[i];
          } else {
            out += glyphs[Math.floor(Math.random() * glyphs.length)];
          }
        }
        el.textContent = out;
        if (t < 1) {
          window.requestAnimationFrame(frame);
        } else {
          el.textContent = target;
        }
      }
      window.requestAnimationFrame(frame);
    });
  }

  /* ------------------------------------------------------------------------
     6. Interactive 3D Mouse-Parallax Tilt on Hero Sculpture
     ------------------------------------------------------------------------ */
  var heroStage = document.getElementById('hero-visual-stage');
  var heroTilt = document.getElementById('hero-art-tilt');

  if (!REDUCED_MOTION && heroStage && heroTilt) {
    var reticle = document.getElementById('hero-reticle');
    var reticleCoords = document.getElementById('reticle-coords');
    var rxLine = reticle ? reticle.querySelector('.reticle-x') : null;
    var ryLine = reticle ? reticle.querySelector('.reticle-y') : null;

    heroStage.addEventListener('pointermove', function (e) {
      var rect = heroStage.getBoundingClientRect();
      var lx = e.clientX - rect.left;
      var ly = e.clientY - rect.top;
      var nx = lx / rect.width - 0.5;
      var ny = ly / rect.height - 0.5;
      var ry = (nx * 10).toFixed(2);
      var rx = (-ny * 10).toFixed(2);
      heroTilt.style.transform = 'perspective(900px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)';
      if (reticle && e.pointerType === 'mouse') {
        reticle.hidden = false;
        if (rxLine) rxLine.style.top = ly + 'px';
        if (ryLine) ryLine.style.left = lx + 'px';
        if (reticleCoords) {
          reticleCoords.textContent = 'X:' + Math.round(lx).toString().padStart(3, '0') + ' Y:' + Math.round(ly).toString().padStart(3, '0');
          reticleCoords.style.left = Math.min(rect.width - 110, lx + 12) + 'px';
          reticleCoords.style.top = Math.max(12, ly - 24) + 'px';
        }
      }
    });
    heroStage.addEventListener('pointerleave', function () {
      heroTilt.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
      if (reticle) reticle.hidden = true;
    });
  }

  /* ------------------------------------------------------------------------
     7. Expandable Detailed Information Drawers inside Flagship Showcases
     ------------------------------------------------------------------------ */
  var detailToggles = Array.prototype.slice.call(document.querySelectorAll('.detail-toggle'));
  detailToggles.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetId = btn.getAttribute('aria-controls');
      if (!targetId) return;
      var panel = document.getElementById(targetId);
      if (!panel) return;
      var expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      panel.hidden = expanded;
      btn.textContent = expanded ? 'DETAILED INFORMATION' : 'HIDE DETAILS';
    });
  });

  /* ------------------------------------------------------------------------
     8. Kinetic Monochrome Interlocking Modular-Grid Canvas (HOW & WHY?)
     ------------------------------------------------------------------------ */
  var modCanvas = document.getElementById('modular-canvas');
  if (modCanvas && modCanvas.getContext) {
    var mCtx = modCanvas.getContext('2d');
    var mWidth = 0;
    var mHeight = 0;
    var mDpr = Math.min(window.devicePixelRatio || 1, 2);
    var mRaf = null;
    var mTime = 0;
    var mPointer = { x: -999, y: -999, active: false };

    function resizeModular() {
      var rect = modCanvas.parentElement.getBoundingClientRect();
      mWidth = Math.max(260, Math.floor(rect.width));
      mHeight = Math.max(220, Math.floor(rect.height));
      mDpr = Math.min(window.devicePixelRatio || 1, 2);
      modCanvas.width = Math.floor(mWidth * mDpr);
      modCanvas.height = Math.floor(mHeight * mDpr);
      modCanvas.style.width = mWidth + 'px';
      modCanvas.style.height = mHeight + 'px';
      mCtx.setTransform(mDpr, 0, 0, mDpr, 0, 0);
    }

    function readMonoColors() {
      var st = getComputedStyle(document.documentElement);
      return {
        bg: st.getPropertyValue('--bg').trim() || '#000000',
        ink: st.getPropertyValue('--ink').trim() || '#FFFFFF',
        dash: st.getPropertyValue('--dash').trim() || '#262626'
      };
    }

    function drawModular(advance) {
      var c = readMonoColors();
      if (advance) mTime += 0.018;

      mCtx.fillStyle = c.bg;
      mCtx.fillRect(0, 0, mWidth, mHeight);

      var cols = 7;
      var rows = 3;
      var cell = Math.min(mWidth / (cols + 1.4), mHeight / (rows + 1.3));
      var r = cell * 0.34;
      var gridW = (cols - 1) * cell;
      var gridH = (rows - 1) * cell;
      var ox = (mWidth - gridW) * 0.5;
      var oy = (mHeight - gridH) * 0.5;

      // Subtle echo outline layer below for brutalist depth
      mCtx.save();
      mCtx.strokeStyle = c.dash;
      mCtx.lineWidth = 1.2;
      for (var er = 0; er < rows; er++) {
        for (var ec = 0; ec < cols; ec++) {
          var ex = ox + ec * cell;
          var ey = oy + er * cell + r * 0.9;
          mCtx.beginPath();
          mCtx.arc(ex, ey, r * 0.88, 0, Math.PI * 2);
          mCtx.stroke();
        }
      }
      mCtx.restore();

      // Solid interlocking metaball bridges
      mCtx.fillStyle = c.ink;
      mCtx.strokeStyle = c.ink;
      mCtx.lineCap = 'round';

      var nodes = [];
      for (var row = 0; row < rows; row++) {
        for (var col = 0; col < cols; col++) {
          var px = ox + col * cell;
          var py = oy + row * cell;
          var wave = Math.sin(mTime + col * 0.85 + row * 1.1);
          var active = ((col + row) % 2 === 0) || wave > 0.25;
          var dist = mPointer.active ? Math.hypot(mPointer.x - px, mPointer.y - py) : 999;
          var boost = dist < cell * 2.1 ? (1 - dist / (cell * 2.1)) : 0;
          nodes.push({ row: row, col: col, x: px, y: py, active: active || boost > 0.25, radius: r * (0.82 + boost * 0.24 + wave * 0.06) });
        }
      }

      // Draw bridges between adjacent active nodes
      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        if (!a.active) continue;
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j];
          if (!b.active) continue;
          var manhattan = Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
          var diag = Math.abs(a.row - b.row) === 1 && Math.abs(a.col - b.col) === 1;
          if (manhattan === 1 || (diag && (a.row + a.col) % 2 === 0)) {
            mCtx.lineWidth = Math.min(a.radius, b.radius) * 0.92;
            mCtx.beginPath();
            mCtx.moveTo(a.x, a.y);
            mCtx.lineTo(b.x, b.y);
            mCtx.stroke();
          }
        }
      }

      // Draw solid white/ink nodes
      nodes.forEach(function (n) {
        if (!n.active) return;
        mCtx.beginPath();
        mCtx.arc(n.x, n.y, Math.max(4, n.radius), 0, Math.PI * 2);
        mCtx.fill();
      });

      // Punch crisp negative-space dots inside alternating nodes
      mCtx.fillStyle = c.bg;
      nodes.forEach(function (n) {
        if (n.active && (n.row + n.col) % 2 === 1) {
          mCtx.beginPath();
          mCtx.arc(n.x, n.y, n.radius * 0.28, 0, Math.PI * 2);
          mCtx.fill();
        }
      });
    }

    function mLoop() {
      if (document.hidden) {
        mRaf = null;
        return;
      }
      drawModular(true);
      mRaf = window.requestAnimationFrame(mLoop);
    }

    function startModular() {
      if (REDUCED_MOTION) {
        drawModular(false);
        return;
      }
      if (!mRaf && !document.hidden) mRaf = window.requestAnimationFrame(mLoop);
    }

    redrawModular = function () { drawModular(false); };
    resizeModular();
    drawModular(false);
    startModular();

    window.addEventListener('resize', function () {
      resizeModular();
      drawModular(false);
    });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) startModular();
    });
    modCanvas.addEventListener('pointermove', function (e) {
      var rect = modCanvas.getBoundingClientRect();
      mPointer.x = e.clientX - rect.left;
      mPointer.y = e.clientY - rect.top;
      mPointer.active = true;
      if (REDUCED_MOTION) drawModular(false);
    });
    modCanvas.addEventListener('pointerleave', function () {
      mPointer.active = false;
      if (REDUCED_MOTION) drawModular(false);
    });
  }

  /* ------------------------------------------------------------------------
     9. Interactive Benchmark Race Simulator (10k Levels: 0.47ms vs 226.88ms)
     ------------------------------------------------------------------------ */
  var raceBtn = document.getElementById('race-btn');
  var raceCustomBar = document.getElementById('race-custom-bar');
  var raceNaiveBar = document.getElementById('race-naive-bar');
  var raceCustomMs = document.getElementById('race-custom-ms');
  var raceNaiveMs = document.getElementById('race-naive-ms');
  var raceCustomBadge = document.getElementById('race-custom-badge');
  var raceNaiveBadge = document.getElementById('race-naive-badge');
  var raceRunning = false;

  if (raceBtn && raceCustomBar && raceNaiveBar) {
    raceBtn.addEventListener('click', function () {
      if (raceRunning) return;
      raceRunning = true;
      raceBtn.textContent = 'RACING...';
      if (raceCustomBadge) raceCustomBadge.hidden = true;
      if (raceNaiveBadge) raceNaiveBadge.hidden = true;

      if (REDUCED_MOTION) {
        raceCustomBar.style.width = '100%';
        raceNaiveBar.style.width = '100%';
        if (raceCustomMs) raceCustomMs.textContent = '0.47 ms (10.62M ops/s)';
        if (raceNaiveMs) raceNaiveMs.textContent = '226.88 ms (482.1× slower)';
        if (raceCustomBadge) raceCustomBadge.hidden = false;
        if (raceNaiveBadge) raceNaiveBadge.hidden = false;
        raceBtn.textContent = 'RUN VISUAL RACE (10K LEVELS)';
        raceRunning = false;
        return;
      }

      var customTarget = 0.47;
      var naiveTarget = 226.88;
      var totalVisualMs = 1850;
      var customVisualMs = Math.max(95, totalVisualMs * (customTarget / naiveTarget));
      var start = performance.now();

      function tick(now) {
        var elapsed = now - start;
        var customProg = Math.min(1, elapsed / customVisualMs);
        var naiveProg = Math.min(1, elapsed / totalVisualMs);
        raceCustomBar.style.width = (customProg * 100).toFixed(1) + '%';
        raceNaiveBar.style.width = (naiveProg * 100).toFixed(1) + '%';
        if (raceCustomMs) raceCustomMs.textContent = (customTarget * customProg).toFixed(2) + ' ms';
        if (raceNaiveMs) raceNaiveMs.textContent = (naiveTarget * naiveProg).toFixed(2) + ' ms';
        if (customProg >= 1 && raceCustomBadge) raceCustomBadge.hidden = false;

        if (naiveProg < 1) {
          window.requestAnimationFrame(tick);
        } else {
          if (raceNaiveBadge) raceNaiveBadge.hidden = false;
          if (raceNaiveMs) raceNaiveMs.textContent = '226.88 ms (482.1× slower)';
          raceBtn.textContent = 'RUN VISUAL RACE (10K LEVELS)';
          raceRunning = false;
        }
      }

      raceCustomBar.style.width = '0%';
      raceNaiveBar.style.width = '0%';
      window.requestAnimationFrame(tick);
    });
  }

  /* ------------------------------------------------------------------------
     10. Staggered Scroll Reveals & Pixel Stats Count-Up
     ------------------------------------------------------------------------ */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if (REDUCED_MOTION || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var revealObs = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    revealEls.forEach(function (el) { revealObs.observe(el); });
  }

  var countEls = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
  function runCount(el) {
    var target = parseFloat(el.getAttribute('data-count') || '0');
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var suffix = el.getAttribute('data-suffix') || '';
    if (REDUCED_MOTION || target === 0) {
      el.textContent = target.toFixed(decimals) + suffix;
      return;
    }
    var dur = 820;
    var start = performance.now();
    function step(now) {
      var t = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (t < 1) window.requestAnimationFrame(step);
      else el.textContent = target.toFixed(decimals) + suffix;
    }
    window.requestAnimationFrame(step);
  }
  if (countEls.length) {
    if (REDUCED_MOTION || !('IntersectionObserver' in window)) {
      countEls.forEach(runCount);
    } else {
      var countObs = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            runCount(entry.target);
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });
      countEls.forEach(function (el) { countObs.observe(el); });
    }
  }

  /* ------------------------------------------------------------------------
     11. Anti-Scraper Contact Reveal, Copy, & Hardened Anti-Spam Brief Builder
     ------------------------------------------------------------------------ */
  var copyStatus = document.getElementById('copy-status');
  var briefStatus = document.getElementById('brief-status');
  var phoneDisplay = document.getElementById('contact-phone-display');
  var emailDisplay = document.getElementById('contact-email-display');
  var revealBtn = document.getElementById('reveal-contact-btn');
  var copyTimer = null;
  var contactRevealed = false;

  function revealContactDetails() {
    contactRevealed = true;
    if (phoneDisplay) phoneDisplay.textContent = getWaDisplay();
    if (emailDisplay) emailDisplay.textContent = getEmail();
    if (revealBtn) {
      revealBtn.textContent = 'SHOWN';
      revealBtn.disabled = true;
    }
  }

  function showCopyMsg(msg) {
    if (!copyStatus) return;
    copyStatus.textContent = msg;
    if (copyTimer) window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(function () { copyStatus.textContent = ''; }, 3000);
  }

  function showBriefStatus(msg) {
    if (!briefStatus) return;
    briefStatus.textContent = msg;
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  if (revealBtn) {
    revealBtn.addEventListener('click', function () {
      revealContactDetails();
      showCopyMsg('CONTACT DETAILS REVEALED');
    });
  }

  document.querySelectorAll('[data-contact-action]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var action = btn.getAttribute('data-contact-action');
      revealContactDetails();

      if (action === 'copy') {
        var email = getEmail();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(email).then(
            function () { showCopyMsg('COPIED ' + email); },
            function () { showCopyMsg(fallbackCopy(email) ? 'COPIED ' + email : 'COPY FAILED'); }
          );
        } else {
          showCopyMsg(fallbackCopy(email) ? 'COPIED ' + email : 'COPY FAILED');
        }
        return;
      }

      var rl = checkRateLimit();
      if (!rl.allowed) {
        showCopyMsg('RATE LIMIT — RETRY IN ' + rl.waitSec + 'S');
        return;
      }

      if (action === 'whatsapp') {
        window.open('https://wa.me/' + getWaNumber(), '_blank', 'noopener,noreferrer');
      } else if (action === 'call') {
        window.location.href = 'tel:+' + getWaNumber();
      } else if (action === 'email') {
        window.location.href = 'mailto:' + getEmail();
      }
    });
  });

  var briefHp = document.getElementById('brief-hp');
  var briefHuman = document.getElementById('brief-human');
  var briefName = document.getElementById('brief-name');
  var briefScope = document.getElementById('brief-scope');
  var briefTimeline = document.getElementById('brief-timeline');
  var briefNotes = document.getElementById('brief-notes');
  var sendWhatsAppBtn = document.getElementById('send-whatsapp-btn');
  var sendEmailBtn = document.getElementById('send-email-btn');

  function validateBriefGuard() {
    // 1. Honeypot check (bots fill hidden inputs)
    if (briefHp && briefHp.value.trim() !== '') {
      showBriefStatus('SUBMISSION BLOCKED.');
      return null;
    }
    // 2. Minimum human dwell time
    if (Date.now() - PAGE_LOADED_AT < MIN_DWELL_MS) {
      showBriefStatus('PLEASE WAIT A MOMENT BEFORE SUBMITTING.');
      return null;
    }
    // 3. Explicit human confirmation checkbox
    if (briefHuman && !briefHuman.checked) {
      showBriefStatus('CHECK THE ANTI-SPAM CONFIRMATION BOX FIRST.');
      briefHuman.focus();
      return null;
    }
    // 4. Rolling rate limit (max 3 per 5 min)
    var rl = checkRateLimit();
    if (!rl.allowed) {
      showBriefStatus('TOO MANY REQUESTS — RETRY IN ' + rl.waitSec + 'S.');
      return null;
    }

    var safeScope = briefScope && ALLOWED_SCOPES.indexOf(briefScope.value) !== -1
      ? briefScope.value
      : ALLOWED_SCOPES[0];
    var safeTimeline = briefTimeline && ALLOWED_TIMELINES.indexOf(briefTimeline.value) !== -1
      ? briefTimeline.value
      : ALLOWED_TIMELINES[3];
    var safeName = sanitizeSingleLine(briefName ? briefName.value : '', 80) || 'Prospective client';
    var safeNotes = sanitizeMultiline(briefNotes ? briefNotes.value : '', 600) ||
      'Would like to discuss scope, architecture, and availability.';

    showBriefStatus('');
    return {
      scope: safeScope,
      text: ['Hi Mazen,', '', 'From: ' + safeName, 'Scope: ' + safeScope, 'Timeline: ' + safeTimeline, '', 'Details:', safeNotes].join('\n')
    };
  }

  if (sendWhatsAppBtn) {
    sendWhatsAppBtn.addEventListener('click', function () {
      var payload = validateBriefGuard();
      if (!payload) return;
      revealContactDetails();
      window.open('https://wa.me/' + getWaNumber() + '?text=' + encodeURIComponent(payload.text), '_blank', 'noopener,noreferrer');
    });
  }

  if (sendEmailBtn) {
    sendEmailBtn.addEventListener('click', function () {
      var payload = validateBriefGuard();
      if (!payload) return;
      revealContactDetails();
      window.location.href = 'mailto:' + getEmail() +
        '?subject=' + encodeURIComponent('Project Inquiry — ' + payload.scope) +
        '&body=' + encodeURIComponent(payload.text);
    });
  }

  /* ------------------------------------------------------------------------
     12. Active Nav Scroll-Spy
     ------------------------------------------------------------------------ */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav .nav-link'));
  var linkMap = {};
  navLinks.forEach(function (link) {
    var id = (link.getAttribute('href') || '').replace('#', '');
    if (id) linkMap[id] = link;
  });

  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          navLinks.forEach(function (link) {
            link.classList.toggle('is-active', link === linkMap[entry.target.id]);
          });
        }
      });
    }, { rootMargin: '-28% 0px -62% 0px', threshold: 0 });
    Object.keys(linkMap).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) spy.observe(el);
    });
  }
})();
