// Storico per esercizio, confronto con l'ultima sessione, calcolo PR / e1RM e mini grafico SVG

const KG_PER_LB = 0.45359237;
const MAX_HISTORY_PER_EXERCISE = 20;
const CHART_HISTORY_LIMIT = 8;

function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatShortDate(isoOrKey) {
  if (!isoOrKey) return "—";
  const d = new Date(isoOrKey);
  if (Number.isNaN(d.getTime())) {
    const parts = String(isoOrKey).split("-");
    return parts.length === 3 ? `${parts[2]}/${parts[1]}` : String(isoOrKey);
  }
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function getActiveUnit() {
  return state?.settings?.unit === "lb" ? "lb" : "kg";
}

function toKg(value, unit = getActiveUnit()) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return unit === "lb" ? num * KG_PER_LB : num;
}

function fromKg(kgValue, unit = getActiveUnit()) {
  const num = Number(kgValue);
  if (!Number.isFinite(num) || num === 0) return 0;
  return unit === "lb" ? num / KG_PER_LB : num;
}

function roundNum(val, decimals = 1) {
  const factor = 10 ** decimals;
  return Math.round((Number(val) || 0) * factor) / factor;
}

function formatItNumber(val, maxDecimals = 1) {
  const rounded = roundNum(val, maxDecimals);
  return rounded.toLocaleString("it-IT", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals
  });
}

function formatWeight(kgValue, unit = getActiveUnit()) {
  const converted = fromKg(kgValue, unit);
  return `${formatItNumber(converted, 1)} ${unit}`;
}

