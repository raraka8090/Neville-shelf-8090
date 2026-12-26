(function() {
  const DB_NAME = "neville_collab_portal_v1";
  const STORE_NAME = "creations";
  const FALLBACK_KEY = "neville_collab_fallback_v1";
  const MAX_FILE_BYTES = 8 * 1024 * 1024;
  const VALID_WORLDS = ["poorva", "finn", "duncan"];
  const WORLD_META = {
    poorva: { label: "Poorva's World", icon: "🌹", driveUrl: "https://drive.google.com/drive/folders/1nXDUTJlgZsa0O1iQlNHt5KYo4YbrbNDO", empty: "No creations in Poorva's World yet—add art, a story, or a Taco snapshot!" },
    finn: { label: "Finn's World", icon: "🎮", driveUrl: "https://drive.google.com/drive/folders/1ZH5KXlt6NOg9UbtY3hIzwsyLtTMyt4_k", empty: "No creations in Finn's World yet—drop a game idea, doodle, or synth tune!" },
    duncan: { label: "Duncan's World", icon: "💻", driveUrl: "https://drive.google.com/drive/folders/1wWXrxda6Tcb4P5_S46OKeF3C-DyEQLPZ", empty: "No creations in Duncan's World yet—share a code experiment, 3D model, or contraption!" },
  };

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function validateHttpUrl(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    try {
      const u = new URL(trimmed);
      if (u.protocol === "http:" || u.protocol === "https:") return u.href;
    } catch (e) {}
    return null;
  }

  function sanitizeItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    const world = VALID_WORLDS.includes(raw.world) ? raw.world : "poorva";
    const title = String(raw.title || "").trim().slice(0, 80);
    if (!title) return null;
    const safeLink = validateHttpUrl(raw.link || "");
    const item = {
      id: String(raw.id || ("c_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8))).slice(0, 64),
      world,
      creator: String(raw.creator || "Family").trim().slice(0, 40) || "Family",
      title,
      desc: String(raw.desc || "").trim().slice(0, 600),
      link: safeLink || "",
      createdAt: Number(raw.createdAt) || Date.now(),
      fileName: raw.fileName ? String(raw.fileName).slice(0, 120) : "",
      fileType: raw.fileType ? String(raw.fileType).slice(0, 80) : "",
      fileDataUrl: (typeof raw.fileDataUrl === "string" && raw.fileDataUrl.startsWith("data:")) ? raw.fileDataUrl : "",
    };
    return item;
  }

  let dbPromise = null;
  let useFallback = false;

  function openPortalDB() {
    if (useFallback) return Promise.resolve(null);
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      if (typeof indexedDB === "undefined") {
        useFallback = true;
        resolve(null);
        return;
      }
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: "id" });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => { useFallback = true; resolve(null); };
      } catch (e) {
        useFallback = true;
        resolve(null);
      }
    });
    return dbPromise;
  }

  function readFallback() {
    try {
      const arr = JSON.parse(localStorage.getItem(FALLBACK_KEY) || "[]");
      return Array.isArray(arr) ? arr.map(sanitizeItem).filter(Boolean) : [];
    } catch (e) {
      return [];
    }
  }

  function writeFallback(items) {
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(items));
      return true;
    } catch (e) {
      return false;
    }
  }

  async function dbGetAll() {
    const db = await openPortalDB();
    if (!db) return readFallback();
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve((req.result || []).map(sanitizeItem).filter(Boolean));
        req.onerror = () => resolve(readFallback());
      } catch (e) {
        resolve(readFallback());
      }
    });
  }

  async function dbPut(item) {
    const clean = sanitizeItem(item);
    if (!clean) return false;
    const db = await openPortalDB();
    if (!db) {
      const list = readFallback().filter((x) => x.id !== clean.id);
      list.push(clean);
      return writeFallback(list);
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(clean);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) {
        resolve(false);
      }
    });
  }

  async function dbDelete(id) {
    const db = await openPortalDB();
    if (!db) {
      return writeFallback(readFallback().filter((x) => x.id !== id));
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) {
        resolve(false);
      }
    });
  }

  const portalBtn = document.getElementById("collabPortalBtn");
  const portalBg = document.getElementById("collabPortalBg");
  const closeBtn = document.getElementById("collabCloseBtn");
  const openUploadBtn = document.getElementById("collabOpenUploadBtn");
  const exportBtn = document.getElementById("collabExportBtn");
  const importBtn = document.getElementById("collabImportBtn");
  const importFile = document.getElementById("collabImportFile");
  const worldTabs = Array.from(document.querySelectorAll("#collabWorldTabs .world-card"));
  const gridEl = document.getElementById("collabGrid");
  const statusEl = document.getElementById("collabStatus");
  const worldDriveBtn = document.getElementById("collabWorldDriveBtn");

  const uploadBg = document.getElementById("collabUploadBg");
  const uploadCloseBtn = document.getElementById("collabUploadCloseBtn");
  const cancelBtn = document.getElementById("collabCancelBtn");
  const uploadForm = document.getElementById("collabUploadForm");
  const worldSelect = document.getElementById("collabWorldSelect");
  const creatorInput = document.getElementById("collabCreatorInput");
  const titleInput = document.getElementById("collabTitleInput");
  const descInput = document.getElementById("collabDescInput");
  const linkInput = document.getElementById("collabLinkInput");
  const fileInput = document.getElementById("collabFileInput");

  const previewBg = document.getElementById("collabPreviewBg");
  const previewCloseBtn = document.getElementById("collabPreviewCloseBtn");
  const previewMeta = document.getElementById("collabPreviewMeta");
  const previewTitle = document.getElementById("collabPreviewTitle");
  const previewContent = document.getElementById("collabPreviewContent");

  const BUILT_IN_CREATIONS = [
    {
      id: "featured_doog_files",
      world: "poorva",
      creator: "Poorva",
      title: "The DOOG Files",
      desc: "30-panel comic: \"A neighbourhood mystery (with snacks)\" — starring Poorva, Matt aka Dr. Dubious, Duncan, Finn, and Taco!",
      link: "https://drive.google.com/file/d/1gsl5GgTlxRD8ugpmdo3E5CCcFftL1vEV/view?usp=drivesdk",
      createdAt: 1798156800000,
      featured: true,
      fileName: "",
      fileType: "",
      fileDataUrl: "",
      displayIcon: "🖼️",
    },
    {
      id: "featured_whispers_wattle",
      world: "poorva",
      creator: "Poorva",
      title: "Whispers on Wattle St. — The Great Quadruple Chocolate Incident",
      desc: "Doog Comics Issue #1 — A soothing bedtime story. Do NOT read before bed.",
      link: "https://drive.google.com/file/d/1daKCYwpWn_J8E-Yr4xgbSfT7mCmbQ9Fh/view?usp=drivesdk",
      createdAt: 1798156700000,
      featured: true,
      fileName: "",
      fileType: "",
      fileDataUrl: "",
      displayIcon: "📕",
    },
  ];
  let activeWorld = "poorva";
  let userItems = [];
  let cachedItems = BUILT_IN_CREATIONS.slice();

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg || "";
  }

  function formatDate(ts) {
    try {
      return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    } catch (e) {
      return "";
    }
  }

  function updateCounts() {
    VALID_WORLDS.forEach((w) => {
      const badge = document.querySelector('[data-count-for="' + w + '"]');
      if (badge) badge.textContent = String(cachedItems.filter((i) => i.world === w).length);
    });
  }

  function renderWorld() {
    updateCounts();
    if (worldDriveBtn && WORLD_META[activeWorld]) {
      worldDriveBtn.href = WORLD_META[activeWorld].driveUrl;
      worldDriveBtn.textContent = "📂 Open " + WORLD_META[activeWorld].label + " Folder";
    }
    worldTabs.forEach((btn) => {
      const isActive = btn.getAttribute("data-world") === activeWorld;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
    });
    const list = cachedItems
      .filter((i) => i.world === activeWorld)
      .sort((a, b) => b.createdAt - a.createdAt);

    if (!list.length) {
      const meta = WORLD_META[activeWorld];
      gridEl.innerHTML =
        '<div class="collab-empty">' +
          '<div style="font-size:32px;margin-bottom:8px;">' + meta.icon + '</div>' +
          '<p style="margin:0 0 12px;">' + escHtml(meta.empty) + '</p>' +
          '<button class="p-btn p-btn-primary" type="button" id="collabEmptyAddBtn">+ Add First Creation</button>' +
        '</div>';
      const emptyBtn = document.getElementById("collabEmptyAddBtn");
      if (emptyBtn) emptyBtn.addEventListener("click", () => openUpload(activeWorld));
      return;
    }

    gridEl.innerHTML = list.map((item) => {
      const isImg = item.fileDataUrl && item.fileType.startsWith("image/");
      const isAudio = item.fileDataUrl && item.fileType.startsWith("audio/");
      const isPdf = item.fileDataUrl && item.fileType === "application/pdf";
      const isText = item.fileDataUrl && (item.fileType.startsWith("text/") || /\.(txt|md)$/i.test(item.fileName));
      let thumb = "";
      if (isImg) {
        thumb = '<img class="collab-thumb" data-preview-id="' + escHtml(item.id) + '" src="' + escHtml(item.fileDataUrl) + '" alt="' + escHtml(item.title) + '" />';
      } else {
        const icon = item.displayIcon || (isAudio ? "🎵" : (isPdf ? "📄" : (isText ? "📝" : (item.link ? "🔗" : "✨"))));
        if (item.featured && item.link) {
          thumb = '<a class="collab-thumb-icon" style="text-decoration:none;" href="' + escHtml(item.link) + '" target="_blank" rel="noopener noreferrer" title="Open in Google Drive">' + icon + '</a>';
        } else {
          thumb = '<div class="collab-thumb-icon" data-preview-id="' + escHtml(item.id) + '">' + icon + '</div>';
        }
      }
      const audioHtml = isAudio
        ? '<audio class="collab-audio-mini" controls preload="metadata" src="' + escHtml(item.fileDataUrl) + '"></audio>'
        : "";
      const linkHtml = item.link
        ? '<a class="collab-link" href="' + escHtml(item.link) + '" target="_blank" rel="noopener noreferrer">' + escHtml(item.link) + '</a>'
        : "";
      return (
        '<article class="collab-item">' +
          thumb +
          '<div class="collab-body">' +
            '<div class="collab-meta">' +
              '<span class="collab-creator">' + escHtml(item.creator) + '</span>' +
              '<span>' + escHtml(formatDate(item.createdAt)) + '</span>' +
            '</div>' +
            '<h4 class="collab-title">' + escHtml(item.title) + '</h4>' +
            (item.desc ? '<p class="collab-desc">' + escHtml(item.desc) + '</p>' : "") +
            audioHtml +
            linkHtml +
            '<div class="collab-foot">' +
              (item.featured && item.link
                ? '<a class="p-btn p-drive-link" style="min-height:30px;padding:4px 10px;font-size:11.5px;" href="' + escHtml(item.link) + '" target="_blank" rel="noopener noreferrer">Open on Drive &#8599;</a>'
                : '<button class="p-btn" style="min-height:30px;padding:4px 10px;font-size:11.5px;" type="button" data-preview-id="' + escHtml(item.id) + '">Open / Zoom</button>') +
              (item.featured
                ? '<span class="collab-featured-badge">&#11088; Featured</span>'
                : '<button class="p-btn p-btn-danger" type="button" data-delete-id="' + escHtml(item.id) + '">Delete</button>') +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join("");

    gridEl.querySelectorAll("[data-preview-id]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = el.getAttribute("data-preview-id");
        const found = cachedItems.find((x) => x.id === id);
        if (found) openPreview(found);
      });
    });
    gridEl.querySelectorAll("[data-delete-id]").forEach((el) => {
      el.addEventListener("click", async () => {
        const id = el.getAttribute("data-delete-id");
        await dbDelete(id);
        cachedItems = cachedItems.filter((x) => x.id !== id);
        renderWorld();
        setStatus("Deleted from this device.");
      });
    });
  }

  async function refreshItems() {
    userItems = await dbGetAll();
    const userFiltered = userItems.filter((x) => !BUILT_IN_CREATIONS.some((b) => b.id === x.id));
    cachedItems = BUILT_IN_CREATIONS.concat(userFiltered);
    renderWorld();
  }

  function openPortal() {
    portalBg.classList.add("open");
    refreshItems();
    setStatus(useFallback ? "Using browser storage fallback on this device." : "");
    closeBtn.focus({ preventScroll: true });
  }
  function closePortal() { portalBg.classList.remove("open"); }

  function openUpload(defaultWorld) {
    const w = VALID_WORLDS.includes(defaultWorld) ? defaultWorld : activeWorld;
    worldSelect.value = w;
    try {
      const prof = localStorage.getItem("neville_profile_v1") || "";
      if (prof && prof !== "Matt") creatorInput.value = prof;
      else if (!creatorInput.value) creatorInput.value = w.charAt(0).toUpperCase() + w.slice(1);
    } catch (e) {}
    uploadBg.classList.add("open");
    titleInput.focus({ preventScroll: true });
  }
  function closeUpload() {
    uploadBg.classList.remove("open");
    uploadForm.reset();
  }

  function openPreview(item) {
    previewMeta.textContent = (WORLD_META[item.world] ? WORLD_META[item.world].label : item.world) + " • " + item.creator + " • " + formatDate(item.createdAt);
    previewTitle.textContent = item.title;
    let html = "";
    if (item.fileDataUrl && item.fileType.startsWith("image/")) {
      html += '<div class="p-zoom-toolbar">' +
                '<button class="p-btn" type="button" data-zoom="100">Fit</button>' +
                '<button class="p-btn" type="button" data-zoom="150">1.5&times;</button>' +
                '<button class="p-btn" type="button" data-zoom="220">2.2&times;</button>' +
                '<span style="font-size:11.5px;color:#9db0ce;">Tap image to zoom &bull; Scroll to pan</span>' +
              '</div>' +
              '<div class="p-zoom-stage">' +
                '<img class="p-preview-img-zoom" id="collabZoomImg" src="' + escHtml(item.fileDataUrl) + '" alt="' + escHtml(item.title) + '" />' +
              '</div>';
    } else if (item.fileDataUrl && item.fileType.startsWith("audio/")) {
      html += '<audio controls style="width:100%;margin-bottom:12px;" src="' + escHtml(item.fileDataUrl) + '"></audio>';
    } else if (item.fileDataUrl && item.fileType === "application/pdf") {
      html += '<p style="margin:0 0 12px;"><a class="p-btn p-btn-primary" style="display:inline-flex;align-items:center;text-decoration:none;" download="' + escHtml(item.fileName || "document.pdf") + '" href="' + escHtml(item.fileDataUrl) + '">&#128196; Download PDF (' + escHtml(item.fileName || "file.pdf") + ')</a></p>';
    } else if (item.fileDataUrl) {
      html += '<p style="margin:0 0 12px;"><a class="p-btn p-btn-primary" style="display:inline-flex;align-items:center;text-decoration:none;" download="' + escHtml(item.fileName || "attachment") + '" href="' + escHtml(item.fileDataUrl) + '">&#128206; Download ' + escHtml(item.fileName || "attachment") + '</a></p>';
    }
    if (item.desc) {
      html += '<p style="margin:0 0 12px;line-height:1.5;color:#dbeafe;">' + escHtml(item.desc) + '</p>';
    }
    if (item.link) {
      html += '<p style="margin:0;"><a class="collab-link" href="' + escHtml(item.link) + '" target="_blank" rel="noopener noreferrer">' + escHtml(item.link) + '</a></p>';
    }
    previewContent.innerHTML = html || '<p style="color:#9db0ce;">No extra attachment or note.</p>';
    const zoomImg = document.getElementById("collabZoomImg");
    if (zoomImg) {
      let curZoom = 100;
      const setZoom = (pct) => {
        curZoom = pct;
        if (pct <= 100) {
          zoomImg.classList.remove("zoomed");
          zoomImg.style.width = "";
        } else {
          zoomImg.classList.add("zoomed");
          zoomImg.style.width = pct + "%";
        }
      };
      zoomImg.addEventListener("click", () => setZoom(curZoom > 100 ? 100 : 180));
      previewContent.querySelectorAll("[data-zoom]").forEach((btn) => {
        btn.addEventListener("click", () => setZoom(Number(btn.getAttribute("data-zoom")) || 100));
      });
    }
    previewBg.classList.add("open");
  }
  function closePreview() { previewBg.classList.remove("open"); previewContent.innerHTML = ""; }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read file."));
      reader.readAsDataURL(file);
    });
  }

  portalBtn.addEventListener("click", openPortal);
  closeBtn.addEventListener("click", closePortal);
  portalBg.addEventListener("click", (e) => { if (e.target === portalBg) closePortal(); });
  openUploadBtn.addEventListener("click", () => openUpload(activeWorld));
  uploadCloseBtn.addEventListener("click", closeUpload);
  cancelBtn.addEventListener("click", closeUpload);
  uploadBg.addEventListener("click", (e) => { if (e.target === uploadBg) closeUpload(); });
  previewCloseBtn.addEventListener("click", closePreview);
  previewBg.addEventListener("click", (e) => { if (e.target === previewBg) closePreview(); });

  worldTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeWorld = btn.getAttribute("data-world") || "poorva";
      renderWorld();
    });
  });

  uploadForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const rawLink = linkInput.value.trim();
    const validLink = validateHttpUrl(rawLink);
    if (rawLink && validLink === null) {
      setStatus("Please enter a valid http:// or https:// link URL.");
      linkInput.focus();
      return;
    }
    let fileName = "", fileType = "", fileDataUrl = "";
    const file = fileInput.files && fileInput.files[0];
    if (file) {
      if (file.size > MAX_FILE_BYTES) {
        setStatus("File is larger than 8 MB. Please pick a smaller image, audio, PDF, or text file.");
        return;
      }
      try {
        fileDataUrl = await readFileAsDataUrl(file);
        fileName = file.name;
        fileType = file.type || "application/octet-stream";
      } catch (err) {
        setStatus("Could not read the selected file.");
        return;
      }
    }
    const newItem = {
      id: "c_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
      world: worldSelect.value,
      creator: creatorInput.value.trim() || "Family",
      title: titleInput.value.trim(),
      desc: descInput.value.trim(),
      link: validLink || "",
      createdAt: Date.now(),
      fileName, fileType, fileDataUrl,
    };
    const ok = await dbPut(newItem);
    if (!ok) {
      setStatus("Could not save on this device (storage may be full—try a smaller file).");
      return;
    }
    activeWorld = newItem.world;
    closeUpload();
    await refreshItems();
    setStatus("Saved to " + WORLD_META[newItem.world].label + " on this device!");
  });

  exportBtn.addEventListener("click", async () => {
    const items = (await dbGetAll()).filter((x) => !x.featured);
    const payload = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), items }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "neville-portal-pack-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Exported " + items.length + " creation(s) to .json share pack!");
  });

  importBtn.addEventListener("click", () => importFile.click());
  importFile.addEventListener("change", async () => {
    const file = importFile.files && importFile.files[0];
    importFile.value = "";
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const incoming = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.items) ? parsed.items : null);
      if (!incoming) throw new Error("Invalid share pack format.");
      const existing = await dbGetAll();
      const existingIds = new Set(existing.map((x) => x.id));
      let added = 0;
      for (const raw of incoming) {
        const clean = sanitizeItem(raw);
        if (!clean || existingIds.has(clean.id)) continue;
        const ok = await dbPut(clean);
        if (ok) { existingIds.add(clean.id); added++; }
      }
      await refreshItems();
      setStatus("Imported " + added + " new creation(s)!");
    } catch (err) {
      setStatus("Import failed: please select a valid .json portal share pack.");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (previewBg.classList.contains("open")) closePreview();
      else if (uploadBg.classList.contains("open")) closeUpload();
      else if (portalBg.classList.contains("open")) closePortal();
    }
  });

  // Expose tiny helper for automated tests only if needed via window
  window.__nevilleCollabTest = { validateHttpUrl, sanitizeItem, builtInCount: BUILT_IN_CREATIONS.length, builtInIds: BUILT_IN_CREATIONS.map(b => b.id) };
})();
