(function() {
  "use strict";

  const ShelfAudio = window.ShelfAudio;
  let CHAR_DATA = {};
  let activeCharId = null;
  const profileRenderHooks = [];

  const charsReady = fetch("./data/characters.json")
    .then(res => { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
    .then(data => { CHAR_DATA = data || {}; return CHAR_DATA; })
    .catch(() => CHAR_DATA);

  const FALLBACK_BOOKS = [{"id": "b1", "num": "Book 1", "title": "Neville Longbottom Goes to Walmart", "subtitle": "Aisle Infinity Behind the Tinned Beans", "pages": 81, "status": "full", "voicing": "81 / 81 voiced", "shelf": 1, "cast": "Neville Longbottom, Poorva, Taco, Duncan, Finn, Trevor, Chief, Dog Man, Megatron, The Basilisk, Evil Chicken", "themeColor": "#1b3b5c", "accent": "#38dcf0", "emblem": "🌀", "audioFile": "book-01-readalong.html", "pdfFile": "https://drive.google.com/file/d/1KvUa15nl6CeY7DpInrvpnZZaX-SMuRre/view?usp=drivesdk", "notes": "Neville Longbottom sole lead. Fluorescent Walmart aisles open into a secret portal storeroom linking Hogwarts, Lockwood Glen, Cybertron, Chicken Palace, and Frogonia—with Chief and Dog Man jumping in against Megatron and The Basilisk."}, {"id": "b2", "num": "Book 2", "title": "Aisle Zero: Do Not Scan the Frog", "subtitle": "Deeper Into the Vault", "pages": 54, "status": "full", "voicing": "54 / 54 voiced", "shelf": 1, "cast": "Neville Longbottom, Poorva, Taco, Duncan, Finn, Trevor, Chief, Dog Man, Petey the Cat, Draco Malfoy, Evil Chicken", "themeColor": "#232e4a", "accent": "#f0c36d", "emblem": "🔒", "audioFile": "book-02-readalong.html", "pdfFile": "https://drive.google.com/file/d/1zj6JZ7oV-SemG-iCVp11uKZsz_YHth15/view?usp=drivesdk", "notes": "Fully voiced edition deeper inside Aisle Zero with Chief, Dog Man, and Draco Malfoy—while sarcastic orange-cat mastermind Petey the Cat springs over-engineered cardboard and gadget traps to beat them to the vault (offended whenever Ken Bramble steals his spotlight)."}, {"id": "b2b", "num": "Book 2B", "title": "Mirror Aisle", "subtitle": "The Inverted Checkout", "pages": 52, "status": "queued", "voicing": "Coming Soon / Queued", "shelf": 1, "cast": "Neville Longbottom, Trevor, Duncan, Finn, Professor Poopypants, Dolores Umbridge, Bellatrix Lestrange, Mirror Variants", "themeColor": "#351b2a", "accent": "#e05b72", "emblem": "🪞", "audioFile": "", "pdfFile": "", "notes": "Inverted emerald-and-crimson side volume queued for illustration & Read-Along voicing—featuring Professor Poopypants (trying to rename every aisle and raging whenever Finn giggles) alongside Dolores Umbridge and Bellatrix Lestrange."}, {"id": "b3", "num": "Book 3", "title": "The Great Bramble Heist", "subtitle": "The Mastermind Reveal", "pages": 58, "status": "full", "voicing": "58 / 58 voiced", "shelf": 1, "cast": "Neville Longbottom, Ken Bramble, Walter Finch, Finn, Duncan, Hornet, Hollow Knight & Silksong Allies, Dr. Dubious, Vex (silent cameo)", "themeColor": "#1e3a32", "accent": "#5eead4", "emblem": "∞", "audioFile": "book-03-readalong.html", "pdfFile": "https://drive.google.com/file/d/1OJHMi8HEb5UQadxRipt_d7JSYu64nTs1/view?usp=drivesdk", "notes": "Ken Bramble rolls in on a squeaky trolley to crack Vault Zero while his hedge-measuring feud with Walter Finch blows wide open, aided by Hornet and Hollow Knight & Silksong allies, chaotic-neutral mad scientist Dr. Dubious (who looks suspiciously like Matt in disguise), and one silent chime from Vex (strictly separate from Poorva)."}, {"id": "b4", "num": "Book 4", "title": "The Great Hedge War of Liberty Downs", "subtitle": "Ken Bramble vs. Walter Finch", "pages": 50, "status": "full", "voicing": "50 / 50 voiced", "shelf": 2, "cast": "Neville Longbottom, Ken Bramble, Walter Finch, Voldemort, Nagini, Duncan, Finn, Evil Chicken", "themeColor": "#142642", "accent": "#f0c36d", "coverImg": "", "emblem": "✂", "audioFile": "book-04-readalong.html", "pdfFile": "https://drive.google.com/file/d/1yw5l3M1j3G_QzzGZZNZVZVYKYXAsAKFv/view?usp=drivesdk", "notes": "50 full-color comic pages fully voiced (50 / 50), pitting Ken Bramble against his hedge-measuring rival Walter Finch as Voldemort (with nervous Nagini), Duncan, Finn, and Evil Chicken crash Liberty Downs."}, {"id": "b5", "num": "Book 5", "title": "The Department of Unreturned Trolleys", "subtitle": "Bureaucracy Unleashed", "pages": 54, "status": "full", "voicing": "54 / 54 voiced", "shelf": 2, "cast": "Neville Longbottom, Ken Bramble, Walter Finch, Dolores Umbridge, Voldemort, Nagini, Duncan, Finn, Evil Chicks", "themeColor": "#3b1c20", "accent": "#f59e0b", "emblem": "🛒", "audioFile": "book-05-readalong.html", "pdfFile": "https://drive.google.com/file/d/1K413s2aG0cdh0VE4NU9sWGT0wroderoy/view?usp=drivesdk", "notes": "Fully voiced! A scorched crimson summons drags Ken Bramble and Walter Finch onto the same Tuesday committee desk—straight into Dolores Umbridge's ruthless Self-Checkout Tribunal."}, {"id": "b6", "num": "Book 6", "title": "Trouble Under the Awning", "subtitle": "The Hedge-Measuring Truce", "pages": 52, "status": "full", "voicing": "52 / 52 voiced", "shelf": 2, "cast": "Neville Longbottom, Poorva, Duncan, Finn, Chief, Dog Man, Petey the Cat, Ken Bramble, Walter Finch, Voldemort, Nagini", "themeColor": "#1f2b4d", "accent": "#a78bfa", "emblem": "☁", "audioFile": "book-06-readalong.html", "pdfFile": "https://drive.google.com/file/d/1q9t8Anr_mRbx6oMEXQ40GsSa9yqfKsI9/view?usp=drivesdk", "notes": "Neville, Poorva, the boys, Chief, Dog Man, Ken, and Walter cram beneath the legendary awning—while sarcastic orange-cat mastermind Petey the Cat builds over-engineered cardboard traps to beat them to the prize and fumes whenever Voldemort or Ken Bramble steals his spotlight."}, {"id": "b7", "num": "Book 7", "title": "No Refunds at Liberty Downs", "subtitle": "The Grand Finale", "pages": 56, "status": "full", "voicing": "56 / 56 voiced", "shelf": 2, "cast": "Neville Longbottom, Poorva, Taco, Duncan, Finn, Trevor, Chief, Dog Man, Petey the Cat, Ken Bramble, Walter Finch, Voldemort, Nagini, Vex (silent cameo)", "themeColor": "#2c2214", "accent": "#fbbf24", "emblem": "🧾", "audioFile": "book-07-readalong.html", "pdfFile": "https://drive.google.com/file/d/1_4iJ6K8JfmoISCG4AD1JmoaicroF4iwy/view?usp=drivesdk", "notes": "Every punch card, hedge citation, Petey the Cat cardboard trap, and brass key collides at once as Chief and Dog Man charge into Liberty Downs, with one silent chime from Vex."}, {"id": "b8", "num": "Book 8", "title": "The Architect of Every Shelf", "subtitle": "Bonus Epilogue Volume", "pages": 55, "status": "full", "voicing": "55 / 55 voiced", "shelf": 2, "cast": "Neville Longbottom, Poorva, Duncan, Finn, Chief, Dog Man, Ken Bramble, Walter Finch, Dr. Dubious", "themeColor": "#152936", "accent": "#38dcf0", "emblem": "📚", "audioFile": "book-08-readalong.html", "pdfFile": "https://drive.google.com/file/d/1dL7m4oVxFyeblo4psn_W7RyoiMiuk92l/view?usp=drivesdk", "notes": "Fully voiced 55-page epilogue exploring the hidden blueprint behind every shelf, aisle, and universe—with Chief, Dog Man, and Dr. Dubious joining the full-color finale."}];
  const STORAGE_KEY = "nevilleShelfStateV3";
  const PROFILES = ["Finn", "Duncan", "Poorva", "Matt"];
  const BOOK_ORDER = ["b1","b2","b3","b4","b5","b6","b7","b8"];

  const MUSIC_MODES = ["mysterious", "epic", "xmas", "doog", "silent"];
  function loadState() {
    const def = {
      profile: "Finn",
      tvMode: false,
      musicMode: "mysterious",
      vaultUnlocked: false,
      ideas: [],
      profiles: {
        "Finn": { lastOpened: "", finished: [], quizBest: 0 },
        "Duncan": { lastOpened: "", finished: [], quizBest: 0 },
        "Poorva": { lastOpened: "", finished: [], quizBest: 0 },
        "Matt": { lastOpened: "", finished: [], quizBest: 0 }
      }
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return def;
      const out = {
        profile: PROFILES.includes(parsed.profile) ? parsed.profile : "Finn",
        tvMode: Boolean(parsed.tvMode),
        musicMode: MUSIC_MODES.includes(parsed.musicMode) ? parsed.musicMode : (parsed.muted ? "silent" : "mysterious"),
        vaultUnlocked: Boolean(parsed.vaultUnlocked),
        ideas: Array.isArray(parsed.ideas) ? parsed.ideas : [],
        profiles: {}
      };
      PROFILES.forEach(p => {
        const src = (parsed.profiles && parsed.profiles[p]) || {};
        out.profiles[p] = {
          lastOpened: typeof src.lastOpened === "string" ? src.lastOpened : "",
          finished: Array.isArray(src.finished) ? src.finished.filter(x => BOOK_ORDER.includes(x)) : [],
          quizBest: typeof src.quizBest === "number" ? src.quizBest : 0,
          relics: Array.isArray(src.relics) ? src.relics : [],
          missionIdx: typeof src.missionIdx === "number" ? src.missionIdx : 0,
          missionsDone: Array.isArray(src.missionsDone) ? src.missionsDone : [],
          metChars: Array.isArray(src.metChars) ? src.metChars : [],
          duelBest: typeof src.duelBest === "number" ? src.duelBest : 0,
          bookmarks: (src.bookmarks && typeof src.bookmarks === "object") ? src.bookmarks : {}
        };
      });
      return out;
    } catch (e) {
      return def;
    }
  }

  let state = loadState();
  let booksById = Object.fromEntries(FALLBACK_BOOKS.map(b => [b.id, b]));
  let currentBookId = null;
  let tvFocusIdx = 0;
  let vaultStep = 0; // 0 -> trevor (1) -> chicken (2) -> b8 (unlocked!)
  let toastTimer = null;

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  // DOM refs
  const moteLayer = document.getElementById("moteLayer");
  const confettiLayer = document.getElementById("confettiLayer");
  const profileBar = document.getElementById("profileBar");
  const tvBtn = document.getElementById("tvBtn");
  const musicBar = document.getElementById("musicBar");
  const cabinetStage = document.getElementById("cabinetStage");
  const continueBtn = document.getElementById("continueBtn");
  const progressPill = document.getElementById("progressPill");
  const achPill = document.getElementById("achPill");
  const storyReqBtn = document.getElementById("storyReqBtn");
  const vaultKeyBtn = document.getElementById("vaultKeyBtn");
  const sourceNote = document.getElementById("sourceNote");
  const toastEl = document.getElementById("toast");

  const modalBg = document.getElementById("modalBg");
  const mVol = document.getElementById("mVol");
  const mTitle = document.getElementById("mTitle");
  const mBadges = document.getElementById("mBadges");
  const mBlurb = document.getElementById("mBlurb");
  const mAudioLink = document.getElementById("mAudioLink");
  const mPdfLink = document.getElementById("mPdfLink");
  const mFinishBtn = document.getElementById("mFinishBtn");
  const mOfflineBtn = document.getElementById("mOfflineBtn");
  const mOfflineProg = document.getElementById("mOfflineProg");
  const mOfflineFill = document.getElementById("mOfflineFill");
  const mVaultBtn = document.getElementById("mVaultBtn");
  const closeModal = document.getElementById("closeModal");

  const charBg = document.getElementById("charBg");
  const cIcon = document.getElementById("cIcon");
  const cRole = document.getElementById("cRole");
  const cName = document.getElementById("cName");
  const cBlurb = document.getElementById("cBlurb");
  const cSayHiBtn = document.getElementById("cSayHiBtn");
  const closeChar = document.getElementById("closeChar");

  const vaultBg = document.getElementById("vaultBg");
  const closeVault = document.getElementById("closeVault");
  const lightningFlash = document.getElementById("lightningFlash");
  const trophyBtn = document.getElementById("trophyBtn");
  const mTrophyBtn = document.getElementById("mTrophyBtn");
  const trophyBg = document.getElementById("trophyBg");
  const tTitle = document.getElementById("tTitle");
  const closeTrophy = document.getElementById("closeTrophy");
  const closeTrophy2 = document.getElementById("closeTrophy2");
  const printTrophyBtn = document.getElementById("printTrophyBtn");
  const tabLoreBtn = document.getElementById("tabLoreBtn");
  const tabQuizBtn = document.getElementById("tabQuizBtn");
  const vaultLoreView = document.getElementById("vaultLoreView");
  const vaultQuizView = document.getElementById("vaultQuizView");
  const tabTimelineBtn = document.getElementById("tabTimelineBtn");
  const vaultTimelineView = document.getElementById("vaultTimelineView");
  const tabSynthBtn = document.getElementById("tabSynthBtn");
  const vaultSynthView = document.getElementById("vaultSynthView");

  // Drifting dust motes
  function spawnMotes() {
    if (!moteLayer) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 24; i++) {
      const m = document.createElement("span");
      m.className = "mote " + (i % 2 === 0 ? "gold" : "cyan");
      const size = 2 + (i % 4) * 1.1;
      m.style.width = size + "px";
      m.style.height = size + "px";
      m.style.left = ((i * 37) % 100) + "%";
      m.style.top = (18 + ((i * 29) % 78)) + "%";
      m.style.setProperty("--dur", (11 + (i % 7) * 2.2) + "s");
      m.style.setProperty("--delay", (-1 * (i * 1.7)) + "s");
      m.style.setProperty("--drift", ((i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 12)) + "px");
      frag.appendChild(m);
    }
    moteLayer.appendChild(frag);
  }
  spawnMotes();

  function showToast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), ms || 2600);
  }

  function fireConfetti() {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const colors = ["#f7d88f", "#48e5f7", "#4ade80", "#d8b4fe", "#fbbf24"];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 42; i++) {
      const c = document.createElement("span");
      c.className = "confetti";
      c.style.left = (Math.random() * 100) + "%";
      c.style.top = "-14px";
      c.style.background = colors[i % colors.length];
      c.style.animationDelay = (Math.random() * 0.45) + "s";
      c.style.setProperty("--dx", (Math.random() * 140 - 70) + "px");
      frag.appendChild(c);
    }
    confettiLayer.appendChild(frag);
    setTimeout(() => { confettiLayer.innerHTML = ""; }, 3100);
  }


  ShelfAudio.init({
    getState: () => state,
    saveState,
    updateMusicUI: () => { if (typeof updateMusicUI === "function") updateMusicUI(); },
    getLightningFlash: () => lightningFlash,
    getMusicBar: () => musicBar,
  });

  // ---- Subtle 3D Diorama Parallax Tilt (desktop cursor + iPad deviceorientation) ----
  const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!prefersReducedMotion && cabinetStage) {
    let px = 0, py = 0, rafPending = false;
    function applyParallax() {
      rafPending = false;
      const rx = (py * -1.8).toFixed(2);
      const ry = (px * 1.8).toFixed(2);
      cabinetStage.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
      if (moteLayer) {
        moteLayer.style.transform = `translate3d(${(px * -12).toFixed(1)}px, ${(py * -9).toFixed(1)}px, 0)`;
      }
    }
    window.addEventListener("pointermove", (ev) => {
      if (ev.pointerType === "touch") return;
      px = Math.max(-1, Math.min(1, (ev.clientX / (window.innerWidth || 1)) * 2 - 1));
      py = Math.max(-1, Math.min(1, (ev.clientY / (window.innerHeight || 1)) * 2 - 1));
      if (!rafPending) { rafPending = true; requestAnimationFrame(applyParallax); }
    }, { passive: true });
    window.addEventListener("deviceorientation", (ev) => {
      if (ev.gamma == null || ev.beta == null) return;
      px = Math.max(-1, Math.min(1, ev.gamma / 22));
      py = Math.max(-1, Math.min(1, (ev.beta - 35) / 22));
      if (!rafPending) { rafPending = true; requestAnimationFrame(applyParallax); }
    }, { passive: true });
  }

  // ---- One-Time "Discover Me" Sparkle Wave across top-shelf figures ----
  if (!prefersReducedMotion && cabinetStage) {
    try {
      const SPARKLE_KEY = "nevilleSparkleSeenV1";
      if (!localStorage.getItem(SPARKLE_KEY)) {
        const waveIds = ["trevor", "neville", "poorva", "duncan", "finn"];
        setTimeout(() => {
          waveIds.forEach((cid, idx) => {
            const el = cabinetStage.querySelector(`.egg-hotspot[data-char-id="${cid}"]`);
            if (!el) return;
            setTimeout(() => {
              el.classList.add("sparkle-wave");
              setTimeout(() => el.classList.remove("sparkle-wave"), 1550);
            }, idx * 420);
          });
        }, 700);
        localStorage.setItem(SPARKLE_KEY, "1");
      }
    } catch (e) {}
  }

  function updateMusicUI() {
    if (!musicBar) return;
    musicBar.querySelectorAll(".m-seg").forEach(btn => {
      const on = btn.dataset.music === state.musicMode;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }


  document.addEventListener("touchstart", ShelfAudio.armFirstGesture, { once: true, passive: true });
  document.addEventListener("pointerdown", ShelfAudio.armFirstGesture, { once: true, passive: true });
  document.addEventListener("click", ShelfAudio.armFirstGesture, { once: true, passive: true });
  document.addEventListener("keydown", ShelfAudio.armFirstGesture, { once: true, passive: true });

  if (musicBar) {
    musicBar.querySelectorAll("button.m-seg").forEach(btn => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const mode = btn.dataset.music;
        ShelfAudio.enablePlaybackSession();
        ShelfAudio.applyMusicMode(mode, true);
        const labels = {
          mysterious: "Music: Mysterious Library",
          epic: "Music: Upbeat Epic",
          xmas: "Music: Cozy Xmas",
          doog: "doog doog doog!",
          silent: "Music: Silent"
        };
        showToast(labels[mode] || mode);
      });
    });
  }
  ["freeCakeLink", "customerLink"].forEach(id => {
    const link = document.getElementById(id);
    if (!link) return;
    link.addEventListener("click", (ev) => {
      ev.stopPropagation();
      ShelfAudio.pauseMusicSessionOnly();
    });
  });

  // ---- Profiles / Family TV / Progress ----
  function getProfileData() {
    return state.profiles[state.profile] || (state.profiles[state.profile] = { lastOpened: "", finished: [] });
  }
  function getAchievement(count, finished) {
    if (count >= 8) return "&#128081; Master of Every Shelf — All 8!";
    if (count >= 4) return "&#11088; Halfway Hero (" + count + "/8)";
    if (finished.includes("b2")) return "&#128275; Aisle Zero Unlocked";
    return "";
  }
  function renderProfileUI() {
    document.body.classList.toggle("mode-tv", state.tvMode);
    if (tvBtn) {
      tvBtn.classList.toggle("active", state.tvMode);
      tvBtn.setAttribute("aria-pressed", state.tvMode ? "true" : "false");
    }
    profileBar.querySelectorAll(".seg-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.profile === state.profile);
    });
    const p = getProfileData();
    const count = p.finished.length;
    progressPill.textContent = state.profile + ": " + count + " / 8 Finished";
    const segBar = document.getElementById("progressSegments");
    if (segBar) {
      segBar.querySelectorAll(".seg-block").forEach((el, idx) => {
        el.classList.toggle("filled", idx < count);
      });
    }
    const ach = getAchievement(count, p.finished);
    if (ach) { achPill.innerHTML = ach; achPill.style.display = "inline-flex"; }
    else achPill.style.display = "none";

    if (p.lastOpened && booksById[p.lastOpened]) {
      const bm = p.bookmarks && p.bookmarks[p.lastOpened];
      const pgLabel = bm && bm.page > 1 ? " · p." + bm.page : "";
      continueBtn.textContent = "Continue: " + booksById[p.lastOpened].num + pgLabel;
      continueBtn.style.display = "inline-flex";
    } else continueBtn.style.display = "none";

    vaultKeyBtn.classList.toggle("unlocked", state.vaultUnlocked);
    if (trophyBtn) trophyBtn.classList.toggle("unlocked", count >= 8);
    profileRenderHooks.forEach(fn => { try { fn(); } catch (e) {} });
  }

  profileBar.querySelectorAll(".seg-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.profile = btn.dataset.profile;
      saveState();
      renderProfileUI();
      showToast("Switched to " + state.profile);
      updateTvFocus();
    });
  });
  if (tvBtn) {
    tvBtn.addEventListener("click", () => {
      state.tvMode = !state.tvMode;
      saveState();
      renderProfileUI();
      updateTvFocus();
      showToast(state.tvMode ? "Family TV mode ON" : "Family TV mode OFF");
    });
  }
  continueBtn.addEventListener("click", () => {
    const p = getProfileData();
    if (p.lastOpened && booksById[p.lastOpened]) openChoiceModal(p.lastOpened);
  });

  // ---- Book Choice Modal ----
  function openChoiceModal(bookId) {
    const b = booksById[bookId];
    if (!b) return;
    currentBookId = bookId;
    const p = getProfileData();
    const isLast = p.lastOpened === bookId;
    const isDone = p.finished.includes(bookId);

    // Secret 3-tap unlock: Trevor -> Evil Chicken -> Book 8
    if (bookId === "b8" && vaultStep === 2 && !state.vaultUnlocked) {
      state.vaultUnlocked = true;
      vaultStep = 0;
      saveState();
      ShelfAudio.playSfx("vault");
      fireConfetti();
      showToast("Secret Vault of Aisle ∞ Unlocked!", 3600);
      renderProfileUI();
    }

    mVol.textContent = b.num + (b.subtitle ? " • " + b.subtitle : "");
    mTitle.textContent = b.title;
    const statusCls = b.status === "full" ? "mb-full" : "mb-partial";
    const isSavedOffline = isBookSavedOffline(bookId);
    let badgesHtml = `<span class="m-badge ${statusCls}">${b.voicing}</span><span class="m-badge mb-pages">${b.pages} pp.</span>`;
    if (isLast) badgesHtml += `<span class="m-badge mb-last">Last Opened</span>`;
    if (isDone) badgesHtml += `<span class="m-badge mb-done">&#10003; Finished</span>`;
    if (isSavedOffline) badgesHtml += `<span class="m-badge mb-offline">&#9992; Offline Ready</span>`;
    mBadges.innerHTML = badgesHtml;
    if (mBlurb) mBlurb.textContent = b.notes || "";

    const bm = p.bookmarks && p.bookmarks[bookId];
    const audioHref = b.audioFile ? (bm && bm.page > 1 ? b.audioFile + "#page=" + bm.page : b.audioFile) : "#";
    mAudioLink.setAttribute("href", audioHref);
    mAudioLink.innerHTML = bm && bm.page > 1
      ? "&#127911; Resume Read-Along (Page " + bm.page + ")"
      : "&#127911; Audiobook (Read-Along)";
    mPdfLink.setAttribute("href", b.pdfFile || "#");
    if (/^https?:\/\//.test(b.pdfFile || "")) {
      mPdfLink.setAttribute("target", "_blank");
      mPdfLink.setAttribute("rel", "noopener noreferrer");
    } else {
      mPdfLink.removeAttribute("target");
      mPdfLink.removeAttribute("rel");
    }

    mFinishBtn.classList.toggle("is-done", isDone);
    mFinishBtn.innerHTML = isDone ? "&#10003; Finished" : "&#9734; Mark Finished";
    renderOfflineBtn(bookId);
    mVaultBtn.style.display = (bookId === "b8" && state.vaultUnlocked) ? "flex" : "none";
    if (mTrophyBtn) mTrophyBtn.style.display = (bookId === "b8" && p.finished.length >= 8) ? "flex" : "none";

    const HERO_BOOK_COVERS = { "b1": { size: "684.932% 342.466%", pos: "21.721% 47.175%", edge: "rgba(72,229,247,0.86)", glow: "rgba(72,229,247,0.92)" }, "b2": { size: "684.932% 342.466%", pos: "40.574% 47.175%", edge: "rgba(72,229,247,0.86)", glow: "rgba(72,229,247,0.92)" }, "b3": { size: "682.594% 342.466%", pos: "59.402% 47.175%", edge: "rgba(168,85,247,0.88)", glow: "rgba(192,132,252,0.95)" }, "b4": { size: "682.594% 342.466%", pos: "78.207% 47.175%", edge: "rgba(168,85,247,0.88)", glow: "rgba(192,132,252,0.95)" }, "b5": { size: "684.932% 335.570%", pos: "21.721% 93.162%", edge: "rgba(168,85,247,0.86)", glow: "rgba(192,132,252,0.92)" }, "b6": { size: "684.932% 335.570%", pos: "40.574% 93.162%", edge: "rgba(72,229,247,0.86)", glow: "rgba(72,229,247,0.92)" }, "b7": { size: "682.594% 335.570%", pos: "59.402% 93.162%", edge: "rgba(72,229,247,0.86)", glow: "rgba(72,229,247,0.94)" }, "b8": { size: "682.594% 335.570%", pos: "78.207% 93.162%", edge: "rgba(168,85,247,0.90)", glow: "rgba(245,211,136,0.90)" } };
    const heroEl = document.getElementById("mHeroCover");
    const hc = HERO_BOOK_COVERS[bookId];
    if (heroEl && hc) {
      heroEl.style.setProperty("--hero-bg-size", hc.size);
      heroEl.style.setProperty("--hero-bg-pos", hc.pos);
      heroEl.style.setProperty("--hero-edge", hc.edge);
      heroEl.style.setProperty("--hero-glow", hc.glow);
    }
    document.querySelectorAll(".book-hotspot.book-popping").forEach(el => el.classList.remove("book-popping"));
    const shelfBook = document.querySelector('.book-hotspot[data-book-id="' + bookId + '"]');
    if (shelfBook) shelfBook.classList.add("book-popping");
    modalBg.classList.add("open");
    ShelfAudio.playSfx("open", 523.25);
    closeModal.focus({ preventScroll: true });
  }
  function closeChoiceModal() {
    modalBg.classList.remove("open");
    document.querySelectorAll(".book-hotspot.book-popping").forEach(el => {
      el.classList.remove("book-popping");
      el.blur();
    });
    currentBookId = null;
  }

  // ---- Offline Book Saver (pre-cache pages + MP3s for flights & road trips) ----
  const OFFLINE_CACHE_NAME = "neville-offline-books-v1";
  const OFFLINE_STORE_KEY = "nevilleOfflineBooksV1";
  const OFFLINE_MANIFEST = {
    b1: { dir: "book-01", html: "book-01-readalong.html", imgs: 81, auds: 81, mb: "13.5 MB" },
    b2: { dir: "book-02", html: "book-02-readalong.html", imgs: 54, auds: 54, mb: "8.4 MB" },
    b3: { dir: "book-03", html: "book-03-readalong.html", imgs: 58, auds: 58, mb: "6.9 MB" },
    b4: { dir: "book-04", html: "book-04-readalong.html", imgs: 100, auds: 50, mb: "12.2 MB" },
    b5: { dir: "book-05", html: "book-05-readalong.html", imgs: 54, auds: 54, mb: "11.9 MB" },
    b6: { dir: "book-06", html: "book-06-readalong.html", imgs: 104, auds: 52, mb: "10.7 MB" },
    b7: { dir: "book-07", html: "book-07-readalong.html", imgs: 56, auds: 56, mb: "10.9 MB" },
    b8: { dir: "book-08", html: "book-08-readalong.html", imgs: 56, auds: 56, skip: [42], mb: "14.4 MB" }
  };
  let offlineBusyId = null;

  function loadOfflineSaved() {
    try {
      const raw = localStorage.getItem(OFFLINE_STORE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch (e) { return new Set(); }
  }
  function saveOfflineSet(set) {
    try { localStorage.setItem(OFFLINE_STORE_KEY, JSON.stringify(Array.from(set))); } catch (e) {}
  }
  const offlineSaved = loadOfflineSaved();

  function isBookSavedOffline(bookId) {
    return offlineSaved.has(bookId);
  }

  function buildBookAssetUrls(bookId) {
    const info = OFFLINE_MANIFEST[bookId];
    if (!info) return [];
    const urls = ["./" + info.html, "./js/readalong-enhance.js"];
    const skip = Array.isArray(info.skip) ? info.skip : [];
    for (let i = 1; i <= info.imgs; i++) {
      if (skip.includes(i)) continue;
      urls.push(`./books/${info.dir}/pages/img-${String(i).padStart(3, "0")}.jpg`);
    }
    for (let i = 1; i <= info.auds; i++) {
      if (skip.includes(i)) continue;
      urls.push(`./books/${info.dir}/audio/aud-${String(i).padStart(3, "0")}.mp3`);
    }
    return urls;
  }

  function renderOfflineBtn(bookId) {
    if (!mOfflineBtn) return;
    const info = OFFLINE_MANIFEST[bookId];
    if (!info) {
      mOfflineBtn.style.display = "none";
      if (mOfflineProg) mOfflineProg.style.display = "none";
      return;
    }
    mOfflineBtn.style.display = "flex";
    const busy = offlineBusyId === bookId;
    mOfflineBtn.disabled = Boolean(offlineBusyId);
    const saved = isBookSavedOffline(bookId);
    mOfflineBtn.classList.toggle("is-saved", saved && !busy);
    if (!busy) {
      mOfflineBtn.innerHTML = saved
        ? `&#9992; Offline Ready`
        : `&#9992; Save (${info.mb})`;
      mOfflineBtn.title = saved ? `Saved offline (${info.mb}) — tap to remove` : `Download ${info.mb} for Airplane Mode`;
      if (mOfflineProg) mOfflineProg.style.display = "none";
    }
  }

  async function toggleOfflineBook(bookId) {
    const info = OFFLINE_MANIFEST[bookId];
    if (!info || offlineBusyId) return;
    if (!("caches" in window)) {
      showToast("Offline saving requires HTTPS or Home Screen app");
      return;
    }
    const urls = buildBookAssetUrls(bookId);
    offlineBusyId = bookId;
    renderOfflineBtn(bookId);

    try {
      const cache = await caches.open(OFFLINE_CACHE_NAME);
      if (isBookSavedOffline(bookId)) {
        await Promise.all(urls.map(u => cache.delete(u, { ignoreSearch: true }).catch(() => {})));
        offlineSaved.delete(bookId);
        saveOfflineSet(offlineSaved);
        showToast("Removed offline copy of " + (booksById[bookId]?.num || bookId));
      } else {
        if (mOfflineProg) mOfflineProg.style.display = "block";
        if (mOfflineFill) mOfflineFill.style.width = "0%";
        let done = 0;
        let failed = 0;
        const BATCH = 6;
        for (let i = 0; i < urls.length; i += BATCH) {
          const slice = urls.slice(i, i + BATCH);
          await Promise.all(slice.map(async (u) => {
            try {
              const res = await fetch(u, { cache: "reload" });
              if (res && res.ok) await cache.put(u, res.clone());
              else failed++;
            } catch (e) { failed++; }
            done++;
          }));
          const pct = Math.round((done / urls.length) * 100);
          if (currentBookId === bookId) {
            if (mOfflineFill) mOfflineFill.style.width = pct + "%";
            if (mOfflineBtn) mOfflineBtn.innerHTML = `&#9992; Saving for Offline... ${pct}%`;
          }
        }
        if (failed === 0) {
          offlineSaved.add(bookId);
          saveOfflineSet(offlineSaved);
          ShelfAudio.playSfx("open", 659.25);
          showToast((booksById[bookId]?.num || bookId) + " saved for Airplane Mode!", 3200);
        } else {
          showToast(`Saved with ${failed} skipped file(s) — check connection and retry`, 3400);
        }
      }
    } catch (e) {
      showToast("Could not update offline storage on this device");
    } finally {
      offlineBusyId = null;
      if (currentBookId === bookId) openChoiceModal(bookId);
    }
  }

  if (mOfflineBtn) {
    mOfflineBtn.addEventListener("click", () => {
      if (currentBookId) toggleOfflineBook(currentBookId);
    });
  }

  mAudioLink.addEventListener("click", (ev) => {
    if (!currentBookId) return;
    const p = getProfileData();
    p.lastOpened = currentBookId;
    saveState();
    renderProfileUI();
    const href = mAudioLink.getAttribute("href");
    if (href && href !== "#" && !ShelfAudio.isMuted()) {
      ev.preventDefault();
      ShelfAudio.fadeMusicOut(220);
      setTimeout(() => { window.location.href = href; }, 190);
    }
  });
  mPdfLink.addEventListener("click", () => {
    if (!currentBookId) return;
    const p = getProfileData();
    p.lastOpened = currentBookId;
    saveState();
    renderProfileUI();
  });
  mFinishBtn.addEventListener("click", () => {
    if (!currentBookId) return;
    const p = getProfileData();
    const idx = p.finished.indexOf(currentBookId);
    const prevCount = p.finished.length;
    if (idx === -1) {
      p.finished.push(currentBookId);
      if (p.finished.length === 8) {
        ShelfAudio.playSfx("vault");
        fireConfetti();
        showToast("Master of Every Shelf — All 8 finished!", 3600);
      } else if (p.finished.length === 4 && prevCount < 4) {
        fireConfetti();
        showToast("Badge Unlocked: Halfway Hero!");
      } else if (currentBookId === "b2") {
        showToast("Badge Unlocked: Aisle Zero Unlocked!");
      }
    } else p.finished.splice(idx, 1);
    saveState();
    renderProfileUI();
    openChoiceModal(currentBookId);
  });
  mVaultBtn.addEventListener("click", () => { closeChoiceModal(); openVault(); });

  cabinetStage.querySelectorAll(".book-hotspot").forEach((btn, idx) => {
    btn.addEventListener("click", () => { tvFocusIdx = idx; openChoiceModal(btn.dataset.bookId); });
  });
  closeModal.addEventListener("click", closeChoiceModal);
  modalBg.addEventListener("click", (ev) => { if (ev.target === modalBg) closeChoiceModal(); });

  // ---- Character Blurb Card Modal ----

  function triggerCharAnim(btn, charId) {
    if (!btn) return;
    const entry = CHAR_DATA[charId]; const meta = (entry && entry.greeting) || { anim: "char-hop" };
    const cls = meta.anim || "char-hop";
    btn.classList.remove("pop", "char-hop", "char-hero", "char-villain", "char-clank");
    void btn.offsetWidth;
    btn.classList.add(cls);
  }

  function openCharModal(charId) {
    const ch = CHAR_DATA[charId];
    if (!ch) { charsReady.then(() => { if (CHAR_DATA[charId]) openCharModal(charId); }); return; }
    activeCharId = charId;
    if (cSayHiBtn) cSayHiBtn.innerHTML = charId === "vex" ? "&#10024; Play Mysterious Sound" : "&#128266; Play Greeting";
    cIcon.textContent = ch.icon || "✨";
    cRole.textContent = ch.role || "Series Character";
    cName.textContent = ch.name;
    cBlurb.textContent = ch.blurb;
    charBg.classList.add("open");
    closeChar.focus({ preventScroll: true });
  }
  function closeCharModal() { charBg.classList.remove("open"); }
  if (cSayHiBtn) cSayHiBtn.addEventListener("click", () => { if (activeCharId) ShelfAudio.speakCharacterGreeting(activeCharId, CHAR_DATA[activeCharId]); });
  closeChar.addEventListener("click", closeCharModal);
  charBg.addEventListener("click", (ev) => { if (ev.target === charBg) closeCharModal(); });

  cabinetStage.querySelectorAll(".egg-hotspot").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.charId;
      activeCharId = id;
      triggerCharAnim(btn, id);
      ShelfAudio.playSfx("char");
      if (CHAR_DATA[id]) { ShelfAudio.speakCharacterGreeting(id, CHAR_DATA[id]); } else { charsReady.then(() => ShelfAudio.speakCharacterGreeting(id, CHAR_DATA[id])); }

      // Secret 3-tap unlock sequence: Trevor -> Evil Chicken -> Book 8
      if (id === "trevor") {
        vaultStep = 1;
      } else if (id === "chicken" && vaultStep === 1) {
        vaultStep = 2;
        showToast("Clue 2/3 lit! Now tap Book 8...", 2600);
      } else if (id !== "chicken") {
        vaultStep = 0;
      }

      if (window.ShelfApp && typeof window.ShelfApp.onCharacterMet === "function") {
        window.ShelfApp.onCharacterMet(id);
      }
      openCharModal(id);
    });
  });

  // ---- Secret Vault Modal ----
  function openVault() { vaultBg.classList.add("open"); ShelfAudio.playSfx("vault"); closeVault.focus({ preventScroll: true }); }
  function closeVaultModal() { vaultBg.classList.remove("open"); }
  vaultKeyBtn.addEventListener("click", openVault);
  closeVault.addEventListener("click", closeVaultModal);
  vaultBg.addEventListener("click", (ev) => { if (ev.target === vaultBg) closeVaultModal(); });

  // ---- Trophy Card Modal ----
  function openTrophy() {
    if (!trophyBg || !tTitle) return;
    tTitle.textContent = state.profile;
    trophyBg.classList.add("open");
    ShelfAudio.playSfx("vault");
    fireConfetti();
    if (closeTrophy) closeTrophy.focus({ preventScroll: true });
  }
  function closeTrophyModal() { if (trophyBg) trophyBg.classList.remove("open"); }
  if (trophyBtn) trophyBtn.addEventListener("click", openTrophy);
  if (mTrophyBtn) mTrophyBtn.addEventListener("click", () => { closeChoiceModal(); openTrophy(); });
  if (closeTrophy) closeTrophy.addEventListener("click", closeTrophyModal);
  if (closeTrophy2) closeTrophy2.addEventListener("click", closeTrophyModal);
  if (trophyBg) trophyBg.addEventListener("click", (ev) => { if (ev.target === trophyBg) closeTrophyModal(); });
  if (printTrophyBtn) printTrophyBtn.addEventListener("click", () => window.print());

  // ---- Secret Vault Tabs + 5-Question Lore Trivia Quiz ----
  const QUIZ_QUESTIONS = [
    { q: "Which two amphibians guard the Enchanted Library Shelf?", opts: ["Trevor & Frogaletto", "Taco & Tilly", "Dog Man & Vex", "Ken & Walter"], ans: 0, fact: "Trevor watches from the top shelf next to Neville, while Frogaletto anchors the lower-right vault!" },
    { q: "What best describes Ken Bramble and Walter Finch's rivalry?", opts: ["Supermarket managers", "Trolley-heist mastermind vs. his hedge-measuring rival", "Time-traveling librarians", "Receipt inspectors"], ans: 1, fact: "Ken Bramble plots chaotic trolley schemes across Liberty Downs while feuding with his hedge-measuring rival Walter Finch." },
    { q: "What secret bonus skill does 11-year-old Duncan keep up his sleeve alongside coding, science, and portal hacks?", opts: ["Juggling trolleys", "Kimekai karate", "Baking glowing roti", "Drone racing"], ans: 1, fact: "Smart coding + 3D-wireframe hacks + Kimekai karate when an aisle gets rowdy!" },
    { q: "Who bounces faithfully beside 9-year-old Finn and his sci-fi sniper rifle?", opts: ["A brass spider", "His blocky green Creeper", "A sunglasses chick", "A patrol cart"], ans: 1, fact: "Finn and his loyal blocky green Creeper are always first through the portal!" },
    { q: "Where does Taco ride safely while fierce Poorva charges straight into a glowing aisle?", opts: ["Inside a shopping trolley", "Tucked in her ∞ bag", "On the Cybertron Sentinel", "Under the awning"], ans: 1, fact: "Taco keeps watch over snacks and multiverse security right inside Poorva's ∞ bag!" }
  ];
  let qIdx = 0; let qScore = 0; let qAnswered = false;
  function renderQuiz() {
    if (!vaultQuizView) return;
    const p = getProfileData();
    if (qIdx >= QUIZ_QUESTIONS.length) {
      if (qScore > (p.quizBest || 0)) { p.quizBest = qScore; saveState(); }
      vaultQuizView.innerHTML =
        `<div class="quiz-meta"><span>Quiz Complete — ${state.profile}</span><span>Best: ${p.quizBest} / 5</span></div>` +
        `<div class="quiz-q">You scored ${qScore} out of ${QUIZ_QUESTIONS.length}!</div>` +
        `<div class="quiz-feedback">${qScore === 5 ? "Legendary shelf master!" : "Awesome run — tap replay to beat your high score!"}</div>` +
        `<div class="quiz-actions"><button class="v-tab active" type="button" id="quizRetryBtn">&#128260; Play Again</button></div>`;
      if (qScore === 5) { ShelfAudio.playSfx("vault"); fireConfetti(); }
      const retry = document.getElementById("quizRetryBtn");
      if (retry) retry.addEventListener("click", () => { qIdx = 0; qScore = 0; qAnswered = false; renderQuiz(); });
      return;
    }
    const item = QUIZ_QUESTIONS[qIdx];
    const optsHtml = item.opts.map((opt, i) => `<button class="quiz-opt" type="button" data-idx="${i}">${opt}</button>`).join("");
    vaultQuizView.innerHTML =
      `<div class="quiz-meta"><span>Question ${qIdx + 1} / ${QUIZ_QUESTIONS.length}</span><span>${state.profile} Best: ${p.quizBest || 0} / 5</span></div>` +
      `<div class="quiz-q">${item.q}</div>` +
      `<div class="quiz-opts">${optsHtml}</div>` +
      `<div class="quiz-feedback" id="quizFeedback"></div>` +
      `<div class="quiz-actions"><button class="v-tab" type="button" id="quizNextBtn" style="display:none;">Next &rarr;</button></div>`;
    const fb = document.getElementById("quizFeedback");
    const nextBtn = document.getElementById("quizNextBtn");
    vaultQuizView.querySelectorAll(".quiz-opt").forEach(btn => {
      btn.addEventListener("click", () => {
        if (qAnswered) return; qAnswered = true;
        const chosen = Number(btn.dataset.idx); const correct = chosen === item.ans;
        if (correct) qScore++;
        ShelfAudio.playSfx(correct ? "open" : "char");
        vaultQuizView.querySelectorAll(".quiz-opt").forEach((b, bi) => {
          b.disabled = true;
          if (bi === item.ans) b.classList.add("correct");
          else if (bi === chosen && !correct) b.classList.add("wrong");
        });
        fb.textContent = (correct ? "Spot on! " : "Nice try! ") + item.fact;
        nextBtn.style.display = "inline-flex";
      });
    });
    nextBtn.addEventListener("click", () => { qIdx++; qAnswered = false; renderQuiz(); });
  }
  function showVaultTab(which) {
    const isLore = which === "lore";
    const isQuiz = which === "quiz";
    const isTime = which === "timeline";
    const isSynth = which === "synth";
    if (tabLoreBtn) { tabLoreBtn.classList.toggle("active", isLore); tabLoreBtn.setAttribute("aria-selected", String(isLore)); }
    if (tabQuizBtn) { tabQuizBtn.classList.toggle("active", isQuiz); tabQuizBtn.setAttribute("aria-selected", String(isQuiz)); }
    if (tabTimelineBtn) { tabTimelineBtn.classList.toggle("active", isTime); tabTimelineBtn.setAttribute("aria-selected", String(isTime)); }
    if (tabSynthBtn) { tabSynthBtn.classList.toggle("active", isSynth); tabSynthBtn.setAttribute("aria-selected", String(isSynth)); }
    if (vaultLoreView) vaultLoreView.style.display = isLore ? "grid" : "none";
    if (vaultQuizView) vaultQuizView.style.display = isQuiz ? "block" : "none";
    if (vaultTimelineView) vaultTimelineView.style.display = isTime ? "flex" : "none";
    if (vaultSynthView) vaultSynthView.style.display = isSynth ? "block" : "none";
    if (isQuiz) { qIdx = 0; qScore = 0; qAnswered = false; renderQuiz(); }
  }
  if (tabLoreBtn) tabLoreBtn.addEventListener("click", () => showVaultTab("lore"));
  if (tabQuizBtn) tabQuizBtn.addEventListener("click", () => showVaultTab("quiz"));
  if (tabTimelineBtn) tabTimelineBtn.addEventListener("click", () => showVaultTab("timeline"));
  if (tabSynthBtn) tabSynthBtn.addEventListener("click", () => showVaultTab("synth"));

  // ---- Feedback / Idea Box (localStorage only) ----
  const fbBtn = document.getElementById("fbBtn");
  const fbCount = document.getElementById("fbCount");
  const fbBg = document.getElementById("fbBg");
  const closeFb = document.getElementById("closeFb");
  const fbTitle = document.getElementById("fbTitle");
  const fbWho = document.getElementById("fbWho");
  const fbTarget = document.getElementById("fbTarget");
  const fbCats = document.getElementById("fbCats");
  const fbText = document.getElementById("fbText");
  const fbSaveBtn = document.getElementById("fbSaveBtn");
  const fbCopyBtn = document.getElementById("fbCopyBtn");
  const fbShareBtn = document.getElementById("fbShareBtn");
  const fbList = document.getElementById("fbList");
  const fbClearDoneBtn = document.getElementById("fbClearDoneBtn");
  let activeFbCat = "Story Idea";

  function getSelectedFbTarget() {
    return (fbTarget && fbTarget.value) ? fbTarget.value : "General / Bookshelf";
  }

  function updateFbBadge() {
    if (!fbCount) return;
    const openCount = (state.ideas || []).filter(i => !i.done).length;
    fbCount.textContent = String(openCount);
    fbCount.classList.toggle("show", openCount > 0);
  }

  function formatIdeaText(single) {
    if (single) {
      const tgt = single.target ? ` • ${single.target}` : "";
      return `The Longbottom Chronicles Feedback (${single.profile}${tgt} • ${single.category}): ${single.text}`;
    }
    const open = (state.ideas || []).filter(i => !i.done);
    if (!open.length) {
      const draft = (fbText.value || "").trim();
      if (!draft) return "";
      return `The Longbottom Chronicles Feedback (${state.profile} • ${getSelectedFbTarget()} • ${activeFbCat}): ${draft}`;
    }
    return "The Longbottom Chronicles — Reader Notes:\n" + open.map(i => {
      const tgt = i.target ? ` • ${i.target}` : "";
      return `- [${i.profile}${tgt} • ${i.category}] ${i.text}`;
    }).join("\n");
  }

  function copyFallback(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast("Copied! Paste into a message to share.")).catch(() => legacyCopy(text));
    } else legacyCopy(text);
  }
  function legacyCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.focus(); ta.select();
    try { document.execCommand("copy"); showToast("Copied! Paste into a message to share."); } catch (e) { showToast("Copy manually"); }
    document.body.removeChild(ta);
  }

  function renderFbList() {
    if (!fbList) return;
    updateFbBadge();
    const list = state.ideas || [];
    if (!list.length) {
      fbList.innerHTML = '<div class="fb-empty">No notes saved yet — pick a topic and add the first one above!</div>';
      return;
    }
    fbList.innerHTML = "";
    list.slice().reverse().forEach(item => {
      const row = document.createElement("div");
      row.className = "fb-item" + (item.done ? " done" : "");
      const info = document.createElement("div");
      info.style.minWidth = "0";
      const meta = document.createElement("div");
      meta.className = "fb-item-meta";
      const tgtPart = item.target ? ` • ${item.target}` : "";
      meta.textContent = `${item.profile}${tgtPart} • ${item.category}${item.when ? " • " + item.when : ""}`;
      const txt = document.createElement("div");
      txt.className = "fb-item-text";
      txt.textContent = item.text;
      info.appendChild(meta); info.appendChild(txt);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "fb-mini";
      btn.textContent = item.done ? "Undo" : "Done";
      btn.addEventListener("click", () => {
        item.done = !item.done;
        saveState();
        renderFbList();
      });
      row.appendChild(info);
      row.appendChild(btn);
      fbList.appendChild(row);
    });
  }

  function openFbModal(mode) {
    if (!fbBg) return;
    const isStory = mode === "story";
    if (isStory) {
      activeFbCat = "Story Idea";
      if (fbTarget) fbTarget.value = "New Story Idea";
      if (fbCats) {
        fbCats.querySelectorAll(".fb-cat").forEach(b => b.classList.toggle("active", b.dataset.cat === "Story Idea"));
      }
      if (fbTitle) fbTitle.textContent = "Story Request";
      if (fbWho) fbWho.textContent = "Story Request • Pitching as " + state.profile;
      if (fbText) fbText.placeholder = "What adventure should Neville & the crew go on next? (characters, portals, villains, twists...)";
    } else {
      if (fbTarget && fbTarget.value === "New Story Idea") fbTarget.value = "General / Bookshelf";
      if (fbTitle) fbTitle.textContent = "Send Feedback";
      if (fbWho) fbWho.textContent = "Reader Notes • Posting as " + state.profile;
      if (fbText) fbText.placeholder = "Spotted a glitch, audio hiccup, or cool idea? Write it here...";
    }
    renderFbList();
    fbBg.classList.add("open");
    ShelfAudio.playSfx("open");
    if (fbText) fbText.focus({ preventScroll: true });
  }
  function closeFbModal() { if (fbBg) fbBg.classList.remove("open"); }

  if (fbBtn) fbBtn.addEventListener("click", () => openFbModal("feedback"));
  if (storyReqBtn) storyReqBtn.addEventListener("click", () => openFbModal("story"));
  if (closeFb) closeFb.addEventListener("click", closeFbModal);
  if (fbBg) fbBg.addEventListener("click", (ev) => { if (ev.target === fbBg) closeFbModal(); });
  if (fbCats) {
    fbCats.querySelectorAll(".fb-cat").forEach(btn => {
      btn.addEventListener("click", () => {
        activeFbCat = btn.dataset.cat;
        fbCats.querySelectorAll(".fb-cat").forEach(b => b.classList.toggle("active", b === btn));
      });
    });
  }
  if (fbSaveBtn) {
    fbSaveBtn.addEventListener("click", () => {
      const val = (fbText.value || "").trim();
      if (!val) { showToast("Write a note first!"); return; }
      const entry = {
        id: Date.now(),
        profile: state.profile,
        target: getSelectedFbTarget(),
        category: activeFbCat,
        text: val,
        when: new Date().toLocaleDateString(),
        done: false
      };
      if (!Array.isArray(state.ideas)) state.ideas = [];
      state.ideas.push(entry);
      saveState();
      fbText.value = "";
      renderFbList();
      ShelfAudio.playSfx("open");
      showToast("Note saved on this device!");
    });
  }
  if (fbCopyBtn) {
    fbCopyBtn.addEventListener("click", () => {
      const msg = formatIdeaText();
      if (!msg.trim()) { showToast("Write or save a note first!"); return; }
      copyFallback(msg);
    });
  }
  if (fbShareBtn) {
    fbShareBtn.addEventListener("click", () => {
      const msg = formatIdeaText();
      if (!msg.trim()) { showToast("Write or save a note first!"); return; }
      if (navigator.share) {
        navigator.share({ title: "The Longbottom Chronicles — Reader Note", text: msg }).catch(() => {});
      } else {
        copyFallback(msg);
      }
    });
  }
  if (fbClearDoneBtn) {
    fbClearDoneBtn.addEventListener("click", () => {
      state.ideas = (state.ideas || []).filter(i => !i.done);
      saveState();
      renderFbList();
      showToast("Cleared completed notes");
    });
  }

  // ---- Family Device Sync for Story Requests & Ideas (Share Link + .json, zero backend/PII) ----
  const fbLinkBtn = document.getElementById("fbLinkBtn");
  const fbExportBtn = document.getElementById("fbExportBtn");
  const fbImportBtn = document.getElementById("fbImportBtn");
  const fbImportFile = document.getElementById("fbImportFile");

  function mergeImportedIdeas(incoming) {
    if (!Array.isArray(incoming) || !incoming.length) return 0;
    if (!Array.isArray(state.ideas)) state.ideas = [];
    const seen = new Set(state.ideas.map(i => `${i.profile}|${i.target || ""}|${i.category}|${i.text}`.toLowerCase()));
    let added = 0;
    incoming.forEach((raw) => {
      if (!raw || typeof raw !== "object") return;
      const text = String(raw.text || raw.t || "").trim().slice(0, 600);
      if (!text) return;
      const profile = PROFILES.includes(raw.profile || raw.p) ? (raw.profile || raw.p) : "Family";
      const target = String(raw.target || raw.g || "").trim().slice(0, 60);
      const category = String(raw.category || raw.c || "Story Idea").trim().slice(0, 40);
      const key = `${profile}|${target}|${category}|${text}`.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      state.ideas.push({
        id: Date.now() + added,
        profile,
        target,
        category,
        text,
        when: String(raw.when || raw.w || new Date().toLocaleDateString()).slice(0, 30),
        done: Boolean(raw.done)
      });
      added++;
    });
    if (added > 0) {
      saveState();
      renderFbList();
    }
    return added;
  }

  function encodeIdeasB64Url(items) {
    const compact = items.map(i => ({ p: i.profile, g: i.target || "", c: i.category, t: i.text, w: i.when || "" }));
    const bytes = new TextEncoder().encode(JSON.stringify(compact));
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeIdeasB64Url(token) {
    const pad = token.length % 4 === 0 ? "" : "=".repeat(4 - (token.length % 4));
    const bin = atob(token.replace(/-/g, "+").replace(/_/g, "/") + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  if (fbLinkBtn) {
    fbLinkBtn.addEventListener("click", () => {
      const open = (state.ideas || []).filter(i => !i.done);
      const draft = (fbText && fbText.value || "").trim();
      const payload = open.length ? open.slice(-12) : (draft ? [{ profile: state.profile, target: getSelectedFbTarget(), category: activeFbCat, text: draft, when: new Date().toLocaleDateString() }] : []);
      if (!payload.length) { showToast("Write or save a Story Request first!"); return; }
      try {
        const token = encodeIdeasB64Url(payload);
        const base = location.href.split("#")[0];
        const shareUrl = `${base}#ideas=${token}`;
        if (navigator.share) {
          navigator.share({ title: "Neville Shelf Story Request", text: "Tap to import family Story Requests into the shelf:", url: shareUrl }).catch(() => copyFallback(shareUrl));
        } else {
          copyFallback(shareUrl);
        }
      } catch (e) {
        showToast("Could not build share link — try Export .json");
      }
    });
  }

  if (fbExportBtn) {
    fbExportBtn.addEventListener("click", () => {
      const list = state.ideas || [];
      if (!list.length) { showToast("No saved ideas to export yet!"); return; }
      const blob = new Blob([JSON.stringify({ app: "LongbottomChronicles", exportedAt: new Date().toISOString(), ideas: list }, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "neville-story-requests.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Exported neville-story-requests.json!");
    });
  }

  if (fbImportBtn && fbImportFile) {
    fbImportBtn.addEventListener("click", () => { fbImportFile.value = ""; fbImportFile.click(); });
    fbImportFile.addEventListener("change", () => {
      const file = fbImportFile.files && fbImportFile.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ""));
          const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.ideas) ? parsed.ideas : []);
          const added = mergeImportedIdeas(arr);
          showToast(added ? `Imported ${added} family pitch(es)!` : "All pitches in that file were already saved.");
        } catch (e) {
          showToast("That file didn't look like a Story Request .json");
        }
      };
      reader.readAsText(file);
    });
  }

  // Auto-import incoming family #ideas=<b64url> pitch links on load
  try {
    const hashMatch = location.hash.match(/^#ideas=([A-Za-z0-9_-]{8,8000})$/);
    if (hashMatch) {
      const imported = decodeIdeasB64Url(hashMatch[1]);
      const added = mergeImportedIdeas(imported);
      if (history && history.replaceState) {
        history.replaceState(null, "", location.pathname + location.search);
      }
      setTimeout(() => {
        openFbModal("story");
        showToast(added ? `Imported ${added} family story pitch(es)!` : "Those family pitches are already in your Idea Box!", 3400);
      }, 320);
    }
  } catch (e) {}

  updateFbBadge();

  // ---- Keyboard Navigation ----
  function updateTvFocus() {
    const btns = cabinetStage.querySelectorAll(".book-hotspot");
    btns.forEach((b, i) => b.classList.toggle("tv-focus", state.tvMode && i === tvFocusIdx));
  }
  window.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      if (fbBg && fbBg.classList.contains("open")) { closeFbModal(); return; }
      if (trophyBg && trophyBg.classList.contains("open")) { closeTrophyModal(); return; }
      if (vaultBg.classList.contains("open")) { closeVaultModal(); return; }
      if (charBg.classList.contains("open")) { closeCharModal(); return; }
      if (modalBg.classList.contains("open")) { closeChoiceModal(); return; }
      return;
    }
    if (modalBg.classList.contains("open") || charBg.classList.contains("open") || vaultBg.classList.contains("open") || (fbBg && fbBg.classList.contains("open")) || (trophyBg && trophyBg.classList.contains("open"))) return;
    const btns = cabinetStage.querySelectorAll(".book-hotspot");
    if (!btns.length) return;
    if (["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(ev.key)) {
      ev.preventDefault();
      if (ev.key === "ArrowRight") tvFocusIdx = (tvFocusIdx + 1) % btns.length;
      if (ev.key === "ArrowLeft") tvFocusIdx = (tvFocusIdx - 1 + btns.length) % btns.length;
      if (ev.key === "ArrowDown") tvFocusIdx = (tvFocusIdx + 4) % btns.length;
      if (ev.key === "ArrowUp") tvFocusIdx = (tvFocusIdx - 4 + btns.length) % btns.length;
      btns[tvFocusIdx].focus({ preventScroll: true });
      updateTvFocus();
    } else if (ev.key === "Enter" && state.tvMode) {
      ev.preventDefault();
      openChoiceModal(btns[tvFocusIdx].dataset.bookId);
    }
  });

  // ---- Sync live books.json ----
  function syncFromBooks(data) {
    if (!Array.isArray(data)) return;
    booksById = Object.fromEntries(data.map(b => [b.id, b]));
    cabinetStage.querySelectorAll(".book-hotspot").forEach(btn => {
      const b = booksById[btn.dataset.bookId];
      if (!b) return;
      btn.dataset.status = b.status || "";
      btn.setAttribute("aria-label", b.num + ": " + b.title + " — Choose Audiobook or PDF");
      btn.title = b.num + ": " + b.title;
    });

    renderProfileUI();
  }

  updateMusicUI();
  renderProfileUI();
  fetch("./books.json", { cache: "no-store" })
    .then(res => { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
    .then(data => syncFromBooks(data))
    .catch(() => syncFromBooks(FALLBACK_BOOKS));


  window.ShelfApp = {
    get state() { return state; },
    getProfileData,
    saveState,
    showToast,
    fireConfetti,
    renderProfileUI,
    onRenderProfile(fn) { if (typeof fn === "function") profileRenderHooks.push(fn); },
    getCharsData: () => CHAR_DATA,
    charsReady,
    prefersReducedMotion,
    vaultBg,
  };

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
})();
