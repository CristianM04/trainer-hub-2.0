//const BACKUP_STORAGE_KEY = "trainerHubState";

function isValidBackup(data) {
  return (
    Boolean(data) &&
    typeof data === "object" &&
    Array.isArray(data.workouts) &&
    data.workouts.length > 0
  );
}

function exportBackupJson() {
  try {
    // Usa lo stato in memoria se c'è, altrimenti ripiega sul localStorage
    const sourceData =
      typeof state !== "undefined" && state
        ? state
        : JSON.parse(localStorage.getItem(BACKUP_STORAGE_KEY) || "{}");

    if (!isValidBackup(sourceData)) {
      throw new Error("Nessun dato valido da esportare");
    }

    const jsonText = JSON.stringify(sourceData, null, 2);
    const blob = new Blob([jsonText], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `trainer-hub-backup-${today}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
    showToast("Backup JSON esportato");
  } catch (error) {
    console.error(error);
    showToast("Errore durante l'esportazione");
  }
}

function importBackupJson(event) {
  const input = event?.target;
  const file = input?.files?.[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ""));

      // Controllo PRIMA di chiedere conferma: se il file è rotto, mi fermo subito
      if (!isValidBackup(parsed)) {
        showToast("File JSON non valido");
        return;
      }

      const ok = confirm(
        "Importare questo backup sostituirà i dati attuali. Continuare?"
      );
      if (!ok) return;

      localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(parsed));

      state = loadState();
      saveState();
      applySettings();
      renderProfile();
      renderWorkoutsDropdown();
      renderExercises();
      renderPlanner();
      resetTimer();

      showToast("Backup importato con successo");
    } catch (error) {
      console.error(error);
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
