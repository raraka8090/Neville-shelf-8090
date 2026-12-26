(function() {
  "use strict";

  const STORAGE_KEY = "neville_spell_bag_v4";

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
  const grimoireBtn = document.getElementById("grimoireBtn");
  const grimoireBg = document.getElementById("grimoireBg");
  const closeGrimoire = document.getElementById("closeGrimoire");
  const grimoireSearch = document.getElementById("grimoireSearch");
  const grimoireFilters = document.getElementById("grimoireFilters");
  const grimoireGrid = document.getElementById("grimoireGrid");
  const grimoireStats = document.getElementById("grimoireStats");
  const fxCanvas = document.getElementById("spellFxCanvas");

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
  let grimoireFilter = "all";
  let resolveReady = null;
  const spellsReady = new Promise((r) => { resolveReady = r; });

  // ---- Spell-Themed Arcane Particle Burst Engine ----
  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let fxParticles = [];
  let fxRaf = null;

  function classifySpellPalette(spell, isVoldemort) {
    const nm = (spell && spell.name || "").toLowerCase();
    if (spell && spell.u) {
      return { colors: ["#10b981", "#34d399", "#a7f3d0", "#059669"], ring: "#34d399", bolts: true, count: 44 };
    }
    if (nm.includes("patronum") || nm.includes("patronus")) {
      return { colors: ["#e0f7ff", "#7ff4ff", "#ffffff", "#a5f3fc"], ring: "#9beeff", bolts: false, count: 46 };
    }
    if (nm.includes("incendio") || nm.includes("confringo") || nm.includes("bombarda") || nm.includes("flagrate") || nm.includes("lacarnum")) {
      return { colors: ["#ff9f43", "#ffd166", "#ff5e57", "#fff3b0"], ring: "#ff9f43", bolts: false, count: 40 };
    }
    if (nm.includes("glacius") || nm.includes("aguamenti") || nm.includes("immobulus") || nm.includes("ebublio")) {
      return { colors: ["#38bdf8", "#7dd3fc", "#e0f2fe", "#48e5f7"], ring: "#38bdf8", bolts: false, count: 36 };
    }
    if (nm.includes("lumos") || nm.includes("protego") || nm.includes("reparo") || nm.includes("wingardium") || nm.includes("levioso")) {
      return { colors: ["#ffd166", "#fef08a", "#48e5f7", "#ffffff"], ring: "#ffd166", bolts: false, count: 36 };
    }
    if (isVoldemort) {
      return { colors: ["#10b981", "#6ee7b7", "#a855f7", "#34d399"], ring: "#10b981", bolts: true, count: 36 };
    }
    return { colors: ["#48e5f7", "#c084fc", "#ffd166", "#ffffff"], ring: "#a855f7", bolts: false, count: 34 };
  }

  function launchSpellFx(spell, isVoldemort, originEl) {
    if (prefersReduced || !fxCanvas) return;
    const ctx = fxCanvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (fxCanvas.width !== Math.floor(w * dpr) || fxCanvas.height !== Math.floor(h * dpr)) {
      fxCanvas.width = Math.floor(w * dpr);
      fxCanvas.height = Math.floor(h * dpr);
      fxCanvas.style.width = w + "px";
      fxCanvas.style.height = h + "px";
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let ox = w * 0.5;
    let oy = h * 0.65;
    const target = originEl || castBtn || card;
    if (target) {
      const r = target.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        ox = r.left + r.width * 0.5;
        oy = Math.max(60, Math.min(h - 40, r.top + r.height * 0.45));
      }
    }

    const pal = classifySpellPalette(spell, isVoldemort);
    fxParticles.push({
      kind: "ring",
      x: ox,
      y: oy,
      radius: 10,
      maxRadius: Math.min(w, h) * 0.24,
      color: pal.ring,
      life: 1,
      decay: 0.04
    });

    if (pal.bolts) {
      for (let b = 0; b < 5; b++) {
        const ang = (Math.PI * 2 * b) / 5 + (Math.random() - 0.5) * 0.6;
        const pts = [{ x: ox, y: oy }];
        let cx = ox, cy = oy;
        for (let s = 1; s <= 5; s++) {
          const step = 22 + Math.random() * 24;
          const jitter = (Math.random() - 0.5) * 0.7;
          cx += Math.cos(ang + jitter) * step;
          cy += Math.sin(ang + jitter) * step;
          pts.push({ x: cx, y: cy });
        }
        fxParticles.push({
          kind: "bolt",
          pts,
          color: pal.colors[b % pal.colors.length],
          life: 1,
          decay: 0.075
        });
      }
    }

    for (let i = 0; i < pal.count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 6.8;
      fxParticles.push({
        kind: "spark",
        x: ox + (Math.random() - 0.5) * 16,
        y: oy + (Math.random() - 0.5) * 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2,
        size: 1.8 + Math.random() * 3.4,
        color: pal.colors[i % pal.colors.length],
        life: 1,
        decay: 0.022 + Math.random() * 0.022
      });
    }

    if (!fxRaf) {
      const step = () => {
        ctx.clearRect(0, 0, w, h);
        const next = [];
        for (let i = 0; i < fxParticles.length; i++) {
          const p = fxParticles[i];
          p.life -= p.decay;
          if (p.life <= 0) continue;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          if (p.kind === "ring") {
            p.radius += (p.maxRadius - p.radius) * 0.16;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 2.5 * p.life;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 16;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.stroke();
          } else if (p.kind === "bolt") {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 2.2 * p.life;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.moveTo(p.pts[0].x, p.pts[0].y);
            for (let k = 1; k < p.pts.length; k++) ctx.lineTo(p.pts[k].x, p.pts[k].y);
            ctx.stroke();
          } else {
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.965;
            p.vy = p.vy * 0.965 + 0.09;
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          next.push(p);
        }
        fxParticles = next;
        if (fxParticles.length > 0) {
          fxRaf = requestAnimationFrame(step);
        } else {
          ctx.clearRect(0, 0, w, h);
          fxRaf = null;
        }
      };
      fxRaf = requestAnimationFrame(step);
    }
  }

  function nameToIndexMap() {
    const map = new Map();
    SPELLS.forEach((s, i) => map.set(s.name, i));
    return map;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data.voice === "voldemort" || data.voice === "neville") voice = data.voice;
        const byName = nameToIndexMap();
        const parseSet = (arr, safeOnly) => {
          const out = new Set();
          if (!Array.isArray(arr)) return out;
          arr.forEach((entry) => {
            const idx = typeof entry === "string" ? byName.get(entry) : entry;
            if (Number.isInteger(idx) && idx >= 0 && idx < TOTAL_ALL && (!safeOnly || !SPELLS[idx].u)) {
              out.add(idx);
            }
          });
          return out;
        };
        castSets.neville = parseSet(data.cnNames || data.cn, true);
        castSets.voldemort = parseSet(data.cvNames || data.cv, false);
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
        cnNames: Array.from(castSets.neville).map(i => SPELLS[i] && SPELLS[i].name).filter(Boolean),
        cvNames: Array.from(castSets.voldemort).map(i => SPELLS[i] && SPELLS[i].name).filter(Boolean),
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
        ? "Spell Remixer &bull; All " + TOTAL_ALL + " Incantations"
        : "Spell Remixer &bull; " + TOTAL_NEVILLE + " Incantations";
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
        ? "Tap to hear Voldemort whisper any of " + TOTAL_ALL + " spoken incantations (including Unforgivables)."
        : "Tap to hear Neville cast one of " + TOTAL_NEVILLE + " spoken incantations in a dramatic voice.";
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

  function playSpellAudioRaw(src) {
    if (!src) return;
    if (typeof navigator !== "undefined" && navigator.audioSession) {
      try { navigator.audioSession.type = "playback"; } catch (e) {}
    }
    stopSpellAudio();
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

  function playSpell(idx, originEl) {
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
    triggerSpark();
    launchSpellFx(s, isV, originEl || castBtn);
    playSpellAudioRaw(src);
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
    playSpell(idx, castBtn);
  }

  // ---- Collectible Spellbook Grimoire Modal ----
  function renderGrimoire() {
    if (!grimoireGrid) return;
    const isV = voice === "voldemort";
    const poolIndices = isV ? SPELLS.map((_, i) => i) : SAFE_INDICES;
    const discovered = castSets[voice];
    const query = ((grimoireSearch && grimoireSearch.value) || "").trim().toLowerCase();

    if (grimoireStats) {
      const who = isV ? "Voldemort" : "Neville";
      grimoireStats.textContent = `${who} Grimoire • ${discovered.size} / ${poolIndices.length} Incantations Discovered`;
    }

    const filtered = poolIndices.filter((idx) => {
      const s = SPELLS[idx];
      const found = discovered.has(idx);
      if (grimoireFilter === "discovered" && !found) return false;
      if (grimoireFilter === "locked" && found) return false;
      if (grimoireFilter === "unforgivable" && !s.u) return false;
      if (query) {
        const hay = found ? (s.name + " " + s.effect).toLowerCase() : s.name.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      grimoireGrid.innerHTML = `<div class="grim-empty">No incantations match this filter yet — keep casting spells!</div>`;
      return;
    }

    const frag = document.createDocumentFragment();
    filtered.forEach((idx) => {
      const s = SPELLS[idx];
      const found = discovered.has(idx);
      const item = document.createElement("div");
      item.className = "grim-card" + (found ? " is-found" : " is-locked") + (s.u ? " is-unf" : "");

      const titleRow = document.createElement("div");
      titleRow.className = "grim-card-top";
      const nm = document.createElement("div");
      nm.className = "grim-name";
      nm.textContent = found ? s.name : "??? (Undiscovered)";
      titleRow.appendChild(nm);

      if (s.u) {
        const badge = document.createElement("span");
        badge.className = "spell-unforgivable-tag";
        badge.textContent = "Unforgivable";
        titleRow.appendChild(badge);
      }

      const eff = document.createElement("div");
      eff.className = "grim-effect";
      eff.textContent = found ? s.effect : "Cast random spells or win Wand Duels to unlock this incantation!";

      item.appendChild(titleRow);
      item.appendChild(eff);

      if (found) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "grim-cast-btn";
        btn.innerHTML = "&#128266; Cast";
        btn.addEventListener("click", () => {
          playSpell(idx, btn);
        });
        item.appendChild(btn);
      }
      frag.appendChild(item);
    });
    grimoireGrid.innerHTML = "";
    grimoireGrid.appendChild(frag);
  }

  function openGrimoire() {
    if (!grimoireBg) return;
    if (grimoireBg.classList.contains("is-voldemort") !== (voice === "voldemort")) {
      grimoireBg.classList.toggle("is-voldemort", voice === "voldemort");
    }
    renderGrimoire();
    grimoireBg.classList.add("open");
    if (closeGrimoire) closeGrimoire.focus({ preventScroll: true });
  }
  function closeGrimoireModal() {
    if (grimoireBg) grimoireBg.classList.remove("open");
  }

  if (grimoireBtn) grimoireBtn.addEventListener("click", openGrimoire);
  if (closeGrimoire) closeGrimoire.addEventListener("click", closeGrimoireModal);
  if (grimoireBg) grimoireBg.addEventListener("click", (ev) => { if (ev.target === grimoireBg) closeGrimoireModal(); });
  if (grimoireSearch) grimoireSearch.addEventListener("input", renderGrimoire);
  if (grimoireFilters) {
    grimoireFilters.querySelectorAll(".grim-fbtn").forEach((btn) => {
      btn.addEventListener("click", () => {
        grimoireFilter = btn.dataset.filter || "all";
        grimoireFilters.querySelectorAll(".grim-fbtn").forEach((b) => b.classList.toggle("active", b === btn));
        renderGrimoire();
      });
    });
  }

  window.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && grimoireBg && grimoireBg.classList.contains("open")) {
      closeGrimoireModal();
    }
  });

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
      if (currentSpellIdx >= 0) playSpell(currentSpellIdx, replayBtn);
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
      if (resolveReady) resolveReady(SPELLS);
    })
    .catch(() => {
      if (effectEl) effectEl.textContent = "Could not load incantations — refresh to retry.";
      if (resolveReady) resolveReady([]);
    });

  window.ShelfSpells = {
    ready: spellsReady,
    getSpells: () => SPELLS,
    getSafeIndices: () => SAFE_INDICES,
    getVoice: () => voice,
    playSpellAudioRaw,
    stopSpellAudio,
    launchSpellFx,
    markDiscovered(idx, v) {
      const targetV = (v === "voldemort") ? "voldemort" : "neville";
      if (Number.isInteger(idx) && idx >= 0 && idx < TOTAL_ALL && (targetV === "voldemort" || !SPELLS[idx].u)) {
        castSets[targetV].add(idx);
        saveState();
        updateUI();
      }
    }
  };
})();
