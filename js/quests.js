(function() {
  "use strict";

  const ShelfApp = window.ShelfApp;
  const ShelfAudio = window.ShelfAudio;
  if (!ShelfApp || !ShelfAudio) return;

  // ---- Wonder Upgrades: Relics Hunt, Mini Synth + Mirror Mode, Night/Seasonal Lighting, Tonight's Mission ----
  const RELIC_LIST = [
    { id: "axolotl", name: "Glowing Axolotl", tip: "Spotted in the shadows near Aisle 1!" },
    { id: "smoothie", name: "Golden Smoothie", tip: "Fuel for fierce shelf adventures!" },
    { id: "brass_key", name: "Brass Key", tip: "Hums softly near the Jester's arch!" },
    { id: "green_cube", name: "Blocky Green Cube", tip: "Tucked above the Bug Knights!" },
    { id: "taco_snack", name: "Taco's Snack", tip: "Poorva's secret backup treat!" },
    { id: "synth_badge", name: "Mini Synth Badge", tip: "Hint: Try C4 -> E4 -> G4 -> C5 in the Vault!" }
  ];
  const MISSIONS = [
    "Spot the glowing axolotl hidden on the shelf",
    "Try Book 4's TV Mode with the lights off",
    "Crack the Vault's secret 4-note synth chord (C4-E4-G4-C5)",
    "Find all 6 Aisle Relics before your brother",
    "Tap Taco's button & listen to all 3 voices",
    "Unlock the Secret Vault with 3 secret taps"
  ];
  const SECRET_CHORD = ["C4", "E4", "G4", "C5"];
  let synthHistory = [];


  function getWonderProfile() {
    const p = ShelfApp.getProfileData();
    if (!Array.isArray(p.relics)) p.relics = [];
    if (typeof p.missionIdx !== "number") p.missionIdx = 0;
    if (!Array.isArray(p.missionsDone)) p.missionsDone = [];
    return p;
  }

  function renderWonderUI() {
    const wp = getWonderProfile();
    const relicCount = document.getElementById("relicCount");
    const relicDots = document.getElementById("relicDots");
    if (relicCount) relicCount.textContent = wp.relics.length + "/6";
    if (relicDots) {
      relicDots.innerHTML = RELIC_LIST.map(r =>
        `<span class="relic-dot${wp.relics.includes(r.id) ? " on" : ""}" title="${wp.relics.includes(r.id) ? r.name : "Undiscovered"}"></span>`
      ).join("");
    }
    document.querySelectorAll(".relic-hotspot").forEach(btn => {
      btn.classList.toggle("found", wp.relics.includes(btn.dataset.relic));
    });
    const mBtn = document.getElementById("missionBtn");
    const mText = document.getElementById("missionText");
    const idx = wp.missionIdx % MISSIONS.length;
    const isDone = wp.missionsDone.includes(idx);
    if (mText) mText.textContent = (isDone ? "Done: " : "Mission: ") + MISSIONS[idx];
    if (mBtn) mBtn.classList.toggle("done", isDone);
  }

  document.querySelectorAll(".relic-hotspot").forEach(btn => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const id = btn.dataset.relic;
      const meta = RELIC_LIST.find(r => r.id === id);
      if (!meta) return;
      const wp = getWonderProfile();
      if (!wp.relics.includes(id)) {
        wp.relics.push(id);
        ShelfApp.saveState();
        ShelfAudio.playSparkleChime([523.25, 659.25, 783.99, 1046.5]);
        ShelfApp.fireConfetti();
        ShelfApp.showToast("Relic Found (" + wp.relics.length + "/6): " + meta.name + "!");
      } else {
        ShelfAudio.playSparkleChime([659.25, 987.77]);
        ShelfApp.showToast(meta.name + " — " + meta.tip);
      }
      renderWonderUI();
    });
  });

  const relicPill = document.getElementById("relicPill");
  if (relicPill) {
    relicPill.addEventListener("click", () => {
      const wp = getWonderProfile();
      if (wp.relics.length >= 6) {
        ShelfAudio.playSparkleChime([523.25, 659.25, 783.99, 1046.5]);
        ShelfApp.showToast("All 6 Aisle Relics found by " + ShelfApp.state.profile + "!");
      } else {
        ShelfApp.showToast("Keep hunting around the cabinet edges! (" + wp.relics.length + "/6 found)");
      }
    });
  }

  const missionBtn = document.getElementById("missionBtn");
  if (missionBtn) {
    missionBtn.addEventListener("click", () => {
      const wp = getWonderProfile();
      const idx = wp.missionIdx % MISSIONS.length;
      if (!wp.missionsDone.includes(idx)) {
        wp.missionsDone.push(idx);
        ShelfAudio.playSparkleChime([587.33, 880]);
        ShelfApp.fireConfetti();
        ShelfApp.showToast("Mission complete! Tap again for the next challenge.");
      } else {
        wp.missionIdx = (wp.missionIdx + 1) % MISSIONS.length;
        ShelfApp.showToast("New Mission: " + MISSIONS[wp.missionIdx]);
      }
      ShelfApp.saveState();
      renderWonderUI();
    });
  }

  ShelfApp.onRenderProfile(renderWonderUI);

  const synthSeqEl = document.getElementById("synthSeq");
  const mirrorBg = document.getElementById("mirrorBg");
  function setMirrorMode(on) {
    document.body.classList.toggle("mirror-mode", !!on);
    if (!on && mirrorBg) mirrorBg.classList.remove("open");
  }
  const mirrorExitBtn = document.getElementById("mirrorExitBtn");
  const closeMirror = document.getElementById("closeMirror");
  const stayMirrorBtn = document.getElementById("stayMirrorBtn");
  const exitMirrorModalBtn = document.getElementById("exitMirrorModalBtn");
  if (mirrorExitBtn) mirrorExitBtn.addEventListener("click", () => { setMirrorMode(false); ShelfApp.showToast("Back on the normal shelf!"); });
  if (closeMirror) closeMirror.addEventListener("click", () => { if (mirrorBg) mirrorBg.classList.remove("open"); });
  if (stayMirrorBtn) stayMirrorBtn.addEventListener("click", () => { if (mirrorBg) mirrorBg.classList.remove("open"); ShelfApp.showToast("Mirror Mode active!"); });
  if (exitMirrorModalBtn) exitMirrorModalBtn.addEventListener("click", () => { setMirrorMode(false); ShelfApp.showToast("Back on the normal shelf!"); });

  document.querySelectorAll(".synth-key").forEach(kbtn => {
    kbtn.addEventListener("click", () => {
      const note = kbtn.dataset.note;
      const freq = parseFloat(kbtn.dataset.freq || "261.63");
      kbtn.classList.add("hit");
      setTimeout(() => kbtn.classList.remove("hit"), 180);
      ShelfAudio.playSparkleChime([freq]);

      synthHistory.push(note);
      if (synthHistory.length > 4) synthHistory.shift();
      if (synthSeqEl) synthSeqEl.textContent = synthHistory.join(" → ");

      if (synthHistory.length === 4 && synthHistory.every((n, i) => n === SECRET_CHORD[i])) {
        synthHistory = [];
        ShelfAudio.playSparkleChime([261.63, 329.63, 392.00, 523.25, 659.25, 783.99]);
        ShelfApp.fireConfetti();
        setMirrorMode(true);
        if (ShelfApp.vaultBg) ShelfApp.vaultBg.classList.remove("open");
        if (mirrorBg) mirrorBg.classList.add("open");
        if (synthSeqEl) synthSeqEl.textContent = "UNLOCKED! Mirror Aisle Active!";
      }
    });
  });

  function applySeasonalLighting() {
    const now = new Date();
    const hr = now.getHours();
    const isNight = (hr >= 20 || hr < 6);
    document.body.classList.toggle("night-mode", isNight);

    const snowLayer = document.getElementById("snowLayer");
    if (snowLayer && now.getMonth() === 11 && !ShelfApp.prefersReducedMotion && snowLayer.children.length === 0) {
      for (let i = 0; i < 16; i++) {
        const flake = document.createElement("span");
        flake.className = "snow-flake";
        flake.style.left = (Math.random() * 98).toFixed(1) + "%";
        flake.style.setProperty("--sdur", (10 + Math.random() * 9).toFixed(1) + "s");
        flake.style.setProperty("--sdelay", (Math.random() * 9).toFixed(1) + "s");
        snowLayer.appendChild(flake);
      }
    }
  }
  applySeasonalLighting();
  renderWonderUI();


})();
