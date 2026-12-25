// Stato applicativo, persistenza localStorage, impostazioni e profilo

const SCHEMA_VERSION = 2;
const DAYS_OF_WEEK = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];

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
  activeWorkoutId: "w1",
  history: {},
  prs: {}
};

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem("trainerHubState"));
    if (!parsed || !Array.isArray(parsed.workouts) || parsed.workouts.length === 0) {
      return { ...defaultState, history: {}, prs: {} };
    }
    const normalized = typeof normalizeHistoryStore === "function"
      ? normalizeHistoryStore(parsed.history, parsed.prs)
      : { history: parsed.history || {}, prs: parsed.prs || {} };
    return {
      ...defaultState,
      ...parsed,
      schemaVersion: SCHEMA_VERSION,
      settings: { ...defaultState.settings, ...(parsed.settings || {}) },
      accounts: Array.isArray(parsed.accounts) && parsed.accounts.length ? parsed.accounts : defaultState.accounts,
      history: normalized.history,
      prs: normalized.prs
    };
  } catch (e) {
    return { ...defaultState, history: {}, prs: {} };
  }
}

let state = loadState();

function saveState() {
  localStorage.setItem("trainerHubState", JSON.stringify(state));
}

function getSortedWorkouts() {
  return [...state.workouts].sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99));
}

function getActiveWorkout() {
  return state.workouts.find(w => w.id === state.activeWorkoutId) || state.workouts[0];
}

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
