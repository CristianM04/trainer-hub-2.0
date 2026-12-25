// UI: toast, suono click, tab, modali, banner completamento, splash e modale info esercizi

let toastTimeout = null;

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("show"), 2200);
}

let bubbleAudioCtx = null;

function playBubblePop() {
  if (!state?.settings?.sound) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!bubbleAudioCtx) bubbleAudioCtx = new AudioCtx();
    if (bubbleAudioCtx.state === "suspended") {
      bubbleAudioCtx.resume().catch(() => {});
    }

    const now = bubbleAudioCtx.currentTime;
    const osc = bubbleAudioCtx.createOscillator();
    const gain = bubbleAudioCtx.createGain();

    // Classico "pop": frequenza che scende veloce + inviluppo cortissimo
    osc.type = "sine";
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.055);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    osc.connect(gain);
    gain.connect(bubbleAudioCtx.destination);

    osc.start(now);
    osc.stop(now + 0.07);
  } catch (e) {}
}

// Delegazione globale: suona su bottoni, chip, tab e controlli interattivi
document.addEventListener(
  "pointerdown",
  (event) => {
    const target = event.target.closest(
      "button, .btn, .chip, .icon-btn, .info-btn, [role='button'], input[type='checkbox'], select"
    );
    if (!target || target.disabled) return;
    playBubblePop();
  },
  { passive: true }
);

function switchTab(screenId) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");
  document.getElementById("navHome").classList.toggle("active", screenId === "mainScreen");
  document.getElementById("navPlanner").classList.toggle("active", screenId === "plannerScreen");
  if (screenId === "plannerScreen") renderPlanner();
}

function openModal(id) { document.getElementById(id).classList.add("open"); }
function closeModal(id) { document.getElementById(id).classList.remove("open"); }
function handleBackdropClick(event, id) { if (event.target.id === id) closeModal(id); }

function openProfileView() {
  document.getElementById("profileModalTitle").textContent = "Profilo";
  document.getElementById("profileView").classList.remove("hidden");
  document.getElementById("settingsView").classList.add("hidden");
}

function openSettingsView() {
  document.getElementById("profileModalTitle").textContent = "Impostazioni";
  document.getElementById("profileView").classList.add("hidden");
  document.getElementById("settingsView").classList.remove("hidden");
}

function openAddModal(tab = "exercises") {
  document.getElementById("newWorkoutOrder").value = state.workouts.length + 1;
  switchModalTab(tab);
  renderCatalog();
  openModal("addModal");
}

function openAddExercisesForWorkout(workoutId) {
  if (workoutId) {
    state.activeWorkoutId = workoutId;
    saveState();
    renderWorkoutsDropdown();
    renderExercises();
  }
  openAddModal("exercises");
}

function switchModalTab(tab) {
  document.getElementById("tabExercises").classList.toggle("active", tab === "exercises");
  document.getElementById("tabNewWorkout").classList.toggle("active", tab === "workout");
  document.getElementById("modalExercisesContent").classList.toggle("hidden", tab !== "exercises");
  document.getElementById("modalWorkoutContent").classList.toggle("hidden", tab !== "workout");
}

let workoutCompleteHideTimer = null;
let workoutCompleteResetTimer = null;

function ensureWorkoutCompleteBanner() {
  let banner = document.getElementById("workoutCompleteBanner");
  if (banner) return banner;

  banner = document.createElement("div");
  banner.id = "workoutCompleteBanner";
  banner.className = "workout-complete-banner";
  banner.setAttribute("role", "status");
  banner.setAttribute("aria-live", "polite");
  banner.innerHTML = `
    <div class="workout-complete-row">
      <div class="workout-complete-badge" aria-hidden="true">✓</div>
      <div class="workout-complete-text">
        <div class="workout-complete-title">Allenamento completato!</div>
        <div class="workout-complete-sub">Tutti gli esercizi della scheda conclusi</div>
      </div>
    </div>
    <div class="workout-complete-progress" aria-hidden="true">
      <div class="workout-complete-progress-fill"></div>
    </div>
  `;
  document.body.appendChild(banner);
  return banner;
}

