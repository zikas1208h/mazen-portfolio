(function () {
  'use strict';

  var REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ========================================================================
     INTERACTIVE SCOPE BLUEPRINT EXPLORER (#services)
     ======================================================================== */
  var SCOPE_DATA = {
    mvp: {
      code: 'BLUEPRINT 01',
      title: 'Mobile App + Backend MVP',
      cadence: '2–4 weeks typical',
      briefScope: 'Mobile App + Backend MVP',
      briefNote: 'Looking to build an end-to-end mobile app (iOS/Android EN/AR) + backend API + admin dashboard.',
      deliverables: [
        'Bilingual EN/AR RTL Expo React Native app (iOS, Android & Web preview)',
        'NestJS or Node.js REST / SSE API with OpenAPI (Swagger) documentation',
        'PostgreSQL schema via Prisma ORM with atomic booking / ledger invariants',
        'Next.js operations console (rosters, approvals, closeout, role permissions)'
      ],
      modules: [
        'Egyptian +20 OTP Auth & JWT Revocation',
        'Redis Locks & BullMQ Background Jobs',
        'Paymob / InstaPay Checkout Wiring',
        'Docker Compose + Production Deploy Spec'
      ]
    },
    integrations: {
      code: 'BLUEPRINT 02',
      title: 'Payments, WhatsApp & Backend Integrations',
      cadence: '3–10 days typical',
      briefScope: 'Paymob / InstaPay / WhatsApp Integration',
      briefNote: 'Need production Paymob/InstaPay/WhatsApp Cloud API integration wired into our existing backend.',
      deliverables: [
        'Server-authoritative Paymob checkout + timing-safe HMAC-SHA512 webhook verification',
        'InstaPay receipt upload flow with magic-byte checks & duplicate reference blocking (409)',
        'Meta WhatsApp Cloud API automated confirmations, reminders, and early-slot alerts',
        'Idempotency locks protecting payment & refund webhooks from replay double-credits'
      ],
      modules: [
        'Webhook Replay Idempotency Guard',
        'Private HMAC-Signed Receipt URLs',
        'OTP Brute-Force & IP Rate Limiters',
        'Owner-Only Financial Audit Logs'
      ]
    },
    algorithms: {
      code: 'BLUEPRINT 03',
      title: 'Concurrency, Performance & Custom Algorithms',
      cadence: '1–3 weeks typical',
      briefScope: 'Backend Optimization / Concurrency / Algorithm',
      briefNote: 'Need help eliminating race conditions, tuning slow endpoints, or building a custom matching/scheduling engine.',
      deliverables: [
        'Distributed mutex locks (Redis) & DB transaction hardening against tap-storm races',
        'Custom data structures & engines: matching, EWMA ETA, waitlist auto-fill, churn scoring',
        'Real-time WebSocket / SSE telemetry pipelines with low-latency binary/WAL persistence',
        'Reproducible benchmarks comparing before vs. after p50/p95/p99 latency & throughput'
      ],
      modules: [
        'RB-Tree + Intrusive DLL Order Books',
        'Binary CRC32 WAL & Atomic Snapshots',
        'Deterministic SHA-256 Recovery Tests',
        'CI Benchmark & Fuzz Regression Harness'
      ]
    }
  };

  var scopeCards = Array.prototype.slice.call(document.querySelectorAll('[data-scope-select]'));
  var bpCode = document.getElementById('bp-code');
  var bpTitle = document.getElementById('bp-title');
  var bpCadence = document.getElementById('bp-cadence');
  var bpDeliverables = document.getElementById('bp-deliverables');
  var bpModules = document.getElementById('bp-modules');
  var bpUseBtn = document.getElementById('bp-use-btn');
  var activeScopeKey = 'mvp';

  function renderScopeBlueprint(key) {
    var data = SCOPE_DATA[key];
    if (!data || !bpTitle) return;
    activeScopeKey = key;

    scopeCards.forEach(function (card) {
      var selected = card.getAttribute('data-scope-select') === key;
      card.classList.toggle('is-selected', selected);
      card.setAttribute('aria-pressed', String(selected));
    });

    if (bpCode) bpCode.textContent = data.code;
    bpTitle.textContent = data.title;
    if (bpCadence) bpCadence.textContent = data.cadence;

    if (bpDeliverables) {
      bpDeliverables.innerHTML = '';
      data.deliverables.forEach(function (item) {
        var li = document.createElement('li');
        li.textContent = item;
        bpDeliverables.appendChild(li);
      });
    }

    if (bpModules) {
      bpModules.innerHTML = '';
      data.modules.forEach(function (item) {
        var span = document.createElement('span');
        span.textContent = item;
        bpModules.appendChild(span);
      });
    }
  }

  scopeCards.forEach(function (card) {
    card.addEventListener('click', function () {
      renderScopeBlueprint(card.getAttribute('data-scope-select'));
    });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        renderScopeBlueprint(card.getAttribute('data-scope-select'));
      }
    });
  });

  if (bpUseBtn) {
    bpUseBtn.addEventListener('click', function () {
      var data = SCOPE_DATA[activeScopeKey];
      var briefScope = document.getElementById('brief-scope');
      var briefNotes = document.getElementById('brief-notes');
      var contact = document.getElementById('contact');
      if (briefScope && data) briefScope.value = data.briefScope;
      if (briefNotes && data) briefNotes.value = data.briefNote;
      if (contact) contact.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
      window.setTimeout(function () {
        var nameInput = document.getElementById('brief-name');
        if (nameInput) nameInput.focus({ preventScroll: true });
      }, 360);
    });
  }
  renderScopeBlueprint('mvp');

  /* ========================================================================
     INTERACTIVE PREVIEW STUDIO SHELL (#preview-modal)
     ======================================================================== */
  var modal = document.getElementById('preview-modal');
  var backdrop = document.getElementById('preview-backdrop');
  var closeBtn = document.getElementById('preview-close');
  var resetBtn = document.getElementById('preview-reset');
  var stage = document.getElementById('preview-stage');
  var logEl = document.getElementById('preview-log');
  var logCountEl = document.getElementById('preview-log-count');
  var clearLogBtn = document.getElementById('preview-clear-log');
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('[data-log-filter]'));
  var repoLink = document.getElementById('preview-repo-link');
  var statusBadge = document.getElementById('preview-status');
  var modalTabs = Array.prototype.slice.call(document.querySelectorAll('.preview-tab'));
  var launchers = Array.prototype.slice.call(document.querySelectorAll('[data-preview]'));

  if (!modal || !stage || !logEl) return;

  var activeSystem = null;
  var cleanupActive = null;
  var lastTriggerEl = null;
  var activeLogFilter = 'all';
  var logEntries = [];

  var REPOS = {
    meridian: 'https://github.com/zikas1208h/meridian-freight',
    clinic: 'https://github.com/zikas1208h/clinic-os',
    pilates: 'https://github.com/zikas1208h/pilates-studio-os'
  };

  var STATUS_LABELS = {
    meridian: 'ENGINE READY · SINGLE-THREADED',
    clinic: 'API + SSE ONLINE · EN/AR',
    pilates: 'REDIS MUTEX ACTIVE · EN/AR'
  };

  function nowTs() {
    var d = new Date();
    var p = function (n) { return n < 10 ? '0' + n : String(n); };
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + '.' + String(d.getMilliseconds()).padStart(3, '0');
  }

  function fakeHash() {
    var hex = '0123456789abcdef';
    var s = '';
    for (var i = 0; i < 12; i++) s += hex[Math.floor(Math.random() * 16)];
    return s;
  }

  function renderLogEntries() {
    logEl.innerHTML = '';
    var shown = 0;
    logEntries.forEach(function (entry) {
      if (activeLogFilter !== 'all' && entry.cat !== activeLogFilter) return;
      shown++;
      var line = document.createElement('div');
      line.className = 'log-line' + (entry.tone ? ' log-' + entry.tone : '');
      var ts = document.createElement('span');
      ts.className = 'log-ts';
      ts.textContent = entry.ts;
      var badge = document.createElement('span');
      badge.className = 'log-tag';
      badge.textContent = '[' + entry.tag + ']';
      var body = document.createElement('span');
      body.className = 'log-msg';
      body.textContent = entry.msg;
      line.appendChild(ts);
      line.appendChild(badge);
      line.appendChild(body);
      logEl.appendChild(line);
    });
    if (logCountEl) logCountEl.textContent = String(logEntries.length);
    if (shown === 0) {
      var empty = document.createElement('div');
      empty.className = 'log-empty muted';
      empty.textContent = 'No events match filter "' + activeLogFilter.toUpperCase() + '".';
      logEl.appendChild(empty);
    }
    logEl.scrollTop = logEl.scrollHeight;
  }

  function appendLog(tag, msg, tone, cat) {
    var category = cat || 'engine';
    var entry = { ts: nowTs(), tag: tag, msg: msg, tone: tone || '', cat: category };
    logEntries.push(entry);
    if (logEntries.length > 120) logEntries.shift();
    if (logCountEl) logCountEl.textContent = String(logEntries.length);

    if (activeLogFilter === 'all' || entry.cat === activeLogFilter) {
      var existingEmpty = logEl.querySelector('.log-empty');
      if (existingEmpty) existingEmpty.remove();
      var line = document.createElement('div');
      line.className = 'log-line log-enter' + (entry.tone ? ' log-' + entry.tone : '');
      var ts = document.createElement('span');
      ts.className = 'log-ts';
      ts.textContent = entry.ts;
      var badge = document.createElement('span');
      badge.className = 'log-tag';
      badge.textContent = '[' + entry.tag + ']';
      var body = document.createElement('span');
      body.className = 'log-msg';
      body.textContent = entry.msg;
      line.appendChild(ts);
      line.appendChild(badge);
      line.appendChild(body);
      logEl.appendChild(line);
      logEl.scrollTop = logEl.scrollHeight;
    }
  }

  function clearLog() {
    logEntries = [];
    renderLogEntries();
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeLogFilter = btn.getAttribute('data-log-filter') || 'all';
      filterBtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      renderLogEntries();
    });
  });

  if (clearLogBtn) clearLogBtn.addEventListener('click', clearLog);

  function markStep(container, stepKey) {
    var el = container.querySelector('[data-step="' + stepKey + '"]');
    if (el && !el.classList.contains('is-done')) {
      el.classList.add('is-done');
      var check = el.querySelector('.step-check');
      if (check) check.textContent = '✓';
    }
  }

  /* ========================================================================
     DEMO 01: MERIDIAN FREIGHT — 6-Hub MENA Map + Clickable L2 Book + Crash Sim
     ======================================================================== */
  function mountMeridian() {
    var CORRIDORS = {
      'CAI-ALX-40FT': { from: 1, to: 0, base: 420, km: '220 km', eq: '40ft Dry Container' },
      'RUH-JED-RFR': { from: 3, to: 2, base: 1480, km: '950 km', eq: '20T Reefer Cold-Chain' },
      'DXB-DAM-FLT': { from: 5, to: 4, base: 1260, km: '860 km', eq: 'Heavy Flatbed' }
    };

    var HUBS = [
      { id: 'ALX', nx: 0.11, ny: 0.25 },
      { id: 'CAI', nx: 0.19, ny: 0.48 },
      { id: 'JED', nx: 0.40, ny: 0.72 },
      { id: 'RUH', nx: 0.62, ny: 0.50 },
      { id: 'DAM', nx: 0.75, ny: 0.30 },
      { id: 'DXB', nx: 0.90, ny: 0.48 }
    ];

    var LANES = [
      { code: 'CAI-ALX-40FT', from: 1, to: 0, curve: -0.24 },
      { code: 'RUH-JED-RFR', from: 3, to: 2, curve: 0.22 },
      { code: 'DXB-DAM-FLT', from: 5, to: 4, curve: -0.22 },
      { code: null, from: 1, to: 2, curve: 0.14 },
      { code: null, from: 3, to: 4, curve: -0.14 }
    ];

    var selected = 'CAI-ALX-40FT';
    var seq = 2268;
    var ringUsed = 2268;
    var walMb = 4.58;
    var snapKb = 356.0;
    var hash = 'a94f3c21b80e';
    var p99 = 2.00;
    var throughput = 1905386;
    var burstEnergy = 0;
    var crashed = false;
    var rafId = null;
    var timers = [];
    var tape = [];
    var spark = [];
    for (var si = 0; si < 48; si++) spark.push(1.8 + Math.sin(si * 0.45) * 0.25 + Math.random() * 0.18);

    var book = { asks: [], bids: [] };
    function seedBook(code) {
      var b = CORRIDORS[code].base;
      book.asks = [
        { price: b + 25, qty: 6 },
        { price: b + 20, qty: 4 },
        { price: b + 15, qty: 7 },
        { price: b + 10, qty: 5 },
        { price: b + 5, qty: 3 }
      ];
      book.bids = [
        { price: b - 5, qty: 5 },
        { price: b - 10, qty: 8 },
        { price: b - 15, qty: 6 },
        { price: b - 20, qty: 4 },
        { price: b - 25, qty: 7 }
      ];
      tape = [
        { ts: nowTs().slice(0, 8), price: b, qty: 2, lat: '1.00 µs', side: 'BUY' },
        { ts: nowTs().slice(0, 8), price: b - 5, qty: 1, lat: '1.00 µs', side: 'SELL' }
      ];
    }
    seedBook(selected);

    stage.innerHTML =
      '<div class="sim-wrap" id="meridian-sim">' +
      '  <div class="guide-strip mono">' +
      '    <span class="guide-step" data-step="l2"><span class="step-check">1</span> Click an L2 price level</span>' +
      '    <span class="guide-step" data-step="burst"><span class="step-check">2</span> Run 25K Burst</span>' +
      '    <span class="guide-step" data-step="crash"><span class="step-check">3</span> SIGKILL &amp; Replay WAL</span>' +
      '  </div>' +
      '  <div class="sim-toolbar mono">' +
      '    <div class="sim-seg" role="group" aria-label="Select freight corridor">' +
      '      <button type="button" class="seg-btn is-active" data-corridor="CAI-ALX-40FT">CAI&rarr;ALX</button>' +
      '      <button type="button" class="seg-btn" data-corridor="RUH-JED-RFR">RUH&rarr;JED</button>' +
      '      <button type="button" class="seg-btn" data-corridor="DXB-DAM-FLT">DXB&rarr;DAM</button>' +
      '    </div>' +
      '    <span id="m-eq" class="sim-meta">220 km &middot; 40ft Dry Container</span>' +
      '  </div>' +
      '  <div class="sim-canvas-box sim-canvas-tall">' +
      '    <canvas id="m-corridor-canvas" role="img" aria-label="Animated 6-hub MENA freight corridor vector map"></canvas>' +
      '    <div id="m-crash-overlay" class="crash-overlay mono" hidden>' +
      '      <div class="crash-title">SIGKILL RECOVERY SEQUENCE</div>' +
      '      <div id="m-crash-steps" class="crash-steps"></div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="m-stats mono">' +
      '    <div><span class="sim-k">THROUGHPUT</span><span id="m-tput" class="sim-v"></span></div>' +
      '    <div><span class="sim-k">P99 MATCH</span><span id="m-p99" class="sim-v"></span></div>' +
      '    <div><span class="sim-k">WAL / SNAP</span><span id="m-wal" class="sim-v"></span></div>' +
      '    <div><span class="sim-k">SHA-256</span><span id="m-hash" class="sim-v"></span></div>' +
      '  </div>' +
      '  <div class="ring-gauge mono">' +
      '    <span class="sim-k">LMAX RING BUFFER (65,536 SLOTS)</span>' +
      '    <div class="bar-track"><div id="m-ring-fill" class="bar-fill" style="width:4%"></div></div>' +
      '    <span id="m-ring-txt" class="sim-k">seq 2,268 / 65,536</span>' +
      '  </div>' +
      '  <div class="m-book-layout mono">' +
      '    <div class="l2-col">' +
      '      <div class="l2-head">CLICKABLE L2 SPOT BOOK &middot; ASKS (SELL)</div>' +
      '      <div id="m-asks"></div>' +
      '      <div id="m-spread" class="l2-spread"></div>' +
      '      <div class="l2-head" style="margin-top:8px;">BIDS (BUY LOADS)</div>' +
      '      <div id="m-bids"></div>' +
      '    </div>' +
      '    <div class="l2-col">' +
      '      <div class="l2-head">LIVE EXECUTIONS TAPE</div>' +
      '      <div id="m-tape" class="tape-list"></div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="sim-actions mono">' +
      '    <button type="button" class="btn-invert btn-sm" id="m-bid-btn">+ MARKET BUY (1T)</button>' +
      '    <button type="button" class="btn-outline btn-sm" id="m-reduce-btn">-1T FIFO REDUCE</button>' +
      '    <button type="button" class="btn-outline btn-sm" id="m-burst-btn">25K BURST + COMPACT</button>' +
      '    <button type="button" class="btn-outline btn-sm" id="m-kill-btn">&#9889; SIGKILL &amp; REPLAY WAL</button>' +
      '  </div>' +
      '</div>';

    var root = stage.querySelector('#meridian-sim');
    var eqEl = stage.querySelector('#m-eq');
    var tputEl = stage.querySelector('#m-tput');
    var p99El = stage.querySelector('#m-p99');
    var walEl = stage.querySelector('#m-wal');
    var hashEl = stage.querySelector('#m-hash');
    var ringFill = stage.querySelector('#m-ring-fill');
    var ringTxt = stage.querySelector('#m-ring-txt');
    var asksEl = stage.querySelector('#m-asks');
    var bidsEl = stage.querySelector('#m-bids');
    var spreadEl = stage.querySelector('#m-spread');
    var tapeEl = stage.querySelector('#m-tape');
    var crashOverlay = stage.querySelector('#m-crash-overlay');
    var crashSteps = stage.querySelector('#m-crash-steps');
    var cvs = stage.querySelector('#m-corridor-canvas');
    var ctx = cvs && cvs.getContext ? cvs.getContext('2d') : null;

    var packets = [];
    for (var i = 0; i < 24; i++) {
      packets.push({ laneIdx: i % LANES.length, t: Math.random(), dir: i % 2 === 0 ? 1 : -1, spd: 0.003 + Math.random() * 0.004 });
    }

    function executeFill(price, side) {
      seq++;
      ringUsed = seq % 65536;
      walMb += 0.01;
      hash = fakeHash();
      var lat = (0.9 + Math.random() * 0.5).toFixed(2) + ' µs';
      p99 = (1.85 + Math.random() * 0.35).toFixed(2);
      tape.unshift({ ts: nowTs().slice(0, 8), price: price, qty: 1, lat: lat, side: side });
      if (tape.length > 7) tape.pop();
      appendLog('MATCH', 'seq=' + seq + ' ' + side + ' 1T @ $' + price.toFixed(2) + ' · lat=' + lat + ' · wal=48B', 'ok', 'engine');
      renderBook();
    }

    function renderBook() {
      asksEl.innerHTML = book.asks.map(function (row, idx) {
        var w = Math.min(100, row.qty * 11);
        return '<button type="button" class="l2-row l2-click" data-ask-idx="' + idx + '" title="Click to lift 1T carrier offer">' +
          '<span class="l2-bar" style="width:' + w + '%"></span>' +
          '<span>$' + row.price.toFixed(2) + '</span><span>' + row.qty + 'T</span></button>';
      }).join('');

      bidsEl.innerHTML = book.bids.map(function (row, idx) {
        var w = Math.min(100, row.qty * 11);
        return '<button type="button" class="l2-row l2-bid l2-click" data-bid-idx="' + idx + '" title="Click to rest +1T shipper bid">' +
          '<span class="l2-bar" style="width:' + w + '%"></span>' +
          '<span>$' + row.price.toFixed(2) + '</span><span>' + row.qty + 'T</span></button>';
      }).join('');

      var bestAsk = book.asks[book.asks.length - 1];
      var bestBid = book.bids[0];
      var spread = bestAsk && bestBid ? (bestAsk.price - bestBid.price).toFixed(2) : '0.00';
      var mid = bestAsk && bestBid ? ((bestAsk.price + bestBid.price) / 2).toFixed(2) : '0.00';
      spreadEl.textContent = 'SPREAD $' + spread + ' · MID $' + mid;

      tapeEl.innerHTML = tape.map(function (tr) {
        return '<div class="tape-row"><span class="muted">' + tr.ts + '</span><span class="' + (tr.side === 'BUY' ? 'tape-buy' : 'tape-sell') + '">' + tr.side + '</span><span>$' + tr.price.toFixed(2) + '</span><span>' + tr.lat + '</span></div>';
      }).join('');

      tputEl.textContent = throughput.toLocaleString('en-US') + ' /s';
      p99El.textContent = Number(p99).toFixed(2) + ' µs';
      walEl.textContent = walMb.toFixed(2) + ' MB / ' + snapKb.toFixed(0) + ' KB';
      hashEl.textContent = hash + '…';

      var pct = Math.min(100, Math.max(2, (ringUsed / 65536) * 100));
      ringFill.style.width = pct.toFixed(1) + '%';
      ringTxt.textContent = 'seq ' + ringUsed.toLocaleString('en-US') + ' / 65,536';

      asksEl.querySelectorAll('[data-ask-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (crashed) return;
          var idx = parseInt(btn.getAttribute('data-ask-idx'), 10);
          var row = book.asks[idx];
          if (!row) return;
          markStep(root, 'l2');
          if (row.qty > 1) row.qty -= 1;
          else row.qty = 5; // Replenish simulated liquidity
          executeFill(row.price, 'BUY');
        });
      });

      bidsEl.querySelectorAll('[data-bid-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (crashed) return;
          var idx = parseInt(btn.getAttribute('data-bid-idx'), 10);
          var row = book.bids[idx];
          if (!row) return;
          markStep(root, 'l2');
          row.qty += 1;
          seq++;
          ringUsed = seq % 65536;
          hash = fakeHash();
          appendLog('POST', 'seq=' + seq + ' RESTED +1T @ $' + row.price.toFixed(2) + ' (FIFO tail)', '', 'engine');
          renderBook();
        });
      });
    }

    var frameCount = 0;
    function drawLane(advance) {
      if (!ctx) return;
      var rect = cvs.parentElement.getBoundingClientRect();
      var w = Math.max(280, Math.floor(rect.width));
      var h = Math.max(160, Math.floor(rect.height));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (cvs.width !== w * dpr || cvs.height !== h * dpr) {
        cvs.width = w * dpr;
        cvs.height = h * dpr;
        cvs.style.width = w + 'px';
        cvs.style.height = h + 'px';
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var st = getComputedStyle(document.documentElement);
      var bg = st.getPropertyValue('--bg').trim() || '#000';
      var ink = st.getPropertyValue('--ink').trim() || '#fff';
      var dash = st.getPropertyValue('--dash').trim() || '#262626';
      var muted = st.getPropertyValue('--muted').trim() || '#707070';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle coordinate grid
      ctx.strokeStyle = dash;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      for (var gx = 36; gx < w; gx += 36) { ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, h); }
      for (var gy = 36; gy < h; gy += 36) { ctx.moveTo(0, gy + 0.5); ctx.lineTo(w, gy + 0.5); }
      ctx.stroke();
      ctx.globalAlpha = 1;

      var mapH = h - 42;
      var hubPos = function (hub) {
        return { x: hub.nx * w, y: 16 + hub.ny * Math.max(90, mapH - 28) };
      };
      var ctrl = function (a, b, curve) {
        return { x: (a.x + b.x) * 0.5 - (b.y - a.y) * curve, y: (a.y + b.y) * 0.5 + (b.x - a.x) * curve };
      };

      LANES.forEach(function (lane) {
        var a = hubPos(HUBS[lane.from]);
        var b = hubPos(HUBS[lane.to]);
        var cp = ctrl(a, b, lane.curve);
        var isActive = lane.code === selected;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(cp.x, cp.y, b.x, b.y);
        ctx.strokeStyle = isActive ? ink : dash;
        ctx.lineWidth = isActive ? 2 : 1;
        ctx.globalAlpha = crashed ? 0.14 : (isActive ? 0.9 : 0.7);
        if (!lane.code) ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.restore();
      });

      if (!crashed) {
        packets.forEach(function (pk) {
          var lane = LANES[pk.laneIdx];
          var isActive = lane.code === selected;
          if (advance) {
            pk.t += pk.spd * pk.dir * (isActive ? 1.5 : 0.7) * (1 + burstEnergy * 3.0);
            if (pk.t > 1) pk.t = 0;
            if (pk.t < 0) pk.t = 1;
          }
          var a = hubPos(HUBS[lane.from]);
          var b = hubPos(HUBS[lane.to]);
          var cp = ctrl(a, b, lane.curve);
          var inv = 1 - pk.t;
          var px = inv * inv * a.x + 2 * inv * pk.t * cp.x + pk.t * pk.t * b.x;
          var py = inv * inv * a.y + 2 * inv * pk.t * cp.y + pk.t * pk.t * b.y;
          ctx.fillStyle = isActive ? ink : muted;
          var sz = isActive ? 5 : 3;
          ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
        });
      }

      HUBS.forEach(function (hub) {
        var pt = hubPos(hub);
        var info = CORRIDORS[selected];
        var highlighted = HUBS[info.from].id === hub.id || HUBS[info.to].id === hub.id;
        ctx.beginPath();
        ctx.strokeStyle = highlighted ? ink : dash;
        ctx.lineWidth = highlighted ? 1.5 : 1;
        ctx.arc(pt.x, pt.y, highlighted ? 8 : 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.fillStyle = highlighted ? ink : muted;
        ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = (highlighted ? '600 ' : '400 ') + '10.5px "JetBrains Mono", monospace';
        ctx.fillText(hub.id, pt.x + 10, pt.y + 3);
      });

      // Bottom latency sparkline
      if (advance) {
        frameCount++;
        if (frameCount % 5 === 0) {
          spark.shift();
          spark.push(1.75 + Math.random() * 0.45 + burstEnergy * 1.3);
        }
        burstEnergy = Math.max(0, burstEnergy - 0.014);
      }

      var spTop = h - 32, spBot = h - 8;
      ctx.strokeStyle = dash;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, spTop - 6); ctx.lineTo(w, spTop - 6); ctx.stroke();
      ctx.fillStyle = muted;
      ctx.font = '9.5px "JetBrains Mono", monospace';
      ctx.fillText('MATCH LATENCY TRACE (µs) · ACTIVE: ' + selected, 10, spTop - 10);

      ctx.beginPath();
      for (var i = 0; i < spark.length; i++) {
        var sx = (i / (spark.length - 1)) * w;
        var norm = Math.min(1, Math.max(0, (spark[i] - 1.0) / 3.2));
        var sy = spBot - norm * (spBot - spTop);
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    function loop() {
      if (activeSystem !== 'meridian') { rafId = null; return; }
      drawLane(!REDUCED_MOTION);
      rafId = REDUCED_MOTION ? null : window.requestAnimationFrame(loop);
    }

    stage.querySelectorAll('[data-corridor]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selected = btn.getAttribute('data-corridor');
        stage.querySelectorAll('[data-corridor]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        var info = CORRIDORS[selected];
        eqEl.textContent = info.km + ' · ' + info.eq;
        seedBook(selected);
        renderBook();
        appendLog('WS', 'Switched active lane to ' + selected + ' (base $' + info.base + '/load)', '', 'engine');
        if (REDUCED_MOTION) drawLane(false);
      });
    });

    stage.querySelector('#m-bid-btn').addEventListener('click', function () {
      if (crashed) return;
      markStep(root, 'l2');
      var bestAsk = book.asks[book.asks.length - 1];
      if (bestAsk.qty > 1) bestAsk.qty -= 1;
      else bestAsk.qty = 5;
      executeFill(bestAsk.price, 'BUY');
    });

    stage.querySelector('#m-reduce-btn').addEventListener('click', function () {
      if (crashed) return;
      if (book.bids[0].qty > 1) {
        book.bids[0].qty -= 1;
        seq++;
        ringUsed = seq % 65536;
        hash = fakeHash();
        appendLog('PATCH', 'seq=' + seq + ' -1T IN-PLACE O(1) FIFO PRESERVED · new qty=' + book.bids[0].qty + 'T', '', 'engine');
        renderBook();
      } else {
        appendLog('INFO', 'Top resting bid already at 1T minimum', '', 'engine');
      }
    });

    stage.querySelector('#m-burst-btn').addEventListener('click', function () {
      if (crashed) return;
      markStep(root, 'burst');
      burstEnergy = 1;
      seq += 25000;
      ringUsed = seq % 65536;
      throughput = 1905386;
      p99 = 2.00;
      walMb = 0.35;
      snapKb = 356.0;
      hash = fakeHash();
      appendLog('BURST', '25,000 orders ingested into 65,536-slot Ring Buffer', 'ok', 'engine');
      appendLog('SNAP', 'WAL compacted 4.58 MB → 356.0 KB (14.57 ms atomic fsync)', 'ok', 'security');
      renderBook();
      if (REDUCED_MOTION) drawLane(false);
    });

    stage.querySelector('#m-kill-btn').addEventListener('click', function () {
      if (crashed) return;
      markStep(root, 'crash');
      crashed = true;
      var preHash = hash;
      crashOverlay.hidden = false;
      root.classList.add('is-glitch');
      crashSteps.innerHTML = '<div>[1/4] Captured preCrashHash = ' + preHash + '…</div>';
      appendLog('CHAOS', 'process.kill("SIGKILL") sent · preCrashHash=' + preHash, 'warn', 'alert');

      timers.push(window.setTimeout(function () {
        if (activeSystem !== 'meridian') return;
        crashSteps.innerHTML += '<div>[2/4] Isolated child process terminated (ENGINE_CRASHED)</div>';
      }, 280));
      timers.push(window.setTimeout(function () {
        if (activeSystem !== 'meridian') return;
        crashSteps.innerHTML += '<div>[3/4] Loaded meridian.wal.snap (356 KB in 9.23 ms)</div>';
        appendLog('RECOVER', 'Loaded atomic snapshot meridian.wal.snap (9.232 ms)', '', 'security');
      }, 650));
      timers.push(window.setTimeout(function () {
        if (activeSystem !== 'meridian') return;
        crashSteps.innerHTML += '<div class="crash-ok">[4/4] Replayed delta WAL · SHA-256 VERIFIED MATCH ✓ (207.85 ms)</div>';
        appendLog('VERIFY', 'postCrashHash=' + preHash + ' === preCrashHash (MATCH ✓)', 'ok', 'security');
      }, 1050));
      timers.push(window.setTimeout(function () {
        if (activeSystem !== 'meridian') return;
        crashed = false;
        crashOverlay.hidden = true;
        root.classList.remove('is-glitch');
        walMb = 0.35;
        renderBook();
      }, 1600));
    });

    renderBook();
    appendLog('READY', 'Meridian Freight isolated core ready · seq=' + seq + ' · sha256=' + hash, 'ok', 'engine');
    drawLane(false);
    if (!REDUCED_MOTION) rafId = window.requestAnimationFrame(loop);

    return function cleanup() {
      if (rafId) window.cancelAnimationFrame(rafId);
      timers.forEach(function (t) { window.clearTimeout(t); });
    };
  }

  /* ========================================================================
     DEMO 02: SPECIALTY CLINIC OS — Bilingual Phone + Live Doctor Queue + Splits
     ======================================================================== */
  function mountClinic() {
    var lang = 'en';
    var doctorIdx = 0;
    var selectedSlot = '14:30';
    var payMethod = 'CARD';
    var windowMode = '48h';
    var booked = false;
    var verifying = false;
    var etaMin = 18;
    var deskCash = 4200;
    var deskPos = 2400;
    var deskInsta = 3500;
    var depositPaid = 500;
    var toastState = null; // { en: string, ar: string }
    var pendingOffer = null;
    var timers = [];

    var DOCTORS = [
      { name: 'Dr. Karim Mansour', arName: 'د. كريم منصور', proc: 'Dental Implant · 30m', arProc: 'زراعة أسنان · 30 دقيقة', fee: 2500, deposit: 500 },
      { name: 'Dr. Dina El-Masry', arName: 'د. دينا المصري', proc: 'Laser Dermatology · 20m', arProc: 'جلدية وليزر · 20 دقيقة', fee: 1800, deposit: 400 },
      { name: 'Dr. Tarek Nabil', arName: 'د. طارق نبيل', proc: 'Physio Rehab · 45m', arProc: 'علاج طبيعي · 45 دقيقة', fee: 1200, deposit: 300 }
    ];

    var SLOTS = [
      { time: '14:00', taken: true },
      { time: '14:30', taken: false },
      { time: '15:00', taken: false },
      { time: '15:30', taken: false },
      { time: '16:00', taken: true },
      { time: '16:30', taken: false }
    ];

    var queue = [
      { name: 'Ahmed S.', state: 'IN ROOM' },
      { name: 'Mona K.', state: 'NEXT' },
      { name: 'Youssef R.', state: 'WAITING' }
    ];

    var waitlist = [
      { name: 'Salma H.', fit: 0.96, rel: 0.98, wait: '6d', score: 94 },
      { name: 'Karim A.', fit: 0.88, rel: 0.91, wait: '4d', score: 86 },
      { name: 'Nour M.', fit: 0.74, rel: 0.95, wait: '2d', score: 78 }
    ];

    var PAY_LABELS = {
      en: { 'CARD': 'CARD', 'APPLE PAY': 'APPLE PAY', 'GOOGLE PAY': 'GOOGLE PAY' },
      ar: { 'CARD': 'بطاقة بنكية', 'APPLE PAY': 'Apple Pay', 'GOOGLE PAY': 'Google Pay' }
    };

    var COPY = {
      en: {
        dir: 'ltr',
        appTitle: 'PATIENT APP',
        pickSlot: 'SHIFT SLOTS',
        payLbl: 'PAYMOB METHOD',
        confirm: 'CONFIRM & PAY DEPOSIT',
        verifying: 'VERIFYING HMAC-SHA512...',
        currency: 'EGP',
        liveTag: 'LIVE SSE QUEUE (2H WINDOW)',
        posLbl: 'POSITION',
        etaLbl: 'EWMA ETA',
        min: 'min',
        verifiedStatus: function (slot, pm) { return 'SLOT ' + slot + ' · ' + pm + ' VERIFIED ✓'; },
        testDup: 'TEST DUPLICATE BOOK (409)',
        win48: '< 48h (Paymob Deposit)',
        winGrace: '> 48h (24h Grace Sweep)'
      },
      ar: {
        dir: 'rtl',
        appTitle: 'تطبيق العيادة',
        pickSlot: 'المواعيد المتاحة',
        payLbl: 'طريقة الدفع (Paymob)',
        confirm: 'تأكيد ودفع العربون',
        verifying: 'جاري التحقق من الدفع...',
        currency: 'ج.م',
        liveTag: 'الدور المباشر (قبل الموعد بساعتين)',
        posLbl: 'الدور',
        etaLbl: 'الانتظار المتوقع',
        min: 'دقيقة',
        verifiedStatus: function (slot, pm) { return 'الموعد <span class="ltr-num">' + slot + '</span> · تم تأكيد الدفع (' + pm + ') ✓'; },
        testDup: 'اختبار منع الحجز المكرر (<span class="ltr-num">409</span>)',
        win48: 'أقل من 48 ساعة (عربون Paymob)',
        winGrace: 'أكثر من 48 ساعة (مهلة 24 ساعة)'
      }
    };

    stage.innerHTML =
      '<div class="sim-wrap" id="clinic-sim">' +
      '  <div class="guide-strip mono">' +
      '    <span class="guide-step" data-step="book"><span class="step-check">1</span> Pick slot &amp; pay deposit</span>' +
      '    <span class="guide-step" data-step="early"><span class="step-check">2</span> Finish current early (-8m)</span>' +
      '    <span class="guide-step" data-step="autofill"><span class="step-check">3</span> Run cancellation auto-fill</span>' +
      '  </div>' +
      '  <div class="sim-toolbar mono">' +
      '    <div class="sim-seg" role="group" aria-label="Language toggle">' +
      '      <button type="button" class="seg-btn is-active" data-clang="en">EN LTR</button>' +
      '      <button type="button" class="seg-btn" data-clang="ar">AR RTL</button>' +
      '    </div>' +
      '    <div class="sim-seg">' +
      '      <select id="c-doc" class="sim-select mono" aria-label="Select doctor"></select>' +
      '      <select id="c-win" class="sim-select mono" aria-label="Deposit window">' +
      '        <option value="48h">&lt; 48h (Paymob Deposit)</option>' +
      '        <option value="grace">&gt; 48h (24h Grace Sweep)</option>' +
      '      </select>' +
      '    </div>' +
      '  </div>' +
      '  <div class="clinic-split">' +
      '    <div id="c-phone" class="phone-bezel" dir="ltr">' +
      '      <div class="phone-notch" aria-hidden="true"></div>' +
      '      <div class="phone-top mono"><span id="c-app-title">PATIENT APP</span><span class="live-dot"></span></div>' +
      '      <div id="c-doc-card" class="phone-doc"></div>' +
      '      <div id="c-toast" class="wa-toast mono" hidden></div>' +
      '      <div id="c-phone-body"></div>' +
      '    </div>' +
      '    <div class="ops-panel mono">' +
      '      <div class="l2-head">DOCTOR LIVE QUEUE ROSTER</div>' +
      '      <div id="c-roster" class="wl-list"></div>' +
      '      <div class="ops-actions">' +
      '        <button type="button" class="btn-outline btn-sm" id="c-early-btn">COMPLETE CURRENT (-8m EARLY)</button>' +
      '      </div>' +
      '      <div class="l2-head" style="margin-top:6px;">CANCELLATION AUTO-FILL SCORER</div>' +
      '      <div id="c-waitlist" class="wl-list"></div>' +
      '      <div class="ops-actions">' +
      '        <button type="button" class="btn-outline btn-sm" id="c-cancel-btn">SIMULATE CANCELLATION</button>' +
      '        <button type="button" class="btn-invert btn-sm" id="c-accept-btn" hidden>ACCEPT OFFER</button>' +
      '      </div>' +
      '      <div class="closeout-box">' +
      '        <div class="l2-head">DESK CLOSEOUT &amp; DOCTOR SPLIT (40%)</div>' +
      '        <div id="c-closeout" class="closeout-nums"></div>' +
      '        <div class="ops-actions" style="margin-top:8px;">' +
      '          <button type="button" class="seg-btn" id="c-add-cash">+CASH 500</button>' +
      '          <button type="button" class="seg-btn" id="c-add-pos">+POS 700</button>' +
      '          <button type="button" class="seg-btn" id="c-add-ipn">+INSTA 600</button>' +
      '          <button type="button" class="seg-btn" id="c-over-btn">TEST 400 OVER-COLLECT</button>' +
      '        </div>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    var root = stage.querySelector('#clinic-sim');
    var docSel = stage.querySelector('#c-doc');
    var winSel = stage.querySelector('#c-win');

    function syncClinicDropdowns() {
      var t = COPY[lang];
      docSel.setAttribute('dir', t.dir);
      winSel.setAttribute('dir', t.dir);
      docSel.innerHTML = DOCTORS.map(function (d, i) {
        var label = lang === 'ar' ? (d.arName + ' — ' + d.arProc) : (d.name + ' — ' + d.proc);
        return '<option value="' + i + '"' + (i === doctorIdx ? ' selected' : '') + '>' + label + '</option>';
      }).join('');
      winSel.innerHTML =
        '<option value="48h"' + (windowMode === '48h' ? ' selected' : '') + '>' + t.win48 + '</option>' +
        '<option value="grace"' + (windowMode === 'grace' ? ' selected' : '') + '>' + t.winGrace + '</option>';
    }
    syncClinicDropdowns();

    function renderClinic() {
      var t = COPY[lang];
      var doc = DOCTORS[doctorIdx];
      depositPaid = doc.deposit;
      var phone = stage.querySelector('#c-phone');
      phone.setAttribute('dir', t.dir);
      stage.querySelector('#c-app-title').textContent = t.appTitle;
      stage.querySelector('#c-doc-card').innerHTML = '<strong>' + (lang === 'ar' ? doc.arName : doc.name) + '</strong><div class="muted">' + (lang === 'ar' ? doc.arProc : doc.proc) + '</div>';

      var toastEl = stage.querySelector('#c-toast');
      if (toastState) {
        toastEl.hidden = false;
        toastEl.innerHTML = lang === 'ar' ? toastState.ar : toastState.en;
      } else {
        toastEl.hidden = true;
      }

      var body = stage.querySelector('#c-phone-body');
      if (!booked) {
        body.innerHTML =
          '<div class="sim-k mono" style="margin-bottom:6px;">' + t.pickSlot + '</div>' +
          '<div class="slot-grid mono">' +
          SLOTS.map(function (s) {
            return '<button type="button" class="slot-pill' + (s.taken ? ' is-taken' : '') + (selectedSlot === s.time && !s.taken ? ' is-active' : '') + '" data-slot="' + s.time + '"><span class="ltr-num">' + s.time + (s.taken ? ' ✕' : '') + '</span></button>';
          }).join('') +
          '</div>' +
          '<div class="sim-k mono" style="margin:10px 0 6px;">' + t.payLbl + '</div>' +
          '<div class="sim-seg" style="margin-bottom:12px;">' +
          ['CARD', 'APPLE PAY', 'GOOGLE PAY'].map(function (m) {
            return '<button type="button" class="seg-btn' + (payMethod === m ? ' is-active' : '') + '" data-pm="' + m + '">' + PAY_LABELS[lang][m] + '</button>';
          }).join('') +
          '</div>' +
          '<button type="button" id="c-book-btn" class="btn-invert btn-sm mono" style="width:100%;justify-content:center;"' + (verifying ? ' disabled' : '') + '>' +
          (verifying ? t.verifying : t.confirm + ' (<span class="ltr-num">' + doc.deposit + '</span> ' + t.currency + ')') + '</button>';

        body.querySelectorAll('[data-slot]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var time = btn.getAttribute('data-slot');
            var slotObj = SLOTS.find(function (x) { return x.time === time; });
            if (slotObj && slotObj.taken) {
              toastState = {
                en: '409 CONFLICT: ' + time + ' already reserved',
                ar: 'خطأ <span class="ltr-num">409</span>: الموعد <span class="ltr-num">' + time + '</span> محجوز بالفعل'
              };
              appendLog('BOOK', '409 CONFLICT — Double-booking prevented on slot ' + time, 'warn', 'security');
              renderClinic();
              return;
            }
            selectedSlot = time;
            toastState = null;
            renderClinic();
          });
        });

        body.querySelectorAll('[data-pm]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            payMethod = btn.getAttribute('data-pm');
            renderClinic();
          });
        });

        body.querySelector('#c-book-btn').addEventListener('click', function () {
          if (verifying) return;
          verifying = true;
          renderClinic();
          appendLog('PAYMOB', 'Initiated ' + payMethod + ' checkout (' + doc.deposit + ' EGP) · slot ' + selectedSlot, '', 'security');
          timers.push(window.setTimeout(function () {
            if (activeSystem !== 'clinic') return;
            verifying = false;
            booked = true;
            etaMin = windowMode === '48h' ? 18 : 24;
            queue.push({ name: 'YOU (' + selectedSlot + ')', state: 'WAITING', isYou: true });
            toastState = {
              en: 'WhatsApp: Confirmed ' + selectedSlot + ' · Deposit verified',
              ar: 'واتساب: تم تأكيد الموعد <span class="ltr-num">' + selectedSlot + '</span> والتحقق من العربون'
            };
            markStep(root, 'book');
            appendLog('HMAC', 'Paymob HMAC-SHA512 signature valid (timing-safe, idempotent)', 'ok', 'security');
            appendLog('SSE', 'GET /queue/stream unlocked (2h gate) · EWMA ETA=' + etaMin + 'm', 'ok', 'engine');
            renderClinic();
          }, 380));
        });
      } else {
        var yourIdx = queue.findIndex(function (q) { return q.isYou; });
        var posNum = yourIdx >= 0 ? yourIdx + 1 : 1;
        var progressPct = Math.min(100, Math.max(15, (1 - (posNum - 1) / Math.max(1, queue.length)) * 100));
        body.innerHTML =
          '<div class="sim-k mono">' + t.liveTag + '</div>' +
          '<div class="phone-metrics mono" style="margin:8px 0;">' +
          '  <div><span class="sim-k">' + t.posLbl + '</span><span class="phone-big"><span class="ltr-num">#' + posNum + '</span></span></div>' +
          '  <div><span class="sim-k">' + t.etaLbl + '</span><span class="phone-big"><span class="ltr-num">' + etaMin + '</span> ' + t.min + '</span></div>' +
          '</div>' +
          '<div class="bar-track" style="margin-bottom:10px;"><div class="bar-fill" style="width:' + progressPct.toFixed(0) + '%"></div></div>' +
          '<div class="phone-status mono">' + t.verifiedStatus(selectedSlot, PAY_LABELS[lang][payMethod]) + '</div>' +
          '<button type="button" id="c-rebook-btn" class="mono-btn mono" style="width:100%;margin-top:10px;">' + t.testDup + '</button>';

        body.querySelector('#c-rebook-btn').addEventListener('click', function () {
          toastState = {
            en: '409 Blocked: Duplicate slot prevented',
            ar: 'تم المنع (<span class="ltr-num">409</span>): لا يمكن تكرار حجز نفس الموعد'
          };
          appendLog('GUARD', '409 CONFLICT — DB unique constraint blocked duplicate ' + selectedSlot, 'warn', 'security');
          renderClinic();
        });
      }

      // Queue Roster
      stage.querySelector('#c-roster').innerHTML = queue.map(function (q) {
        return '<div class="wl-row' + (q.isYou ? ' wl-you' : '') + '"><span>' + q.name + '</span><span class="wl-tag">' + q.state + '</span></div>';
      }).join('');

      // Waitlist Auto-Fill Bars
      stage.querySelector('#c-waitlist').innerHTML = waitlist.map(function (w, idx) {
        var offered = pendingOffer === w.name;
        return '<div class="score-row' + (offered ? ' is-offered' : '') + '">' +
          '<div class="score-top"><span>#' + (idx + 1) + ' ' + w.name + (offered ? ' · OFFERED' : '') + '</span><span>score ' + w.score + '</span></div>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + w.score + '%"></div></div>' +
          '<div class="score-sub muted">fit ' + w.fit.toFixed(2) + ' · rel ' + w.rel.toFixed(2) + ' · wait ' + w.wait + '</div>' +
          '</div>';
      }).join('');

      stage.querySelector('#c-accept-btn').hidden = !pendingOffer;

      var total = deskCash + deskPos + deskInsta + (booked ? depositPaid : 0);
      var docSplit = Math.round(total * 0.4);
      stage.querySelector('#c-closeout').textContent =
        'CASH ' + deskCash + ' · POS ' + deskPos + ' · INSTA ' + deskInsta + ' · ONLINE ' + (booked ? depositPaid : 0) +
        '  |  TOTAL ' + total + ' EGP (DR 40%: ' + docSplit + ' EGP)';
    }

    stage.querySelectorAll('[data-clang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        lang = btn.getAttribute('data-clang');
        stage.querySelectorAll('[data-clang]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        syncClinicDropdowns();
        appendLog('I18N', 'Patient phone switched to ' + lang.toUpperCase() + ' (' + COPY[lang].dir.toUpperCase() + ')', '', 'engine');
        renderClinic();
      });
    });

    docSel.addEventListener('change', function (e) {
      doctorIdx = parseInt(e.target.value, 10) || 0;
      booked = false;
      queue = queue.filter(function (q) { return !q.isYou; });
      toastState = null;
      appendLog('SHIFT', 'Loaded ' + DOCTORS[doctorIdx].name + ' shift schedule', '', 'engine');
      renderClinic();
    });

    winSel.addEventListener('change', function (e) {
      windowMode = e.target.value;
      appendLog('POLICY', windowMode === '48h' ? 'Inside 48h gate → immediate Paymob deposit' : 'Outside 48h → 24h BullMQ auto-release sweep', '', 'security');
    });

    stage.querySelector('#c-early-btn').addEventListener('click', function () {
      markStep(root, 'early');
      if (queue.length > 1) {
        var finished = queue.shift();
        queue[0].state = 'IN ROOM';
        if (queue[1]) queue[1].state = 'NEXT';
        etaMin = Math.max(4, etaMin - 8);
        toastState = {
          en: 'WhatsApp: Doctor finished early — ETA now ' + etaMin + ' min',
          ar: 'واتساب: أنهى الطبيب الكشف مبكراً — الانتظار الآن <span class="ltr-num">' + etaMin + '</span> دقيقة'
        };
        appendLog('EWMA', finished.name + ' done 8m early → recalculated ETA=' + etaMin + 'm', 'ok', 'engine');
        appendLog('WA', 'Meta WhatsApp Cloud alert pushed to next patient', 'ok', 'alert');
      } else {
        queue.push({ name: 'Omar H.', state: 'NEXT' });
        etaMin = 12;
        appendLog('EWMA', 'Queue refreshed for next shift block', '', 'engine');
      }
      renderClinic();
    });

    stage.querySelector('#c-cancel-btn').addEventListener('click', function () {
      markStep(root, 'autofill');
      pendingOffer = waitlist[0].name;
      toastState = {
        en: 'Auto-Fill offered freed slot to ' + pendingOffer,
        ar: 'تم إرسال عرض الموعد المتاح تلقائياً إلى <span class="ltr-num">' + pendingOffer + '</span>'
      };
      appendLog('SCORE', 'Cancellation scorer ranked #1 ' + pendingOffer + ' (score ' + waitlist[0].score + ')', 'ok', 'engine');
      appendLog('WA', 'WhatsApp Cloud exclusive slot offer dispatched to ' + pendingOffer, 'ok', 'alert');
      renderClinic();
    });

    stage.querySelector('#c-accept-btn').addEventListener('click', function () {
      if (!pendingOffer) return;
      queue.push({ name: pendingOffer + ' (AUTO)', state: 'WAITING' });
      appendLog('CLAIM', pendingOffer + ' accepted auto-fill slot → queue updated atomically', 'ok', 'engine');
      toastState = {
        en: pendingOffer + ' filled cancelled slot!',
        ar: 'قام <span class="ltr-num">' + pendingOffer + '</span> بتأكيد الموعد الملغى!'
      };
      waitlist.push(waitlist.shift());
      pendingOffer = null;
      renderClinic();
    });

    stage.querySelector('#c-add-cash').addEventListener('click', function () {
      deskCash += 500;
      appendLog('DESK', 'Collected +500 EGP CASH · doctor split recomputed', 'ok', 'engine');
      renderClinic();
    });
    stage.querySelector('#c-add-pos').addEventListener('click', function () {
      deskPos += 700;
      appendLog('DESK', 'Collected +700 EGP POS_CARD · doctor split recomputed', 'ok', 'engine');
      renderClinic();
    });
    stage.querySelector('#c-add-ipn').addEventListener('click', function () {
      deskInsta += 600;
      appendLog('DESK', 'Collected +600 EGP INSTAPAY · audit trail recorded', 'ok', 'engine');
      renderClinic();
    });
    stage.querySelector('#c-over-btn').addEventListener('click', function () {
      toastState = {
        en: '400 BLOCKED: Collection exceeds remaining balance',
        ar: 'تم المنع (<span class="ltr-num">400</span>): المبلغ يتجاوز الرصيد المتبقي'
      };
      appendLog('GUARD', '400 BAD REQUEST — Desk over-collection blocked', 'warn', 'security');
      renderClinic();
    });

    renderClinic();
    appendLog('READY', 'Specialty Clinic OS mounted · EN/AR RTL + SSE + Paymob ready', 'ok', 'engine');

    return function cleanup() {
      timers.forEach(function (t) { window.clearTimeout(t); });
    };
  }

  /* ========================================================================
     DEMO 03: PILATES STUDIO OS — Floor Map + 5-User Mutex Storm + Anti-Fraud
     ======================================================================== */
  function mountPilates() {
    var lang = 'en';
    var capacity = 8;
    var reformers = [true, true, true, true, true, true, true, false]; // R1-R7 booked, R8 open
    var mySpotIdx = -1;
    var credits = 8;
    var packFrozen = false;
    var cutoffMode = 'early';
    var waitlist = ['Laila S.', 'Mariam R.'];
    var activeOffer = null;
    var offerSec = 0;
    var timerInterval = null;
    var stormTimers = [];
    var usedRefs = {};
    var toastState = null; // { en: string, ar: string }
    var hmCellState = null;
    var ipnChecks = [];

    var P_COPY = {
      en: {
        dir: 'ltr',
        hdr: 'STUDIO MEMBER APP',
        credits: function (c, frozen) { return 'CREDITS: ' + c + (frozen ? ' (FROZEN)' : ''); },
        cap: function (bc, cap) { return 'REFORMER FLOW · ' + bc + '/' + cap + ' BOOKED · ' + (cap - bc) + ' OPEN'; },
        instructor: 'INSTRUCTOR FRONT',
        reformer: function (n) { return 'R' + n; },
        heatmapHead: '16-WEEK CONSISTENCY HEATMAP',
        hmDefault: 'Hover any square to inspect session',
        hmLabel: function (cell) {
          var st = cell.lv === 2 ? 'ATTENDED (2x)' : (cell.lv === 1 ? 'ATTENDED' : 'REST');
          return 'W' + cell.w + ' · ' + cell.d + ' · ' + st;
        },
        freeze: 'FREEZE PACK (7 DAYS)',
        unfreeze: 'UNFREEZE PACK'
      },
      ar: {
        dir: 'rtl',
        hdr: 'تطبيق الأعضاء',
        credits: function (c, frozen) { return 'الرصيد: <span class="ltr-num">' + c + '</span> حصص' + (frozen ? ' (مجمدة)' : ''); },
        cap: function (bc, cap) { return 'كلاس ريفورمر · <span class="ltr-num">' + bc + '/' + cap + '</span> محجوز · <span class="ltr-num">' + (cap - bc) + '</span> متاح'; },
        instructor: 'مقدمة الاستوديو (المدربة)',
        reformer: function (n) { return 'جهاز ' + n; },
        heatmapHead: 'سجل الالتزام (آخر 16 أسبوع)',
        hmDefault: 'مرر المؤشر على أي مربع لعرض التفاصيل',
        hmLabel: function (cell) {
          var st = cell.lv === 2 ? 'حضور (مرتين)' : (cell.lv === 1 ? 'حضور' : 'راحة');
          return 'أسبوع <span class="ltr-num">' + cell.w + '</span> · ' + cell.arD + ' · ' + st;
        },
        freeze: 'تجميد الباقة (7 أيام)',
        unfreeze: 'إلغاء تجميد الباقة'
      }
    };

    var HEATMAP = [];
    var days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    var arDays = ['الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'];
    for (var w = 1; w <= 16; w++) {
      for (var d = 0; d < 7; d++) {
        var lv = ((w * 7 + d * 3 + w * d) % 5 === 0) ? 2 : (((w + d * 2) % 3 === 0) ? 1 : 0);
        HEATMAP.push({ w: w, d: days[d], arD: arDays[d], lv: lv });
      }
    }

    stage.innerHTML =
      '<div class="sim-wrap" id="pilates-sim">' +
      '  <div class="guide-strip mono">' +
      '    <span class="guide-step" data-step="storm"><span class="step-check">1</span> Run 5-User Tap Storm</span>' +
      '    <span class="guide-step" data-step="cascade"><span class="step-check">2</span> Cancel &amp; Cascade Waitlist</span>' +
      '    <span class="guide-step" data-step="fraud"><span class="step-check">3</span> Test InstaPay 409 Block</span>' +
      '  </div>' +
      '  <div class="sim-toolbar mono">' +
      '    <div class="sim-seg" role="group" aria-label="Language toggle">' +
      '      <button type="button" class="seg-btn is-active" data-plang="en">EN LTR</button>' +
      '      <button type="button" class="seg-btn" data-plang="ar">AR RTL</button>' +
      '    </div>' +
      '    <span id="p-cap" class="sim-meta"></span>' +
      '  </div>' +
      '  <div class="clinic-split">' +
      '    <div id="p-phone" class="phone-bezel" dir="ltr">' +
      '      <div class="phone-notch" aria-hidden="true"></div>' +
      '      <div class="phone-top mono"><span id="p-hdr">STUDIO MEMBER APP</span><span id="p-credits">CREDITS: 8</span></div>' +
      '      <div id="p-instructor" class="instructor-bar mono">INSTRUCTOR FRONT</div>' +
      '      <div id="p-reformers" class="reformer-grid"></div>' +
      '      <div id="p-toast" class="wa-toast mono" hidden></div>' +
      '      <div id="p-hm-head" class="l2-head mono" style="margin-top:6px;">16-WEEK CONSISTENCY HEATMAP</div>' +
      '      <div id="p-heatmap" class="heatmap"></div>' +
      '      <div id="p-hm-info" class="hm-info mono muted">Hover any square to inspect session</div>' +
      '      <button type="button" id="p-freeze-btn" class="mono-btn mono" style="width:100%;">FREEZE PACK (7 DAYS)</button>' +
      '    </div>' +
      '    <div class="ops-panel mono">' +
      '      <div class="l2-head">REDIS MUTEX TAP-STORM VISUALIZER</div>' +
      '      <div id="p-storm-lanes" class="storm-lanes"></div>' +
      '      <div class="ops-actions">' +
      '        <button type="button" class="btn-invert btn-sm" id="p-storm-btn">&#9889; 5-USER TAP STORM &rarr; 1 SPOT</button>' +
      '      </div>' +
      '      <div class="l2-head" style="margin-top:6px;">WAITLIST (10:00 TTL) &amp; LATE-CANCEL CUTOFF</div>' +
      '      <div class="sim-seg" style="margin-bottom:4px;">' +
      '        <button type="button" class="seg-btn is-active" data-cutoff="early">&gt; 12h (REFUND)</button>' +
      '        <button type="button" class="seg-btn" data-cutoff="late">&lt; 12h (FORFEIT)</button>' +
      '      </div>' +
      '      <div id="p-waitlist" class="wl-list"></div>' +
      '      <div id="p-timer-bar-wrap" class="timer-bar-wrap" hidden>' +
      '        <div class="bar-track"><div id="p-timer-fill" class="bar-fill" style="width:100%"></div></div>' +
      '      </div>' +
      '      <div class="ops-actions">' +
      '        <button type="button" class="btn-outline btn-sm" id="p-cancel-btn">CANCEL SPOT</button>' +
      '        <button type="button" class="btn-outline btn-sm" id="p-claim-btn" hidden>CLAIM SPOT</button>' +
      '        <button type="button" class="btn-outline btn-sm" id="p-expire-btn">EXPIRE &rarr; CASCADE #2</button>' +
      '      </div>' +
      '      <div class="closeout-box">' +
      '        <div class="l2-head">INSTAPAY ANTI-FRAUD VERIFIER</div>' +
      '        <div class="ipn-row">' +
      '          <input type="text" id="p-ipn-input" class="sim-input mono" value="IPN-884920" aria-label="InstaPay reference code">' +
      '          <button type="button" class="btn-outline btn-sm mono" id="p-ipn-btn">VERIFY</button>' +
      '        </div>' +
      '        <div id="p-ipn-checks" class="ipn-checks"></div>' +
      '        <div class="ops-actions" style="margin-top:8px;">' +
      '          <button type="button" class="seg-btn" id="p-checkin-btn">MARK ATTENDED</button>' +
      '          <button type="button" class="seg-btn" id="p-churn-btn">CHURN NUDGE (WA)</button>' +
      '        </div>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    var root = stage.querySelector('#pilates-sim');

    function bookedCount() {
      return reformers.filter(Boolean).length;
    }

    function fmtTime(sec) {
      var m = Math.floor(sec / 60);
      var s = sec % 60;
      return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    function initStormLanes() {
      stage.querySelector('#p-storm-lanes').innerHTML = ['User #1', 'User #2', 'User #3', 'User #4', 'User #5'].map(function (u, i) {
        return '<div class="storm-row" data-su="' + i + '"><span class="storm-name">' + u + '</span><div class="bar-track"><div class="bar-fill bar-muted" style="width:0%"></div></div><span class="storm-res muted">IDLE</span></div>';
      }).join('');
    }
    initStormLanes();

    function renderPilates() {
      var pt = P_COPY[lang];
      var shell = stage.querySelector('#p-phone');
      shell.setAttribute('dir', pt.dir);
      stage.querySelector('#p-hdr').textContent = pt.hdr;
      stage.querySelector('#p-credits').innerHTML = pt.credits(credits, packFrozen);
      var bc = bookedCount();
      var capEl = stage.querySelector('#p-cap');
      capEl.setAttribute('dir', pt.dir);
      capEl.innerHTML = pt.cap(bc, capacity);
      stage.querySelector('#p-instructor').textContent = pt.instructor;
      stage.querySelector('#p-hm-head').textContent = pt.heatmapHead;

      stage.querySelector('#p-reformers').innerHTML = reformers.map(function (taken, idx) {
        var cls = 'reformer-cell mono';
        var label = pt.reformer(idx + 1);
        if (idx === mySpotIdx) { cls += ' is-you'; label += ' ★'; }
        else if (taken) { cls += ' is-booked'; }
        return '<button type="button" class="' + cls + '" data-ref="' + idx + '">' + label + '</button>';
      }).join('');

      stage.querySelectorAll('[data-ref]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = parseInt(btn.getAttribute('data-ref'), 10);
          var n = idx + 1;
          if (packFrozen) {
            toastState = {
              en: 'Pack is frozen — unfreeze to book',
              ar: 'الباقة مجمدة حالياً — قم بإلغاء التجميد للحجز'
            };
            renderPilates();
            return;
          }
          if (!reformers[idx]) {
            reformers[idx] = true;
            mySpotIdx = idx;
            credits = Math.max(0, credits - 1);
            toastState = {
              en: '201 BOOKED: R' + n + ' (-1 credit atomic)',
              ar: 'تم الحجز (<span class="ltr-num">201</span>): جهاز ' + n + ' (خصم حصة واحدة)'
            };
            appendLog('BOOK', '201 BOOKED R' + n + ' inside atomic DB transaction (-1 credit)', 'ok', 'engine');
            renderPilates();
          } else if (idx === mySpotIdx) {
            reformers[idx] = false;
            mySpotIdx = -1;
            if (cutoffMode === 'early') {
              credits += 1;
              toastState = {
                en: 'R' + n + ' canceled (>12h refund +1 credit)',
                ar: 'تم إلغاء جهاز ' + n + ' (قبل 12 ساعة — استرداد حصة)'
              };
            } else {
              toastState = {
                en: 'R' + n + ' canceled (<12h credit forfeited)',
                ar: 'تم إلغاء جهاز ' + n + ' (أقل من 12 ساعة — خصم الحصة)'
              };
            }
            appendLog('CANCEL', 'Released R' + n + ' (' + cutoffMode + ' cutoff)', 'warn', 'engine');
            renderPilates();
          } else {
            appendLog('GUARD', '409 CONFLICT — Reformer R' + n + ' already occupied', 'warn', 'security');
            toastState = {
              en: 'R' + n + ' is taken — try open spot or waitlist',
              ar: 'جهاز ' + n + ' محجوز بالفعل — اختر جهازاً متاحاً'
            };
            renderPilates();
          }
        });
      });

      var toastEl = stage.querySelector('#p-toast');
      if (toastState) {
        toastEl.hidden = false;
        toastEl.innerHTML = lang === 'ar' ? toastState.ar : toastState.en;
      } else {
        toastEl.hidden = true;
      }

      stage.querySelector('#p-heatmap').innerHTML = HEATMAP.map(function (cell, i) {
        return '<span class="hm-cell hm-' + cell.lv + '" data-hm="' + i + '"></span>';
      }).join('');
      var hmInfoEl = stage.querySelector('#p-hm-info');
      hmInfoEl.innerHTML = hmCellState ? pt.hmLabel(hmCellState) : pt.hmDefault;
      stage.querySelectorAll('[data-hm]').forEach(function (el) {
        el.addEventListener('pointerenter', function () {
          hmCellState = HEATMAP[parseInt(el.getAttribute('data-hm'), 10)];
          hmInfoEl.innerHTML = P_COPY[lang].hmLabel(hmCellState);
        });
      });

      stage.querySelector('#p-freeze-btn').textContent = packFrozen ? pt.unfreeze : pt.freeze;

      stage.querySelector('#p-waitlist').innerHTML = waitlist.map(function (name, idx) {
        var tag = (activeOffer === name && offerSec > 0) ? 'OFFER ' + fmtTime(offerSec) : 'QUEUED';
        return '<div class="wl-row' + (activeOffer === name && offerSec > 0 ? ' wl-you' : '') + '"><span>#' + (idx + 1) + ' ' + name + '</span><span>' + tag + '</span></div>';
      }).join('');

      var tWrap = stage.querySelector('#p-timer-bar-wrap');
      var tFill = stage.querySelector('#p-timer-fill');
      var claimBtn = stage.querySelector('#p-claim-btn');
      if (activeOffer && offerSec > 0) {
        tWrap.hidden = false;
        tFill.style.width = ((offerSec / 600) * 100).toFixed(1) + '%';
        claimBtn.hidden = false;
      } else {
        tWrap.hidden = true;
        claimBtn.hidden = true;
      }

      var checksEl = stage.querySelector('#p-ipn-checks');
      checksEl.innerHTML = '';
      ipnChecks.forEach(function (ck) {
        var span = document.createElement('span');
        span.className = ck.ok ? 'ck-ok' : 'ck-warn';
        span.textContent = ck.txt;
        checksEl.appendChild(span);
      });
    }

    function startWaitlistOffer(name) {
      activeOffer = name;
      offerSec = 600;
      if (timerInterval) window.clearInterval(timerInterval);
      timerInterval = window.setInterval(function () {
        if (offerSec > 0) {
          offerSec -= 1;
          renderPilates();
        }
      }, 1000);
      renderPilates();
    }

    stage.querySelectorAll('[data-plang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        lang = btn.getAttribute('data-plang');
        stage.querySelectorAll('[data-plang]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        renderPilates();
      });
    });

    stage.querySelectorAll('[data-cutoff]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        cutoffMode = btn.getAttribute('data-cutoff');
        stage.querySelectorAll('[data-cutoff]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        appendLog('POLICY', 'Late-cancel cutoff set to ' + (cutoffMode === 'early' ? '>12h (auto-refund)' : '<12h (forfeit credit)'), '', 'security');
      });
    });

    stage.querySelector('#p-freeze-btn').addEventListener('click', function () {
      packFrozen = !packFrozen;
      toastState = packFrozen
        ? { en: 'Pack frozen for 7 days', ar: 'تم تجميد الباقة لمدة 7 أيام' }
        : { en: 'Pack active again', ar: 'الباقة مفعلة مجدداً' };
      appendLog('PACK', packFrozen ? 'Pack frozen (expiry extended +7d)' : 'Pack unfrozen', 'ok', 'engine');
      renderPilates();
    });

    stage.querySelector('#p-storm-btn').addEventListener('click', function () {
      markStep(root, 'storm');
      initStormLanes();
      var openIdx = reformers.findIndex(function (x) { return !x; });
      appendLog('MUTEX', '5 simultaneous requests hitting session:reformer-18:00', '', 'security');
      var outcomes = openIdx >= 0
        ? ['201 LOCKED', '409 FULL→WL', '409 FULL→WL', '409 FULL→WL', '409 FULL→WL']
        : ['409 FULL→WL', '409 FULL→WL', '409 FULL→WL', '409 FULL→WL', '409 FULL→WL'];

      outcomes.forEach(function (label, idx) {
        stormTimers.push(window.setTimeout(function () {
          if (activeSystem !== 'pilates') return;
          var row = stage.querySelector('[data-su="' + idx + '"]');
          if (!row) return;
          var bar = row.querySelector('.bar-fill');
          var res = row.querySelector('.storm-res');
          var won = label.indexOf('201') === 0;
          bar.style.width = won ? '100%' : (45 + idx * 10) + '%';
          bar.className = 'bar-fill' + (won ? '' : ' bar-muted');
          res.textContent = label;
          res.className = 'storm-res' + (won ? ' ck-ok' : ' muted');

          if (idx === 4) {
            if (openIdx >= 0) {
              reformers[openIdx] = true;
              credits = Math.max(0, credits - 1);
              waitlist.push('Dina F.', 'Hana T.', 'Omar E.', 'Nadia B.');
              toastState = {
                en: 'Redis mutex: 1 winner (R' + (openIdx + 1) + '), 4 waitlisted',
                ar: 'قفل <span class="ltr-num">Redis</span>: فائز واحد (جهاز ' + (openIdx + 1) + ') و 4 على الانتظار'
              };
              appendLog('LOCK', 'User #1 acquired mutex → 201 BOOKED R' + (openIdx + 1) + ' (-1 credit)', 'ok', 'engine');
              appendLog('GUARD', 'Users #2–#5 serialized → 409 FULL → placed on waitlist', 'warn', 'security');
            } else {
              appendLog('GUARD', 'All 5 requests rejected cleanly (409 CAPACITY FULL)', 'warn', 'security');
            }
            renderPilates();
          }
        }, idx * 120));
      });
    });

    stage.querySelector('#p-cancel-btn').addEventListener('click', function () {
      markStep(root, 'cascade');
      var idx = mySpotIdx >= 0 ? mySpotIdx : reformers.lastIndexOf(true);
      if (idx < 0) {
        appendLog('INFO', 'No booked reformers to cancel', '', 'engine');
        return;
      }
      reformers[idx] = false;
      if (idx === mySpotIdx) mySpotIdx = -1;
      if (cutoffMode === 'early') {
        credits += 1;
        appendLog('CANCEL', 'Before 12h cutoff → +1 credit refunded atomically', 'ok', 'engine');
      } else {
        appendLog('CANCEL', 'Inside 12h cutoff → credit forfeited per policy', 'warn', 'security');
      }
      if (waitlist.length) {
        startWaitlistOffer(waitlist[0]);
        toastState = {
          en: '10:00 waitlist offer sent to ' + waitlist[0],
          ar: 'تم إرسال عرض لمدة <span class="ltr-num">10:00</span> دقائق إلى <span class="ltr-num">' + waitlist[0] + '</span>'
        };
        appendLog('WA', 'BullMQ 10m TTL started · WhatsApp sent to ' + waitlist[0], 'ok', 'alert');
      }
      renderPilates();
    });

    stage.querySelector('#p-claim-btn').addEventListener('click', function () {
      if (!activeOffer) return;
      var openIdx = reformers.findIndex(function (x) { return !x; });
      if (openIdx >= 0) reformers[openIdx] = true;
      var claimedBy = activeOffer;
      waitlist = waitlist.filter(function (n) { return n !== claimedBy; });
      activeOffer = null;
      offerSec = 0;
      if (timerInterval) window.clearInterval(timerInterval);
      toastState = {
        en: claimedBy + ' claimed R' + (openIdx + 1) + '!',
        ar: 'أكد <span class="ltr-num">' + claimedBy + '</span> حجز جهاز ' + (openIdx + 1) + '!'
      };
      appendLog('CLAIM', claimedBy + ' accepted 10m offer atomically → R' + (openIdx + 1) + ' booked', 'ok', 'engine');
      renderPilates();
    });

    stage.querySelector('#p-expire-btn').addEventListener('click', function () {
      markStep(root, 'cascade');
      if (waitlist.length < 2) {
        appendLog('INFO', 'Need at least 2 members queued to cascade', '', 'engine');
        return;
      }
      var expired = waitlist.shift();
      appendLog('TTL', '10:00 offer expired for ' + expired + ' → BullMQ cascading', 'warn', 'alert');
      startWaitlistOffer(waitlist[0]);
      toastState = {
        en: 'Cascaded to #1 ' + waitlist[0] + ' (10:00 TTL)',
        ar: 'تم تحويل العرض تلقائياً إلى <span class="ltr-num">' + waitlist[0] + '</span> (<span class="ltr-num">10:00</span>)'
      };
      appendLog('WA', 'Exclusive 10:00 claim dispatched to ' + waitlist[0], 'ok', 'alert');
      renderPilates();
    });

    function sanitizeRef(val) {
      return String(val || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
    }

    stage.querySelector('#p-ipn-btn').addEventListener('click', function () {
      markStep(root, 'fraud');
      var inputEl = stage.querySelector('#p-ipn-input');
      var ref = sanitizeRef(inputEl.value);
      inputEl.value = ref;
      if (!ref) return;
      if (usedRefs[ref]) {
        ipnChecks = [
          { ok: true, txt: '✓ Magic-byte PNG' },
          { ok: false, txt: '✕ 409 Duplicate ref: ' + ref }
        ];
        toastState = {
          en: '409 BLOCKED: Duplicate InstaPay ref',
          ar: 'تم المنع (<span class="ltr-num">409</span>): رقم تحويل إنستاباي مكرر'
        };
        appendLog('FRAUD', 'Normalized ref ' + ref + ' already used → 409 CONFLICT', 'warn', 'security');
      } else {
        usedRefs[ref] = true;
        credits += 4;
        ipnChecks = [
          { ok: true, txt: '✓ Magic-byte PNG' },
          { ok: true, txt: '✓ HMAC signed URL' },
          { ok: true, txt: '✓ Unique → +4 credits' }
        ];
        toastState = {
          en: 'InstaPay verified (+4 credits added)',
          ar: 'تم التحقق من تحويل إنستاباي (إضافة 4 حصص)'
        };
        appendLog('INSTAPAY', ref + ' verified (magic-byte + HMAC URL) → +4 credits', 'ok', 'security');
      }
      renderPilates();
    });

    stage.querySelector('#p-checkin-btn').addEventListener('click', function () {
      toastState = {
        en: 'Roster updated: ATTENDED logged',
        ar: 'تم تحديث الكشف: تسجيل حضور'
      };
      appendLog('CHECKIN', '1-tap ATTENDED recorded on studio roster', 'ok', 'engine');
      renderPilates();
    });

    stage.querySelector('#p-churn-btn').addEventListener('click', function () {
      toastState = {
        en: 'WhatsApp retention nudge sent to Yasmine K.',
        ar: 'تم إرسال رسالة تذكير عبر واتساب إلى <span class="ltr-num">Yasmine K.</span>'
      };
      appendLog('WA', 'Churn nudge sent (14d vs 28d velocity: -58%, 3 expiring credits)', 'ok', 'alert');
      renderPilates();
    });

    renderPilates();
    appendLog('READY', 'Pilates Studio OS mounted · Redis mutex + BullMQ TTL ready', 'ok', 'engine');

    return function cleanup() {
      if (timerInterval) window.clearInterval(timerInterval);
      stormTimers.forEach(function (t) { window.clearTimeout(t); });
    };
  }

  /* ========================================================================
     MODAL LIFECYCLE & KEYBOARD SHORTCUTS
     ======================================================================== */
  function openPreview(sysKey, trigger) {
    if (cleanupActive) {
      cleanupActive();
      cleanupActive = null;
    }
    if (trigger) lastTriggerEl = trigger;
    activeSystem = sysKey;
    modal.hidden = false;
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';

    modalTabs.forEach(function (tab) {
      var active = tab.getAttribute('data-preview-tab') === sysKey;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    if (repoLink) repoLink.setAttribute('href', REPOS[sysKey] || 'https://github.com/zikas1208h');
    if (statusBadge) statusBadge.textContent = STATUS_LABELS[sysKey] || '';

    clearLog();
    if (sysKey === 'meridian') cleanupActive = mountMeridian();
    else if (sysKey === 'clinic') cleanupActive = mountClinic();
    else if (sysKey === 'pilates') cleanupActive = mountPilates();

    if (closeBtn) closeBtn.focus();
  }

  function closePreview() {
    if (cleanupActive) {
      cleanupActive();
      cleanupActive = null;
    }
    activeSystem = null;
    modal.hidden = true;
    backdrop.hidden = true;
    document.body.style.overflow = '';
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  }

  launchers.forEach(function (el) {
    el.addEventListener('click', function () {
      openPreview(el.getAttribute('data-preview'), el);
    });
  });

  modalTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      openPreview(tab.getAttribute('data-preview-tab'), null);
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (activeSystem) openPreview(activeSystem, null);
    });
  }

  if (closeBtn) closeBtn.addEventListener('click', closePreview);
  if (backdrop) backdrop.addEventListener('click', closePreview);

  document.addEventListener('keydown', function (e) {
    if (modal.hidden) return;
    var tag = document.activeElement ? document.activeElement.tagName : '';
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (e.key === 'Escape') {
      closePreview();
    } else if (!typing && e.key === '1') {
      openPreview('meridian', null);
    } else if (!typing && e.key === '2') {
      openPreview('clinic', null);
    } else if (!typing && e.key === '3') {
      openPreview('pilates', null);
    } else if (!typing && (e.key === 'r' || e.key === 'R') && activeSystem) {
      openPreview(activeSystem, null);
    }
  });
})();
