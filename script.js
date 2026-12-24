const SCHEMA_VERSION = 1;
const DAYS_OF_WEEK = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];

const EXERCISE_CATALOG = [
  { name: "Panca piana bilanciere", group: "Petto" },
  { name: "Panca inclinata bilanciere", group: "Petto" },
  { name: "Panca inclinata manubri", group: "Petto" },
  { name: "Chest press", group: "Petto" },
  { name: "Croci ai cavi", group: "Petto" },
  { name: "Croci manubri panca piana", group: "Petto" },
  { name: "Dip alle parallele (petto)", group: "Petto" },
  { name: "Piegamenti sulle braccia", group: "Petto" },
  { name: "Lat machine presa larga", group: "Dorso" },
  { name: "Lat machine presa inversa", group: "Dorso" },
  { name: "Trazioni alla sbarra", group: "Dorso" },
  { name: "Rematore bilanciere", group: "Dorso" },
  { name: "Pulley basso", group: "Dorso" },
  { name: "Rematore manubrio singolo", group: "Dorso" },
  { name: "Pullover ai cavi", group: "Dorso" },
  { name: "Squat bilanciere", group: "Gambe" },
  { name: "Stacco da terra", group: "Gambe" },
  { name: "Leg press 45°", group: "Gambe" },
  { name: "Affondi con manubri", group: "Gambe" },
  { name: "Leg extension", group: "Gambe" },
  { name: "Leg curl sdraiato", group: "Gambe" },
  { name: "Stacco rumeno", group: "Gambe" },
  { name: "Hip thrust", group: "Gambe" },
  { name: "Calf raise in piedi", group: "Gambe" },
  { name: "Military press bilanciere", group: "Spalle" },
  { name: "Lento avanti manubri", group: "Spalle" },
  { name: "Alzate laterali manubri", group: "Spalle" },
  { name: "Alzate posteriori", group: "Spalle" },
  { name: "Face pull ai cavi", group: "Spalle" },
  { name: "Shoulder press macchina", group: "Spalle" },
  { name: "Curl bilanciere EZ", group: "Bicipiti" },
  { name: "Curl alternato manubri", group: "Bicipiti" },
  { name: "Curl a martello", group: "Bicipiti" },
  { name: "Curl su panca Scott", group: "Bicipiti" },
  { name: "Curl ai cavi bassi", group: "Bicipiti" },
  { name: "Push down corda", group: "Tricipiti" },
  { name: "French press bilanciere", group: "Tricipiti" },
  { name: "Estensioni sopra la testa", group: "Tricipiti" },
  { name: "Panca presa stretta", group: "Tricipiti" },
  { name: "Crunch ai cavi", group: "Addome" },
  { name: "Leg raise alla sbarra", group: "Addome" },
  { name: "Plank con disco", group: "Addome" },
  { name: "Crunch", group: "Addome" }
];

const STICKMAN_AVATAR = "data:image/svg+xml;utf8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' +
  '<rect width="96" height="96" rx="48" fill="#e5e7eb"/>' +
  '<circle cx="48" cy="27" r="10" fill="#ffffff" stroke="#4b5563" stroke-width="4.5"/>' +
  '<line x1="48" y1="37" x2="48" y2="63" stroke="#4b5563" stroke-width="4.5" stroke-linecap="round"/>' +
  '<line x1="27" y1="47" x2="69" y2="47" stroke="#4b5563" stroke-width="4.5" stroke-linecap="round"/>' +
  '<line x1="48" y1="63" x2="33" y2="83" stroke="#4b5563" stroke-width="4.5" stroke-linecap="round"/>' +
  '<line x1="48" y1="63" x2="63" y2="83" stroke="#4b5563" stroke-width="4.5" stroke-linecap="round"/>' +
  '</svg>'
);

const defaultState = {
  schemaVersion: SCHEMA_VERSION,
  accounts: [
    { name: "Utente 1", email: "utente1@trainerhub.it", avatar: STICKMAN_AVATAR },
    { name: "Utente 2", email: "utente2@trainerhub.it", avatar: STICKMAN_AVATAR }
  ],
  activeAccountIndex: 0,
  settings: { sound: true, autoTimer: false, unit: "kg", defaultRest: 90 },
  workouts: [
    {
      id: "w1",
      order: 1,
      day: "Lunedì",
      name: "Dorso, Bicipiti & Spalle",
      exercises: [
        { name: "Lat machine presa larga", group: "Dorso", sets: 4, reps: "8-10", weight: 70, done: false },
        { name: "Pulley basso", group: "Dorso", sets: 3, reps: "10", weight: 60, done: false },
        { name: "Curl bilanciere EZ", group: "Bicipiti", sets: 3, reps: "12", weight: 30, done: false }
      ]
    }
  ],
  activeWorkoutId: "w1"
};

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem("trainerHubState"));
    if (!parsed || !Array.isArray(parsed.workouts) || parsed.workouts.length === 0) return defaultState;
    return {
      ...defaultState,
      ...parsed,
      schemaVersion: SCHEMA_VERSION,
      settings: { ...defaultState.settings, ...(parsed.settings || {}) },
      accounts: Array.isArray(parsed.accounts) && parsed.accounts.length ? parsed.accounts : defaultState.accounts
    };
  } catch (e) {
    return defaultState;
  }
}