function parseRepsValue(repsRaw) {
  if (typeof repsRaw === "number") {
    return Number.isFinite(repsRaw) && repsRaw > 0 ? Math.floor(repsRaw) : 0;
  }
  const match = String(repsRaw || "").match(/\d+/);
  if (!match) return 0;
  const n = Number(match[0]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function calculateE1RM(weightKg, repsRaw) {
  const w = Number(weightKg) || 0;
  const r = parseRepsValue(repsRaw);
  if (w <= 0 || r <= 0) return 0;
  if (r === 1) return roundNum(w, 1);
  return roundNum(w * (1 + r / 30), 1);
}

function calculateExerciseVolumeKg(setsRaw, weightKg, repsRaw) {
  const sets = Number(setsRaw) || 0;
  const w = Number(weightKg) || 0;
  if (sets <= 0 || w <= 0) return 0;
  const reps = parseRepsValue(repsRaw);
  return roundNum(sets * w * (reps > 0 ? reps : 1), 1);
}

function normalizeHistoryStore(rawHistory, rawPrs) {
  const history = {};
  const prs = {};

  if (rawHistory && typeof rawHistory === "object" && !Array.isArray(rawHistory)) {
    Object.entries(rawHistory).forEach(([name, list]) => {
      if (!Array.isArray(list)) return;
      const cleaned = list
        .filter(item => item && typeof item === "object")
        .map(item => {
          const weightKg = roundNum(Number(item.weightKg) || 0, 2);
          const sets = Math.max(0, Number(item.sets) || 0);
          const repsStr = item.reps !== undefined && item.reps !== null ? String(item.reps) : "";
          const repsNum = Number.isFinite(Number(item.repsNum)) && Number(item.repsNum) > 0
            ? Math.floor(Number(item.repsNum))
            : parseRepsValue(repsStr);
          const volumeKg = Number.isFinite(Number(item.volumeKg)) && Number(item.volumeKg) >= 0
            ? roundNum(Number(item.volumeKg), 1)
            : calculateExerciseVolumeKg(sets, weightKg, repsNum);
          const e1rmKg = Number.isFinite(Number(item.e1rmKg)) && Number(item.e1rmKg) >= 0
            ? roundNum(Number(item.e1rmKg), 1)
            : calculateE1RM(weightKg, repsNum);
          const date = typeof item.date === "string" ? item.date : new Date().toISOString();
          const workoutId = typeof item.workoutId === "string" ? item.workoutId : "legacy";
          const id = typeof item.id === "string" && item.id
            ? item.id
            : `${workoutId}:${date.slice(0, 10)}`;
          return {
            id,
            date,
            workoutId,
            workoutName: typeof item.workoutName === "string" ? item.workoutName : "",
            day: typeof item.day === "string" ? item.day : "",
            sets,
            reps: repsStr,
            repsNum,
            weightKg,
            volumeKg,
            e1rmKg,
            prFlags: Array.isArray(item.prFlags) ? item.prFlags.filter(f => typeof f === "string") : []
          };
        })
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-MAX_HISTORY_PER_EXERCISE);
      if (cleaned.length > 0) history[name] = cleaned;
    });
  }

  if (rawPrs && typeof rawPrs === "object" && !Array.isArray(rawPrs)) {
    Object.entries(rawPrs).forEach(([name, rec]) => {
      if (!rec || typeof rec !== "object") return;
      prs[name] = {
        maxWeightKg: roundNum(Number(rec.maxWeightKg) || 0, 2),
        maxWeightDate: typeof rec.maxWeightDate === "string" ? rec.maxWeightDate : "",
        maxWeightSessionId: typeof rec.maxWeightSessionId === "string" ? rec.maxWeightSessionId : "",
        maxVolumeKg: roundNum(Number(rec.maxVolumeKg) || 0, 1),
        maxVolumeDate: typeof rec.maxVolumeDate === "string" ? rec.maxVolumeDate : "",
        maxVolumeSessionId: typeof rec.maxVolumeSessionId === "string" ? rec.maxVolumeSessionId : "",
        maxE1rmKg: roundNum(Number(rec.maxE1rmKg) || 0, 1),
        maxE1rmDate: typeof rec.maxE1rmDate === "string" ? rec.maxE1rmDate : "",
        maxE1rmSessionId: typeof rec.maxE1rmSessionId === "string" ? rec.maxE1rmSessionId : ""
      };
    });
  }

  // Ricostruisce eventuali PR mancanti partendo dallo storico importato
  Object.entries(history).forEach(([name, list]) => {
    if (!prs[name]) {
      prs[name] = computePrsFromEntries(list);
    }
  });

  return { history, prs };
}

function computePrsFromEntries(entries) {
  const best = {
    maxWeightKg: 0,
    maxWeightDate: "",
    maxWeightSessionId: "",
    maxVolumeKg: 0,
    maxVolumeDate: "",
    maxVolumeSessionId: "",
    maxE1rmKg: 0,
    maxE1rmDate: "",
    maxE1rmSessionId: ""
  };
  (entries || []).forEach(entry => {
    if (entry.weightKg > best.maxWeightKg) {
      best.maxWeightKg = entry.weightKg;
      best.maxWeightDate = entry.date;
      best.maxWeightSessionId = entry.id;
    }
    if (entry.volumeKg > best.maxVolumeKg) {
      best.maxVolumeKg = entry.volumeKg;
      best.maxVolumeDate = entry.date;
      best.maxVolumeSessionId = entry.id;
    }
    if (entry.e1rmKg > best.maxE1rmKg) {
      best.maxE1rmKg = entry.e1rmKg;
      best.maxE1rmDate = entry.date;
      best.maxE1rmSessionId = entry.id;
    }
  });
  return best;
}

function getSessionId(workout, date = new Date()) {
  const wid = workout && workout.id ? workout.id : "w";
  return `${wid}:${getLocalDateKey(date)}`;
}

function getPreviousEntries(exerciseName, excludeSessionId = null) {
  const list = state.history && Array.isArray(state.history[exerciseName])
    ? state.history[exerciseName]
    : [];
  if (!excludeSessionId) return list;
  return list.filter(entry => entry.id !== excludeSessionId);
}

function getPriorBestRecords(exerciseName, currentSessionId) {
  const prevEntries = getPreviousEntries(exerciseName, currentSessionId);
  const stored = state.prs && state.prs[exerciseName];
  if (!stored) return computePrsFromEntries(prevEntries);

  const fromPrev = computePrsFromEntries(prevEntries);
  const pickBest = (storedVal, storedSid, prevVal) => {
    if (storedSid && storedSid === currentSessionId) return prevVal;
    return Math.max(storedVal || 0, prevVal || 0);
  };

  return {
    maxWeightKg: pickBest(stored.maxWeightKg, stored.maxWeightSessionId, fromPrev.maxWeightKg),
    maxVolumeKg: pickBest(stored.maxVolumeKg, stored.maxVolumeSessionId, fromPrev.maxVolumeKg),
    maxE1rmKg: pickBest(stored.maxE1rmKg, stored.maxE1rmSessionId, fromPrev.maxE1rmKg)
  };
}

function computePrFlags(snapshot, priorBest) {
  const flags = [];
  if (priorBest.maxWeightKg > 0 && snapshot.weightKg > priorBest.maxWeightKg + 0.01) {
    flags.push("weight");
  }
  if (priorBest.maxVolumeKg > 0 && snapshot.volumeKg > priorBest.maxVolumeKg + 0.1) {
    flags.push("volume");
  }
  if (priorBest.maxE1rmKg > 0 && snapshot.e1rmKg > priorBest.maxE1rmKg + 0.05) {
    flags.push("e1rm");
  }
  return flags;
}

function formatPrFlagLabel(flag) {
  if (flag === "weight") return "carico";
  if (flag === "volume") return "volume";
  if (flag === "e1rm") return "e1RM";
  return flag;
}

function recordExerciseSnapshot(workout, ex, date = new Date()) {
  if (!workout || !ex || !ex.name) return { snapshot: null, prFlags: [] };
  if (!state.history) state.history = {};
  if (!state.prs) state.prs = {};

  const weightKg = roundNum(toKg(ex.weight), 2);
  const sets = Math.max(0, Number(ex.sets) || 0);
  const repsStr = ex.reps !== undefined && ex.reps !== null ? String(ex.reps).trim() : "";
  const repsNum = parseRepsValue(repsStr);

  // Evita di sporcare lo storico se l'esercizio non ha né carico né ripetizioni validi
  if (weightKg <= 0 && repsNum <= 0) {
    return { snapshot: null, prFlags: [] };
  }

  const sessionId = getSessionId(workout, date);
  const volumeKg = calculateExerciseVolumeKg(sets, weightKg, repsNum);
  const e1rmKg = calculateE1RM(weightKg, repsNum);
  const priorBest = getPriorBestRecords(ex.name, sessionId);

  const snapshot = {
    id: sessionId,
    date: date.toISOString(),
    workoutId: workout.id || "",
    workoutName: workout.name || "",
    day: workout.day || "",
    sets,
    reps: repsStr,
    repsNum,
    weightKg,
    volumeKg,
    e1rmKg,
    prFlags: []
  };

  snapshot.prFlags = computePrFlags(snapshot, priorBest);

  const list = Array.isArray(state.history[ex.name]) ? [...state.history[ex.name]] : [];
  const existingIdx = list.findIndex(item => item.id === sessionId);
  if (existingIdx >= 0) {
    list[existingIdx] = snapshot;
  } else {
    list.push(snapshot);
  }
  state.history[ex.name] = list
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-MAX_HISTORY_PER_EXERCISE);

  // Aggiorna PR mantenendo sempre i massimi anche dopo eventuale correzione odierna
  const recomputed = computePrsFromEntries(state.history[ex.name]);
  const existingPr = state.prs[ex.name];
  if (existingPr) {
    if (existingPr.maxWeightSessionId !== sessionId && existingPr.maxWeightKg > recomputed.maxWeightKg) {
      recomputed.maxWeightKg = existingPr.maxWeightKg;
      recomputed.maxWeightDate = existingPr.maxWeightDate;
      recomputed.maxWeightSessionId = existingPr.maxWeightSessionId;
    }
    if (existingPr.maxVolumeSessionId !== sessionId && existingPr.maxVolumeKg > recomputed.maxVolumeKg) {
      recomputed.maxVolumeKg = existingPr.maxVolumeKg;
      recomputed.maxVolumeDate = existingPr.maxVolumeDate;
      recomputed.maxVolumeSessionId = existingPr.maxVolumeSessionId;
    }
    if (existingPr.maxE1rmSessionId !== sessionId && existingPr.maxE1rmKg > recomputed.maxE1rmKg) {
      recomputed.maxE1rmKg = existingPr.maxE1rmKg;
      recomputed.maxE1rmDate = existingPr.maxE1rmDate;
      recomputed.maxE1rmSessionId = existingPr.maxE1rmSessionId;
    }
  }
  state.prs[ex.name] = recomputed;

  return { snapshot, prFlags: snapshot.prFlags };
}

