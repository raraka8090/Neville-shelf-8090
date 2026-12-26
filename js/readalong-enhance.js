(function() {
  "use strict";

  const STORAGE_KEY = "nevilleShelfStateV3";
  const PREFS_KEY = "nevilleReadalongPrefsV1";
  const BOOK_TOTALS = { 1: 81, 2: 54, 3: 58, 4: 50, 5: 54, 6: 52, 7: 56, 8: 55 };
  const SPEEDS = [0.85, 1, 1.15, 1.3];
  const SLEEP_MODES = [0, 5, 10, 15];

  const mBook = location.pathname.match(/book-0?(\d+)-readalong\.html/i);
  if (!mBook) return;
  const bookNum = parseInt(mBook[1], 10);
  const bookId = "b" + bookNum;

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          speed: SPEEDS.includes(p.speed) ? p.speed : 1,
          autoTurn: typeof p.autoTurn === "boolean" ? p.autoTurn : true
        };
      }
    } catch (e) {}
    return { speed: 1, autoTurn: true };
  }
  function savePrefs(p) {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch (e) {}
  }
  const prefs = loadPrefs();

  // Inject compact floating toolbar + scrubber popover styles
  const style = document.createElement("style");
  style.textContent = `
    html, body { height: 100% !important; }
    body {
      height: 100dvh !important;
      box-sizing: border-box !important;
      padding-bottom: calc(42px + env(safe-area-inset-bottom)) !important;
    }
    .app, #app, #appRoot {
      height: 100% !important;
      max-height: 100% !important;
      min-height: 0 !important;
    }
    .ra-fab-bar {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: nowrap;
      gap: 6px;
      padding: 5px 10px max(6px, env(safe-area-inset-bottom));
      background: rgba(7, 11, 24, 0.94);
      border-top: 1px solid rgba(72, 229, 247, 0.24);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      pointer-events: auto;
    }
    .ra-fab-pill {
      pointer-events: auto;
      appearance: none;
      text-decoration: none;
      cursor: pointer;
      padding: 5px 9px;
      border-radius: 999px;
      border: 1px solid rgba(72, 229, 247, 0.45);
      background: rgba(11, 16, 36, 0.88);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      color: #e2f6ff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 11px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.48);
      touch-action: manipulation;
      white-space: nowrap;
      transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.14s ease;
    }
    .ra-fab-pill:active { transform: scale(0.96); }
    .ra-fab-pill.is-on {
      border-color: rgba(74, 222, 128, 0.72);
      color: #dcfce7;
      box-shadow: 0 0 12px rgba(74, 222, 128, 0.25);
    }
    .ra-fab-pill.speed-mod {
      border-color: rgba(192, 132, 252, 0.78);
      color: #f3e8ff;
      box-shadow: 0 0 12px rgba(192, 132, 252, 0.28);
    }
    .ra-fab-pill.sleep-on {
      border-color: rgba(255, 209, 102, 0.75);
      color: #fff3c4;
      box-shadow: 0 0 14px rgba(255, 209, 102, 0.30);
    }
    .ra-scrub-pop {
      position: fixed;
      bottom: calc(46px + env(safe-area-inset-bottom));
      right: 10px;
      z-index: 10000;
      width: min(330px, calc(100vw - 20px));
      padding: 10px 12px;
      border-radius: 14px;
      border: 1px solid rgba(72, 229, 247, 0.55);
      background: rgba(10, 15, 34, 0.94);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      color: #e6f7ff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65), 0 0 20px rgba(72, 229, 247, 0.16);
      display: none;
      flex-direction: column;
      gap: 8px;
    }
    .ra-scrub-pop.open { display: flex; }
    .ra-scrub-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11.5px;
      font-weight: 800;
      color: #9beeff;
    }
    .ra-scrub-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .ra-scrub-step {
      appearance: none;
      border: 1px solid rgba(148, 163, 210, 0.38);
      background: rgba(30, 41, 74, 0.85);
      color: #e2f6ff;
      border-radius: 8px;
      padding: 4px 8px;
      font-size: 11px;
      font-weight: 800;
      cursor: pointer;
      touch-action: manipulation;
    }
    .ra-scrub-range {
      flex: 1 1 auto;
      min-width: 0;
      accent-color: #48e5f7;
      cursor: pointer;
      height: 22px;
    }
    .ra-toast {
      position: fixed;
      bottom: calc(50px + env(safe-area-inset-bottom));
      left: 50%;
      transform: translateX(-50%) translateY(10px);
      z-index: 10001;
      padding: 6px 14px;
      border-radius: 999px;
      border: 1px solid rgba(72, 229, 247, 0.52);
      background: rgba(9, 14, 32, 0.92);
      color: #e2f6ff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 11.5px;
      font-weight: 700;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.2s ease, transform 0.2s ease;
      white-space: nowrap;
      max-width: calc(100vw - 24px);
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ra-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
    @media (max-width: 640px) {
      header.topbar {
        flex-wrap: wrap !important;
        overflow-x: visible !important;
        padding: 6px 8px !important;
        gap: 5px !important;
      }
      header.topbar .tb-left,
      header.topbar .tb-right,
      header.topbar .tb-group,
      header.topbar .toggles,
      header.topbar .top-actions {
        flex-wrap: wrap !important;
        gap: 4px !important;
        min-width: 0 !important;
        max-width: 100% !important;
      }
      header.topbar .tb-left { flex: 1 1 100% !important; }
      header.topbar .tb-right { flex: 1 1 100% !important; justify-content: flex-start !important; }
      header.topbar .btn,
      header.topbar button,
      header.topbar a {
        padding: 4px 7px !important;
        font-size: 10.5px !important;
      }
    }
    @media (max-width: 560px) {
      .ra-fab-pill { font-size: 10px; padding: 4px 7.5px; }
    }
  `;
  document.head.appendChild(style);

  // Toast helper
  const toastEl = document.createElement("div");
  toastEl.className = "ra-toast";
  toastEl.setAttribute("role", "status");
  toastEl.setAttribute("aria-live", "polite");
  document.body.appendChild(toastEl);
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2000);
  }

  function getAudioEl() {
    return document.querySelector("audio");
  }

  function getNativeAutoBtn() {
    return document.getElementById("autoBtn")
      || document.getElementById("btnAuto")
      || document.getElementById("btn-auto");
  }

  function getTotalPages() {
    const counter = document.getElementById("pgBadge")
      || document.getElementById("pagePill")
      || document.getElementById("pageCounter")
      || document.getElementById("page-indicator")
      || document.getElementById("pageMeta")
      || document.querySelector("[id*='page'][id*='Pill'], [id*='page'][id*='Counter'], .page-num, .page-pill");
    if (counter && counter.textContent) {
      const m = counter.textContent.match(/\b\d{1,3}\s*(?:\/|of)\s*(\d{1,3})\b/i);
      if (m) return parseInt(m[1], 10);
    }
    return BOOK_TOTALS[bookNum] || 56;
  }

  function detectCurrentPage() {
    const img = document.getElementById("pageImg") || document.querySelector(".page-img, .comic-img, main img, #stage img");
    const counter = document.getElementById("pgBadge")
      || document.getElementById("pagePill")
      || document.getElementById("pageCounter")
      || document.getElementById("page-indicator")
      || document.getElementById("pageMeta")
      || document.querySelector("[id*='page'][id*='Pill'], [id*='page'][id*='Counter'], .page-num, .page-pill");
    if (counter && counter.textContent) {
      const m = counter.textContent.match(/\b(\d{1,3})\s*(?:\/|of)\s*(\d{1,3})\b/i);
      if (m) return parseInt(m[1], 10);
    }
    if (img && img.getAttribute("src")) {
      const m2 = img.getAttribute("src").match(/img-(\d+)/);
      if (m2) return parseInt(m2[1], 10);
    }
    return 1;
  }

  function findNavButtons() {
    const prev = document.getElementById("prevBtn")
      || document.getElementById("btnPrev")
      || document.getElementById("btn-prev")
      || document.getElementById("prevArrow")
      || document.querySelector("button[onclick*='prev'], button[aria-label*='Prev' i], button[title*='Prev' i]");
    const next = document.getElementById("nextBtn")
      || document.getElementById("btnNext")
      || document.getElementById("btn-next")
      || document.getElementById("nextArrow")
      || document.querySelector("button[onclick*='next'], button[aria-label*='Next' i], button[title*='Next' i]");
    return { prev, next };
  }

  function jumpToPage(pageNum) {
    const total = getTotalPages();
    const target = Math.max(1, Math.min(total, parseInt(pageNum, 10) || 1));
    const idx = target - 1;
    if (typeof window.__raJumpTo === "function") {
      window.__raJumpTo(idx);
      syncPage();
      return;
    }
    const { prev, next } = findNavButtons();
    const cur = detectCurrentPage();
    const delta = target - cur;
    const btn = delta > 0 ? next : prev;
    if (btn) {
      for (let k = 0; k < Math.min(Math.abs(delta), 100); k++) btn.click();
      syncPage();
    }
  }

  // ---- Build Floating Controls Bar ----
  const bar = document.createElement("div");
  bar.className = "ra-fab-bar";

  const hasExistingShelfLink = !!document.querySelector('a[href*="index.html"]');
  if (!hasExistingShelfLink) {
    const back = document.createElement("a");
    back.className = "ra-fab-pill";
    back.href = "./index.html";
    back.innerHTML = "&#8592; Shelf";
    back.title = "Return to The Longbottom Chronicles Bookshelf";
    bar.appendChild(back);
  }

  // 1. Compact Page Scrubber Pill + Popover
  const scrubBtn = document.createElement("button");
  scrubBtn.type = "button";
  scrubBtn.className = "ra-fab-pill";
  scrubBtn.title = "Quick Page Scrubber";
  scrubBtn.innerHTML = `&#128214; <span id="raPgLabel">1/${getTotalPages()}</span>`;
  bar.appendChild(scrubBtn);

  const scrubPop = document.createElement("div");
  scrubPop.className = "ra-scrub-pop";
  scrubPop.setAttribute("role", "dialog");
  scrubPop.setAttribute("aria-label", "Page Scrubber");
  scrubPop.innerHTML = `
    <div class="ra-scrub-head">
      <span>Jump to Page</span>
      <span id="raScrubReadout">Page 1 / ${getTotalPages()}</span>
    </div>
    <div class="ra-scrub-row">
      <button type="button" class="ra-scrub-step" id="raStepBack">-5</button>
      <input type="range" class="ra-scrub-range" id="raScrubRange" min="1" max="${getTotalPages()}" value="1" aria-label="Jump to page">
      <button type="button" class="ra-scrub-step" id="raStepFwd">+5</button>
    </div>
  `;
  document.body.appendChild(scrubPop);

  const scrubRange = scrubPop.querySelector("#raScrubRange");
  const scrubReadout = scrubPop.querySelector("#raScrubReadout");
  const stepBack = scrubPop.querySelector("#raStepBack");
  const stepFwd = scrubPop.querySelector("#raStepFwd");

  function updateScrubberUI(pg) {
    const total = getTotalPages();
    const clamped = Math.max(1, Math.min(total, pg || 1));
    const lbl = scrubBtn.querySelector("#raPgLabel");
    if (lbl) lbl.textContent = `${clamped}/${total}`;
    if (scrubRange) {
      scrubRange.max = String(total);
      scrubRange.value = String(clamped);
    }
    if (scrubReadout) scrubReadout.textContent = `Page ${clamped} / ${total}`;
  }

  scrubBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    updateScrubberUI(detectCurrentPage());
    scrubPop.classList.toggle("open");
  });
  scrubRange.addEventListener("input", () => {
    const v = parseInt(scrubRange.value, 10);
    if (scrubReadout) scrubReadout.textContent = `Page ${v} / ${getTotalPages()}`;
  });
  scrubRange.addEventListener("change", () => {
    jumpToPage(parseInt(scrubRange.value, 10));
  });
  stepBack.addEventListener("click", () => jumpToPage(detectCurrentPage() - 5));
  stepFwd.addEventListener("click", () => jumpToPage(detectCurrentPage() + 5));

  document.addEventListener("click", (ev) => {
    if (scrubPop.classList.contains("open") && !scrubPop.contains(ev.target) && !scrubBtn.contains(ev.target)) {
      scrubPop.classList.remove("open");
    }
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && scrubPop.classList.contains("open")) scrubPop.classList.remove("open");
  });

  // 2. Narration Playback Speed Pill (0.85x / 1x / 1.15x / 1.3x, persisted across Books 1-8)
  const speedBtn = document.createElement("button");
  speedBtn.type = "button";
  speedBtn.className = "ra-fab-pill";
  speedBtn.title = "Narration Speed (0.85x / 1x / 1.15x / 1.3x)";
  bar.appendChild(speedBtn);

  let syncingSpeed = false;
  function getNativeSpeedSelect() {
    return document.getElementById("speedSel") || document.querySelector("select[id*='spd' i], select[id*='speed' i]");
  }
  function getNativeSpeedButtons() {
    return Array.from(document.querySelectorAll(".speed-btn, .speed-group button")).filter(b =>
      b.dataset && (b.dataset.rate !== undefined || b.dataset.speed !== undefined)
    );
  }

  function applySpeed(rate, quiet) {
    prefs.speed = SPEEDS.includes(rate) ? rate : 1;
    savePrefs(prefs);
    const aud = getAudioEl();
    if (aud) {
      try { aud.playbackRate = prefs.speed; } catch (e) {}
    }
    if (!syncingSpeed) {
      syncingSpeed = true;
      try {
        // 1. Sync native speed <select> dropdown (Books 2 & 3)
        const nativeSel = getNativeSpeedSelect();
        if (nativeSel) {
          const match = Array.from(nativeSel.options).find(o => Math.abs(parseFloat(o.value) - prefs.speed) < 0.02);
          if (match && nativeSel.value !== match.value) {
            nativeSel.value = match.value;
            nativeSel.dispatchEvent(new Event("change", { bubbles: true }));
          }
        }
        // 2. Sync native speed buttons (Books 1, 4, 5, 6, 7)
        const nativeBtns = getNativeSpeedButtons();
        if (nativeBtns.length) {
          const targetBtn = nativeBtns.find(b => {
            const v = parseFloat(b.dataset.rate !== undefined ? b.dataset.rate : b.dataset.speed);
            return Math.abs(v - prefs.speed) < 0.02;
          });
          if (targetBtn && !targetBtn.classList.contains("active")) {
            targetBtn.click();
          }
        }
        // 3. Sync Book 8's cycle button (#btnSpeed)
        const cycleBtn = document.getElementById("btnSpeed");
        if (cycleBtn) {
          for (let tries = 0; tries < SPEEDS.length; tries++) {
            const curVal = parseFloat((cycleBtn.textContent || "").replace(/[^\d.]/g, ""));
            if (!isNaN(curVal) && Math.abs(curVal - prefs.speed) < 0.02) break;
            cycleBtn.click();
          }
        }
      } finally {
        syncingSpeed = false;
      }
    }
    speedBtn.textContent = (prefs.speed === 1 ? "1×" : prefs.speed + "×");
    speedBtn.classList.toggle("speed-mod", prefs.speed !== 1);
    if (!quiet) showToast("Narration Speed: " + speedBtn.textContent);
  }

  // Listen to user changes on native speed controls so the floating pill stays synced
  const nativeSpeedSel = getNativeSpeedSelect();
  if (nativeSpeedSel) {
    nativeSpeedSel.addEventListener("change", () => {
      if (syncingSpeed) return;
      const v = parseFloat(nativeSpeedSel.value);
      if (SPEEDS.includes(v)) applySpeed(v, true);
    });
  }
  getNativeSpeedButtons().forEach(btn => {
    btn.addEventListener("click", () => {
      if (syncingSpeed) return;
      const v = parseFloat(btn.dataset.rate !== undefined ? btn.dataset.rate : btn.dataset.speed);
      if (SPEEDS.includes(v)) applySpeed(v, true);
    });
  });
  const nativeCycleBtn = document.getElementById("btnSpeed");
  if (nativeCycleBtn) {
    nativeCycleBtn.addEventListener("click", () => {
      if (syncingSpeed) return;
      setTimeout(() => {
        const v = parseFloat((nativeCycleBtn.textContent || "").replace(/[^\d.]/g, ""));
        if (SPEEDS.includes(v)) applySpeed(v, true);
      }, 0);
    });
  }

  speedBtn.addEventListener("click", () => {
    const idx = SPEEDS.indexOf(prefs.speed);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    applySpeed(next, false);
  });

  // Re-enforce persisted speed whenever audio starts or loads a new page clip
  const audioEl = getAudioEl();
  if (audioEl) {
    ["loadedmetadata", "play"].forEach(evt => {
      audioEl.addEventListener(evt, () => {
        if (Math.abs(audioEl.playbackRate - prefs.speed) > 0.01) {
          try { audioEl.playbackRate = prefs.speed; } catch (e) {}
        }
      });
    });
  }
  applySpeed(prefs.speed, true);

  // 3. Bedtime Auto-Turn Pill (synced with native Auto button so it never double-turns)
  const autoPill = document.createElement("button");
  autoPill.type = "button";
  autoPill.className = "ra-fab-pill";
  autoPill.title = "Auto-Turn pages when narration finishes (Bedtime Mode)";
  bar.appendChild(autoPill);

  function isNativeAutoActive() {
    const nb = getNativeAutoBtn();
    if (!nb) return prefs.autoTurn;
    if (nb.classList.contains("active")) return true;
    if (/auto:\s*on/i.test(nb.textContent || "")) return true;
    return false;
  }

  function renderAutoPill(isOn) {
    autoPill.classList.toggle("is-on", isOn);
    autoPill.innerHTML = isOn ? "&#9197; Auto" : "&#9208; Manual";
    autoPill.setAttribute("aria-pressed", String(isOn));
  }

  let syncingAuto = false;
  function setAutoTurn(desired, quiet) {
    prefs.autoTurn = !!desired;
    savePrefs(prefs);
    const nb = getNativeAutoBtn();
    if (nb) {
      const currentlyOn = isNativeAutoActive();
      if (currentlyOn !== prefs.autoTurn) {
        syncingAuto = true;
        try { nb.click(); } catch (e) {}
        syncingAuto = false;
      }
    }
    renderAutoPill(prefs.autoTurn);
    if (!quiet) showToast(prefs.autoTurn ? "Auto-Turn ON — flips when clip ends" : "Auto-Turn OFF — manual page turns");
  }

  autoPill.addEventListener("click", () => {
    setAutoTurn(!prefs.autoTurn, false);
  });

  // Keep our pill in sync if user taps the book's built-in Auto button
  const nativeAuto = getNativeAutoBtn();
  if (nativeAuto) {
    nativeAuto.addEventListener("click", () => {
      if (syncingAuto) return;
      setTimeout(() => {
        const nowOn = isNativeAutoActive();
        prefs.autoTurn = nowOn;
        savePrefs(prefs);
        renderAutoPill(nowOn);
      }, 20);
    });
  } else if (audioEl) {
    // Fallback auto-turn only if a book has NO native Auto button
    audioEl.addEventListener("ended", () => {
      if (!prefs.autoTurn) return;
      const { next } = findNavButtons();
      if (next && !next.disabled) next.click();
    });
  }
  renderAutoPill(prefs.autoTurn);

  // 4. Bedtime Sleep Timer (Off -> 5m -> 10m -> 15m -> Off)
  let sleepIdx = 0;
  let sleepEndAt = 0;
  let sleepTick = null;

  const sleepBtn = document.createElement("button");
  sleepBtn.type = "button";
  sleepBtn.className = "ra-fab-pill";
  sleepBtn.title = "Bedtime Sleep Timer — pauses audio gently when time is up";
  sleepBtn.innerHTML = "&#127769; Sleep";
  bar.appendChild(sleepBtn);
  document.body.appendChild(bar);

  function updateSleepBtn() {
    if (!sleepEndAt) {
      sleepBtn.classList.remove("sleep-on");
      sleepBtn.innerHTML = "&#127769; Sleep";
      return;
    }
    const rem = Math.max(0, Math.ceil((sleepEndAt - Date.now()) / 1000));
    const m = Math.floor(rem / 60);
    const s = rem % 60;
    sleepBtn.classList.add("sleep-on");
    sleepBtn.innerHTML = `&#127769; ${m}:${String(s).padStart(2, "0")}`;
  }

  function fadeAndPauseAudio() {
    const aud = getAudioEl();
    if (!aud || aud.paused) return;
    const origVol = aud.volume;
    let step = 0;
    const iv = setInterval(() => {
      step++;
      aud.volume = Math.max(0, origVol * (1 - step / 15));
      if (step >= 15) {
        clearInterval(iv);
        try { aud.pause(); } catch (e) {}
        aud.volume = origVol;
      }
    }, 120);
  }

  sleepBtn.addEventListener("click", () => {
    sleepIdx = (sleepIdx + 1) % SLEEP_MODES.length;
    if (sleepTick) { clearInterval(sleepTick); sleepTick = null; }
    const mins = SLEEP_MODES[sleepIdx];
    if (!mins) {
      sleepEndAt = 0;
      updateSleepBtn();
      showToast("Sleep Timer OFF");
      return;
    }
    sleepEndAt = Date.now() + mins * 60 * 1000;
    updateSleepBtn();
    showToast(`Bedtime Sleep Timer: ${mins} min`);
    sleepTick = setInterval(() => {
      if (Date.now() >= sleepEndAt) {
        clearInterval(sleepTick);
        sleepTick = null;
        sleepEndAt = 0;
        sleepIdx = 0;
        updateSleepBtn();
        fadeAndPauseAudio();
        showToast("Goodnight! Audio faded out.");
      } else {
        updateSleepBtn();
      }
    }, 1000);
  });

  // ---- Exact-Page Bookmarking synced to Shelf profile + Next-Page Preload ----
  function saveBookmark(pageNum) {
    if (!Number.isInteger(pageNum) || pageNum < 1) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const st = raw ? JSON.parse(raw) : { profile: "Finn", profiles: {} };
      const profName = st.profile || "Finn";
      if (!st.profiles) st.profiles = {};
      if (!st.profiles[profName]) st.profiles[profName] = { lastOpened: bookId, finished: [], quizBest: 0 };
      const p = st.profiles[profName];
      p.lastOpened = bookId;
      if (!p.bookmarks || typeof p.bookmarks !== "object") p.bookmarks = {};
      p.bookmarks[bookId] = { page: pageNum, updatedAt: Date.now() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (e) {}
  }

  const preloaded = new Set();
  function preloadNext(curPage) {
    if (!curPage) return;
    const total = getTotalPages();
    const nextIdx = curPage + 1;
    if (nextIdx > total || preloaded.has(nextIdx)) return;
    const fileIdx = (bookNum === 4 || bookNum === 6)
      ? (nextIdx * 2 - 1)
      : (bookNum === 8 && nextIdx >= 42)
        ? (nextIdx + 1)
        : nextIdx;
    const pad = String(fileIdx).padStart(3, "0");
    const url = `books/book-${String(bookNum).padStart(2, "0")}/pages/img-${pad}.jpg`;
    preloaded.add(nextIdx);
    const im = new Image();
    im.src = url;
  }

  let lastSavedPage = 0;
  function syncPage() {
    const pg = detectCurrentPage();
    if (pg && pg !== lastSavedPage) {
      lastSavedPage = pg;
      saveBookmark(pg);
      preloadNext(pg);
      updateScrubberUI(pg);
    }
  }

  function applyHashJump() {
    const m = location.hash.match(/page=(\d+)/i);
    if (!m) return;
    const target = parseInt(m[1], 10);
    if (!target || target <= 1) return;
    setTimeout(() => jumpToPage(target), 120);
  }

  // ---- Touch Swipe-to-Turn (iPhone & iPad friendly) ----
  let touchX = 0;
  let touchY = 0;
  let touchMulti = false;
  document.addEventListener("touchstart", (ev) => {
    if (ev.touches.length > 1) { touchMulti = true; return; }
    touchMulti = false;
    touchX = ev.touches[0].clientX;
    touchY = ev.touches[0].clientY;
  }, { passive: true });

  document.addEventListener("touchend", (ev) => {
    if (touchMulti || !ev.changedTouches.length) return;
    const tgt = ev.target;
    if (tgt && tgt.closest && tgt.closest("button, a, input, select, textarea, audio, .thumb-strip, .toc, .ra-fab-bar, .ra-scrub-pop")) return;
    const dx = ev.changedTouches[0].clientX - touchX;
    const dy = ev.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) < 58 || Math.abs(dx) < Math.abs(dy) * 1.45) return;
    const { prev, next } = findNavButtons();
    if (dx < 0 && next && !next.disabled) next.click();
    else if (dx > 0 && prev && !prev.disabled) prev.click();
  }, { passive: true });

  const obs = new MutationObserver(() => syncPage());
  obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["src"] });
  window.addEventListener("load", () => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
    }
    // Sync native Auto button with saved preference after book scripts initialize
    setTimeout(() => {
      setAutoTurn(prefs.autoTurn, true);
      applySpeed(prefs.speed, true);
    }, 180);
    applyHashJump();
    setTimeout(syncPage, 250);
  });
})();