let state = loadState();
let toastTimeout = null;

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("show"), 2200);
}

function saveState() {
  localStorage.setItem("trainerHubState", JSON.stringify(state));
}

let timerTotal = Number(state.settings.defaultRest) || 90;
let timerSeconds = timerTotal;
let timerInterval = null;
let isRunning = false;

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function updateTimerDisplay() {
  document.getElementById("timerDisplay").textContent = formatTime(timerSeconds);
  const statusEl = document.getElementById("timerStatus");
  statusEl.textContent = isRunning ? "In corso" : "Pronto";
  statusEl.classList.toggle("is-running", isRunning);
  const pct = timerTotal > 0 ? Math.max(0, Math.min(100, (timerSeconds / timerTotal) * 100)) : 0;
  document.getElementById("timerProgressBar").style.width = `${pct}%`;
}

function setTimerPreset(sec) {
  stopTimer();
  timerTotal = sec;
  timerSeconds = sec;
  updateTimerDisplay();
  document.querySelectorAll(".chip").forEach(c => {
    c.classList.toggle("active", c.textContent === sec + "s");
  });
}

function toggleTimer() {
  if (isRunning) {
    stopTimer();
  } else {
    isRunning = true;
    document.getElementById("startTimerBtn").textContent = "Pausa";
    updateTimerDisplay();
    timerInterval = setInterval(() => {
      if (timerSeconds > 0) {
        timerSeconds--;
        updateTimerDisplay();
      } else {
        stopTimer();
        if (state.settings.sound) playBeep();
        if (navigator.vibrate) navigator.vibrate([160, 80, 160]);
        showToast("Recupero terminato!");
      }
    }, 1000);
  }
}

function stopTimer() {
  clearInterval(timerInterval);
  isRunning = false;
  document.getElementById("startTimerBtn").textContent = "Avvia";
  updateTimerDisplay();
}

function resetTimer() {
  stopTimer();
  timerTotal = Number(state.settings.defaultRest) || 90;
  timerSeconds = timerTotal;
  updateTimerDisplay();
}

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch (e) {}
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

document.getElementById("openProfileBtn").onclick = () => {
  openProfileView();
  openModal("profileModal");
};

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

document.getElementById("openAddModalBtn").onclick = () => openAddModal("exercises");

function switchModalTab(tab) {
  document.getElementById("tabExercises").classList.toggle("active", tab === "exercises");
  document.getElementById("tabNewWorkout").classList.toggle("active", tab === "workout");
  document.getElementById("modalExercisesContent").classList.toggle("hidden", tab !== "exercises");
  document.getElementById("modalWorkoutContent").classList.toggle("hidden", tab !== "workout");
}

function getSortedWorkouts() {
  return [...state.workouts].sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99));
}

function renderWorkoutsDropdown() {
  const select = document.getElementById("workoutSelect");
  select.innerHTML = "";
  getSortedWorkouts().forEach(w => {
    const opt = document.createElement("option");
    opt.value = w.id;
    opt.textContent = `#${w.order || 1} • ${w.name} (${w.day || "Senza giorno"})`;
    if (w.id === state.activeWorkoutId) opt.selected = true;
    select.appendChild(opt);
  });
}

let showCompletedExercisesWorkoutId = null;
let completionRevealTimer = null;

function changeActiveWorkout() {
  clearTimeout(completionRevealTimer);
  completionRevealTimer = null;
  showCompletedExercisesWorkoutId = null;
  state.activeWorkoutId = document.getElementById("workoutSelect").value;
  saveState();
  renderExercises();
}

function getActiveWorkout() {
  return state.workouts.find(w => w.id === state.activeWorkoutId) || state.workouts[0];
}

function updateWorkoutSummary(workout) {
  const exercises = workout ? workout.exercises : [];
  const total = exercises.length;
  const doneCount = exercises.filter(e => e.done).length;
  const volume = exercises.reduce((acc, ex) => {
    const sets = Number(ex.sets) || 0;
    const weight = Number(ex.weight) || 0;
    return acc + (sets * weight);
  }, 0);

  document.getElementById("workoutProgressText").textContent = `${doneCount}/${total} completati`;
  document.getElementById("workoutVolumeText").textContent = `Volume: ${volume} ${state.settings.unit}`;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
  document.getElementById("workoutProgressFill").style.width = `${pct}%`;
}

