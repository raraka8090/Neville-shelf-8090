(function() {
  "use strict";

  const STORAGE_KEY = "neville_spell_bag_v3";

  const card = document.getElementById("spellCard");
  const cardLabel = document.getElementById("spellCardLabel");
  const voiceToggle = document.getElementById("spellVoiceToggle");
  const voiceNote = document.getElementById("spellVoiceNote");
  const castBtn = document.getElementById("castSpellBtn");
  const replayBtn = document.getElementById("replaySpellBtn");
  const nameEl = document.getElementById("spellName");
  const unfTag = document.getElementById("spellUnfTag");
  const effectEl = document.getElementById("spellEffect");
  const counterEl = document.getElementById("spellCounter");

  let SPELLS = [];
  let TOTAL_ALL = 0;
  let SAFE_INDICES = [];
  let TOTAL_NEVILLE = 0;

  let voice = "neville"; // "neville" | "voldemort"
  let bags = { neville: [], voldemort: [] };
  let castSets = { neville: new Set(), voldemort: new Set() };
  let currentSpellIdx = -1;
  let activeAudio = null;
  let castTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data.voice === "voldemort" || data.voice === "neville") voice = data.voice;
        if (Array.isArray(data.cn)) castSets.neville = new Set(data.cn.filter(i => Number.isInteger(i) && i >= 0 && i < TOTAL_ALL && !SPELLS[i].u));
        if (Array.isArray(data.cv)) castSets.voldemort = new Set(data.cv.filter(i => Number.isInteger(i) && i >= 0 && i < TOTAL_ALL));
        if (Array.isArray(data.bn)) bags.neville = data.bn.filter(i => Number.isInteger(i) && i >= 0 && i < TOTAL_ALL && !SPELLS[i].u);
        if (Array.isArray(data.bv)) bags.voldemort = data.bv.filter(i => Number.isInteger(i) && i >= 0 && i < TOTAL_ALL);
      }
    } catch (e) {}
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        voice: voice,
        cn: Array.from(castSets.neville),
        cv: Array.from(castSets.voldemort),
        bn: bags.neville,
        bv: bags.voldemort
      }));
    } catch (e) {}
  }

  function refillBag(v, avoidIdx) {
    const pool = (v === "voldemort")
      ? Array.from({ length: TOTAL_ALL }, (_, i) => i)
      : SAFE_INDICES.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    if (pool.length > 1 && pool[pool.length - 1] === avoidIdx) {
      const tmp = pool[0]; pool[0] = pool[pool.length - 1]; pool[pool.length - 1] = tmp;
    }
    bags[v] = pool;
  }

  function updateUI() {
    const isV = voice === "voldemort";
    if (card) card.classList.toggle("is-voldemort", isV);
    if (cardLabel) {
      cardLabel.innerHTML = isV
        ? "Spell Remixer &bull; All " + TOTAL_ALL + " Spells"
        : "Spell Remixer &bull; " + TOTAL_NEVILLE + " Safe Spells";
    }
    if (voiceNote) {
      voiceNote.textContent = isV
        ? "All 3 Unforgivable Curses unlocked"
        : "3 Unforgivable Curses locked to Voldemort";
    }
    if (castBtn) {
      castBtn.innerHTML = isV ? "&#128013; Cast Dark Spell" : "&#9889; Cast Random Spell";
    }
    if (voiceToggle) {
      voiceToggle.querySelectorAll(".sv-btn").forEach(btn => {
        const on = btn.dataset.voice === voice;
        btn.classList.toggle("active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    const total = isV ? TOTAL_ALL : TOTAL_NEVILLE;
    const count = castSets[voice].size;
    if (counterEl) counterEl.textContent = count + " / " + total;

    // Handle toggling onto Neville while viewing an Unforgivable Curse
    if (currentSpellIdx >= 0) {
      const cur = SPELLS[currentSpellIdx];
      if (!isV && cur && cur.u) {
        if (nameEl) nameEl.textContent = cur.name;
        if (effectEl) effectEl.textContent = "Neville refuses to cast this one — switch back to Voldemort.";
        if (unfTag) unfTag.style.display = "inline-flex";
        if (replayBtn) replayBtn.disabled = true;
      } else if (cur) {
        if (nameEl) nameEl.textContent = cur.name + "!";
        if (effectEl) effectEl.textContent = cur.effect;
        if (unfTag) unfTag.style.display = cur.u ? "inline-flex" : "none";
        if (replayBtn) replayBtn.disabled = false;
      }
    } else if (effectEl) {
      effectEl.textContent = isV
        ? "Tap to hear Voldemort whisper any of " + TOTAL_ALL + " spells (including Unforgivables)."
        : "Tap to hear Neville cast one of " + TOTAL_NEVILLE + " classic spells in a dramatic voice.";
    }
  }

  function stopSpellAudio() {
    if (activeAudio) {
      try { activeAudio.pause(); activeAudio.currentTime = 0; } catch (e) {}
      activeAudio = null;
    }
    if (typeof window._napDuckMusic === "function") {
      try { window._napDuckMusic(false); } catch (e) {}
    }
  }

  function triggerSpark() {
    if (!card) return;
    card.classList.remove("is-casting");
    void card.offsetWidth;
    card.classList.add("is-casting");
    clearTimeout(castTimer);
    castTimer = setTimeout(() => card.classList.remove("is-casting"), 680);
  }

  function playSpell(idx) {
    const s = SPELLS[idx];
    if (!s) return;
    currentSpellIdx = idx;
    const isV = voice === "voldemort";
    if (!isV && s.u) {
      stopSpellAudio();
      updateUI();
      return;
    }
    const src = isV ? s.v : s.n;
    if (!src) {
      stopSpellAudio();
      updateUI();
      return;
    }
    updateUI();

    if (typeof navigator !== "undefined" && navigator.audioSession) {
      try { navigator.audioSession.type = "playback"; } catch (e) {}
    }

    stopSpellAudio();
    triggerSpark();

    try {
      const audio = new Audio(src);
      audio.volume = 1.0;
      activeAudio = audio;
      if (typeof window._napDuckMusic === "function") {
        try { window._napDuckMusic(true); } catch (e) {}
      }
      const cleanup = () => {
        if (activeAudio === audio) {
          activeAudio = null;
          if (typeof window._napDuckMusic === "function") {
            try { window._napDuckMusic(false); } catch (e) {}
          }
        }
      };
      audio.addEventListener("ended", cleanup, { once: true });
      audio.addEventListener("error", cleanup, { once: true });
      const p = audio.play();
      if (p && typeof p.catch === "function") p.catch(cleanup);
    } catch (e) {
      if (typeof window._napDuckMusic === "function") {
        try { window._napDuckMusic(false); } catch (e) {}
      }
    }
  }

  function castRandomSpell() {
    if (!SPELLS.length) return;
    const v = voice;
    const total = (v === "voldemort") ? TOTAL_ALL : TOTAL_NEVILLE;
    if (bags[v].length === 0) {
      if (castSets[v].size >= total) castSets[v].clear();
      refillBag(v, currentSpellIdx);
    }
    let idx = bags[v].pop();
    if (v === "neville" && SPELLS[idx].u) {
      refillBag("neville", currentSpellIdx);
      idx = bags.neville.pop();
    }
    castSets[v].add(idx);
    saveState();
    playSpell(idx);
  }

  if (voiceToggle) {
    voiceToggle.querySelectorAll(".sv-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const nextV = btn.dataset.voice;
        if (nextV !== "neville" && nextV !== "voldemort") return;
        if (nextV === voice) return;
        stopSpellAudio();
        voice = nextV;
        saveState();
        updateUI();
      });
    });
  }
  if (castBtn) castBtn.addEventListener("click", castRandomSpell);
  if (replayBtn) {
    replayBtn.addEventListener("click", () => {
      if (currentSpellIdx >= 0) playSpell(currentSpellIdx);
    });
  }

  fetch("./data/spells.json")
    .then(res => { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
    .then(list => {
      SPELLS = Array.isArray(list) ? list : [];
      TOTAL_ALL = SPELLS.length;
      SAFE_INDICES = SPELLS.map((s, i) => s.u ? -1 : i).filter(i => i >= 0);
      TOTAL_NEVILLE = SAFE_INDICES.length;
      loadState();
      updateUI();
    })
    .catch(() => {
      if (effectEl) effectEl.textContent = "Could not load spells — refresh to retry.";
    });
})();
