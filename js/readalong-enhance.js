(function() {
  "use strict";

  const STORAGE_KEY = "nevilleShelfStateV3";
  const mBook = location.pathname.match(/book-0?(\d+)-readalong\.html/i);
  if (!mBook) return;
  const bookNum = parseInt(mBook[1], 10);
  const bookId = "b" + bookNum;

  // Inject compact floating toolbar styles for Shelf back-link + Bedtime Sleep Timer
  const style = document.createElement("style");
  style.textContent = `
    .ra-fab-bar {
      position: fixed;
      bottom: max(10px, env(safe-area-inset-bottom));
      right: max(10px, env(safe-area-inset-right));
      z-index: 9999;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      pointer-events: none;
    }
    .ra-fab-pill {
      pointer-events: auto;
      appearance: none;
      text-decoration: none;
      cursor: pointer;
      padding: 5px 10px;
      border-radius: 999px;
      border: 1px solid rgba(72, 229, 247, 0.45);
      background: rgba(11, 16, 36, 0.86);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      color: #e2f6ff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 11px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);
      touch-action: manipulation;
    }
    .ra-fab-pill.sleep-on {
      border-color: rgba(255, 209, 102, 0.72);
      color: #fff3c4;
      box-shadow: 0 0 14px rgba(255, 209, 102, 0.30);
    }
    @media (max-width: 560px) {
      .ra-fab-pill { font-size: 10px; padding: 4px 8px; }
    }
  `;
  document.head.appendChild(style);

  // Build floating controls bar (Back to Shelf if book lacks one + Bedtime Sleep Timer)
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

  // Bedtime Sleep Timer (Off -> 5m -> 10m -> 15m -> Off)
  const SLEEP_MODES = [0, 5, 10, 15];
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

  function getAudioEl() {
    return document.querySelector("audio");
  }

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
      return;
    }
    sleepEndAt = Date.now() + mins * 60 * 1000;
    updateSleepBtn();
    sleepTick = setInterval(() => {
      if (Date.now() >= sleepEndAt) {
        clearInterval(sleepTick);
        sleepTick = null;
        sleepEndAt = 0;
        sleepIdx = 0;
        updateSleepBtn();
        fadeAndPauseAudio();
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

  function detectCurrentPage() {
    // 1. Try explicit img src filename (books/book-0N/pages/p027.jpg or similar)
    const img = document.getElementById("pageImg") || document.querySelector(".page-img, .comic-img, main img, #stage img");
    // 2. Try page counter text ("Page 12 / 56", "12 / 56", "p. 12")
    const counter = document.getElementById("pagePill")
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
      || document.getElementById("prevArrow")
      || document.querySelector("button[onclick*='prev'], button[aria-label*='Prev' i], button[title*='Prev' i]");
    const next = document.getElementById("nextBtn")
      || document.getElementById("btnNext")
      || document.getElementById("nextArrow")
      || document.querySelector("button[onclick*='next'], button[aria-label*='Next' i], button[title*='Next' i]");
    return { prev, next };
  }

  // Background next-page image preloader
  const preloaded = new Set();
  function preloadNext(curPage) {
    if (!curPage) return;
    const nextIdx = curPage + 1;
    if (preloaded.has(nextIdx)) return;
    const pad = String(nextIdx).padStart(3, "0");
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
    }
  }

  // Resume #page=N if launched from "Continue: Book N · p. X"
  function applyHashJump() {
    const m = location.hash.match(/page=(\d+)/i);
    if (!m) return;
    const target = parseInt(m[1], 10);
    if (!target || target <= 1) return;
    const idx = target - 1;
    setTimeout(() => {
      if (typeof window.__raJumpTo === "function") {
        window.__raJumpTo(idx);
        syncPage();
        return;
      }
      // Fallback: step via next button if needed
      const { next } = findNavButtons();
      if (next && target > 1 && target <= 100) {
        let tries = 0;
        const cur = detectCurrentPage();
        const steps = Math.max(0, target - cur);
        while (tries++ < steps) next.click();
        syncPage();
      }
    }, 120);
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
    if (tgt && tgt.closest && tgt.closest("button, a, input, select, textarea, audio, .thumb-strip, .toc")) return;
    const dx = ev.changedTouches[0].clientX - touchX;
    const dy = ev.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) < 58 || Math.abs(dx) < Math.abs(dy) * 1.45) return;
    const { prev, next } = findNavButtons();
    if (dx < 0 && next && !next.disabled) next.click();
    else if (dx > 0 && prev && !prev.disabled) prev.click();
  }, { passive: true });

  // Observe page updates cleanly
  const obs = new MutationObserver(() => syncPage());
  obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["src"] });
  window.addEventListener("load", () => {
    applyHashJump();
    setTimeout(syncPage, 250);
  });
})();
