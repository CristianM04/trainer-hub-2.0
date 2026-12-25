// Gestione schede, esercizi attivi, completamento, planner settimanale e ricerca catalogo

let showCompletedExercisesWorkoutId = null;
let completionRevealTimer = null;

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
  clearTimeout(completionRevealTimer);
  completionRevealTimer = null;
  showCompletedExercisesWorkoutId = null;
  state.activeWorkoutId = document.getElementById("workoutSelect").value;
  saveState();
  renderExercises();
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
    const sessionPrs = typeof getWorkoutSessionPrs === "function" ? getWorkoutSessionPrs(workout) : [];
    const prHtml = sessionPrs.length > 0
      ? `<div class="workout-done-prs">🏆 ${sessionPrs.length === 1 ? "1 PR battuto" : `${sessionPrs.length} PR battuti`}: ${sessionPrs.map(p => p.name).join(", ")}</div>`
      : "";
    const doneEl = document.createElement("div");
    doneEl.className = animateDoneIn ? "workout-done-state is-entering" : "workout-done-state";
    doneEl.innerHTML = `
      <div class="workout-done-icon" aria-hidden="true">✔</div>
      <div class="workout-done-title">Scheda completata</div>
      ${prHtml}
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
    const cmp = typeof getExerciseComparison === "function"
      ? getExerciseComparison(workout, ex)
      : { hasHistory: false, lastText: "", deltaText: "", deltaClass: "", prFlags: [], prTooltip: "" };
    const prBadgeHtml = cmp.prFlags.length > 0
      ? `<span class="pr-badge" title="${cmp.prTooltip}">PR!</span>`
      : "";
    const deltaHtml = cmp.deltaText
      ? `<span class="history-delta ${cmp.deltaClass}">${cmp.deltaText}</span>`
      : "";
    const historyRowHtml = cmp.lastText
      ? `<button type="button" class="exercise-history-row" onclick='openExerciseInfo(event, ${JSON.stringify(ex.name)}, "history")' title="Apri storico esercizio">
          <span>${cmp.lastText}</span>
          ${deltaHtml}
        </button>`
      : "";

    const div = document.createElement("div");
    div.className = "exercise-item";
    div.dataset.index = String(index);
    div.innerHTML = `
      <div class="exercise-top">
        <div class="exercise-heading">
          <div class="exercise-group">${ex.group}</div>
          <div class="exercise-title-row">
            <div class="exercise-name ${ex.done ? "is-done" : ""}">${ex.name}</div>
            ${prBadgeHtml}
            <button type="button" class="info-btn" onclick='openExerciseInfo(event, ${JSON.stringify(ex.name)})' title="Vedi esecuzione e storico">i</button>
          </div>
          ${historyRowHtml}
        </div>
        <button class="icon-btn" onclick="removeExercise(${index})" title="Rimuovi">×</button>
      </div>
      <div class="exercise-details">
        <span>Serie</span>
        <input type="number" value="${ex.sets}" onchange="updateExerciseField(${index}, 'sets', this.value)" />
        <span>Rip</span>
        <input type="text" value="${ex.reps}" onchange="updateExerciseField(${index}, 'reps', this.value)" />
        <span>${state.settings.unit}</span>
        <input type="number" step="0.5" value="${ex.weight}" onchange="updateExerciseField(${index}, 'weight', this.value)" />
        <input type="checkbox" class="done-checkbox" ${ex.done ? "checked" : ""} onchange="toggleExerciseDone(${index}, this.checked)" />
      </div>
    `;
    container.appendChild(div);
  });
}

function updateExerciseField(index, field, val) {
  const workout = getActiveWorkout();
  const ex = workout.exercises[index];
  ex[field] = val;
  if (ex.done && typeof recordExerciseSnapshot === "function") {
    recordExerciseSnapshot(workout, ex);
  }
  saveState();
  updateWorkoutSummary(workout);
  renderExercises();
}

function toggleExerciseDone(index, checked) {
  const workout = getActiveWorkout();
  const wasAllDone = workout.exercises.length > 0 && workout.exercises.every(e => e.done);
  workout.exercises[index].done = checked;
  if (checked && typeof recordExerciseSnapshot === "function") {
    recordExerciseSnapshot(workout, workout.exercises[index]);
  }
  const isNowAllDone = workout.exercises.length > 0 && workout.exercises.every(e => e.done);
  saveState();

  clearTimeout(completionRevealTimer);
  completionRevealTimer = null;

  if (checked && !wasAllDone && isNowAllDone) {
    const prSummary = typeof recordCompletedWorkoutSnapshots === "function"
      ? recordCompletedWorkoutSnapshots(workout)
      : [];
    saveState();

    showCompletedExercisesWorkoutId = null;
    updateWorkoutSummary(workout);
    showWorkoutCompleteBanner(prSummary);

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
