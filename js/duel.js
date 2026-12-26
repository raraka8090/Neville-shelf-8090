(function() {
  "use strict";

  const duelBtn = document.getElementById("duelBtn");
  const duelQuestBtn = document.getElementById("duelQuestBtn");
  const duelBg = document.getElementById("duelBg");
  const closeDuel = document.getElementById("closeDuel");
  const duelVoiceToggle = document.getElementById("duelVoiceToggle");
  const duelStartBtn = document.getElementById("duelStartBtn");
  const duelReplayBtn = document.getElementById("duelReplayBtn");
  const duelTimerFill = document.getElementById("duelTimerFill");
  const duelTimerText = document.getElementById("duelTimerText");
  const duelScoreEl = document.getElementById("duelScore");
  const duelStreakEl = document.getElementById("duelStreak");
  const duelPromptEl = document.getElementById("duelPrompt");
  const duelChoicesEl = document.getElementById("duelChoices");
  const duelFeedbackEl = document.getElementById("duelFeedback");
  const duelBoardEl = document.getElementById("duelLeaderboard");

  if (!duelBg) return;

  const ROUND_SECONDS = 60;
  let duelVoice = "neville";
  let running = false;
  let score = 0;
  let streak = 0;
  let bestStreak = 0;
  let answered = 0;
  let correctCount = 0;
  let timeLeft = ROUND_SECONDS;
  let timerId = null;
  let nextTimer = null;
  let currentIdx = -1;
  let locked = false;

  function getShelfApp() { return window.ShelfApp; }
  function getShelfAudio() { return window.ShelfAudio; }
  function getShelfSpells() { return window.ShelfSpells; }

  function renderLeaderboard() {
    if (!duelBoardEl) return;
    const app = getShelfApp();
    if (!app) return;
    const profiles = ["Finn", "Duncan", "Poorva", "Matt"];
    const rows = profiles.map((name) => {
      const p = (app.state.profiles && app.state.profiles[name]) || {};
      return { name, best: typeof p.duelBest === "number" ? p.duelBest : 0, active: app.state.profile === name };
    }).sort((a, b) => b.best - a.best);

    duelBoardEl.innerHTML = rows.map((r, i) =>
      `<div class="duel-lb-row${r.active ? " is-me" : ""}">` +
      `<span class="duel-lb-rank">#${i + 1}</span>` +
      `<span class="duel-lb-name">${r.name}</span>` +
      `<span class="duel-lb-score">${r.best} pts</span>` +
      `</div>`
    ).join("");
  }

  function updateHud() {
    if (duelScoreEl) duelScoreEl.textContent = String(score);
    if (duelStreakEl) duelStreakEl.textContent = streak >= 2 ? `🔥 ${streak}x` : String(streak);
    if (duelTimerText) duelTimerText.textContent = `${Math.max(0, Math.ceil(timeLeft))}s`;
    if (duelTimerFill) {
      const pct = Math.max(0, Math.min(100, (timeLeft / ROUND_SECONDS) * 100));
      duelTimerFill.style.width = pct.toFixed(1) + "%";
    }
  }

  function stopTimers() {
    if (timerId) { clearInterval(timerId); timerId = null; }
    if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
  }

  function pickRound() {
    const sp = getShelfSpells();
    if (!sp) return;
    const all = sp.getSpells();
    const pool = duelVoice === "voldemort" ? all.map((_, i) => i) : sp.getSafeIndices();
    if (pool.length < 4) return;

    locked = false;
    let targetIdx = pool[Math.floor(Math.random() * pool.length)];
    if (targetIdx === currentIdx && pool.length > 1) {
      targetIdx = pool[(pool.indexOf(targetIdx) + 1) % pool.length];
    }
    currentIdx = targetIdx;

    // Pick 3 unique distractors with distinct effects
    const opts = [targetIdx];
    const usedEffects = new Set([all[targetIdx].effect]);
    let guard = 0;
    while (opts.length < 4 && guard++ < 80) {
      const cand = pool[Math.floor(Math.random() * pool.length)];
      if (!opts.includes(cand) && !usedEffects.has(all[cand].effect)) {
        opts.push(cand);
        usedEffects.add(all[cand].effect);
      }
    }
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = opts[i]; opts[i] = opts[j]; opts[j] = tmp;
    }

    const who = duelVoice === "voldemort" ? "Voldemort" : "Neville";
    if (duelPromptEl) duelPromptEl.textContent = `Listen closely — what does ${who}'s incantation do?`;
    if (duelFeedbackEl) {
      duelFeedbackEl.textContent = "";
      duelFeedbackEl.className = "duel-feedback";
    }
    if (duelReplayBtn) duelReplayBtn.disabled = false;

    if (duelChoicesEl) {
      duelChoicesEl.innerHTML = "";
      opts.forEach((idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "duel-choice";
        btn.textContent = all[idx].effect;
        btn.addEventListener("click", () => handleAnswer(idx, btn));
        duelChoicesEl.appendChild(btn);
      });
    }

    const src = duelVoice === "voldemort" ? all[targetIdx].v : all[targetIdx].n;
    sp.playSpellAudioRaw(src);
  }

  function handleAnswer(chosenIdx, btnEl) {
    if (!running || locked) return;
    locked = true;
    answered++;

    const sp = getShelfSpells();
    const aud = getShelfAudio();
    const all = sp.getSpells();
    const target = all[currentIdx];
    const isCorrect = chosenIdx === currentIdx;

    if (duelChoicesEl) {
      duelChoicesEl.querySelectorAll(".duel-choice").forEach((b) => {
        b.disabled = true;
        if (b.textContent === target.effect) b.classList.add("correct");
        else if (b === btnEl && !isCorrect) b.classList.add("wrong");
      });
    }

    if (isCorrect) {
      correctCount++;
      streak++;
      if (streak > bestStreak) bestStreak = streak;
      const bonus = Math.min(streak - 1, 5) * 25;
      score += 100 + bonus;
      sp.markDiscovered(currentIdx, duelVoice);
      sp.launchSpellFx(target, duelVoice === "voldemort", btnEl);
      if (aud) aud.playSparkleChime(streak >= 3 ? [587.33, 880, 1174.66] : [523.25, 783.99]);
      if (duelFeedbackEl) {
        duelFeedbackEl.textContent = `Spot on! "${target.name}!" (+${100 + bonus} pts)`;
        duelFeedbackEl.className = "duel-feedback is-good";
      }
    } else {
      streak = 0;
      if (aud) aud.playSfx("char");
      if (duelFeedbackEl) {
        duelFeedbackEl.textContent = `That was "${target.name}"!`;
        duelFeedbackEl.className = "duel-feedback is-miss";
      }
    }

    updateHud();
    nextTimer = setTimeout(() => {
      if (running) pickRound();
    }, 1050);
  }

  function finishDuel() {
    running = false;
    stopTimers();
    const sp = getShelfSpells();
    if (sp) sp.stopSpellAudio();
    if (duelReplayBtn) duelReplayBtn.disabled = true;

    const app = getShelfApp();
    let isNewBest = false;
    if (app) {
      const p = app.getProfileData();
      if (score > (p.duelBest || 0)) {
        p.duelBest = score;
        app.saveState();
        isNewBest = true;
      }
    }
    renderLeaderboard();
    const acc = answered ? Math.round((correctCount / answered) * 100) : 0;
    if (duelPromptEl) {
      duelPromptEl.textContent = isNewBest
        ? `NEW RECORD! ${score} pts (${correctCount}/${answered}, ${acc}% accuracy)`
        : `Time's Up! ${score} pts (${correctCount}/${answered}, best streak ${bestStreak}x)`;
    }
    if (duelChoicesEl) duelChoicesEl.innerHTML = "";
    if (duelFeedbackEl) {
      duelFeedbackEl.textContent = isNewBest
        ? "Incredible wand reflexes! Your name climbed the family board!"
        : "Tap Start Duel to beat your family high score!";
      duelFeedbackEl.className = "duel-feedback" + (isNewBest ? " is-good" : "");
    }
    if (duelStartBtn) {
      duelStartBtn.style.display = "inline-flex";
      duelStartBtn.innerHTML = "&#9876; Play Again";
    }
    if (isNewBest && app) {
      app.fireConfetti();
      if (getShelfAudio()) getShelfAudio().playSfx("vault");
    }
  }

  function startDuel() {
    const sp = getShelfSpells();
    if (!sp) return;
    sp.ready.then((list) => {
      if (!list || list.length < 4) return;
      stopTimers();
      running = true;
      score = 0;
      streak = 0;
      bestStreak = 0;
      answered = 0;
      correctCount = 0;
      timeLeft = ROUND_SECONDS;
      if (duelStartBtn) duelStartBtn.style.display = "none";
      updateHud();
      pickRound();

      const startedAt = Date.now();
      timerId = setInterval(() => {
        timeLeft = ROUND_SECONDS - (Date.now() - startedAt) / 1000;
        if (timeLeft <= 0) {
          timeLeft = 0;
          updateHud();
          finishDuel();
        } else {
          updateHud();
        }
      }, 120);
    });
  }

  function openDuelModal() {
    duelBg.classList.toggle("is-voldemort", duelVoice === "voldemort");
    renderLeaderboard();
    if (!running) {
      timeLeft = ROUND_SECONDS;
      score = 0;
      streak = 0;
      updateHud();
      if (duelStartBtn) {
        duelStartBtn.style.display = "inline-flex";
        duelStartBtn.innerHTML = "&#9876; Start 60s Duel";
      }
      if (duelChoicesEl) duelChoicesEl.innerHTML = "";
      if (duelPromptEl) duelPromptEl.textContent = "Hear a spoken incantation and pick its matching effect before time runs out!";
      if (duelFeedbackEl) duelFeedbackEl.textContent = "";
      if (duelReplayBtn) duelReplayBtn.disabled = true;
    }
    duelBg.classList.add("open");
    if (closeDuel) closeDuel.focus({ preventScroll: true });
  }

  function closeDuelModal() {
    running = false;
    stopTimers();
    const sp = getShelfSpells();
    if (sp) sp.stopSpellAudio();
    duelBg.classList.remove("open");
  }

  if (duelBtn) duelBtn.addEventListener("click", openDuelModal);
  if (duelQuestBtn) duelQuestBtn.addEventListener("click", openDuelModal);
  if (closeDuel) closeDuel.addEventListener("click", closeDuelModal);
  duelBg.addEventListener("click", (ev) => { if (ev.target === duelBg) closeDuelModal(); });

  if (duelVoiceToggle) {
    duelVoiceToggle.querySelectorAll(".sv-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextV = btn.dataset.voice;
        if (nextV !== "neville" && nextV !== "voldemort") return;
        duelVoice = nextV;
        duelVoiceToggle.querySelectorAll(".sv-btn").forEach((b) => {
          const on = b.dataset.voice === duelVoice;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        duelBg.classList.toggle("is-voldemort", duelVoice === "voldemort");
        if (running) startDuel();
      });
    });
  }

  if (duelStartBtn) duelStartBtn.addEventListener("click", startDuel);
  if (duelReplayBtn) {
    duelReplayBtn.addEventListener("click", () => {
      const sp = getShelfSpells();
      if (!running || !sp || currentIdx < 0) return;
      const s = sp.getSpells()[currentIdx];
      if (!s) return;
      sp.playSpellAudioRaw(duelVoice === "voldemort" ? s.v : s.n);
    });
  }

  window.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && duelBg.classList.contains("open")) closeDuelModal();
  });
})();
