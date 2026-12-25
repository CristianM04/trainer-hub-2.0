// Entry point di Trainer Hub: collega i pulsanti principali, avvia l'app e registra il Service Worker.
// I moduli sono suddivisi in js/:
//   catalogo.js      -> esercizi, media RepDB e suggerimenti tecnici
//   storico.js       -> storico sessioni, delta ultima volta, PR, e1RM e grafico SVG
//   stato.js         -> stato, localStorage, impostazioni e profilo
//   timer.js         -> timer di recupero e segnale acustico
//   ui.js            -> toast, suono click, tab, modali, banner, splash e info esercizi
//   schede.js        -> schede, esercizi attivi, completamento, planner e ricerca catalogo
//   import-export.js -> esportazione e importazione backup JSON

document.getElementById("openProfileBtn").onclick = () => {
  openProfileView();
  openModal("profileModal");
};

document.getElementById("openAddModalBtn").onclick = () => openAddModal("exercises");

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
ensureRepDbAttribution();

window.addEventListener("DOMContentLoaded", () => {
  setTimeout(hideSplashScreen, 1200);
});
setTimeout(hideSplashScreen, 2600);
