(function() {
  "use strict";

  const ShelfApp = window.ShelfApp;
  const ShelfAudio = window.ShelfAudio;
  if (!ShelfApp) return;

  const passportBtn = document.getElementById("passportBtn");
  const passportCount = document.getElementById("passportCount");
  const passportBg = document.getElementById("passportBg");
  const closePassport = document.getElementById("closePassport");
  const passportCardName = document.getElementById("passportCardName");
  const passportCardStats = document.getElementById("passportCardStats");
  const passportGrid = document.getElementById("passportGrid");
  const printPassportBtn = document.getElementById("printPassportBtn");

  const SHELF_HINTS = {
    trevor: "Top shelf, far left beside Neville",
    neville: "Top shelf, left side with wand",
    poorva: "Top shelf, left-center holding Taco",
    duncan: "Top shelf, beside Poorva",
    finn: "Top shelf, beside Duncan & green Creeper",
    drone_top: "Hovering above Finn's shoulder",
    mech: "Top shelf, towering chrome guardian",
    ken_bramble: "Top shelf, center-left on a step stool",
    walter_finch: "Top shelf, center next to Ken Bramble",
    safari_monkey: "Top shelf, center in a pith helmet",
    tilly_hound: "Top shelf, center-right expedition scout",
    jester: "Top shelf, stitched violet trickster",
    shadow_scout: "Top shelf, right-center cloaked blade",
    fish_exec: "Top shelf, sharp navy suit",
    boss_1: "Top shelf, armored shadow warden",
    dark_sorcerer: "Top shelf, far right in violet mist",
    architect: "Top shelf, far right with golden key",
    chicken: "Middle-left cubby with sunglasses chicks",
    bugs: "Lower-left cavern cubby",
    trolleys: "Middle-right cubby with rogue carts",
    vex: "Lower-right vault cubby, silent in dark cloak",
    frogaletto: "Lower-right vault cubby with brass spiders"
  };

  function getMetList() {
    const p = ShelfApp.getProfileData();
    if (!Array.isArray(p.metChars)) p.metChars = [];
    return p.metChars;
  }

  function updatePassportPill() {
    const met = getMetList();
    if (passportCount) passportCount.textContent = `${met.length}/22`;
    if (passportBtn) passportBtn.classList.toggle("complete", met.length >= 22);
  }

  function renderPassport() {
    const p = ShelfApp.getProfileData();
    const met = getMetList();
    const chars = ShelfApp.getCharsData ? ShelfApp.getCharsData() : {};
    const ids = Object.keys(chars);
    const total = ids.length || 22;

    if (passportCardName) passportCardName.textContent = ShelfApp.state.profile;
    if (passportCardStats) {
      const booksDone = (p.finished || []).length;
      const relicsDone = (p.relics || []).length;
      const duelBest = p.duelBest || 0;
      passportCardStats.innerHTML =
        `<span class="pass-stat"><strong>${booksDone}/8</strong> Books</span>` +
        `<span class="pass-stat"><strong>${met.length}/${total}</strong> Characters</span>` +
        `<span class="pass-stat"><strong>${relicsDone}/6</strong> Relics</span>` +
        `<span class="pass-stat"><strong>${duelBest}</strong> Duel Best</span>`;
    }

    if (!passportGrid) return;
    const frag = document.createDocumentFragment();
    ids.forEach((cid) => {
      const ch = chars[cid];
      const unlocked = met.includes(cid);
      const card = document.createElement("div");
      card.className = "pass-sticker" + (unlocked ? " unlocked" : " locked");

      const icon = document.createElement("div");
      icon.className = "pass-icon";
      icon.textContent = unlocked ? (ch.icon || "✨") : "❓";

      const nm = document.createElement("div");
      nm.className = "pass-name";
      nm.textContent = unlocked ? ch.name : "Undiscovered";

      const role = document.createElement("div");
      role.className = "pass-role";
      role.textContent = unlocked ? (ch.role || "Shelf Character") : (SHELF_HINTS[cid] || "Tap figures on the shelf to collect!");

      card.appendChild(icon);
      card.appendChild(nm);
      card.appendChild(role);

      if (unlocked && ShelfAudio) {
        const hi = document.createElement("button");
        hi.type = "button";
        hi.className = "pass-hi-btn";
        hi.innerHTML = cid === "vex" ? "&#10024; Chime" : "&#128266; Say Hi";
        hi.addEventListener("click", () => {
          ShelfAudio.speakCharacterGreeting(cid, ch);
        });
        card.appendChild(hi);
      }
      frag.appendChild(card);
    });
    passportGrid.innerHTML = "";
    passportGrid.appendChild(frag);
  }

  function openPassport() {
    if (!passportBg) return;
    if (ShelfApp.charsReady) {
      ShelfApp.charsReady.then(() => {
        renderPassport();
        passportBg.classList.add("open");
        if (closePassport) closePassport.focus({ preventScroll: true });
      });
    } else {
      renderPassport();
      passportBg.classList.add("open");
    }
  }

  function closePassportModal() {
    if (passportBg) passportBg.classList.remove("open");
  }

  if (passportBtn) passportBtn.addEventListener("click", openPassport);
  if (closePassport) closePassport.addEventListener("click", closePassportModal);
  if (passportBg) passportBg.addEventListener("click", (ev) => { if (ev.target === passportBg) closePassportModal(); });
  if (printPassportBtn) printPassportBtn.addEventListener("click", () => window.print());

  window.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && passportBg && passportBg.classList.contains("open")) closePassportModal();
  });

  ShelfApp.onRenderProfile(updatePassportPill);
  ShelfApp.onCharacterMet = function(charId) {
    const met = getMetList();
    if (!met.includes(charId)) {
      met.push(charId);
      ShelfApp.saveState();
      updatePassportPill();
      if (met.length === 22) {
        ShelfApp.fireConfetti();
        ShelfApp.showToast("All 22 Shelf Characters Met! Passport Complete!", 3600);
      }
    }
  };
  updatePassportPill();
})();
