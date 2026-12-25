// Timer di recupero muscolare e segnale acustico di fine recupero

let timerTotal = Number(state.settings.defaultRest) || 90;
let timerSeconds = timerTotal;
let timerInterval = null;
let isRunning = false;

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function syncTimerPresetChips(sec) {
  const targetLabel = `${Number(sec)}s`;
  document.querySelectorAll(".chip").forEach(c => {
    c.classList.toggle("active", c.textContent.trim() === targetLabel);
  });
}

function updateTimerDisplay() {
  document.getElementById("timerDisplay").textContent = formatTime(timerSeconds);
  const statusEl = document.getElementById("timerStatus");
  statusEl.textContent = isRunning ? "In corso" : "Pronto";
  statusEl.classList.toggle("is-running", isRunning);
  const pct = timerTotal > 0 ? Math.max(0, Math.min(100, (timerSeconds / timerTotal) * 100)) : 0;
  document.getElementById("timerProgressBar").style.width = `${pct}%`;
  syncTimerPresetChips(timerTotal);
}

function setTimerPreset(sec) {
  stopTimer();
  timerTotal = sec;
  timerSeconds = sec;
  updateTimerDisplay();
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