function recordCompletedWorkoutSnapshots(workout) {
  if (!workout || !Array.isArray(workout.exercises)) return [];
  const now = new Date();
  const prSummary = [];
  workout.exercises.forEach(ex => {
    if (!ex.done) return;
    const { prFlags } = recordExerciseSnapshot(workout, ex, now);
    if (prFlags.length > 0) {
      prSummary.push({ name: ex.name, flags: prFlags });
    }
  });
  return prSummary;
}

function getWorkoutSessionPrs(workout) {
  if (!workout || !Array.isArray(workout.exercises)) return [];
  const sessionId = getSessionId(workout);
  const summary = [];
  workout.exercises.forEach(ex => {
    const list = state.history && state.history[ex.name];
    if (!Array.isArray(list)) return;
    const todayEntry = list.find(item => item.id === sessionId);
    if (todayEntry && Array.isArray(todayEntry.prFlags) && todayEntry.prFlags.length > 0) {
      summary.push({ name: ex.name, flags: todayEntry.prFlags });
    }
  });
  return summary;
}

function getExerciseComparison(workout, ex) {
  const sessionId = getSessionId(workout);
  const prevEntries = getPreviousEntries(ex.name, sessionId);
  const last = prevEntries.length > 0 ? prevEntries[prevEntries.length - 1] : null;
  const currentWeightKg = toKg(ex.weight);
  const currentRepsNum = parseRepsValue(ex.reps);
  const currentSets = Math.max(0, Number(ex.sets) || 0);
  const currentVolumeKg = calculateExerciseVolumeKg(currentSets, currentWeightKg, currentRepsNum);
  const currentE1rmKg = calculateE1RM(currentWeightKg, currentRepsNum);
  const priorBest = getPriorBestRecords(ex.name, sessionId);

  const prFlags = (currentWeightKg > 0 || currentRepsNum > 0)
    ? computePrFlags({ weightKg: currentWeightKg, volumeKg: currentVolumeKg, e1rmKg: currentE1rmKg }, priorBest)
    : [];

  if (!last) {
    return {
      hasHistory: false,
      lastText: "Prima sessione",
      deltaText: "",
      deltaClass: "",
      prFlags,
      prTooltip: prFlags.length ? `PR: ${prFlags.map(formatPrFlagLabel).join(", ")}` : ""
    };
  }

  const unit = getActiveUnit();
  const repsLabel = last.reps || (last.repsNum > 0 ? String(last.repsNum) : "—");
  const lastWeightLabel = formatWeight(last.weightKg, unit);
  const deltaInUnit = roundNum(fromKg(currentWeightKg - last.weightKg, unit), 1);

  let deltaText = "=";
  let deltaClass = "is-flat";
  if (Math.abs(deltaInUnit) >= 0.05) {
    if (deltaInUnit > 0) {
      deltaText = `▲ +${formatItNumber(deltaInUnit, 1)} ${unit}`;
      deltaClass = "is-up";
    } else {
      deltaText = `▼ ${formatItNumber(deltaInUnit, 1)} ${unit}`;
      deltaClass = "is-down";
    }
  }

  return {
    hasHistory: true,
    lastText: `Ultima: ${lastWeightLabel} × ${repsLabel}`,
    deltaText,
    deltaClass,
    prFlags,
    prTooltip: prFlags.length ? `PR: ${prFlags.map(formatPrFlagLabel).join(", ")}` : ""
  };
}