function revealCompletedWorkoutExercises() {
  const workout = getActiveWorkout();
  if (!workout) return;
  showCompletedExercisesWorkoutId = workout.id;
  renderExercises();
}

function resetWorkoutProgress() {
  const workout = getActiveWorkout();
  if (!workout) return;
  clearTimeout(completionRevealTimer);
  completionRevealTimer = null;
  showCompletedExercisesWorkoutId = null;
  workout.exercises.forEach(ex => { ex.done = false; });
  saveState();
  renderExercises();
  showToast("Scheda azzerata");
}

function renderExercises(animateDoneIn = false) {
  const container = document.getElementById("exerciseList");
  const workout = getActiveWorkout();
  container.classList.remove("is-completing");
  container.innerHTML = "";
  updateWorkoutSummary(workout);

  if (!workout || workout.exercises.length === 0) {
    container.innerHTML = `<div class="empty-state">Nessun esercizio in questa scheda.<br>Premi <b>+</b> in alto a sinistra per aggiungerne.</div>`;
    return;
  }

  const allDone = workout.exercises.every(e => e.done);
  if (allDone && showCompletedExercisesWorkoutId !== workout.id) {
    const doneEl = document.createElement("div");
    doneEl.className = animateDoneIn ? "workout-done-state is-entering" : "workout-done-state";
    doneEl.innerHTML = `
      <div class="workout-done-icon" aria-hidden="true">✔</div>
      <div class="workout-done-title">Scheda completata</div>
      <div class="workout-done-actions">
        <button type="button" class="btn btn-secondary btn-sm" onclick="revealCompletedWorkoutExercises()">Mostra esercizi</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="resetWorkoutProgress()">Ricomincia</button>
      </div>
    `;
    container.appendChild(doneEl);
    if (animateDoneIn) {
      requestAnimationFrame(() => {
        doneEl.classList.remove("is-entering");
      });
    }
    return;
  }

  if (!allDone && showCompletedExercisesWorkoutId === workout.id) {
    showCompletedExercisesWorkoutId = null;
  }

  workout.exercises.forEach((ex, index) => {
    const div = document.createElement("div");
    div.className = "exercise-item";
    div.innerHTML = `
      <div class="exercise-top">
        <div>
          <div class="exercise-group">${ex.group}</div>
          <div style="display:flex;align-items:center;gap:6px;">
            <div class="exercise-name ${ex.done ? "is-done" : ""}">${ex.name}</div>
            <button type="button" class="info-btn" onclick='openExerciseInfo(event, ${JSON.stringify(ex.name)})' title="Vedi esecuzione">i</button>
          </div>
        </div>
        <button class="icon-btn" onclick="removeExercise(${index})" title="Rimuovi">×</button>
      </div>
      <div class="exercise-details">
        <span>Serie</span>
        <input type="number" value="${ex.sets}" onchange="updateExerciseField(${index}, 'sets', this.value)" />
        <span>Rip</span>
        <input type="text" value="${ex.reps}" onchange="updateExerciseField(${index}, 'reps', this.value)" />
        <span>${state.settings.unit}</span>
        <input type="number" value="${ex.weight}" onchange="updateExerciseField(${index}, 'weight', this.value)" />
        <input type="checkbox" class="done-checkbox" ${ex.done ? "checked" : ""} onchange="toggleExerciseDone(${index}, this.checked)" />
      </div>
    `;
    container.appendChild(div);
  });
}