function showWorkoutCompleteBanner(prSummary = []) {
  const banner = ensureWorkoutCompleteBanner();
  const fill = banner.querySelector(".workout-complete-progress-fill");
  const sub = banner.querySelector(".workout-complete-sub");

  if (sub) {
    if (Array.isArray(prSummary) && prSummary.length > 0) {
      const names = prSummary.slice(0, 2).map(p => p.name).join(", ");
      const extra = prSummary.length > 2 ? ` +${prSummary.length - 2}` : "";
      const label = prSummary.length === 1 ? "1 nuovo PR" : `${prSummary.length} nuovi PR`;
      sub.textContent = `🏆 ${label}: ${names}${extra}`;
    } else {
      sub.textContent = "Tutti gli esercizi della scheda conclusi";
    }
  }

  clearTimeout(workoutCompleteHideTimer);
  clearTimeout(workoutCompleteResetTimer);

  // Ripristina istantaneamente alla posizione iniziale a sinistra prima di rientrare
  banner.classList.add("is-resetting");
  banner.classList.remove("is-visible", "is-exiting");
  if (fill) {
    fill.classList.add("is-resetting");
    fill.classList.remove("is-draining");
  }
  void banner.offsetWidth;

  banner.classList.remove("is-resetting");
  if (fill) fill.classList.remove("is-resetting");
  void banner.offsetWidth;

  banner.classList.add("is-visible");
  if (fill) fill.classList.add("is-draining");

  workoutCompleteHideTimer = setTimeout(() => {
    banner.classList.remove("is-visible");
    banner.classList.add("is-exiting");

    workoutCompleteResetTimer = setTimeout(() => {
      banner.classList.add("is-resetting");
      banner.classList.remove("is-exiting");
      if (fill) {
        fill.classList.add("is-resetting");
        fill.classList.remove("is-draining");
      }
      void banner.offsetWidth;
      banner.classList.remove("is-resetting");
      if (fill) fill.classList.remove("is-resetting");
    }, 520);
  }, 4000);
}

function hideSplashScreen() {
  const splash = document.getElementById("splashScreen");
  if (!splash) return;
  splash.classList.add("hide");
  setTimeout(() => splash.remove(), 500);
}

let infoRenderToken = 0;

function resolveExerciseMediaUrl(path) {
  if (!path) return "";
  if (/^(https?:|data:|\.\/|\/)/i.test(path)) return path;
  return REPDB_BASE_URL + path.replace(/^\/+/, "");
}

function createRepDbCreditEl(id) {
  const p = document.createElement("p");
  p.id = id;
  p.style.cssText = "font-size:0.72rem;line-height:1.35;color:#6b7280;text-align:center;margin:0;";
  const link = document.createElement("a");
  link.href = REPDB_ATTRIBUTION_URL;
  link.target = "_blank";
  link.rel = "noopener noreferrer nofollow";
  link.textContent = REPDB_ATTRIBUTION_TEXT;
  link.style.cssText = "color:#6b7280;text-decoration:underline;text-underline-offset:2px;";
  p.appendChild(link);
  return p;
}

function ensureRepDbAttribution() {
  const infoPopup = document.querySelector("#infoModal .modal-popup");
  if (infoPopup && !document.getElementById("repdbInfoCredit")) {
    infoPopup.appendChild(createRepDbCreditEl("repdbInfoCredit"));
  }
  const profileView = document.getElementById("profileView");
  if (profileView && !document.getElementById("repdbProfileCredit")) {
    const credit = createRepDbCreditEl("repdbProfileCredit");
    credit.style.marginTop = "14px";
    profileView.appendChild(credit);
  }
}

function showInfoFallback(stage, message) {
  const span = document.createElement("span");
  span.style.cssText = "color:#6b7280;font-size:.85rem;text-align:center;padding:0 12px;";
  span.textContent = message;
  stage.replaceChildren(span);
}

