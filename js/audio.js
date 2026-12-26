(function() {
  "use strict";

  const MUSIC_MODES = ["mysterious", "epic", "xmas", "doog", "silent"];
  let _hooks = {
    getState: () => ({ musicMode: "mysterious" }),
    saveState: () => {},
    updateMusicUI: () => {},
    getLightningFlash: () => document.getElementById("lightningFlash"),
    getMusicBar: () => document.getElementById("musicBar"),
  };

  function getState() { return _hooks.getState(); }
  function saveState() { _hooks.saveState(); }
  function updateMusicUI() { _hooks.updateMusicUI(); }

  // ---- 5-Mode Web Audio Sound Engine (Mysterious | Epic | Xmas | Taco doog | Silent) ----
  let audioCtx = null;
  let masterGain = null;
  let mysGain = null;
  let epicGain = null;
  let xmasGain = null;
  let doogGain = null;
  let noiseBuf = null;
  let mysStarted = false;
  let epicTimer = null;
  let xmasTimer = null;
  let doogTimer = null;
  let activeMusicRunning = false;

  const MYS_SCALE = [293.66, 349.23, 440.00, 523.25, 659.25, 392.00, 466.16, 587.33];
  let mysStep = 0;

  const EPIC_CHORDS = [
    { bass: 130.81, arp: [261.63, 329.63, 392.00, 523.25, 659.25, 523.25, 392.00, 329.63] },
    { bass: 196.00, arp: [293.66, 392.00, 493.88, 587.33, 783.99, 587.33, 493.88, 392.00] },
    { bass: 220.00, arp: [261.63, 329.63, 440.00, 523.25, 659.25, 523.25, 440.00, 329.63] },
    { bass: 174.61, arp: [261.63, 349.23, 440.00, 523.25, 698.46, 523.25, 440.00, 349.23] }
  ];
  let epicStep = 0;

  const XMAS_MELODY = [
    659.25, 659.25, 659.25, 0,
    659.25, 659.25, 659.25, 0,
    659.25, 783.99, 523.25, 587.33, 659.25, 0, 0, 0,
    698.46, 698.46, 698.46, 698.46,
    698.46, 659.25, 659.25, 659.25,
    659.25, 587.33, 587.33, 659.25, 587.33, 0, 783.99, 0
  ];
  let xmasStep = 0;
  let doogStep = 0;

  function isMuted() { return getState().musicMode === "silent"; }

  function triggerLightningFlash() {
    const lightningFlash = _hooks.getLightningFlash(); if (!lightningFlash) return;
    lightningFlash.classList.remove("strike");
    void lightningFlash.offsetWidth;
    lightningFlash.classList.add("strike");
  }

  let audioUnlocked = false;
  const MASTER_LEVEL = 0.62;

  function enablePlaybackSession() {
    if (typeof navigator !== "undefined" && navigator.audioSession) {
      try { navigator.audioSession.type = "playback"; } catch (e) {}
    }
  }

  function unlockSilentBuffer(ctx) {
    if (audioUnlocked || !ctx) return;
    try {
      const buf = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
      audioUnlocked = true;
    } catch (e) {}
  }

  function ensureAudio() {
    enablePlaybackSession();
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = (getState().musicMode === "silent") ? 0.0001 : MASTER_LEVEL;
      if (typeof audioCtx.createDynamicsCompressor === "function") {
        const comp = audioCtx.createDynamicsCompressor();
        comp.threshold.value = -10;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.008;
        comp.release.value = 0.16;
        masterGain.connect(comp);
        comp.connect(audioCtx.destination);
      } else {
        masterGain.connect(audioCtx.destination);
      }
      mysGain = audioCtx.createGain(); mysGain.gain.value = 0.0001; mysGain.connect(masterGain);
      epicGain = audioCtx.createGain(); epicGain.gain.value = 0.0001; epicGain.connect(masterGain);
      xmasGain = audioCtx.createGain(); xmasGain.gain.value = 0.0001; xmasGain.connect(masterGain);
      doogGain = audioCtx.createGain(); doogGain.gain.value = 0.0001; doogGain.connect(masterGain);
      const len = Math.floor(audioCtx.sampleRate * 0.2);
      noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (audioCtx.state === "suspended") {
      try { audioCtx.resume().catch(() => {}); } catch (e) {}
    }
    unlockSilentBuffer(audioCtx);
    return audioCtx;
  }

  function startMysteriousLoops() {
    if (mysStarted) return;
    mysStarted = true;
    // Brighter, warmer, gently upbeat enchanted-library pad (Dm9 voicing)
    const lp = audioCtx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 520;
    const padGain = audioCtx.createGain(); padGain.gain.value = 0.16;
    lp.connect(padGain); padGain.connect(mysGain);
    [146.83, 174.61, 220.00, 329.63].forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;
      osc.detune.value = idx === 1 ? -3 : (idx === 2 ? 4 : (idx === 3 ? -5 : 0));
      osc.connect(lp); osc.start();
    });
    const lfo = audioCtx.createOscillator(); const lfoGain = audioCtx.createGain();
    lfo.frequency.value = 0.11; lfoGain.gain.value = 140;
    lfo.connect(lfoGain); lfoGain.connect(lp.frequency); lfo.start();

    // Playful bouncing pizzicato / marimba-style arpeggio groove (~390 ms curious skip)
    const MYS_ARP = [
      293.66, 349.23, 440.00, 523.25, 659.25, 587.33, 440.00, 392.00,
      329.63, 392.00, 493.88, 587.33, 659.25, 523.25, 440.00, 349.23
    ];
    let arpStep = 0;
    const playPlayfulStep = () => {
      if (getState().musicMode !== "mysterious" || !audioCtx || audioCtx.state !== "running") return;
      const t = audioCtx.currentTime;
      const freq = MYS_ARP[arpStep % MYS_ARP.length];
      const beat = arpStep % 4;
      arpStep++;

      // Warm marimba/pizzicato pluck
      const osc = audioCtx.createOscillator();
      const over = audioCtx.createOscillator();
      const env = audioCtx.createGain();
      osc.type = "triangle"; over.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      over.frequency.setValueAtTime(freq * 2, t);
      const og = audioCtx.createGain(); og.gain.value = 0.22;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(beat === 0 ? 0.21 : 0.15, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(env); over.connect(og); og.connect(env);
      env.connect(mysGain);
      osc.start(t); over.start(t); osc.stop(t + 0.39); over.stop(t + 0.39);

      // Gentle curious woodblock / brushed tick groove on alternating beats
      if (noiseBuf && (beat === 1 || beat === 3)) {
        const nSrc = audioCtx.createBufferSource(); nSrc.buffer = noiseBuf;
        const bp = audioCtx.createBiquadFilter(); bp.type = "bandpass";
        bp.frequency.value = beat === 1 ? 2600 : 3400; bp.Q.value = 2.8;
        const ne = audioCtx.createGain();
        ne.gain.setValueAtTime(0.0001, t);
        ne.gain.linearRampToValueAtTime(0.032, t + 0.004);
        ne.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
        nSrc.connect(bp); bp.connect(ne); ne.connect(mysGain);
        nSrc.start(t); nSrc.stop(t + 0.07);
      }

      // Soft warm plucked bass on beat 0
      if (beat === 0) {
        const bOsc = audioCtx.createOscillator(); const bEnv = audioCtx.createGain();
        bOsc.type = "sine";
        const bFreq = ((Math.floor(arpStep / 8) % 2 === 0) ? 146.83 : 130.81);
        bOsc.frequency.setValueAtTime(bFreq, t);
        bEnv.gain.setValueAtTime(0.0001, t);
        bEnv.gain.linearRampToValueAtTime(0.16, t + 0.012);
        bEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        bOsc.connect(bEnv); bEnv.connect(mysGain);
        bOsc.start(t); bOsc.stop(t + 0.45);
      }
    };
    playPlayfulStep();
    setInterval(playPlayfulStep, 390);

    // Sparkling enchanted bell chime every ~4.2 s
    setInterval(() => {
      if (getState().musicMode !== "mysterious" || !audioCtx || audioCtx.state !== "running") return;
      const t = audioCtx.currentTime;
      const chimeFreq = [1174.66, 1318.51, 1046.50, 1567.98][mysStep % 4];
      mysStep++;
      const osc = audioCtx.createOscillator(); const env = audioCtx.createGain();
      osc.type = "sine"; osc.frequency.setValueAtTime(chimeFreq, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.085, t + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      osc.connect(env); env.connect(mysGain);
      osc.start(t); osc.stop(t + 1.9);
    }, 4200);
  }

  function startEpicLoop() {
    if (epicTimer) return;
    const playEpicStep = () => {
      if (getState().musicMode !== "epic" || !audioCtx || audioCtx.state !== "running") return;
      const t = audioCtx.currentTime;
      const chord = EPIC_CHORDS[Math.floor(epicStep / 8) % EPIC_CHORDS.length];
      const stepInBar = epicStep % 8; epicStep++;
      if (stepInBar % 2 === 0) {
        const bOsc = audioCtx.createOscillator(); const bFilt = audioCtx.createBiquadFilter(); const bEnv = audioCtx.createGain();
        bOsc.type = "sawtooth"; bOsc.frequency.setValueAtTime(chord.bass * 0.5, t);
        bFilt.type = "lowpass"; bFilt.frequency.setValueAtTime(420, t); bFilt.frequency.exponentialRampToValueAtTime(160, t + 0.28);
        bEnv.gain.setValueAtTime(0.001, t); bEnv.gain.linearRampToValueAtTime(0.16, t + 0.015); bEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
        bOsc.connect(bFilt); bFilt.connect(bEnv); bEnv.connect(epicGain); bOsc.start(t); bOsc.stop(t + 0.36);
      }
      if (stepInBar === 0 || stepInBar === 4) {
        const kOsc = audioCtx.createOscillator(); const kEnv = audioCtx.createGain();
        kOsc.type = "sine"; kOsc.frequency.setValueAtTime(118, t); kOsc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        kEnv.gain.setValueAtTime(0.001, t); kEnv.gain.linearRampToValueAtTime(0.24, t + 0.008); kEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        kOsc.connect(kEnv); kEnv.connect(epicGain); kOsc.start(t); kOsc.stop(t + 0.24);
      }
      if (noiseBuf && stepInBar % 2 === 1) {
        const nSrc = audioCtx.createBufferSource(); nSrc.buffer = noiseBuf;
        const hp = audioCtx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 5200;
        const nEnv = audioCtx.createGain();
        nEnv.gain.setValueAtTime(0.0001, t); nEnv.gain.linearRampToValueAtTime(0.045, t + 0.005); nEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
        nSrc.connect(hp); hp.connect(nEnv); nEnv.connect(epicGain); nSrc.start(t); nSrc.stop(t + 0.09);
      }
      const aOsc = audioCtx.createOscillator(); const aEnv = audioCtx.createGain();
      aOsc.type = "triangle"; aOsc.frequency.setValueAtTime(chord.arp[stepInBar], t);
      aEnv.gain.setValueAtTime(0.0001, t); aEnv.gain.linearRampToValueAtTime(0.11, t + 0.02); aEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      aOsc.connect(aEnv); aEnv.connect(epicGain); aOsc.start(t); aOsc.stop(t + 0.38);
    };
    playEpicStep();
    epicTimer = setInterval(playEpicStep, 240);
  }

  function startXmasLoop() {
    if (xmasTimer) return;
    const playXmasStep = () => {
      if (getState().musicMode !== "xmas" || !audioCtx || audioCtx.state !== "running") return;
      const t = audioCtx.currentTime;
      const note = XMAS_MELODY[xmasStep % XMAS_MELODY.length];
      const beat = xmasStep % 4; xmasStep++;
      if (note > 0) {
        const o = audioCtx.createOscillator(); const e = audioCtx.createGain();
        o.type = "sine"; o.frequency.setValueAtTime(note, t);
        e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.13, t + 0.015); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
        o.connect(e); e.connect(xmasGain); o.start(t); o.stop(t + 0.75);
        const h = audioCtx.createOscillator(); const he = audioCtx.createGain();
        h.type = "triangle"; h.frequency.setValueAtTime(note * 2, t);
        he.gain.setValueAtTime(0.0001, t); he.gain.linearRampToValueAtTime(0.032, t + 0.01); he.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
        h.connect(he); he.connect(xmasGain); h.start(t); h.stop(t + 0.35);
      }
      if (noiseBuf) {
        const s = audioCtx.createBufferSource(); s.buffer = noiseBuf;
        const hp = audioCtx.createBiquadFilter(); hp.type = "bandpass"; hp.frequency.value = 6800; hp.Q.value = 2.2;
        const se = audioCtx.createGain();
        se.gain.setValueAtTime(0.0001, t); se.gain.linearRampToValueAtTime(beat === 0 ? 0.055 : 0.032, t + 0.006); se.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
        s.connect(hp); hp.connect(se); se.connect(xmasGain); s.start(t); s.stop(t + 0.12);
      }
      if (beat === 0) {
        const bFreq = (Math.floor((xmasStep - 1) / 8) % 2 === 0) ? 130.81 : 174.61;
        const bo = audioCtx.createOscillator(); const be = audioCtx.createGain();
        bo.type = "triangle"; bo.frequency.value = bFreq;
        be.gain.setValueAtTime(0.0001, t); be.gain.linearRampToValueAtTime(0.09, t + 0.04); be.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
        bo.connect(be); be.connect(xmasGain); bo.start(t); bo.stop(t + 1.15);
      }
    };
    playXmasStep();
    xmasTimer = setInterval(playXmasStep, 275);
  }

  function startDoogLoop() {
    if (doogTimer) return;
    const PATTERN = [1, 0, 1, 0, 1, 0, 2, 0];
    const PITCHES = [92.5, 92.5, 110.0, 92.5, 82.41, 92.5, 123.47, 92.5];
    const playDoogStep = () => {
      if (getState().musicMode !== "doog" || !audioCtx || audioCtx.state !== "running") return;
      const t = audioCtx.currentTime;
      const idx = doogStep % PATTERN.length;
      const hit = PATTERN[idx];
      const baseF = PITCHES[doogStep % PITCHES.length];
      doogStep++;
      if (hit === 1) {
        const o = audioCtx.createOscillator(); const f = audioCtx.createBiquadFilter(); const e = audioCtx.createGain();
        o.type = "sawtooth"; o.frequency.setValueAtTime(baseF * 1.45, t); o.frequency.exponentialRampToValueAtTime(baseF * 0.72, t + 0.19);
        f.type = "lowpass"; f.frequency.setValueAtTime(520, t); f.frequency.exponentialRampToValueAtTime(175, t + 0.21); f.Q.value = 3.2;
        e.gain.setValueAtTime(0.001, t); e.gain.linearRampToValueAtTime(0.28, t + 0.012); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
        o.connect(f); f.connect(e); e.connect(doogGain); o.start(t); o.stop(t + 0.28);
      } else if (hit === 2) {
        const w = audioCtx.createOscillator(); const we = audioCtx.createGain();
        w.type = "triangle"; w.frequency.setValueAtTime(560, t); w.frequency.exponentialRampToValueAtTime(360, t + 0.09);
        we.gain.setValueAtTime(0.001, t); we.gain.linearRampToValueAtTime(0.14, t + 0.008); we.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        w.connect(we); we.connect(doogGain); w.start(t); w.stop(t + 0.14);
      }
      if (idx % 2 === 1 && noiseBuf) {
        const s = audioCtx.createBufferSource(); s.buffer = noiseBuf;
        const bp = audioCtx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1800; bp.Q.value = 2.5;
        const se = audioCtx.createGain();
        se.gain.setValueAtTime(0.0001, t); se.gain.linearRampToValueAtTime(0.05, t + 0.004); se.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
        s.connect(bp); bp.connect(se); se.connect(doogGain); s.start(t); s.stop(t + 0.065);
      }
    };
    playDoogStep();
    doogTimer = setInterval(playDoogStep, 230);
  }


  // ---- Speak "doog" three times in 3 distinct voices (iOS Safari safe!) ----
  let dogBarkTimer = null;
  function stopDogSpeech() {
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    if (dogBarkTimer) { clearTimeout(dogBarkTimer); dogBarkTimer = null; }
    const musicBar = _hooks.getMusicBar(); const db = musicBar && musicBar.querySelector('[data-music="doog"]');
    if (db) db.classList.remove("barking");
  }

  function speakThreeDoogs() {
    if (!("speechSynthesis" in window) || isMuted()) return;
    stopDogSpeech();
    const musicBar = _hooks.getMusicBar(); const db = musicBar && musicBar.querySelector('[data-music="doog"]');
    if (db) db.classList.add("barking");

    const allVoices = (window.speechSynthesis.getVoices && window.speechSynthesis.getVoices()) || [];
    const enVoices = allVoices.filter(v => /^en/i.test(v.lang || ""));
    const pool = enVoices.length >= 3 ? enVoices : allVoices;

    // Pick up to 3 distinct voices when available + unmistakably different pitch/rate
    const specs = [
      { text: "doog", pitch: 0.45, rate: 0.85, voiceIdx: 0 },
      { text: "doog", pitch: 1.05, rate: 1.05, voiceIdx: Math.min(1, Math.max(0, pool.length - 1)) },
      { text: "doog", pitch: 1.85, rate: 1.25, voiceIdx: Math.min(2, Math.max(0, pool.length - 1)) }
    ];

    let step = 0;
    const speakNext = () => {
      if (getState().musicMode !== "doog" || isMuted() || step >= specs.length) {
        if (db) db.classList.remove("barking");
        return;
      }
      const sp = specs[step++];
      const u = new SpeechSynthesisUtterance(sp.text);
      if (pool.length && pool[sp.voiceIdx]) u.voice = pool[sp.voiceIdx];
      u.lang = "en-US";
      u.pitch = sp.pitch;
      u.rate = sp.rate;
      u.volume = 1.0;
      u.onend = () => { dogBarkTimer = setTimeout(speakNext, 140); };
      u.onerror = () => { dogBarkTimer = setTimeout(speakNext, 140); };
      try { window.speechSynthesis.speak(u); } catch (e) { if (db) db.classList.remove("barking"); }
    };
    speakNext();
  }


  function applyMusicMode(mode, fromGesture) {
    if (!MUSIC_MODES.includes(mode)) mode = "mysterious";
    getState().musicMode = mode;
    saveState();
    updateMusicUI();
    if (mode !== "doog") stopDogSpeech();
    if (mode === "silent") { fadeMusicOut(250); return; }
    if (!fromGesture && !activeMusicRunning) return;

    const ctx = ensureAudio();
    if (!ctx || !masterGain) return;
    activeMusicRunning = true;
    startMysteriousLoops();
    startEpicLoop();
    startXmasLoop();
    startDoogLoop();

    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(MASTER_LEVEL, now + 0.28);
    [
      [mysGain, mode === "mysterious"],
      [epicGain, mode === "epic"],
      [xmasGain, mode === "xmas"],
      [doogGain, mode === "doog"]
    ].forEach(([g, on]) => {
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
      g.gain.linearRampToValueAtTime(on ? 1.0 : 0.0001, now + 0.35);
    });
    if (mode === "doog" && fromGesture) speakThreeDoogs();
  }

  function playLightningSnap(intensity) {
    if (!audioCtx || !noiseBuf) return;
    const t = audioCtx.currentTime;
    const level = intensity || 1.0;
    const snapSrc = audioCtx.createBufferSource(); snapSrc.buffer = noiseBuf;
    const bp = audioCtx.createBiquadFilter(); bp.type = "bandpass";
    bp.frequency.setValueAtTime(2400, t); bp.frequency.exponentialRampToValueAtTime(900, t + 0.06); bp.Q.value = 1.6;
    const snapGain = audioCtx.createGain();
    snapGain.gain.setValueAtTime(0.0001, t); snapGain.gain.linearRampToValueAtTime(0.085 * level, t + 0.004); snapGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    snapSrc.connect(bp); bp.connect(snapGain); snapGain.connect(audioCtx.destination);
    snapSrc.start(t); snapSrc.stop(t + 0.085);

    const rLen = Math.floor(audioCtx.sampleRate * 0.72);
    const rBuf = audioCtx.createBuffer(1, rLen, audioCtx.sampleRate);
    const rData = rBuf.getChannelData(0);
    for (let i = 0; i < rLen; i++) rData[i] = Math.random() * 2 - 1;
    const rSrc = audioCtx.createBufferSource(); rSrc.buffer = rBuf;
    const lp = audioCtx.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(68, t + 0.62);
    const rGain = audioCtx.createGain();
    rGain.gain.setValueAtTime(0.0001, t); rGain.gain.linearRampToValueAtTime(0.09 * level, t + 0.03); rGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
    rSrc.connect(lp); lp.connect(rGain); rGain.connect(audioCtx.destination);
    rSrc.start(t); rSrc.stop(t + 0.72);
  }

  function playSfx(kind) {
    triggerLightningFlash();
    if (isMuted()) return;
    const ctx = ensureAudio();
    if (!ctx || !masterGain) return;
    const t = ctx.currentTime;
    if (kind === "vault") {
      playLightningSnap(1.25);
      [293.66, 440.0, 587.33].forEach((f, idx) => {
        const o = ctx.createOscillator(); const e = ctx.createGain();
        o.type = "triangle"; o.frequency.value = f;
        const st = t + 0.06 + idx * 0.09;
        e.gain.setValueAtTime(0.0001, st); e.gain.linearRampToValueAtTime(0.075, st + 0.04); e.gain.exponentialRampToValueAtTime(0.0001, st + 0.95);
        o.connect(e); e.connect(ctx.destination); o.start(st); o.stop(st + 1.0);
      });
      return;
    }
    playLightningSnap(kind === "open" ? 0.85 : 0.72);
  }

  function pauseMusicSessionOnly() {
    stopDogSpeech();
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.18);
  }

  function fadeMusicOut(ms) {
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(0.0001, now + (ms || 240) / 1000);
  }

  // ---- Lazy-Loaded Series-Voice MP3 Character Greetings (22 clips in /audio/characters/) ----
  let activeGreetSource = null;
  let activeGreetHtmlAudio = null;
  let greetDuckTimer = null;
  let greetSeq = 0;
  const decodedGreetBuffers = {};
  const pendingGreetLoads = {};

  function stopActiveGreeting() {
    greetSeq++;
    if (activeGreetSource) {
      try { activeGreetSource.onended = null; activeGreetSource.stop(); } catch (e) {}
      activeGreetSource = null;
    }
    if (activeGreetHtmlAudio) {
      try { activeGreetHtmlAudio.pause(); activeGreetHtmlAudio.currentTime = 0; } catch (e) {}
      activeGreetHtmlAudio = null;
    }
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    if (typeof stopDogSpeech === "function") stopDogSpeech();
    clearGreetingDuck();
  }

  window._napDuckMusic = duckMusicForGreeting;
  function duckMusicForGreeting(duck) {
    if (!audioCtx || !masterGain || getState().musicMode === "silent") return;
    try {
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.linearRampToValueAtTime(duck ? 0.14 : MASTER_LEVEL, now + (duck ? 0.06 : 0.32));
    } catch (e) {}
  }

  function clearGreetingDuck() {
    if (greetDuckTimer) { clearTimeout(greetDuckTimer); greetDuckTimer = null; }
    duckMusicForGreeting(false);
  }

  function fallbackSpeakGreeting(meta) {
    if (!meta || !meta.text || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
      clearGreetingDuck();
      return;
    }
    try {
      const u = new SpeechSynthesisUtterance(meta.text);
      u.lang = meta.lang || "en-GB";
      u.volume = 1.0;
      u.onend = clearGreetingDuck;
      u.onerror = clearGreetingDuck;
      greetDuckTimer = setTimeout(clearGreetingDuck, 3800);
      window.speechSynthesis.speak(u);
    } catch (e) {
      clearGreetingDuck();
    }
  }

  function fallbackPlayHtmlAudio(audioUrl, meta, seq) {
    if (!audioUrl) { fallbackSpeakGreeting(meta); return; }
    try {
      const audio = new Audio(audioUrl);
      audio.volume = 1.0;
      activeGreetHtmlAudio = audio;
      duckMusicForGreeting(true);
      const done = () => {
        if (activeGreetHtmlAudio === audio) activeGreetHtmlAudio = null;
        clearGreetingDuck();
      };
      audio.addEventListener("ended", done, { once: true });
      audio.addEventListener("error", () => {
        if (seq !== greetSeq) return;
        done();
        fallbackSpeakGreeting(meta);
      }, { once: true });
      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          if (seq !== greetSeq) return;
          done();
          fallbackSpeakGreeting(meta);
        });
      }
    } catch (e) {
      fallbackSpeakGreeting(meta);
    }
  }

  function decodeBufferCompat(ctx, ab) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const ok = (buf) => { if (!settled) { settled = true; resolve(buf); } };
      const fail = (err) => { if (!settled) { settled = true; reject(err); } };
      try {
        const res = ctx.decodeAudioData(ab, ok, fail);
        if (res && typeof res.then === "function") res.then(ok, fail);
      } catch (e) {
        fail(e);
      }
    });
  }

  function speakCharacterGreeting(charId, charEntry) {
    const meta = (charEntry && charEntry.greeting) || {
      text: "Hello from the shelf!", anim: "char-hop", lang: "en-GB"
    };
    const audioUrl = (charEntry && charEntry.audio) || ("audio/characters/" + charId + ".mp3");
    stopActiveGreeting();
    const seq = greetSeq;
    enablePlaybackSession();
    const ctx = ensureAudio();
    if (!ctx || typeof ctx.decodeAudioData !== "function") {
      fallbackPlayHtmlAudio(audioUrl, meta, seq);
      return;
    }

    const playBuf = (buf) => {
      if (seq !== greetSeq) return;
      try {
        duckMusicForGreeting(true);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const g = ctx.createGain();
        g.gain.value = 1.35;
        src.connect(g);
        g.connect(ctx.destination);
        activeGreetSource = src;
        src.onended = () => {
          if (activeGreetSource === src) activeGreetSource = null;
          clearGreetingDuck();
        };
        greetDuckTimer = setTimeout(clearGreetingDuck, Math.ceil((buf.duration || 4) * 1000) + 450);
        src.start(0);
      } catch (e) {
        fallbackPlayHtmlAudio(audioUrl, meta, seq);
      }
    };

    if (decodedGreetBuffers[charId]) {
      playBuf(decodedGreetBuffers[charId]);
      return;
    }

    if (!pendingGreetLoads[charId]) {
      pendingGreetLoads[charId] = fetch(audioUrl)
        .then(res => {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.arrayBuffer();
        })
        .then(ab => decodeBufferCompat(ctx, ab))
        .then(decoded => {
          decodedGreetBuffers[charId] = decoded;
          delete pendingGreetLoads[charId];
          return decoded;
        })
        .catch(err => {
          delete pendingGreetLoads[charId];
          throw err;
        });
    }

    pendingGreetLoads[charId]
      .then(decoded => playBuf(decoded))
      .catch(() => {
        if (seq === greetSeq) fallbackPlayHtmlAudio(audioUrl, meta, seq);
      });
  }

  function playSparkleChime(freqs) {
    try {
      const ctx = ensureAudio();
      if (!ctx || !masterGain) return;
      const list = freqs || [587.33, 880, 1174.66];
      const base = ctx.currentTime;
      list.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = idx % 2 === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f, base + idx * 0.085);
        env.gain.setValueAtTime(0.0001, base + idx * 0.085);
        env.gain.linearRampToValueAtTime(0.28, base + idx * 0.085 + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, base + idx * 0.085 + 0.65);
        osc.connect(env); env.connect(masterGain);
        osc.start(base + idx * 0.085); osc.stop(base + idx * 0.085 + 0.68);
      });
    } catch (e) {}
  }

  function armFirstGesture() {
    enablePlaybackSession();
    if (audioCtx && audioCtx.state === "suspended") {
      try { audioCtx.resume().catch(() => {}); } catch (e) {}
      unlockSilentBuffer(audioCtx);
    }
    if (!isMuted() && !activeMusicRunning) {
      applyMusicMode(getState().musicMode, true);
    }
  }

  window.ShelfAudio = {
    init(hooks) {
      _hooks = Object.assign(_hooks, hooks || {});
    },
    isMuted,
    ensureAudio,
    enablePlaybackSession,
    unlockSilentBuffer,
    applyMusicMode,
    playSfx,
    playSparkleChime,
    pauseMusicSessionOnly,
    fadeMusicOut,
    duckMusicForGreeting,
    stopActiveGreeting,
    speakCharacterGreeting,
    stopDogSpeech,
    armFirstGesture,
  };
})();