function updateExerciseField(index, field, val) {
  const workout = getActiveWorkout();
  workout.exercises[index][field] = val;
  saveState();
  updateWorkoutSummary(workout);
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

function showWorkoutCompleteBanner() {
  const banner = ensureWorkoutCompleteBanner();
  const fill = banner.querySelector(".workout-complete-progress-fill");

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

function toggleExerciseDone(index, checked) {
  const workout = getActiveWorkout();
  const wasAllDone = workout.exercises.length > 0 && workout.exercises.every(e => e.done);
  workout.exercises[index].done = checked;
  const isNowAllDone = workout.exercises.length > 0 && workout.exercises.every(e => e.done);
  saveState();

  clearTimeout(completionRevealTimer);
  completionRevealTimer = null;

  if (checked && !wasAllDone && isNowAllDone) {
    showCompletedExercisesWorkoutId = null;
    updateWorkoutSummary(workout);
    showWorkoutCompleteBanner();

    const container = document.getElementById("exerciseList");
    const items = container ? container.querySelectorAll(".exercise-item") : [];
    const nameEl = items[index] ? items[index].querySelector(".exercise-name") : null;
    if (nameEl) nameEl.classList.add("is-done");

    if (container && items.length > 0) {
      container.classList.add("is-completing");
      const targetWorkoutId = workout.id;
      completionRevealTimer = setTimeout(() => {
        completionRevealTimer = null;
        if (getActiveWorkout().id === targetWorkoutId) {
          renderExercises(true);
        }
      }, 340);
    } else {
      renderExercises(true);
    }
  } else {
    renderExercises();
  }

  if (checked && state.settings.autoTimer) {
    resetTimer();
    toggleTimer();
  }
}

function removeExercise(index) {
  const workout = getActiveWorkout();
  workout.exercises.splice(index, 1);
  saveState();
  renderExercises();
  showToast("Esercizio rimosso");
}

function renderPlanner() {
  const list = document.getElementById("plannerList");
  list.innerHTML = "";

  getSortedWorkouts().forEach(w => {
    const card = document.createElement("div");
    card.className = "planner-card";
    const dayOptions = DAYS_OF_WEEK.map(d =>
      `<option value="${d}" ${w.day === d ? "selected" : ""}>${d}</option>`
    ).join("");

    card.innerHTML = `
      <div class="planner-row-top">
        <div class="order-badge-wrap">
          <span class="order-label">N°</span>
          <input type="number" class="order-input" min="1" value="${w.order || 1}" onchange="updateWorkoutMeta('${w.id}', 'order', this.value)" />
        </div>
        <input type="text" class="planner-name-input" value="${w.name}" onchange="updateWorkoutMeta('${w.id}', 'name', this.value)" />
        <button type="button" class="btn-add-workout-ex" onclick="openAddExercisesForWorkout('${w.id}')" title="Aggiungi esercizi">+</button>
      </div>
      <div class="planner-row-bottom">
        <select class="planner-day-select" onchange="updateWorkoutMeta('${w.id}', 'day', this.value)">
          ${dayOptions}
        </select>
        <span class="planner-count">${w.exercises.length} es.</span>
        <button class="btn btn-secondary btn-sm" onclick="openWorkoutFromPlanner('${w.id}')">Apri</button>
        <button class="icon-btn" onclick="deleteWorkoutById('${w.id}')" title="Elimina scheda">🗑️</button>
      </div>
    `;
    list.appendChild(card);
  });
}

function updateWorkoutMeta(id, field, value) {
  const w = state.workouts.find(item => item.id === id);
  if (!w) return;
  w[field] = field === "order" ? Number(value) || 1 : value;
  saveState();
  renderWorkoutsDropdown();
  if (field === "order") renderPlanner();
}

function openWorkoutFromPlanner(id) {
  state.activeWorkoutId = id;
  saveState();
  renderWorkoutsDropdown();
  renderExercises();
  switchTab("mainScreen");
}

function deleteWorkoutById(id) {
  if (state.workouts.length <= 1) return showToast("Mantieni almeno una scheda");
  if (!confirm("Vuoi eliminare questa scheda?")) return;
  state.workouts = state.workouts.filter(w => w.id !== id);
  if (state.activeWorkoutId === id) state.activeWorkoutId = state.workouts[0].id;
  saveState();
  renderWorkoutsDropdown();
  renderExercises();
  renderPlanner();
  showToast("Scheda eliminata");
}

function renderCatalog() {
  const search = document.getElementById("searchExercise").value.toLowerCase();
  const group = document.getElementById("filterGroup").value;
  const list = document.getElementById("catalogList");
  list.innerHTML = "";

  const filtered = EXERCISE_CATALOG.filter(item =>
    item.name.toLowerCase().includes(search) && (group === "Tutti" || item.group === group)
  );

  filtered.forEach(item => {
    const row = document.createElement("div");
    row.className = "catalog-item";
    row.innerHTML = `
      <div>
        <div style="display:flex;align-items:center;gap:6px;">
          <div class="catalog-name">${item.name}</div>
          <button type="button" class="info-btn" onclick='openExerciseInfo(event, ${JSON.stringify(item.name)})' title="Vedi esecuzione">i</button>
        </div>
        <div class="catalog-group">${item.group}</div>
      </div>
      <button class="btn btn-primary btn-sm" onclick='addExerciseToWorkout(${JSON.stringify(item.name)}, ${JSON.stringify(item.group)})'>Aggiungi</button>
    `;
    list.appendChild(row);
  });
}

function addExerciseToWorkout(name, group) {
  const workout = getActiveWorkout();
  if (!workout) return showToast("Crea prima una scheda");
  workout.exercises.push({ name, group, sets: 3, reps: "10", weight: 20, done: false });
  saveState();
  renderExercises();
  renderPlanner();
  closeModal("addModal");
  showToast(`Aggiunto: ${name}`);
}

function createNewWorkout() {
  const nameInput = document.getElementById("newWorkoutName");
  const orderInput = document.getElementById("newWorkoutOrder");
  const dayInput = document.getElementById("newWorkoutDay");
  const name = nameInput.value.trim();
  if (!name) return showToast("Inserisci un nome per la scheda");

  const newId = "w_" + Date.now();
  state.workouts.push({
    id: newId,
    order: Number(orderInput.value) || state.workouts.length + 1,
    day: dayInput.value,
    name,
    exercises: []
  });
  state.activeWorkoutId = newId;
  nameInput.value = "";
  saveState();
  renderWorkoutsDropdown();
  renderExercises();
  renderPlanner();
  closeModal("addModal");
  showToast("Nuova scheda creata");
}

function deleteCurrentWorkout() { deleteWorkoutById(state.activeWorkoutId); }

function renderProfile() {
  const acc = state.accounts[state.activeAccountIndex];
  if (!acc) return;
  const avatar = acc.avatar && acc.avatar.startsWith("data:image/svg+xml") ? acc.avatar : STICKMAN_AVATAR;
  document.getElementById("headerAvatar").src = avatar;
  document.getElementById("profileAvatar").src = avatar;
  document.getElementById("profileName").textContent = acc.name;
  document.getElementById("profileEmail").textContent = acc.email;
}

function switchAccount() {
  state.activeAccountIndex = (state.activeAccountIndex + 1) % state.accounts.length;
  saveState();
  renderProfile();
  showToast("Account: " + state.accounts[state.activeAccountIndex].name);
}

function logout() {
  showToast("Disconnesso da " + state.accounts[state.activeAccountIndex].name);
  closeModal("profileModal");
}

function deleteProfile() {
  if (!confirm("Sei sicuro di voler eliminare definitivamente il profilo e tutti i dati salvati?")) return;
  localStorage.removeItem("trainerHubState");
  location.reload();
}

function saveSettings() {
  state.settings.sound = document.getElementById("soundToggle").checked;
  state.settings.autoTimer = document.getElementById("autoTimerToggle").checked;
  state.settings.unit = document.getElementById("unitSelect").value;
  state.settings.defaultRest = Number(document.getElementById("defaultRestInput").value) || 90;
  saveState();
  renderExercises();
  resetTimer();
  showToast("Impostazioni salvate");
}

function applySettings() {
  document.getElementById("soundToggle").checked = state.settings.sound;
  document.getElementById("autoTimerToggle").checked = state.settings.autoTimer;
  document.getElementById("unitSelect").value = state.settings.unit;
  document.getElementById("defaultRestInput").value = state.settings.defaultRest;
}

function exportBackupJson() {
  try {
    const raw = localStorage.getItem("trainerHubState") || JSON.stringify(state);
    const pretty = JSON.stringify(JSON.parse(raw), null, 2);
    const blob = new Blob([pretty], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `trainer-hub-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Backup JSON esportato");
  } catch (e) {
    showToast("Errore durante l'esportazione");
  }
}

function importBackupJson(event) {
  const input = event && event.target;
  const file = input && input.files && input.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ""));
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.workouts) || parsed.workouts.length === 0) {
        throw new Error("Formato non valido");
      }
      if (!confirm("Importare questo backup sostituirà i dati attuali. Continuare?")) {
        if (input) input.value = "";
        return;
      }
      localStorage.setItem("trainerHubState", JSON.stringify(parsed));
      state = loadState();
      saveState();
      applySettings();
      renderProfile();
      renderWorkoutsDropdown();
      renderExercises();
      renderPlanner();
      resetTimer();
      showToast("Backup importato con successo");
    } catch (e) {
      showToast("File JSON non valido");
    } finally {
      if (input) input.value = "";
    }
  };
  reader.onerror = () => {
    showToast("Impossibile leggere il file");
    if (input) input.value = "";
  };
  reader.readAsText(file);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

applySettings();
renderProfile();
renderWorkoutsDropdown();
renderExercises();
updateTimerDisplay();

function hideSplashScreen() {
  const splash = document.getElementById("splashScreen");
  if (!splash) return;
  splash.classList.add("hide");
  setTimeout(() => splash.remove(), 500);
}

window.addEventListener("DOMContentLoaded", () => {
  setTimeout(hideSplashScreen, 1200);
});
setTimeout(hideSplashScreen, 2600);

const REPDB_BASE_URL = "https://cdn.jsdelivr.net/gh/RepDB/exercise-dataset@240f80216db18050f19d9cd8402ca126476d2b96/";
const REPDB_ATTRIBUTION_TEXT = "Exercise data by RepDB (repdb.co)";
const REPDB_ATTRIBUTION_URL = "https://repdb.co";

// Mappatura verificata verso RepDB/exercise-dataset (exercises.json @ 240f8021)
const EXERCISE_MEDIA = {
  // Petto (8)
  "Panca piana bilanciere": { id: "bench-press", start: "images/flat/bench-press-start.webp", peak: "images/flat/bench-press-peak.webp" },
  "Panca inclinata bilanciere": { id: "incline-bench-press", start: "images/flat/incline-bench-press-start.webp", peak: "images/flat/incline-bench-press-peak.webp" },
  "Panca inclinata manubri": { id: "incline-db-press", start: "images/flat/incline-db-press-start.webp", peak: "images/flat/incline-db-press-peak.webp" },
  "Chest press": { id: "chest-press-machine", start: "images/flat/chest-press-machine-start.webp", peak: "images/flat/chest-press-machine-peak.webp" },
  "Croci ai cavi": { id: "cable-fly", start: "images/flat/cable-fly-start.webp", peak: "images/flat/cable-fly-peak.webp" },
  "Croci manubri panca piana": { id: "db-fly", start: "images/flat/db-fly-start.webp", peak: "images/flat/db-fly-peak.webp" },
  "Dip alle parallele (petto)": { id: "dips", start: "images/flat/dips-start.webp", peak: "images/flat/dips-peak.webp" },
  "Piegamenti sulle braccia": { id: "push-up", start: "images/flat/push-up-start.webp", peak: "images/flat/push-up-peak.webp" },
  // Dorso (7)
  "Lat machine presa larga": { id: "lat-pulldown", start: "images/flat/lat-pulldown-start.webp", peak: "images/flat/lat-pulldown-peak.webp" },
  "Lat machine presa inversa": { id: "reverse-grip-lat-pulldown", start: "images/flat/reverse-grip-lat-pulldown-start.webp", peak: "images/flat/reverse-grip-lat-pulldown-peak.webp" },
  "Trazioni alla sbarra": { id: "pull-up", start: "images/flat/pull-up-start.webp", peak: "images/flat/pull-up-peak.webp" },
  "Rematore bilanciere": { id: "barbell-row", start: "images/flat/barbell-row-start.webp", peak: "images/flat/barbell-row-peak.webp" },
  "Pulley basso": { id: "seated-cable-row", start: "images/flat/seated-cable-row-start.webp", peak: "images/flat/seated-cable-row-peak.webp" },
  "Rematore manubrio singolo": { id: "single-arm-db-row", start: "images/flat/single-arm-db-row-start.webp", peak: "images/flat/single-arm-db-row-peak.webp" },
  "Pullover ai cavi": { id: "straight-arm-pulldown", start: "images/flat/straight-arm-pulldown-start.webp", peak: "images/flat/straight-arm-pulldown-peak.webp" },
  // Gambe (9)
  "Squat bilanciere": { id: "squat", start: "images/flat/squat-start.webp", peak: "images/flat/squat-peak.webp" },
  "Stacco da terra": { id: "deadlift", start: "images/flat/deadlift-start.webp", peak: "images/flat/deadlift-peak.webp" },
  "Leg press 45°": { id: "leg-press", start: "images/flat/leg-press-start.webp", peak: "images/flat/leg-press-peak.webp" },
  "Affondi con manubri": { id: "db-lunge", start: "images/flat/db-lunge-start.webp", peak: "images/flat/db-lunge-peak.webp" },
  "Leg extension": { id: "leg-extension", start: "images/flat/leg-extension-start.webp", peak: "images/flat/leg-extension-peak.webp" },
  "Leg curl sdraiato": { id: "leg-curl", start: "images/flat/leg-curl-start.webp", peak: "images/flat/leg-curl-peak.webp" },
  "Stacco rumeno": { id: "romanian-deadlift", start: "images/flat/romanian-deadlift-start.webp", peak: "images/flat/romanian-deadlift-peak.webp" },
  "Hip thrust": { id: "hip-thrust", start: "images/flat/hip-thrust-start.webp", peak: "images/flat/hip-thrust-peak.webp" },
  "Calf raise in piedi": { id: "standing-calf-raise", start: "images/flat/standing-calf-raise-start.webp", peak: "images/flat/standing-calf-raise-peak.webp" },
  // Spalle (6)
  "Military press bilanciere": { id: "ohp", start: "images/flat/ohp-start.webp", peak: "images/flat/ohp-peak.webp" },
  "Lento avanti manubri": { id: "seated-db-press", start: "images/flat/seated-db-press-start.webp", peak: "images/flat/seated-db-press-peak.webp" },
  "Alzate laterali manubri": { id: "lateral-raise", start: "images/flat/lateral-raise-start.webp", peak: "images/flat/lateral-raise-peak.webp" },
  "Alzate posteriori": { id: "rear-delt-fly", start: "images/flat/rear-delt-fly-start.webp", peak: "images/flat/rear-delt-fly-peak.webp" },
  "Face pull ai cavi": { id: "face-pull", start: "images/flat/face-pull-start.webp", peak: "images/flat/face-pull-peak.webp" },
  "Shoulder press macchina": { id: "machine-shoulder-press", start: "images/flat/machine-shoulder-press-start.webp", peak: "images/flat/machine-shoulder-press-peak.webp" },
  // Bicipiti (5)
  "Curl bilanciere EZ": { id: "ez-bar-curl", start: "images/flat/ez-bar-curl-start.webp", peak: "images/flat/ez-bar-curl-peak.webp" },
  "Curl alternato manubri": { id: "bicep-curl", start: "images/flat/bicep-curl-start.webp", peak: "images/flat/bicep-curl-peak.webp" },
  "Curl a martello": { id: "hammer-curl", start: "images/flat/hammer-curl-start.webp", peak: "images/flat/hammer-curl-peak.webp" },
  "Curl su panca Scott": { id: "preacher-curl", start: "images/flat/preacher-curl-start.webp", peak: "images/flat/preacher-curl-peak.webp" },
  "Curl ai cavi bassi": { id: "cable-curl", start: "images/flat/cable-curl-start.webp", peak: "images/flat/cable-curl-peak.webp" },
  // Tricipiti (4)
  "Push down corda": { id: "tricep-pushdown", start: "images/flat/tricep-pushdown-start.webp", peak: "images/flat/tricep-pushdown-peak.webp" },
  "French press bilanciere": { id: "skull-crusher", start: "images/flat/skull-crusher-start.webp", peak: "images/flat/skull-crusher-peak.webp" },
  "Estensioni sopra la testa": { id: "overhead-tricep-extension", start: "images/flat/overhead-tricep-extension-start.webp", peak: "images/flat/overhead-tricep-extension-peak.webp" },
  "Panca presa stretta": { id: "close-grip-bench-press", start: "images/flat/close-grip-bench-press-start.webp", peak: "images/flat/close-grip-bench-press-peak.webp" },
  // Addome (4)
  "Crunch ai cavi": { id: "cable-crunch", start: "images/flat/cable-crunch-start.webp", peak: "images/flat/cable-crunch-peak.webp" },
  "Leg raise alla sbarra": { id: "hanging-leg-raise", start: "images/flat/hanging-leg-raise-start.webp", peak: "images/flat/hanging-leg-raise-peak.webp" },
  "Plank con disco": { id: "plank", main: "images/flat/plank-main.webp" },
  "Crunch": { id: "crunches", start: "images/flat/crunches-start.webp", peak: "images/flat/crunches-peak.webp" }
};

const EXERCISE_TIPS = {
  "Panca piana bilanciere": "Scapole addotte, piedi a terra, scendi controllato al petto e spingi senza rimbalzare.",
  "Panca inclinata bilanciere": "Panca a 30–45°, scapole addotte e presa poco più ampia delle spalle; porta il bilanciere alla parte alta del petto e spingi con controllo.",
  "Panca inclinata manubri": "Panca a 30–45°, gomiti leggermente chiusi e traiettoria naturale verso la parte alta del petto.",
  "Chest press": "Schiena e scapole a contatto con lo schienale, spingi distendendo senza bloccare i gomiti.",
  "Croci ai cavi": "Leggera flessione fissa dei gomiti, porta le mani verso il centro stringendo il petto in adduzione.",
  "Croci manubri panca piana": "Arco ampio ma controllato senza forzare la spalla; chiudi sopra il petto senza far sbattere i manubri.",
  "Dip alle parallele (petto)": "Busto leggermente inclinato in avanti e gomiti aperti il giusto per enfasi sul pettorale.",
  "Piegamenti sulle braccia": "Corpo in linea retta con addome e glutei attivi, mani sotto le spalle; scendi fino a sfiorare il pavimento con il petto e spingi con controllo.",
  "Lat machine presa larga": "Petto in fuori, tira la sbarra verso la parte alta del petto senza dondolare con il busto.",
  "Lat machine presa inversa": "Presa supina alla larghezza delle spalle, petto alto e gomiti vicini al busto; tira la sbarra alla parte alta del petto coinvolgendo dorsali e bicipiti.",
  "Trazioni alla sbarra": "Attiva le spalle verso il basso prima di salire e porta il mento oltre la sbarra con controllo.",
  "Rematore bilanciere": "Schiena neutra, busto inclinato e tira il bilanciere verso l'ombelico usando i dorsali.",
  "Pulley basso": "Mantieni il busto stabile, tira la maniglia all'addome e chiudi le scapole a fine corsa.",
  "Rematore manubrio singolo": "Appoggio saldo su panca, tira il manubrio verso l'anca evitando torsioni del tronco.",
  "Pullover ai cavi": "Braccia quasi tese con leggera elasticità, porta la corda alle cosce attivando il gran dorsale.",
  "Squat bilanciere": "Ginocchia in linea con le punte dei piedi, scendi sotto il parallelo mantenendo il core compatto.",
  "Stacco da terra": "Bilanciere vicino alle tibie, schiena neutra e spinta coordinata di gambe e anche.",
  "Leg press 45°": "Zona lombare e glutei sempre aderenti alla pedana; non bloccare le ginocchia in estensione.",
  "Affondi con manubri": "Passo lungo e controllato, busto eretto e spinta decisa dal tallone della gamba anteriore.",
  "Leg extension": "Allinea il ginocchio al perno macchina, estendi con controllo e pausa di mezzo secondo in alto.",
  "Leg curl sdraiato": "Bacino fermo sulla panca, fletti i talloni verso i glutei senza sollevare le anche.",
  "Stacco rumeno": "Spingi i glutei indietro mantenendo le ginocchia morbide e la schiena neutra fino al massimo allungamento.",
  "Hip thrust": "Spalle appoggiate alla panca, estendi l'anca fino all'allineamento senza iperestendere la lombare.",
  "Calf raise in piedi": "Escursione completa con pausa in basso e contrazione in punta di piedi.",
  "Military press bilanciere": "Glutei e addome contratti, spingi il bilanciere sopra la testa infilando leggermente il capo.",
  "Lento avanti manubri": "Gomiti leggermente avanti rispetto al piano frontale, sali senza inarcare la zona lombare.",
  "Alzate laterali manubri": "Solleva portando i gomiti verso l'esterno/alto fino all'altezza delle spalle, senza slanci.",
  "Alzate posteriori": "Busto inclinato e fermo, apri le braccia lavorando con il deltoide posteriore.",
  "Face pull ai cavi": "Tira la corda verso fronte/occhi aprendo i polsi e ruotando esternamente le spalle.",
  "Shoulder press macchina": "Regola il sedile all'altezza delle spalle e spingi in modo fluido senza compensi.",
  "Curl bilanciere EZ": "Gomiti fissi lungo i fianchi, evita di spingere con la schiena durante la salita.",
  "Curl alternato manubri": "Ruota il polso in supinazione durante la salita e controlla la discesa completa.",
  "Curl a martello": "Presa neutra costante per tutta la serie, focus su brachioradiale e bicipite.",
  "Curl su panca Scott": "Ascelle ben appoggiate al supporto, non estendere di colpo a fine discesa.",
  "Curl ai cavi bassi": "Tensione costante per tutto l'arco di movimento; mantieni i gomiti fermi.",
  "Push down corda": "Gomiti bloccati ai fianchi, distendi verso il basso e apri leggermente le estremità della corda.",
  "French press bilanciere": "Gomiti stretti e fermi, scendi verso la fronte/dietro la testa e distendi con controllo.",
  "Estensioni sopra la testa": "Core attivo per non inarcare la schiena, porta il carico dietro la nuca e risali.",
  "Panca presa stretta": "Mani alla larghezza delle spalle o poco meno, gomiti vicini al busto nella spinta.",
  "Crunch ai cavi": "Flessione del tronco tramite l'addome, evitando di tirare con le braccia o sederti sui talloni.",
  "Leg raise alla sbarra": "Controlla l'oscillazione e solleva le gambe/ginocchia arrotolando leggermente il bacino.",
  "Plank con disco": "Linea retta testa-talloni, glutei e addome attivi; rimuovi il disco se perdi l'assetto lombare.",
  "Crunch": "Solleva spalle e scapole espirando senza tirare il collo con le mani."
};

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

ensureRepDbAttribution();

function openExerciseInfo(event, name) {
  if (event) event.stopPropagation();
  ensureRepDbAttribution();

  const token = ++infoRenderToken;
  const stage = document.getElementById("infoAnimationStage");
  const tip = EXERCISE_TIPS[name] || "Mantieni il movimento controllato per tutta la durata della serie.";
  const entry = EXERCISE_MEDIA[name];

  document.getElementById("infoModalTitle").textContent = name;
  document.getElementById("infoModalTip").textContent = tip;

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