function buildExerciseSparklineSvg(entries, unit = getActiveUnit()) {
  const pointsData = (entries || []).filter(e => e.e1rmKg > 0 || e.weightKg > 0);
  if (pointsData.length === 0) return "";

  const metricKey = pointsData.some(e => e.e1rmKg > 0) ? "e1rmKg" : "weightKg";
  const metricLabel = metricKey === "e1rmKg" ? "e1RM" : "Carico";
  const values = pointsData.map(e => fromKg(e[metricKey], unit));
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = maxVal - minVal;

  const width = 280;
  const height = 84;
  const padX = 16;
  const padTop = 14;
  const padBottom = 18;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const coords = values.map((val, i) => {
    const x = values.length === 1 ? width / 2 : padX + (i / (values.length - 1)) * plotW;
    const norm = span < 0.01 ? 0.5 : (val - minVal) / span;
    const y = padTop + (1 - norm) * plotH;
    return { x: roundNum(x, 1), y: roundNum(y, 1), val, date: formatShortDate(pointsData[i].date) };
  });

  const linePoints = coords.map(c => `${c.x},${c.y}`).join(" ");
  const firstDate = coords[0].date;
  const lastDate = coords[coords.length - 1].date;

  const areaPoints = coords.length > 1
    ? `${coords[0].x},${height - padBottom} ${linePoints} ${coords[coords.length - 1].x},${height - padBottom}`
    : "";

  const dots = coords.map((c, idx) => {
    const isLast = idx === coords.length - 1;
    const isMax = c.val >= maxVal - 0.01 && maxVal > minVal;
    const fill = isMax ? "#d97706" : (isLast ? "#0f766e" : "#ffffff");
    const stroke = isMax ? "#b45309" : "#0f766e";
    return `<circle cx="${c.x}" cy="${c.y}" r="${isLast || isMax ? 3.8 : 2.8}" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>`;
  }).join("");

  return `
    <div class="history-chart-header">
      <span>Andamento ${metricLabel} (${unit})</span>
      <span>${formatItNumber(minVal, 1)}–${formatItNumber(maxVal, 1)} ${unit}</span>
    </div>
    <svg class="history-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Grafico ${metricLabel}">
      <line x1="${padX}" y1="${height - padBottom}" x2="${width - padX}" y2="${height - padBottom}" stroke="#e5e7eb" stroke-width="1"/>
      ${areaPoints ? `<polygon points="${areaPoints}" fill="rgba(15,118,110,0.10)"/>` : ""}
      ${coords.length > 1 ? `<polyline points="${linePoints}" fill="none" stroke="#0f766e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
      ${dots}
      <text x="${padX}" y="${height - 4}" font-size="9" fill="#6b7280">${firstDate}</text>
      ${coords.length > 1 ? `<text x="${width - padX}" y="${height - 4}" font-size="9" fill="#6b7280" text-anchor="end">${lastDate}</text>` : ""}
    </svg>
  `;
}

function renderExerciseHistoryView(exerciseName) {
  const container = document.getElementById("infoHistoryView");
  if (!container) return;

  const unit = getActiveUnit();
  const entries = (state.history && Array.isArray(state.history[exerciseName])
    ? state.history[exerciseName]
    : []).slice(-CHART_HISTORY_LIMIT);
  const pr = state.prs && state.prs[exerciseName];

  if (entries.length === 0) {
    container.innerHTML = `<div class="history-empty">Nessuna sessione registrata per questo esercizio.<br>Spunta l'esercizio al termine della serie per salvare il primo snapshot.</div>`;
    return;
  }

  const maxWeight = pr && pr.maxWeightKg > 0 ? formatWeight(pr.maxWeightKg, unit) : "—";
  const maxVolume = pr && pr.maxVolumeKg > 0 ? `${formatItNumber(fromKg(pr.maxVolumeKg, unit), 0)} ${unit}` : "—";
  const maxE1rm = pr && pr.maxE1rmKg > 0 ? formatWeight(pr.maxE1rmKg, unit) : "—";

  const chartHtml = buildExerciseSparklineSvg(entries, unit);
  const rowsHtml = [...entries].reverse().map(entry => {
    const repsLabel = entry.reps || (entry.repsNum > 0 ? String(entry.repsNum) : "—");
    const e1rmLabel = entry.e1rmKg > 0 ? formatWeight(entry.e1rmKg, unit) : "—";
    const prBadge = Array.isArray(entry.prFlags) && entry.prFlags.length > 0
      ? `<span class="pr-badge is-mini" title="PR: ${entry.prFlags.map(formatPrFlagLabel).join(", ")}">PR!</span>`
      : "";
    return `
      <div class="history-row">
        <span class="history-date">${formatShortDate(entry.date)}</span>
        <span class="history-main">${formatWeight(entry.weightKg, unit)} × ${repsLabel} ${prBadge}</span>
        <span class="history-e1rm">${e1rmLabel}</span>
      </div>
    `;
  }).join("");

  container.innerHTML = `
    <div class="pr-summary-grid">
      <div class="pr-stat">
        <div class="pr-stat-label">Max carico</div>
        <div class="pr-stat-value">${maxWeight}</div>
      </div>
      <div class="pr-stat">
        <div class="pr-stat-label">Max volume</div>
        <div class="pr-stat-value">${maxVolume}</div>
      </div>
      <div class="pr-stat">
        <div class="pr-stat-label">Miglior e1RM</div>
        <div class="pr-stat-value">${maxE1rm}</div>
      </div>
    </div>
    ${chartHtml ? `<div class="history-chart-card">${chartHtml}</div>` : ""}
    <div class="history-list">
      <div class="history-row is-head">
        <span>Data</span>
        <span>Carico × Rip</span>
        <span>e1RM</span>
      </div>
      ${rowsHtml}
    </div>
  `;
}

function clearHistoryData() {
  if (!confirm("Vuoi azzerare tutto lo storico degli esercizi e i PR salvati? Le tue schede resteranno intatte.")) return;
  state.history = {};
  state.prs = {};
  saveState();
  renderExercises();
  showToast("Storico e PR azzerati");
}
