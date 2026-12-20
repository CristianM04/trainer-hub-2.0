const SCHEMA_VERSION = 1;
const DAYS_OF_WEEK = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];

const EXERCISE_CATALOG = [
  { name: "Panca piana bilanciere", group: "Petto" },
  { name: "Panca inclinata manubri", group: "Petto" },
  { name: "Chest press", group: "Petto" },
  { name: "Croci ai cavi", group: "Petto" },
  { name: "Croci manubri panca piana", group: "Petto" },
  { name: "Dip alle parallele (petto)", group: "Petto" },
  { name: "Lat machine presa larga", group: "Dorso" },
  { name: "Trazioni alla sbarra", group: "Dorso" },
  { name: "Rematore bilanciere", group: "Dorso" },
  { name: "Pulley basso", group: "Dorso" },
  { name: "Rematore manubrio singolo", group: "Dorso" },
  { name: "Stacco da terra", group: "Dorso" },
  { name: "Pullover ai cavi", group: "Dorso" },
  { name: "Squat bilanciere", group: "Gambe" },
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

function changeActiveWorkout() {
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

function renderExercises() {
  const container = document.getElementById("exerciseList");
  const workout = getActiveWorkout();
  container.innerHTML = "";
  updateWorkoutSummary(workout);

  if (!workout || workout.exercises.length === 0) {
    container.innerHTML = `<div class="empty-state">Nessun esercizio in questa scheda.<br>Premi <b>+</b> in alto a sinistra per aggiungerne.</div>`;
    return;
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

function toggleExerciseDone(index, checked) {
  const workout = getActiveWorkout();
  workout.exercises[index].done = checked;
  saveState();
  renderExercises();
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

const EXERCISE_MEDIA = {
  // Collega qui URL GIF/WebP (es. jsDelivr/dataset) o percorsi locali in assets/exercises/
  // Se un URL non è impostato o non carica, openExerciseInfo usa il fallback testuale.
};

const EXERCISE_TIPS = {
  "Panca piana bilanciere": "Scapole addotte, piedi a terra, scendi controllato al petto e spingi senza rimbalzare.",
  "Panca inclinata manubri": "Panca a 30–45°, gomiti leggermente chiusi e traiettoria naturale verso la parte alta del petto.",
  "Chest press": "Schiena e scapole a contatto con lo schienale, spingi distendendo senza bloccare i gomiti.",
  "Croci ai cavi": "Leggera flessione fissa dei gomiti, porta le mani verso il centro stringendo il petto in adduzione.",
  "Croci manubri panca piana": "Arco ampio ma controllato senza forzare la spalla; chiudi sopra il petto senza far sbattere i manubri.",
  "Dip alle parallele (petto)": "Busto leggermente inclinato in avanti e gomiti aperti il giusto per enfasi sul pettorale.",
  "Lat machine presa larga": "Petto in fuori, tira la sbarra verso la parte alta del petto senza dondolare con il busto.",
  "Trazioni alla sbarra": "Attiva le spalle verso il basso prima di salire e porta il mento oltre la sbarra con controllo.",
  "Rematore bilanciere": "Schiena neutra, busto inclinato e tira il bilanciere verso l'ombelico usando i dorsali.",
  "Pulley basso": "Mantieni il busto stabile, tira la maniglia all'addome e chiudi le scapole a fine corsa.",
  "Rematore manubrio singolo": "Appoggio saldo su panca, tira il manubrio verso l'anca evitando torsioni del tronco.",
  "Stacco da terra": "Bilanciere vicino alle tibie, schiena neutra e spinta coordinata di gambe e anche.",
  "Pullover ai cavi": "Braccia quasi tese con leggera elasticità, porta la corda alle cosce attivando il gran dorsale.",
  "Squat bilanciere": "Ginocchia in linea con le punte dei piedi, scendi sotto il parallelo mantenendo il core compatto.",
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

function openExerciseInfo(event, name) {
  if (event) event.stopPropagation();
  const stage = document.getElementById("infoAnimationStage");
  const tip = EXERCISE_TIPS[name] || "Mantieni il movimento controllato per tutta la durata della serie.";
  const src = EXERCISE_MEDIA[name];

  document.getElementById("infoModalTitle").textContent = name;
  document.getElementById("infoModalTip").textContent = tip;

  if (!stage) {
    openModal("infoModal");
    return;
  }

  if (!src) {
    stage.innerHTML = `<span style="color:#6b7280;font-size:.85rem;text-align:center;padding:0 12px;">Media non collegato per questo esercizio. Usa il suggerimento tecnico qui sotto.</span>`;
    openModal("infoModal");
    return;
  }

  const img = document.createElement("img");
  img.src = src;
  img.alt = name;
  img.style.cssText = "max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;";
  img.onerror = () => {
    stage.innerHTML = `<span style="color:#6b7280;font-size:.85rem;text-align:center;padding:0 12px;">Media non disponibile offline. Usa il suggerimento tecnico qui sotto.</span>`;
  };
  stage.replaceChildren(img);
  openModal("infoModal");
}