function createExerciseMediaFigure(src, altText, label, onError) {
  const figure = document.createElement("figure");
  figure.style.cssText = "flex:1;min-width:0;height:100%;margin:0;position:relative;display:flex;align-items:center;justify-content:center;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e5e7eb;";

  const img = document.createElement("img");
  img.src = src;
  img.alt = altText;
  img.loading = "eager";
  img.decoding = "async";
  img.style.cssText = "width:100%;height:100%;object-fit:contain;display:block;";
  img.onerror = onError;
  figure.appendChild(img);

  if (label) {
    const caption = document.createElement("figcaption");
    caption.textContent = label;
    caption.style.cssText = "position:absolute;bottom:4px;left:50%;transform:translateX(-50%);background:rgba(17,24,39,0.72);color:#ffffff;font-size:10px;font-weight:700;padding:1px 7px;border-radius:999px;line-height:1.4;pointer-events:none;letter-spacing:0.02em;";
    figure.appendChild(caption);
  }

  return figure;
}

let currentInfoExerciseName = "";

function switchInfoModalTab(tab = "media") {
  const mediaView = document.getElementById("infoMediaView");
  const historyView = document.getElementById("infoHistoryView");
  const mediaTab = document.getElementById("infoTabMedia");
  const historyTab = document.getElementById("infoTabHistory");

  if (mediaTab) mediaTab.classList.toggle("active", tab === "media");
  if (historyTab) historyTab.classList.toggle("active", tab === "history");
  if (mediaView) mediaView.classList.toggle("hidden", tab !== "media");
  if (historyView) historyView.classList.toggle("hidden", tab !== "history");

  if (tab === "history" && currentInfoExerciseName && typeof renderExerciseHistoryView === "function") {
    renderExerciseHistoryView(currentInfoExerciseName);
  }
}

function openExerciseInfo(event, name, initialTab = "media") {
  if (event) event.stopPropagation();
  ensureRepDbAttribution();

  currentInfoExerciseName = name;
  const token = ++infoRenderToken;
  const stage = document.getElementById("infoAnimationStage");
  const tip = EXERCISE_TIPS[name] || "Mantieni il movimento controllato per tutta la durata della serie.";
  const entry = EXERCISE_MEDIA[name];

  document.getElementById("infoModalTitle").textContent = name;
  document.getElementById("infoModalTip").textContent = tip;

  if (typeof renderExerciseHistoryView === "function") {
    renderExerciseHistoryView(name);
  }
  switchInfoModalTab(initialTab);

  if (!stage) {
    openModal("infoModal");
    return;
  }

  const frames = [];
  if (typeof entry === "string") {
    frames.push({ src: resolveExerciseMediaUrl(entry), label: "" });
  } else if (entry && entry.start && entry.peak) {
    frames.push({ src: resolveExerciseMediaUrl(entry.start), label: "Start" });
    frames.push({ src: resolveExerciseMediaUrl(entry.peak), label: "Peak" });
  } else if (entry && (entry.main || entry.start || entry.peak)) {
    frames.push({ src: resolveExerciseMediaUrl(entry.main || entry.start || entry.peak), label: "" });
  }

  if (frames.length === 0) {
    showInfoFallback(stage, "Media non collegato per questo esercizio. Usa il suggerimento tecnico qui sotto.");
    openModal("infoModal");
    return;
  }

  const handleOfflineError = () => {
    if (token !== infoRenderToken) return;
    showInfoFallback(stage, "Media non disponibile offline. Usa il suggerimento tecnico qui sotto.");
  };

  if (frames.length === 2) {
    const grid = document.createElement("div");
    grid.style.cssText = "width:100%;height:100%;display:flex;gap:8px;padding:6px;box-sizing:border-box;align-items:stretch;";
    frames.forEach((frame) => {
      grid.appendChild(createExerciseMediaFigure(frame.src, `${name} (${frame.label})`, frame.label, handleOfflineError));
    });
    stage.replaceChildren(grid);
  } else {
    const img = document.createElement("img");
    img.src = frames[0].src;
    img.alt = name;
    img.loading = "eager";
    img.decoding = "async";
    img.style.cssText = "max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;display:block;";
    img.onerror = handleOfflineError;
    stage.replaceChildren(img);
  }

  openModal("infoModal");
}
