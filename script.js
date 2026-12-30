const appStartTime = Date.now();

// Safe Lifecycle Ready Handler (Supports Web, WKWebView & Capacitor)
function onReady(fn) {
  if (document.readyState === "complete" || document.readyState === "interactive") {
    setTimeout(fn, 1);
  } else {
    document.addEventListener("DOMContentLoaded", fn);
  }
}

function safeCreateIcons() {
  if (typeof lucide !== "undefined" && lucide && typeof lucide.createIcons === "function") {
    try {
      lucide.createIcons();
    } catch (e) {
      console.warn("lucide.createIcons error:", e);
    }
  }
}

// --- DATA ---
const DEFAULT_ROUTINE = [
  {
    day: "Lunes",
    title: "Juntos - Pierna y Glúteo",
    exercises: [
      {
        name: "Sentadilla (Barra o Hack)",
        image: "./assets/exercises/squat.jpg",
        sets: "3",
        reps: "8-10",
        rir: "RIR 2",
        notes:
          "El rey. Facu: pies ancho de hombros. Alma: un pelín más abierto. Prioricen profundidad. Descanso: 3 min.",
        muscles: {
          primary: ["quads", "glutes"],
          secondary: ["hamstrings", "lower_back"],
        },
      },
      {
        name: "Hip Thrust (Máquina o Barra)",
        image: "./assets/exercises/hip_thrust.jpg",
        sets: "4",
        reps: "10-12",
        rir: "RIR 1",
        notes:
          "Contracción máxima de glúteo arriba (1 seg). Mentón pegado al pecho. Descanso: 2 min.",
        muscles: { primary: ["glutes"], secondary: ["hamstrings"] },
      },
      {
        name: "Prensa de Piernas",
        image: "./assets/exercises/leg_press.jpg",
        sets: "3",
        reps: "12-15",
        rir: "RIR 1",
        notes:
          "Enfoque cuádriceps. Pies zona media. Bajar controlado (3 seg). Descanso: 90 seg.",
        muscles: { primary: ["quads"], secondary: ["glutes", "hamstrings"] },
      },
      {
        name: "Sillón de Aductores (Máquina)",
        image: "./assets/exercises/adductor.jpg",
        sets: "3",
        reps: "15-20",
        rir: "RIR 1",
        notes:
          "Facu: Rango medio (no abras todo por el pubis). Alma: Rango completo. Sostengan 1 seg al cerrar. Descanso: 60 seg.",
        muscles: { primary: ["adductors"], secondary: [] },
      },
      {
        name: "Sillón de Cuádriceps (Extensiones)",
        image: "./assets/exercises/leg_extension.jpg",
        sets: "3",
        reps: "15-20",
        rir: "RIR 0",
        notes:
          "Bombeo final. Aguanta 1 seg arriba con piernas rectas. Descanso: 60 seg.",
        muscles: { primary: ["quads"], secondary: [] },
      },
      {
        name: "Curl Femoral (Máquina)",
        image: "./assets/exercises/leg_curl.jpg",
        sets: "3",
        reps: "12-15",
        rir: "RIR 0",
        notes:
          "Isquios. No despeguen la cadera del asiento. Controlen la bajada. Descanso: 60 seg.",
        muscles: { primary: ["hamstrings"], secondary: ["calves"] },
      },
      {
        name: "Gemelos en Máquina (Pantorrillas)",
        image: "./assets/exercises/calf_raise.jpg",
        sets: "4",
        reps: "15-20",
        rir: "RIR 0",
        notes: "Talón bien abajo, punta bien arriba. Descanso: 45 seg.",
        muscles: { primary: ["calves"], secondary: [] },
      },
    ],
  },
  {
    day: "Martes",
    title: "Solo Facundo - Empuje PESADO",
    exercises: [
      {
        name: "Press de Banca Plano (Barra)",
        image: "./assets/exercises/bench_press.jpg",
        sets: "4",
        reps: "6-8",
        rir: "RIR 2",
        notes:
          "Carga pesada. Pies anclados al piso. Retracción escapular. Descanso: 3 min.",
        muscles: { primary: ["chest"], secondary: ["triceps", "shoulders"] },
      },
      {
        name: "Press Declinado (Barra o Manc)",
        image: "./assets/exercises/decline_press.jpg",
        sets: "3",
        reps: "8-10",
        rir: "RIR 2",
        notes:
          "Nuevo. Enfoca la línea inferior del pecho. Menos estrés en hombros. Descanso: 2-3 min.",
        muscles: { primary: ["chest"], secondary: ["triceps"] },
      },
      {
        name: "Press Inclinado (Máquina)",
        image: "./assets/exercises/incline_press.jpg",
        sets: "3",
        reps: "10-12",
        rir: "RIR 1",
        notes:
          "Completa el desarrollo del pecho superior. Movimiento controlado. Descanso: 2 min.",
        muscles: { primary: ["chest"], secondary: ["triceps", "shoulders"] },
      },
      {
        name: "Fondos (Dips) en Paralelas",
        image: "./assets/exercises/dips.jpg",
        sets: "3",
        reps: "Fallo",
        rir: "RIR 0",
        notes:
          "Al fallo. Inclina el torso. Si puedes lastrarte (agregar peso), hazlo. Descanso: 90 seg.",
        muscles: { primary: ["chest", "triceps"], secondary: ["shoulders"] },
      },
      {
        name: "Elevaciones Laterales (Manc)",
        image: "./assets/exercises/lateral_raise_db.jpg",
        sets: "4",
        reps: "15-20",
        rir: "RIR 0",
        notes:
          "Codos semiflexionados. Hazlas estrictas, sin impulsarte con las piernas. Descanso: 60 seg.",
        muscles: { primary: ["shoulders"], secondary: ["traps"] },
      },
      {
        name: "Aperturas (Peck Deck)",
        image: "./assets/exercises/chest_fly.jpg",
        sets: "3",
        reps: "15-20",
        rir: "RIR 0",
        notes:
          "Bombeo final de pecho. Estira al máximo, aprieta al centro. Descanso: 60 seg.",
        muscles: { primary: ["chest"], secondary: [] },
      },
      {
        name: "Extensiones Tríceps (Polea)",
        image: "./assets/exercises/tricep_pushdown.jpg",
        sets: "3",
        reps: "12-15",
        rir: "RIR 0",
        notes: "Barra recta o V. Codos pegados a costillas. Descanso: 60 seg.",
        muscles: { primary: ["triceps"], secondary: [] },
      },
      {
        name: "Extensión Unilateral (Manc/Polea)",
        image: "./assets/exercises/tricep_single_arm.jpg",
        sets: "3",
        reps: "12-15",
        rir: "RIR 0",
        notes:
          "Nuevo. Agarre supino (palma arriba) a una mano. Aisla la cabeza interna. Descanso: 45 seg.",
        muscles: { primary: ["triceps"], secondary: [] },
      },
    ],
  },
  {
    day: "Miércoles",
    title: "Juntos - Tren Superior",
    exercises: [
      {
        name: "Jalón al Pecho (Agarre Ancho)",
        image: "./assets/exercises/lat_pulldown_wide.jpg",
        sets: "3",
        reps: "10-12",
        rir: "RIR 2",
        notes: "Dorsal ancho. Pecho arriba, sin balanceo. Descanso: 2 min.",
        muscles: { primary: ["lats"], secondary: ["biceps", "forearms"] },
      },
      {
        name: "Press Militar (Máquina)",
        image: "./assets/exercises/military_press.jpg",
        sets: "3",
        reps: "10-12",
        rir: "RIR 1",
        notes: "Hombros fuertes. Espalda apoyada firmemente. Descanso: 90 seg.",
        muscles: { primary: ["shoulders"], secondary: ["triceps"] },
      },
      {
        name: "Remo en Polea Baja",
        image: "./assets/exercises/seated_cable_row.jpg",
        sets: "3",
        reps: "12-15",
        rir: "RIR 1",
        notes:
          "Densidad de espalda. Codos rozan las costillas. Descanso: 90 seg.",
        muscles: { primary: ["lats", "traps"], secondary: ["biceps"] },
      },
      {
        name: "Press Pecho Plano (Mancuernas)",
        image: "./assets/exercises/dumbbell_bench_press.jpg",
        sets: "3",
        reps: "10-12",
        rir: "RIR 2",
        notes: "Estiramiento profundo del pectoral. Descanso: 2 min.",
        muscles: { primary: ["chest"], secondary: ["triceps", "shoulders"] },
      },
      {
        name: "Elevaciones Laterales (Polea o Mancuernas)",
        image: "./assets/exercises/lateral_raise_cable.jpg",
        sets: "3",
        reps: "15-20",
        rir: "RIR 0",
        notes: "Deltoides lateral. Controlen la bajada. Descanso: 60 seg.",
        muscles: { primary: ["shoulders"], secondary: ["traps"] },
      },
      {
        name: "Curl de Bíceps con Barra (Z o Recta)",
        image: "./assets/exercises/barbell_curl.jpg",
        sets: "3",
        reps: "12-15",
        rir: "RIR 0",
        notes:
          "Nuevo. Brazos. Codos fijos, solo muevan antebrazos. Descanso: 60 seg.",
        muscles: { primary: ["biceps"], secondary: ["forearms"] },
      },
    ],
  },
  {
    day: "Jueves",
    title: "Solo Facundo - Tracción VOLUMEN",
    exercises: [
      {
        name: "Jalón al Pecho (Agarre Neutro)",
        image: "./assets/exercises/lat_pulldown_neutral.jpg",
        sets: "4",
        reps: "8-10",
        rir: "RIR 1",
        notes:
          "Agarre cerrado/triángulo. Jala con fuerza explosiva, sube controlado. Descanso: 2 min.",
        muscles: { primary: ["lats", "biceps"], secondary: ["forearms"] },
      },
      {
        name: "Remo en Máquina (o T-Bar)",
        image: "./assets/exercises/tbar_row.jpg",
        sets: "4",
        reps: "8-10",
        rir: "RIR 1",
        notes:
          "Serie extra. Carga pesado. Apoya el pecho para cuidar tu lumbar. Descanso: 2 min.",
        muscles: {
          primary: ["lats", "traps"],
          secondary: ["biceps", "lower_back"],
        },
      },
      {
        name: "Encogimientos (Shrugs) con Mancuernas",
        image: "./assets/exercises/shrugs.jpg",
        sets: "4",
        reps: "12-15",
        rir: "RIR 1",
        notes:
          "Nuevo. Sube los hombros a las orejas. Aguanta 2 seg arriba. Descanso: 90 seg.",
        muscles: { primary: ["traps"], secondary: [] },
      },
      {
        name: "Pull-Over en Polea Alta",
        image: "./assets/exercises/pullover.jpg",
        sets: "3",
        reps: "15-20",
        rir: "RIR 0",
        notes:
          "Aislamiento puro del dorsal. Mantén tensión constante. Descanso: 60 seg.",
        muscles: { primary: ["lats"], secondary: ["chest"] },
      },
      {
        name: "Vuelos Posteriores (Pájaros)",
        image: "./assets/exercises/rear_delt_fly.jpg",
        sets: "3",
        reps: "15-20",
        rir: "RIR 0",
        notes:
          "Hombro posterior. No juntes las escápulas, aisla el deltoides. Descanso: 60 seg.",
        muscles: { primary: ["shoulders"], secondary: ["traps"] },
      },
      {
        name: "Curl Predicador (Máquina)",
        image: "./assets/exercises/preacher_curl.jpg",
        sets: "3",
        reps: "10-12",
        rir: "RIR 0",
        notes:
          "Banco Scott. Estira todo el brazo. El bíceps crece en la bajada. Descanso: 60 seg.",
        muscles: { primary: ["biceps"], secondary: [] },
      },
      {
        name: "Curl Martillo (Mancuernas)",
        image: "./assets/exercises/hammer_curl.jpg",
        sets: "3",
        reps: "10-12",
        rir: "RIR 0",
        notes: "Pesado. Palmas enfrentadas. Descanso: 60 seg.",
        muscles: { primary: ["biceps", "forearms"], secondary: [] },
      },
      {
        name: "Curl de Muñeca (Barra tras espalda)",
        image: "./assets/exercises/wrist_curl.jpg",
        sets: "3",
        reps: "15-20",
        rir: "RIR 0",
        notes:
          "Nuevo. Barra detrás de los glúteos. Enrolla solo con las muñecas. Descanso: 45 seg.",
        muscles: { primary: ["forearms"], secondary: [] },
      },
    ],
  },
  {
    day: "Viernes",
    title: "Juntos - Full Body - VERSIÓN FINAL CON BONUS",
    exercises: [
      {
        name: "Peso Muerto Rumano (Manc/Barra)",
        image: "./assets/exercises/romanian_deadlift.jpg",
        sets: "3",
        reps: "10-12",
        rir: "RIR 2",
        notes:
          "Cadera atrás. Rodillas semi-rígidas. La barra baja pegada a las piernas. Descanso: 2 min.",
        muscles: {
          primary: ["hamstrings", "glutes"],
          secondary: ["lower_back"],
        },
      },
      {
        name: "Press de Pecho (Máquina)",
        image: "./assets/exercises/machine_chest_press.jpg",
        sets: "3",
        reps: "12-15",
        rir: "RIR 0",
        notes:
          "Empuje seguro. Enfócate en el pecho, no en los hombros. Descanso: 90 seg.",
        muscles: { primary: ["chest", "triceps"], secondary: ["shoulders"] },
      },
      {
        name: "Sillón de Cuádriceps (Leg Ext.)",
        image: "./assets/exercises/leg_extension.jpg",
        sets: "3",
        reps: "15-20",
        rir: "RIR 0",
        notes: "Aguanta 1 seg arriba. Quema, pero sirve. Descanso: 60 seg.",
        muscles: { primary: ["quads"], secondary: [] },
      },
      {
        name: "Sillón de Aductores (Máquina)",
        image: "./assets/exercises/adductor.jpg",
        sets: "3",
        reps: "15-20",
        rir: "RIR 2",
        notes:
          "Facu: Peso liviano (bombeo), altas repes. ¡Cuida el pubis! Alma: Dale intensidad normal. Descanso: 60 seg.",
        muscles: { primary: ["adductors"], secondary: [] },
      },
      {
        name: "Patada de Glúteo en Máquina",
        image: "./assets/exercises/glute_kickback.jpg",
        sets: "4",
        reps: "12-15",
        rir: "RIR 0",
        notes:
          "Pecho apoyado. Empuja con el talón. Sin arquear la espalda baja. Descanso: 60 seg.",
        muscles: { primary: ["glutes"], secondary: ["hamstrings"] },
      },
      {
        name: "Face Pull (Polea Alta)",
        image: "./assets/exercises/face_pull.jpg",
        sets: "3",
        reps: "15-20",
        rir: "RIR 1",
        notes:
          "Salud de hombros. Cuerda a la frente, codos arriba y atrás. Descanso: 60 seg.",
        muscles: { primary: ["shoulders", "traps"], secondary: [] },
      },
      {
        name: "Copa Tríceps (Mancuerna a 2 manos)",
        image: "./assets/exercises/overhead_triceps.jpg",
        sets: "3",
        reps: "12-15",
        rir: "RIR 0",
        notes:
          "Sentado. Cabeza larga del tríceps. Codos cerrados apuntando al techo. Descanso: 60 seg.",
        muscles: { primary: ["triceps"], secondary: [] },
      },
      {
        name: "BONUS A ELECCIÓN (Ver abajo)",
        image: "./assets/exercises/concentration_curl.jpg",
        sets: "3",
        reps: "12-15",
        rir: "RIR 0",
        notes:
          "Alma: Curl Manc. Alternado (Bíceps). Facu: Press Inclinado Manc. (Pecho Superior). Descanso: 60 seg.",
        muscles: { primary: ["biceps", "chest"], secondary: [] },
      },
    ],
  },
];

let routinesList = [];
let activeRoutineId = 'routine-1';
let routineData = [];
let completedSets = {};
let setWeights = {};
let setReps = {};
let lastLocalUpdates = {};
let whoTrainsToday = localStorage.getItem("gymWhoTrainsToday") || "both"; // 'both', 'facu', 'alma'
let sessionTraineeSelected = false;

function openWhoTrainsModal() {
  const modal = document.getElementById("who-trains-gatekeeper");
  if (modal) {
    modal.classList.remove("hidden", "opacity-0", "pointer-events-none");
    modal.classList.add("flex");
    if (typeof lucide !== "undefined" && lucide.createIcons) {
      safeCreateIcons();
    }
  }
}

function closeWhoTrainsModal() {
  const modal = document.getElementById("who-trains-gatekeeper");
  if (modal) {
    modal.classList.add("opacity-0", "pointer-events-none");
    setTimeout(() => {
      modal.classList.add("hidden");
      modal.classList.remove("flex", "opacity-0", "pointer-events-none");
      
      const appContent = document.getElementById("app-content");
      if (appContent) {
        appContent.classList.remove("hidden");
        appContent.classList.add("flex");
      }
    }, 250);
  }
}

function selectWhoTrainsToday(who) {
  if (who !== "facu" && who !== "alma" && who !== "both") {
    who = "both";
  }
  whoTrainsToday = who;
  sessionTraineeSelected = true;
  localStorage.setItem("gymWhoTrainsToday", who);
  localStorage.setItem("gymWhoTrainsPromptDate", new Date().toDateString());
  
  closeWhoTrainsModal();
  updateWhoTrainsUI();
  updateThemeColor();
  renderContent();
  updateGamificationUI();
  if (typeof updateLiveVolumeUI === "function") {
    updateLiveVolumeUI();
  }
  if (currentView === "nutrition" && typeof renderNutritionView === "function") {
    renderNutritionView();
  }
}

function updateThemeColor() {
  document.body.classList.remove('theme-facu', 'theme-alma', 'theme-both');
  document.body.classList.add(`theme-${whoTrainsToday}`);
}

function updateWhoTrainsUI() {
  const showDuo = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : true;
  const slots = typeof resolveActiveDuoSlots === "function"
    ? resolveActiveDuoSlots()
    : { primary: { label: "Facu" }, secondary: { label: "Alma" } };
  const primaryLabel = slots?.primary?.label || "Facu";
  const secondaryLabel = slots?.secondary?.label || "Alma";

  const headerLabel = document.getElementById("header-who-label");
  const headerBadge = document.getElementById("header-who-badge");
  if (headerLabel && headerBadge) {
    if (!showDuo) {
      headerBadge.classList.add("hidden");
      headerBadge.style.display = "none";
    } else {
      headerBadge.classList.remove("hidden");
      headerBadge.style.display = "flex";
      if (whoTrainsToday === "facu") {
        headerLabel.textContent = primaryLabel;
        headerBadge.className = "flex items-center gap-1.5 px-2.5 py-1 bg-slate-950 border-2 border-[var(--accent-facu)] rounded-lg text-xs font-mono font-black uppercase text-[var(--accent-facu)] shadow-[2px_2px_0px_#000]";
      } else if (whoTrainsToday === "alma") {
        headerLabel.textContent = secondaryLabel;
        headerBadge.className = "flex items-center gap-1.5 px-2.5 py-1 bg-slate-950 border-2 border-[var(--accent-alma)] rounded-lg text-xs font-mono font-black uppercase text-[var(--accent-alma)] shadow-[2px_2px_0px_#000]";
      } else {
        headerLabel.textContent = "Ambos";
        headerBadge.className = "flex items-center gap-1.5 px-2.5 py-1 bg-slate-950 border-2 border-[var(--accent-vigor)] rounded-lg text-xs font-mono font-black uppercase text-[var(--accent-vigor)] shadow-[2px_2px_0px_#000]";
      }
    }
  }

  const volFacuBadge = document.getElementById("session-vol-primary-card") || document.querySelector(".user-volume-badge.facu");
  const volAlmaBadge = document.getElementById("session-vol-secondary-card") || document.querySelector(".user-volume-badge.alma");
  if (volFacuBadge) {
    const hidePrimary = showDuo && whoTrainsToday === "alma";
    volFacuBadge.classList.toggle("hidden", hidePrimary);
    volFacuBadge.style.display = hidePrimary ? "none" : "inline-flex";
  }
  if (volAlmaBadge) {
    const hideSecondary = !showDuo || whoTrainsToday === "facu";
    volAlmaBadge.classList.toggle("hidden", hideSecondary);
    volAlmaBadge.style.display = hideSecondary ? "none" : "inline-flex";
  }
}

function checkPromptWhoTrainsToday() {
  if (typeof applyDuoModeVisibility === "function") {
    applyDuoModeVisibility();
  }
  const onboardingNeeded = typeof shouldPresentOnboarding === "function" && shouldPresentOnboarding();
  const showDuo = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : true;

  if (onboardingNeeded) {
    const appContent = document.getElementById("app-content");
    if (appContent) {
      appContent.classList.remove("hidden");
      appContent.classList.add("flex");
    }
    if (typeof openOnboardingModal === "function") {
      openOnboardingModal();
    }
  } else if (!showDuo) {
    whoTrainsToday = "facu";
    sessionTraineeSelected = true;
    const appContent = document.getElementById("app-content");
    if (appContent) {
      appContent.classList.remove("hidden");
      appContent.classList.add("flex");
    }
  } else if (!sessionTraineeSelected) {
    openWhoTrainsModal();
  } else {
    const appContent = document.getElementById("app-content");
    if (appContent) {
      appContent.classList.remove("hidden");
      appContent.classList.add("flex");
    }
  }
  updateThemeColor();
  updateWhoTrainsUI();
}

window.selectWhoTrainsToday = selectWhoTrainsToday;
window.openWhoTrainsModal = openWhoTrainsModal;
window.closeWhoTrainsModal = closeWhoTrainsModal;
window.updateWhoTrainsUI = updateWhoTrainsUI;
window.checkPromptWhoTrainsToday = checkPromptWhoTrainsToday;

// Data Migration for legacy users (preserves weights & progress under routine-1)
function migrateLegacyData() {
  const legacySets = localStorage.getItem("gymRoutineSets");
  if (legacySets) {
    localStorage.setItem("gymRoutineSets_routine-1", legacySets);
    localStorage.removeItem("gymRoutineSets");
  }
  const legacyWeights = localStorage.getItem("gymRoutineWeights");
  if (legacyWeights) {
    localStorage.setItem("gymRoutineWeights_routine-1", legacyWeights);
    localStorage.removeItem("gymRoutineWeights");
  }
}

// Load routine weights and sets for the active routine ID
function loadActiveRoutineState() {
  completedSets = JSON.parse(localStorage.getItem("gymRoutineSets_" + activeRoutineId)) || {};
  setWeights = JSON.parse(localStorage.getItem("gymRoutineWeights_" + activeRoutineId)) || {};
  setReps = JSON.parse(localStorage.getItem("gymRoutineReps_" + activeRoutineId)) || {};
}


const EXERCISE_IMAGES_MAP = {
  "Sentadilla (Barra o Hack)": "./assets/exercises/squat.jpg",
  "Hip Thrust (Máquina o Barra)": "./assets/exercises/hip_thrust.jpg",
  "Prensa de Piernas": "./assets/exercises/leg_press.jpg",
  "Sillón de Aductores (Máquina)": "./assets/exercises/adductor.jpg",
  "Sillón de Cuádriceps (Extensiones)": "./assets/exercises/leg_extension.jpg",
  "Sillón de Cuádriceps (Leg Ext.)": "./assets/exercises/leg_extension.jpg",
  "Curl Femoral (Máquina)": "./assets/exercises/leg_curl.jpg",
  "Gemelos en Máquina (Pantorrillas)": "./assets/exercises/calf_raise.jpg",
  "Peso Muerto Rumano (Manc/Barra)": "./assets/exercises/romanian_deadlift.jpg",
  "Patada de Glúteo en Máquina": "./assets/exercises/glute_kickback.jpg",

  "Press de Banca Plano (Barra)": "./assets/exercises/bench_press.jpg",
  "Press Declinado (Barra o Manc)": "./assets/exercises/decline_press.jpg",
  "Press Inclinado (Máquina)": "./assets/exercises/incline_press.jpg",
  "Press de Pecho (Máquina)": "./assets/exercises/machine_chest_press.jpg",
  "Press Pecho Plano (Mancuernas)": "./assets/exercises/dumbbell_bench_press.jpg",
  "Aperturas (Peck Deck)": "./assets/exercises/chest_fly.jpg",
  "Fondos (Dips) en Paralelas": "./assets/exercises/dips.jpg",

  "Extensiones Tríceps (Polea)": "./assets/exercises/tricep_pushdown.jpg",
  "Extensión Unilateral (Manc/Polea)": "./assets/exercises/tricep_single_arm.jpg",
  "Copa Tríceps (Mancuerna a 2 manos)": "./assets/exercises/overhead_triceps.jpg",

  "Jalón al Pecho (Agarre Ancho)": "./assets/exercises/lat_pulldown_wide.jpg",
  "Jalón al Pecho (Agarre Neutro)": "./assets/exercises/lat_pulldown_neutral.jpg",
  "Remo en Máquina (o T-Bar)": "./assets/exercises/tbar_row.jpg",
  "Remo en Polea Baja": "./assets/exercises/seated_cable_row.jpg",
  "Pull-Over en Polea Alta": "./assets/exercises/pullover.jpg",

  "Press Militar (Máquina)": "./assets/exercises/military_press.jpg",
  "Elevaciones Laterales (Manc)": "./assets/exercises/lateral_raise_db.jpg",
  "Elevaciones Laterales (Polea o Mancuernas)": "./assets/exercises/lateral_raise_cable.jpg",
  "Vuelos Posteriores (Pájaros)": "./assets/exercises/rear_delt_fly.jpg",
  "Face Pull (Polea Alta)": "./assets/exercises/face_pull.jpg",
  "Encogimientos (Shrugs) con Mancuernas": "./assets/exercises/shrugs.jpg",

  "Curl de Bíceps con Barra (Z o Recta)": "./assets/exercises/barbell_curl.jpg",
  "Curl Predicador (Máquina)": "./assets/exercises/preacher_curl.jpg",
  "Curl Martillo (Mancuernas)": "./assets/exercises/hammer_curl.jpg",
  "Curl de Muñeca (Barra tras espalda)": "./assets/exercises/wrist_curl.jpg",
  "BONUS A ELECCIÓN (Ver abajo)": "./assets/exercises/concentration_curl.jpg"
};

function getExerciseImage(exercise) {
  const name = typeof exercise === "string" ? exercise : (exercise?.exerciseName || exercise?.name || "");
  if (String(exercise?.exerciseId || "").startsWith("custom-")) return "";
  const direct = CatalogCore.BASE_EXERCISES.find(({ id }) => id === exercise?.exerciseId);
  const legacy = CatalogCore.resolveExerciseByLegacyName(name);
  const provided = CatalogCore.BASE_EXERCISES.find(({ image }) => image === exercise?.image);
  return direct?.image || legacy?.image || provided?.image || (Object.hasOwn(EXERCISE_IMAGES_MAP, name) ? EXERCISE_IMAGES_MAP[name] : null) || "./assets/exercises/squat.jpg";
}

function getExerciseRestSeconds(exercise) {
  const seconds = Number(exercise?.restSec);
  return Number.isInteger(seconds) && seconds >= 15 && seconds <= 600
    ? seconds
    : parseRestTime(exercise?.notes || "");
}

function getDefaultBaseRoutineId() {
  const session = typeof getStoredAuthSession === "function" ? getStoredAuthSession() : null;
  const uid = session && session.user && session.user.id ? String(session.user.id).trim() : "";
  return uid ? `routine-${uid}` : "routine-1";
}

function initializeRoutines() {
  migrateLegacyData();

  const defaultRoutineId = getDefaultBaseRoutineId();
  const storedList = localStorage.getItem("gymRoutinesList");
  const storedActiveId = localStorage.getItem("gymActiveRoutineId");
  const owner = routineOwnerId();

  routinesList = storedList ? JSON.parse(storedList).map((routine) => ({
    ...routine,
    isBase: routine.isBase || routine.id === "routine-1" || routine.id === defaultRoutineId,
  })) : [];
  let active = routinesList.find((routine) => routine.id === storedActiveId && RoutineBuilder.ownsRoutine(routine, owner))
    || routinesList.find((routine) => RoutineBuilder.ownsRoutine(routine, owner));
  if (!active) {
    active = { id: defaultRoutineId, userId: owner, name: "Rutina Base", data: DEFAULT_ROUTINE, isBase: true };
    routinesList.push(active);
    localStorage.setItem("gymRoutinesList", JSON.stringify(routinesList));
  }

  activeRoutineId = active.id;
  routineData = active.data;
  localStorage.setItem("gymActiveRoutineId", activeRoutineId);
}

const PRIMARY_FACU_ID = "197ab9a4-e3e6-40d3-8b61-55b3da6c1085";
const PRIMARY_ALMA_ID = "197ab9a4-e3e6-40d3-8b61-55b3da6c108a";

var duoState = {
  training_mode: "solo",
  onboarding_completed: true,
  has_active_link: false,
  partner: null,
  pending_invite: null,
};

function hydrateDuoStateFromStorage() {
  if (typeof localStorage === "undefined" || typeof localStorage.getItem !== "function") {
    return duoState;
  }
  try {
    const cachedDuo = localStorage.getItem("vigor_duo_state");
    if (cachedDuo) {
      const parsedDuo = JSON.parse(cachedDuo);
      if (parsedDuo && typeof parsedDuo === "object") {
        duoState = {
          training_mode: parsedDuo.training_mode === "duo" ? "duo" : "solo",
          onboarding_completed: parsedDuo.onboarding_completed !== undefined ? Boolean(parsedDuo.onboarding_completed) : true,
          partner: parsedDuo.partner || null,
          pending_invite: parsedDuo.pending_invite || null,
        };
      }
    }
  } catch (_) {}
  return duoState;
}

const SUPABASE_DEFAULT_URL = "https://gyocrhodtttlmgkszpeh.supabase.co";

function getSupabaseConfig() {
  const url = (window.__SUPABASE_URL__ || localStorage.getItem("gymSupabaseUrl") || SUPABASE_DEFAULT_URL).replace(/\/+$/, "");
  const key = window.__SUPABASE_ANON_KEY__ || window.__SUPABASE_KEY__ || localStorage.getItem("gymSupabaseKey") || "";
  return { url, key };
}

async function directSupabaseFetch(path, options = {}) {
  const { url, key } = getSupabaseConfig();
  let session = typeof getStoredAuthSession === "function" ? getStoredAuthSession() : null;
  const core = typeof getAuthCoreApi === "function" ? getAuthCoreApi() : null;

  if (session) {
    const isExpired = core && typeof core.isSessionExpired === "function"
      ? core.isSessionExpired(session)
      : !session.access_token;
    if (isExpired) {
      session = null;
      if (typeof authSession !== "undefined") authSession = null;
      if (typeof authUser !== "undefined") authUser = null;
      if (typeof localStorage !== "undefined" && typeof localStorage.removeItem === "function") {
        try {
          localStorage.removeItem("vigor_auth_session");
        } catch (_) {}
      }
    }
  }

  const authHeaders = typeof getApiAuthHeaders === "function" ? getApiAuthHeaders() : {};
  const sessionBearer = authHeaders.Authorization || (session && session.access_token ? `Bearer ${String(session.access_token).trim()}` : "");

  if (typeof window !== "undefined" && window.__AUTH_REQUIRED__ === true && !sessionBearer) {
    throw new Error("Sesión requerida o expirada.");
  }

  if (!url || !key) return null;

  const bearerHeader = sessionBearer || `Bearer ${key}`;
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: bearerHeader,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(text || `Supabase error (${response.status})`);
  }
  if (response.status === 204) return null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) return response.json();
  return response.text();
}

function getCloudUserId() {
  const session = typeof getStoredAuthSession === "function" ? getStoredAuthSession() : null;
  if (session && session.user && session.user.id) {
    return String(session.user.id);
  }
  let userId = localStorage.getItem("gymCloudUserId");
  if (!userId || userId.startsWith("gym-user-") || userId === "test-user-id") {
    userId = PRIMARY_FACU_ID;
    localStorage.setItem("gymCloudUserId", userId);
  }
  return userId;
}

function getAlmaUserId() {
  let userId = localStorage.getItem("gymAlmaCloudUserId");
  if (!userId || userId.startsWith("gym-user-") || userId === "test-user-ia") {
    userId = PRIMARY_ALMA_ID;
    localStorage.setItem("gymAlmaCloudUserId", userId);
  }
  return userId;
}

function getCloudApiBaseUrl() {
  return localStorage.getItem("gymCloudApiBaseUrl") || (window.__CLOUD_API_URL__ || "");
}

const deletingRoutines = new Set();
const cloudSaveRequests = new Set();

const cloudAdapter = {
  async getState() {
    // 1. Direct Supabase Query (Universal, reliable on iOS, Android, Capacitor, PWA, Web)
    // Note: routine_days and routine_exercises are intentionally omitted because applyCloudState
    // reads routine.data directly from `routines`, and querying routine_exercises hits Postgres statement timeout.
    try {
      if (!getSupabaseConfig().key) throw new Error("Supabase directo sin configurar.");
      const results = await Promise.allSettled([
        directSupabaseFetch("profiles?select=*"),
        directSupabaseFetch("routines?select=*&order=is_base.desc,created_at.asc"),
        directSupabaseFetch("training_history?select=*&date_key=neq.weightsState&order=date_key.desc&limit=120"),
        directSupabaseFetch("gamification?select=*"),
        directSupabaseFetch("water_state?select=*"),
        directSupabaseFetch("nutrition_goals?select=*"),
        directSupabaseFetch("nutrition_meals?select=*&order=updated_at.desc&limit=200"),
      ]);

      const [
        profilesRes,
        routinesRes,
        historyRes,
        gamificationRes,
        waterRes,
        nutritionGoalsRes,
        nutritionMealsRes,
      ] = results;
      const anyFulfilled = results.some((r) => r.status === "fulfilled");
      if (anyFulfilled) {
        return {
          profiles: profilesRes.status === "fulfilled" ? (profilesRes.value || []) : [],
          routines: routinesRes.status === "fulfilled" ? (routinesRes.value || []) : [],
          routine_days: [],
          routine_exercises: [],
          training_history: historyRes.status === "fulfilled" ? (historyRes.value || []) : [],
          gamification: gamificationRes.status === "fulfilled" ? (gamificationRes.value || []) : [],
          water_state: waterRes.status === "fulfilled" ? (waterRes.value || []) : [],
          nutrition_goals: nutritionGoalsRes.status === "fulfilled" ? (nutritionGoalsRes.value || []) : [],
          nutrition_meals: nutritionMealsRes.status === "fulfilled" ? (nutritionMealsRes.value || []) : [],
        };
      }
    } catch (e) {
      console.warn("Direct Supabase getState failed, attempting proxy fallback:", e);
    }

    // 2. Fallback to proxy endpoint if available
    try {
      const baseEndpoint = getAuthApiEndpoint("/api/state");

      if (baseEndpoint) {
        const duoCore = typeof getDuoCoreApi === "function" ? getDuoCoreApi() : null;
        const legacy = typeof isLegacyCompatibilityMode === "function" ? isLegacyCompatibilityMode() : true;
        const activeDuoPartnerId =
          !legacy &&
          typeof duoState !== "undefined" &&
          duoState?.partner?.id &&
          (duoCore && typeof duoCore.shouldShowDuoUI === "function"
            ? duoCore.shouldShowDuoUI({ isLegacyMode: legacy, training_mode: duoState.training_mode, partner: duoState.partner })
            : duoState.training_mode === "duo")
            ? duoState.partner.id
            : null;
        const endpoint = activeDuoPartnerId
          ? `${baseEndpoint}?partner_id=${encodeURIComponent(activeDuoPartnerId)}`
          : baseEndpoint;

        const response = await fetch(endpoint, {
          method: "GET",
          headers: {
            ...(typeof getApiAuthHeaders === "function" ? getApiAuthHeaders() : {}),
          },
        });
        if (response.status === 401) {
          const errPayload = await response.json().catch(() => ({}));
          if (errPayload && errPayload.errorCode === "AUTH_REQUIRED" && typeof openAuthScreen === "function") {
            openAuthScreen({ forceRequired: true });
          }
          return null;
        }
        if (response.ok) return await response.json();
      }
    } catch (e) {
      console.warn("Fallback proxy getState failed:", e);
    }

    return null;
  },

  async saveState(payload) {
    // 1. Direct Supabase Upsert
    try {
      if (!getSupabaseConfig().key) throw new Error("Supabase directo sin configurar.");
      const results = [];
      const headers = { Prefer: "resolution=merge-duplicates,return=minimal" };

      if (payload.profile) {
        results.push(directSupabaseFetch("profiles?on_conflict=id", {
          method: "POST",
          headers,
          body: JSON.stringify(payload.profile),
        }));
      }

      if (Array.isArray(payload.routines) && payload.routines.length > 0) {
        results.push(directSupabaseFetch("routines?on_conflict=id", {
          method: "POST",
          headers,
          body: JSON.stringify(payload.routines),
        }));
      }

      if (Array.isArray(payload.routine_days) && payload.routine_days.length > 0) {
        results.push(directSupabaseFetch("routine_days?on_conflict=id", {
          method: "POST",
          headers,
          body: JSON.stringify(payload.routine_days),
        }));
      }

      if (Array.isArray(payload.routine_exercises) && payload.routine_exercises.length > 0) {
        results.push(directSupabaseFetch("routine_exercises?on_conflict=id", {
          method: "POST",
          headers,
          body: JSON.stringify(payload.routine_exercises),
        }));
      }

      if (Array.isArray(payload.training_history) && payload.training_history.length > 0) {
        results.push(directSupabaseFetch("training_history?on_conflict=user_id,date_key", {
          method: "POST",
          headers,
          body: JSON.stringify(payload.training_history),
        }));
      }

      if (payload.gamification) {
        results.push(directSupabaseFetch("gamification?on_conflict=user_id", {
          method: "POST",
          headers,
          body: JSON.stringify(payload.gamification),
        }));
      }

      if (payload.water_state) {
        results.push(directSupabaseFetch("water_state?on_conflict=user_id", {
          method: "POST",
          headers,
          body: JSON.stringify(payload.water_state),
        }));
      }

      const nutritionResults = [];
      if (Array.isArray(payload.nutrition_goals) && payload.nutrition_goals.length > 0) {
        nutritionResults.push(directSupabaseFetch("nutrition_goals?on_conflict=user_id", {
          method: "POST",
          headers,
          body: JSON.stringify(payload.nutrition_goals),
        }));
      }
      if (Array.isArray(payload.nutrition_meals) && payload.nutrition_meals.length > 0) {
        nutritionResults.push(directSupabaseFetch("nutrition_meals?on_conflict=id", {
          method: "POST",
          headers,
          body: JSON.stringify(payload.nutrition_meals),
        }));
      }

      const [settled, nutritionSettled] = await Promise.all([
        Promise.allSettled(results),
        Promise.allSettled(nutritionResults),
      ]);
      const rejected = settled.filter((s) => s.status === "rejected");
      if (rejected.length > 0) {
        console.warn("Some direct Supabase upserts rejected:", rejected.map(r => r.reason?.message));
      } else {
        const nutritionRejected = nutritionSettled.filter((s) => s.status === "rejected");
        if (nutritionRejected.length > 0) {
          console.warn("Nutrition Supabase upsert warning:", nutritionRejected.map(r => r.reason?.message));
        }
        return true;
      }
    } catch (e) {
      console.warn("Direct Supabase saveState error:", e);
    }

    // 2. Fallback to proxy endpoint if direct failed
    try {
      const endpoint = getAuthApiEndpoint("/api/state");

      if (endpoint) {
        const duoCore = typeof getDuoCoreApi === "function" ? getDuoCoreApi() : null;
        const legacy = typeof isLegacyCompatibilityMode === "function" ? isLegacyCompatibilityMode() : true;
        const activeDuoPartnerId =
          !legacy &&
          typeof duoState !== "undefined" &&
          duoState?.partner?.id &&
          (duoCore && typeof duoCore.shouldShowDuoUI === "function"
            ? duoCore.shouldShowDuoUI({ isLegacyMode: legacy, training_mode: duoState.training_mode, partner: duoState.partner })
            : duoState.training_mode === "duo")
            ? duoState.partner.id
            : null;
        const postBody = activeDuoPartnerId
          ? { action: "save", partner_id: activeDuoPartnerId, payload }
          : { action: "save", payload };

        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(typeof getApiAuthHeaders === "function" ? getApiAuthHeaders() : {}),
          },
          body: JSON.stringify(postBody),
        });
        return response.ok;
      }
    } catch (e) {
      console.warn("Proxy saveState fallback failed:", e);
    }

    return false;
  },
};

async function fetchCloudState() {
  return cloudAdapter.getState();
}

function buildCloudPayload() {
  const session = typeof getStoredAuthSession === "function" ? getStoredAuthSession() : null;
  const authedUid = session && session.user && session.user.id ? String(session.user.id) : null;
  const activeAccent = currentAccentColor || localStorage.getItem("vigor_accent_color") || "#10b981";
  const activeTheme = currentTheme === "light" ? "light" : "dark";

  const profile = authedUid
    ? [
        {
          id: authedUid,
          display_name: authProfile?.display_name || session.user?.user_metadata?.display_name || localStorage.getItem("gymUserDisplayName") || "Atleta",
          theme_mode: activeTheme,
          accent_color: activeAccent,
        },
      ]
    : [
        {
          id: getCloudUserId(),
          display_name: "Facu",
        },
        {
          id: getAlmaUserId(),
          display_name: "Alma",
        },
      ];

  // Only upsert self-owned routines so Direct Supabase never attempts writes on read-only partner routines (42501)
  const ownRoutinesList = (routinesList || []).filter((routine) => {
    if (typeof deletingRoutines !== "undefined" && deletingRoutines.has(routine.id)) return false;
    const ownerId = routine?.user_id || routine?.userId;
    if (authedUid && ownerId && String(ownerId) !== authedUid) {
      return false;
    }
    return true;
  });

  const routines = ownRoutinesList.map((routine) => ({
    id: routine.id,
    user_id: authedUid || routine.userId || routine.user_id || getCloudUserId(),
    name: routine.name,
    is_base: !!routine.isBase,
    is_active: routine.id === activeRoutineId,
    source: routine.isBase ? "base" : (routine.source || "ai"),
    data: routine.data || DEFAULT_ROUTINE,
  }));

  const routineTables = authedUid ? [] : ownRoutinesList.flatMap((routine) => {
    const { days, exercises } = buildRoutineTablesFromData(routine.id, routine.data || DEFAULT_ROUTINE);
    return [
      ...days,
      ...exercises,
    ];
  });

  const routine_days = routineTables.filter((row) => Object.prototype.hasOwnProperty.call(row, "day_index"));
  const routine_exercises = routineTables.filter((row) => Object.prototype.hasOwnProperty.call(row, "routine_day_id"));

  const legacyRoutineHistory = typeof isLegacyCompatibilityMode === "function" && isLegacyCompatibilityMode();
  const training_history = Object.entries(trainingHistory || {}).map(([date_key, entry]) => ({
    user_id: getCloudUserId(),
    date_key,
    routine_id: entry?.routineId || activeRoutineId || null,
    facu_trained: !!entry?.facu,
    alma_trained: !!entry?.alma,
    deleted: !!entry?.deleted,
    water: entry?.water || null,
    weights: entry?.weights || null,
    completed_sets: entry?.completed_sets || null,
    ...(entry?.exerciseSnapshots?.facu || ((!authedUid || legacyRoutineHistory) && entry?.exerciseSnapshots?.alma) ? {
      exercise_snapshots: authedUid && !legacyRoutineHistory
        ? { facu: entry.exerciseSnapshots.facu }
        : entry.exerciseSnapshots,
    } : {}),
  }));

  // PostgREST bulk upserts require the same columns on every row.
  if (training_history.some((row) => row.exercise_snapshots)) {
    for (const row of training_history) row.exercise_snapshots ||= {};
  }

  const facu = gamification.facu || {};
  const alma = gamification.alma || {};
  const nutritionPayload = typeof buildNutritionCloudPayload === "function"
    ? buildNutritionCloudPayload()
    : { nutrition_goals: [], nutrition_meals: [] };

  const scopedNutritionGoals = authedUid
    ? (nutritionPayload.nutrition_goals || []).map((g) => ({ ...g, user_id: authedUid }))
    : (nutritionPayload.nutrition_goals || []);
  const scopedNutritionMeals = authedUid
    ? (nutritionPayload.nutrition_meals || []).map((m) => ({ ...m, user_id: authedUid }))
    : (nutritionPayload.nutrition_meals || []);

  const gamificationRows = authedUid
    ? [
        {
          user_id: authedUid,
          points: facu.points || 0,
          streak: facu.streak || 0,
          freezes: facu.freezes || 0,
          frozen_days: facu.frozenDays || [],
          achievements: facu.achievements || [],
          last_reset: facu.lastReset || 0,
          last_rescue_prompt_date: facu.lastRescuePromptDate || null,
        },
      ]
    : [
        {
          user_id: getCloudUserId(),
          points: facu.points || 0,
          streak: facu.streak || 0,
          freezes: facu.freezes || 0,
          frozen_days: facu.frozenDays || [],
          achievements: facu.achievements || [],
          last_reset: facu.lastReset || 0,
          last_rescue_prompt_date: facu.lastRescuePromptDate || null,
        },
        {
          user_id: getAlmaUserId(),
          points: alma.points || 0,
          streak: alma.streak || 0,
          freezes: alma.freezes || 0,
          frozen_days: alma.frozenDays || [],
          achievements: alma.achievements || [],
          last_reset: alma.lastReset || 0,
          last_rescue_prompt_date: alma.lastRescuePromptDate || null,
        },
      ];

  const waterRows = authedUid
    ? [
        {
          user_id: authedUid,
          current_water_ml: waterState.facu || 0,
          goal_ml: waterState.facuGoal || 2500,
          last_updated_date: waterState.date || new Date().toDateString(),
        },
      ]
    : [
        {
          user_id: getCloudUserId(),
          current_water_ml: waterState.facu || 0,
          goal_ml: waterState.facuGoal || 2500,
          last_updated_date: waterState.date || new Date().toDateString(),
        },
        {
          user_id: getAlmaUserId(),
          current_water_ml: waterState.alma || 0,
          goal_ml: waterState.almaGoal || 2500,
          last_updated_date: waterState.date || new Date().toDateString(),
        },
      ];

  return {
    profile,
    routines,
    routine_days,
    routine_exercises,
    training_history,
    gamification: gamificationRows,
    water_state: waterRows,
    nutrition_goals: scopedNutritionGoals,
    nutrition_meals: scopedNutritionMeals,
  };
}

function loadActiveRoutineStateFromHistory(triggerTimers = false) {
  const today = getDateKey(new Date());
  const todayRecord = trainingHistory[today];
  let changed = false;

  // Guard against sync right after reset
  if (Date.now() - (lastLocalUpdates["global-reset"] || 0) < 6000) {
    return false;
  }

  if (todayRecord) {
    
    // 1. Merge completed sets
    if (todayRecord.completed_sets) {
      const cloudSets = todayRecord.completed_sets;
      const mergedSets = { ...completedSets };
      let setsChanged = false;
      
      Object.keys(cloudSets).forEach((key) => {
        if (key.endsWith("_ts")) return; // Skip timestamp keys
        
        if (!mergedSets[key]) {
          mergedSets[key] = { facu: false, alma: false };
        }
        if (!mergedSets[key + "_ts"]) {
          mergedSets[key + "_ts"] = { facu: 0, alma: 0 };
        }
        
        if (typeof cloudSets[key] === "object" && cloudSets[key] !== null) {
          ["facu", "alma"].forEach((u) => {
            const snapshot = todayRecord.exerciseSnapshots?.[u]?.[key];
            if (snapshot && (snapshot.routineId !== activeRoutineId ||
              !RoutineBuilder.matchesSnapshot(snapshot, routineExerciseForSet(routineData, key)))) return;
            const localUpdateKey = `${key}-${u}`;
            if (Date.now() - (lastLocalUpdates[localUpdateKey] || 0) < 6000) {
              return; // Skip syncing this set from cloud
            }
            
            const cloudVal = cloudSets[key][u];
            const cloudTs = (cloudSets[key + "_ts"] && cloudSets[key + "_ts"][u]) || 0;
            const localVal = mergedSets[key][u];
            const localTs = (mergedSets[key + "_ts"] && mergedSets[key + "_ts"][u]) || 0;
            
            if (cloudTs > localTs || (cloudTs === localTs && localVal !== cloudVal)) {
              // Trigger local timer if synced checkmark went from false to true
              if (triggerTimers && !localVal && cloudVal) {
                try {
                  const parts = key.split("-");
                  const dayIdx = parseInt(parts[0]);
                  const exIdx = parseInt(parts[1]);
                  const dayData = routineData[dayIdx];
                  if (dayData) {
                    const exercise = dayData.exercises[exIdx];
                    if (exercise) {
                      const exerciseName = exercise.name;
                      const restTime = getExerciseRestSeconds(exercise);
                      showTimer(u, exerciseName, restTime);
                    }
                  }
                } catch (e) {
                  console.warn("Failed to trigger synchronized timer", e);
                }
              }
              
              mergedSets[key][u] = cloudVal;
              mergedSets[key + "_ts"][u] = cloudTs;
              setsChanged = true;
            }
          });
        }
      });
      
      if (setsChanged) {
        completedSets = mergedSets;
        localStorage.setItem("gymRoutineSets_" + activeRoutineId, JSON.stringify(completedSets));
        changed = true;
      }
    }
    
    // 2. Merge weights
    if (todayRecord.weights) {
      const cloudWeights = todayRecord.weights;
      const mergedWeights = { ...setWeights };
      const mergedReps = { ...setReps };
      let weightsChanged = false;
      
      Object.keys(cloudWeights).forEach((key) => {
        if (key.endsWith("_ts")) return; // Skip timestamp keys
        
        if (!mergedWeights[key]) {
          mergedWeights[key] = { facu: "", alma: "" };
        }
        if (!mergedWeights[key + "_ts"]) {
          mergedWeights[key + "_ts"] = { facu: 0, alma: 0 };
        }
        
        if (typeof cloudWeights[key] === "object" && cloudWeights[key] !== null) {
          ["facu", "alma"].forEach((u) => {
            const snapshot = todayRecord.exerciseSnapshots?.[u]?.[key];
            if (snapshot && (snapshot.routineId !== activeRoutineId ||
              !RoutineBuilder.matchesSnapshot(snapshot, routineExerciseForSet(routineData, key)))) return;
            const localUpdateKey = `${key}-${u}-weight`;
            if (Date.now() - (lastLocalUpdates[localUpdateKey] || 0) < 6000) {
              return; // Skip syncing this weight from cloud
            }
            
            const cloudVal = cloudWeights[key][u];
            const cloudTs = (cloudWeights[key + "_ts"] && cloudWeights[key + "_ts"][u]) || 0;
            const localVal = mergedWeights[key][u];
            const localTs = (mergedWeights[key + "_ts"] && mergedWeights[key + "_ts"][u]) || 0;
            
            if (cloudTs > localTs || (cloudTs === localTs && localVal !== cloudVal)) {
              mergedWeights[key][u] = cloudVal;
              mergedWeights[key + "_ts"][u] = cloudTs;
              weightsChanged = true;
            }
          });
        }
      });
      
      if (weightsChanged) {
        setWeights = mergedWeights;
        localStorage.setItem("gymRoutineWeights_" + activeRoutineId, JSON.stringify(setWeights));
        changed = true;
      }
    }
    
    // 3. Merge reps
    if (todayRecord.reps) {
      const cloudReps = todayRecord.reps;
      const mergedReps = { ...setReps };
      let repsChanged = false;
      
      Object.keys(cloudReps).forEach((key) => {
        if (key.endsWith("_ts")) return; // Skip timestamp keys
        
        if (!mergedReps[key]) {
          mergedReps[key] = { facu: "", alma: "" };
        }
        if (!mergedReps[key + "_ts"]) {
          mergedReps[key + "_ts"] = { facu: 0, alma: 0 };
        }
        
        if (typeof cloudReps[key] === "object" && cloudReps[key] !== null) {
          ["facu", "alma"].forEach((u) => {
            const snapshot = todayRecord.exerciseSnapshots?.[u]?.[key];
            if (snapshot && (snapshot.routineId !== activeRoutineId ||
              !RoutineBuilder.matchesSnapshot(snapshot, routineExerciseForSet(routineData, key)))) return;
            const localUpdateKey = `${key}-${u}-reps`;
            if (Date.now() - (lastLocalUpdates[localUpdateKey] || 0) < 6000) {
              return; // Skip syncing this rep from cloud
            }
            
            const cloudVal = cloudReps[key][u];
            const cloudTs = (cloudReps[key + "_ts"] && cloudReps[key + "_ts"][u]) || 0;
            const localVal = mergedReps[key][u];
            const localTs = (mergedReps[key + "_ts"] && mergedReps[key + "_ts"][u]) || 0;
            
            if (cloudTs > localTs || (cloudTs === localTs && localVal !== cloudVal)) {
              mergedReps[key][u] = cloudVal;
              mergedReps[key + "_ts"][u] = cloudTs;
              repsChanged = true;
            }
          });
        }
      });
      
      if (repsChanged) {
        setReps = mergedReps;
        localStorage.setItem("gymRoutineReps_" + activeRoutineId, JSON.stringify(setReps));
        changed = true;
      }
    }
  }

  // 4. Backfill missing weights from the most recent historical workouts in Supabase
  //    (critical on fresh domains/devices where localStorage starts empty and today has no weights yet)
  const historyDates = Object.keys(trainingHistory)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort()
    .reverse();

  if (historyDates.length > 0) {
    const mergedWeights = { ...setWeights };
    let backfilled = false;

    for (const dateKey of historyDates) {
      const rec = trainingHistory[dateKey];
      if (!rec || !rec.weights || typeof rec.weights !== "object") continue;

      Object.keys(rec.weights).forEach((key) => {
        if (key.endsWith("_ts")) return;
        const entry = rec.weights[key];
        if (!entry || typeof entry !== "object") return;

        ["facu", "alma"].forEach((u) => {
          const localUpdateKey = `${key}-${u}-weight`;
          if (Date.now() - (lastLocalUpdates[localUpdateKey] || 0) < 6000) return;

          const currentVal = mergedWeights[key]?.[u];
          const histVal = entry[u];
          const hasCurrent = currentVal !== undefined && currentVal !== null && String(currentVal).trim() !== "";
          const hasHist = histVal !== undefined && histVal !== null && String(histVal).trim() !== "";

          if (!hasCurrent && hasHist) {
            if (!mergedWeights[key]) mergedWeights[key] = { facu: "", alma: "" };
            mergedWeights[key][u] = histVal;
            backfilled = true;
          }
        });
      });
    }

    if (backfilled) {
      setWeights = mergedWeights;
      localStorage.setItem("gymRoutineWeights_" + activeRoutineId, JSON.stringify(setWeights));
      changed = true;
    }
  }

  return changed;
}

function updateDOMInPlace() {
  if (currentView !== "routine") return;
  
  // 1. Update set buttons
  document.querySelectorAll(".set-btn").forEach((btn) => {
    const setKey = btn.dataset.setKey;
    const user = btn.dataset.user;
    if (!setKey || !user) return;
    
    const isCompleted = !!(completedSets[setKey] && completedSets[setKey][user]);
    const hasSvg = btn.querySelector("svg") !== null;
    
    if (isCompleted !== hasSvg) {
      const baseClass = "set-btn w-12 h-12 font-black text-sm transition-all duration-100 flex items-center justify-center border-2 shadow-[2px_2px_0_#000] hover:-translate-y-0.5 active:translate-y-0 active:shadow-none";
      if (isCompleted) {
        btn.className = `${baseClass} bg-[var(--accent-${user})] text-black border-black`;
        btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
      } else {
        btn.className = `${baseClass} bg-[var(--bg-base)] text-[var(--text-dim)] border-[var(--border-strong)] hover:border-[var(--accent-${user})] hover:text-[var(--accent-${user})]`;
        btn.textContent = user === "facu" ? "F" : "A";
      }
    }
  });

  // 2. Update weight inputs
  document.querySelectorAll(".weight-input").forEach((input) => {
    const setKey = input.dataset.setKey;
    const user = input.dataset.user;
    if (!setKey || !user) return;
    
    const val = (setWeights[setKey] && setWeights[setKey][user]) || "";
    if (document.activeElement !== input && input.value !== String(val)) {
      input.value = val;
    }
  });

  // 2b. Update reps inputs
  document.querySelectorAll(".reps-input").forEach((input) => {
    const setKey = input.dataset.setKey;
    const user = input.dataset.user;
    if (!setKey || !user) return;
    
    const val = (setReps[setKey] && setReps[setKey][user]) || "";
    if (document.activeElement !== input && val && input.value !== String(val)) {
      input.value = val;
    }
  });

  // 3. Update exercise-level progress bars and cards
  const dayData = routineData[activeTab];
  if (!dayData) return;
  const dayColors = ["emerald", "blue", "violet", "cyan", "rose"];
  const activeColor = dayColors[activeTab] || "emerald";

  const cards = Array.from(document.querySelectorAll("#exercises-list > div.group"));

  const multiplier = whoTrainsToday === "both" ? 2 : 1;
  let totalSets = 0;
  let completedSetsCount = 0;

  dayData.exercises.forEach((exercise, idx) => {
    const numSets = parseInt(exercise.sets) || 3;
    totalSets += numSets * multiplier;

    let exerciseCompletedChecks = 0;
    for (let s = 0; s < numSets; s++) {
      const setKey = `${activeTab}-${idx}-${s}`;
      const setData = completedSets[setKey] || { facu: false, alma: false };
      if (whoTrainsToday === "both" || whoTrainsToday === "facu") {
        if (setData.facu) { completedSetsCount++; exerciseCompletedChecks++; }
      }
      if (whoTrainsToday === "both" || whoTrainsToday === "alma") {
        if (setData.alma) { completedSetsCount++; exerciseCompletedChecks++; }
      }
    }

    const isExerciseCompleted = exerciseCompletedChecks === numSets * multiplier;
    const card = cards[idx];
    if (card) {
      const innerBar = card.querySelector(".bg-emerald-500");
      if (innerBar) {
        innerBar.style.width = `${(exerciseCompletedChecks / (numSets * multiplier)) * 100}%`;
      }

      const wasCompleted = card.classList.contains("opacity-80");
      if (isExerciseCompleted !== wasCompleted) {
        if (isExerciseCompleted) {
          card.className = card.className
            .replace("bg-slate-900 border-slate-800 hover:border-emerald-500/50 hover:shadow-xl hover:shadow-emerald-900/10", "")
            .trim();
          card.classList.add(`bg-${activeColor}-900/10`, `border-${activeColor}-900/20`, "opacity-80", "scale-[0.99]");

          const strip = card.querySelector("div.absolute.left-0");
          if (strip) {
            strip.classList.remove("bg-transparent");
            strip.classList.add(`bg-${activeColor}-500`);
          }

          const iconContainer = card.querySelector("div.mt-1");
          if (iconContainer) {
            iconContainer.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check-circle-2 w-8 h-8 text-emerald-500 fill-emerald-500/20 animate-pop drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>`;
          }

          const details = card.querySelector("div.grid.grid-cols-3");
          if (details) {
            details.classList.remove("opacity-100");
            details.classList.add("opacity-50");
          }
          const notesDiv = card.querySelector("div.border-t");
          if (notesDiv) {
            notesDiv.classList.remove("opacity-100");
            notesDiv.classList.add("opacity-40");
          }
        } else {
          card.classList.remove(`bg-${activeColor}-900/10`, `border-${activeColor}-900/20`, "opacity-80", "scale-[0.99]");
          card.className += " bg-slate-900 border-slate-800 hover:border-emerald-500/50 hover:shadow-xl hover:shadow-emerald-900/10";

          const strip = card.querySelector("div.absolute.left-0");
          if (strip) {
            strip.classList.remove(`bg-${activeColor}-500`);
            strip.classList.add("bg-transparent");
          }

          const iconContainer = card.querySelector("div.mt-1");
          if (iconContainer) {
            iconContainer.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle w-8 h-8 text-slate-700 group-hover:text-emerald-500/50 transition-all duration-300 transform group-hover:scale-110"><circle cx="12" cy="12" r="10"/></svg>`;
          }

          const details = card.querySelector("div.grid.grid-cols-3");
          if (details) {
            details.classList.remove("opacity-50");
            details.classList.add("opacity-100");
          }
          const notesDiv = card.querySelector("div.border-t");
          if (notesDiv) {
            notesDiv.classList.remove("opacity-40");
            notesDiv.classList.add("opacity-100");
          }
        }
      }
    }
  });

  // 4. Update overall progress
  const progress = totalSets === 0 ? 0 : Math.round((completedSetsCount / totalSets) * 100);
  const progressText = document.getElementById("progress-text");
  if (progressText) progressText.textContent = `${progress}%`;

  const progressBar = document.getElementById("progress-bar");
  if (progressBar) progressBar.style.width = `${progress}%`;

  // 5. Completion message
  const completionMsg = document.getElementById("completion-message");
  if (completionMsg) {
    if (progress === 100) {
      completionMsg.classList.remove("hidden");
    } else {
      completionMsg.classList.add("hidden");
    }
  }

  if (typeof shouldAutoOpenSummaryModal === "function" && shouldAutoOpenSummaryModal()) {
    if (typeof openWorkoutSummaryModal === "function") {
      setTimeout(() => openWorkoutSummaryModal(false), 600);
    }
  }

  if (typeof updateLiveVolumeUI === "function") {
    updateLiveVolumeUI();
  }
}

function applyCloudState(state, triggerTimers = false) {
  if (!state) return false;

  const session = typeof getStoredAuthSession === "function" ? getStoredAuthSession() : null;
  const authedUid = session && session.user && session.user.id ? String(session.user.id) : null;
  const matchedProfile = authedUid
    ? (state.profiles || []).find(p => p.id === authedUid) || state.profiles?.[0]
    : (state.profiles || []).find(p => p.id === PRIMARY_FACU_ID || p.display_name === "Facu") || state.profiles?.[0];
  if (matchedProfile?.id) {
    localStorage.setItem("gymCloudUserId", matchedProfile.id);
  }
  if (matchedProfile?.display_name) {
    localStorage.setItem("gymUserDisplayName", matchedProfile.display_name);
  }
  if (authedUid && matchedProfile && typeof getAuthCoreApi === "function") {
    const core = getAuthCoreApi();
    authProfile = core ? core.normalizeUserProfile(matchedProfile) : matchedProfile;
    if (matchedProfile.onboarding_completed !== undefined) {
      authProfile.onboarding_completed = Boolean(matchedProfile.onboarding_completed);
    }
    if (typeof duoState !== "undefined" && duoState) {
      if (matchedProfile.training_mode === "duo" || matchedProfile.training_mode === "solo") {
        duoState.training_mode = matchedProfile.training_mode;
      }
      if (matchedProfile.onboarding_completed !== undefined) {
        duoState.onboarding_completed = Boolean(matchedProfile.onboarding_completed);
      }
    }
    try {
      localStorage.setItem("vigor_user_profile", JSON.stringify(authProfile));
    } catch (_) {}
    if (typeof applyUserThemePreferences === "function" && (matchedProfile.theme_mode || matchedProfile.accent_color)) {
      applyUserThemePreferences(
        {
          theme_mode: matchedProfile.theme_mode || currentTheme,
          accent_color: matchedProfile.accent_color || currentAccentColor || "#10b981",
        },
        { persist: true, customAccent: Boolean(matchedProfile.accent_color) },
      );
    }
    if (typeof updateAdminVisibility === "function") {
      updateAdminVisibility();
    }
  }

  const visibleRoutines = Array.isArray(state.routines) ? state.routines.filter((routine) => !routine.deleted_at) : [];
  if (visibleRoutines.length) {
    const previousOwnBase = routinesList.find((routine) => routine.isBase && (!authedUid || !routine.userId || String(routine.userId) === authedUid));
    const tombstones = new Set(state.routines.filter((routine) => routine.deleted_at).map((routine) => routine.id));
    const pending = routinesList.filter((routine) => routine.pendingRevision && !tombstones.has(routine.id)
      && (!authedUid || String(routine.userId) === authedUid));
    const dirtyIds = new Set(pending.map((routine) => routine.id));
    routinesList = [...pending, ...visibleRoutines.filter((routine) => !dirtyIds.has(routine.id)).map((routine) => ({
      id: routine.id,
      userId: routine.user_id || null,
      name: routine.name,
      isBase: !!routine.is_base,
      source: routine.source,
      data: routine.data || DEFAULT_ROUTINE,
    }))];
    const selfRoutines = authedUid
      ? visibleRoutines.filter((r) => !r.user_id || String(r.user_id) === authedUid)
      : visibleRoutines;
    if (!selfRoutines.length && previousOwnBase && !tombstones.has(previousOwnBase.id) && !dirtyIds.has(previousOwnBase.id)) {
      routinesList.unshift(previousOwnBase);
      selfRoutines.push(previousOwnBase);
    }
    localStorage.setItem("gymRoutinesList", JSON.stringify(routinesList));
    const currentPending = pending.find((routine) => routine.id === activeRoutineId);
    const active = currentPending || selfRoutines.find((routine) => routine.is_active) || selfRoutines[0] || pending[0];
    if (active) {
      const activeChanged = activeRoutineId !== active.id;
      activeRoutineId = active.id;
      localStorage.setItem("gymActiveRoutineId", activeRoutineId);
      routineData = routinesList.find((routine) => routine.id === active.id)?.data || DEFAULT_ROUTINE;
      if (activeChanged && typeof loadActiveRoutineState === "function") loadActiveRoutineState();
    }
  } else if (Array.isArray(state.routines) && state.routines.some((routine) => routine.deleted_at)) {
    const removed = new Set(state.routines.filter((routine) => routine.deleted_at).map((routine) => routine.id));
    routinesList = routinesList.filter((routine) => !removed.has(routine.id));
    if (removed.has(activeRoutineId)) {
      const ownRoutine = routinesList.find((routine) => !authedUid || !routine.userId || String(routine.userId) === authedUid);
      if (ownRoutine) {
        activeRoutineId = ownRoutine.id;
        routineData = ownRoutine.data;
        localStorage.setItem("gymActiveRoutineId", activeRoutineId);
        loadActiveRoutineState();
      } else {
        localStorage.removeItem("gymRoutinesList");
        localStorage.removeItem("gymActiveRoutineId");
        initializeRoutines();
        loadActiveRoutineState();
      }
    }
    localStorage.setItem("gymRoutinesList", JSON.stringify(routinesList));
  }

  if (Array.isArray(state.training_history) && state.training_history.length) {
    const merged = {};
    const activeUserId = getCloudUserId();
    
    // Sort rows so that the active user's row is processed last (wins)
    const sortedHistory = [...state.training_history].sort((a, b) => {
      if (a.user_id === activeUserId && b.user_id !== activeUserId) return 1;
      if (a.user_id !== activeUserId && b.user_id === activeUserId) return -1;
      return 0;
    });

    const partnerId = typeof duoState !== "undefined" && duoState?.partner?.id ? String(duoState.partner.id) : null;
    const isPartnerRow = (row) => Boolean(authedUid && partnerId && row?.user_id === partnerId);

    const mapPartnerSlotMap = (sourceMap, { defaultVal, isBoolean = false, swapFromSelfKey = true } = {}) => {
      if (!sourceMap || typeof sourceMap !== "object") return {};
      const mapped = {};
      Object.keys(sourceMap).forEach((k) => {
        if (k.endsWith("_ts")) return;
        const rawVal = sourceMap[k];
        if (!rawVal || typeof rawVal !== "object") return;
        const rawTs = sourceMap[k + "_ts"] || {};
        const srcSlot = swapFromSelfKey ? "facu" : "alma";
        const partnerVal = isBoolean ? Boolean(rawVal[srcSlot]) : (rawVal[srcSlot] ?? defaultVal);
        const partnerTs = rawTs[srcSlot] || 0;
        mapped[k] = { facu: defaultVal, alma: partnerVal };
        mapped[k + "_ts"] = { facu: 0, alma: partnerTs };
      });
      return mapped;
    };

    sortedHistory.forEach((row) => {
      const partnerSpecific = isPartnerRow(row);
      const swapFromSelfKey = partnerSpecific && row?.user_id !== PRIMARY_ALMA_ID;
      const rowFacuTrained = partnerSpecific ? false : !!row.facu_trained;
      const rowAlmaTrained = partnerSpecific ? Boolean(row.facu_trained || row.alma_trained) : !!row.alma_trained;
      const rowDeleted = partnerSpecific ? false : !!row.deleted;
      const rowWeights = partnerSpecific
        ? mapPartnerSlotMap(row.weights, { defaultVal: "", isBoolean: false, swapFromSelfKey })
        : (row.weights || {});
      const rowCompletedSets = partnerSpecific
        ? mapPartnerSlotMap(row.completed_sets, { defaultVal: false, isBoolean: true, swapFromSelfKey })
        : (row.completed_sets || {});
      const rowWater = partnerSpecific
        ? (row.water && typeof row.water === "object"
            ? {
                facu: 0,
                alma: row.user_id === PRIMARY_ALMA_ID
                  ? (row.water.alma || 0)
                  : (row.water.facu || row.water.alma || 0),
              }
            : {})
        : (row.water || {});
      const slotsToMerge = partnerSpecific ? ["alma"] : ["facu", "alma"];

      if (!merged[row.date_key]) {
        // First row for this date: copy normalized slots
        merged[row.date_key] = {
          alma: rowAlmaTrained,
          facu: rowFacuTrained,
          deleted: rowDeleted,
          weights: rowWeights,
          water: rowWater,
          completed_sets: rowCompletedSets,
        };
      } else {
        // Secondary row (legacy or partner): merge
        const existing = merged[row.date_key];
        existing.alma = existing.alma || rowAlmaTrained;
        existing.facu = existing.facu || rowFacuTrained;
        existing.deleted = existing.deleted || rowDeleted;
        
        // Merge weights using timestamps
        if (rowWeights && typeof rowWeights === "object") {
          Object.keys(rowWeights).forEach((k) => {
            if (k.endsWith("_ts")) return; // Skip timestamp keys
            
            const cloudVal = rowWeights[k];
            const cloudTs = rowWeights[k + "_ts"] || {};
            
            if (!existing.weights[k]) {
              existing.weights[k] = { facu: "", alma: "" };
            }
            if (!existing.weights[k + "_ts"]) {
              existing.weights[k + "_ts"] = { facu: 0, alma: 0 };
            }
            
            slotsToMerge.forEach((u) => {
              const existingVal = existing.weights[k][u];
              const existingTs = existing.weights[k + "_ts"][u] || 0;
              const currentCloudVal = cloudVal[u];
              const currentCloudTs = cloudTs[u] || 0;
              
              if (currentCloudTs > existingTs) {
                existing.weights[k][u] = currentCloudVal;
                existing.weights[k + "_ts"][u] = currentCloudTs;
              } else if (currentCloudTs === existingTs) {
                existing.weights[k][u] = currentCloudVal || existingVal;
              }
            });
          });
        }
        
        // Merge water
        if (rowWater && typeof rowWater === "object") {
          if (!partnerSpecific && rowWater.facu) existing.water.facu = rowWater.facu;
          if (rowWater.alma) existing.water.alma = rowWater.alma;
        }
        
        // Merge completed sets using timestamps
        if (rowCompletedSets && typeof rowCompletedSets === "object") {
          Object.keys(rowCompletedSets).forEach((k) => {
            if (k.endsWith("_ts")) return; // Skip timestamp keys
            
            const cloudVal = rowCompletedSets[k];
            const cloudTs = rowCompletedSets[k + "_ts"] || {};
            
            if (!existing.completed_sets[k]) {
              existing.completed_sets[k] = { facu: false, alma: false };
            }
            if (!existing.completed_sets[k + "_ts"]) {
              existing.completed_sets[k + "_ts"] = { facu: 0, alma: 0 };
            }
            
            slotsToMerge.forEach((u) => {
              const existingVal = existing.completed_sets[k][u];
              const existingTs = existing.completed_sets[k + "_ts"][u] || 0;
              const currentCloudVal = cloudVal[u];
              const currentCloudTs = cloudTs[u] || 0;
              
              if (currentCloudTs > existingTs) {
                existing.completed_sets[k][u] = currentCloudVal;
                existing.completed_sets[k + "_ts"][u] = currentCloudTs;
              } else if (currentCloudTs === existingTs) {
                existing.completed_sets[k][u] = existingVal || currentCloudVal;
              }
            });
          });
        }
      }
      const entry = merged[row.date_key];
      if (!partnerSpecific && row.routine_id) entry.routineId = row.routine_id;
      if (row.exercise_snapshots && typeof row.exercise_snapshots === "object") {
        entry.exerciseSnapshots ||= {};
        if (partnerSpecific) {
          const snapshots = row.exercise_snapshots[swapFromSelfKey ? "facu" : "alma"];
          if (snapshots) entry.exerciseSnapshots.alma = snapshots;
        } else {
          Object.assign(entry.exerciseSnapshots, row.exercise_snapshots);
        }
      }
    });

    trainingHistory = merged;
    
    // Merge active daily routine checkboxes and weights from cloud
    const activeStateChanged = loadActiveRoutineStateFromHistory(triggerTimers);
    
    // Ensure today's record in trainingHistory has our current local state
    const today = getDateKey(new Date());
    if (!trainingHistory[today]) {
      trainingHistory[today] = { alma: false, facu: false, weights: {}, completed_sets: {} };
    }
    trainingHistory[today].completed_sets = completedSets;
    trainingHistory[today].weights = {
      ...trainingHistory[today].weights,
      ...setWeights,
    };
    trainingHistory[today].reps = {
      ...(trainingHistory[today].reps || {}),
      ...setReps,
    };
    
    localStorage.setItem("gymTrainingHistory", JSON.stringify(trainingHistory));
    
    if (activeStateChanged) {
      updateDOMInPlace();
    }
  }

  if (Array.isArray(state.gamification) && state.gamification.length) {
    const facuId = getCloudUserId();
    const almaId = getAlmaUserId();
    const activePartnerId = typeof duoState !== "undefined" && duoState?.partner?.id ? String(duoState.partner.id) : null;
    const isLegacyAlmaId = (uid) => uid === "alma" || uid === PRIMARY_ALMA_ID;
    
    // Match exact user_id or pick primary non-alma record with highest points in legacy mode
    const facuG = authedUid
      ? state.gamification.find((r) => r.user_id === facuId)
      : state.gamification.find((r) => r.user_id === facuId || r.user_id === PRIMARY_FACU_ID) ||
        state.gamification.filter((r) => r.user_id && !isLegacyAlmaId(r.user_id) && r.user_id !== almaId).sort((a, b) => (b.points || 0) - (a.points || 0))[0];

    const almaG = authedUid
      ? (activePartnerId ? state.gamification.find((r) => r.user_id === activePartnerId) : null)
      : state.gamification.find((r) => r.user_id === almaId || isLegacyAlmaId(r.user_id));

    if (facuG) {
      gamification.facu = {
        ...gamification.facu,
        points: facuG.points ?? gamification.facu.points,
        streak: facuG.streak ?? gamification.facu.streak,
        freezes: facuG.freezes ?? gamification.facu.freezes,
        frozenDays: facuG.frozen_days || facuG.frozenDays || gamification.facu.frozenDays || [],
        achievements: Array.from(new Set([...(gamification.facu.achievements || []), ...(facuG.achievements || [])])),
        lastReset: facuG.last_reset || gamification.facu.lastReset || 0,
        lastRescuePromptDate: facuG.last_rescue_prompt_date || gamification.facu.lastRescuePromptDate || null,
      };
    }
    
    if (almaG) {
      gamification.alma = {
        ...gamification.alma,
        points: almaG.points ?? gamification.alma.points,
        streak: almaG.streak ?? gamification.alma.streak,
        freezes: almaG.freezes ?? gamification.alma.freezes,
        frozenDays: almaG.frozen_days || almaG.frozenDays || gamification.alma.frozenDays || [],
        achievements: Array.from(new Set([...(gamification.alma.achievements || []), ...(almaG.achievements || [])])),
        lastReset: almaG.last_reset || gamification.alma.lastReset || 0,
        lastRescuePromptDate: almaG.last_rescue_prompt_date || gamification.alma.lastRescuePromptDate || null,
      };
    }
    localStorage.setItem("gymGamification", JSON.stringify(gamification));
  }

  if (Array.isArray(state.water_state) && state.water_state.length) {
    const facuId = getCloudUserId();
    const almaId = getAlmaUserId();
    const activePartnerId = typeof duoState !== "undefined" && duoState?.partner?.id ? String(duoState.partner.id) : null;
    const isLegacyAlmaId = (uid) => uid === "alma" || uid === PRIMARY_ALMA_ID;
    const todayStr = new Date().toDateString();
    
    const facuW = authedUid
      ? state.water_state.find((r) => r.user_id === facuId)
      : state.water_state.find((r) => r.user_id === facuId || r.user_id === PRIMARY_FACU_ID) ||
        state.water_state.find((r) => r.user_id && !isLegacyAlmaId(r.user_id) && r.user_id !== almaId);
    if (facuW) {
      if (facuW.last_updated_date === todayStr) {
        waterState.facu = Math.max(waterState.facu || 0, Number(facuW.current_water_ml) || 0);
      }
      waterState.facuGoal = facuW.goal_ml || waterState.facuGoal || 2500;
      waterState.date = todayStr;
    }
    
    const almaW = authedUid
      ? (activePartnerId ? state.water_state.find((r) => r.user_id === activePartnerId) : null)
      : state.water_state.find((r) => r.user_id === almaId || isLegacyAlmaId(r.user_id));
    if (almaW) {
      if (almaW.last_updated_date === todayStr) {
        waterState.alma = Math.max(waterState.alma || 0, Number(almaW.current_water_ml) || 0);
      }
      waterState.almaGoal = almaW.goal_ml || waterState.almaGoal || 2500;
      waterState.date = todayStr;
    }
    localStorage.setItem("water_tracker_state", JSON.stringify(waterState));
    if (typeof renderAquaFlow === "function") {
      renderAquaFlow();
    }
  }

  if (typeof applyNutritionCloudState === "function") {
    applyNutritionCloudState(state);
  }
  if (typeof applyDuoModeVisibility === "function") {
    applyDuoModeVisibility();
  }

  return true;
}

async function syncFromCloud() {
  const started = Date.now();
  const state = await cloudAdapter.getState();
  if (!state || state.error || lastLocalChangeTime > started) return false;
  return applyCloudState(state);
}

// --- BACKGROUND POLLING FOR REAL-TIME SYNC ---
let syncIntervalId = null;
let lastLocalChangeTime = 0;
let isPolling = false;

function startCloudPolling() {
  if (syncIntervalId) clearInterval(syncIntervalId);
  syncIntervalId = setInterval(async () => {
    if (isSyncing || isPolling) return;
    if (Date.now() - lastLocalChangeTime < 10000) return; // Skip if user edited recently

    isPolling = true;
    try {
      const state = await cloudAdapter.getState();
      if (state && !state.error) {
        if (isSyncing || Date.now() - lastLocalChangeTime < 10000) return;
        applyCloudState(state, true);
      }
    } catch (e) {
      console.warn("Background sync poll failed", e);
    } finally {
      isPolling = false;
    }
  }, 20000);
}

// Start polling on boot
startCloudPolling();

// Pause polling when tab is inactive to save battery/data
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (syncIntervalId) {
      clearInterval(syncIntervalId);
      syncIntervalId = null;
    }
    if (typeof stopFoodCamera === "function") {
      stopFoodCamera();
    }
  } else {
    startCloudPolling();
    if (!isSyncing && !isPolling && typeof loadFromCloud === "function") {
      loadFromCloud();
    }
  }
});

// Initialize routines early
initializeRoutines();

// --- STATE ---
// Auto-select Day
const currentDayOfWeek = new Date().getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
// Mon(1) -> 0, Fri(5) -> 4. Saturday(6)/Sunday(0) -> 0 (Monday)
let activeTab =
  currentDayOfWeek >= 1 && currentDayOfWeek <= 5 ? currentDayOfWeek - 1 : 0;

// Auto-reset daily logic
const todayStr = new Date().toDateString();
const lastVisit = localStorage.getItem("gymLastVisitDate");
if (lastVisit !== todayStr) {
  // Clear all routine sets for all routines
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && (key === "gymRoutineSets" || key.startsWith("gymRoutineSets_"))) {
      localStorage.removeItem(key);
      i--; // Adjust index since we removed an item
    }
  }
  localStorage.setItem("gymLastVisitDate", todayStr);
}

loadActiveRoutineState();

// Hydrate cached Duo state synchronously before initial cloud sync
hydrateDuoStateFromStorage();

// Try cloud sync on boot, fallback remains localStorage
syncFromCloud().then(() => {
  if (typeof updateGamificationUI === "function") updateGamificationUI();
  if (typeof renderAquaFlow === "function") renderAquaFlow();
  if (typeof renderContent === "function") renderContent();
  if (typeof renderCalendar === "function") renderCalendar();
  if (typeof updateStreakDisplay === "function") updateStreakDisplay();
  if (typeof updateDOMInPlace === "function") updateDOMInPlace();
  if (typeof updateHeaderStats === "function") updateHeaderStats();
});

// --- TIMER STATE ---
const timerState = {
  facu: {
    endTime: null,
    totalSeconds: 0,
    currentSeconds: 0,
    exerciseName: "",
    minimized: false,
    active: false,
    isStopwatch: false,
    startTime: null,
  },
  alma: {
    endTime: null,
    totalSeconds: 0,
    currentSeconds: 0,
    exerciseName: "",
    minimized: false,
    active: false,
    isStopwatch: false,
    startTime: null,
  },
  session: {
    endTime: null,
    totalSeconds: 0,
    currentSeconds: 0,
    exerciseName: "",
    minimized: false,
    active: false,
    isStopwatch: false,
    startTime: null,
  },
};

let globalTimerInterval = null;
let activeFullModalUser = null; // 'facu', 'alma', or null
let savedScrollY = 0;

// --- CALENDAR STATE ---
let currentView = "routine"; // 'routine' or 'history'
let calendarMonth = new Date().getMonth();
let calendarYear = new Date().getFullYear();
let trainingHistory = JSON.parse(localStorage.getItem("gymTrainingHistory")) || {};
let isSyncing = false;
let _saveToCloudTimer = null;

// Debounced save: batches rapid saves into one call (e.g. typing weights)
function debouncedSaveToCloud(delay) {
  lastLocalChangeTime = Date.now();
  isSyncing = true;
  clearTimeout(_saveToCloudTimer);
  // Always save locally immediately
  localStorage.setItem("gymTrainingHistory", JSON.stringify(trainingHistory));
  localStorage.setItem("gymGamification", JSON.stringify(gamification));
  _saveToCloudTimer = setTimeout(() => saveToCloud(), delay || 2000);
}

// --- CLOUD SYNC FUNCTIONS ---
async function loadFromCloud() {
  const loaded = await syncFromCloud();
  if (!loaded) {
    trainingHistory = JSON.parse(localStorage.getItem("gymTrainingHistory")) || {};
  }
}

// --- GAMIFICATION STATE ---
let gamification = JSON.parse(localStorage.getItem("gymGamification")) || {
  facu: {
    points: 0,
    streak: 0,
    freezes: 0,
    frozenDays: [],
    lastRescuePromptDate: null,
    achievements: [],
    lastReset: 0,
  },
  alma: {
    points: 0,
    streak: 0,
    freezes: 0,
    frozenDays: [],
    lastRescuePromptDate: null,
    achievements: [],
    lastReset: 0,
  },
};

// Ensure structure integrity if updating from older version
["facu", "alma"].forEach((u) => {
  if (!gamification[u])
    gamification[u] = {
      points: 0,
      streak: 0,
      freezes: 0,
      frozenDays: [],
      lastRescuePromptDate: null,
      achievements: [],
      lastReset: 0,
    };
  // Migrar de frozenWeeks a frozenDays si existe
  if (gamification[u].frozenWeeks && !gamification[u].frozenDays) {
    gamification[u].frozenDays = gamification[u].frozenWeeks;
    delete gamification[u].frozenWeeks;
  }
  if (!gamification[u].frozenDays) gamification[u].frozenDays = [];
  if (gamification[u].lastRescuePromptDate === undefined)
    gamification[u].lastRescuePromptDate = null;
  if (gamification[u].lastReset === undefined) gamification[u].lastReset = 0;
  if (!gamification[u].achievements) gamification[u].achievements = [];
  if (gamification[u].streak === undefined) gamification[u].streak = 0;
});

// Optimization: Update Render immediately with local data (don't wait for cloud/init)
if (typeof updateGamificationUI === "function") {
  updateGamificationUI();
}

async function saveToCloud() {
  lastLocalChangeTime = Date.now();
  isSyncing = true;
  // Always save locally first
  localStorage.setItem("gymTrainingHistory", JSON.stringify(trainingHistory));
  localStorage.setItem("gymGamification", JSON.stringify(gamification));
  localStorage.setItem("water_tracker_state", JSON.stringify(waterState));
  if (typeof saveNutritionStateLocal === "function") {
    saveNutritionStateLocal();
  }
  const pending = new Map(routinesList.map((routine) => [routine.id, routine.pendingRevision]));
  const requests = cloudAdapter.saveState(buildCloudPayload());
  cloudSaveRequests.add(requests);
  try {
    const ok = await requests;
    if (!ok) {
      console.warn("Cloud save failed");
      return;
    }
    let changed = false;
    for (const routine of routinesList) {
      if (routine.pendingRevision && routine.pendingRevision === pending.get(routine.id) && !deletingRoutines.has(routine.id)) {
        delete routine.pendingRevision;
        changed = true;
      }
    }
    if (changed) localStorage.setItem("gymRoutinesList", JSON.stringify(routinesList));
  } finally {
    cloudSaveRequests.delete(requests);
    isSyncing = cloudSaveRequests.size > 0;
  }
}

async function seedCloudIfEmpty() {
  const state = await cloudAdapter.getState();
  if (!state) return false;

  const hasAnyData =
    (state.profiles && state.profiles.length) ||
    (state.routines && state.routines.length) ||
    (state.routine_days && state.routine_days.length) ||
    (state.routine_exercises && state.routine_exercises.length) ||
    (state.training_history && state.training_history.length) ||
    (state.gamification && state.gamification.length) ||
    (state.water_state && state.water_state.length);

  if (hasAnyData) return false;

  const endpoint = typeof getAuthApiEndpoint === "function" ? getAuthApiEndpoint("/api/state") : null;
  if (!endpoint) return false;
  const res = await fetch(endpoint, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(typeof getApiAuthHeaders === "function" ? getApiAuthHeaders() : {}),
    },
    body: JSON.stringify({ payload: buildCloudPayload() }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("Seed failed:", res.status, errText);
    showToast("alert-circle", "text-red-400", `Seed error: ${errText.slice(0, 60)}`);
  }
  const seeded = res.ok;

  if (seeded) await syncFromCloud();
  return seeded;
}

// Load from cloud on startup
loadFromCloud().then(() => {
  if (typeof applyDuoModeVisibility === "function") {
    applyDuoModeVisibility();
  }
  if (currentView === "history") {
    renderCalendar();
    updateStats();
  }
  // Refresh Gamification UI (Streaks, Points)
  if (typeof updateGamificationUI === "function") {
    updateGamificationUI();
  }

  // Refresh Achievements Logic
  if (typeof checkAchievements === "function") {
    checkAchievements();
  }

  // Refresh Charts/Achievements Views if active
  if (currentView === "stats" && typeof renderCharts === "function")
    renderCharts();
  if (
    currentView === "achievements" &&
    typeof renderAchievements === "function"
  )
    renderAchievements();
  if (currentView === "nutrition" && typeof renderNutritionView === "function") {
    renderNutritionView();
  }
});

// --- THEME STATE ---
var currentTheme = localStorage.getItem("gymTheme") || "dark";

async function ensureCloudUserId() {
  return getCloudUserId();
}

async function refreshCloudStatus() {
  const status = document.getElementById("cloud-sync-status");
  if (!status) return null;
  const endpoint = typeof getAuthApiEndpoint === "function" ? getAuthApiEndpoint("/api/state") : null;
  if (!endpoint) {
    status.textContent = "Sin URL de servidor configurada";
    return { ok: false };
  }
  try {
    const test = await fetch(endpoint, {
      method: "GET",
      headers: {
        ...(typeof getApiAuthHeaders === "function" ? getApiAuthHeaders() : {}),
      },
    });
    if (test.ok) {
      const data = await test.json();
      status.textContent = data.error
        ? `Error: ${data.error}`
        : `OK - ${data.routines?.length || 0} rutinas, ${data.training_history?.length || 0} historial`;
    } else {
      const text = await test.text().catch(() => "");
      status.textContent = `HTTP ${test.status}: ${text.slice(0, 80)}`;
    }
  } catch {
    status.textContent = `No se puede conectar a ${endpoint}`;
  }
  return { ok: true };
}

async function upsertRow(table, row, conflict = "id") {
  void table;
  void row;
  void conflict;
  scheduleCloudSync();
  return true;
}

async function fetchRows(table, filters = {}) {
  void table;
  void filters;
  const state = await fetchCloudState();
  if (!state) return null;
  return state[table] || [];
}

async function deleteRows(table, filters = {}) {
  void table;
  void filters;
  scheduleCloudSync();
  return true;
}

function makeRowId(prefix) {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function buildRoutineTablesFromData(routineId, routineDataArray) {
  const days = [];
  const exercises = [];

  routineDataArray.forEach((day, dayIndex) => {
    const dayId = makeRowId(`${routineId}-day`);
    days.push({
      id: dayId,
      routine_id: routineId,
      day_index: dayIndex,
      day_name: day.day,
      title: day.title,
    });

    (day.exercises || []).forEach((ex, position) => {
      exercises.push({
        id: makeRowId(`${routineId}-ex`),
        routine_day_id: dayId,
        position,
        name: ex.name,
        sets: ex.sets,
        reps: ex.reps,
        rir: ex.rir,
        notes: ex.notes,
        primary_muscles: ex.muscles?.primary || [],
        secondary_muscles: ex.muscles?.secondary || [],
      });
    });
  });

  return { days, exercises };
}

function buildRoutineDataFromTables(routineId, daysRows, exercisesRows) {
  const routineDays = (daysRows || [])
    .filter((d) => d.routine_id === routineId)
    .sort((a, b) => a.day_index - b.day_index);

  return routineDays.map((day) => ({
    day: day.day_name,
    title: day.title,
    exercises: (exercisesRows || [])
      .filter((ex) => ex.routine_day_id === day.id)
      .sort((a, b) => a.position - b.position)
      .map((ex) => ({
        name: ex.name,
        sets: ex.sets,
        reps: ex.reps,
        rir: ex.rir,
        notes: ex.notes,
        muscles: {
          primary: ex.primary_muscles || [],
          secondary: ex.secondary_muscles || [],
        },
      })),
  }));
}

async function saveRoutineToCloud(routine) {
  void routine;
  scheduleCloudSync();
  return true;
}

async function setActiveRoutineCloud(routineId) {
  void routineId;
  scheduleCloudSync();
  return true;
}

async function migrateLocalStorageToCloud() {
  const userId = await ensureCloudUserId();
  const migratedFlag = `gymCloudMigrated_${userId}`;
  if (localStorage.getItem(migratedFlag) === "true") return true;

  await saveToCloud();

  localStorage.setItem(migratedFlag, "true");
  return true;
}

var _cloudSyncTimer = null;

function scheduleCloudSync(delay = 1500) {
  clearTimeout(_cloudSyncTimer);
  _cloudSyncTimer = setTimeout(() => {
    saveToCloud();
  }, delay);
}

function toggleTheme() {
  currentTheme = currentTheme === "dark" ? "light" : "dark";
  const hasCustomAccent = Boolean(currentAccentColor || localStorage.getItem("vigor_accent_color"));
  if (typeof applyUserThemePreferences === "function") {
    applyUserThemePreferences(
      { theme_mode: currentTheme, accent_color: currentAccentColor || localStorage.getItem("vigor_accent_color") || "#10b981" },
      { persist: true, customAccent: hasCustomAccent },
    );
  } else {
    applyTheme();
    localStorage.setItem("gymTheme", currentTheme);
  }
  if (typeof syncProfileThemeToCloud === "function") {
    syncProfileThemeToCloud(currentTheme, currentAccentColor || "#10b981");
  }
}

function applyTheme() {
  const storedAccent = currentAccentColor || localStorage.getItem("vigor_accent_color") || "";
  if (typeof applyUserThemePreferences === "function") {
    applyUserThemePreferences(
      { theme_mode: currentTheme, accent_color: storedAccent || "#10b981" },
      { persist: false, customAccent: Boolean(storedAccent) },
    );
    return;
  }

  const body = document.body;
  const html = document.documentElement; // Tailwind looks here by default
  const icon = document.getElementById("theme-icon");
  const sidebarIcon = document.getElementById("theme-icon-sidebar");

  if (currentTheme === "light") {
    body.classList.add("light");
    body.classList.remove("dark");
    html.classList.remove("dark"); // Remove from HTML
    if (icon) icon.outerHTML = '<i id="theme-icon" data-lucide="sun" class="w-4 h-4 text-slate-300"></i>';
    if (sidebarIcon) sidebarIcon.outerHTML = '<i id="theme-icon-sidebar" data-lucide="sun" class="w-4 h-4 text-slate-400"></i>';
  } else {
    body.classList.remove("light");
    body.classList.add("dark");
    html.classList.add("dark"); // Add to HTML for Tailwind
    if (icon) icon.outerHTML = '<i id="theme-icon" data-lucide="moon" class="w-4 h-4 text-slate-300"></i>';
    if (sidebarIcon) sidebarIcon.outerHTML = '<i id="theme-icon-sidebar" data-lucide="moon" class="w-4 h-4 text-slate-400"></i>';
  }
  
  if (window.lucide) {
      window.lucide.createIcons();
  }

  // Update theme-color meta tag for mobile status bar matching
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute("content", currentTheme === "light" ? "#f9fafb" : "#000000");
  }

  if (typeof lucide !== "undefined" && lucide.createIcons) {
    safeCreateIcons();
  }
}

// Apply saved theme on load
onReady(() => {
  applyTheme();

  // Format Date for Header and Sidebar
  const dateResult = document.getElementById("header-full-date");
  const sidebarDate = document.getElementById("sidebar-date");
  const now = new Date();
  const options = {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  };
  const formatted = now.toLocaleDateString("es-ES", options);
  const formattedUpper = formatted.toUpperCase();

  if (dateResult) dateResult.textContent = formattedUpper;
  if (sidebarDate) sidebarDate.textContent = formatted;
});

// --- VIEW FUNCTIONS ---
let scrollPosition = 0;

function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebar-overlay");
  if (!sidebar || !overlay) return;
  const isOpen = !sidebar.classList.contains("-translate-x-full");

  if (isOpen) {
    sidebar.classList.add("-translate-x-full");
    overlay.classList.remove("opacity-100");
    setTimeout(() => overlay.classList.add("hidden"), 300);
    // Clear any stale body scroll locks so mobile PWA scrolling never sticks
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.width = "";
    document.body.style.overflow = "";
    document.body.style.touchAction = "";
  } else {
    overlay.classList.remove("hidden");
    setTimeout(() => overlay.classList.add("opacity-100"), 10);
    sidebar.classList.remove("-translate-x-full");
  }
}

function updateGlassNavIndicator(view) {
  const indicator = document.getElementById("glass-nav-indicator");
  const buttons = Array.from(document.querySelectorAll("#mobile-glass-nav .glass-nav-item"));
  let activeIndex = -1;
  buttons.forEach((btn, idx) => {
    const isMatch = btn.getAttribute("data-nav-view") === view;
    btn.classList.toggle("active", isMatch);
    btn.setAttribute("aria-current", isMatch ? "page" : "false");
    if (isMatch) activeIndex = idx;
  });
  if (indicator) {
    if (activeIndex >= 0) {
      indicator.style.opacity = "1";
      indicator.style.transform = `translateX(${activeIndex * 100}%)`;
    } else {
      indicator.style.opacity = "0";
    }
  }
}

(function initGlassNavSwipe() {
  if (typeof document === "undefined") return;
  const bind = () => {
    const nav = document.getElementById("mobile-glass-nav");
    const indicator = document.getElementById("glass-nav-indicator");
    if (!nav || !indicator || nav.dataset.swipeBound) return;
    nav.dataset.swipeBound = "1";

    const items = Array.from(nav.querySelectorAll(".glass-nav-item"));
    let dragging = false;
    let moved = false;
    let startX = 0;
    let targetIndex = 0;

    const indexFromClientX = (clientX) => {
      const rect = nav.getBoundingClientRect();
      const innerWidth = Math.max(1, rect.width - 10);
      const rel = Math.max(0, Math.min(innerWidth - 1, clientX - rect.left - 5));
      return Math.max(0, Math.min(items.length - 1, Math.floor((rel / innerWidth) * items.length)));
    };

    nav.addEventListener("touchstart", (e) => {
      if (!e.touches || !e.touches[0]) return;
      dragging = true;
      moved = false;
      startX = e.touches[0].clientX;
      targetIndex = indexFromClientX(startX);
    }, { passive: true });

    nav.addEventListener("touchmove", (e) => {
      if (!dragging || !e.touches || !e.touches[0]) return;
      const x = e.touches[0].clientX;
      if (Math.abs(x - startX) > 6) moved = true;
      if (!moved) return;
      const rect = nav.getBoundingClientRect();
      const slotW = (rect.width - 10) / items.length;
      const rawOffset = Math.max(0, Math.min((items.length - 1) * slotW, x - rect.left - 5 - slotW / 2));
      indicator.classList.add("dragging");
      indicator.style.opacity = "1";
      indicator.style.transform = `translateX(${rawOffset}px)`;
      targetIndex = indexFromClientX(x);
      items.forEach((btn, idx) => btn.classList.toggle("active", idx === targetIndex));
    }, { passive: true });

    nav.addEventListener("touchend", () => {
      if (!dragging) return;
      dragging = false;
      indicator.classList.remove("dragging");
      if (moved && items[targetIndex]) {
        const view = items[targetIndex].getAttribute("data-nav-view");
        if (view) navigateTo(view);
      }
    }, { passive: true });
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }
})();

function navigateTo(view) {
  if (view === "admin" && !isCurrentUserAdmin()) {
    view = "routine";
  }
  currentView = view;
  const mainScroller = document.getElementById("main-scroll-container");
  if (mainScroller) mainScroller.scrollTop = 0;
  updateGlassNavIndicator(view);

  // Hide all main views
  const viewIds = [
    "routine-view",
    "history-view",
    "view-water",
    "view-stats",
    "view-achievements",
    "ai-routine-view",
    "view-nutrition",
    "view-admin"
  ];
  viewIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  });

  // Show selected view and trigger render
  if (view === "routine") {
    document.getElementById("routine-view").classList.remove("hidden");
  } else if (view === "history") {
    const historyView = document.getElementById("history-view");
    if (historyView) historyView.classList.remove("hidden");
    renderCalendar();
    updateStats();
  } else if (view === "water") {
    const waterView = document.getElementById("view-water");
    if (waterView) {
      waterView.classList.remove("hidden");
      calculateAndRenderWaterGoal();
    }
  } else if (view === "nutrition") {
    const nutritionView = document.getElementById("view-nutrition");
    if (nutritionView) {
      nutritionView.classList.remove("hidden");
      renderNutritionView();
    }
  } else if (view === "admin") {
    const adminView = document.getElementById("view-admin");
    if (adminView) {
      adminView.classList.remove("hidden");
      switchAdminTab(adminActiveTab || "invites");
      loadAdminPanelData();
    }
  } else if (view === "stats") {
    const statsView = document.getElementById("view-stats");
    if (statsView) {
      statsView.classList.remove("hidden");
      renderCharts();
    }
  } else if (view === "achievements") {
    const achievementsView = document.getElementById("view-achievements");
    if (achievementsView) {
      achievementsView.classList.remove("hidden");
      renderAchievements();
    }
  } else if (view === "ai-routine") {
    const aiView = document.getElementById("ai-routine-view");
    if (aiView) {
      aiView.classList.remove("hidden");
      aiView.classList.add("flex");
      if (typeof renderAiRoutineGeneratorState === "function") {
        renderAiRoutineGeneratorState();
      }
      safeCreateIcons();
    }
  }

  // Update Sidebar Active State
  const navItems = document.querySelectorAll("#sidebar nav button");
  navItems.forEach((btn) => {
    if (btn.onclick && btn.onclick.toString().includes(`'${view}'`)) {
      btn.classList.add("bg-slate-800", "text-white");
      btn.classList.remove("text-slate-300");
    } else {
      btn.classList.remove("bg-slate-800", "text-white");
      btn.classList.add("text-slate-300");
    }
  });

  // Close Sidebar on Mobile
  const sidebar = document.getElementById("sidebar");
  if (!sidebar.classList.contains("-translate-x-full")) {
    toggleSidebar();
  }

  safeCreateIcons();
}

// --- CALENDAR FUNCTIONS ---
function getDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

function markDayCompleted(who) {
  const today = getDateKey(new Date());

  if (!trainingHistory[today]) {
    trainingHistory[today] = { alma: false, facu: false, weights: {} };
  }

  // Ensure weights object exists if migrating from old data
  if (!trainingHistory[today].weights) {
    trainingHistory[today].weights = {};
  }

  // Snapshot current weights and reps into history for today
  // We merge to avoid overwriting if they check one person then the other
  trainingHistory[today].weights = {
    ...trainingHistory[today].weights,
    ...setWeights,
  };
  if (!trainingHistory[today].reps) {
    trainingHistory[today].reps = {};
  }
  trainingHistory[today].reps = {
    ...trainingHistory[today].reps,
    ...setReps,
  };

  // Freeze and save final workout duration for today
  if (!trainingHistory[today].durationSeconds || trainingHistory[today].durationSeconds <= 0) {
    let finalDuration = 0;
    if (typeof getWorkoutSessionDurationSeconds === "function") {
      finalDuration = getWorkoutSessionDurationSeconds();
    } else if (typeof sessionElapsedSeconds !== "undefined" && sessionElapsedSeconds > 0) {
      finalDuration = sessionElapsedSeconds;
    }
    if (finalDuration > 0) {
      trainingHistory[today].durationSeconds = finalDuration;
      localStorage.setItem("vigor_last_completed_session_duration_" + today, finalDuration.toString());
    }
  }

  // AWARD POINTS
  const POINTS_PER_WORKOUT = 100;
  let pointsMsg = "";

  const wasAlmaCompleted = !!trainingHistory[today].alma;
  const wasFacuCompleted = !!trainingHistory[today].facu;

  if (who === "alma" || who === "both") {
    trainingHistory[today].alma = true;
    if (!wasAlmaCompleted) {
      gamification.alma.points += POINTS_PER_WORKOUT;
      pointsMsg = ` (+${POINTS_PER_WORKOUT} pts)`;
    }
  }
  if (who === "facu" || who === "both") {
    trainingHistory[today].facu = true;
    if (!wasFacuCompleted) {
      gamification.facu.points += POINTS_PER_WORKOUT;
      pointsMsg = who === "both" && !wasAlmaCompleted ? ` (+${POINTS_PER_WORKOUT} pts c/u)` : ` (+${POINTS_PER_WORKOUT} pts)`;
    }
  }

  if (typeof checkAchievements === "function") {
    checkAchievements();
  }

  updateGamificationUI();
  saveToCloud();

  // Show toast notification
  const duoSlots = typeof resolveActiveDuoSlots === "function"
    ? resolveActiveDuoSlots()
    : { primary: { label: "Facu" }, secondary: { label: "Alma" } };
  const primaryName = duoSlots?.primary?.label || "Facu";
  const secondaryName = duoSlots?.secondary?.label || "Alma";
  const iconType = who === "both" ? "users" : "user";
  const iconColor =
    who === "both"
      ? "text-emerald-400"
      : who === "alma"
        ? "text-pink-400"
        : "text-blue-400";
  const name =
    who === "both" ? `${primaryName} y ${secondaryName}` : who === "alma" ? secondaryName : primaryName;
  showToast(iconType, iconColor, `¡Día registrado para ${name}!${pointsMsg}`);

  if (currentView === "history") {
    renderCalendar();
    updateStats();
  }
}

function showToast(iconType, iconColor, message) {
  const toast = document.getElementById("toast");
  const iconEl = document.getElementById("toast-icon");
  iconEl.setAttribute("data-lucide", iconType);
  iconEl.className = `w-6 h-6 ${iconColor}`;
  document.getElementById("toast-message").textContent = message;
  toast.classList.remove("hidden");
  safeCreateIcons();
  setTimeout(() => {
    toast.classList.add("hidden");
  }, 3000);
}

function changeMonth(delta) {
  calendarMonth += delta;
  if (calendarMonth > 11) {
    calendarMonth = 0;
    calendarYear++;
  } else if (calendarMonth < 0) {
    calendarMonth = 11;
    calendarYear--;
  }
  renderCalendar();
  updateStats();
}

// --- CALENDAR RENDERER ---
function renderCalendar() {
  const grid = document.getElementById("calendar-grid");
  const monthLabel = document.getElementById("calendar-month");

  const monthNames = [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
  ];
  monthLabel.textContent = `${monthNames[calendarMonth]} ${calendarYear}`;

  grid.innerHTML = "";

  const firstDay = new Date(calendarYear, calendarMonth, 1);
  const lastDay = new Date(calendarYear, calendarMonth + 1, 0);
  const startDayOfWeek = firstDay.getDay();
  const daysInMonth = lastDay.getDate();
  const today = new Date();
  const todayKey = getDateKey(today);

  // Empty cells for days before month starts
  for (let i = 0; i < startDayOfWeek; i++) {
    grid.innerHTML += `<div class="p-2"></div>`;
  }

  // Days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(calendarYear, calendarMonth, day);
    const dateKey = getDateKey(date);

    // Legacy support
    const legacyKey = date.toDateString();

    const isToday = dateKey === todayKey;

    // Check both
    const history = trainingHistory[dateKey] || trainingHistory[legacyKey];

    let bgClass = "bg-slate-800/50 hover:bg-slate-800";
    let borderClass = "border-transparent";
    let icon = "";

    if (history) {
      if (history.alma && history.facu) {
        bgClass = "bg-emerald-500/20";
        borderClass = "border-emerald-500";
        icon = '<i data-lucide="users" class="w-3 h-3 text-emerald-400"></i>';
      } else if (history.alma) {
        bgClass = "bg-pink-500/20";
        borderClass = "border-pink-500";
        icon = '<i data-lucide="user" class="w-3 h-3 text-pink-400"></i>';
      } else if (history.facu) {
        bgClass = "bg-blue-500/20";
        borderClass = "border-blue-500";
        icon = '<i data-lucide="user" class="w-3 h-3 text-blue-400"></i>';
      }
    }

    // Water indicators
    const calSlots = typeof resolveActiveDuoSlots === "function" ? resolveActiveDuoSlots() : null;
    const calShowDuo = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : true;
    const calPrimaryLabel = escapeHTML(calSlots?.primary?.label || "Facu");
    const calSecondaryLabel = escapeHTML(calSlots?.secondary?.label || "Alma");
    let waterIndicators = "";
    if (history && history.water) {
      // Primary Water Dot
      if (history.water.facu >= (history.water.facuGoal || 3500)) {
        waterIndicators +=
          `<div class="w-1.5 h-1.5 rounded-full bg-blue-500" title="${calPrimaryLabel}: Meta cumplida"></div>`;
      } else if (history.water.facu > 0) {
        waterIndicators +=
          `<div class="w-1.5 h-1.5 rounded-full bg-slate-600" title="${calPrimaryLabel}: ` +
          history.water.facu +
          'ml"></div>';
      }

      // Secondary Water Dot
      if (calShowDuo && history.water.alma >= (history.water.almaGoal || 2700)) {
        waterIndicators +=
          `<div class="w-1.5 h-1.5 rounded-full bg-pink-500" title="${calSecondaryLabel}: Meta cumplida"></div>`;
      } else if (calShowDuo && history.water.alma > 0) {
        waterIndicators +=
          `<div class="w-1.5 h-1.5 rounded-full bg-slate-600" title="${calSecondaryLabel}: ` +
          history.water.alma +
          'ml"></div>';
      }
    }

    // Check if we have hydration data in waterState (for TODAY live update)
    if (isToday && waterState) {
      // Reset to re-calc based on live waterState if it's today
      waterIndicators = "";
      if (waterState.facu >= (waterState.facuGoal || 3500)) {
        waterIndicators +=
          `<div class="w-1.5 h-1.5 rounded-full bg-blue-500" title="${calPrimaryLabel}: Meta cumplida"></div>`;
      } else if (waterState.facu > 0) {
        waterIndicators +=
          `<div class="w-1.5 h-1.5 rounded-full bg-slate-600" title="${calPrimaryLabel}: ` +
          waterState.facu +
          'ml"></div>';
      }

      if (calShowDuo && waterState.alma >= (waterState.almaGoal || 2700)) {
        waterIndicators +=
          `<div class="w-1.5 h-1.5 rounded-full bg-pink-500" title="${calSecondaryLabel}: Meta cumplida"></div>`;
      } else if (calShowDuo && waterState.alma > 0) {
        waterIndicators +=
          `<div class="w-1.5 h-1.5 rounded-full bg-slate-600" title="${calSecondaryLabel}: ` +
          waterState.alma +
          'ml"></div>';
      }
    }

    const todayRing = isToday
      ? "ring-2 ring-emerald-400 ring-offset-2 ring-offset-slate-900"
      : "";

    grid.innerHTML += `
                    <div class="aspect-square p-1 ${bgClass} border ${borderClass} rounded-lg flex flex-col items-center justify-center ${todayRing} transition-colors cursor-pointer" 
                         onclick="toggleDayModal('${dateKey}')">
                        <span class="text-sm font-medium ${
                          isToday ? "text-emerald-400" : "text-slate-300"
                        }">${day}</span>
                        <div class="flex gap-1 items-center justify-center mt-1">
                            ${icon}
                            ${waterIndicators ? `<div class="flex gap-0.5">${waterIndicators}</div>` : ""}
                        </div>
                    </div>
                `;
  }
}

function getVolumeHistory(user, days) {
  const history = [];
  const date = new Date();

  // Go back 'days' amount
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(date.getDate() - i);
    const key = getDateKey(d);

    // Legacy mapping
    const legacyKey = d.toDateString();

    // Calculate volume for that day
    let vol = 0;

    // Check both keys
    const record = trainingHistory[key] || trainingHistory[legacyKey];

    if (record && record.weights) {
      // Iterate all keys in weights
      Object.entries(record.weights).forEach(([wKey, pair]) => {
        if (wKey.endsWith("_ts")) return; // Skip timestamp keys
        if (pair[user]) vol += (parseInt(pair[user]) || 0) * 10;
      });
    }
    // Correct format for new chart logic {date, value}
    history.push({ date: key, value: vol });
  }
  return history;
}

function toggleDayModal(dateKey) {
  const history = trainingHistory[dateKey];
  const [year, month, day] = dateKey.split("-");
  const dateStr = `${day}/${month}/${year}`;
  const slots = typeof resolveActiveDuoSlots === "function" ? resolveActiveDuoSlots() : null;
  const showDuo = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : Boolean(slots?.secondary);
  const primaryName = escapeHTML(slots?.primary?.label || "Facu");
  const secondaryName = escapeHTML(slots?.secondary?.label || "Alma");

  let status = "Sin registro";
  if (history && !history.deleted) {
    if (showDuo && history.alma && history.facu) status = "Ambos entrenaron";
    else if (showDuo && history.alma) status = `Solo ${secondaryName}`;
    else if (history.facu) status = showDuo ? `Solo ${primaryName}` : `Entrenó ${primaryName}`;
  }

  // Water status
  let waterStatus = "";
  if (history && history.water) {
    const facuWater = history.water.facu || 0;
    const almaWater = history.water.alma || 0;

    if (facuWater > 0 || almaWater > 0) {
      waterStatus = `<div class="mt-3 pt-3 border-t border-slate-700">
        <div class="flex items-center gap-2 mb-2">
          <i data-lucide="droplets" class="w-4 h-4 text-sky-400"></i>
          <span class="text-xs font-bold text-slate-400">HIDRATACIÓN</span>
        </div>
        <div class="flex gap-4 text-sm">
          ${
            facuWater > 0
              ? `<div class="flex items-center gap-1">
            <span><i data-lucide="user" class="w-4 h-4 text-sky-400"></i></span>
            <span class="${facuWater >= 2500 ? "text-emerald-400" : "text-sky-300"}">${facuWater >= 2500 ? "Meta" : facuWater + "ml"}</span>
          </div>`
              : ""
          }
          ${
            almaWater > 0
              ? `<div class="flex items-center gap-1">
            <span><i data-lucide="user" class="w-4 h-4 text-pink-400"></i></span>
            <span class="${almaWater >= 2000 ? "text-emerald-400" : "text-pink-300"}">${almaWater >= 2000 ? "Meta" : almaWater + "ml"}</span>
          </div>`
              : ""
          }
        </div>
      </div>`;
    }
  }

  // Show custom modal
  document.getElementById("day-modal-title").textContent = dateStr;
  document.getElementById("day-modal-status").innerHTML = status + waterStatus;
  selectedDateKey = dateKey;

  const modal = document.getElementById("day-modal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  safeCreateIcons();
}

var selectedDateKey = null;

// --- WEATHER & WATER LOGIC ---

// Persistent User Data (Weights, Heights, Ages)
var userProfile = JSON.parse(localStorage.getItem("gymUserProfile")) || {
  facu: { weight: 80, height: 175, age: 23 },
  alma: { weight: 60, height: 165, age: 23 },
};

// Ensure fields exist (migration from old data)
if (!userProfile.facu.height) userProfile.facu.height = 175;
if (!userProfile.alma.height) userProfile.alma.height = 165;
if (!userProfile.facu.age) userProfile.facu.age = 23;
if (!userProfile.alma.age) userProfile.alma.age = 23;

// Water State
var waterState = JSON.parse(localStorage.getItem("water_tracker_state")) || {
  facu: 0,
  alma: 0,
  facuGoal: 2500,
  almaGoal: 2000,
  history: [],
  date: new Date().toDateString(),
};

const todayWaterStr = new Date().toDateString();
const todayWaterKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`;

// Reset if new day, or recover today's value if available
if (waterState.date && waterState.date !== todayWaterStr) {
  waterState.facu = 0;
  waterState.alma = 0;
  waterState.history = [];
  waterState.date = todayWaterStr;
  localStorage.setItem("water_tracker_state", JSON.stringify(waterState));
} else {
  waterState.date = todayWaterStr;
  if (typeof trainingHistory !== "undefined" && trainingHistory && trainingHistory[todayWaterKey] && trainingHistory[todayWaterKey].water) {
    if (trainingHistory[todayWaterKey].water.facu !== undefined) {
      waterState.facu = Math.max(waterState.facu || 0, Number(trainingHistory[todayWaterKey].water.facu) || 0);
    }
    if (trainingHistory[todayWaterKey].water.alma !== undefined) {
      waterState.alma = Math.max(waterState.alma || 0, Number(trainingHistory[todayWaterKey].water.alma) || 0);
    }
  }
}

let currentTemp = parseInt(localStorage.getItem("cachedTemp")) || 25; // Load cached or default

// Show cached temp immediately on load
if (localStorage.getItem("cachedTemp")) {
  setTimeout(() => updateWeatherUI(), 0);
}

async function fetchWeather() {
  try {
    const res = await fetch("https://wttr.in/Mendoza?format=j1");
    if (res.ok) {
      const data = await res.json();
      if (data.current_condition && data.current_condition.length > 0) {
        currentTemp = parseInt(data.current_condition[0].temp_C);
        localStorage.setItem("cachedTemp", currentTemp); // Cache for next load
        updateWeatherUI();
      }
    }
  } catch (e) {
    console.warn("Weather fetch failed", e);
  }
}

function updateWeatherUI() {
  // Header (desktop)
  const el = document.getElementById("weather-temp-header");
  const container = document.getElementById("header-weather");

  if (el) {
    el.textContent = `${currentTemp}°C`;
    if (container) container.classList.remove("hidden");
  }

  // Sidebar (mobile)
  const sidebarTemp = document.getElementById("sidebar-temp");
  const sidebarWeatherContainer = document.getElementById("sidebar-weather");

  if (sidebarTemp) {
    sidebarTemp.textContent = `${currentTemp}°C`;
    if (sidebarWeatherContainer)
      sidebarWeatherContainer.classList.remove("hidden");
  }
}

// --- AQUAFLOW LOGIC ---

const TANK_HEIGHT_SVG = 605; // Matches SVG ViewBox Height

// Smart Water Goal Calculator
function calculateSmartWaterGoal(user) {
  const profile = userProfile[user];
  const weight = profile.weight || 70;
  const height = profile.height || 170;
  const age = profile.age || 25;

  // Base: 35ml per kg of body weight
  let goal = weight * 35;

  // Height adjustment: +100ml if taller than 170cm
  if (height > 170) {
    goal += 100;
  }

  // Age adjustment: +100ml if under 30 (more active metabolism)
  if (age < 30) {
    goal += 100;
  } else if (age > 50) {
    goal -= 100;
  }

  // Temperature bonus
  if (currentTemp > 30) {
    goal += 500;
  } else if (currentTemp > 25) {
    goal += 300;
  }

  // Training day bonus: check if today is a training day
  const today = getDateKey(new Date());
  const history = trainingHistory[today];
  if (history && history[user]) {
    goal += 400;
  }

  // Round to nearest 50
  goal = Math.round(goal / 50) * 50;

  // Clamp between 1500 and 4500
  return Math.max(1500, Math.min(4500, goal));
}

function initAquaFlow() {
  // Calculate smart goals based on profile and conditions
  waterState.facuGoal = calculateSmartWaterGoal("facu");
  waterState.almaGoal = calculateSmartWaterGoal("alma");
  saveWaterState();

  renderAquaFlow();
  startBubbleEngine("facu");
  startBubbleEngine("alma");

  // Set Slider Values
  const sliderFacu = document.getElementById("goal-input-facu");
  const sliderAlma = document.getElementById("goal-input-alma");
  if (sliderFacu) {
    sliderFacu.value = waterState.facuGoal;
    sliderFacu.addEventListener("input", (e) => {
      waterState.facuGoal = parseInt(e.target.value);
      saveWaterState();
      renderAquaFlow();
    });
  }
  if (sliderAlma) {
    sliderAlma.value = waterState.almaGoal;
    sliderAlma.addEventListener("input", (e) => {
      waterState.almaGoal = parseInt(e.target.value);
      saveWaterState();
      renderAquaFlow();
    });
  }
}

function calculateAndRenderWaterGoal() {
  // Redirect to new renderer
  renderAquaFlow();
  renderWaterHistory();
}

function renderAquaFlow() {
  renderUserWater("facu");
  renderUserWater("alma");
}

function renderUserWater(user) {
  console.log(`[DEBUG] renderUserWater called for ${user}`);
  const current = waterState[user] || 0;
  const goal = waterState[`${user}Goal`] || 2500;
  console.log(`[DEBUG] Code State: current=${current}, goal=${goal}`);

  // Update Text
  const percent = Math.min(100, Math.floor((current / goal) * 100));
  const percentEl = document.getElementById(`percent-${user}`);
  const amountEl = document.getElementById(`amount-${user}`);
  const goalTextEl = document.getElementById(`goal-text-${user}`);

  console.log(
    `[DEBUG] Elements found? percent=${!!percentEl}, amount=${!!amountEl}`,
  );

  if (percentEl) percentEl.textContent = `${percent}%`;
  if (amountEl) amountEl.textContent = `${current} / ${goal} ml`;
  if (goalTextEl) goalTextEl.textContent = `${goal} ml`;

  // Update SVG Water Level
  // visualPercent clamped to 1 (100%) so it doesn't overflow visually
  const visualPercent = Math.min(1, current / goal);
  const newY = TANK_HEIGHT_SVG - visualPercent * TANK_HEIGHT_SVG;
  console.log(`[DEBUG] NewY: ${newY}`);

  const rect = document.getElementById(`water-rect-${user}`);
  console.log(`[DEBUG] Rect found? ${!!rect}`);
  if (rect) {
    rect.setAttribute("y", newY);
  }
}

// Override addWater to handle new signature
// Old: addWater(amount) -> implied Facu? No, original app didn't specify user clearly in addWater,
// actually the previous code had specific buttons? Let's check.
// The new HTML uses addWater('facu', 250).

// We need to keep a compatible signature or update all calls.
// The HTML calls `addWater('facu', 250)`, so we update global addWater.

// Override addWater to handle new signature
// Override addWater to handle new signature
function addWater(user, amount) {
  console.log(`[DEBUG] addWater called for ${user}, amount: ${amount}`);
  if (!amount || amount === 0) return;

  const current = waterState[user] || 0;
  const goal = waterState[`${user}Goal`] || 2500;
  const oldPercent = current / goal;

  // Update State
  waterState[user] = Math.max(0, current + amount);
  waterState.date = new Date().toDateString();

  // Add to History
  if (!waterState.history) waterState.history = [];
  waterState.history.unshift({
    user: user,
    amount: amount,
    time: new Date().toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  });
  // Keep last 20 entries
  if (waterState.history.length > 20) waterState.history.pop();

  saveWaterState();

  // SYNC WITH TRAINING HISTORY (for calendar display)
  try {
    const todayKey = getDateKey(new Date());
    if (!trainingHistory[todayKey]) {
      trainingHistory[todayKey] = { alma: false, facu: false, weights: {} };
    }
    if (!trainingHistory[todayKey].water) {
      trainingHistory[todayKey].water = {};
    }
    trainingHistory[todayKey].water.facu = waterState.facu;
    trainingHistory[todayKey].water.alma = waterState.alma;
    localStorage.setItem("gymTrainingHistory", JSON.stringify(trainingHistory));

    // TRIGGER CLOUD SYNC IMMEDIATELY
    saveToCloud();
  } catch (e) {
    console.error("Error syncing water:", e);
  }

  // Visuals
  try {
    if (amount > 0) {
      animateShake(user);

      // Check Goal
      const newPercent = waterState[user] / goal;
      const oldPercent = Math.max(0, waterState[user] - amount) / goal; // Approx existing logic
      if (oldPercent < 1 && newPercent >= 1) {
        triggerConfetti();
      }
    }
  } catch (e) {
    console.warn("Anim error", e);
  }

  console.log(`[DEBUG] Calling renderAquaFlow from addWater`);
  renderAquaFlow();
  renderWaterHistory();
}

// --- HELPERS ---
function getDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function renderWaterHistory() {
  const container = document.getElementById("water-history-list");
  if (!container) return; // Need to create this in HTML first

  container.innerHTML = "";
  const history = waterState.history || [];

  const duoSlots = typeof resolveActiveDuoSlots === "function"
    ? resolveActiveDuoSlots()
    : { primary: { label: "Facu" }, secondary: { label: "Alma" } };
  const primaryName = duoSlots?.primary?.label || "Facu";
  const secondaryName = duoSlots?.secondary?.label || "Alma";
  const showDuo = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : true;
  const visibleHistory = showDuo ? history : history.filter((entry) => entry.user !== "alma");

  if (visibleHistory.length === 0) {
    container.innerHTML =
      '<p class="text-slate-500 text-xs italic text-center">Sin registros hoy</p>';
    return;
  }

  visibleHistory.forEach((entry) => {
    const item = document.createElement("div");
    item.className =
      "flex justify-between items-center bg-slate-800/50 p-2 rounded-lg text-xs";
    const color = entry.user === "facu" ? "text-blue-400" : "text-pink-400";
    const icon = entry.user === "facu" ? `<i data-lucide="user" class="w-4 h-4 inline-block text-sky-400"></i>` : `<i data-lucide="user" class="w-4 h-4 inline-block text-pink-400"></i>`;
    item.innerHTML = `
            <span class="flex items-center gap-2 ${color}">
                <span>${icon}</span>
                <span class="font-bold">${escapeHTML(entry.user === "facu" ? primaryName : secondaryName)}</span>
            </span>
            <span class="text-white font-mono">${entry.amount > 0 ? "+" : ""}${entry.amount}ml</span>
            <span class="text-slate-500">${entry.time}</span>
        `;
    container.appendChild(item);
  });
}

function saveWaterState() {
  waterState.date = new Date().toDateString();
  localStorage.setItem("water_tracker_state", JSON.stringify(waterState));
  if (typeof scheduleCloudSync === "function") {
    scheduleCloudSync();
  } else if (typeof saveToCloud === "function") {
    saveToCloud();
  }
}

function resetDay(user) {
  // Reset water for this user
  waterState[user] = 0;

  // Also clear history entries for this user
  if (waterState.history) {
    waterState.history = waterState.history.filter(
      (entry) => entry.user !== user,
    );
  }

  saveWaterState();
  renderAquaFlow();
  renderWaterHistory();

  // Show friendly toast instead of browser alert
  const slots = typeof resolveActiveDuoSlots === "function" ? resolveActiveDuoSlots() : null;
  const userName = user === "facu"
    ? (slots?.primary?.label || "Facu")
    : (slots?.secondary?.label || "Alma");
  const iconColor = user === "facu" ? "text-blue-400" : "text-pink-400";
  showToast("rotate-ccw", iconColor, `Consumo de ${userName} reiniciado`);
}

// Animations
function animateStream(user) {
  const stream = document.getElementById(`water-stream-${user}`);
  const bottle = document.getElementById(`bottle-container-${user}`);
  if (!stream || !bottle) return;

  // Approx height logic
  const goal = waterState[`${user}Goal`] || 2500;
  const current = waterState[user] || 0;
  const percent = Math.min(1, current / goal);

  const waterHeightPx = bottle.offsetHeight * percent;
  const dropDistance = bottle.offsetHeight - waterHeightPx + 15;

  stream.style.height = `${dropDistance}px`;
  stream.classList.add("active");

  setTimeout(() => {
    stream.classList.remove("active");
    stream.style.height = "0";
  }, 600);
}

function animateShake(user) {
  const b = document.getElementById(`bottle-container-${user}`);
  if (b) {
    b.classList.remove("shaking");
    void b.offsetWidth; // trigger reflow
    b.classList.add("shaking");
  }
}

function startBubbleEngine(user) {
  const group = document.getElementById(`bubbles-group-${user}`);
  if (!group) return;

  setInterval(
    () => {
      // Only if water exists
      if ((waterState[user] || 0) > 0) {
        const bubble = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "circle",
        );
        const x = Math.random() * 100 + 40;
        const r = Math.random() * 5 + 2;
        const startY = 600;

        bubble.setAttribute("cx", x);
        bubble.setAttribute("cy", startY);
        bubble.setAttribute("r", r);
        bubble.classList.add("svg-bubble");

        group.appendChild(bubble);
        setTimeout(() => bubble.remove(), 4000);
      }
    },
    1500 + Math.random() * 1000,
  ); // Randomize
}

function triggerConfetti() {
  const canvas = document.getElementById("confetti-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  // Simple confetti
  let particles = [];
  const colors = ["#0ea5e9", "#ec4899", "#fcd34d"];

  for (let i = 0; i < 100; i++) {
    particles.push({
      x: canvas.width / 2,
      y: canvas.height / 2,
      vx: (Math.random() - 0.5) * 15,
      vy: (Math.random() - 0.5) * 15 - 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 100,
    });
  }

  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let active = false;
    particles.forEach((p) => {
      if (p.life > 0) {
        active = true;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.5;
        p.life--;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    if (active) requestAnimationFrame(tick);
  }
  tick();
}

// --- PROFILE MODAL FUNCTIONS ---
function openProfileModal() {
  document.getElementById("profile-weight-facu").value =
    userProfile.facu.weight;
  document.getElementById("profile-weight-alma").value =
    userProfile.alma.weight;
  document.getElementById("profile-height-facu").value =
    userProfile.facu.height;
  document.getElementById("profile-height-alma").value =
    userProfile.alma.height;
  document.getElementById("profile-age-facu").value = userProfile.facu.age;
  document.getElementById("profile-age-alma").value = userProfile.alma.age;

  refreshCloudStatus();

  const modal = document.getElementById("profile-modal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");

  setTimeout(() => {
    modal.classList.remove("opacity-0");
    modal.querySelector("div").classList.remove("scale-95");
  }, 10);

  safeCreateIcons();
}

function closeProfileModal() {
  const modal = document.getElementById("profile-modal");
  modal.classList.add("opacity-0");
  modal.querySelector("div").classList.add("scale-95");
  setTimeout(() => {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }, 300);
}

function saveProfile() {
  const wFacu = document.getElementById("profile-weight-facu").value;
  const wAlma = document.getElementById("profile-weight-alma").value;
  const hFacu = document.getElementById("profile-height-facu").value;
  const hAlma = document.getElementById("profile-height-alma").value;
  const aFacu = document.getElementById("profile-age-facu").value;
  const aAlma = document.getElementById("profile-age-alma").value;

  if (wFacu) userProfile.facu.weight = parseInt(wFacu);
  if (wAlma) userProfile.alma.weight = parseInt(wAlma);
  if (hFacu) userProfile.facu.height = parseInt(hFacu);
  if (hAlma) userProfile.alma.height = parseInt(hAlma);
  if (aFacu) userProfile.facu.age = parseInt(aFacu);
  if (aAlma) userProfile.alma.age = parseInt(aAlma);

  localStorage.setItem("gymUserProfile", JSON.stringify(userProfile));

  scheduleCloudSync();

  // Recalculate water goals based on new profile
  waterState.facuGoal = calculateSmartWaterGoal("facu");
  waterState.almaGoal = calculateSmartWaterGoal("alma");
  saveWaterState();

  renderAquaFlow();
  closeProfileModal();
  showToast(
    "user-cog",
    "text-violet-400",
    "Perfil actualizado - metas de agua recalculadas",
  );
}

// --- ADVANCED STATS LOGIC ---
function renderAdvancedStats() {
  const now = new Date();

  // 1. Weekly Progress (Mon-Sun) - KEPT AS FREQUENCY (Goal: Facu 5, Alma 3)
  const day = now.getDay(); // 0 (Sun) - 6 (Sat)
  const diff = now.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
  const monday = new Date(now.setDate(diff));

  let almaWeekCount = 0;
  let facuWeekCount = 0;

  // Iterate 7 days from Monday
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const k = getDateKey(d);
    if (trainingHistory[k]) {
      if (trainingHistory[k].alma) almaWeekCount++;
      if (trainingHistory[k].facu) facuWeekCount++;
    }
  }

  // Update Week UI
  const weekAlmaEl = document.getElementById("week-alma-current");
  const weekFacuEl = document.getElementById("week-facu-current");
  if (weekAlmaEl) weekAlmaEl.textContent = almaWeekCount;
  if (weekFacuEl) weekFacuEl.textContent = facuWeekCount;

  const almaPct = Math.min(100, (almaWeekCount / 3) * 100);
  const facuPct = Math.min(100, (facuWeekCount / 5) * 100);

  const weekAlmaBar = document.getElementById("week-alma-bar");
  const weekFacuBar = document.getElementById("week-facu-bar");
  if (weekAlmaBar) weekAlmaBar.style.width = `${almaPct}%`;
  if (weekFacuBar) weekFacuBar.style.width = `${facuPct}%`;

  // Badge status
  const weekBadge = document.getElementById("week-status-badge");
  if (weekBadge) {
    if (almaWeekCount >= 3 && facuWeekCount >= 5) {
      weekBadge.textContent = "¡Objetivo Cumplido!";
      weekBadge.className =
        "px-2 py-1 rounded-md bg-emerald-500/20 text-xs font-bold text-emerald-400 border border-emerald-500/50";
    } else {
      weekBadge.textContent = "En Progreso";
      weekBadge.className =
        "px-2 py-1 rounded-md bg-slate-800 text-xs font-bold text-slate-500 border border-slate-700";
    }
  }

  // 2. Month & Year Totals - VOLUME BASED (Kg)
  let monthVolume = 0;
  let yearVolume = 0; // In Tonnes likely, or High Kg
  let totalAlmaYearVol = 0;
  let totalFacuYearVol = 0;

  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentYearKey = `${now.getFullYear()}`;
  const AVG_REPS = 10; // Placeholder for volume calc

  Object.keys(trainingHistory).forEach((key) => {
    // Check if entry belongs to current month/year
    const isMonth = key.startsWith(currentMonthKey);
    const isYear = key.startsWith(currentYearKey);

    if (!isYear) return; // optimization: stats are only for this year currently

    const dayWeights = trainingHistory[key].weights || {};

    // Sum volume for this day
    let dayVolAlma = 0;
    let dayVolFacu = 0;

    Object.entries(dayWeights).forEach(([wKey, val]) => {
      if (wKey.endsWith("_ts")) return; // Skip timestamp keys
      if (val.facu) dayVolFacu += (parseFloat(val.facu) || 0) * AVG_REPS;
      if (val.alma) dayVolAlma += (parseFloat(val.alma) || 0) * AVG_REPS;
    });

    // Add to aggregators
    if (isMonth) {
      monthVolume += dayVolAlma + dayVolFacu;
    }
    if (isYear) {
      yearVolume += dayVolAlma + dayVolFacu;
      totalAlmaYearVol += dayVolAlma;
      totalFacuYearVol += dayVolFacu;
    }
  });

  // Render Volume Stats
  // Month: Kg
  const monthEl = document.getElementById("month-volume");
  if (monthEl) monthEl.textContent = monthVolume.toLocaleString("es-AR");

  // Year: Tonnes (divide by 1000)
  const yearEl = document.getElementById("year-volume");
  if (yearEl) yearEl.textContent = (yearVolume / 1000).toFixed(1);

  // Individual Year Totals: Tonnes
  const almaYearEl = document.getElementById("total-alma-volume");
  if (almaYearEl)
    almaYearEl.textContent = (totalAlmaYearVol / 1000).toFixed(1) + " t";

  const facuYearEl = document.getElementById("total-facu-volume");
  if (facuYearEl)
    facuYearEl.textContent = (totalFacuYearVol / 1000).toFixed(1) + " t";
}

// Hook into existing updateStats
const originalUpdateStats = updateStats;
updateStats = function () {
  originalUpdateStats(); // Call original
  renderAdvancedStats(); // Update new stats
  fetchWeather(); // Ensure weather is refreshing
};

// Initialize on Load
onReady(() => {
  fetchWeather(); // Get weather immediately
  setInterval(fetchWeather, 30 * 60 * 1000); // Refresh every 30 minutes
  calculateAndRenderWaterGoal(); // Render water based on stored/default
});
function setDayTraining(who) {
  if (!selectedDateKey) return;
  const slots = typeof resolveActiveDuoSlots === "function" ? resolveActiveDuoSlots() : null;
  const primaryName = slots?.primary?.label || "Facu";
  const secondaryName = slots?.secondary?.label || "Alma";

  if (who === "clear") {
    trainingHistory[selectedDateKey] = {
      alma: false,
      facu: false,
      deleted: true,
      weights: {},
      completed_sets: {},
      water: {}
    };
    showToast("trash-2", "text-red-400", "¡Registro eliminado!");
  } else if (who === "alma") {
    trainingHistory[selectedDateKey] = {
      alma: true,
      facu: false,
      deleted: false,
      weights: trainingHistory[selectedDateKey]?.weights || {},
      reps: trainingHistory[selectedDateKey]?.reps || {},
      completed_sets: trainingHistory[selectedDateKey]?.completed_sets || {},
      water: trainingHistory[selectedDateKey]?.water || {}
    };
    showToast("user", "text-pink-400", `¡Día registrado para ${secondaryName}!`);
  } else if (who === "facu") {
    trainingHistory[selectedDateKey] = {
      alma: false,
      facu: true,
      deleted: false,
      weights: trainingHistory[selectedDateKey]?.weights || {},
      completed_sets: trainingHistory[selectedDateKey]?.completed_sets || {},
      water: trainingHistory[selectedDateKey]?.water || {}
    };
    showToast("user", "text-blue-400", `¡Día registrado para ${primaryName}!`);
  } else if (who === "both") {
    trainingHistory[selectedDateKey] = {
      alma: true,
      facu: true,
      deleted: false,
      weights: trainingHistory[selectedDateKey]?.weights || {},
      completed_sets: trainingHistory[selectedDateKey]?.completed_sets || {},
      water: trainingHistory[selectedDateKey]?.water || {}
    };
    showToast("users", "text-emerald-400", "¡Día registrado para ambos!");
  }

  if (typeof updateGamificationUI === "function") {
    updateGamificationUI();
  }
  saveToCloud();
  closeDayModal();
  renderCalendar();
  updateStats();
}

function closeDayModal() {
  const modal = document.getElementById("day-modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  selectedDateKey = null;
}

function updateStats() {
  let almaCount = 0;
  let facuCount = 0;
  let bothCount = 0;
  let totalDays = 0;

  // Count for current month only
  Object.keys(trainingHistory).forEach((dateKey) => {
    const [year, month] = dateKey.split("-").map(Number);
    if (year === calendarYear && month === calendarMonth + 1) {
      const h = trainingHistory[dateKey];
      if (h.alma) almaCount++;
      if (h.facu) facuCount++;
      if (h.alma && h.facu) bothCount++;
      if (h.alma || h.facu) totalDays++;
    }
  });

  document.getElementById("stat-alma").innerHTML =
    `${almaCount} <span class="text-sm text-slate-500">días</span>`;
  document.getElementById("stat-facu").innerHTML =
    `${facuCount} <span class="text-sm text-slate-500">días</span>`;
  document.getElementById("stat-both").innerHTML =
    `${bothCount} <span class="text-sm text-slate-500">días</span>`;
  document.getElementById("stat-total").innerHTML =
    `${totalDays} <span class="text-sm text-slate-500">días</span>`;
}

// --- HELPER: Parse rest time from notes ---
function parseRestTime(notes) {
  const match = notes.match(/Descanso:\s*(\d+)(?:-\d+)?\s*(min|seg)/i);
  if (match) {
    const value = parseInt(match[1]);
    const unit = match[2].toLowerCase();
    return unit === "min" ? value * 60 : value;
  }
  return 90; // Default 90 seconds
}

// --- HELPER: Parse reps from string (e.g., "8-10" -> 9, "12" -> 12) ---
function parseReps(repsValue) {
  if (!repsValue) return 10;
  const repsStr = String(repsValue);
  const match = repsStr.match(/(\d+)\s*-\s*(\d+)/);
  if (match) {
    return Math.round((parseInt(match[1]) + parseInt(match[2])) / 2);
  }
  const single = repsStr.match(/(\d+)/);
  if (single) {
    return parseInt(single[1]);
  }
  return 10;
}

// --- SILENT AUDIO & LOCK SCREEN / DYNAMIC ISLAND MEDIA SESSION ---
function createSilentAudioDataUri() {
  const sampleRate = 8000;
  const numChannels = 1;
  const bitsPerSample = 8;
  const durationSec = 10;
  const numSamples = sampleRate * durationSec;
  const dataSize = numSamples * numChannels * (bitsPerSample / 8);
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // RIFF header
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 36 + dataSize, true);
  view.setUint32(8, 0x57415645, false); // "WAVE"
  // fmt chunk
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true);
  view.setUint16(32, numChannels * (bitsPerSample / 8), true);
  view.setUint16(34, bitsPerSample, true);
  // data chunk
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, dataSize, true);
  // 8-bit PCM silence is 128 (0x80)
  for (let i = 0; i < dataSize; i++) {
    view.setUint8(44 + i, 128);
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return "data:audio/wav;base64," + btoa(binary);
}

let bgAudio = new Audio(createSilentAudioDataUri());
bgAudio.loop = true;

// Dynamic Lock Screen & Dynamic Island Artwork Generator
function createTimerArtworkBlob(user, timeStr, exerciseName) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "favicon.svg";

    const isFacu = user === "facu";
    const primaryColor = isFacu ? "#00f0ff" : "#ff0055";
    const userName = isFacu ? "FACU" : "ALMA";

    // Deep Dark Background
    ctx.fillStyle = "#020617";
    ctx.fillRect(0, 0, 512, 512);

    // Neon Frame
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, 484, 484);

    // Top Header
    ctx.fillStyle = "#64748b";
    ctx.font = "bold 24px monospace";
    ctx.textAlign = "center";
    ctx.fillText("VIGOR // DESCANSO", 256, 85);

    // User Tag
    ctx.fillStyle = primaryColor;
    ctx.font = "900 34px monospace";
    ctx.fillText(`${userName}`, 256, 140);

    // Big Time Text
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 110px monospace";
    ctx.fillText(timeStr, 256, 275);

    // Exercise Name
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 28px sans-serif";
    const shortEx = exerciseName.length > 22 ? exerciseName.substring(0, 20) + "..." : exerciseName;
    ctx.fillText(shortEx, 256, 365);

    // Footer
    ctx.fillStyle = primaryColor;
    ctx.font = "bold 22px monospace";
    ctx.fillText("TEMPORIZADOR ACTIVO", 256, 430);

    return canvas.toDataURL("image/png");
  } catch (e) {
    return "favicon.svg";
  }
}

// Native iOS Live Activity Plugin Bridge (Capacitor)
let _liveActivityPluginCache = null;
function getLiveActivityPlugin() {
  if (!window.Capacitor || !(window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) {
    return null;
  }
  if (_liveActivityPluginCache) return _liveActivityPluginCache;
  if (window.Capacitor.Plugins && window.Capacitor.Plugins.LiveActivity) {
    _liveActivityPluginCache = window.Capacitor.Plugins.LiveActivity;
    return _liveActivityPluginCache;
  }
  if (window.Capacitor.registerPlugin) {
    _liveActivityPluginCache = window.Capacitor.registerPlugin("LiveActivity");
    return _liveActivityPluginCache;
  }
  return null;
}

function enableBackgroundMode(exerciseName, duration, user = "facu") {
  // Background audio keepalive for standard web browsers
  if (window.Capacitor && (window.Capacitor.isNativePlatform ? window.Capacitor.isNativePlatform() : window.Capacitor.platform === "ios")) {
    return;
  }
  bgAudio.play().catch(() => {});
}

function disableBackgroundMode() {
  if (window.Capacitor && (window.Capacitor.isNativePlatform ? window.Capacitor.isNativePlatform() : window.Capacitor.platform === "ios")) {
    return;
  }
  try {
    bgAudio.pause();
    bgAudio.currentTime = 0;
  } catch (e) {}
}

// --- CHARTS LOGIC ---
var selectedProgressionExerciseId = "";
var progressionSearchQuery = "";
var customExercisesCache = [];
var customExercisesCacheLoaded = false;
var customExercisesCacheLoading = false;

async function ensureProgressionCustomExercisesLoaded() {
  if (customExercisesCacheLoaded || customExercisesCacheLoading) return;
  const auth = typeof getApiAuthHeaders === "function" ? getApiAuthHeaders() : {};
  if (!auth.Authorization || typeof routineApi !== "function") return;
  customExercisesCacheLoading = true;
  try {
    const data = await routineApi("/api/exercises/custom");
    customExercisesCache = Array.isArray(data?.exercises) ? data.exercises : [];
    customExercisesCacheLoaded = true;
    if (currentView === "stats" && typeof renderProgressionPanel === "function") {
      renderProgressionPanel();
    }
  } catch (_) {
    // Keep cache empty without blocking progression view.
  } finally {
    customExercisesCacheLoading = false;
  }
}

function getProgressionCoreApi() {
  return typeof window !== "undefined" && window.ProgressionCore ? window.ProgressionCore : null;
}

function renderProgressionChartSvg(container, sessions) {
  container.replaceChildren();
  const points = sessions
    .map((s) => ({
      date: s.date,
      value: s.bestEstimated1RM !== null ? s.bestEstimated1RM : s.bestWeight,
      metric: s.bestEstimated1RM !== null ? "1RM est." : "Peso",
    }))
    .filter((p) => Number.isFinite(p.value) && p.value > 0);

  if (points.length === 0) {
    const p = document.createElement("p");
    p.className = "text-xs text-[var(--text-dim)] text-center py-4";
    p.textContent = "Sin puntos numéricos suficientes para graficar.";
    container.append(p);
    return;
  }

  const ns = "http://www.w3.org/2000/svg";
  const width = 560;
  const height = 160;
  const padX = 36;
  const padY = 22;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const vals = points.map((p) => p.value);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const span = maxVal - minVal || 1;

  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("class", "w-full h-36 block");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `Evolución de ${points[0].metric}`);

  // Baseline grid
  const lineBase = document.createElementNS(ns, "line");
  lineBase.setAttribute("x1", String(padX));
  lineBase.setAttribute("x2", String(width - padX));
  lineBase.setAttribute("y1", String(height - padY));
  lineBase.setAttribute("y2", String(height - padY));
  lineBase.setAttribute("stroke", "currentColor");
  lineBase.setAttribute("stroke-opacity", "0.18");
  svg.append(lineBase);

  const coords = points.map((p, idx) => {
    const x = points.length === 1 ? width / 2 : padX + (idx / (points.length - 1)) * innerW;
    const y = points.length === 1 || maxVal === minVal ? height / 2 : padY + (1 - (p.value - minVal) / span) * innerH;
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, ...p };
  });

  if (coords.length >= 2) {
    const polyline = document.createElementNS(ns, "polyline");
    polyline.setAttribute("fill", "none");
    polyline.setAttribute("stroke", "var(--accent-vigor)");
    polyline.setAttribute("stroke-width", "2.5");
    polyline.setAttribute("stroke-linejoin", "round");
    polyline.setAttribute("stroke-linecap", "round");
    polyline.setAttribute("points", coords.map((c) => `${c.x},${c.y}`).join(" "));
    svg.append(polyline);
  }

  for (const c of coords) {
    const circle = document.createElementNS(ns, "circle");
    circle.setAttribute("cx", String(c.x));
    circle.setAttribute("cy", String(c.y));
    circle.setAttribute("r", "4");
    circle.setAttribute("fill", "var(--accent-vigor)");
    const title = document.createElementNS(ns, "title");
    title.textContent = `${c.date}: ${c.value} kg (${c.metric})`;
    circle.append(title);
    svg.append(circle);
  }

  const labelLeft = document.createElementNS(ns, "text");
  labelLeft.setAttribute("x", String(padX));
  labelLeft.setAttribute("y", String(height - 5));
  labelLeft.setAttribute("fill", "currentColor");
  labelLeft.setAttribute("fill-opacity", "0.65");
  labelLeft.setAttribute("font-size", "10");
  labelLeft.textContent = coords[0].date;

  const labelRight = document.createElementNS(ns, "text");
  labelRight.setAttribute("x", String(width - padX));
  labelRight.setAttribute("y", String(height - 5));
  labelRight.setAttribute("text-anchor", "end");
  labelRight.setAttribute("fill", "currentColor");
  labelRight.setAttribute("fill-opacity", "0.65");
  labelRight.setAttribute("font-size", "10");
  labelRight.textContent = coords.length > 1 ? coords[coords.length - 1].date : "";

  const labelMetric = document.createElementNS(ns, "text");
  labelMetric.setAttribute("x", String(padX));
  labelMetric.setAttribute("y", "12");
  labelMetric.setAttribute("fill", "currentColor");
  labelMetric.setAttribute("fill-opacity", "0.75");
  labelMetric.setAttribute("font-size", "10");
  labelMetric.textContent = `${points[0].metric} (kg) · máx ${maxVal}`;

  svg.append(labelLeft, labelRight, labelMetric);
  container.append(svg);
}

function renderProgressionPanel() {
  const panel = document.getElementById("progression-analytics-panel");
  const core = getProgressionCoreApi();
  if (!panel || !core || typeof core.buildProgressionSummary !== "function") return;

  const selectEl = document.getElementById("progression-exercise-select");
  const searchEl = document.getElementById("progression-exercise-search");
  const emptyEl = document.getElementById("progression-empty-state");
  const detailEl = document.getElementById("progression-detail-content");
  const badgeEl = document.getElementById("progression-trend-badge");
  const metaEl = document.getElementById("progression-exercise-meta");
  const kpiWeight = document.getElementById("progression-kpi-weight");
  const kpiWeightDate = document.getElementById("progression-kpi-weight-date");
  const kpiE1rm = document.getElementById("progression-kpi-e1rm");
  const kpiE1rmDate = document.getElementById("progression-kpi-e1rm-date");
  const kpiVol = document.getElementById("progression-kpi-volume");
  const kpiVolDate = document.getElementById("progression-kpi-volume-date");
  const chartEl = document.getElementById("progression-chart-container");
  const listEl = document.getElementById("progression-sessions-list");

  const showDuo = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : false;
  const activeProgSlot = showDuo && whoTrainsToday === "alma" ? "alma" : "facu";
  const summary = core.buildProgressionSummary(trainingHistory, {
    slot: activeProgSlot,
    catalogExercises: typeof CatalogCore !== "undefined" ? CatalogCore.BASE_EXERCISES : [],
    customExercises: Array.isArray(customExercisesCache) ? customExercisesCache : [],
    routines: Array.isArray(routinesList) ? routinesList : [],
    routineData: Array.isArray(routineData) ? routineData : [],
  });

  if (searchEl && searchEl.value !== progressionSearchQuery) {
    searchEl.value = progressionSearchQuery;
  }

  const q = String(progressionSearchQuery || "").trim().toLowerCase();
  const filtered = q
    ? summary.exercises.filter((ex) => String(ex.name || "").toLowerCase().includes(q) || String(ex.exerciseId || "").toLowerCase().includes(q))
    : summary.exercises;

  if (selectEl) {
    selectEl.replaceChildren();
    for (const ex of filtered) {
      const opt = document.createElement("option");
      opt.value = ex.exerciseId;
      opt.textContent = ex.isDeletedCustom ? `${ex.name} (histórico)` : ex.name;
      selectEl.append(opt);
    }
    selectEl.disabled = filtered.length === 0;
  }

  if (!summary.hasData || filtered.length === 0) {
    if (emptyEl) emptyEl.classList.remove("hidden");
    if (detailEl) detailEl.classList.add("hidden");
    if (badgeEl) badgeEl.classList.add("hidden");
    return;
  }

  if (!selectedProgressionExerciseId || !filtered.some((ex) => ex.exerciseId === selectedProgressionExerciseId)) {
    selectedProgressionExerciseId = filtered[0].exerciseId;
  }
  if (selectEl) selectEl.value = selectedProgressionExerciseId;

  const active = filtered.find((ex) => ex.exerciseId === selectedProgressionExerciseId) || filtered[0];
  if (emptyEl) emptyEl.classList.add("hidden");
  if (detailEl) detailEl.classList.remove("hidden");

  if (metaEl) {
    const parts = [`${active.sessions.length} ${active.sessions.length === 1 ? "sesión" : "sesiones"}`];
    if (active.isDeletedCustom) parts.push("Ejercicio personalizado eliminado (conservado desde historial)");
    else if (active.isCustom) parts.push("Ejercicio personalizado");
    metaEl.textContent = parts.join(" · ");
  }

  if (badgeEl) {
    badgeEl.classList.remove("hidden");
    const d = active.trend.direction;
    if (d === "up") badgeEl.textContent = `Tendencia: +${active.trend.e1rmDelta !== null ? active.trend.e1rmDelta : active.trend.weightDelta} kg`;
    else if (d === "down") badgeEl.textContent = `Tendencia: ${active.trend.e1rmDelta !== null ? active.trend.e1rmDelta : active.trend.weightDelta} kg`;
    else if (d === "flat") badgeEl.textContent = "Tendencia: estable";
    else badgeEl.textContent = "Primera sesión registrada";
  }

  if (kpiWeight) kpiWeight.textContent = active.prs.bestWeight ? `${active.prs.bestWeight.value} kg` : "—";
  if (kpiWeightDate) kpiWeightDate.textContent = active.prs.bestWeight ? active.prs.bestWeight.date : "";

  if (kpiE1rm) kpiE1rm.textContent = active.prs.bestEstimated1RM ? `${active.prs.bestEstimated1RM.value} kg` : "No aplicable";
  if (kpiE1rmDate) kpiE1rmDate.textContent = active.prs.bestEstimated1RM ? `${active.prs.bestEstimated1RM.date} · estimado` : "Solo 1–12 reps con carga";

  if (kpiVol) kpiVol.textContent = active.prs.bestVolume ? `${active.prs.bestVolume.value} kg` : "—";
  if (kpiVolDate) kpiVolDate.textContent = active.prs.bestVolume ? active.prs.bestVolume.date : "";

  if (chartEl) renderProgressionChartSvg(chartEl, active.sessions);

  if (listEl) {
    listEl.replaceChildren();
    for (const s of [...active.sessions].reverse()) {
      const li = document.createElement("li");
      li.className = "prog-session-row";
      const dateSpan = document.createElement("span");
      dateSpan.className = "font-mono text-[var(--text-main)] font-semibold";
      dateSpan.textContent = s.date;
      const metricsSpan = document.createElement("span");
      metricsSpan.className = "text-[var(--text-secondary)] font-mono";
      const e1rmTxt = s.bestEstimated1RM !== null ? ` · 1RM est. ${s.bestEstimated1RM} kg` : "";
      const volTxt = s.totalVolume > 0 ? ` · vol ${s.totalVolume} kg` : "";
      metricsSpan.textContent = `${s.setCount} ${s.setCount === 1 ? "serie" : "series"} · máx ${s.bestWeight} kg${e1rmTxt}${volTxt}`;
      li.append(dateSpan, metricsSpan);
      listEl.append(li);
    }
  }
}

window.renderProgressionPanel = renderProgressionPanel;

onReady(() => {
  const selectEl = document.getElementById("progression-exercise-select");
  if (selectEl) {
    selectEl.addEventListener("change", (e) => {
      selectedProgressionExerciseId = e.target.value || "";
      renderProgressionPanel();
    });
  }
  const searchEl = document.getElementById("progression-exercise-search");
  if (searchEl) {
    searchEl.addEventListener("input", (e) => {
      progressionSearchQuery = e.target.value || "";
      renderProgressionPanel();
    });
  }
});

function renderCharts() {
  if (typeof renderProgressionPanel === "function") {
    ensureProgressionCustomExercisesLoaded();
    renderProgressionPanel();
  }
  const container = document.getElementById("charts-container");
  container.innerHTML = "";

  const showDuo = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : true;
  const duoSlots = typeof resolveActiveDuoSlots === "function"
    ? resolveActiveDuoSlots()
    : { primary: { label: "Facu" }, secondary: { label: "Alma" } };
  const usersToRender = showDuo ? ["facu", "alma"] : ["facu"];

  usersToRender.forEach((user) => {
    const label = user === "facu" ? (duoSlots?.primary?.label || "Facu") : (duoSlots?.secondary?.label || "Alma");
    const dataPoints = getVolumeHistory(user, 14); // Last 14 days
    const chartHTML = generateSVGLineChart(
      dataPoints,
      user === "facu" ? "var(--accent-facu)" : "var(--accent-alma)",
      user,
    );

    const card = document.createElement("div");
    card.className = "bg-slate-950 border-2 border-slate-800 p-6 shadow-[4px_4px_0px_#000] relative overflow-hidden transition-all duration-300 hover:shadow-[6px_6px_0px_#000] hover:-translate-x-0.5 hover:-translate-y-0.5";
    card.innerHTML = `
        <h3 class="text-sm font-bold uppercase tracking-wider mb-4 flex items-center gap-2" style="color: ${user === "facu" ? "var(--accent-facu)" : "var(--accent-alma)"}">
            Volumen de ${escapeHTML(label)}
            <span class="text-xs text-slate-500 font-normal normal-case tracking-normal">(Últimos 14 días)</span>
        </h3>
        ${chartHTML}
      `;
    container.appendChild(card);
  });
}

function getVolumeHistory(user, days) {
  const history = [];
  const date = new Date();
  // Go back 'days' amount
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(date.getDate() - i);
    const key = getDateKey(d);

    // Legacy Key Support (toDateString)
    // Some data might be saved as "Mon Jan 22 2026"
    const legacyKey = d.toDateString();

    // Calculate volume for that day
    let vol = 0;

    // Check both keys
    const record = trainingHistory[key] || trainingHistory[legacyKey];

    if (record && record.weights) {
      // Iterate all keys in weights
      Object.entries(record.weights).forEach(([wKey, pair]) => {
        if (wKey.endsWith("_ts")) return; // Skip timestamp keys
        if (pair[user]) vol += (parseInt(pair[user]) || 0) * 10;
      });
    }
    // Expected format for new SVG chart: { date: "YYYY-MM-DD", value: 123 }
    history.push({ date: key, value: vol });
  }
  return history;
}

function generateSVGLineChart(data, color, user) {
  const width = 600;
  const height = 250; // Increased height for labels
  const padding = 40; // Increased padding for axis text

  if (data.every((d) => d.value === 0)) {
    return `<div class="h-64 flex flex-col items-center justify-center text-slate-500 gap-2 border-2 border-dashed border-slate-800 bg-slate-900/10">
                <i data-lucide="bar-chart-2" class="w-8 h-8 opacity-30 text-slate-600"></i>
                <span class="text-xs font-bold uppercase tracking-wider font-mono text-slate-600">Sin datos recientes</span>
            </div>`;
  }

  const maxValue = Math.max(...data.map((d) => d.value)) || 100;
  const roundedMax = Math.ceil(maxValue / 100) * 100; // Round up to nearest 100 for cleaner scale

  // Helper to map Value to Y
  const getY = (val) =>
    height - padding - (val / roundedMax) * (height - padding * 2);

  // Helper to map Index to X
  const getX = (i) => padding + (i / (data.length - 1)) * (width - padding * 2);

  // Grid Lines & Labels (0, 50%, 100%)
  const gridLines = [0, roundedMax / 2, roundedMax]
    .map((val) => {
      const y = getY(val);
      return `
      <line x1="${padding}" y1="${y}" x2="${width - padding}" y2="${y}" stroke="#1e293b" stroke-width="1.5" stroke-dasharray="2,2" />
      <text x="${padding - 10}" y="${y + 4}" fill="#475569" font-size="9" font-weight="900" font-family="'JetBrains Mono', monospace" text-anchor="end">${Math.round(val)}</text>
    `;
    })
    .join("");

  // X Axis Labels (Show approx 5 dates)
  const xLabels = data
    .map((d, i) => {
      // Show label only for specific indices to avoid clutter
      if (i % 3 === 0 || i === data.length - 1) {
        const dateStr = d.date.split("-").slice(1).join("/"); // MM/DD
        const x = getX(i);
        return `<text x="${x}" y="${height - 10}" fill="#475569" font-size="9" font-weight="900" font-family="'JetBrains Mono', monospace" text-anchor="middle">${dateStr}</text>`;
      }
      return "";
    })
    .join("");

  const points = data.map((d, i) => `${getX(i)},${getY(d.value)}`).join(" ");

  // Gradient area below the line
  const areaPoints = `${getX(0)},${getY(0)} ${points} ${getX(data.length - 1)},${getY(0)}`;
  const gradientId = `grad-${user}`;
  const filterId = `line-glow-${user}`;

  return `
      <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto font-mono" style="overflow: visible;">
         <defs>
            <linearGradient id="${gradientId}" x1="0%" y1="0%" x2="0%" y2="100%">
               <stop offset="0%" style="stop-color:${color};stop-opacity:0.25" />
               <stop offset="100%" style="stop-color:${color};stop-opacity:0" />
            </linearGradient>
            
            <filter id="${filterId}" x="-20%" y="-20%" width="140%" height="140%">
               <feGaussianBlur stdDeviation="5" result="blur" />
               <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
               </feMerge>
            </filter>
         </defs>

         <!-- Grid & Axis Labels -->
         ${gridLines}
         ${xLabels}
         
         <!-- Axis Lines -->
         <line x1="${padding}" y1="${height - padding}" x2="${width - padding}" y2="${height - padding}" stroke="#334155" stroke-width="2" />
         <line x1="${padding}" y1="${padding}" x2="${padding}" y2="${height - padding}" stroke="#334155" stroke-width="2" />
         
         <!-- Area Fill -->
         <polygon points="${areaPoints}" fill="url(#${gradientId})" stroke="none" />

         <!-- Path -->
         <polyline fill="none" stroke="${color}" stroke-width="3" points="${points}" 
                   stroke-linecap="round" stroke-linejoin="round"
                   filter="url(#${filterId})"
                   class="animate-draw-line" />
                   
         <!-- Interactive Points -->
         ${data
           .map((d, i) => {
             const x = getX(i);
             const y = getY(d.value);
             return `
               <g class="group cursor-pointer">
                 <!-- Outer pulsing hover ring -->
                 <circle cx="${x}" cy="${y}" r="8" fill="${color}" opacity="0"
                         class="group-hover:opacity-20 group-hover:scale-125 transition-all duration-200"
                         style="transform-box: fill-box; transform-origin: center;" />
                 <circle cx="${x}" cy="${y}" r="4" fill="${color}" stroke="#090d16" stroke-width="2" 
                         class="group-hover:scale-110 transition-transform" 
                         style="transform-box: fill-box; transform-origin: center;" />
                 <!-- Tooltip (Simulated via title) -->
                 <title>${d.date}: ${d.value} kg</title>
               </g>
             `;
           })
           .join("")}
      </svg>
    `;
}

// --- TIMER FUNCTIONS ---
let wakeLock = null;
let lastNotificationSeconds = null;

async function requestWakeLock() {
  try {
    if ("wakeLock" in navigator) {
      wakeLock = await navigator.wakeLock.request("screen");
      console.log("Wake Lock active");
    }
  } catch (err) {
    console.error(`Wake Lock error: ${err.name}, ${err.message}`);
  }
}

async function releaseWakeLock() {
  if (wakeLock !== null) {
    await wakeLock.release();
    wakeLock = null;
    console.log("Wake Lock released");
  }
}

function updateBodyScrollLock() {
  const needsLock = !!(
    activeFullModalUser &&
    timerState[activeFullModalUser].active &&
    !timerState[activeFullModalUser].minimized
  );

  const isCurrentlyLocked = document.body.style.position === "fixed";

  if (needsLock) {
    if (!isCurrentlyLocked) {
      savedScrollY = window.scrollY; // Capture original position before lock
      document.body.style.overflow = "hidden";
      document.body.style.position = "fixed";
      document.body.style.top = `-${savedScrollY}px`;
      document.body.style.width = "100%";
      document.body.style.touchAction = "none";
    }
  } else {
    if (isCurrentlyLocked) {
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.width = "";
      document.body.style.touchAction = "";
      window.scrollTo(0, savedScrollY);
    }
  }
}

function resolveTimerUserLabel(user) {
  if (user === "session") return "Session";
  const slots = typeof resolveActiveDuoSlots === "function" ? resolveActiveDuoSlots() : null;
  if (user === "facu") return slots?.primary?.label || "Facu";
  if (user === "alma") return slots?.secondary?.label || "Alma";
  return String(user || "");
}

function showTimer(user, exerciseName, seconds, options = {}) {
  const isStopwatch = options.isStopwatch || false;
  const isBackgroundOnly = user === "session" || options.backgroundOnly || false;
  
  // 1. Set State for this user
  timerState[user] = {
    endTime: isStopwatch ? null : Date.now() + seconds * 1000,
    startTime: isStopwatch ? (options.startTime || Date.now()) : null,
    totalSeconds: seconds,
    currentSeconds: isStopwatch ? 0 : seconds,
    exerciseName: exerciseName,
    minimized: isBackgroundOnly,
    active: true,
    isStopwatch: isStopwatch
  };

  // 2. Logic to determine display
  // Background-only timers (like the workout session stopwatch) should never hijack
  // the rest timer modal or minimize an active rest timer.
  if (!isBackgroundOnly) {
    if (activeFullModalUser && activeFullModalUser !== user) {
      // Minimize the currently active user
      timerState[activeFullModalUser].minimized = true;
    }

    activeFullModalUser = user;
    timerState[user].minimized = false;
  }

  // Manage Scroll Lock
  updateBodyScrollLock();

  // 3. Render and Start
  renderTimerUI();
  startGlobalTimerIfNeeded();

  // Audio & Lock
  requestWakeLock();
  enableBackgroundMode(exerciseName, seconds, user);

  // Native Live Activity for Dynamic Island (Capacitor iOS only)
  const LiveActivity = getLiveActivityPlugin();
  if (LiveActivity) {
    LiveActivity.startRestTimer({
      exerciseName: exerciseName,
      userName: resolveTimerUserLabel(user),
      seconds: seconds,
      isStopwatch: isStopwatch,
      startTime: timerState[user].startTime ? timerState[user].startTime : -1
    }).then(result => {
      if (!result || !result.success) {
        console.error("[LA] Error: ", result?.message || "unknown");
      } else {
        console.log("[LA] OK! id=", result.id);
      }
    }).catch(e => {
      console.error("[LA] Exception (startRestTimer):", e);
    });
  }
}

function startGlobalTimerIfNeeded() {
  if (globalTimerInterval) return;

  globalTimerInterval = setInterval(() => {
    const now = Date.now();
    let anyoneActive = false;

    ["facu", "alma", "session"].forEach((user) => {
      const state = timerState[user];
      if (!state || !state.active) return;
      anyoneActive = true;

      if (state.isStopwatch) {
          const diff = now - state.startTime;
          state.currentSeconds = Math.floor(diff / 1000);
          state.totalSeconds = state.currentSeconds; // Update total for progress bars (though hidden)
      } else {
          const diff = state.endTime - now;
          state.currentSeconds = Math.ceil(diff / 1000);

          if (state.currentSeconds <= 0) {
            state.currentSeconds = 0;
            // Timer Finished Logic
            handleTimerComplete(user);
          }
      }
    });

    if (!anyoneActive) {
      clearInterval(globalTimerInterval);
      globalTimerInterval = null;
      document.title = "VIGOR // GYM";
      releaseWakeLock();
      disableBackgroundMode();
    } else {
      updateTimerDisplay();

      const mainUser = activeFullModalUser || (timerState.facu.active ? "facu" : (timerState.alma.active ? "alma" : "session"));
      const state = timerState[mainUser];

      if (state && state.active) {
        const displaySecs = Math.max(0, state.currentSeconds);
        const hrs = Math.floor(displaySecs / 3600);
        const mins = Math.floor((displaySecs % 3600) / 60);
        const secs = displaySecs % 60;
        
        let timeStr = "";
        if (hrs > 0) {
            timeStr = `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
        } else {
            timeStr = `${mins}:${secs.toString().padStart(2, "0")}`;
        }
        
        const userName = resolveTimerUserLabel(mainUser);

        // Update document tab title
        document.title = `${timeStr} | ${state.exerciseName} - VIGOR`;

        // Update Lock Screen & Dynamic Island Media Player
        if ("mediaSession" in navigator && state.lastMediaUpdate !== displaySecs) {
          state.lastMediaUpdate = displaySecs;
          try {
            navigator.mediaSession.metadata.title = `${timeStr} - ${state.exerciseName} (${userName})`;
            navigator.mediaSession.metadata.artist = `Descanso: ${timeStr} restantes // VIGOR`;
            navigator.mediaSession.setPositionState({
              duration: state.totalSeconds,
              playbackRate: 1,
              position: Math.max(0, state.totalSeconds - displaySecs),
            });
          } catch (e) {}
        }
      }
    }
  }, 200);
}

function handleTimerComplete(user) {
  try {
    const state = timerState[user];
  state.active = false;

  // Sound
  playTimerEnd();

  // End Native iOS Live Activity
  const timerLabel = resolveTimerUserLabel(user);
  const LiveActivity = getLiveActivityPlugin();
  if (LiveActivity) {
    LiveActivity.endRestTimer({ userName: timerLabel }).catch(() => {});
  }

  document.title = `¡TIEMPO! - ${state.exerciseName} (${timerLabel})`;

  // Notifications
  if ("Notification" in window && Notification.permission === "granted") {
    const title = "¡Tiempo Terminado!";
    const options = {
      body: `Descanso finalizado para ${state.exerciseName} (${timerLabel})`,
      icon: "favicon.svg",
      vibrate: [200, 100, 200, 100, 200],
      tag: `timer-end-${user}`,
      renotify: true,
    };

    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then((reg) =>
        reg.showNotification(title, options),
      );
    } else {
      new Notification(title, options);
    }
  }

  // Auto-hide UI after delay
  setTimeout(() => {
    hideTimer(user);
  }, 1500);

  // Force UI update immediately to show 0:00
  renderTimerUI();
  } catch(err) {
    alert("CRITICAL ERROR in handleTimerComplete: " + err.message);
  }
}

function handleNotifications() {
  // Simple logic: If in backgound, update notification for the user with LEAST time remaining?
  // Or just update the one that is Full Screen (most relevant).
  if (
    document.visibilityState === "hidden" &&
    "Notification" in window && Notification.permission === "granted"
  ) {
    // Find the most urgent timer
    let urgentUser = null;
    let minTime = Infinity;

    ["facu", "alma"].forEach((user) => {
      if (
        timerState[user].active &&
        timerState[user].currentSeconds < minTime
      ) {
        minTime = timerState[user].currentSeconds;
        urgentUser = user;
      }
    });

    if (urgentUser) {
      const state = timerState[urgentUser];
      if (state.currentSeconds !== lastNotificationSeconds) {
        lastNotificationSeconds = state.currentSeconds;
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.ready.then((reg) => {
            const mins = Math.floor(state.currentSeconds / 60);
            const secs = state.currentSeconds % 60;
            reg.showNotification(
              `Descansando (${resolveTimerUserLabel(urgentUser)}): ${mins}:${secs.toString().padStart(2, "0")}`,
              {
                body: state.exerciseName,
                icon: "favicon.svg",
                tag: "timer-progress",
                silent: true,
                renotify: false,
                visibility: "public",
              },
            );
          });
        }
      }
    }
  }
}

function renderTimerUI() {
  const modal = document.getElementById("timer-modal");
  const fullContainer = document.getElementById("timer-full");
  const miniContainer = document.getElementById("mini-timers-container");

  // Clear Mini Container
  miniContainer.innerHTML = "";

  // Check if any visible rest timer is active (session stopwatch has its own panel)
  const anyActive = timerState.facu.active || timerState.alma.active;

  if (!anyActive) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    return;
  }

  // Show Modal Wrapper
  modal.classList.remove("hidden");
  modal.classList.add("flex");

  // Render Full Modal?
  if (
    activeFullModalUser &&
    timerState[activeFullModalUser].active &&
    !timerState[activeFullModalUser].minimized
  ) {
    // Show Full Modal
    fullContainer.classList.remove("hidden");
    modal.classList.add("bg-black/80", "backdrop-blur-sm");
    modal.classList.remove("bg-transparent", "pointer-events-none");

    // SETUP FULL MODAL CONTENT
    const user = activeFullModalUser;
    const state = timerState[user];

    // Colors based on user
    const colorClass = user === "facu" ? "text-blue-400" : "text-pink-400";
    const borderClass = user === "facu" ? "border-blue-500" : "border-pink-500";

    // Update static elements of modal if needed (titles, colors)
    // We'll update dynamic values in updateTimerDisplay
    document.getElementById("timer-exercise-name").textContent =
      `${state.exerciseName} (${resolveTimerUserLabel(user)})`;

    // Just ensure the container looks right for the user?
    // Optionally trigger a color update or just keep it emerald/neutral.
    // Let's keep existing emerald theme BUT maybe adding a user badge?
  } else {
    // No one in Full Screen (all minimized)
    fullContainer.classList.add("hidden");
    modal.classList.remove("bg-black/80", "backdrop-blur-sm");
    modal.classList.add("bg-transparent", "pointer-events-none");
  }

  // Render Bubbles (for rest timers that are minimized or NOT the active full screen)
  ["facu", "alma"].forEach((user) => {
    const state = timerState[user];
    if (state.active && (state.minimized || user !== activeFullModalUser)) {
      // Render Bubble
      const bubble = createMiniTimerBubble(user, state);
      miniContainer.appendChild(bubble);
    }
  });

  safeCreateIcons();
}

function createMiniTimerBubble(user, state) {
  const div = document.createElement("div");
  const textColor = user === "facu" ? "text-sky-400" : "text-pink-400";
  const ringColor = user === "facu" ? "text-sky-500" : "text-pink-500";

  // Vigor Aesthetic for minimized bubble: solid #09090b bg, subtle border, rounded-[24px]
  div.className = `bg-slate-950 border border-slate-800 rounded-[24px] p-3 pr-5 shadow-2xl cursor-pointer hover:scale-105 hover:bg-slate-900 transition-all duration-200 pointer-events-auto flex items-center gap-3`;
  div.onclick = () => expandTimer(user);

  const hrs = Math.floor(state.currentSeconds / 3600);
  const mins = Math.floor((state.currentSeconds % 3600) / 60);
  const secs = state.currentSeconds % 60;
  let timeStr = "";
  if (hrs > 0) {
      timeStr = `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  } else {
      timeStr = `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  const userInitial = escapeHTML((resolveTimerUserLabel(user) || (user === "facu" ? "F" : "A")).charAt(0).toUpperCase());

  div.innerHTML = `
        <div class="relative w-11 h-11 flex-shrink-0">
             <svg class="w-11 h-11 transform -rotate-90 drop-shadow-md ${state.isStopwatch ? 'hidden' : ''}">
                <circle cx="22" cy="22" r="18" stroke="#27272a" stroke-width="4" fill="none" />
                <circle id="mini-ring-${user}" cx="22" cy="22" r="18" stroke="currentColor" stroke-width="4"
                    fill="none" stroke-linecap="round" stroke-dasharray="113.1" stroke-dashoffset="0"
                    class="${ringColor} transition-all duration-1000 ease-linear drop-shadow-[0_0_8px_rgba(currentColor,0.5)]" />
            </svg>
             <div class="absolute inset-0 flex items-center justify-center">
                 ${state.isStopwatch ? `<i data-lucide="timer" class="w-5 h-5 text-emerald-500"></i>` : `<span class="text-[12px] font-black uppercase text-slate-300">${userInitial}</span>`}
             </div>
        </div>
        <div class="text-left flex flex-col justify-center">
            <div id="mini-display-${user}" class="text-2xl font-mono font-black text-white tabular-nums leading-none tracking-tight">${timeStr}</div>
            <p class="text-[10px] text-slate-400 max-w-[100px] truncate font-bold uppercase mt-1">${escapeHTML(state.exerciseName)}</p>
        </div>
    `;
  return div;
}
function updateTimerDisplay() {
  if (
    activeFullModalUser &&
    timerState[activeFullModalUser].active &&
    !timerState[activeFullModalUser].minimized
  ) {
    const user = activeFullModalUser;
    const state = timerState[user];

    const display = document.getElementById("timer-display");
    const ring = document.getElementById("timer-ring");
    const secondsLeft = document.getElementById("timer-seconds-left");

    const displaySeconds = Math.max(0, state.currentSeconds);
    const hrs = Math.floor(displaySeconds / 3600);
    const mins = Math.floor((displaySeconds % 3600) / 60);
    const secs = displaySeconds % 60;
    
    let timeStr = "";
    if (hrs > 0) {
        timeStr = `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    } else {
        timeStr = `${mins}:${secs.toString().padStart(2, "0")}`;
    }

    // Optimization: Don't touch DOM if text matches
    if (display.textContent !== timeStr) {
      display.textContent = timeStr;
      secondsLeft.textContent = displaySeconds;

      if (state.isStopwatch) {
          // Hide ring for stopwatches
          if (ring) ring.parentElement.classList.add('hidden');
      } else {
          if (ring) ring.parentElement.classList.remove('hidden');
          const circumference = 364.42;
          const progress = Math.max(0, displaySeconds / state.totalSeconds);
          if (ring) ring.style.strokeDashoffset = circumference * (1 - progress);
      }
    }

    // Low time warning colors
    const timerIcon = document.querySelector("#timer-full .lucide-timer");
    const addBtn = document.getElementById("timer-add-btn");
    const modal = document.getElementById("timer-full");
    const bgFlash = document.getElementById("timer-bg-flash");

    // Check if we are already in the correct state to avoid thrashing classList
    const isWarning = displaySeconds <= 10;
    const currentIsWarning = ring.dataset.state === "warning";

    if (isWarning && !currentIsWarning) {
      // ENTER WARNING STATE
      ring.dataset.state = "warning";
      ring.style.stroke = "#ff0055"; // accent-alma
      display.className =
        "text-[8rem] leading-none font-mono font-black mb-4 tabular-nums timer-text-anim drop-shadow-[4px_4px_0_rgba(0,0,0,1)] timer-warning-text animate-brutal-pulse";

      if (modal) {
        modal.classList.remove("border-[var(--border-strong)]");
        modal.classList.add("border-[#ff0055]");
      }
      if (bgFlash) {
        bgFlash.classList.add("animate-flash-bg");
      }
      if (timerIcon) {
        timerIcon.classList.remove("text-[var(--text-main)]", "animate-float");
        timerIcon.classList.add("text-[#ff0055]", "animate-brutal-pulse");
      }
      if (addBtn) {
        addBtn.classList.remove("bg-[var(--accent-vigor)]");
        addBtn.classList.add("bg-[#ff0055]", "text-white");
      }
    } else if (!isWarning && currentIsWarning) {
      // EXIT WARNING STATE
      ring.dataset.state = "normal";
      ring.style.stroke = "var(--accent-vigor)";
      display.className =
        "text-[8rem] leading-none font-mono font-black text-[var(--accent-vigor)] mb-4 tabular-nums timer-text-anim drop-shadow-[4px_4px_0_rgba(0,0,0,1)]";

      if (modal) {
        modal.classList.add("border-[var(--border-strong)]");
        modal.classList.remove("border-[#ff0055]");
      }
      if (bgFlash) {
        bgFlash.classList.remove("animate-flash-bg");
      }
      if (timerIcon) {
        timerIcon.classList.add("text-[var(--text-main)]", "animate-float");
        timerIcon.classList.remove("text-[#ff0055]", "animate-brutal-pulse");
      }
      if (addBtn) {
        addBtn.classList.add("bg-[var(--accent-vigor)]");
        addBtn.classList.remove("bg-[#ff0055]", "text-white");
      }
    } else if (!currentIsWarning && !isWarning) {
      // Ensure default state if no state set (first run)
      if (!ring.dataset.state) {
        ring.dataset.state = "normal";
      }
    }
  }

  // Update Minis
  ["facu", "alma", "session"].forEach((user) => {
    const displayMini = document.getElementById(`mini-display-${user}`);
    const ringMini = document.getElementById(`mini-ring-${user}`);
    const container = displayMini?.closest("div.bg-slate-900"); // Get the bubble container

    // Live update session control panel stopwatch
    const sessionStopwatchEl = document.getElementById("session-stopwatch");
    if (sessionStopwatchEl && typeof getWorkoutSessionDuration === "function") {
      sessionStopwatchEl.textContent = getWorkoutSessionDuration();
    }

    if (displayMini && ringMini && timerState[user].active) {
      const state = timerState[user];
      const displaySeconds = Math.max(0, state.currentSeconds);
      const mins = Math.floor(displaySeconds / 60);
      const secs = displaySeconds % 60;
      displayMini.textContent = `${mins}:${secs.toString().padStart(2, "0")}`;

      const progress = Math.max(0, displaySeconds / state.totalSeconds);
      const circumference = 100.53;
      ringMini.style.strokeDashoffset = circumference * (1 - progress);

      // Color logic for mini
      if (displaySeconds <= 10) {
        ringMini.style.stroke = "#ef4444";
        displayMini.classList.remove("text-blue-400", "text-pink-400");
        displayMini.classList.add("text-red-400");
        if (container) {
          container.classList.add("border-red-500", "shadow-red-500/30");
          container.classList.remove(
            "border-blue-500",
            "shadow-blue-500/30",
            "border-pink-500",
            "shadow-pink-500/30",
          );
        }
      } else {
        // Restore default colors
        let defaultColor = "blue";
        let strokeColor = "#60a5fa";
        if (user === "alma") {
            defaultColor = "pink";
            strokeColor = "#f472b6";
        } else if (user === "session") {
            defaultColor = "green";
            strokeColor = "#4ade80";
        }
        ringMini.style.stroke = strokeColor;
        // Re-add correct text color
        displayMini.classList.remove("text-red-400");
        displayMini.classList.add(`text-${defaultColor}-400`);

        if (container) {
          container.classList.remove("border-red-500", "shadow-red-500/30");
          container.classList.add(
            `border-${defaultColor}-500`,
            `shadow-${defaultColor}-500/30`,
          );
        }
      }
    }
  });
}

function hideTimer(user) {
  const LiveActivity = getLiveActivityPlugin();
  if (LiveActivity) {
    LiveActivity.endRestTimer({ userName: user === "facu" ? "Facu" : (user === "session" ? "Session" : "Alma"), dismissImmediately: true }).catch(e => console.error("[LA] Error (endRestTimer):", e));
  }

  if (user) {
    // Hide specific user
    timerState[user].active = false;

    // Logic: If the user being hidden was the Active Full Screen one...
    if (activeFullModalUser === user) {
      // If there are other active users, we could expand one.
      // For simplicity, we just clear the full screen if the active one is hidden.
      const others = ["facu", "alma"].filter(u => u !== user);
      const nextUser = others.find(u => timerState[u].active && !timerState[u].minimized);

      if (nextUser) {
        expandTimer(nextUser);
      } else {
        // Others are minimized or inactive
        // We do NOT expand them automatically. We just clear the full screen slot.
        activeFullModalUser = null;
      }
    }
  } else {
    // Force Hide ALL (e.g. skip button if we want it to close current)
    if (activeFullModalUser) {
      hideTimer(activeFullModalUser);
      return;
    }
  }

  // Manage Scroll Lock
  updateBodyScrollLock();

  renderTimerUI();
}

// --- TIMER MINIMIZE/EXPAND FUNCTIONS ---
function minimizeTimer() {
  if (activeFullModalUser) {
    timerState[activeFullModalUser].minimized = true;
    updateBodyScrollLock();
    renderTimerUI();
  }
}

function expandTimer(user) {
  if (timerState[user].active) {
    activeFullModalUser = user;
    timerState[user].minimized = false;
    updateBodyScrollLock();
    renderTimerUI();
  }
}

// --- CUSTOM MODAL FUNCTIONS ---
let confirmCallback = null;

function showConfirmModal(title, message, callback) {
  const modal = document.getElementById("confirm-modal");
  document.getElementById("confirm-title").textContent = title;
  document.getElementById("confirm-message").textContent = message;

  confirmCallback = callback;

  modal.classList.remove("hidden");
  // Small timeout for animation
  setTimeout(() => {
    modal.classList.remove("opacity-0", "scale-95");
    modal.classList.add("opacity-100", "scale-100");
  }, 10);
}

function hideConfirmModal() {
  const modal = document.getElementById("confirm-modal");
  modal.classList.add("opacity-0", "scale-95");
  modal.classList.remove("opacity-100", "scale-100");

  setTimeout(() => {
    modal.classList.add("hidden");
    confirmCallback = null;
  }, 300);
}

// --- AUDIO UNLOCKER ---
let audioCtx = null;

function unlockAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

// Attach unlock to all interactive elements if possible, or just global click once
document.addEventListener("click", unlockAudio, { once: true });
document.addEventListener("touchstart", unlockAudio, { once: true });

function playTimerEnd() {
  // Vibrate if supported
  if (navigator.vibrate) {
    navigator.vibrate([200, 100, 200, 100, 200]);
  }
  // Play beep sound
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.frequency.value = 880;
    oscillator.type = "sine";
    gainNode.gain.value = 0.5; // Slightly louder
    oscillator.start();
    setTimeout(() => oscillator.stop(), 500); // Longer beep
  } catch (e) {
    console.error("Audio play error", e);
  }
}

// Timer event listeners
// Timer event listeners
document
  .getElementById("confirm-cancel-btn")
  .addEventListener("click", hideConfirmModal);
document.getElementById("confirm-ok-btn").addEventListener("click", () => {
  if (confirmCallback) confirmCallback();
  hideConfirmModal();
});
document
  .getElementById("timer-skip-btn")
  .addEventListener("click", () => hideTimer(activeFullModalUser));
document.getElementById("timer-add-btn").addEventListener("click", () => {
  if (activeFullModalUser && timerState[activeFullModalUser].active) {
    const user = activeFullModalUser;
    const state = timerState[user];

    state.endTime += 30000; // Add 30 seconds
    state.totalSeconds += 30;

    // Force immediate update
    const diff = state.endTime - Date.now();
    state.currentSeconds = Math.ceil(diff / 1000);
    updateTimerDisplay();
  }
});

// Timer minimize/expand event listeners
document
  .getElementById("timer-minimize-btn")
  .addEventListener("click", minimizeTimer);

// --- GAMIFICATION V2 (LOGROS) ---
const achievementsConfig = [
  // --- TIER 1: COMÚN (Fácil / Inicio) ---
  {
    id: "first_workout",
    title: "Primer Paso",
    icon: "footprints",
    desc: "Completa tu primer entrenamiento",
    tier: "Común",
    condition: (u) => gamification[u].points > 0,
  },
  {
    id: "hydrated",
    title: "Hidratado",
    icon: "droplets",
    desc: "Alcanza tu meta diaria de agua",
    tier: "Común",
    condition: (u) => waterState[u] >= (waterState[u + "Goal"] || 2000),
  },
  {
    id: "streak_3",
    title: "Constancia",
    icon: "flame",
    desc: "Racha de 3 días",
    tier: "Común",
    condition: (u) => calculateUserStreak(u) >= 3,
  },
  {
    id: "active_5",
    title: "Iniciado",
    icon: "play",
    desc: "Completa 5 entrenamientos",
    tier: "Común",
    condition: (u) => getTotalWorkouts(u) >= 5,
  },
  {
    id: "active_10",
    title: "Aprendiz",
    icon: "activity",
    desc: "Completa 10 entrenamientos",
    tier: "Común",
    condition: (u) => getTotalWorkouts(u) >= 10,
  },
  {
    id: "duo_workout",
    title: "Compañeros",
    icon: "users",
    desc: "Entrena con tu pareja por primera vez",
    tier: "Común",
    condition: (u) => getDuoWorkouts() >= 1,
  },
  {
    id: "hydrated_3_days",
    title: "Agua x3",
    icon: "droplet",
    desc: "Cumple meta de agua 3 días seguidos",
    tier: "Común",
    condition: (u) => getHydrationStreak(u) >= 3,
  },
  {
    id: "first_points_50",
    title: "Primeros Puntos",
    icon: "coins",
    desc: "Acumula 50 puntos",
    tier: "Común",
    condition: (u) => gamification[u].points >= 50,
  },
  // --- NEW COMMON ACHIEVEMENTS ---
  {
    id: "streak_2",
    title: "El Dúo",
    icon: "flame",
    desc: "Racha de 2 días seguidos",
    tier: "Común",
    condition: (u) => calculateUserStreak(u) >= 2,
  },
  {
    id: "points_100",
    title: "Centenario",
    icon: "piggy-bank",
    desc: "Acumula 100 puntos",
    tier: "Común",
    condition: (u) => gamification[u].points >= 100,
  },
  {
    id: "active_2",
    title: "Calentando",
    icon: "play",
    desc: "Completa 2 entrenamientos",
    tier: "Común",
    condition: (u) => getTotalWorkouts(u) >= 2,
  },
  {
    id: "active_8",
    title: "En Marcha",
    icon: "fast-forward",
    desc: "Completa 8 entrenamientos",
    tier: "Común",
    condition: (u) => getTotalWorkouts(u) >= 8,
  },
  {
    id: "duo_3",
    title: "Trio Dinámico",
    icon: "users",
    desc: "Entrena 3 veces con tu pareja",
    tier: "Común",
    condition: (u) => getDuoWorkouts() >= 3,
  },
  {
    id: "duo_5",
    title: "Equipo",
    icon: "users",
    desc: "Entrena 5 veces con tu pareja",
    tier: "Común",
    condition: (u) => getDuoWorkouts() >= 5,
  },
  {
    id: "volume_1k",
    title: "Kilo a Kilo",
    icon: "dumbbell",
    desc: "Levanta 1,000kg en total (histórico)",
    tier: "Común",
    condition: (u) => getTotalLiftedVolume(u) >= 1000,
  },
  {
    id: "volume_3k",
    title: "Tres Mil",
    icon: "dumbbell",
    desc: "Levanta 3,000kg en total (histórico)",
    tier: "Común",
    condition: (u) => getTotalLiftedVolume(u) >= 3000,
  },
  {
    id: "volume_day_1k",
    title: "Tonelada Diaria",
    icon: "weight",
    desc: "Levanta 1,000kg en un solo día",
    tier: "Común",
    condition: (u) => getDailyVolume(u) >= 1000,
  },
  {
    id: "volume_day_2k",
    title: "Fuerza Diaria",
    icon: "weight",
    desc: "Levanta 2,000kg en un solo día",
    tier: "Común",
    condition: (u) => getDailyVolume(u) >= 2000,
  },
  {
    id: "monday_motivation",
    title: "Odio los Lunes",
    icon: "calendar-check",
    desc: "Entrena un Lunes",
    tier: "Común",
    condition: (u) =>
      new Date().getDay() === 1 &&
      trainingHistory[getDateKey(new Date())] &&
      trainingHistory[getDateKey(new Date())][u],
  },
  {
    id: "hump_day",
    title: "Ombligo",
    icon: "calendar",
    desc: "Entrena un Miércoles",
    tier: "Común",
    condition: (u) =>
      new Date().getDay() === 3 &&
      trainingHistory[getDateKey(new Date())] &&
      trainingHistory[getDateKey(new Date())][u],
  },
  {
    id: "weekend_warrior_easy",
    title: "Finde Activo",
    icon: "sun",
    desc: "Entrena un Sábado o Domingo",
    tier: "Común",
    condition: (u) =>
      (new Date().getDay() === 6 || new Date().getDay() === 0) &&
      trainingHistory[getDateKey(new Date())] &&
      trainingHistory[getDateKey(new Date())][u],
  },
  {
    id: "early_bird_easy",
    title: "Mañanero",
    icon: "sunrise",
    desc: "Entrena antes de las 11 AM",
    tier: "Común",
    condition: (u) =>
      new Date().getHours() < 11 &&
      trainingHistory[getDateKey(new Date())] &&
      trainingHistory[getDateKey(new Date())][u],
  },
  {
    id: "night_owl",
    title: "Búho",
    icon: "moon",
    desc: "Entrena después de las 20:00",
    tier: "Común",
    condition: (u) =>
      new Date().getHours() >= 20 &&
      trainingHistory[getDateKey(new Date())] &&
      trainingHistory[getDateKey(new Date())][u],
  },
  {
    id: "water_500",
    title: "Sediento",
    icon: "glass-water",
    desc: "Registra 500ml de agua",
    tier: "Común",
    condition: (u) => (waterState[u] || 0) >= 500,
  },
  {
    id: "water_1000",
    title: "Litro",
    icon: "glass-water",
    desc: "Registra 1 Litro de agua",
    tier: "Común",
    condition: (u) => (waterState[u] || 0) >= 1000,
  },
  {
    id: "water_streak_2",
    title: "Hidratado x2",
    icon: "droplet",
    desc: "Meta de agua 2 días seguidos",
    tier: "Común",
    condition: (u) => getHydrationStreak(u) >= 2,
  },
  {
    id: "first_freeze",
    title: "Protegido",
    icon: "shield",
    desc: "Ten al menos 1 protector de racha",
    tier: "Común",
    condition: (u) => gamification[u].freezes >= 1,
  },
  {
    id: "perfect_week_start",
    title: "Buen Inicio",
    icon: "calendar-check-2",
    desc: "Completa el Lunes y Martes seguidos",
    tier: "Común",
    condition: (u) => {
      const today = new Date();
      const yest = new Date();
      yest.setDate(today.getDate() - 1);
      const k1 = getDateKey(today);
      const k2 = getDateKey(yest);
      return (
        today.getDay() === 2 &&
        trainingHistory[k1] &&
        trainingHistory[k1][u] &&
        trainingHistory[k2] &&
        trainingHistory[k2][u]
      );
    },
  },

  // --- TIER 2: RARO (Intermedio) ---
  {
    id: "streak_7",
    title: "Imparable",
    icon: "zap",
    desc: "Racha de 7 días",
    tier: "Raro",
    condition: (u) => calculateUserStreak(u) >= 7,
  },
  {
    id: "streak_14",
    title: "Quincena",
    icon: "calendar",
    desc: "Racha de 14 días",
    tier: "Raro",
    condition: (u) => calculateUserStreak(u) >= 14,
  },
  {
    id: "volume_10k",
    title: "Levantador",
    icon: "dumbbell",
    desc: "Levanta 10,000kg en total",
    tier: "Raro",
    condition: (u) => getTotalLiftedVolume(u) >= 10000,
  },
  {
    id: "volume_25k",
    title: "Máquina",
    icon: "cog",
    desc: "Levanta 25,000kg en total",
    tier: "Raro",
    condition: (u) => getTotalLiftedVolume(u) >= 25000,
  },
  {
    id: "weekend_warrior",
    title: "Finde Warrior",
    icon: "calendar-check",
    desc: "Entrena un Sábado o Domingo",
    tier: "Raro",
    condition: (u) => {
      const d = new Date().getDay();
      return (
        (d === 0 || d === 6) &&
        trainingHistory[getDateKey(new Date())] &&
        trainingHistory[getDateKey(new Date())][u]
      );
    },
  },
  {
    id: "active_25",
    title: "Regular",
    icon: "repeat",
    desc: "Completa 25 entrenamientos",
    tier: "Raro",
    condition: (u) => getTotalWorkouts(u) >= 25,
  },
  {
    id: "active_50",
    title: "Veterano",
    icon: "medal",
    desc: "Completa 50 entrenamientos",
    tier: "Raro",
    condition: (u) => getTotalWorkouts(u) >= 50,
  },
  {
    id: "early_bird",
    title: "Madrugador",
    icon: "sunrise",
    desc: "Entrena antes de las 9 AM",
    tier: "Raro",
    condition: (u) => {
      const h = new Date().getHours();
      return (
        h < 9 &&
        trainingHistory[getDateKey(new Date())] &&
        trainingHistory[getDateKey(new Date())][u]
      );
    },
  },
  {
    id: "night_owl",
    title: "Noctámbulo",
    icon: "moon",
    desc: "Entrena después de las 9 PM",
    tier: "Raro",
    condition: (u) => {
      const h = new Date().getHours();
      return (
        h >= 21 &&
        trainingHistory[getDateKey(new Date())] &&
        trainingHistory[getDateKey(new Date())][u]
      );
    },
  },
  {
    id: "duo_10",
    title: "Dúo Dinámico",
    icon: "heart-handshake",
    desc: "Entrena 10 veces con tu pareja",
    tier: "Raro",
    condition: (u) => getDuoWorkouts() >= 10,
  },
  {
    id: "hydrated_7_days",
    title: "Fuente Natural",
    icon: "glass-water",
    desc: "Cumple meta de agua 7 días seguidos",
    tier: "Raro",
    condition: (u) => getHydrationStreak(u) >= 7,
  },
  {
    id: "volume_single_day_5k",
    title: "Día Pesado",
    icon: "arrow-up-circle",
    desc: "Levanta 5,000kg en un solo día",
    tier: "Raro",
    condition: (u) => getDailyVolume(u) >= 5000,
  },
  {
    id: "points_200",
    title: "Coleccionista",
    icon: "piggy-bank",
    desc: "Acumula 200 puntos",
    tier: "Raro",
    condition: (u) => gamification[u].points >= 200,
  },

  // --- NEW RARE ACHIEVEMENTS ---
  {
    id: "streak_10",
    title: "Decatleta",
    icon: "medal",
    desc: "Racha de 10 días seguidos",
    tier: "Raro",
    condition: (u) => calculateUserStreak(u) >= 10,
  },
  {
    id: "active_15",
    title: "Iniciado Pro",
    icon: "star",
    desc: "Completa 15 entrenamientos",
    tier: "Raro",
    condition: (u) => getTotalWorkouts(u) >= 15,
  },
  {
    id: "active_30",
    title: "Hábito Mensual",
    icon: "calendar-days",
    desc: "Completa 30 entrenamientos",
    tier: "Raro",
    condition: (u) => getTotalWorkouts(u) >= 30,
  },
  {
    id: "duo_15",
    title: "Pareja Fitness",
    icon: "heart-handshake",
    desc: "Entrena 15 veces con tu pareja",
    tier: "Raro",
    condition: (u) => getDuoWorkouts() >= 15,
  },
  {
    id: "volume_15k",
    title: "Peso Medio",
    icon: "dumbbell",
    desc: "Levanta 15,000kg en total",
    tier: "Raro",
    condition: (u) => getTotalLiftedVolume(u) >= 15000,
  },
  {
    id: "volume_day_3k",
    title: "Día de Furia",
    icon: "biceps-flexed",
    desc: "Levanta 3,000kg en un solo día",
    tier: "Raro",
    condition: (u) => getDailyVolume(u) >= 3000,
  },
  {
    id: "points_300",
    title: "Ahorrador Pro",
    icon: "wallet",
    desc: "Acumula 300 puntos",
    tier: "Raro",
    condition: (u) => gamification[u].points >= 300,
  },
  {
    id: "four_days_week",
    title: "Intenso",
    icon: "zap",
    desc: "Entrena 4 veces en los últimos 7 días",
    tier: "Raro",
    condition: (u) => {
      let count = 0;
      for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const k = getDateKey(d);
        if (trainingHistory[k] && trainingHistory[k][u]) count++;
      }
      return count >= 4;
    },
  },
  {
    id: "night_owl_hard",
    title: "Turno Noche",
    icon: "moon-star",
    desc: "Entrena después de las 22:00",
    tier: "Raro",
    condition: (u) =>
      new Date().getHours() >= 22 &&
      trainingHistory[getDateKey(new Date())] &&
      trainingHistory[getDateKey(new Date())][u],
  },
  {
    id: "water_streak_5",
    title: "Oasis",
    icon: "droplets",
    desc: "Meta de agua 5 días seguidos",
    tier: "Raro",
    condition: (u) => getHydrationStreak(u) >= 5,
  },

  // --- TIER 3: ÉPICO (Difícil) ---
  {
    id: "streak_21",
    title: "Hábito Forjado",
    icon: "hammer",
    desc: "Racha de 21 días (se forma un hábito)",
    tier: "Épico",
    condition: (u) => calculateUserStreak(u) >= 21,
  },
  {
    id: "streak_30",
    title: "Leyenda",
    icon: "crown",
    desc: "Racha de 30 días",
    tier: "Épico",
    condition: (u) => calculateUserStreak(u) >= 30,
  },
  {
    id: "volume_50k",
    title: "Hércules",
    icon: "biceps-flexed",
    desc: "Levanta 50,000kg en total",
    tier: "Épico",
    condition: (u) => getTotalLiftedVolume(u) >= 50000,
  },
  {
    id: "volume_75k",
    title: "Coloso",
    icon: "mountain",
    desc: "Levanta 75,000kg en total",
    tier: "Épico",
    condition: (u) => getTotalLiftedVolume(u) >= 75000,
  },
  {
    id: "hydrated_master",
    title: "Poseidón",
    icon: "waves",
    desc: "Bebe 4 litros en un día",
    tier: "Épico",
    condition: (u) => waterState[u] >= 4000,
  },
  {
    id: "active_75",
    title: "Atleta",
    icon: "user-check",
    desc: "Completa 75 entrenamientos",
    tier: "Épico",
    condition: (u) => getTotalWorkouts(u) >= 75,
  },
  {
    id: "active_100",
    title: "Centurión",
    icon: "shield-check",
    desc: "Completa 100 entrenamientos",
    tier: "Épico",
    condition: (u) => getTotalWorkouts(u) >= 100,
  },
  {
    id: "duo_25",
    title: "Alma Gemela",
    icon: "heart",
    desc: "Entrena 25 veces con tu pareja",
    tier: "Épico",
    condition: (u) => getDuoWorkouts() >= 25,
  },
  {
    id: "hydrated_14_days",
    title: "Océano",
    icon: "anchor",
    desc: "Cumple meta de agua 14 días seguidos",
    tier: "Épico",
    condition: (u) => getHydrationStreak(u) >= 14,
  },
  {
    id: "volume_single_day_8k",
    title: "Bestia",
    icon: "skull",
    desc: "Levanta 8,000kg en un solo día",
    tier: "Épico",
    condition: (u) => getDailyVolume(u) >= 8000,
  },
  {
    id: "points_500",
    title: "Banquero",
    icon: "landmark",
    desc: "Acumula 500 puntos",
    tier: "Épico",
    condition: (u) => gamification[u].points >= 500,
  },

  // --- TIER 4: LEGENDARIO (Muy Difícil) ---
  {
    id: "streak_60",
    title: "Dios del Gym",
    icon: "award",
    desc: "Racha de 60 días",
    tier: "Legendario",
    condition: (u) => calculateUserStreak(u) >= 60,
  },
  {
    id: "streak_90",
    title: "Imbatible",
    icon: "shield",
    desc: "Racha de 90 días",
    tier: "Legendario",
    condition: (u) => calculateUserStreak(u) >= 90,
  },
  {
    id: "streak_180",
    title: "Semidiós",
    icon: "star",
    desc: "Racha de 180 días (6 meses)",
    tier: "Legendario",
    condition: (u) => calculateUserStreak(u) >= 180,
  },
  {
    id: "volume_100k",
    title: "Titán",
    icon: "weight",
    desc: "Levanta 100,000kg en total",
    tier: "Legendario",
    condition: (u) => getTotalLiftedVolume(u) >= 100000,
  },
  {
    id: "volume_200k",
    title: "Atlas",
    icon: "globe",
    desc: "Levanta 200,000kg en total",
    tier: "Legendario",
    condition: (u) => getTotalLiftedVolume(u) >= 200000,
  },
  {
    id: "active_200",
    title: "Espartano",
    icon: "swords",
    desc: "Completa 200 entrenamientos",
    tier: "Legendario",
    condition: (u) => getTotalWorkouts(u) >= 200,
  },
  {
    id: "year_warrior",
    title: "Inmortal",
    icon: "infinity",
    desc: "Entrena durante un año entero",
    tier: "Legendario",
    condition: (u) => getTotalWorkouts(u) >= 300,
  },
  {
    id: "year_complete",
    title: "Año Dorado",
    icon: "trophy",
    desc: "Completa 365 entrenamientos",
    tier: "Legendario",
    condition: (u) => getTotalWorkouts(u) >= 365,
  },
  {
    id: "duo_50",
    title: "Eternos",
    icon: "gem",
    desc: "Entrena 50 veces con tu pareja",
    tier: "Legendario",
    condition: (u) => getDuoWorkouts() >= 50,
  },
  {
    id: "hydrated_30_days",
    title: "Neptuno",
    icon: "ship",
    desc: "Cumple meta de agua 30 días seguidos",
    tier: "Legendario",
    condition: (u) => getHydrationStreak(u) >= 30,
  },
  {
    id: "points_1000",
    title: "Magnate",
    icon: "crown",
    desc: "Acumula 1000 puntos",
    tier: "Legendario",
    condition: (u) => gamification[u].points >= 1000,
  },
];

// --- ACHIEVEMENT HELPERS ---
function getTotalWorkouts(user) {
  let count = 0;
  Object.values(trainingHistory).forEach((day) => {
    if (day[user]) count++;
  });
  return count;
}

function getTotalLiftedVolume(user) {
  let total = 0;
  Object.values(trainingHistory).forEach((day) => {
    if (day.weights) {
      // weights keys are "dayIndex-exIndex-setIndex"
      // values are like { facu: 50, alma: 30 }
      Object.entries(day.weights).forEach(([wKey, weightObj]) => {
        if (wKey.endsWith("_ts")) return; // Skip timestamp keys
        if (weightObj[user]) {
          // We need reps to calculate volume!
          // Currently history only stores WEIGHT used.
          // To acturately calculate TOTAL volume we need Sets x Reps x Weight.
          // But we don't store exact Reps done per historical set, only the default "10" or "8-10" in routine data.
          // APPROXIMATION: Use 10 reps as standard for volume calc, or just sum "Kg Lifted" as a "Max Effort Accumulator".
          // Let's assume 10 reps per set for gamification purposes.
          total += (parseInt(weightObj[user]) || 0) * 10;
        }
      });
    }
  });
  return total;
}

// Count days where BOTH Facu and Alma trained together
function getDuoWorkouts() {
  let count = 0;
  Object.values(trainingHistory).forEach((day) => {
    if (day.facu && day.alma) count++;
  });
  return count;
}

// Count consecutive days meeting water goal
function getHydrationStreak(user) {
  const goal = waterState[user + "Goal"] || 2000;
  let streak = 0;
  const today = new Date();

  for (let i = 0; i < 365; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const key = getDateKey(date);
    const dayData = trainingHistory[key];

    if (dayData && dayData.water && dayData.water[user] >= goal) {
      streak++;
    } else if (i === 0) {
      // Today might not be saved yet, check waterState
      if (waterState[user] >= goal) {
        streak++;
      } else {
        break;
      }
    } else {
      break;
    }
  }
  return streak;
}

// Get volume lifted on a specific day
function getDailyVolume(user, date = new Date()) {
  const key = getDateKey(date);
  const dayData = trainingHistory[key];
  if (!dayData || !dayData.weights) return 0;

  let total = 0;
  Object.entries(dayData.weights).forEach(([wKey, weightObj]) => {
    if (wKey.endsWith("_ts")) return; // Skip timestamp keys
    if (weightObj[user]) {
      total += (parseInt(weightObj[user]) || 0) * 10; // Assume 10 reps
    }
  });
  return total;
}

function checkAchievements() {
  // Guard: Don't check on initial load (requested by user)
  // Only check when triggered by explicit actions (which happen usually > 2s after load)
  if (Date.now() - appStartTime < 5000) {
    console.log("🚫 Skipping achievement check on startup");
    return;
  }

  // Logic to unlock achievements
  // We store unlocked IDs in gamification[user].achievements = ["id1", "id2"]
  const showDuo = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : true;
  const usersToCheck = showDuo ? ["facu", "alma"] : ["facu"];
  usersToCheck.forEach((user) => {
    if (!gamification[user].achievements) gamification[user].achievements = [];

    let newUnlock = false;
    achievementsConfig.forEach((ach) => {
      if (!gamification[user].achievements.includes(ach.id)) {
        // Safety check for condition
        try {
          if (ach.condition(user)) {
            gamification[user].achievements.push(ach.id);
            newUnlock = true;
            // Use the new enhanced modal instead of simple toast
            showAchievementModal(ach, user);
            triggerConfetti();
          }
        } catch (e) {
          console.warn("Achievement check error", e);
        }
      }
    });

    if (newUnlock) {
      localStorage.setItem("gymGamification", JSON.stringify(gamification));
      saveToCloud(); // Sync achievements
    }
  });
}

// --- ACHIEVEMENT MODAL FUNCTIONS ---
function showAchievementModal(achievement, user) {
  const modal = document.getElementById("achievement-modal");
  const content = document.getElementById("achievement-modal-content");
  const card = document.getElementById("achievement-modal-card");
  const glow = document.getElementById("achievement-modal-glow");
  const iconBg = document.getElementById("achievement-modal-icon-bg");
  const icon = document.getElementById("achievement-modal-icon");
  const tier = document.getElementById("achievement-modal-tier");
  const title = document.getElementById("achievement-modal-title");
  const desc = document.getElementById("achievement-modal-desc");
  const userName = document.getElementById("achievement-modal-user");
  const btn = document.getElementById("achievement-modal-btn");

  if (!modal) return;

  // Tier-based styling (flat solid surfaces, no gradients)
  const tierStyles = {
    Común: {
      card: "border-slate-700 bg-slate-900",
      glow: "bg-transparent",
      iconBg: "bg-slate-700",
      tier: "bg-slate-700 text-slate-200",
      btn: "bg-slate-700 hover:bg-slate-600",
    },
    Raro: {
      card: "border-sky-500/60 bg-slate-900",
      glow: "bg-transparent",
      iconBg: "bg-sky-600",
      tier: "bg-sky-600 text-white",
      btn: "bg-sky-600 hover:bg-sky-500",
    },
    Épico: {
      card: "border-violet-500/60 bg-slate-900",
      glow: "bg-transparent",
      iconBg: "bg-violet-600",
      tier: "bg-violet-600 text-white",
      btn: "bg-violet-600 hover:bg-violet-500",
    },
    Legendario: {
      card: "border-amber-500/70 bg-slate-900",
      glow: "bg-transparent",
      iconBg: "bg-amber-500",
      tier: "bg-amber-500 text-black",
      btn: "bg-amber-500 hover:bg-amber-400 text-black",
    },
  };

  const style = tierStyles[achievement.tier] || tierStyles["Común"];

  // Apply styles
  card.className = `relative overflow-hidden rounded-3xl border-2 p-6 text-center ${style.card}`;
  glow.className = `absolute inset-0 opacity-30 ${style.glow}`;
  iconBg.className = `mx-auto w-20 h-20 rounded-full flex items-center justify-center text-4xl animate-bounce ${style.iconBg}`;
  tier.className = `px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${style.tier}`;
  btn.className = `relative z-10 w-full py-3 rounded-xl font-bold text-white transition-all active:scale-95 ${style.btn}`;

  // Set content
  icon.setAttribute("data-lucide", achievement.icon);
  tier.textContent = achievement.tier || "Común";
  title.textContent = achievement.title;
  desc.textContent = achievement.desc;
  const slots = typeof resolveActiveDuoSlots === "function" ? resolveActiveDuoSlots() : null;
  const displayUser = user === "facu"
    ? (slots?.primary?.label || "Facu")
    : (slots?.secondary?.label || "Alma");
  userName.innerHTML = user === "facu"
    ? `<i data-lucide="user" class="w-5 h-5 inline-block text-sky-400"></i> ${escapeHTML(displayUser)}`
    : `<i data-lucide="user" class="w-5 h-5 inline-block text-pink-400"></i> ${escapeHTML(displayUser)}`;
  setTimeout(() => safeCreateIcons(), 50);
  userName.className = `font-bold ${user === "facu" ? "text-blue-400" : "text-pink-400"}`;

  // Show modal with animation
  modal.classList.remove("hidden");
  modal.classList.add("flex");

  // Trigger animation
  setTimeout(() => {
    content.classList.remove("scale-0");
    content.classList.add("scale-100");
  }, 50);

  safeCreateIcons();
}

function closeAchievementModal() {
  const modal = document.getElementById("achievement-modal");
  const content = document.getElementById("achievement-modal-content");

  content.classList.remove("scale-100");
  content.classList.add("scale-0");

  setTimeout(() => {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }, 300);
}

// --- ACHIEVEMENTS RENDERER ---
function renderAchievements() {
  const container = document.getElementById("achievements-grid");
  if (!container) return;

  container.innerHTML = "";

  const TIER_COLORS = {
    Común: "border-slate-700 bg-slate-800/50",
    Raro: "border-blue-500/50 bg-blue-900/20 shadow-[0_0_15px_rgba(59,130,246,0.3)]",
    Épico:
      "border-purple-500/50 bg-purple-900/20 shadow-[0_0_20px_rgba(168,85,247,0.4)]",
    Legendario:
      "border-amber-400/50 bg-amber-900/20 shadow-[0_0_25px_rgba(251,191,36,0.5)]",
  };

  const TIER_TEXT_COLORS = {
    Común: "text-slate-400",
    Raro: "text-blue-400",
    Épico: "text-purple-400",
    Legendario: "text-amber-400",
  };

  const achSlots = typeof resolveActiveDuoSlots === "function" ? resolveActiveDuoSlots() : null;
  const achShowDuo = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : true;
  const achPrimaryLabel = escapeHTML(achSlots?.primary?.label || "Facu");
  const achSecondaryLabel = escapeHTML(achSlots?.secondary?.label || "Alma");

  achievementsConfig.forEach((ach) => {
    // Ensure data integrity
    if (!gamification.facu.achievements) gamification.facu.achievements = [];
    if (!gamification.alma.achievements) gamification.alma.achievements = [];

    const facuHas = gamification.facu.achievements.includes(ach.id);
    const almaHas = achShowDuo && gamification.alma.achievements.includes(ach.id);
    const isUnlocked = facuHas || almaHas;

    const tierAttr = ach.tier || "Común";
    const tierClass = TIER_COLORS[tierAttr];
    const tierTextClass = TIER_TEXT_COLORS[tierAttr];

    const card = document.createElement("div");
    // Opacity logic: if unlocked simple opacity. If locked, dim.
    const opacityClass = isUnlocked ? "opacity-100" : "opacity-40 grayscale";

    card.className = `relative p-4 rounded-xl border flex flex-col items-center text-center transition-all duration-300 group hover:scale-105 ${tierClass} ${opacityClass}`;

    card.innerHTML = `
            <div class="absolute top-2 right-2 text-[10px] uppercase font-bold tracking-wider ${tierTextClass}">${tierAttr}</div>
            
            <div class="p-3 rounded-full bg-slate-950/50 mb-3 ${isUnlocked ? "shadow-inner" : ""}">
                <i data-lucide="${ach.icon}" class="w-8 h-8 ${isUnlocked ? tierTextClass : "text-slate-600"}"></i>
            </div>
            
            <h4 class="text-sm font-bold text-white mb-1 leading-tight">${ach.title}</h4>
            <p class="text-[10px] text-slate-400 leading-snug mb-3 min-h-[2.5em] flex items-center justify-center">${ach.desc}</p>
            
            <div class="mt-auto w-full flex justify-center gap-3 border-t border-slate-700/50 pt-2">
                 <div class="flex items-center gap-1 ${facuHas ? "opacity-100" : "opacity-30"}" title="${achPrimaryLabel}">
                    <i data-lucide="user" class="w-4 h-4 text-sky-400"></i>
                    ${facuHas ? '<i data-lucide="check" class="w-3 h-3 text-emerald-400"></i>' : '<i data-lucide="lock" class="w-3 h-3 text-slate-600"></i>'}
                 </div>
                 ${
                   achShowDuo
                     ? `<div class="flex items-center gap-1 ${almaHas ? "opacity-100" : "opacity-30"}" title="${achSecondaryLabel}">
                    <i data-lucide="user" class="w-4 h-4 text-pink-400"></i>
                    ${almaHas ? '<i data-lucide="check" class="w-3 h-3 text-emerald-400"></i>' : '<i data-lucide="lock" class="w-3 h-3 text-slate-600"></i>'}
                 </div>`
                     : ""
                 }
            </div>
        `;
    container.appendChild(card);
  });

  if (window.lucide) safeCreateIcons();

  // Update Counts header (Unique badges unlocked)
  const totalCount = document.getElementById("achievements-count");
  if (totalCount) {
    const unlockedUnique = achievementsConfig.filter(
      (a) =>
        gamification.facu.achievements.includes(a.id) ||
        gamification.alma.achievements.includes(a.id),
    ).length;
    totalCount.textContent = `${unlockedUnique} / ${achievementsConfig.length}`;
  }
}

// --- MUSCLE MAP GENERATOR ---
const getMuscleMapSVG = (primary = [], secondary = []) => {
  const getClass = (muscleId) => {
    if (primary.includes(muscleId)) return "muscle-path muscle-primary";
    if (secondary.includes(muscleId)) return "muscle-path muscle-secondary";
    return "muscle-path muscle-inactive";
  };

  const strokeWidth = "2";

  return `
    <div class="flex gap-2 h-56 w-full justify-center opacity-95 transition-opacity duration-500 hover:opacity-100 py-2 relative">
        <style>
          .hud-grid {
            stroke: #1e293b;
            stroke-width: 0.75;
            opacity: 0.4;
          }
          .hud-circle {
            stroke: #334155;
            stroke-width: 0.5;
            fill: none;
            opacity: 0.2;
          }
          .hud-scanner {
            stroke: var(--accent-vigor);
            stroke-width: 0.5;
            fill: none;
            opacity: 0.15;
            stroke-dasharray: 5, 5;
            animation: rotate-scan 40s linear infinite;
            transform-origin: center;
          }
          @keyframes rotate-scan {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          .hud-text {
            font-family: 'JetBrains Mono', monospace;
            font-size: 10px;
            fill: #475569;
            letter-spacing: 2px;
            text-transform: uppercase;
            font-weight: 900;
          }
          .body-frame {
            fill: #0c0f17;
            stroke: #334155;
            stroke-width: 2;
          }
          .muscle-path {
            transition: all 0.2s ease;
          }
          .muscle-inactive {
            fill: #1a202c;
            stroke: #2d3748;
            stroke-width: 2;
          }
          .muscle-primary {
            fill: var(--accent-alma);
            stroke: #000;
            stroke-width: 2;
            filter: url(#glow-primary);
          }
          .muscle-secondary {
            fill: var(--accent-vigor);
            stroke: #000;
            stroke-width: 2;
            filter: url(#glow-secondary);
          }
          .joint {
            fill: #1a202c;
            stroke: #334155;
            stroke-width: 2;
          }
        </style>
        
        <!-- FRONT VIEW -->
        <svg viewBox="0 0 400 780" class="h-full w-auto drop-shadow-md">
            <defs>
              <filter id="glow-primary" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feComponentTransfer in="blur" result="glow1">
                  <feFuncA type="linear" slope="0.8"/>
                </feComponentTransfer>
                <feMerge>
                  <feMergeNode in="glow1" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glow-secondary" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feComponentTransfer in="blur" result="glow1">
                  <feFuncA type="linear" slope="0.8"/>
                </feComponentTransfer>
                <feMerge>
                  <feMergeNode in="glow1" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <!-- Tech HUD Grid Background -->
            <line x1="200" y1="0" x2="200" y2="780" class="hud-grid" />
            <line x1="0" y1="390" x2="400" y2="390" class="hud-grid" />
            <line x1="100" y1="0" x2="100" y2="780" class="hud-grid" stroke-dasharray="2,2" />
            <line x1="300" y1="0" x2="300" y2="780" class="hud-grid" stroke-dasharray="2,2" />
            
            <circle cx="200" cy="350" r="100" class="hud-circle" />
            <circle cx="200" cy="350" r="220" class="hud-circle" />
            
            <!-- Scan Overlay -->
            <circle cx="200" cy="350" r="180" class="hud-scanner" />

            <text x="20" y="30" class="hud-text">SYS: VIGOR_HUD</text>
            <text x="20" y="45" class="hud-text">VIEW: ANTERIOR</text>

            <!-- Head & Neck -->
            <ellipse cx="200" cy="60" rx="35" ry="45" class="body-frame" />
            <rect x="185" y="100" width="30" height="25" class="body-frame" />

            <!-- Traps -->
            <path d="M185,105 L150,115 L140,125 L185,120 Z" class="${getClass("traps")}" stroke-width="${strokeWidth}" />
            <path d="M215,105 L250,115 L260,125 L215,120 Z" class="${getClass("traps")}" stroke-width="${strokeWidth}" />

            <!-- Shoulders -->
            <path d="M140,125 Q115,130 110,160 Q120,185 140,170 Q150,150 140,125 Z" class="${getClass("shoulders")}" stroke-width="${strokeWidth}" />
            <path d="M260,125 Q285,130 290,160 Q280,185 260,170 Q250,150 260,125 Z" class="${getClass("shoulders")}" stroke-width="${strokeWidth}" />

            <!-- Chest -->
            <path d="M200,130 L160,130 Q140,135 140,160 Q160,190 200,190 L200,130 Z" class="${getClass("chest")}" stroke-width="${strokeWidth}" />
            <path d="M200,130 L240,130 Q260,135 260,160 Q240,190 200,190 L200,130 Z" class="${getClass("chest")}" stroke-width="${strokeWidth}" />

            <!-- Abs -->
            <path d="M170,195 H230 V280 Q200,290 170,280 Z" class="${getClass("abs")}" stroke-width="${strokeWidth}" />
            
            <!-- Obliques -->
            <path d="M170,195 L155,200 Q150,240 160,270 L170,280 V195 Z" class="${getClass("obliques")}" stroke-width="${strokeWidth}" />
            <path d="M230,195 L245,200 Q250,240 240,270 L230,280 V195 Z" class="${getClass("obliques")}" stroke-width="${strokeWidth}" />

            <!-- Biceps -->
            <path d="M110,160 Q100,190 110,210 Q130,205 140,170 Z" class="${getClass("biceps")}" stroke-width="${strokeWidth}" />
            <path d="M290,160 Q300,190 290,210 Q270,205 260,170 Z" class="${getClass("biceps")}" stroke-width="${strokeWidth}" />

            <!-- Forearms -->
            <path d="M110,210 Q95,250 100,290 L120,285 Q125,240 130,210 Z" class="${getClass("forearms")}" stroke-width="${strokeWidth}" />
            <path d="M290,210 Q305,250 300,290 L280,285 Q275,240 270,210 Z" class="${getClass("forearms")}" stroke-width="${strokeWidth}" />

            <!-- Quads -->
            <path d="M160,285 Q140,350 150,450 L195,450 Q195,350 195,290 Z" class="${getClass("quads")}" stroke-width="${strokeWidth}" />
            <path d="M240,285 Q260,350 250,450 L205,450 Q205,350 205,290 Z" class="${getClass("quads")}" stroke-width="${strokeWidth}" />
            
            <!-- Tibials (Calves color mapping) -->
            <path d="M155,480 Q150,530 160,580 L175,580 Q170,530 170,480 Z" class="${getClass("calves")}" stroke-width="${strokeWidth}" />
            <path d="M245,480 Q250,530 240,580 L225,580 Q230,530 230,480 Z" class="${getClass("calves")}" stroke-width="${strokeWidth}" />

            <!-- Knees -->
            <circle cx="172" cy="465" r="12" class="joint" />
            <circle cx="228" cy="465" r="12" class="joint" />
        </svg>

        <!-- BACK VIEW -->
        <svg viewBox="0 0 400 780" class="h-full w-auto drop-shadow-md">
            <!-- Tech HUD Grid Background -->
            <line x1="200" y1="0" x2="200" y2="780" class="hud-grid" />
            <line x1="0" y1="390" x2="400" y2="390" class="hud-grid" />
            <line x1="100" y1="0" x2="100" y2="780" class="hud-grid" stroke-dasharray="2,2" />
            <line x1="300" y1="0" x2="300" y2="780" class="hud-grid" stroke-dasharray="2,2" />
            
            <circle cx="200" cy="350" r="100" class="hud-circle" />
            <circle cx="200" cy="350" r="220" class="hud-circle" />
            
            <!-- Scan Overlay -->
            <circle cx="200" cy="350" r="180" class="hud-scanner" />

            <text x="20" y="30" class="hud-text">SYS: VIGOR_HUD</text>
            <text x="20" y="45" class="hud-text">VIEW: POSTERIOR</text>

            <!-- Head & Neck -->
            <ellipse cx="200" cy="60" rx="35" ry="45" class="body-frame" />
            <rect x="185" y="100" width="30" height="20" class="body-frame" />

            <!-- Traps (Back) -->
            <path d="M200,100 L160,120 L180,180 L200,230 L220,180 L240,120 Z" class="${getClass("traps")}" stroke-width="${strokeWidth}" />

            <!-- Shoulders (Rear) -->
            <path d="M140,125 Q115,135 110,160 L130,170 Q145,150 160,120 Z" class="${getClass("shoulders")}" stroke-width="${strokeWidth}" />
            <path d="M260,125 Q285,135 290,160 L270,170 Q255,150 240,120 Z" class="${getClass("shoulders")}" stroke-width="${strokeWidth}" />

            <!-- Lats -->
            <path d="M180,180 L150,200 L160,260 L200,280 L240,260 L250,200 L220,180 L200,230 Z" class="${getClass("lats")}" stroke-width="${strokeWidth}" />

            <!-- Lower Back -->
            <path d="M185,280 V300 Q185,310 200,310 Q215,310 215,300 V280 Z" class="${getClass("lower_back")}" stroke-width="${strokeWidth}" />

            <!-- Triceps -->
            <path d="M110,160 Q100,180 110,210 L130,205 Q135,170 130,170 Z" class="${getClass("triceps")}" stroke-width="${strokeWidth}" />
            <path d="M290,160 Q300,180 290,210 L270,205 Q265,170 270,170 Z" class="${getClass("triceps")}" stroke-width="${strokeWidth}" />

            <!-- Forearms (Rear) -->
            <path d="M110,210 Q95,250 100,290 L120,285 Q125,240 130,210 Z" class="${getClass("forearms")}" stroke-width="${strokeWidth}" />
            <path d="M290,210 Q305,250 300,290 L280,285 Q275,240 270,210 Z" class="${getClass("forearms")}" stroke-width="${strokeWidth}" />

            <!-- Glutes -->
            <path d="M160,280 Q140,300 145,340 Q170,360 200,340 Q230,360 255,340 Q260,300 240,280 Q200,300 160,280 Z" class="${getClass("glutes")}" stroke-width="${strokeWidth}" />

            <!-- Hamstrings -->
            <path d="M150,350 Q145,400 155,460 L190,460 Q195,400 190,350 Z" class="${getClass("hamstrings")}" stroke-width="${strokeWidth}" />
            <path d="M250,350 Q255,400 245,460 L210,460 Q205,400 210,350 Z" class="${getClass("hamstrings")}" stroke-width="${strokeWidth}" />
            
            <!-- Popliteal -->
            <rect x="160" y="460" width="30" height="15" class="body-frame" stroke="none" />
            <rect x="210" y="460" width="30" height="15" class="body-frame" stroke="none" />

            <!-- Calves -->
            <path d="M155,475 Q140,500 160,560 L185,550 Q195,500 185,475 Z" class="${getClass("calves")}" stroke-width="${strokeWidth}" />
            <path d="M245,475 Q260,500 240,560 L215,550 Q205,500 215,475 Z" class="${getClass("calves")}" stroke-width="${strokeWidth}" />
        </svg>
    </div>
  `;
};

// --- INIT & RENDER FUNCTIONS ---

// --- HISTORY STATE ---
// (trainingHistory is already defined globally at the top)

// DATA MIGRATION: Check for old 'gymTrainingHistory' vs 'gymRoutineHistory' mismatch if needed
// (If trainingHistory is empty, try to see if there's other data? No, just ensure variable exists)
if (Object.keys(trainingHistory).length === 0) {
  const s = localStorage.getItem("gymTrainingHistory");
  if (s) trainingHistory = JSON.parse(s);

  const oldKeys = Object.keys(localStorage).filter((k) =>
    k.startsWith("gym_history_"),
  );
  if (oldKeys.length > 0) {
    console.log("Found separated history keys, consider migrating if needed.");
  }
}

// --- SMART AUTOFILL HELPER ---
function routineExerciseForSet(days, key) {
  const [day, exercise] = String(key).split("-");
  return days[day]?.exercises?.[exercise];
}

function snapshotWorkoutSet(entry, key, slot) {
  const exercise = routineExerciseForSet(routineData, key);
  if (!exercise) return;
  entry.routineId ||= activeRoutineId;
  entry.exerciseSnapshots ||= {};
  const rawSnapReps = setReps?.[key]?.[slot];
  (entry.exerciseSnapshots[slot] ||= {})[key] = {
    exerciseId: exercise.exerciseId ?? null,
    exerciseName: exercise.exerciseName || exercise.name,
    routineId: activeRoutineId,
    reps: rawSnapReps !== undefined && rawSnapReps !== null && String(rawSnapReps).trim() !== "" ? rawSnapReps : null,
    equipment: exercise.equipment ?? null,
  };
}

function findHistoricalPrescription(field, exerciseName, user, dayIndex) {
  const day = routineData[dayIndex];
  const index = day?.exercises.findIndex(({ name }) => name === exerciseName) ?? -1;
  if (index < 0) return "";
  const exercise = day.exercises[index];
  const dates = Object.keys(trainingHistory).sort((a, b) => b.localeCompare(a));
  for (const date of dates) {
    const record = trainingHistory[date];
    for (const key of RoutineBuilder.historyKeys(record, field, user, exercise, dayIndex, index)) {
      if (record[field]?.[key]?.[user]) return record[field][key][user];
    }
  }
  return "";
}

function getLastWeight(exerciseName, user, dayIndex) {
  return findHistoricalPrescription("weights", exerciseName, user, dayIndex);
}

function init() {
  // Initialize Session Stopwatch
  if (typeof initSessionStopwatch === "function") {
    initSessionStopwatch();
  }

  // Set Date (Legacy removed)

  // Initialize Gamification / Streak Display Immediately
  if (typeof updateGamificationUI === "function") {
    updateGamificationUI();
  }

  // Initialize AquaFlow
  if (typeof initAquaFlow === "function") {
    initAquaFlow();
  }

  // Initialize Who Trains Today UI
  if (typeof updateWhoTrainsUI === "function") {
    updateWhoTrainsUI();
  }

  renderTabs();
  renderContent();
  safeCreateIcons();

  // Check Achievements on startup
  if (typeof checkAchievements === "function") checkAchievements();

  // Global Event Listener for Weight and Reps Inputs (Delegation)
  document.body.addEventListener("input", (e) => {
    if (e.target.classList.contains("weight-input")) {
      const key = e.target.getAttribute("data-set-key");
      const user = e.target.getAttribute("data-user");
      const value = e.target.value;

      if (key && user) {
        if (!setWeights[key]) setWeights[key] = {};
        setWeights[key][user] = value;
        lastLocalUpdates[`${key}-${user}-weight`] = Date.now();
        localStorage.setItem("gymRoutineWeights_" + activeRoutineId, JSON.stringify(setWeights));
        debouncedSaveToCloud(3000); // Batch cloud sync while typing
        if (typeof updateLiveVolumeUI === "function") {
          updateLiveVolumeUI();
        }
      }
    } else if (e.target.classList.contains("reps-input")) {
      const key = e.target.getAttribute("data-set-key");
      const user = e.target.getAttribute("data-user");
      const value = e.target.value;

      if (key && user) {
        if (!setReps[key]) setReps[key] = {};
        setReps[key][user] = value;
        lastLocalUpdates[`${key}-${user}-reps`] = Date.now();
        localStorage.setItem("gymRoutineReps_" + activeRoutineId, JSON.stringify(setReps));
        debouncedSaveToCloud(3000); // Batch cloud sync while typing
        if (typeof updateLiveVolumeUI === "function") {
          updateLiveVolumeUI();
        }
      }
    }
  });
}

function renderTabs() {
  if (activeTab >= routineData.length) {
    activeTab = 0;
  }
  const container = document.getElementById("tabs-container");
  container.innerHTML = "";

  routineData.forEach((day, index) => {
    const isActive = index === activeTab;
    const btn = document.createElement("button");

    // Determine color theme based on index
    const dayColors = ["emerald", "blue", "violet", "cyan", "rose"]; // Lunes, Martes, Miércoles, Jueves, Viernes
    const activeColor = dayColors[index] || "emerald";

    // Tailwind classes for buttons
    let classes =
      "flex-shrink-0 md:w-full text-left px-4 py-3 rounded-xl transition-all duration-300 flex items-center justify-between group border relative overflow-hidden ";

    if (isActive) {
      // Active State - Add specific class for CSS styling
      classes += `active-tab-${activeColor} translate-x-1 shadow-[0_0_20px_rgba(0,0,0,0.1)]`;
    } else {
      // Inactive State
      classes +=
        "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200 hover:border-slate-700";
    }
    btn.className = classes;

    btn.onclick = () => {
      activeTab = index;
      renderTabs();
      renderContent();
    };

    // Inner HTML
    // Inner HTML
    const activeGradient = `from-${activeColor}-500/10`;
    const activeTextLight = `text-${activeColor}-300`; // for dark mode text
    const activeTextMain = `text-${activeColor}-500`; // for icon

    btn.innerHTML = `
                    ${
                      isActive
                        ? `<div class="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-[var(--accent-vigor)]"></div>`
                        : ""
                    }
                    <div class="flex flex-col relative z-10">
                        <span class="text-xs font-bold uppercase tracking-wider mb-1 transition-colors ${
                          isActive ? activeTextLight : "text-slate-500"
                        } ${isActive ? "active-tab-label" : ""}">${
                          escapeHTML(day.day)
                        }</span>
                        <span class="font-medium text-sm whitespace-normal break-words leading-tight md:w-auto">${
                          escapeHTML(day.title)
                        }</span>
                    </div>
                    <i data-lucide="chevron-right" class="w-4 h-4 transition-all duration-300 relative z-10 ${
                      isActive
                        ? activeTextMain + " translate-x-0 active-tab-icon"
                        : "opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0"
                    }"></i>
                `;

    container.appendChild(btn);
  });
  safeCreateIcons();
}

// --- WARMUP TIMER LOGIC ---
const warmupTimers = {}; // Stores intervals and state: { id: { time: N, interval: ID, isRunning: bool, original: N } }

function renderTimerCard(ex) {
  // Init state if new
  if (!warmupTimers[ex.id]) {
    const saved = localStorage.getItem("warmup_completed_" + ex.id);
    warmupTimers[ex.id] = {
      time: ex.duration,
      original: ex.duration,
      isRunning: false,
      interval: null,
      isCompleted: saved === "true",
    };
  }

  const state = warmupTimers[ex.id];
  const mins = Math.floor(state.time / 60)
    .toString()
    .padStart(2, "0");
  const secs = (state.time % 60).toString().padStart(2, "0");
  const progressPercent =
    ((state.original - state.time) / state.original) * 100;

  const card = document.createElement("div");
  // Applying 'premium' styling similar to main cards but specific for timers
  let borderClass = `border-${ex.color}-500/30`;
  let bgClass = "bg-slate-900";
  let opacityClass = "";

  if (state.isSkipped) {
    borderClass = "border-slate-800";
    bgClass = "bg-slate-900/50";
    opacityClass = "opacity-50 grayscale";
  } else if (state.isCompleted) {
    borderClass = `border-${ex.color}-500/60`;
    bgClass = "bg-slate-900";
    opacityClass = "opacity-60";
  }

  card.className = `relative overflow-hidden ${bgClass} border ${borderClass} rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4 group hover:border-${ex.color}-500/30 transition-all ${opacityClass}`;

  // Render HTML
  card.innerHTML = `
      <!-- Background Progress Bar (Subtle) -->
      ${
        !state.isSkipped
          ? `
      <div class="absolute bottom-0 left-0 h-1 bg-${ex.color}-900/30 w-full">
          <div id="warmup-timer-progress-${ex.id}" class="h-full bg-${ex.color}-500 shadow-[0_0_10px_currentColor] transition-all duration-1000 ease-linear" style="width: ${progressPercent}%"></div>
      </div>`
          : ""
      }

      <!-- Icon & Info -->
      <div class="flex items-center gap-4 w-full md:w-auto">
          <div class="w-12 h-12 rounded-xl bg-${ex.color}-500/10 flex items-center justify-center border border-${ex.color}-500/20 group-hover:scale-110 transition-transform relative">
              <i data-lucide="${ex.icon}" class="w-6 h-6 text-${ex.color}-400"></i>
              ${state.isCompleted ? '<i data-lucide="check-circle" class="w-5 h-5 text-emerald-400 absolute -top-1 -right-1 drop-shadow-lg"></i>' : ""}
          </div>
          <div>
              <h4 class="font-bold text-slate-200 text-lg leading-tight md:mb-1">
                  ${ex.title}
                  ${state.isCompleted ? '<span class="text-xs text-emerald-400 ml-2 font-bold uppercase">(Completado)</span>' : ""}
                  ${state.isSkipped ? '<span class="text-xs text-red-400 ml-2 font-bold uppercase">(Saltado)</span>' : ""}
              </h4>
              <p class="text-xs text-slate-500 font-medium">${ex.desc}</p>
          </div>
      </div>

      <!-- Timer Controls -->
      <div class="flex items-center gap-4 ml-auto w-full md:w-auto justify-between md:justify-end bg-slate-950/50 p-2 rounded-xl border border-slate-800/50">
          <!-- Digital Display -->
          <div id="warmup-timer-display-${ex.id}" class="font-mono text-2xl font-bold tracking-widest ${state.isRunning ? `text-${ex.color}-400` : "text-slate-400"} w-24 text-center">
              ${mins}:${secs}
          </div>

          <div class="flex gap-2">
              <button onclick="toggleWarmupTimer('${ex.id}')" ${state.isSkipped ? "disabled" : ""} class="p-2 rounded-lg ${state.isRunning ? "bg-amber-500/20 text-amber-400 hover:bg-amber-500/30" : "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30"} transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed">
                  <i data-lucide="${state.isRunning ? "pause" : "play"}" class="w-5 h-5 fill-current"></i>
              </button>
              <button onclick="resetWarmupTimer('${ex.id}')" class="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-all active:scale-95">
                  <i data-lucide="rotate-ccw" class="w-5 h-5"></i>
              </button>
               <button onclick="skipWarmupTimer('${ex.id}')" class="p-2 rounded-lg bg-red-900/20 text-red-400 hover:bg-red-900/40 transition-all active:scale-95" title="Saltar">
                  <i data-lucide="skip-forward" class="w-5 h-5"></i>
              </button>
          </div>
      </div>
  `;

  return card;
}

function toggleWarmupTimer(id) {
  const state = warmupTimers[id];
  if (!state) return;

  if (state.isRunning) {
    // Pause
    clearInterval(state.interval);
    state.isRunning = false;
    // Calculate remaining time precisely on pause
    if (state.endTime) {
      state.time = Math.max(0, Math.ceil((state.endTime - Date.now()) / 1000));
    }
    
    releaseWakeLock();
    disableBackgroundMode();
    
    const LiveActivity = getLiveActivityPlugin();
    if (LiveActivity) {
      LiveActivity.endRestTimer({ userName: "Facu" }).catch(e => alert("Error pausing (Facu): " + JSON.stringify(e)));
      LiveActivity.endRestTimer({ userName: "Alma" }).catch(e => alert("Error pausing (Alma): " + JSON.stringify(e)));
    }
  } else {
    // Start
    if (state.time <= 0) return; // Finished
    state.isRunning = true;
    state.endTime = Date.now() + (state.time * 1000);
    
    requestWakeLock();
    enableBackgroundMode("Calentamiento", state.time, whoTrainsToday === "alma" ? "alma" : "facu");
    
    state.interval = setInterval(() => {
      const now = Date.now();
      state.time = Math.max(0, Math.ceil((state.endTime - now) / 1000));
      
      if (state.time <= 0) {
        // Finished
        clearInterval(state.interval);
        state.isRunning = false;
        state.time = 0;
        state.isCompleted = true;
        localStorage.setItem("warmup_completed_" + id, "true");
        
        releaseWakeLock();
        disableBackgroundMode();
        
        const LiveActivity = getLiveActivityPlugin();
        if (LiveActivity) {
          LiveActivity.endRestTimer({ userName: "Facu" }).catch(e => alert("Error finishing (Facu): " + JSON.stringify(e)));
          LiveActivity.endRestTimer({ userName: "Alma" }).catch(e => alert("Error finishing (Alma): " + JSON.stringify(e)));
        }
        
        // Play sound? or visual cue
        playTimerEnd(); // Play the same sound as main timers
        try {
          showToast("check-circle", "text-emerald-400", "¡Tiempo completado!");
        } catch (e) {}
      }
      // Force Re-render of Content to update timers
      // Warning: This re-renders EVERYTHING which might be heavy.
      // Improvement: Just update the specific DOM elements?
      // Given the app structure, re-rendering renderContent() is the pattern,
      // but it might reset scroll or inputs if not careful.
      // HOWEVER, renderContent() re-builds the list.
      // Let's see if we can just update the specific timer card to avoid full re-render flicker.
      // Ideally we would select the card by ID.
      // For now, let's call renderContent() but be mindful of cursor focus.
      // Actually, re-rendering the whole content while a timer ticks every second is bad performance.
      // Let's do a targeted update.
      updateTimerDOM(id);
    }, 1000);
    
    const LiveActivity = getLiveActivityPlugin();
    if (LiveActivity) {
      // We don't have warmupExercises in scope, just hardcode for bike or fallback to Activación
      const exName = id === "bike" ? "Bicicleta Estática" : "Activación";
      
      LiveActivity.startRestTimer({
        exerciseName: exName,
        userName: whoTrainsToday === "alma" ? "Alma" : "Facu",
        seconds: state.time
      }).catch(e => console.error("[LA] Error starting Dynamic Island:", e));
    }
  }

  // Initial UI update for button state
  renderContent();
}

function resetWarmupTimer(id) {
  const state = warmupTimers[id];
  if (!state) return;
  clearInterval(state.interval);
  state.isRunning = false;
  state.isSkipped = false;
  state.isCompleted = false;
  state.time = state.original;
  state.endTime = null;
  localStorage.setItem("warmup_completed_" + id, "false");
  
  releaseWakeLock();
  disableBackgroundMode();
  
  const LiveActivity = getLiveActivityPlugin();
  if (LiveActivity) {
    LiveActivity.endRestTimer({ userName: "Facu" }).catch(e => alert("Error reset (Facu): " + JSON.stringify(e)));
    LiveActivity.endRestTimer({ userName: "Alma" }).catch(e => alert("Error reset (Alma): " + JSON.stringify(e)));
  }
  
  renderContent();
}

function skipWarmupTimer(id) {
  const state = warmupTimers[id];
  if (!state) return;

  clearInterval(state.interval);
  state.isRunning = false;
  state.isCompleted = false;
  state.isSkipped = true;
  state.time = 0;
  state.endTime = null;
  localStorage.setItem("warmup_completed_" + id, "false");

  releaseWakeLock();
  disableBackgroundMode();

  const LiveActivity = getLiveActivityPlugin();
  if (LiveActivity) {
    LiveActivity.endRestTimer({ userName: "Facu" }).catch(e => alert("Error skip (Facu): " + JSON.stringify(e)));
    LiveActivity.endRestTimer({ userName: "Alma" }).catch(e => alert("Error skip (Alma): " + JSON.stringify(e)));
  }

  renderContent();
}

// Helper to update DOM without full re-render
function updateTimerDOM(id) {
  const state = warmupTimers[id];
  if (!state) return;

  const display = document.getElementById(`warmup-timer-display-${id}`);
  const progressBar = document.getElementById(`warmup-timer-progress-${id}`);

  if (display && progressBar) {
    const mins = Math.floor(state.time / 60)
      .toString()
      .padStart(2, "0");
    const secs = (state.time % 60).toString().padStart(2, "0");
    const progressPercent =
      ((state.original - state.time) / state.original) * 100;

    display.textContent = `${mins}:${secs}`;
    progressBar.style.width = `${progressPercent}%`;
  } else {
    // Fallback if elements not found (e.g. view changed)
    renderContent();
  }
}

window.toggleWarmupTimer = toggleWarmupTimer;
window.resetWarmupTimer = resetWarmupTimer;
window.skipWarmupTimer = skipWarmupTimer;
window.toggleExerciseComplete = function(tabIdx, exerciseIdx, numSets, isCompleted) {
  const showFacu = whoTrainsToday === "both" || whoTrainsToday === "facu";
  const showAlma = whoTrainsToday === "both" || whoTrainsToday === "alma";
  
  for (let s = 0; s < numSets; s++) {
    const setKey = `${tabIdx}-${exerciseIdx}-${s}`;
    if (!completedSets[setKey]) {
      completedSets[setKey] = { facu: false, alma: false };
    }
    if (showFacu) completedSets[setKey].facu = !isCompleted;
    if (showAlma) completedSets[setKey].alma = !isCompleted;
  }
  localStorage.setItem("gymRoutineSets_" + activeRoutineId, JSON.stringify(completedSets));
  
  const today = getDateKey(new Date());
  if (!trainingHistory[today]) {
    trainingHistory[today] = { alma: false, facu: false, weights: {}, completed_sets: {} };
  }
  for (let set = 0; set < numSets; set++) {
    const key = tabIdx + "-" + exerciseIdx + "-" + set;
    if (showFacu) snapshotWorkoutSet(trainingHistory[today], key, "facu");
    if (showAlma) snapshotWorkoutSet(trainingHistory[today], key, "alma");
  }
  trainingHistory[today].completed_sets = completedSets;
  if (typeof debouncedSaveToCloud === 'function') debouncedSaveToCloud(1000);
  
  if (!isCompleted && typeof isSessionTimerRunning !== "undefined" && !isSessionTimerRunning) {
    if (typeof startWorkoutSession === "function") startWorkoutSession();
  }
  renderContent(true);
  if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();
  triggerHaptic();
};

function renderContent(skipAnimations = false) {
  if (activeTab >= routineData.length) {
    activeTab = 0;
  }
  const dayData = routineData[activeTab] || { title: "Rutina sin días", exercises: [] };

  // Determine active color theme
  const dayColors = ["emerald", "blue", "violet", "cyan", "rose"];
  const activeColor = dayColors[activeTab] || "emerald";

  // Update Headers & Progress
  document.getElementById("day-title").textContent = dayData.title;
  document.getElementById("exercise-count").textContent =
    `${dayData.exercises.length} Ejercicios`;

  // Calculate total sets and completed sets for progress
  const multiplier = whoTrainsToday === "both" ? 2 : 1;
  let totalSets = 0;
  let completedSetsCount = 0;
  dayData.exercises.forEach((exercise, idx) => {
    const numSets = parseInt(exercise.sets) || 3;
    totalSets += numSets * multiplier;
    for (let s = 0; s < numSets; s++) {
      const setKey = `${activeTab}-${idx}-${s}`;
      const setData = completedSets[setKey] || { facu: false, alma: false };
      if (whoTrainsToday === "both" || whoTrainsToday === "facu") {
        if (setData.facu) completedSetsCount++;
      }
      if (whoTrainsToday === "both" || whoTrainsToday === "alma") {
        if (setData.alma) completedSetsCount++;
      }
    }
  });

  const progress =
    totalSets === 0 ? 0 : Math.round((completedSetsCount / totalSets) * 100);

  const progressContainer = document.getElementById("progress-container");
  progressContainer.classList.remove("hidden");

  // Show session control panel and refresh UI
  const sessionPanel = document.getElementById("session-control-panel");
  if (sessionPanel) {
    sessionPanel.classList.remove("hidden");
    if (typeof updateStopwatchUI === "function") updateStopwatchUI();
    if (typeof updateStopwatchControls === "function") updateStopwatchControls();
    if (typeof updateLiveVolumeUI === "function") updateLiveVolumeUI();
  }

  // Progress Bar Animation
  const progressBar = document.getElementById("progress-bar");
  document.getElementById("progress-text").textContent = `${progress}%`;

  // Update progress bar color
  progressBar.className = `h-full rounded-full transition-all duration-1000 ease-out bg-${activeColor}-500 shadow-[0_0_10px_rgba(0,0,0,0.3)]`;

  progressBar.style.width = "0%";
  setTimeout(() => {
    progressBar.style.width = `${progress}%`;
  }, 50);

  // Completion Message
  const completionMsg = document.getElementById("completion-message");
  if (progress === 100) {
    completionMsg.classList.remove("hidden");
  } else {
    completionMsg.classList.add("hidden");
  }

  // Auto-open summary modal ONLY if a trainee just finished and hasn't registered today
  if (typeof shouldAutoOpenSummaryModal === "function" && shouldAutoOpenSummaryModal()) {
    if (typeof openWorkoutSummaryModal === "function") {
      setTimeout(() => openWorkoutSummaryModal(false), 600);
    }
  }

  // Render Exercises
  const listContainer = document.getElementById("exercises-list");
  listContainer.innerHTML = "";

  // BLOQUE 0: ACTIVACIÓN (Interactive Timers)
  const warmupContainer = document.createElement("div");
  warmupContainer.className = "mb-8 space-y-4";

  // Header Bloque 0
  warmupContainer.innerHTML = `
      <div class="flex items-center gap-2 mb-4 px-1">
          <i data-lucide="flame" class="w-6 h-6 text-amber-500 animate-pulse"></i>
          <h3 class="text-xl font-black text-amber-500 tracking-tight">BLOQUE 0: ACTIVACIÓN</h3>
          <span class="text-xs text-amber-500/50 font-bold uppercase tracking-wider ml-auto">Pre-Workout</span>
      </div>
  `;

  // Define Warmup Exercises
  const warmupExercises = [
    {
      id: "bike",
      title: "Bicicleta Estática",
      icon: "bike",
      duration: 600, // 10 minutes
      desc: "Ritmo medio constante",
      color: "amber",
    }
  ];

  warmupExercises.forEach((ex) => {
    warmupContainer.appendChild(renderTimerCard(ex));
  });

  listContainer.appendChild(warmupContainer);

  const showFacu = whoTrainsToday === "both" || whoTrainsToday === "facu";
  const showAlma = whoTrainsToday === "both" || whoTrainsToday === "alma";

  dayData.exercises.forEach((exercise, idx) => {
    const numSets = parseInt(exercise.sets) || 3;
    const restTime = getExerciseRestSeconds(exercise);

    // Count completed sets for this exercise (Total checks / Total required)
    let exerciseCompletedChecks = 0;
    for (let s = 0; s < numSets; s++) {
      const setKey = `${activeTab}-${idx}-${s}`;
      const setData = completedSets[setKey] || { facu: false, alma: false };
      if (showFacu && setData.facu) exerciseCompletedChecks++;
      if (showAlma && setData.alma) exerciseCompletedChecks++;
    }
    const isExerciseCompleted = exerciseCompletedChecks === numSets * multiplier;

    const card = document.createElement("div");
    const staggerClass = (!skipAnimations && idx < 6) ? `stagger-${idx + 1}` : "";
    let cardClasses = `${!skipAnimations ? 'animate-slide-up' : ''} ${staggerClass} relative bg-slate-950 flex flex-col mb-8 `;
    
    if (isExerciseCompleted) {
      cardClasses += `opacity-60`;
    }
    card.className = cardClasses;

    // Generate Set Rows
    let setRowsHTML = `<div class="flex flex-col">`;
    for (let s = 0; s < numSets; s++) {
      const setKey = `${activeTab}-${idx}-${s}`;
      if (typeof completedSets[setKey] !== "object") {
        completedSets[setKey] = { facu: false, alma: false };
      }
      const setData = completedSets[setKey];

      let weightFacu = setWeights[setKey] && setWeights[setKey].facu ? setWeights[setKey].facu : "";
      let weightAlma = setWeights[setKey] && setWeights[setKey].alma ? setWeights[setKey].alma : "";
      let repsFacu = setReps[setKey] && setReps[setKey].facu ? setReps[setKey].facu : "";
      let repsAlma = setReps[setKey] && setReps[setKey].alma ? setReps[setKey].alma : "";

      if (!weightFacu) {
        const last = getLastWeight(exercise.name, "facu", activeTab);
        if (last) weightFacu = last;
      }
      if (!weightAlma) {
        const last = getLastWeight(exercise.name, "alma", activeTab);
        if (last) weightAlma = last;
      }
      if (!repsFacu) {
        const last = getLastReps(exercise.name, "facu", activeTab);
        if (last) repsFacu = last;
      }
      if (!repsAlma) {
        const last = getLastReps(exercise.name, "alma", activeTab);
        if (last) repsAlma = last;
      }
      
      const targetRepsPlaceholder = exercise.reps ? String(exercise.reps).replace(/[^0-9-]/g, '').split('-')[0] || "10" : "10";

      const targetWeightPlaceholder = escapeHTML(exercise.targetWeight ?? "0");
      setRowsHTML += `
      <div class="flex relative group">
          <!-- Timeline Vertical Line -->
          <div class="absolute left-[19px] top-10 bottom-[-16px] w-0.5 bg-slate-800 group-last:hidden"></div>
          
          <!-- Set Circle -->
          <div class="w-10 flex flex-col items-center shrink-0 z-10 pt-1">
              <div class="w-10 h-10 rounded-full bg-slate-900 text-slate-400 font-bold flex items-center justify-center border-[4px] border-slate-900 shadow-sm">
                  ${s + 1}
              </div>
          </div>
          
          <!-- Inputs Column -->
          <div class="flex-1 ml-3 flex flex-col gap-2 pb-6">
              ${showFacu ? `
              <div class="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl p-1.5 pl-4 transition-colors ${setData.facu ? 'border-[var(--accent-facu)]/30 bg-[var(--accent-facu)]/5' : ''}">
                  <div class="flex items-center gap-2">
                      ${whoTrainsToday === 'both' ? `<div class="w-2 h-2 rounded-full bg-[var(--accent-facu)]"></div>` : ''}
                      
                      <!-- Reps Input -->
                      <div class="flex items-center">
                          <input type="number" value="${escapeHTML(repsFacu)}" placeholder="${escapeHTML(targetRepsPlaceholder)}" data-set-key="${setKey}" data-user="facu"
                              class="reps-input w-12 bg-transparent appearance-none border-none shadow-none font-bold text-white text-lg text-center outline-none p-0 placeholder:text-slate-700 m-0" onclick="event.stopPropagation()">
                          <span class="text-slate-500 text-sm font-medium mr-1 hidden sm:inline">reps</span>
                      </div>
                      
                      <span class="text-slate-600 font-bold hidden sm:inline">·</span>
                      
                      <!-- Weight Input -->
                      <div class="flex items-center">
                          <input type="number" value="${escapeHTML(weightFacu)}" placeholder="${targetWeightPlaceholder}" data-set-key="${setKey}" data-user="facu"
                              class="weight-input w-14 bg-transparent appearance-none border-none shadow-none font-bold text-white text-lg text-center outline-none p-0 placeholder:text-slate-700 m-0" onclick="event.stopPropagation()">
                          <span class="text-slate-500 text-sm font-medium">kg</span>
                      </div>
                  </div>
                  <button data-set-key="${setKey}" data-user="facu" data-exercise-name="${escapeHTML(exercise.name)}" data-rest-time="${restTime}"
                      class="set-btn shrink-0 w-12 h-10 rounded-lg flex items-center justify-center transition-all ${setData.facu ? 'bg-[var(--accent-facu)] text-black' : 'bg-slate-800 text-slate-500 hover:text-white'}">
                      <i data-lucide="check" class="w-5 h-5"></i>
                  </button>
              </div>
              ` : ''}
              
              ${showAlma ? `
              <div class="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl p-1.5 pl-4 transition-colors ${setData.alma ? 'border-[var(--accent-alma)]/30 bg-[var(--accent-alma)]/5' : ''}">
                  <div class="flex items-center gap-2">
                      ${whoTrainsToday === 'both' ? `<div class="w-2 h-2 rounded-full bg-[var(--accent-alma)]"></div>` : ''}
                      
                      <!-- Reps Input -->
                      <div class="flex items-center">
                          <input type="number" value="${escapeHTML(repsAlma)}" placeholder="${escapeHTML(targetRepsPlaceholder)}" data-set-key="${setKey}" data-user="alma"
                              class="reps-input w-12 bg-transparent appearance-none border-none shadow-none font-bold text-white text-lg text-center outline-none p-0 placeholder:text-slate-700 m-0" onclick="event.stopPropagation()">
                          <span class="text-slate-500 text-sm font-medium mr-1 hidden sm:inline">reps</span>
                      </div>
                      
                      <span class="text-slate-600 font-bold hidden sm:inline">·</span>
                      
                      <!-- Weight Input -->
                      <div class="flex items-center">
                          <input type="number" value="${escapeHTML(weightAlma)}" placeholder="${targetWeightPlaceholder}" data-set-key="${setKey}" data-user="alma"
                              class="weight-input w-14 bg-transparent appearance-none border-none shadow-none font-bold text-white text-lg text-center outline-none p-0 placeholder:text-slate-700 m-0" onclick="event.stopPropagation()">
                          <span class="text-slate-500 text-sm font-medium">kg</span>
                      </div>
                  </div>
                  <button data-set-key="${setKey}" data-user="alma" data-exercise-name="${escapeHTML(exercise.name)}" data-rest-time="${restTime}"
                      class="set-btn shrink-0 w-12 h-10 rounded-lg flex items-center justify-center transition-all ${setData.alma ? 'bg-[var(--accent-alma)] text-white' : 'bg-slate-800 text-slate-500 hover:text-white'}">
                      <i data-lucide="check" class="w-5 h-5"></i>
                  </button>
              </div>
              ` : ''}
          </div>
      </div>
      `;
    }
    setRowsHTML += `</div>`;

    const safeExerciseName = escapeHTML(exercise.name);
    const safeExerciseImg = escapeHTML(getExerciseImage(exercise));
    const safePrimaryMuscles = escapeHTML(Array.isArray(exercise.muscles?.primary) ? exercise.muscles.primary.join(", ") : "");
    const safeExerciseReps = escapeHTML(exercise.reps);
    const safeExerciseNotes = exercise.notes
      ? escapeHTML(String(exercise.notes).replace(/Descanso:.*?(min|seg)\.?/gi, "").trim())
      : "";

    // Assemble Card HTML
    card.innerHTML = `
        <!-- Header -->
        <div class="px-4 py-4 flex items-center gap-4">
            <!-- Thumbnail (Image) -->
            ${safeExerciseImg ? `<div class="w-20 h-20 bg-black rounded-xl flex items-center justify-center shrink-0 overflow-hidden relative cursor-pointer border border-slate-800" data-img="${safeExerciseImg}" data-title="${safeExerciseName}" onclick="event.stopPropagation(); openImageModal(this.dataset.img, this.dataset.title)">
                <img src="${safeExerciseImg}" alt="${safeExerciseName}" class="w-full h-full object-cover grayscale opacity-80 transition-opacity duration-300 hover:opacity-100" onerror="this.onerror=null; this.src='./assets/exercises/squat.jpg';" />
            </div>` : `<span class="routine-exercise-thumb" aria-hidden="true">${escapeHTML(exercise.name.slice(0, 2).toUpperCase())}</span>`}
            
            <!-- Title & Info -->
            <div class="flex-1 flex flex-col justify-center min-w-0">
                <div class="flex justify-between items-start gap-2">
                    <h3 class="font-bold text-[22px] text-white leading-tight tracking-tight truncate">${safeExerciseName}</h3>
                    <button data-exercise-name="${safeExerciseName}" onclick="event.stopPropagation(); showExerciseHistory(this.dataset.exerciseName)" class="text-slate-400 hover:text-white shrink-0 mt-1">
                        <i data-lucide="info" class="w-5 h-5"></i>
                    </button>
                </div>
                <p class="text-[13px] text-slate-400 mt-1.5 truncate">
                    ${safePrimaryMuscles}
                </p>
            </div>
        </div>
        
        <!-- Objective Note -->
        <div class="px-4 mb-4 mt-2">
             <div class="p-3 rounded-xl bg-slate-900 border border-slate-800 text-sm text-slate-300 flex gap-2 items-center">
                 <i data-lucide="target" class="w-4 h-4 text-emerald-500 shrink-0"></i>
                 <span class="font-medium">Objetivo: <span class="text-white">${numSets} series de ${safeExerciseReps} reps</span></span>
             </div>
        </div>
        
        <!-- Quick Actions (Pills) -->
        <div class="px-4 py-1 flex items-center gap-2 mb-5 overflow-x-auto no-scrollbar scroll-smooth">
            <div class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-[13px] text-white whitespace-nowrap">
                <i data-lucide="timer" class="w-3.5 h-3.5 text-slate-400"></i> ${restTime >= 60 ? Math.floor(restTime / 60) + ":" + String(restTime % 60).padStart(2, "0") : restTime + "s"}
            </div>
            ${exercise.notes ? `
            <div class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-[13px] text-white whitespace-nowrap">
                <i data-lucide="plus" class="w-3.5 h-3.5 text-slate-400"></i> Notas
            </div>` : ''}
            <button onclick="toggleExerciseComplete('${activeTab}', ${idx}, ${numSets}, ${isExerciseCompleted})" class="flex items-center gap-1.5 px-3 py-1.5 rounded-full ${isExerciseCompleted ? 'bg-slate-800 border border-slate-700 text-slate-400' : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-500'} text-[13px] font-bold whitespace-nowrap hover:bg-opacity-80 transition-all active:scale-95 ml-auto">
                <i data-lucide="${isExerciseCompleted ? 'rotate-ccw' : 'check-circle-2'}" class="w-3.5 h-3.5"></i>
                ${isExerciseCompleted ? 'Deshacer todo' : 'Completar todo'}
            </button>
        </div>
        
        <!-- Coach Note Dropdown -->
        ${exercise.notes ? `
        <div class="px-4 mb-4">
             <div class="p-3 rounded-xl bg-slate-900 border border-amber-500/20 text-xs text-amber-200/90 flex gap-2 items-start">
                 <i data-lucide="lightbulb" class="w-4 h-4 text-amber-500 shrink-0 mt-0.5"></i>
                 ${safeExerciseNotes}
             </div>
        </div>
        ` : ''}

        <!-- Sets Tracker Timeline -->
        <div class="px-4 w-full">
            ${setRowsHTML}
            
            <!-- Action buttons -->
            <div class="flex items-center gap-6 mt-2 mb-2">
                <!-- Agregar serie button -->
                <div onclick="addExerciseSet('${activeTab}', ${idx})" class="flex items-center gap-3 group cursor-pointer transition-opacity hover:opacity-80">
                    <div class="w-10 h-10 rounded-full bg-[#ea580c] text-black flex items-center justify-center shrink-0">
                        <i data-lucide="plus" class="w-5 h-5 font-bold"></i>
                    </div>
                    <span class="text-[#ea580c] font-medium text-sm">Agregar</span>
                </div>
                
                <!-- Quitar serie button -->
                ${numSets > 1 ? `
                <div onclick="removeExerciseSet('${activeTab}', ${idx})" class="flex items-center gap-3 group cursor-pointer transition-opacity hover:opacity-80">
                    <div class="w-10 h-10 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center shrink-0">
                        <i data-lucide="minus" class="w-5 h-5 font-bold"></i>
                    </div>
                    <span class="text-slate-400 font-medium text-sm">Quitar</span>
                </div>
                ` : ''}
            </div>
        </div>
    `;
    listContainer.appendChild(card);
  });

  // RESET BUTTON
  const resetBtnContainer = document.createElement("div");
  resetBtnContainer.className =
    "mt-8 mb-12 flex justify-center opacity-80 hover:opacity-100 transition-opacity";
  resetBtnContainer.innerHTML = `
                <button id="reset-progress-btn" class="flex items-center gap-2 px-6 py-3 bg-slate-800/50 text-slate-400 border border-slate-700/50 rounded-xl hover:bg-red-900/20 hover:text-red-400 hover:border-red-900/50 transition-all duration-300 shadow-sm hover:shadow-red-500/10 active:scale-95 touch-manipulation">
                    <i data-lucide="rotate-ccw" class="w-5 h-5"></i>
                    <span class="font-medium">Reiniciar Entrenamiento</span>
                </button>
            `;
  listContainer.appendChild(resetBtnContainer);

  // Listener for reset
  setTimeout(() => {
    const btn = document.getElementById("reset-progress-btn");
    if (btn) {
      btn.addEventListener("click", () => {
        showConfirmModal(
          "¿Reiniciar Progreso?",
          "Se borrará todo lo que hiciste hoy. ¿Estás seguro?",
          () => {
            completedSets = {};
            localStorage.removeItem("gymRoutineSets_" + activeRoutineId);
            
            const today = getDateKey(new Date());
            if (!trainingHistory[today]) {
              trainingHistory[today] = { alma: false, facu: false, weights: {}, completed_sets: {} };
            }
            trainingHistory[today].completed_sets = {};
            
            lastLocalUpdates["global-reset"] = Date.now();
            debouncedSaveToCloud(1000);
            renderContent();
          },
        );
      });
    }
  }, 0);

  // Add event listeners to set buttons (UPDATED)
  document.querySelectorAll(".set-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const setKey = btn.dataset.setKey;
      const user = btn.dataset.user; // 'facu' or 'alma'
      const exerciseName = btn.dataset.exerciseName;
      const restTime = parseInt(btn.dataset.restTime);

      // Initialize if missing
      if (!completedSets[setKey] || typeof completedSets[setKey] !== "object") {
        completedSets[setKey] = { facu: false, alma: false };
      }

      // Record local update timestamp to prevent sync race condition
      const now = Date.now();
      lastLocalUpdates[`${setKey}-${user}`] = now;
      if (!completedSets[setKey + "_ts"]) {
        completedSets[setKey + "_ts"] = {};
      }
      completedSets[setKey + "_ts"][user] = now;

      // Request Notification if needed
      if ("Notification" in window && Notification.permission !== "granted") {
        Notification.requestPermission();
      }

      // Handle Logic
      const currentState = completedSets[setKey][user];

      if (!currentState) {
        // TURN ON
        completedSets[setKey][user] = true;
        // Sólo mostrar timer si se activa
        showTimer(user, exerciseName, restTime);
        
        // Auto-start active session timer if not running
        const todayKeyStr = getDateKey(new Date());
        if (!localStorage.getItem("vigor_first_set_ts_" + todayKeyStr)) {
          localStorage.setItem("vigor_first_set_ts_" + todayKeyStr, Date.now().toString());
        }
        if (typeof isSessionTimerRunning !== "undefined" && !isSessionTimerRunning) {
          if (typeof startWorkoutSession === "function") {
            startWorkoutSession();
          }
        }
      } else {
        // TURN OFF
        completedSets[setKey][user] = false;
        
        // Hide the timer if it is currently active for this user
        if (timerState[user] && timerState[user].active) {
            hideTimer(user);
        }
      }

      localStorage.setItem("gymRoutineSets_" + activeRoutineId, JSON.stringify(completedSets));

      // Real-time synchronization
      const today = getDateKey(new Date());
      if (!trainingHistory[today]) {
        trainingHistory[today] = { alma: false, facu: false, weights: {}, reps: {}, completed_sets: {} };
      }
      snapshotWorkoutSet(trainingHistory[today], setKey, user);
      trainingHistory[today].completed_sets = completedSets;
      trainingHistory[today].weights = {
        ...trainingHistory[today].weights,
        ...setWeights,
      };
      trainingHistory[today].reps = {
        ...(trainingHistory[today].reps || {}),
        ...setReps,
      };
      
      debouncedSaveToCloud(1000);
      renderContent(true);
    });
  });

  // Handle Reps Inputs
  document.querySelectorAll(".reps-input").forEach((input) => {
    input.addEventListener("change", (e) => {
      const setKey = e.target.dataset.setKey;
      const user = e.target.dataset.user;
      const val = e.target.value;

      if (!setReps[setKey]) {
        setReps[setKey] = { facu: "", alma: "" };
      }
      setReps[setKey][user] = val;
      const now = Date.now();
      lastLocalUpdates[`${setKey}-${user}-reps`] = now;
      if (!setReps[setKey + "_ts"]) {
        setReps[setKey + "_ts"] = {};
      }
      setReps[setKey + "_ts"][user] = now;

      localStorage.setItem("gymRoutineReps_" + activeRoutineId, JSON.stringify(setReps));

      // Real-time synchronization
      const today = getDateKey(new Date());
      if (!trainingHistory[today]) {
        trainingHistory[today] = { alma: false, facu: false, weights: {}, reps: {}, completed_sets: {} };
      }
      trainingHistory[today].reps = {
        ...(trainingHistory[today].reps || {}),
        ...setReps,
      };
      snapshotWorkoutSet(trainingHistory[today], setKey, user);
      trainingHistory[today].completed_sets = completedSets;

      debouncedSaveToCloud(1500);
      if (typeof updateLiveVolumeUI === "function") {
        updateLiveVolumeUI();
      }
    });

    // Auto-select on focus
    input.addEventListener("focus", (e) => e.target.select());
    // Stop propagation of clicks to prevent triggering exercise completion or other bubbling
    input.addEventListener("click", (e) => e.stopPropagation());
  });

  // Handle Weight Inputs
  document.querySelectorAll(".weight-input").forEach((input) => {
    input.addEventListener("change", (e) => {
      const setKey = e.target.dataset.setKey;
      const user = e.target.dataset.user;
      const val = e.target.value;

      if (!setWeights[setKey]) {
        setWeights[setKey] = { facu: "", alma: "" };
      }
      setWeights[setKey][user] = val;
      const now = Date.now();
      lastLocalUpdates[`${setKey}-${user}-weight`] = now;
      if (!setWeights[setKey + "_ts"]) {
        setWeights[setKey + "_ts"] = {};
      }
      setWeights[setKey + "_ts"][user] = now;

      localStorage.setItem("gymRoutineWeights_" + activeRoutineId, JSON.stringify(setWeights));

      // Real-time synchronization
      const today = getDateKey(new Date());
      if (!trainingHistory[today]) {
        trainingHistory[today] = { alma: false, facu: false, weights: {}, reps: {}, completed_sets: {} };
      }
      trainingHistory[today].weights = {
        ...trainingHistory[today].weights,
        ...setWeights,
      };
      trainingHistory[today].reps = {
        ...(trainingHistory[today].reps || {}),
        ...setReps,
      };
      snapshotWorkoutSet(trainingHistory[today], setKey, user);
      trainingHistory[today].completed_sets = completedSets;

      debouncedSaveToCloud(1500);
      if (typeof updateLiveVolumeUI === "function") {
        updateLiveVolumeUI();
      }
    });

    // Auto-select on focus
    input.addEventListener("focus", (e) => e.target.select());
    // Stop propagation of clicks to prevent triggering exercise completion or other bubbling
    input.addEventListener("click", (e) => e.stopPropagation());
  });

  // Re-init icons for newly added elements
  safeCreateIcons();
}

function openImageModal(imgSrc, title = "Vista Previa") {
  const modal = document.getElementById("image-modal");
  const panel = document.getElementById("image-modal-panel") || modal?.children[1];
  const container = document.getElementById("image-modal-content");
  const titleEl = document.getElementById("image-modal-title");

  if (!modal || !container) return;

  if (titleEl) titleEl.textContent = title || "Vista Previa";

  const rawSrc = String(imgSrc || "").trim();
  const isSafeImageUrl =
    /^(\.\/|\/|https?:\/\/|data:image\/(?:png|jpeg|jpg|webp|gif);base64,)/i.test(rawSrc) &&
    !/[\r\n]/.test(rawSrc);
  const safeImgSrc = escapeHTML(isSafeImageUrl ? rawSrc : "./assets/exercises/squat.jpg");
  const safeTitle = escapeHTML(title || "Ejercicio");

  // Inject full-size image with proper aspect ratio
  container.innerHTML = `<img src="${safeImgSrc}" alt="${safeTitle}" class="max-w-full max-h-[70vh] w-auto h-auto object-contain rounded-xl" />`;

  // Show and animate in
  modal.classList.remove("hidden", "pointer-events-none");
  requestAnimationFrame(() => {
    modal.classList.remove("opacity-0");
    if (panel) panel.classList.remove("scale-95", "opacity-0");
  });
}

function closeImageModal() {
  const modal = document.getElementById("image-modal");
  const panel = document.getElementById("image-modal-panel") || modal?.children[1];
  if (!modal) return;

  modal.classList.add("opacity-0", "pointer-events-none");
  if (panel) panel.classList.add("scale-95", "opacity-0");

  setTimeout(() => {
    modal.classList.add("hidden");
  }, 200);
}

// --- VISIBILITY HANDLER ---
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    // Resume audio context if suspended
    unlockAudio();

    // Check if any timer expired while in background
    let needsUpdate = false;
    const now = Date.now();

    ["facu", "alma"].forEach((user) => {
      const state = timerState[user];
      if (state.active) {
        if (!state.isStopwatch) {
          const diff = state.endTime - now;
          if (diff <= 0) {
            // Expired while in background
            state.currentSeconds = 0;
            handleTimerComplete(user);
            needsUpdate = true;
          } else {
            state.currentSeconds = Math.ceil(diff / 1000);
            needsUpdate = true;
          }
        }
      }
    });

    if (needsUpdate) {
      updateTimerDisplay();
    }
  } else if (document.visibilityState === "hidden") {
    // Immediate notification update
    handleNotifications();
  }
});

// --- CAPACITOR APP STATE FALLBACK (for iOS reliable wakeups) ---
if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
  window.Capacitor.Plugins.App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      unlockAudio();
      let needsUpdate = false;
      const now = Date.now();
      ["facu", "alma", "session"].forEach((user) => {
        const state = timerState[user];
        if (state.active && !state.isStopwatch) {
          const diff = state.endTime - now;
          if (diff <= 0) {
            state.currentSeconds = 0;
            handleTimerComplete(user);
            needsUpdate = true;
          } else {
            state.currentSeconds = Math.ceil(diff / 1000);
            needsUpdate = true;
          }
        }
      });
      if (needsUpdate) updateTimerDisplay();
    } else {
      handleNotifications();
    }
  });
}

// --- SERVICE WORKER REGISTRATION (WEB/PWA ONLY — SKIP IN CAPACITOR NATIVE WEBVIEW) ---
function isNativeCapacitorRuntime() {
  return Boolean(
    typeof window !== "undefined" &&
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === "function" &&
      window.Capacitor.isNativePlatform(),
  );
}
if ("serviceWorker" in navigator && !isNativeCapacitorRuntime()) {
  window.addEventListener("load", () => {
    if (isNativeCapacitorRuntime()) return;
    navigator.serviceWorker
      .register("sw.js")
      .then((registration) => {
        console.log("ServiceWorker registered with scope:", registration.scope);
        registration.update().catch(() => {});
      })
      .catch((error) => {
        console.log("ServiceWorker registration failed:", error);
      });
  });
}

// Debug
// Debug Click Handler (Global)
function handleTestClick() {
  logToScreen("--- DIAGNÓSTICO INICIADO ---");
  logToScreen(`🔒 Estado Crudo: '${Notification.permission}'`);
  logToScreen(`🔐 Seguro (HTTPS): ${window.isSecureContext}`);
  logToScreen(`📱 ServiceWorker Reg: ${!!navigator.serviceWorker.controller}`);

  if (Notification.permission === "denied") {
    logToScreen("❌ El navegador reporta 'DENIED'.", "error");
    logToScreen(
      "⚠️ Esto significa que el BLOQUEO es del SITIO WEB, no del celular.",
      "error",
    );
    showPermissionModal();
  } else if (Notification.permission !== "granted") {
    logToScreen("⚠️ Permisos 'default'. Solicitando...", "info");
    Notification.requestPermission().then((res) => {
      logToScreen(`📝 Respuesta solicitud: '${res}'`);
      if (res === "granted") {
        logToScreen("✅ Permiso ACEPTADO.", "success");
        sendTestNotif();
      } else {
        logToScreen("❌ Solicitud Rechazada/Ignorada.", "error");
        showPermissionModal();
      }
    });
  } else {
    logToScreen("✅ Permisos OK. Enviando test...", "success");
    sendTestNotif();
  }
}

// Ensure function is global
window.handleTestClick = handleTestClick;

function sendTestNotif() {
  logToScreen("Iniciando Test de Notificación...", "info");

  if (Notification.permission !== "granted") {
    logToScreen("❌ Permiso NO concedido: " + Notification.permission, "error");
    return;
  }

  if (!navigator.serviceWorker) {
    logToScreen("⚠️ Service Worker no soportado en este navegador.", "error");
    try {
      new Notification("Test Fallback", { body: "Prueba sin SW" });
      logToScreen("✅ Notificación Fallback enviada.", "success");
    } catch (e) {
      logToScreen("❌ Error Fallback: " + e, "error");
    }
    return;
  }

  navigator.serviceWorker
    .getRegistration()
    .then((reg) => {
      if (!reg) {
        logToScreen(
          "❌ Service Worker NO registrado (scope undefined).",
          "error",
        );
        return;
      }

      logToScreen("✅ SW Encontrado. Scope: " + reg.scope, "success");

      reg
        .showNotification("Test Gym SW", {
          body: "Si ves esto, funciona el SW.",
          icon: "favicon.svg",
          vibrate: [100, 50, 100],
          tag: "test-" + Date.now(), // Unique tag to ensure it always fires
        })
        .then(() => {
          logToScreen("🚀 SW: Promesa resuelta (Enviado al OS).", "success");
        })
        .catch((err) => {
          logToScreen("❌ SW Error al enviar: " + err, "error");
        });
    })
    .catch((err) => {
      logToScreen("❌ Error obteniendo registro SW: " + err, "error");
    });
}

// --- PERMISSION MODAL ---
function showPermissionModal() {
  const modal = document.getElementById("permission-modal");
  if (modal) {
    modal.classList.remove("hidden");
    // Animation trigger
    requestAnimationFrame(() => {
      modal.classList.remove("opacity-0", "scale-95");
      modal.classList.add("opacity-100", "scale-100");
    });
    safeCreateIcons();
  }
}

function closePermissionModal() {
  const modal = document.getElementById("permission-modal");
  if (modal) {
    modal.classList.remove("opacity-100", "scale-100");
    modal.classList.add("opacity-0", "scale-95");
    setTimeout(() => modal.classList.add("hidden"), 300);
  }
}

function switchPermTab(tabName) {
  const tabs = ["android-chrome", "android-app", "ios"];

  tabs.forEach((t) => {
    const content = document.getElementById(`perm-content-${t}`);
    const btn = document.getElementById(`perm-tab-${t}`);

    if (t === tabName) {
      if (content) content.classList.remove("hidden");
      if (btn) {
        btn.classList.remove("text-slate-400", "hover:bg-slate-700/50");
        btn.classList.add("bg-indigo-500", "text-white", "shadow-sm");
      }
    } else {
      if (content) content.classList.add("hidden");
      if (btn) {
        btn.classList.add("text-slate-400", "hover:bg-slate-700/50");
        btn.classList.remove("bg-indigo-500", "text-white", "shadow-sm");
      }
    }
  });
}

// Make functions global
window.closePermissionModal = closePermissionModal;
window.switchPermTab = switchPermTab;

// --- DEBUG CONSOLE LGOIC ---
function logToScreen(msg, type = "info") {
  const debugContent = document.getElementById("debug-content");
  if (!debugContent) return;

  const entry = document.createElement("div");
  const time = new Date().toLocaleTimeString();
  entry.textContent = `[${time}] ${msg}`;

  if (type === "error") entry.className = "text-red-400";
  else if (type === "success") entry.className = "text-emerald-400";
  else entry.className = "text-slate-300";

  debugContent.prepend(entry); // Newest top
}

function toggleDebug() {
  const consoleEl = document.getElementById("debug-console");
  if (consoleEl) consoleEl.classList.toggle("hidden");
}

// Override console
const originalLog = console.log;
const originalError = console.error;

console.log = function (...args) {
  originalLog.apply(console, args);
  logToScreen(args.join(" "));
};

console.error = function (...args) {
  originalError.apply(console, args);
  logToScreen(args.join(" "), "error");
};

// Make global
window.toggleDebug = toggleDebug;
window.logToScreen = logToScreen;

// Log startup
setTimeout(
  () => logToScreen("🚀 Sistema v2.1 Cargado. Listo para tests.", "success"),
  500,
);

// --- EXPORT DATA ---
const exportBtn = document.getElementById("export-data-btn");
if (exportBtn) {
  exportBtn.addEventListener("click", () => {
    const dataStr = JSON.stringify(
      {
        gymRoutineSets: JSON.parse(localStorage.getItem("gymRoutineSets")),
        gymRoutineWeights: JSON.parse(
          localStorage.getItem("gymRoutineWeights"),
        ),
        gymRoutineHistory: JSON.parse(
          localStorage.getItem("gymRoutineHistory"),
        ),
      },
      null,
      2,
    );
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup_gym_${new Date().toISOString().split("T")[0]}.json`;
    a.click();
  });
}

// --- PLATE CALCULATOR ---
function openCalculatorModal() {
  savedScrollY = window.scrollY; // Capture current scroll position
  const modal = document.getElementById("calculator-modal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");

  // Robust Mobile Scroll Lock
  document.body.style.position = "fixed";
  document.body.style.top = `-${savedScrollY}px`;
  document.body.style.width = "100%";
  document.body.classList.add("overflow-hidden");

  document.getElementById("calc-weight-input").focus();
}

function closeCalculatorModal() {
  const modal = document.getElementById("calculator-modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");

  // Release Scroll Lock & Restore Position
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";
  document.body.classList.remove("overflow-hidden");
  window.scrollTo(0, savedScrollY);
}

function calculatePlates(val) {
  const weight = parseFloat(val);
  const input = document.getElementById("calc-weight-input");

  // Update input value if called via button
  if (input.value != weight) input.value = weight;

  const display = document.getElementById("plate-display");
  const text = document.getElementById("plate-text");

  // Reset Display
  display.innerHTML =
    '<div class="h-4 w-full bg-slate-600 absolute z-0 rounded-full"></div><span class="text-slate-600 text-xs font-bold absolute -top-4">LADO ÚNICO</span>'; // Keep bar
  text.textContent = "Barra vacía (20kg)";

  if (!weight || weight <= 20) {
    if (weight < 20 && weight > 0) text.textContent = "Menos de la barra...";
    return;
  }

  const weightPerSide = (weight - 20) / 2;
  let remaining = weightPerSide;

  const plates = [
    { w: 25, color: "bg-red-600", h: "h-32" }, // Rojo
    { w: 20, color: "bg-blue-600", h: "h-32" }, // Azul
    { w: 15, color: "bg-yellow-500", h: "h-24" }, // Amarillo
    { w: 10, color: "bg-green-600", h: "h-20" }, // Verde
    { w: 5, color: "bg-white", h: "h-14" }, // Blanco
    { w: 2.5, color: "bg-slate-400", h: "h-10" }, // Gris
    { w: 1.25, color: "bg-slate-600", h: "h-8" }, // Negro chico
  ];

  const needed = [];

  plates.forEach((p) => {
    while (remaining >= p.w) {
      needed.push(p);
      remaining -= p.w;
    }
  });

  // Render Plates
  let html =
    '<div class="h-4 w-full bg-slate-600 absolute z-0 rounded-full"></div><span class="text-slate-600 text-xs font-bold absolute -top-4">LADO ÚNICO</span>'; // Reset again to be safe

  // Center alignment wrapper
  html += '<div class="flex items-center gap-1 z-10">';

  // Bumper/Inside Collar
  html += '<div class="w-2 h-10 bg-slate-400 rounded-sm"></div>';

  needed.forEach((p) => {
    html += `<div class="${p.h} w-4 ${p.color} rounded-sm border-x border-black/20 shadow-sm" title="${p.w}kg"></div>`;
  });

  html += "</div>";

  display.innerHTML = html;

  // Update Text
  const plateText = needed.map((p) => p.w).join(" + ");
  text.innerHTML = `<span class="text-blue-400 font-bold">${weightPerSide}kg</span> por lado: [ ${plateText} ]`;
}

// Global
window.openCalculatorModal = openCalculatorModal;
window.closeCalculatorModal = closeCalculatorModal;
window.calculatePlates = calculatePlates;

// --- 1RM CALCULATOR ---
function calculate1RM() {
  const w = parseFloat(document.getElementById("rm-weight").value) || 0;
  const r = parseFloat(document.getElementById("rm-reps").value) || 0;
  const resultDisplay = document.getElementById("rm-result");

  if (w > 0 && r > 0) {
    // Epley Formula
    const oneRM = Math.round(w * (1 + r / 30));
    resultDisplay.innerHTML = `${oneRM} <span class="text-sm text-emerald-600">kg</span>`;
  } else {
    resultDisplay.innerHTML = `0 <span class="text-sm text-emerald-600">kg</span>`;
  }
}
window.calculate1RM = calculate1RM;

// --- STREAK LOGIC ---
// --- GAMIFICATION SYSTEM ---
function updateGamificationUI() {
  const showDuo = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : true;
  const duoSlots = typeof resolveActiveDuoSlots === "function"
    ? resolveActiveDuoSlots()
    : { primary: { label: "Facu" }, secondary: { label: "Alma" } };
  const primaryLabel = (duoSlots?.primary?.label || "Facu").toUpperCase();
  const secondaryLabel = (duoSlots?.secondary?.label || "Alma").toUpperCase();

  calculateUserStreak("facu");
  if (showDuo) {
    calculateUserStreak("alma");
  }

  // Verificar oportunidades de rescate
  setTimeout(() => {
    checkForStreakRescue("facu");
    if (showDuo) {
      checkForStreakRescue("alma");
    }
  }, 1000);

  // Update Header UI
  const container = document.getElementById("streak-display");
  if (container) {
    container.classList.remove("hidden");
    
    const showFacu = !showDuo || whoTrainsToday === "facu" || whoTrainsToday === "both";
    const showAlma = showDuo && (whoTrainsToday === "alma" || whoTrainsToday === "both");
    
    // Si solo hay uno, puede ocupar todo el ancho, sino grid
    container.className = showFacu && showAlma 
        ? "grid grid-cols-2 md:flex md:flex-row gap-2 md:gap-3 md:justify-start mt-3 pb-3"
        : "flex flex-col md:flex-row gap-2 md:gap-3 md:justify-start mt-3 pb-3";

    let html = "";

    if (showFacu) {
      html += `
            <div class="flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-3 bg-[var(--bg-panel-alt)] px-2 md:px-4 py-2 md:py-2 rounded-xl border border-blue-500/30 shadow-sm transition-transform active:scale-95 cursor-pointer w-full md:w-auto" onclick="openShopModal('facu')">
                <span class="text-[10px] font-bold text-blue-400 uppercase tracking-widest md:min-w-[30px]">${escapeHTML(primaryLabel)}</span>
                <div class="flex items-center gap-2 md:gap-3">
                    <div class="flex items-center gap-1.5">
                        <i data-lucide="flame" class="w-3.5 h-3.5 ${gamification.facu.streak > 0 ? "text-orange-500 fill-orange-500" : "text-[var(--text-dim)]"}"></i>
                        <span class="text-sm font-bold text-[var(--text-main)]">${gamification.facu.streak}</span>
                    </div>
                    <div class="w-px h-3 bg-[var(--border-strong)]"></div>
                    <div class="flex items-center gap-1.5">
                        <i data-lucide="gem" class="w-3.5 h-3.5 text-emerald-400"></i>
                        <span class="text-sm font-bold text-[var(--text-main)]">${gamification.facu.points}</span>
                    </div>
                    <div class="flex items-center gap-0.5">
                        <i data-lucide="shield-check" class="w-3.5 h-3.5 ml-1 ${gamification.facu.freezes > 0 ? "text-cyan-400" : "text-slate-400 opacity-50"}"></i>
                        <span class="text-xs font-bold ml-0.5 ${gamification.facu.freezes > 0 ? "text-cyan-400" : "text-slate-400 opacity-50"}">${gamification.facu.freezes}</span>
                    </div>
                </div>
            </div>`;
    }

    if (showAlma) {
      html += `
            <div class="flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-3 bg-[var(--bg-panel-alt)] px-2 md:px-4 py-2 md:py-2 rounded-xl border border-pink-500/30 shadow-sm transition-transform active:scale-95 cursor-pointer w-full md:w-auto" onclick="openShopModal('alma')">
                <span class="text-[10px] font-bold text-pink-400 uppercase tracking-widest md:min-w-[30px]">${escapeHTML(secondaryLabel)}</span>
                <div class="flex items-center gap-2 md:gap-3">
                    <div class="flex items-center gap-1.5">
                        <i data-lucide="flame" class="w-3.5 h-3.5 ${gamification.alma.streak > 0 ? "text-orange-500 fill-orange-500" : "text-[var(--text-dim)]"}"></i>
                        <span class="text-sm font-bold text-[var(--text-main)]">${gamification.alma.streak}</span>
                    </div>
                    <div class="w-px h-3 bg-[var(--border-strong)]"></div>
                    <div class="flex items-center gap-1.5">
                        <i data-lucide="gem" class="w-3.5 h-3.5 text-emerald-400"></i>
                        <span class="text-sm font-bold text-[var(--text-main)]">${gamification.alma.points}</span>
                    </div>
                    <div class="flex items-center gap-0.5">
                        <i data-lucide="shield-check" class="w-3.5 h-3.5 ml-1 ${gamification.alma.freezes > 0 ? "text-cyan-400" : "text-slate-400 opacity-50"}"></i>
                        <span class="text-xs font-bold ml-0.5 ${gamification.alma.freezes > 0 ? "text-cyan-400" : "text-slate-400 opacity-50"}">${gamification.alma.freezes}</span>
                    </div>
                </div>
            </div>`;
    }
    
    container.innerHTML = html;
    safeCreateIcons();
  }
}

function calculateUserStreak(user) {
  // Asegurar estructura de datos
  if (!gamification[user].frozenDays) gamification[user].frozenDays = [];
  if (!gamification[user].lastReset) gamification[user].lastReset = 0;

  // SCHEDULE de días requeridos por usuario
  // Facu: Lunes(1) a Viernes(5)
  // Alma: Lunes(1), Miércoles(3), Viernes(5)
  const SCHEDULE = {
    facu: [1, 2, 3, 4, 5], // L-M-M-J-V
    alma: [1, 3, 5], // L-M-V
  };

  // HOTFIX: Corregir freeze erróneo del 22/01 para Facu
  if (user === "facu") {
    const badDate = "2026-01-22";
    const idx = gamification.facu.frozenDays.indexOf(badDate);
    if (idx > -1) {
      gamification.facu.frozenDays.splice(idx, 1);
      // No guardamos inmediatamente para no saturar, se guardará al final si cambió algo más
      // o la próxima vez que se persista.
    }
  }

  // 1. NORMALIZAR FECHAS DEL HISTORIAL
  const userDates = new Set();
  const lastReset = gamification[user].lastReset || 0;

  Object.keys(trainingHistory).forEach((key) => {
    // Verificar que el usuario entrenó y no está borrado
    if (trainingHistory[key][user] && !trainingHistory[key].deleted) {
      // Parsear fecha
      const ymdRegex = /^\d{4}-\d{2}-\d{2}$/;
      let dateObj;
      let normalizedKey;

      if (ymdRegex.test(key)) {
        normalizedKey = key;
        const [y, m, d] = key.split("-").map(Number);
        dateObj = new Date(y, m - 1, d);
      } else {
        dateObj = new Date(key);
        if (!isNaN(dateObj)) {
          normalizedKey = getDateKey(dateObj);
        }
      }

      // Verificar que la fecha es posterior al último reset
      if (normalizedKey && dateObj && dateObj.getTime() >= lastReset) {
        userDates.add(normalizedKey);
      }
    }
  });

  // 2. INICIALIZAR CONTADOR
  let streak = 0;
  let stateChanged = false;

  // 3. VERIFICAR SI ENTRENÓ HOY
  const today = new Date();
  const todayKey = getDateKey(today);

  if (userDates.has(todayKey)) {
    streak++; // Si entrenó hoy, la racha empieza en 1
  }

  // 4. ITERAR HACIA ATRÁS (365 días máximo)
  for (let i = 1; i < 365; i++) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const key = getDateKey(d);
    const dayOfWeek = d.getDay(); // 0=Dom, 6=Sáb

    // 4a. SI ENTRENÓ: Sumar 1 a la racha
    if (userDates.has(key)) {
      streak++;
      continue;
    }

    // 4b. NO ENTRENÓ - Verificar si es fin de semana (Sáb/Dom)
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    if (isWeekend) {
      // ✅ FIN DE SEMANA: No rompe la racha, continuar
      continue;
    }

    // 4c. NO ENTRENÓ - Verificar si es día requerido según SCHEDULE
    const isRequired = SCHEDULE[user].includes(dayOfWeek);

    if (!isRequired) {
      // ✅ DÍA NO REQUERIDO para este usuario: No rompe la racha
      continue;
    }

    // 4d. ES DÍA REQUERIDO SIN ENTRENAMIENTO - Verificar freezes
    const alreadyFrozen = gamification[user].frozenDays.includes(key);

    if (alreadyFrozen) {
      // ✅ YA ESTABA CONGELADO: continuar sin romper racha
      continue;
    }

    // 4d. MODIFICADO: NO USAR FREEZE AUTOMÁTICAMENTE
    // Si llegamos acá, es un día requerido, no entrenado y no congelado.
    // La racha se rompe. El usuario deberá "rescatarla" manualmente si quiere.
    // La función checkForStreakRescue se encargará de ofrecer la opción.

    // ❌ ROMPER LA RACHA
    break;
  }

  // 5. GUARDAR RESULTADO
  gamification[user].streak = streak;

  if (stateChanged) {
    saveToCloud();
  }
}

// STREAK RESCUE LOGIC
let rescueTargetUser = null;
let rescueTargetDate = null;

function checkForStreakRescue(user) {
  // Solo si tiene freezes disponibles
  if (gamification[user].freezes <= 0) return;

  // Analizar solo la primera ausencia que rompió la racha
  const today = new Date();
  const todayKey = getDateKey(today);
  const SCHEDULE = {
    facu: [1, 2, 3, 4, 5],
    alma: [1, 3, 5],
  };

  // No repetir el aviso el mismo día
  if (gamification[user].lastRescuePromptDate === todayKey) return;

  // Buscar el último día entrenado antes de hoy
  let lastTrainingDate = null;
  Object.keys(trainingHistory).forEach((hKey) => {
    if (!trainingHistory[hKey][user] || trainingHistory[hKey].deleted) return;

    const d = new Date(hKey);
    if (isNaN(d) || d >= today) return;

    if (!lastTrainingDate || d > lastTrainingDate) {
      lastTrainingDate = d;
    }
  });

  if (!lastTrainingDate) return;

  // Encontrar el primer día requerido no entrenado después de ese último entrenamiento
  const firstMissedDate = new Date(lastTrainingDate);
  firstMissedDate.setDate(firstMissedDate.getDate() + 1);

  while (firstMissedDate < today) {
    const key = getDateKey(firstMissedDate);
    const dayOfWeek = firstMissedDate.getDay();

    if (dayOfWeek !== 0 && dayOfWeek !== 6 && SCHEDULE[user].includes(dayOfWeek)) {
      const alreadyFrozen = gamification[user].frozenDays.includes(key);
      const trained = !!(trainingHistory[key] && trainingHistory[key][user] && !trainingHistory[key].deleted);

      if (!trained && !alreadyFrozen) {
        const rescueDeadline = new Date(firstMissedDate);
        rescueDeadline.setDate(rescueDeadline.getDate() + 1);

        // Solo ofrecer el rescate el día inmediatamente posterior a la pérdida
        if (getDateKey(rescueDeadline) === todayKey) {
          gamification[user].lastRescuePromptDate = todayKey;
          saveToCloud();
          openRescueModal(user, key);
        }
        return;
      }
    }

    firstMissedDate.setDate(firstMissedDate.getDate() + 1);
  }
}

function openRescueModal(user, dateKey) {
  // Evitar abrir si ya está abierto o si ya declinó (podríamos guardar estado de sesión)
  if (!document.getElementById("rescue-modal").classList.contains("hidden"))
    return;

  // Si el usuario ya dijo "no" en esta sesión, no molestar (opcional, por ahora molestamos)

  rescueTargetUser = user;
  rescueTargetDate = dateKey;

  const modal = document.getElementById("rescue-modal");
  const content = document.getElementById("rescue-modal-content");
  const dateSpan = document.getElementById("rescue-date");
  const streakSpan = document.getElementById("rescue-streak-val");
  const remainingSpan = document.getElementById("rescue-remaining");

  // Formatear fecha
  const parts = dateKey.split("-");
  const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
  const options = { weekday: "long", day: "numeric", month: "long" };
  dateSpan.innerText = dateObj.toLocaleDateString("es-AR", options);

  // Deducir cuánto salvaría (Racha potencial)
  // Esto es complejo calcular sin simular. Pondremos "tu racha" genérico o el valor actual + lo perdido.
  // Simplificación: Mostramos "tu racha".
  streakSpan.innerText = "tu racha";

  remainingSpan.innerText = gamification[user].freezes;

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  setTimeout(() => {
    content.classList.remove("scale-95", "opacity-0");
    content.classList.add("scale-100", "opacity-100");
  }, 10);

  // Event listener para confirmar
  const btn = document.getElementById("btn-confirm-rescue");
  btn.onclick = confirmRescue;
}

function closeRescueModal() {
  const modal = document.getElementById("rescue-modal");
  const content = document.getElementById("rescue-modal-content");

  content.classList.remove("scale-100", "opacity-100");
  content.classList.add("scale-95", "opacity-0");

  setTimeout(() => {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    rescueTargetUser = null;
    rescueTargetDate = null;
  }, 300);
}

function confirmRescue() {
  if (!rescueTargetUser || !rescueTargetDate) return;

  // 1. Descontar Freeze
  if (gamification[rescueTargetUser].freezes > 0) {
    gamification[rescueTargetUser].freezes--;

    // 2. Agregar a FrozenDays
    gamification[rescueTargetUser].frozenDays.push(rescueTargetDate);

    // 3. Guardar, Cerrar y Actualizar
    saveToCloud();

    showToast("shield-check", "text-cyan-400", "¡Racha salvada con éxito!");
    closeRescueModal();
    updateGamificationUI(); // Esto recalculará la racha considerando el nuevo frozen day
  }
}

function buyFreeze(user) {
  const COST = 500;
  if (gamification[user].points >= COST) {
    gamification[user].points -= COST;
    gamification[user].freezes++;
    saveToCloud();
    updateGamificationUI();
    // Update Shop UI if open
    openShopModal(user);
    showToast("shield-check", "text-cyan-400", "¡Protector de Racha comprado!");
  } else {
    showToast("ban", "text-red-400", "Puntos insuficientes (Req: 500)");
  }
}

window.updateGamificationUI = updateGamificationUI;
window.buyFreeze = buyFreeze;
// Call on init
window.updateStreak = updateGamificationUI;

// --- SHOP MODAL ---
function openShopModal(user) {
  const modal = document.getElementById("shop-modal");
  const title = document.getElementById("shop-user-title");
  const btn = document.getElementById("shop-buy-btn");
  const duoSlots = typeof resolveActiveDuoSlots === "function"
    ? resolveActiveDuoSlots()
    : { primary: { label: "Facu" }, secondary: { label: "Alma" } };
  const label = user === "alma" ? (duoSlots?.secondary?.label || "Alma") : (duoSlots?.primary?.label || "Facu");

  const points = gamification[user].points;
  title.textContent = `${label.toUpperCase()} - ${points} GEMAS`;

  btn.onclick = () => buyFreeze(user);

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  safeCreateIcons();
}

function closeShopModal() {
  const modal = document.getElementById("shop-modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}
window.openShopModal = openShopModal;
window.closeShopModal = closeShopModal;
function closeHistoryDetailsModal() {
  const modal = document.getElementById("history-details-modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function showExerciseHistory(exerciseName) {
  const modal = document.getElementById("history-details-modal");
  const title = document.getElementById("hist-modal-title");
  const content = document.getElementById("hist-modal-content");

  title.textContent = exerciseName;
  content.innerHTML =
    '<div class="flex justify-center p-4"><div class="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div></div>';

  modal.classList.remove("hidden");
  modal.classList.add("flex");

  // Logic to find history
  setTimeout(() => {
    let historyItems = [];

    // 1. Find the Indices for this exercise to generate keys
    let targetTab = -1;
    let targetExIdx = -1;
    let setsCount = 0;
    let exerciseObj = null;

    routineData.forEach((day, tIdx) => {
      day.exercises.forEach((ex, eIdx) => {
        if (ex.name === exerciseName) {
          targetTab = tIdx;
          targetExIdx = eIdx;
          setsCount = parseInt(ex.sets) || 3;
          exerciseObj = ex;
        }
      });
    });

    if (targetTab === -1) {
      content.innerHTML =
        '<div class="text-center text-slate-500">No se encontró el ejercicio.</div>';
      return;
    }

    const repsVal = parseReps(exerciseObj ? exerciseObj.reps : "10");
    
    // First pass: Find All-Time Personal Records (PR) for this exercise using Epley 1RM
    let facuAllTimePR = 0;
    let almaAllTimePR = 0;

    // Scan today's/current session values
    for (let s = 0; s < setsCount; s++) {
      const key = `${targetTab}-${targetExIdx}-${s}`;
      const w = setWeights[key];
      if (w) {
        if (w.facu) {
          const oneRM = Math.round(parseFloat(w.facu) * (1 + repsVal / 30));
          if (oneRM > facuAllTimePR) facuAllTimePR = oneRM;
        }
        if (w.alma) {
          const oneRM = Math.round(parseFloat(w.alma) * (1 + repsVal / 30));
          if (oneRM > almaAllTimePR) almaAllTimePR = oneRM;
        }
      }
    }

    // Scan historical series using the identity recorded for each session.
    Object.values(trainingHistory).forEach((record) => {
      for (const slot of ["facu", "alma"]) {
        for (const key of RoutineBuilder.historyKeys(record, "weights", slot, exerciseObj, targetTab, targetExIdx)) {
          const weight = parseFloat(record.weights[key]?.[slot]);
          if (!weight) continue;
          const oneRM = Math.round(weight * (1 + repsVal / 30));
          if (slot === "facu") facuAllTimePR = Math.max(facuAllTimePR, oneRM);
          else almaAllTimePR = Math.max(almaAllTimePR, oneRM);
        }
      }
    });

    // 1.5 CHECK CURRENT SESSION (TODAY/NOW)
    let todayHasData = false;
    let todayFacuWeights = [];
    let todayAlmaWeights = [];
    let todayFacuMax1RM = 0;
    let todayAlmaMax1RM = 0;
    
    for (let s = 0; s < setsCount; s++) {
      const key = `${targetTab}-${targetExIdx}-${s}`;
      const w = setWeights[key];
      if (w) {
        if (w.facu) {
          todayFacuWeights.push(w.facu);
          todayHasData = true;
          const oneRM = Math.round(parseFloat(w.facu) * (1 + repsVal / 30));
          if (oneRM > todayFacuMax1RM) todayFacuMax1RM = oneRM;
        }
        if (w.alma) {
          todayAlmaWeights.push(w.alma);
          todayHasData = true;
          const oneRM = Math.round(parseFloat(w.alma) * (1 + repsVal / 30));
          if (oneRM > todayAlmaMax1RM) todayAlmaMax1RM = oneRM;
        }
      }
    }

    if (todayHasData) {
      historyItems.push({
        date: "Hoy (Progreso)",
        facu: todayFacuWeights.join(" - "),
        alma: todayAlmaWeights.join(" - "),
        facu1RM: todayFacuMax1RM,
        alma1RM: todayAlmaMax1RM,
        isToday: true, // Optional flag for styling
      });
    }

    // 2. Scan History
    // Sort dates descending
    const dates = Object.keys(trainingHistory).sort(
      (a, b) => new Date(b) - new Date(a),
    );

    dates.forEach((date) => {
      const dayRecord = trainingHistory[date];
      if (!dayRecord || !dayRecord.weights) return;

      // Check if we have data for this exercise
      let hasData = false;
      let facuWeights = [];
      let almaWeights = [];
      let facuMax1RM = 0;
      let almaMax1RM = 0;

      for (const slot of ["facu", "alma"]) {
        for (const key of RoutineBuilder.historyKeys(dayRecord, "weights", slot, exerciseObj, targetTab, targetExIdx)) {
          const weight = dayRecord.weights[key]?.[slot];
          if (!weight) continue;
          hasData = true;
          const oneRM = Math.round(parseFloat(weight) * (1 + repsVal / 30));
          if (slot === "facu") {
            facuWeights.push(weight);
            facuMax1RM = Math.max(facuMax1RM, oneRM);
          } else {
            almaWeights.push(weight);
            almaMax1RM = Math.max(almaMax1RM, oneRM);
          }
        }
      }

      if (hasData) {
        // Format Date
        // Fix: Parse manually to avoid timezone shift
        const [y, m, d] = date.split("-").map(Number);
        const dateObj = new Date(y, m - 1, d);

        const dateStr = dateObj.toLocaleDateString("es-AR", {
          day: "numeric",
          month: "short",
        });

        historyItems.push({
          date: dateStr,
          facu: facuWeights.join(" - "),
          alma: almaWeights.join(" - "),
          facu1RM: facuMax1RM,
          alma1RM: almaMax1RM,
        });
      }
    });

    // 3. Render
    if (historyItems.length === 0) {
      content.innerHTML =
        '<div class="text-center text-slate-500 py-8">No hay registros de peso anteriores para este ejercicio.</div>';
    } else {
      const duoSlots = typeof resolveActiveDuoSlots === "function"
        ? resolveActiveDuoSlots()
        : { primary: { label: "Facu" }, secondary: { label: "Alma" } };
      const showSecondaryCol = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : true;
      const primaryColLabel = duoSlots?.primary?.label || "Facu";
      const secondaryColLabel = duoSlots?.secondary?.label || "Alma";

      let html = `<div class="space-y-3">`; // Add container with spacing
      historyItems.forEach((item) => {
        // Highlight "Today" item
        const borderClass = item.isToday
          ? "border-emerald-500/50 bg-emerald-900/10"
          : "border-slate-800 bg-slate-950/50";
        const dateColor = item.isToday ? "text-emerald-400" : "text-slate-400";

        // Determine if this set is the all-time PR
        const isFacuPR = item.facu1RM > 0 && item.facu1RM === facuAllTimePR;
        const facuPRBadge = isFacuPR ? '<span class="pr-badge alltime ml-1.5"><i data-lucide="trophy" class="w-2.5 h-2.5"></i> PR</span>' : '';
        const facuPRPercent = facuAllTimePR > 0 ? Math.min(100, Math.round((item.facu1RM / facuAllTimePR) * 100)) : 0;

        const isAlmaPR = item.alma1RM > 0 && item.alma1RM === almaAllTimePR;
        const almaPRBadge = isAlmaPR ? '<span class="pr-badge alltime ml-1.5"><i data-lucide="trophy" class="w-2.5 h-2.5"></i> PR</span>' : '';
        const almaPRPercent = almaAllTimePR > 0 ? Math.min(100, Math.round((item.alma1RM / almaAllTimePR) * 100)) : 0;

        html += `
                <div class="${borderClass} p-4 rounded-xl border flex items-center justify-between transition-all shadow-[2px_2px_0_#000]">
                    <div class="${dateColor} font-bold text-sm w-20 flex flex-col gap-0.5">
                      <span>${escapeHTML(item.date)}</span>
                      <span class="text-[9px] text-slate-500 font-mono">reps: ~${repsVal}</span>
                    </div>
                    <div class="flex-1 px-2 border-l border-slate-700 ml-2 grid ${showSecondaryCol ? "grid-cols-2 gap-4" : "grid-cols-1"}">
                        <div class="flex flex-col">
                            <span class="text-[10px] text-blue-500 font-bold uppercase flex items-center gap-1">${escapeHTML(primaryColLabel)} ${facuPRBadge}</span>
                            <span class="text-slate-200 font-mono text-sm">${escapeHTML(item.facu || "-")}</span>
                            ${item.facu1RM ? `
                              <span class="text-[10px] text-slate-400 font-mono mt-0.5">Est. 1RM: <b>${item.facu1RM} kg</b></span>
                              <div class="pr-progress-track" title="${facuPRPercent}% de tu PR (${facuAllTimePR} kg)">
                                <div class="pr-progress-bar facu" style="width: ${facuPRPercent}%"></div>
                              </div>
                            ` : ''}
                        </div>
                        ${showSecondaryCol ? `
                        <div class="flex flex-col">
                            <span class="text-[10px] text-pink-500 font-bold uppercase flex items-center gap-1">${escapeHTML(secondaryColLabel)} ${almaPRBadge}</span>
                            <span class="text-slate-200 font-mono text-sm">${escapeHTML(item.alma || "-")}</span>
                            ${item.alma1RM ? `
                              <span class="text-[10px] text-slate-400 font-mono mt-0.5">Est. 1RM: <b>${item.alma1RM} kg</b></span>
                              <div class="pr-progress-track" title="${almaPRPercent}% de tu PR (${almaAllTimePR} kg)">
                                <div class="pr-progress-bar alma" style="width: ${almaPRPercent}%"></div>
                              </div>
                            ` : ''}
                        </div>
                        ` : ''}
                    </div>
                </div>
            `;
      });
      html += `</div>`;
      content.innerHTML = html;
      safeCreateIcons();
    }
  }, 100); // Small delay for rendering
}

// Global
window.closeHistoryDetailsModal = closeHistoryDetailsModal;
window.showExerciseHistory = showExerciseHistory;

// --- MUSCLE MAP MODAL ---
function openMuscleMapModal(primary, secondary) {
  const modal = document.getElementById("muscle-map-modal");
  const container = document.getElementById("muscle-map-large-container");

  if (!modal || !container) return;

  // Fix Mobile Scrolling Clipping:
  // Remove vertical centering on mobile so tall content starts at top and flows down.
  // Keep centering on desktop where it fits side-by-side.
  container.classList.remove("items-center");
  container.classList.add("items-start", "md:items-center");

  // Reuse the SVG generation Logic
  const svgHTML = getMuscleMapSVG(primary, secondary);

  // Inject
  container.innerHTML = svgHTML;

  // Tweak styles for full size inside modal
  // We need to target the container div returned by getMuscleMapSVG
  const wrapper = container.firstElementChild;
  if (wrapper) {
    // Remove the restrictive height classes from the small view
    wrapper.classList.remove("h-56", "gap-2", "py-2");

    // Add classes for the large view: Responsive Layout
    // Mobile: Flex-col (stacked), nice and wide
    // Desktop: Flex-row (side-by-side), constrained by height
    wrapper.classList.add(
      "flex-col",
      "md:flex-row",
      "gap-6",
      "items-center",
      "justify-center",
      "p-0",
      "w-full",
      "h-auto",
      "md:h-full",
    );

    // Target the SVGs inside to ensure they scale
    const svgs = wrapper.querySelectorAll("svg");
    svgs.forEach((svg) => {
      svg.classList.remove("drop-shadow-md");

      // Responsive constraints
      svg.classList.remove("h-full", "w-auto"); // clean old style
      svg.classList.add(
        "drop-shadow-2xl",
        "w-[85%]", // Mobile: 85% width
        "md:w-auto", // Desktop: Width auto
        "h-auto", // Mobile: Height auto
        "md:h-[95%]", // Desktop: almost full height
      );

      svg.removeAttribute("viewBox");
      svg.setAttribute("viewBox", "0 0 400 780"); // Match the Atlas coordinate system
    });
  }

  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeMuscleMapModal() {
  const modal = document.getElementById("muscle-map-modal");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
}

// Ensure global scope access
window.openMuscleMapModal = openMuscleMapModal;
window.closeMuscleMapModal = closeMuscleMapModal;

// --- MANUAL HISTORICAL DATA ENTRY ---
// Use this function from the browser console to add past training days
// It uses the weights you currently have in the routine inputs!
// Example: addHistoricalTraining("2026-01-14", "both")
// Parameters:
//   date: "YYYY-MM-DD" format
//   who: "facu", "alma", or "both"
function addHistoricalTraining(date, who) {
  if (!date || !who) {
    console.error(
      "Usage: addHistoricalTraining('2026-01-14', 'facu'|'alma'|'both')",
    );
    return;
  }

  // Get current weights from localStorage (the ones you've filled in today)
  const currentWeights =
    JSON.parse(localStorage.getItem("gymRoutineWeights")) || {};

  if (Object.keys(currentWeights).length === 0) {
    console.warn(
      "⚠️ No hay pesos guardados. Primero cargá tus pesos en la rutina de hoy y volvé a ejecutar.",
    );
    return;
  }

  if (!trainingHistory[date]) {
    trainingHistory[date] = { alma: false, facu: false, weights: {} };
  }

  if (who === "facu" || who === "both") {
    trainingHistory[date].facu = true;
  }
  if (who === "alma" || who === "both") {
    trainingHistory[date].alma = true;
  }

  // Copy current weights to this historical date
  Object.keys(currentWeights).forEach((key) => {
    if (!trainingHistory[date].weights[key]) {
      trainingHistory[date].weights[key] = {};
    }

    if ((who === "facu" || who === "both") && currentWeights[key].facu) {
      trainingHistory[date].weights[key].facu = currentWeights[key].facu;
    }
    if ((who === "alma" || who === "both") && currentWeights[key].alma) {
      trainingHistory[date].weights[key].alma = currentWeights[key].alma;
    }
  });

  localStorage.setItem("gymTrainingHistory", JSON.stringify(trainingHistory));

  // Calculate volume for confirmation
  let volFacu = 0,
    volAlma = 0;
  Object.values(trainingHistory[date].weights).forEach((w) => {
    volFacu += (parseInt(w.facu) || 0) * 10;
    volAlma += (parseInt(w.alma) || 0) * 10;
  });

  const volMsg =
    who === "both"
      ? `Facu: ${volFacu}kg, Alma: ${volAlma}kg`
      : who === "facu"
        ? `${volFacu}kg`
        : `${volAlma}kg`;
  console.log(
    `✅ Entrenamiento añadido: ${date} (${who}) - Volumen: ${volMsg}`,
  );

  // Refresh UI if on relevant views
  if (currentView === "history") renderCalendar();
  if (currentView === "stats") renderCharts();
}

// Bulk add helper - adds multiple days at once using current weights
// Example: addBulkHistory(["2026-01-08", "2026-01-09", "2026-01-12"], "both")
function addBulkHistory(dates, who) {
  if (!Array.isArray(dates)) {
    console.error(
      "Usage: addBulkHistory(['2026-01-08', '2026-01-09'], 'both')",
    );
    return;
  }
  dates.forEach((date) => addHistoricalTraining(date, who));
  console.log(`\n✅ ${dates.length} entrenamientos añadidos para ${who}`);
}

window.addHistoricalTraining = addHistoricalTraining;
window.addBulkHistory = addBulkHistory;

// Init App

// --- ACHIEVEMENTS RENDER & LOGIC ---

let currentAchievementFilter = "Todos";

function filterAchievements(tier) {
  currentAchievementFilter = tier;

  // Update Buttons UI
  const buttons = document.querySelectorAll("#achievements-filter-tabs button");
  buttons.forEach((btn) => {
    if (btn.textContent.trim() === tier) {
      btn.className =
        "px-4 py-2 rounded-xl bg-slate-800 text-white border border-slate-700 font-bold text-sm whitespace-nowrap active-filter shadow-md shadow-slate-900/50";
      // Tint based on tier
      if (tier === "Común") btn.classList.add("text-slate-200");
      if (tier === "Raro")
        btn.classList.add("text-blue-400", "border-blue-500/30");
      if (tier === "Épico")
        btn.classList.add("text-purple-400", "border-purple-500/30");
      if (tier === "Legendario")
        btn.classList.add("text-amber-400", "border-amber-500/30");
    } else {
      btn.className =
        "px-4 py-2 rounded-xl bg-slate-900 text-slate-500 border border-slate-800 font-medium text-sm whitespace-nowrap hover:bg-slate-800 transition-colors";
    }
  });

  renderAchievements();
}

function renderAchievements() {
  const container = document.getElementById("achievements-grid");
  if (!container) return;
  container.innerHTML = "";

  const countBadge = document.getElementById("total-achievements-count");

  // Get combined unlocked achievements for counting
  const unlockedFacu = gamification.facu.achievements || [];
  const unlockedAlma = gamification.alma.achievements || [];
  const allUnlockedIDs = new Set([...unlockedFacu, ...unlockedAlma]);

  if (countBadge) {
    countBadge.textContent = `${allUnlockedIDs.size} / ${achievementsConfig.length}`;
  }

  // Filter
  let filtered = achievementsConfig;
  if (currentAchievementFilter !== "Todos") {
    filtered = achievementsConfig.filter(
      (a) => a.tier === currentAchievementFilter,
    );
  }

  filtered.forEach((ach) => {
    // Check status
    const facuHas = unlockedFacu.includes(ach.id);
    const almaHas = unlockedAlma.includes(ach.id);
    const isUnlocked = facuHas || almaHas;

    // Define Styles based on Tier
    let borderClass = "border-slate-800";
    let bgClass = "bg-slate-900";
    let iconColor = "text-slate-600";
    let opacity = "opacity-50 grayscale"; // Locked state default

    if (isUnlocked) {
      opacity = "opacity-100";
      switch (ach.tier) {
        case "Común":
          borderClass = "border-slate-600";
          iconColor = "text-slate-400";
          break;
        case "Raro":
          borderClass = "border-blue-500/50";
          bgClass = "bg-blue-900/10";
          iconColor = "text-blue-400";
          break;
        case "Épico":
          borderClass = "border-purple-500/50";
          bgClass = "bg-purple-900/10";
          iconColor = "text-purple-400";
          break;
        case "Legendario":
          borderClass = "border-amber-500/50";
          bgClass = "bg-amber-900/10";
          iconColor = "text-amber-400";
          break;
      }
    }

    // Determine badging who has it
    const showDuoAch = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : true;
    const duoSlotsAch = typeof resolveActiveDuoSlots === "function"
      ? resolveActiveDuoSlots()
      : { primary: { label: "Facu" }, secondary: { label: "Alma" } };
    let whoHasHTML = "";
    if (isUnlocked) {
      whoHasHTML = '<div class="flex items-center gap-1 mt-3 justify-center">';
      if (facuHas)
        whoHasHTML += `<i data-lucide="user" class="w-4 h-4 text-sky-400 inline" title="${escapeHTML(duoSlotsAch?.primary?.label || "Facu")} lo tiene"></i>`;
      if (showDuoAch && almaHas)
        whoHasHTML += `<i data-lucide="user" class="w-4 h-4 text-pink-400 inline" title="${escapeHTML(duoSlotsAch?.secondary?.label || "Alma")} lo tiene"></i>`;
      whoHasHTML += "</div>";
    } else {
      whoHasHTML = '<div class="h-4 mt-3 opacity-0">.</div>'; // Spacer
    }

    const html = `
      <div class="relative p-4 rounded-2xl border ${borderClass} ${bgClass} flex flex-col items-center text-center transition-all duration-300 ${opacity} hover:scale-[1.02]">
          ${isUnlocked ? `<div class="absolute top-2 right-2 text-[10px] uppercase font-bold tracking-wider ${iconColor}">${ach.tier}</div>` : ""}
          
          <div class="w-12 h-12 rounded-full bg-slate-950 flex items-center justify-center mb-3 border border-slate-800">
             <i data-lucide="${ach.icon}" class="w-6 h-6 ${isUnlocked ? iconColor : "text-slate-700"}"></i>
          </div>
          
          <h3 class="font-bold text-white text-sm mb-1 line-clamp-1" title="${ach.title}">${ach.title}</h3>
          <p class="text-xs text-slate-500 line-clamp-2 leading-tight">${ach.desc}</p>
          
          ${whoHasHTML}
      </div>
    `;
    container.innerHTML += html;
  });

  safeCreateIcons();
}

window.filterAchievements = filterAchievements;
window.renderAchievements = renderAchievements;

// Init App
onReady(() => {
  const achievementsBtn = Array.from(document.querySelectorAll("button")).find(
    (b) => b.textContent.includes("Logros"),
  );
  if (achievementsBtn) {
    achievementsBtn.addEventListener("click", () => {
      setTimeout(renderAchievements, 100); // Small delay to ensure view visible
    });
  }
  init();
});

// --- REAL WEATHER IMPLEMENTATION ---

function initWeather() {
  const weatherElements = {
    headerTemp: document.getElementById("weather-temp-header"),
    sidebarTemp: document.getElementById("sidebar-temp"),
    headerContainer: document.getElementById("header-weather"),
    sidebarContainer: document.getElementById("sidebar-weather"),
  };

  if (!navigator.geolocation) {
    console.log("Geolocalización no soportada por el navegador.");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      fetchWeather(latitude, longitude, weatherElements);
    },
    (error) => {
      console.warn("Permiso de ubicación denegado o error:", error);
      // Fallback opcional o dejar oculto
    },
    { timeout: 10000 },
  );
}

async function fetchWeather(lat, lon, elements) {
  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`,
    );

    if (!response.ok) throw new Error("Error en API de clima");

    const data = await response.json();
    const temp = Math.round(data.current_weather.temperature);

    updateWeatherUI(`${temp}°C`, elements);
    console.log(`🌤️ Clima actualizado: ${temp}°C (${lat}, ${lon})`);
  } catch (error) {
    console.error("Error obteniendo datos del clima:", error);
  }
}

function updateWeatherUI(tempText, elements) {
  if (!elements) return;
  // Actualizar Header
  if (elements.headerTemp) elements.headerTemp.textContent = tempText;
  if (elements.headerContainer) {
    elements.headerContainer.classList.remove("hidden");
    elements.headerContainer.classList.add("flex");
  }

  // Actualizar Sidebar
  if (elements.sidebarTemp) elements.sidebarTemp.textContent = tempText;
  if (elements.sidebarContainer) {
    elements.sidebarContainer.classList.remove("hidden");
    elements.sidebarContainer.classList.add("flex");
  }
}

// Iniciar clima al cargar
onReady(initWeather);

// --- SPLASH SCREEN DISMISSAL (GUARANTEED DISMISSAL) ---
function dismissSplashScreen() {
  const splash = document.getElementById("splash-screen");
  if (splash) {
    splash.style.transition = "opacity 0.4s ease";
    splash.style.opacity = "0";
    splash.style.pointerEvents = "none";
    setTimeout(() => {
      splash.style.display = "none";
      try { splash.remove(); } catch (e) {}
      if (typeof checkPromptWhoTrainsToday === "function") {
        checkPromptWhoTrainsToday();
      }
    }, 400);
  } else {
    if (typeof checkPromptWhoTrainsToday === "function") {
      checkPromptWhoTrainsToday();
    }
  }
}

onReady(() => {
  setTimeout(dismissSplashScreen, 300);
});

// Failsafe timer (always removes splash after 1.2s even if DOM events were delayed)
setTimeout(dismissSplashScreen, 1200);

// --- MULTIPLE ROUTINES MANAGER FUNCTIONS ---

function openRoutinesManagerModal() {
  const modal = document.getElementById("routines-manager-modal");
  if (modal) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    try {
      renderRoutinesList();
    } catch (error) {
      console.error("Error rendering routines list:", error);
      const container = document.getElementById("routines-list-container");
      if (container) {
        container.innerHTML = `
          <div class="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-sm">
            No se pudo cargar la lista de rutinas. Recargá la app o revisá los datos guardados.
          </div>
        `;
      }
    }
  }
}

function closeRoutinesManagerModal() {
  const modal = document.getElementById("routines-manager-modal");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
}

function routineOwnerId() {
  return getStoredAuthSession()?.user?.id || getCloudUserId();
}

function canViewPartnerRoutine(routine) {
  return duoState?.training_mode === "duo" && Boolean(duoState.partner?.id) &&
    String(routine.userId || routine.user_id) === String(duoState.partner.id);
}

function routineElement(tag, text, className) {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function routineButton(text, action, className) {
  const button = routineElement("button", text, className);
  button.type = "button";
  button.addEventListener("click", action);
  return button;
}

function renderRoutinesList() {
  const container = document.getElementById("routines-list-container");
  if (!container) return;
  container.replaceChildren();
  for (const routine of routinesList) {
    const own = RoutineBuilder.ownsRoutine(routine, routineOwnerId());
    if (!own && !canViewPartnerRoutine(routine)) continue;
    const card = routineElement("article", null, "routine-card");
    const actions = routineElement("div", null, "routine-actions");
    card.append(routineElement("h3", routine.name));
    if (!own) {
      card.append(routineElement("small", "Rutina de tu pareja · Solo lectura"));
      actions.append(routineButton("Ver rutina", () => openRoutineBuilder(routine.id)));
    } else {
      if (routine.id === activeRoutineId) card.append(routineElement("small", "Activa"));
      else actions.append(routineButton("Activar", () => selectActiveRoutine(routine.id)));
      actions.append(routineButton(routine.isBase ? "Ver rutina" : "Editar", () => openRoutineBuilder(routine.id)));
      actions.append(routineButton("Duplicar", () => openRoutineBuilder(routine.id, true)));
      if (!routine.isBase) actions.append(routineButton("Eliminar", () => deleteRoutine(routine.id), "routine-danger"));
    }
    card.append(actions);
    container.append(card);
  }
  if (!container.childElementCount) container.append(routineElement("p", "No hay rutinas guardadas."));
}

let routineWorkbench = null;

function routineDialog() {
  return document.getElementById("routine-workbench");
}

function routineStatus(message = "") {
  const status = document.getElementById("routine-workbench-status");
  status.textContent = message;
  status.hidden = !message;
}

function showRoutineWorkbench(panel) {
  closeRoutinesManagerModal();
  const dialog = routineDialog();
  routineWorkbench = { ...panel, custom: [], owner: routineOwnerId() };
  dialog.onclose = () => {
    if (!dialog.open) routineWorkbench = null;
  };
  renderRoutineWorkbench();
  if (!dialog.open) dialog.showModal();
}

function openRoutineBuilderDraft(draft, { activateOnSave = true } = {}) {
  if (!draft || typeof draft !== "object") return;
  showRoutineWorkbench({
    view: "editor",
    draft: JSON.parse(JSON.stringify(draft)),
    readOnly: false,
    partner: false,
    origins: null,
    day: 0,
    activateOnSave: Boolean(activateOnSave),
  });
}

function openRoutineBuilder(id, duplicate = false) {
  const existing = id ? routinesList.find((routine) => routine.id === id) : null;
  if (id && !existing) return;
  const own = !existing || RoutineBuilder.ownsRoutine(existing, routineOwnerId());
  if (!own && (duplicate || !canViewPartnerRoutine(existing))) return;
  const readOnly = !own || Boolean(existing?.isBase && !duplicate);
  const draft = duplicate
    ? RoutineBuilder.copyRoutine(existing)
    : existing
      ? JSON.parse(JSON.stringify(existing))
      : { name: "", source: "manual", data: [RoutineBuilder.createDay("Día 1")] };
  const origins = existing && !duplicate ? RoutineBuilder.capturePositions(draft.data) : null;
  showRoutineWorkbench({ view: "editor", draft, readOnly, partner: !own, origins, day: 0 });
}

function openExerciseLibrary() {
  showRoutineWorkbench({ view: "catalog" });
  loadCustomExercises(routineWorkbench);
}

function openRoutineTemplates() {
  showRoutineWorkbench({ view: "templates", template: CatalogCore.getRoutineTemplates()[0] });
}

function routineField(label, control) {
  const wrapper = routineElement("label", null, "routine-field");
  wrapper.append(routineElement("span", label), control);
  return wrapper;
}

function routineText(value, limit, onInput) {
  const input = routineElement("input");
  input.type = "text";
  input.maxLength = limit;
  input.value = value ?? "";
  if (onInput) input.addEventListener("input", () => onInput(input.value));
  return input;
}

function routineSelect(label, options, value, onChange) {
  const select = routineElement("select");
  for (const [code, name] of options) {
    const option = routineElement("option", name);
    option.value = code;
    select.append(option);
  }
  select.value = value;
  if (onChange) select.addEventListener("change", () => onChange(select.value));
  return routineField(label, select);
}

function routineCodeLabel(code) {
  return ({
    pierna_gluteo: "Piernas y glúteos",
    hombros_trapecios: "Hombros y trapecios",
    biceps_antebrazo: "Bíceps y antebrazos",
    triceps: "Tríceps",
    maquina: "Máquina",
    peso_corporal: "Peso corporal",
    traccion: "Tracción",
  })[code] || String(code ?? "").replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());
}

function routineOptions(codes) {
  return codes.map((code) => [code, routineCodeLabel(code)]);
}

function renderRoutineWorkbench() {
  const panel = routineWorkbench;
  if (!panel) return;
  const body = document.getElementById("routine-workbench-body");
  const titles = { editor: panel.readOnly ? panel.draft.name : "Constructor de rutinas", catalog: "Biblioteca de ejercicios", templates: "Plantillas de rutinas", custom: "Ejercicio personalizado" };
  document.getElementById("routine-workbench-title").textContent = titles[panel.view];
  routineStatus(panel.message);
  body.replaceChildren();
  if (panel.view === "editor") renderRoutineEditor(panel, body);
  if (panel.view === "templates") renderRoutineTemplates(panel, body);
  if (panel.view === "catalog") renderExerciseCatalog(panel, body);
  if (panel.view === "custom") renderCustomExerciseForm(panel, body);
}

function renderRoutineTemplates(panel, body) {
  const templates = CatalogCore.getRoutineTemplates();
  body.append(routineSelect("Plantilla", templates.map(({ id, name }) => [id, name]), panel.template.id, (id) => {
    panel.template = templates.find((template) => template.id === id);
    renderRoutineWorkbench();
  }));
  const preview = RoutineBuilder.fromTemplate(panel.template);
  for (const day of preview.data) {
    const card = routineElement("section", null, "routine-card");
    const list = routineElement("ol");
    for (const exercise of day.exercises) {
      list.append(routineElement("li", exercise.exerciseName + " · " + exercise.sets + " × " + exercise.reps));
    }
    card.append(routineElement("h3", day.day), list);
    body.append(card);
  }
  body.append(routineButton("Usar plantilla", () => {
    panel.draft = preview;
    panel.day = 0;
    panel.activateOnSave = true;
    panel.view = "editor";
    renderRoutineWorkbench();
  }, "routine-primary"));
}

function renderRoutineEditor(panel, body) {
  const { draft, readOnly } = panel;
  const days = draft.data;
  const day = days[panel.day];
  if (!readOnly) {
    const name = routineText(draft.name, 100, (value) => { draft.name = value; });
    body.append(routineField("Nombre de la rutina", name));
  } else {
    body.append(routineElement("small", "Solo lectura"));
  }

  const validInputs = () => Array.from(body.querySelectorAll("input, textarea")).every((input) => input.reportValidity());
  if (days.length) {
    body.append(routineSelect("Día", days.map((entry, index) => [String(index), entry.day]), String(panel.day), (value) => {
      if (!validInputs()) return;
      panel.day = Number(value);
      renderRoutineWorkbench();
    }));
  }

  if (!readOnly) {
    const dayActions = routineElement("div", null, "routine-actions");
    dayActions.append(routineButton("Agregar día", () => {
      if (!validInputs()) return;
      days.push(RoutineBuilder.createDay("Día " + (days.length + 1)));
      panel.day = days.length - 1;
      renderRoutineWorkbench();
    }));
    if (day) {
      dayActions.append(routineButton("Duplicar día", () => {
        if (!validInputs()) return;
        panel.day = RoutineBuilder.duplicateDay(days, panel.day);
        renderRoutineWorkbench();
      }));
      dayActions.append(routineButton("Eliminar día", () => {
        if (!window.confirm("¿Eliminar este día del borrador?")) return;
        days.splice(panel.day, 1);
        panel.day = Math.max(0, panel.day - 1);
        renderRoutineWorkbench();
      }, "routine-danger"));
    }
    body.append(dayActions);
  }

  if (day && readOnly) {
    body.append(routineElement("h3", day.title));
    for (const exercise of day.exercises) {
      if (panel.partner && String(exercise.exerciseId || "").startsWith("custom-")) continue;
      const card = routineElement("article", null, "routine-card");
      card.append(routineElement("h3", exercise.exerciseName || exercise.name));
      card.append(routineElement("small", exercise.sets + " series · " + exercise.reps + " reps"));
      body.append(card);
    }
  }

  if (day && !readOnly) {
    const dayFields = routineElement("div", null, "routine-fields");
    dayFields.append(
      routineField("Nombre del día", routineText(day.day, 100, (value) => { day.day = value; })),
      routineField("Título", routineText(day.title, 100, (value) => { day.title = value; })),
    );
    body.append(dayFields);
    for (const [index, exercise] of day.exercises.entries()) {
      body.append(renderRoutineBlock(panel, day, exercise, index, validInputs));
    }
    body.append(routineButton("Agregar ejercicio", () => {
      if (validInputs()) openRoutineExercisePicker(panel, null);
    }));
  }

  if (!readOnly) {
    body.append(routineButton(panel.activateOnSave ? "Guardar y activar" : "Guardar rutina", () => {
      if (validInputs()) saveRoutineDraft(panel);
    }, "routine-primary"));
  }
}

function renderRoutineBlock(panel, day, exercise, index, validInputs) {
  const card = routineElement("article", null, "routine-card");
  const name = exercise.exerciseName || exercise.name;
  card.append(routineElement("h3", name));
  const fields = routineElement("div", null, "routine-fields");
  for (const [key, label, fallback, type] of [
    ["sets", "Series", 3, "number"],
    ["reps", "Repeticiones", "", "text"],
    ["restSec", "Descanso (s)", parseRestTime(exercise.notes || ""), "number"],
    ["targetWeight", "Peso objetivo (kg)", "", "number"],
    ["notes", "Nota técnica", "", "textarea"],
  ]) {
    const input = routineElement(type === "textarea" ? "textarea" : "input");
    if (type !== "textarea") input.type = type;
    if (type === "number") input.step = key === "targetWeight" ? "any" : "1";
    if (key === "notes") input.maxLength = 500;
    if (key === "reps") input.maxLength = 7;
    input.value = exercise[key] ?? fallback;
    input.addEventListener("input", () => {
      const result = RoutineBuilder.changePrescription(exercise, key, input.value);
      input.setCustomValidity(result.ok ? "" : result.error);
    });
    fields.append(routineField(label, input));
  }

  const actions = routineElement("div", null, "routine-actions");
  for (const [label, offset, disabled] of [["Subir", -1, index === 0], ["Bajar", 1, index === day.exercises.length - 1]]) {
    const button = routineButton(label, () => {
      if (!validInputs()) return;
      RoutineBuilder.moveExercise(day, index, offset);
      renderRoutineWorkbench();
    });
    button.disabled = disabled;
    button.setAttribute("aria-label", label + " " + name);
    actions.append(button);
  }

  const catalogExercise = CatalogCore.BASE_EXERCISES.find((entry) => entry.id === exercise.exerciseId)
    || CatalogCore.resolveExerciseByLegacyName(name);
  const muscle = exercise.muscleGroup || catalogExercise?.muscleGroup;
  if (muscle) actions.append(routineButton("Reemplazar", () => {
    if (validInputs()) openRoutineExercisePicker(panel, index, muscle);
  }));
  actions.append(routineButton("Quitar", () => {
    if (!window.confirm("¿Quitar " + name + " de este día?")) return;
    RoutineBuilder.removeExercise(day, index);
    renderRoutineWorkbench();
  }, "routine-danger"));
  card.append(fields, actions);
  return card;
}

function openRoutineExercisePicker(panel, index, muscleGroup = "") {
  panel.picker = { index, muscleGroup };
  panel.filters = { muscleGroup };
  panel.view = "catalog";
  panel.message = "";
  renderRoutineWorkbench();
  loadCustomExercises(panel);
}

function saveRoutineDraft(panel) {
  if (panel !== routineWorkbench || panel.readOnly || panel.owner !== routineOwnerId()) return;
  const draft = panel.draft;
  const existing = draft.id ? routinesList.find(({ id }) => id === draft.id) : null;
  if (draft.id && (!RoutineBuilder.canEditRoutine(existing, panel.owner) || deletingRoutines.has(draft.id))) return;
  const result = RoutineBuilder.validateDraft(draft);
  if (!result.ok) return routineStatus(result.error);
  const activate = panel.activateOnSave || existing?.id === activeRoutineId;
  if (activate && !window.confirm("¿Aplicar los cambios a la rutina activa?")) return;

  const saved = {
    ...result.value,
    id: existing?.id || "routine-" + panel.owner + "-" + makeRowId("manual"),
    userId: panel.owner,
    isBase: false,
    source: result.value.source || "manual",
    pendingRevision: makeRowId("routine-revision"),
  };
  if (existing) {
    preserveRoutineProgress(panel, existing);
    routinesList = routinesList.map((routine) => routine.id === existing.id ? saved : routine);
  } else {
    routinesList.push(saved);
  }
  localStorage.setItem("gymRoutinesList", JSON.stringify(routinesList));
  lastLocalChangeTime = Date.now();
  if (activate) selectActiveRoutine(saved.id);
  else scheduleCloudSync();
  routineDialog().close();
  openRoutinesManagerModal();
}

function preserveRoutineProgress(panel, routine) {
  if (!panel.origins) return;
  for (const prefix of ["gymRoutineSets_", "gymRoutineWeights_", "gymRoutineReps_"]) {
    const key = prefix + routine.id;
    const stored = localStorage.getItem(key);
    if (!stored) continue;
    const updated = RoutineBuilder.remapSets(JSON.parse(stored), panel.draft.data, panel.origins);
    localStorage.setItem(key, JSON.stringify(updated));
  }
}

async function routineApi(path, method = "GET", body) {
  const endpoint = getAuthApiEndpoint(path);
  const headers = getApiAuthHeaders();
  if (!headers.Authorization) throw new Error("Iniciá sesión para sincronizar tus cambios.");
  if (!endpoint) throw new Error("No hay un servidor configurado para sincronizar.");
  const response = await fetch(endpoint, {
    method,
    headers: body ? { ...headers, "Content-Type": "application/json" } : headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "No se pudo completar la operación.");
    error.status = response.status;
    throw error;
  }
  return data;
}

function activeWorkbench(panel) {
  return routineDialog().open && routineWorkbench === panel && panel.owner === routineOwnerId();
}

async function loadCustomExercises(panel) {
  if (panel.loading || panel.customLoaded || !getApiAuthHeaders().Authorization) return;
  panel.loading = true;
  try {
    const data = await routineApi("/api/exercises/custom");
    if (!activeWorkbench(panel)) return;
    panel.custom = Array.isArray(data.exercises) ? data.exercises : [];
    customExercisesCache = panel.custom;
    customExercisesCacheLoaded = true;
    panel.customLoaded = true;
  } catch (error) {
    if (activeWorkbench(panel)) panel.message = error.message;
  } finally {
    panel.loading = false;
    if (activeWorkbench(panel) && panel.view === "catalog") panel.refreshResults?.();
  }
}

function renderExerciseCatalog(panel, body) {
  const picker = panel.picker;
  const results = routineElement("div", null, "routine-stack");
  results.setAttribute("aria-live", "polite");
  const filters = panel.filters ||= {};
  const draw = () => {
    if (!activeWorkbench(panel) && routineDialog().open) return;
    const exercises = CatalogCore.searchExercises([...CatalogCore.BASE_EXERCISES, ...panel.custom], filters);
    results.replaceChildren();
    if (!exercises.length) results.append(routineElement("p", panel.loading ? "Cargando tus ejercicios…" : "No hay ejercicios para estos filtros."));
    for (const exercise of exercises) results.append(renderCatalogExercise(panel, exercise));
    routineStatus(panel.message);
  };
  panel.refreshResults = draw;

  const search = routineText(filters.query, 100, (query) => {
    filters.query = query;
    draw();
  });
  search.type = "search";
  const fields = routineElement("div", null, "routine-fields");
  const sourceOptions = [["", "Todos"], ["base", "Catálogo base"], ["custom", "Mis ejercicios"]];
  fields.append(
    routineField("Buscar ejercicios", search),
    routineSelect("Grupo muscular", [["", "Todos"], ...routineOptions(CatalogCore.MUSCLE_GROUPS)], filters.muscleGroup || "", (value) => {
      filters.muscleGroup = value;
      draw();
    }),
    routineSelect("Equipamiento", [["", "Todos"], ...routineOptions(CatalogCore.EQUIPMENT)], filters.equipment || "", (value) => {
      filters.equipment = value;
      draw();
    }),
    routineSelect("Origen", sourceOptions, filters.source || "", (value) => {
      filters.source = value;
      draw();
    }),
  );
  if (picker?.muscleGroup) fields.children[1].querySelector("select").disabled = true;

  const actions = routineElement("div", null, "routine-actions");
  if (picker) actions.append(routineButton("Volver al constructor", () => {
    panel.picker = null;
    panel.view = "editor";
    panel.message = "";
    renderRoutineWorkbench();
  }));
  if (getApiAuthHeaders().Authorization) actions.append(routineButton("Crear ejercicio", () => {
    panel.customExercise = null;
    panel.view = "custom";
    panel.message = "";
    renderRoutineWorkbench();
  }, "routine-primary"));

  body.append(fields, actions, results);
  draw();
}

function renderCatalogExercise(panel, exercise) {
  const card = routineElement("article", null, "routine-card routine-exercise-card");
  const isBase = CatalogCore.BASE_EXERCISES.includes(exercise);
  const thumbnail = routineElement(isBase ? "img" : "span", null, "routine-exercise-thumb");
  if (isBase) {
    thumbnail.loading = "lazy";
    thumbnail.src = exercise.image;
    thumbnail.alt = "";
  } else {
    thumbnail.textContent = exercise.name.slice(0, 2).toUpperCase();
    thumbnail.setAttribute("aria-hidden", "true");
  }
  const info = routineElement("div");
  info.append(
    routineElement("h3", exercise.name),
    routineElement("small", routineCodeLabel(exercise.muscleGroup) + " · " + routineCodeLabel(exercise.equipment)),
  );
  card.append(thumbnail, info);

  const actions = routineElement("div", null, "routine-actions");
  if (panel.picker) {
    actions.append(routineButton(panel.picker.index == null ? "Agregar" : "Reemplazar", () => selectCatalogExercise(panel, exercise), "routine-primary"));
  } else if (!isBase) {
    actions.append(routineButton("Editar", () => {
      panel.customExercise = exercise;
      panel.view = "custom";
      panel.message = "";
      renderRoutineWorkbench();
    }));
    actions.append(routineButton("Eliminar", () => deleteCustomExercise(panel, exercise), "routine-danger"));
  }
  if (actions.childElementCount) card.append(actions);
  return card;
}

function selectCatalogExercise(panel, exercise) {
  if (!activeWorkbench(panel) || panel.readOnly) return;
  const { index, muscleGroup } = panel.picker;
  const day = panel.draft.data[panel.day];
  if (index == null) RoutineBuilder.addExercise(day, exercise);
  else if (!RoutineBuilder.replaceExercise(day, index, exercise, muscleGroup)) {
    routineStatus("Revisá la prescripción del ejercicio antes de reemplazarlo.");
    return;
  }
  panel.view = "editor";
  panel.picker = null;
  panel.message = "";
  renderRoutineWorkbench();
}

function renderCustomExerciseForm(panel, body) {
  const exercise = panel.customExercise || {};
  const form = routineElement("form", null, "routine-stack");
  const fields = routineElement("div", null, "routine-fields");
  const name = routineText(exercise.name, 100);
  name.required = true;
  name.name = "name";
  fields.append(routineField("Nombre", name));

  for (const [key, label, options, value] of [
    ["muscleGroup", "Grupo muscular", routineOptions(CatalogCore.MUSCLE_GROUPS), exercise.muscleGroup || panel.picker?.muscleGroup],
    ["equipment", "Equipamiento", routineOptions(CatalogCore.EQUIPMENT), exercise.equipment],
    ["movementPattern", "Patrón", [["", "Sin especificar"], ...routineOptions(CatalogCore.MOVEMENT_PATTERNS)], exercise.movementPattern],
  ]) {
    const field = routineSelect(label, options, value || options[0][0]);
    const select = field.querySelector("select");
    select.name = key;
    if (key === "muscleGroup" && panel.picker?.muscleGroup) select.disabled = true;
    fields.append(field);
  }

  for (const [key, label, value, min, max] of [
    ["defaultSets", "Series", exercise.defaultSets ?? 3, 1, 20],
    ["defaultReps", "Repeticiones", exercise.defaultReps ?? "8-12"],
    ["defaultRestSec", "Descanso (s)", exercise.defaultRestSec ?? 90, 15, 600],
  ]) {
    const input = routineText(value, 7);
    input.name = key;
    input.required = true;
    if (min != null) {
      input.type = "number";
      input.min = min;
      input.max = max;
    }
    fields.append(routineField(label, input));
  }

  const notes = routineElement("textarea");
  notes.name = "notes";
  notes.maxLength = 500;
  notes.value = exercise.notes || "";

  const actions = routineElement("div", null, "routine-actions");
  const save = routineElement("button", "Guardar ejercicio", "routine-primary");
  save.type = "submit";
  actions.append(save, routineButton("Cancelar", () => {
    if (panel.saving) return;
    panel.view = "catalog";
    panel.message = "";
    renderRoutineWorkbench();
  }));
  form.append(fields, routineField("Nota técnica", notes), actions);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!activeWorkbench(panel) || panel.saving) return;
    const values = Object.fromEntries(new FormData(form));
    if (panel.picker?.muscleGroup) values.muscleGroup = panel.picker.muscleGroup;
    const checked = CatalogCore.validateCustomExercise(values);
    if (!checked.ok) return routineStatus(checked.error);
    panel.saving = save.disabled = true;
    try {
      const idPath = exercise.id ? "/" + encodeURIComponent(exercise.id) : "";
      const saved = (await routineApi("/api/exercises/custom" + idPath, exercise.id ? "PATCH" : "POST", checked.value)).exercise;
      if (!activeWorkbench(panel)) return;
      panel.custom = [...panel.custom.filter(({ id }) => id !== saved.id), saved];
      panel.view = "catalog";
      panel.message = "Ejercicio guardado.";
      if (panel.picker) selectCatalogExercise(panel, saved);
      else renderRoutineWorkbench();
    } catch (error) {
      if (activeWorkbench(panel)) routineStatus(error.message);
    } finally {
      panel.saving = save.disabled = false;
    }
  });
  body.append(form);
}

async function deleteCustomExercise(panel, exercise) {
  if (!activeWorkbench(panel) || panel.saving || !window.confirm("¿Eliminar " + exercise.name + " de tus ejercicios?")) return;
  panel.saving = true;
  try {
    await routineApi("/api/exercises/custom/" + encodeURIComponent(exercise.id), "DELETE");
    if (!activeWorkbench(panel)) return;
    panel.custom = panel.custom.filter(({ id }) => id !== exercise.id);
    panel.message = "Ejercicio eliminado.";
    renderRoutineWorkbench();
  } catch (error) {
    if (activeWorkbench(panel)) routineStatus(error.message);
  } finally {
    panel.saving = false;
  }
}

function selectActiveRoutine(id) {
  const targetRoutine = routinesList.find(r => r.id === id);
  if (!RoutineBuilder.ownsRoutine(targetRoutine, routineOwnerId())) {
    console.warn("Routine not found:", id);
    return;
  }

  activeRoutineId = id;
  localStorage.setItem("gymActiveRoutineId", id);
  
  // Set routineData global variable
  const activeRoutine = targetRoutine || routinesList[0];
  routineData = activeRoutine.data;
  
  // Reload weights and completed sets
  loadActiveRoutineState();
  
  // Re-render routines list
  renderRoutinesList();
  
  // Re-render tabs and training content
  renderTabs();
  renderContent();
  
  // Show toast/log
  logToScreen(`Rutina activa: "${activeRoutine.name}"`, "success");
  scheduleCloudSync();
}

function selectBaseRoutine() {
  selectActiveRoutine("routine-1");
}

function renameRoutine(id) {
  const routine = routinesList.find((entry) => entry.id === id);
  if (RoutineBuilder.canEditRoutine(routine, routineOwnerId())) openRoutineBuilder(id);
}

async function deleteRoutine(id) {
  const routine = routinesList.find((entry) => entry.id === id);
  const owner = routineOwnerId();
  if (deletingRoutines.size || !RoutineBuilder.canEditRoutine(routine, owner)) return;
  const fallback = routinesList.find((entry) => entry.id !== id && RoutineBuilder.ownsRoutine(entry, owner));
  if (id === activeRoutineId && !fallback) {
    window.alert("Creá otra rutina antes de eliminar la rutina activa.");
    return;
  }
  if (!window.confirm("¿Eliminar la rutina " + routine.name + "? El historial se conserva.")) return;
  deletingRoutines.add(id);
  try {
    await Promise.allSettled([...cloudSaveRequests]);
    if (owner !== routineOwnerId()) return;
    const endpoint = getAuthApiEndpoint("/api/state");
    const uid = getStoredAuthSession()?.user?.id;
    if (uid && endpoint) {
      try {
        await routineApi("/api/state?routine_id=" + encodeURIComponent(id), "DELETE");
      } catch (error) {
        if (error.status !== 404 || error.message !== "Rutina no disponible.") throw error;
      }
      if (owner !== routineOwnerId()) return;
    } else if (uid) {
      await directSupabaseFetch("routines?id=eq." + encodeURIComponent(id) + "&user_id=eq." + encodeURIComponent(uid) + "&is_base=eq.false", {
        method: "PATCH",
        body: JSON.stringify({ deleted_at: new Date().toISOString(), is_active: false }),
      });
      if (owner !== routineOwnerId()) return;
    }
    routinesList = routinesList.filter((entry) => entry.id !== id);
    localStorage.setItem("gymRoutinesList", JSON.stringify(routinesList));
    lastLocalChangeTime = Date.now();
    if (id === activeRoutineId && fallback) selectActiveRoutine(fallback.id);
    for (const prefix of ["gymRoutineSets_", "gymRoutineWeights_", "gymRoutineReps_"]) {
      localStorage.removeItem(prefix + id);
    }
    renderRoutinesList();
  } catch (error) {
    if (owner === routineOwnerId()) window.alert(error.message);
  } finally {
    deletingRoutines.delete(id);
  }
}

// --- AI ROUTINE GENERATOR (SERVER-BACKED) ---

var aiRoutineDraft = null;
var aiRoutineProvider = "";
var aiRoutineLoading = false;

function getAiRoutineCoreApi() {
  return typeof window !== "undefined" && window.AiRoutineCore ? window.AiRoutineCore : null;
}

function getAiRoutineGenerateEndpoint() {
  if (typeof getAuthApiEndpoint === "function") {
    return getAuthApiEndpoint("/api/routines/generate");
  }
  const base =
    typeof window !== "undefined" && typeof window.__CLOUD_API_URL__ === "string"
      ? window.__CLOUD_API_URL__.replace(/\/+$/, "")
      : "";
  return `${base}/api/routines/generate`;
}

function setAiRoutineError(message) {
  const el = document.getElementById("ai-routine-error");
  if (!el) return;
  const text = String(message || "").trim();
  el.textContent = text;
  el.classList.toggle("hidden", !text);
}

function setAiRoutineBusy(busy) {
  aiRoutineLoading = Boolean(busy);
  const loadingEl = document.getElementById("ai-routine-loading");
  if (loadingEl) loadingEl.classList.toggle("hidden", !aiRoutineLoading);
  const genBtn = document.getElementById("btn-generate-ai-routine");
  const refBtn = document.getElementById("btn-refine-ai-routine");
  if (genBtn) genBtn.disabled = aiRoutineLoading;
  if (refBtn) refBtn.disabled = aiRoutineLoading;
}

function collectAiRoutineFormPayload() {
  const goal = document.getElementById("ai-goal-select")?.value || "hipertrofia";
  const level = document.getElementById("ai-level-select")?.value || "intermedio";
  const daysPerWeek = Number(document.getElementById("ai-days-select")?.value || 3);
  const sessionMinutes = Number(document.getElementById("ai-minutes-select")?.value || 60);
  const includeCustomExercises = Boolean(document.getElementById("ai-include-custom")?.checked);
  const notes = document.getElementById("ai-notes-input")?.value || "";
  const equipmentInputs = document.querySelectorAll("#ai-equipment-group input[type='checkbox']:checked");
  const equipment = Array.from(equipmentInputs).map((el) => el.value);
  return {
    mode: "generate",
    goal,
    level,
    daysPerWeek,
    sessionMinutes,
    equipment,
    includeCustomExercises,
    notes,
  };
}

function renderAiRoutineGeneratorState() {
  const preview = document.getElementById("ai-routine-preview");
  const daysContainer = document.getElementById("ai-preview-days");
  const nameEl = document.getElementById("ai-preview-name");
  const rationaleEl = document.getElementById("ai-preview-rationale");
  const metaEl = document.getElementById("ai-preview-meta");
  if (!preview || !daysContainer) return;

  if (!aiRoutineDraft || !Array.isArray(aiRoutineDraft.days) || aiRoutineDraft.days.length === 0) {
    preview.classList.add("hidden");
    daysContainer.replaceChildren();
    return;
  }

  if (nameEl) nameEl.textContent = aiRoutineDraft.name || "Rutina IA";
  if (rationaleEl) {
    rationaleEl.textContent = aiRoutineDraft.rationale || "";
    rationaleEl.classList.toggle("hidden", !aiRoutineDraft.rationale);
  }
  if (metaEl) {
    metaEl.textContent = `${aiRoutineDraft.days.length} días · ${aiRoutineProvider || "IA"}`;
  }

  daysContainer.replaceChildren();
  for (const day of aiRoutineDraft.days) {
    const card = document.createElement("article");
    card.className = "ai-day-card";
    const heading = document.createElement("h3");
    heading.className = "text-sm font-bold text-[var(--text-main)]";
    heading.textContent = `${day.day} — ${day.title}`;
    const list = document.createElement("ul");
    list.className = "space-y-1.5 text-xs text-[var(--text-secondary)]";
    for (const ex of day.exercises || []) {
      const li = document.createElement("li");
      li.className = "flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--border-strong)]/60 pt-1.5 first:border-t-0 first:pt-0";
      const label = document.createElement("span");
      label.className = "font-medium text-[var(--text-main)]";
      label.textContent = ex.exerciseName || ex.name;
      const rx = document.createElement("span");
      rx.className = "font-mono text-[11px] text-[var(--text-dim)]";
      rx.textContent = `${ex.sets} × ${ex.reps} · ${ex.restSec}s`;
      li.append(label, rx);
      list.append(li);
    }
    card.append(heading, list);
    daysContainer.append(card);
  }

  preview.classList.remove("hidden");
  safeCreateIcons();
}

async function requestAiRoutineGeneration(payload) {
  if (aiRoutineLoading) return;
  setAiRoutineError("");

  const core = getAiRoutineCoreApi();
  if (core && typeof core.validateGenerateRequest === "function") {
    const check = core.validateGenerateRequest(payload);
    if (!check.ok) {
      setAiRoutineError(check.error || "Revisá los datos ingresados.");
      return;
    }
  }

  const headers = {
    "Content-Type": "application/json",
    ...(typeof getApiAuthHeaders === "function" ? getApiAuthHeaders() : {}),
  };
  if (!headers.Authorization) {
    setAiRoutineError("Iniciá sesión para generar rutinas con IA.");
    return;
  }

  setAiRoutineBusy(true);
  try {
    const res = await fetch(getAiRoutineGenerateEndpoint(), {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.routine) {
      setAiRoutineError(data?.error || `No se pudo generar la rutina (${res.status}).`);
      return;
    }
    aiRoutineDraft = data.routine;
    aiRoutineProvider = data.provider || "";
    renderAiRoutineGeneratorState();
    const refineInput = document.getElementById("ai-refine-input");
    if (refineInput && payload.mode === "refine") refineInput.value = "";
    const preview = document.getElementById("ai-routine-preview");
    if (preview && typeof preview.scrollIntoView === "function") {
      preview.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  } catch (_) {
    setAiRoutineError("Error de conexión al generar la rutina. Intentá de nuevo.");
  } finally {
    setAiRoutineBusy(false);
  }
}

async function submitAiRoutineForm() {
  await requestAiRoutineGeneration(collectAiRoutineFormPayload());
}

async function submitAiRefineForm() {
  if (!aiRoutineDraft) return;
  const instruction = document.getElementById("ai-refine-input")?.value || "";
  const equipmentInputs = document.querySelectorAll("#ai-equipment-group input[type='checkbox']:checked");
  const equipment = Array.from(equipmentInputs).map((el) => el.value);
  await requestAiRoutineGeneration({
    mode: "refine",
    instruction,
    previousRoutine: {
      name: aiRoutineDraft.name,
      data: aiRoutineDraft.days,
    },
    equipment: equipment.length ? equipment : undefined,
    includeCustomExercises: Boolean(document.getElementById("ai-include-custom")?.checked),
  });
}

function resetAiRoutineGenerator() {
  aiRoutineDraft = null;
  aiRoutineProvider = "";
  setAiRoutineError("");
  const refineInput = document.getElementById("ai-refine-input");
  if (refineInput) refineInput.value = "";
  renderAiRoutineGeneratorState();
}

function openGeneratedRoutineInBuilder() {
  if (!aiRoutineDraft) return;
  openRoutineBuilderDraft(
    {
      name: aiRoutineDraft.name,
      source: "ai",
      data: aiRoutineDraft.days,
    },
    { activateOnSave: true },
  );
}

function saveGeneratedRoutineDirect() {
  if (!aiRoutineDraft) return;
  const result = RoutineBuilder.validateDraft({
    name: aiRoutineDraft.name,
    source: "ai",
    data: aiRoutineDraft.days,
  });
  if (!result.ok) {
    setAiRoutineError(result.error || "La rutina generada no pasó la validación.");
    return;
  }

  const owner = routineOwnerId();
  showConfirmModal(
    "¿Guardar y activar rutina IA?",
    "Se guardará como una rutina propia editable y se activará para tus próximos entrenamientos.",
    () => {
      const saved = {
        ...result.value,
        id: `routine-${owner}-${makeRowId("ai")}`,
        userId: owner,
        isBase: false,
        source: "ai",
        pendingRevision: makeRowId("routine-revision"),
      };
      routinesList.push(saved);
      localStorage.setItem("gymRoutinesList", JSON.stringify(routinesList));
      lastLocalChangeTime = Date.now();
      selectActiveRoutine(saved.id);
      navigateTo("routine");
      logToScreen(`Rutina "${saved.name}" guardada y activada.`, "success");
    },
  );
}

function buildAICoachWelcomeMessage() {
  const slots = typeof resolveActiveDuoSlots === "function" ? resolveActiveDuoSlots() : null;
  const legacy = typeof isLegacyCompatibilityMode === "function" ? isLegacyCompatibilityMode() : true;
  const showDuo = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : Boolean(slots?.secondary);
  const primaryName = slots?.primary?.label || (legacy ? "Facu" : "Atleta");
  const secondaryName = slots?.secondary?.label || (legacy ? "Alma" : "Compañero");
  const greeting = legacy ? "¡Hola, Ing. Rodriguez!" : `¡Hola, ${primaryName}!`;

  if (showDuo && slots?.secondary) {
    return `${greeting} Soy **Coach Vigor**, tu entrenador personal con IA.

1. **¿Para quién es la rutina?** (¿Solo ${primaryName}, solo ${secondaryName}, o entrenan juntos?)
2. **¿Cuántos días por semana** pueden entrenar?
3. **¿Cuál es su objetivo físico** principal? (Fuerza, hipertrofia, tonificación, pérdida de grasa)
4. **¿Tienen alguna limitación, lesión o preferencia** de ejercicios?`;
  }

  return `${greeting} Soy **Coach Vigor**, tu entrenador personal con IA.

1. **¿Qué enfoque preferís para tu rutina?** (Fuerza, hipertrofia, resistencia o full-body)
2. **¿Cuántos días por semana** podés entrenar?
3. **¿Cuál es tu objetivo físico** principal? (Fuerza, hipertrofia, tonificación, pérdida de grasa)
4. **¿Tenés alguna limitación, lesión o preferencia** de ejercicios?`;
}

function buildAICoachSystemPrompt() {
  const slots = typeof resolveActiveDuoSlots === "function" ? resolveActiveDuoSlots() : null;
  const legacy = typeof isLegacyCompatibilityMode === "function" ? isLegacyCompatibilityMode() : true;
  const showDuo = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : Boolean(slots?.secondary);
  const primaryName = slots?.primary?.label || (legacy ? "Facu" : "Atleta");
  const secondaryName = slots?.secondary?.label || (legacy ? "Alma" : "Compañero");

  const audienceContext = legacy
    ? `Llamas siempre "Ing. Rodriguez" al usuario Facu (él y su novia Alma entrenarán). Sé muy motivador, profesional y directo.`
    : showDuo && slots?.secondary
      ? `Estás asistiendo a ${primaryName} y ${secondaryName} en modo Dúo. Sé muy motivador, profesional y directo.`
      : `Estás entrenando a ${primaryName} en modo Solo. Sé muy motivador, profesional y directo.`;

  return `Eres Coach Vigor, un entrenador personal experto.\n${audienceContext}`;
}

function escapeHTML(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Wire up global variables so that inline events can call them
window.openRoutinesManagerModal = openRoutinesManagerModal;
window.openRoutineBuilder = openRoutineBuilder;
window.openRoutineBuilderDraft = openRoutineBuilderDraft;
window.openRoutineTemplates = openRoutineTemplates;
window.openExerciseLibrary = openExerciseLibrary;
window.closeRoutinesManagerModal = closeRoutinesManagerModal;
window.selectActiveRoutine = selectActiveRoutine;
window.selectBaseRoutine = selectBaseRoutine;
window.renameRoutine = renameRoutine;
window.deleteRoutine = deleteRoutine;
window.submitAiRoutineForm = submitAiRoutineForm;
window.submitAiRefineForm = submitAiRefineForm;
window.resetAiRoutineGenerator = resetAiRoutineGenerator;
window.openGeneratedRoutineInBuilder = openGeneratedRoutineInBuilder;
window.saveGeneratedRoutineDirect = saveGeneratedRoutineDirect;

onReady(() => {
  const genForm = document.getElementById("ai-routine-form");
  if (genForm) {
    genForm.addEventListener("submit", (e) => {
      e.preventDefault();
      submitAiRoutineForm();
    });
  }
  const refineForm = document.getElementById("ai-refine-form");
  if (refineForm) {
    refineForm.addEventListener("submit", (e) => {
      e.preventDefault();
      submitAiRefineForm();
    });
  }
});

// ==========================================================================
// ACTIVE SESSION STOPWATCH & VOLUME TRACKER LOGIC
// ==========================================================================
let sessionStartTime = null;
let sessionElapsedSeconds = 0;
let sessionTimerInterval = null;
let isSessionTimerRunning = false;

function initSessionStopwatch() {
  const savedStartTime = localStorage.getItem("vigor_sessionStartTime");
  const savedElapsed = localStorage.getItem("vigor_sessionElapsedSeconds");
  const savedRunning = localStorage.getItem("vigor_sessionTimerRunning");

  if (savedStartTime) {
    sessionStartTime = parseInt(savedStartTime);
    sessionElapsedSeconds = parseInt(savedElapsed || "0");
    if (savedRunning === "true") {
      isSessionTimerRunning = true;
      const now = Date.now();
      const additionalElapsed = Math.floor((now - sessionStartTime) / 1000);
      sessionElapsedSeconds += additionalElapsed;
      sessionStartTime = now;
      localStorage.setItem("vigor_sessionStartTime", sessionStartTime.toString());
      localStorage.setItem("vigor_sessionElapsedSeconds", sessionElapsedSeconds.toString());
      startGlobalSessionInterval();
    } else {
      isSessionTimerRunning = false;
      updateStopwatchUI();
    }
  }
}

function startWorkoutSession() {
  if (isSessionTimerRunning) return;
  
  if (!sessionStartTime) {
    sessionStartTime = Date.now();
    sessionElapsedSeconds = 0;
    localStorage.setItem("vigor_sessionStartTime", sessionStartTime.toString());
  } else {
    sessionStartTime = Date.now() - (sessionElapsedSeconds * 1000);
    localStorage.setItem("vigor_sessionStartTime", sessionStartTime.toString());
  }
  
  isSessionTimerRunning = true;
  localStorage.setItem("vigor_sessionTimerRunning", "true");
  
  updateStopwatchControls();
  
  // Show global session timer (Stopwatch mode)
  showTimer("session", "Entrenamiento", 0, { isStopwatch: true, startTime: sessionStartTime });
  
  // Show the panel in case it was hidden
  const panel = document.getElementById("session-control-panel");
  if (panel) panel.classList.remove("hidden");
}

function startGlobalSessionInterval() {
  // Deprecated. Handled by globalTimerInterval in showTimer
}

function pauseWorkoutSession() {
  if (!isSessionTimerRunning) return;
  
  isSessionTimerRunning = false;
  localStorage.setItem("vigor_sessionTimerRunning", "false");
  
  // Save current elapsed seconds
  if (timerState["session"] && timerState["session"].currentSeconds > 0) {
      sessionElapsedSeconds = timerState["session"].currentSeconds;
      localStorage.setItem("vigor_sessionElapsedSeconds", sessionElapsedSeconds.toString());
  }
  
  updateStopwatchControls();
  hideTimer("session");
}

function confirmResetWorkoutSession() {
  if (confirm("¿Estás seguro de que quieres reiniciar el cronómetro de la sesión activa?")) {
    resetWorkoutSession();
  }
}

function resetWorkoutSession() {
  isSessionTimerRunning = false;
  sessionStartTime = null;
  sessionElapsedSeconds = 0;
  
  localStorage.removeItem("vigor_sessionStartTime");
  localStorage.removeItem("vigor_sessionElapsedSeconds");
  localStorage.setItem("vigor_sessionTimerRunning", "false");
  
  updateStopwatchUI();
  updateStopwatchControls();
  updateLiveVolumeUI();
  hideTimer("session");
}

function updateStopwatchUI() {
  const el = document.getElementById("session-stopwatch");
  if (el && typeof getWorkoutSessionDuration === "function") {
    el.textContent = getWorkoutSessionDuration();
  }
}

function updateStopwatchControls() {
  const btnPlay = document.getElementById("btn-session-play");
  const btnPause = document.getElementById("btn-session-pause");
  
  if (isSessionTimerRunning) {
    if (btnPlay) btnPlay.classList.add("hidden");
    if (btnPause) {
      btnPause.classList.remove("hidden");
      btnPause.classList.add("flex");
    }
  } else {
    if (btnPlay) btnPlay.classList.remove("hidden");
    if (btnPause) {
      btnPause.classList.add("hidden");
      btnPause.classList.remove("flex");
    }
  }
}

function updateLiveVolumeUI() {
  const volFacu = calculateSessionVolume("facu");
  const volAlma = calculateSessionVolume("alma");
  
  const elFacu = document.getElementById("session-vol-facu");
  const elAlma = document.getElementById("session-vol-alma");
  
  if (elFacu) elFacu.textContent = volFacu.toLocaleString();
  if (elAlma) elAlma.textContent = volAlma.toLocaleString();
}

function calculateSessionVolume(user) {
  let totalVolume = 0;
  const dayData = routineData[activeTab];
  if (!dayData) return 0;
  
  dayData.exercises.forEach((exercise, idx) => {
    const numSets = parseInt(exercise.sets) || 3;
    const repsVal = parseReps(exercise.reps);
    for (let s = 0; s < numSets; s++) {
      const setKey = `${activeTab}-${idx}-${s}`;
      const isCompleted = completedSets[setKey] && completedSets[setKey][user];
      if (isCompleted) {
        let weight = setWeights[setKey] && setWeights[setKey][user];
        if (!weight) {
          weight = getLastWeight(exercise.name, user, activeTab) || "0";
        }
        const weightVal = parseFloat(weight) || 0;
        totalVolume += weightVal * repsVal;
      }
    }
  });
  
  return totalVolume;
}

// ==========================================================================
// WORKOUT SUMMARY MODAL & OVERLOAD ANALYSIS
// ==========================================================================
function getWorkoutSessionDurationSeconds() {
  const todayKeyStr = getDateKey(new Date());
  const todayRecord = typeof trainingHistory !== "undefined" ? trainingHistory[todayKeyStr] : null;

  // 1. If today's workout was already finished and recorded, ALWAYS use the frozen snapshot!
  if (todayRecord && todayRecord.durationSeconds && todayRecord.durationSeconds > 0) {
    return todayRecord.durationSeconds;
  }
  const savedFrozen = parseInt(localStorage.getItem("vigor_last_completed_session_duration_" + todayKeyStr) || "0");
  if (savedFrozen > 0) {
    return savedFrozen;
  }

  // 2. Check if a live session stopwatch is currently running or paused
  if (timerState["session"] && timerState["session"].active) {
    if (timerState["session"].startTime && timerState["session"].startTime > 0) {
      return Math.floor((Date.now() - timerState["session"].startTime) / 1000);
    } else if (timerState["session"].currentSeconds > 0) {
      return timerState["session"].currentSeconds;
    }
  }

  const isRunning = isSessionTimerRunning || localStorage.getItem("vigor_sessionTimerRunning") === "true";
  const savedStart = parseInt(sessionStartTime || localStorage.getItem("vigor_sessionStartTime") || "0");
  const savedElapsed = parseInt(sessionElapsedSeconds || localStorage.getItem("vigor_sessionElapsedSeconds") || "0");

  if (isRunning && savedStart > 0) {
    return savedElapsed + Math.max(0, Math.floor((Date.now() - savedStart) / 1000));
  }
  if (savedElapsed > 0) {
    return savedElapsed;
  }

  // 3. If no stopwatch is active, calculate duration strictly BETWEEN sets (start to end, NOT until right now)
  const timestamps = [];
  Object.keys(completedSets || {}).forEach((key) => {
    if (key.endsWith("_ts") && typeof completedSets[key] === "object") {
      if (completedSets[key].facu) timestamps.push(completedSets[key].facu);
      if (completedSets[key].alma) timestamps.push(completedSets[key].alma);
    }
  });

  if (timestamps.length > 0) {
    const minTs = Math.min(...timestamps);
    const maxTs = Math.max(...timestamps);
    const diffBetweenSets = Math.floor((maxTs - minTs) / 1000) + 120; // First set to last set + last rest
    
    if (diffBetweenSets >= 120) {
      return diffBetweenSets;
    }
  }

  // 4. Fallback from completed count (~2.5 minutes per completed set)
  let completedCount = 0;
  const dayData = routineData[activeTab];
  if (dayData && dayData.exercises) {
    dayData.exercises.forEach((exercise, idx) => {
      const numSets = parseInt(exercise.sets) || 3;
      for (let s = 0; s < numSets; s++) {
        const setKey = `${activeTab}-${idx}-${s}`;
        const setData = completedSets[setKey];
        if (setData && (setData.facu || setData.alma)) {
          completedCount++;
        }
      }
    });
  }

  if (completedCount > 0) {
    return completedCount * 150;
  }

  return 0;
}

function getWorkoutSessionDuration() {
  const elapsedSeconds = getWorkoutSessionDurationSeconds();
  const hrs = Math.floor(elapsedSeconds / 3600);
  const mins = Math.floor((elapsedSeconds % 3600) / 60);
  const secs = elapsedSeconds % 60;

  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function shouldAutoOpenSummaryModal() {
  const today = getDateKey(new Date());
  const todayRecord = trainingHistory[today] || { facu: false, alma: false };
  const dayData = routineData[activeTab];
  if (!dayData) return false;

  let facuTotal = 0, facuDone = 0;
  let almaTotal = 0, almaDone = 0;

  dayData.exercises.forEach((exercise, idx) => {
    const numSets = parseInt(exercise.sets) || 3;
    facuTotal += numSets;
    almaTotal += numSets;
    for (let s = 0; s < numSets; s++) {
      const setKey = `${activeTab}-${idx}-${s}`;
      const setData = completedSets[setKey] || { facu: false, alma: false };
      if (setData.facu) facuDone++;
      if (setData.alma) almaDone++;
    }
  });

  const facuFinished = facuTotal > 0 && facuDone === facuTotal;
  const almaFinished = almaTotal > 0 && almaDone === almaTotal;

  if (whoTrainsToday === "facu") {
    return facuFinished && !todayRecord.facu;
  } else if (whoTrainsToday === "alma") {
    return almaFinished && !todayRecord.alma;
  } else {
    // Both mode:
    const facuNeeds = facuFinished && !todayRecord.facu;
    const almaNeeds = almaFinished && !todayRecord.alma;
    return facuNeeds || almaNeeds;
  }
}

function openWorkoutSummaryModal(userRequested = false) {
  if (!userRequested && !shouldAutoOpenSummaryModal()) {
    return;
  }

  const modal = document.getElementById("workout-summary-modal");
  if (!modal) return;
  if (!userRequested && modal.classList.contains("flex")) {
    return; // Already open
  }

  const durationText = getWorkoutSessionDuration();
  const summaryDurationEl = document.getElementById("summary-duration");
  if (summaryDurationEl) summaryDurationEl.textContent = durationText;

  const volFacu = calculateSessionVolume("facu");
  const volAlma = calculateSessionVolume("alma");

  const showDuo = typeof isDuoUIVisible === "function" ? isDuoUIVisible() : true;
  const duoSlots = typeof resolveActiveDuoSlots === "function"
    ? resolveActiveDuoSlots()
    : { primary: { label: "Facu" }, secondary: { label: "Alma" } };
  const isLegacy = typeof isLegacyCompatibilityMode === "function" ? isLegacyCompatibilityMode() : true;

  const facuLabelEl = document.getElementById("summary-facu-label");
  const almaLabelEl = document.getElementById("summary-alma-label");
  if (facuLabelEl) {
    facuLabelEl.textContent = isLegacy ? "FACUNDO" : (duoSlots?.primary?.label || "YO").toUpperCase();
  }
  if (almaLabelEl) {
    almaLabelEl.textContent = isLegacy ? "ALMA" : (duoSlots?.secondary?.label || "COMPAÑERO").toUpperCase();
  }

  const facuCard = document.getElementById("summary-facu-card");
  const almaCard = document.getElementById("summary-alma-card");

  if (facuCard) {
    facuCard.style.display = showDuo && whoTrainsToday === "alma" ? "none" : "block";
  }
  if (almaCard) {
    const hideAlma = !showDuo || whoTrainsToday === "facu";
    almaCard.classList.toggle("hidden", hideAlma);
    almaCard.style.display = hideAlma ? "none" : "block";
  }

  document.getElementById("summary-facu-vol").innerHTML = `${volFacu.toLocaleString()} <span class="text-xs font-normal text-[var(--text-dim)]">kg</span>`;
  document.getElementById("summary-alma-vol").innerHTML = `${volAlma.toLocaleString()} <span class="text-xs font-normal text-[var(--text-dim)]">kg</span>`;

  const prevFacuVol = getLastSessionVolume("facu");
  const prevAlmaVol = getLastSessionVolume("alma");

  updateOverloadStats("facu", volFacu, prevFacuVol);
  updateOverloadStats("alma", volAlma, prevAlmaVol);

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  
  safeCreateIcons();
}

function updateOverloadStats(user, currentVol, prevVol) {
  const diffEl = document.getElementById(`summary-${user}-vs-prev`);
  const badgeEl = document.getElementById(`summary-${user}-overload-badge`);

  if (!diffEl || !badgeEl) return;

  if (prevVol > 0) {
    const percentDiff = ((currentVol - prevVol) / prevVol) * 100;
    const formatted = percentDiff >= 0 
      ? `+${percentDiff.toFixed(1)}%` 
      : `${percentDiff.toFixed(1)}%`;
      
    diffEl.textContent = `${formatted} vs anterior`;
    
    if (percentDiff > 0) {
      diffEl.className = "font-mono font-black text-emerald-400 text-sm";
      badgeEl.innerHTML = `<i data-lucide="trending-up" class="w-3 h-3 inline-block"></i> Sobrecarga`;
      badgeEl.className = `text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded font-black uppercase font-mono`;
    } else if (percentDiff < 0) {
      diffEl.className = "font-mono font-black text-rose-500 text-sm";
      badgeEl.textContent = "Descarga";
      badgeEl.className = `text-[9px] bg-rose-500/10 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded font-black uppercase font-mono`;
    } else {
      diffEl.className = "font-mono font-black text-slate-400 text-sm";
      badgeEl.textContent = "Igual";
      badgeEl.className = `text-[9px] bg-slate-500/10 text-slate-400 border border-slate-500/30 px-2 py-0.5 rounded font-black uppercase font-mono`;
    }
  } else {
    diffEl.textContent = "Primer registro";
    diffEl.className = "font-mono font-black text-slate-400 text-sm";
    badgeEl.textContent = "Nuevo";
    badgeEl.className = `text-[9px] bg-blue-500/10 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded font-black uppercase font-mono`;
  }
}

function getLastSessionVolume(user) {
  const dates = Object.keys(trainingHistory).sort((a, b) => new Date(b) - new Date(a));
  const dayData = routineData[activeTab];
  if (!dayData) return 0;
  
  for (let d = 0; d < dates.length; d++) {
    const dateKey = dates[d];
    
    // Skip today's date so we don't compare today with today
    const todayStr = getDateKey(new Date());
    if (dateKey === todayStr) continue;

    const dayRecord = trainingHistory[dateKey];
    if (!dayRecord || !dayRecord.weights) continue;
    
    let userCompletedSets = 0;
    let computedVolume = 0;
    
    dayData.exercises.forEach((exercise, idx) => {
      const numSets = parseInt(exercise.sets) || 3;
      const repsVal = parseReps(exercise.reps);
      for (let s = 0; s < numSets; s++) {
        const setKey = `${activeTab}-${idx}-${s}`;
        const w = dayRecord.weights[setKey];
        if (w && w[user]) {
          const weightVal = parseFloat(w[user]) || 0;
          computedVolume += weightVal * repsVal;
          userCompletedSets++;
        }
      }
    });
    
    if (userCompletedSets > 0) {
      return computedVolume;
    }
  }
  
  return 0;
}

function closeWorkoutSummaryModal() {
  const modal = document.getElementById("workout-summary-modal");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
}

function saveSessionAndCloseSummary() {
  const today = getDateKey(new Date());
  const todayRecord = trainingHistory[today] || { facu: false, alma: false };

  // Freeze duration BEFORE resetting session stopwatch
  const finalDuration = getWorkoutSessionDurationSeconds();
  if (finalDuration > 0) {
    if (!trainingHistory[today]) {
      trainingHistory[today] = { alma: false, facu: false, weights: {} };
    }
    trainingHistory[today].durationSeconds = finalDuration;
    localStorage.setItem("vigor_last_completed_session_duration_" + today, finalDuration.toString());
  }

  let who = "both";
  if (whoTrainsToday === "facu") {
    who = "facu";
  } else if (whoTrainsToday === "alma") {
    who = "alma";
  } else {
    let facuTrained = false;
    let almaTrained = false;
    
    const dayData = routineData[activeTab];
    if (dayData) {
      dayData.exercises.forEach((exercise, idx) => {
        const numSets = parseInt(exercise.sets) || 3;
        for (let s = 0; s < numSets; s++) {
          const setKey = `${activeTab}-${idx}-${s}`;
          if (completedSets[setKey]) {
            if (completedSets[setKey].facu) facuTrained = true;
            if (completedSets[setKey].alma) almaTrained = true;
          }
        }
      });
    }

    const facuNeedsReg = facuTrained && !todayRecord.facu;
    const almaNeedsReg = almaTrained && !todayRecord.alma;

    if (facuNeedsReg && almaNeedsReg) {
      who = "both";
    } else if (facuNeedsReg) {
      who = "facu";
    } else if (almaNeedsReg) {
      who = "alma";
    } else {
      if (facuTrained && almaTrained) who = "both";
      else if (facuTrained) who = "facu";
      else if (almaTrained) who = "alma";
      else who = "both";
    }
  }
  
  markDayCompleted(who);
  resetWorkoutSession();
  closeWorkoutSummaryModal();
  renderContent(true);
  if (typeof showToast === "function") {
    showToast("check-circle-2", "text-emerald-400", "Entrenamiento registrado");
  }
}

// Expose functions globally for HTML onclick event handlers
window.startWorkoutSession = startWorkoutSession;
window.pauseWorkoutSession = pauseWorkoutSession;
window.confirmResetWorkoutSession = confirmResetWorkoutSession;
window.openWorkoutSummaryModal = openWorkoutSummaryModal;
window.closeWorkoutSummaryModal = closeWorkoutSummaryModal;
window.saveSessionAndCloseSummary = saveSessionAndCloseSummary;
window.updateLiveVolumeUI = updateLiveVolumeUI;
window.initSessionStopwatch = initSessionStopwatch;



function getLastReps(exerciseName, user, dayIndex) {
  return findHistoricalPrescription("reps", exerciseName, user, dayIndex);
}
// Global Helpers
window.addExerciseSet = function(tabId, exerciseIndex) {
  const dayRoutine = routineData[tabId];
  if (!dayRoutine) return;
  const ex = dayRoutine.exercises[exerciseIndex];
  if (ex) {
    let sets = parseInt(ex.sets) || 3;
    sets += 1;
    ex.sets = String(sets);
    
    // Save to localStorage
    if (typeof routinesList !== "undefined") {
      localStorage.setItem("gymRoutinesList", JSON.stringify(routinesList));
    }
    
    // Re-render without full animation
    renderContent(true);
    if (typeof lucide !== "undefined" && lucide.createIcons) {
      lucide.createIcons();
    }
  }
};

window.removeExerciseSet = function(tabId, exerciseIndex) {
  const dayRoutine = routineData[tabId];
  if (!dayRoutine) return;
  const ex = dayRoutine.exercises[exerciseIndex];
  if (ex) {
    let sets = parseInt(ex.sets) || 3;
    if (sets > 1) {
      sets -= 1;
      ex.sets = String(sets);
      
      // Save to localStorage
      if (typeof routinesList !== "undefined") {
        localStorage.setItem("gymRoutinesList", JSON.stringify(routinesList));
      }
      
      // Re-render without full animation
      renderContent(true);
      if (typeof lucide !== "undefined" && lucide.createIcons) {
        lucide.createIcons();
      }
    }
  }
};

// ==========================================================================
// INSTAGRAM STORY GENERATOR (9:16 HIGH DEFINITION CANVAS)
// ==========================================================================
let storyPhotoImg = null;
let storyStyle = "clean"; // 'clean' (minimalista), 'badge' (sticker), 'compact' (tarjeta glass)

function openStoryPhotoModal() {
  const modal = document.getElementById("story-photo-modal");
  if (!modal) return;
  
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  
  // Render canvas
  renderStoryCanvas();
  safeCreateIcons();
}

function closeStoryPhotoModal() {
  const modal = document.getElementById("story-photo-modal");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
}

function setStoryStyle(style) {
  storyStyle = style;
  
  // Update button active states
  ["clean", "badge", "compact"].forEach((s) => {
    const btn = document.getElementById(`story-style-btn-${s}`);
    if (btn) {
      if (s === style) {
        btn.className = "flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all bg-[var(--accent-vigor)] text-black shadow-sm";
      } else {
        btn.className = "flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all text-slate-400 hover:text-white";
      }
    }
  });
  
  renderStoryCanvas();
}

function handleStoryPhotoUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const loader = document.getElementById("story-rendering-loader");
  if (loader) loader.classList.remove("hidden");

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      storyPhotoImg = img;
      renderStoryCanvas();
      if (loader) loader.classList.add("hidden");
    };
    img.onerror = () => {
      if (loader) loader.classList.add("hidden");
      alert("No se pudo cargar la imagen seleccionada.");
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
  event.target.value = "";
}

function useDefaultStoryBackground() {
  storyPhotoImg = null;
  renderStoryCanvas();
}

function drawCanvasRoundedRect(ctx, x, y, width, height, radius, fillStyle = null, strokeStyle = null, lineWidth = 0) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, width, height, radius);
  } else {
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
  }
  ctx.closePath();

  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle && lineWidth > 0) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = strokeStyle;
    ctx.stroke();
  }
}

function drawOfficialVigorLogo(ctx, cx, cy, size = 50, withText = true, textColor = "#ffffff") {
  ctx.save();
  
  // Gradient signature Vigor (Emerald to Electric Sky Cyan)
  const grad = ctx.createLinearGradient(cx - size, cy - size, cx + size, cy + size);
  grad.addColorStop(0, "#34d399");
  grad.addColorStop(0.35, "#10b981");
  grad.addColorStop(0.75, "#06b6d4");
  grad.addColorStop(1, "#0ea5e9");

  const scale = size / 100;
  const ox = cx;
  const oy = cy;

  // Central Grip Bar
  drawCanvasRoundedRect(ctx, ox - 32 * scale, oy - 7 * scale, 64 * scale, 14 * scale, 7 * scale, grad);
  
  // Inner Plates
  drawCanvasRoundedRect(ctx, ox - 44 * scale, oy - 38 * scale, 15 * scale, 76 * scale, 7.5 * scale, grad);
  drawCanvasRoundedRect(ctx, ox + 29 * scale, oy - 38 * scale, 15 * scale, 76 * scale, 7.5 * scale, grad);

  // Outer Plates
  drawCanvasRoundedRect(ctx, ox - 64 * scale, oy - 24 * scale, 14 * scale, 48 * scale, 7 * scale, grad);
  drawCanvasRoundedRect(ctx, ox + 50 * scale, oy - 24 * scale, 14 * scale, 48 * scale, 7 * scale, grad);

  // Tips
  drawCanvasRoundedRect(ctx, ox - 72 * scale, oy - 5 * scale, 5 * scale, 10 * scale, 2.5 * scale, grad);
  drawCanvasRoundedRect(ctx, ox + 67 * scale, oy - 5 * scale, 5 * scale, 10 * scale, 2.5 * scale, grad);

  if (withText) {
    ctx.font = `900 ${Math.round(size * 0.72)}px 'Outfit', 'Plus Jakarta Sans', sans-serif`;
    ctx.fillStyle = textColor;
    ctx.fillText("VIGOR", ox + size * 0.85, oy + size * 0.26);
  }

  ctx.restore();
}

function renderStoryCanvas() {
  const canvas = document.getElementById("story-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  canvas.width = 1080;
  canvas.height = 1920;

  // 1. DIBUJAR FONDO (FOTO O GYM AESTHETIC)
  if (storyPhotoImg) {
    // Escalar y centrar foto para cubrir 1080x1920 (cover crop)
    const imgRatio = storyPhotoImg.width / storyPhotoImg.height;
    const targetRatio = 1080 / 1920;
    let renderW, renderH, offsetX, offsetY;

    if (imgRatio > targetRatio) {
      renderH = 1920;
      renderW = 1920 * imgRatio;
      offsetX = (1080 - renderW) / 2;
      offsetY = 0;
    } else {
      renderW = 1080;
      renderH = 1080 / imgRatio;
      offsetX = 0;
      offsetY = (1920 - renderH) / 2;
    }

    ctx.drawImage(storyPhotoImg, offsetX, offsetY, renderW, renderH);

    // Viñeta muy sutil en los bordes para máxima claridad de la foto central
    const topGrad = ctx.createLinearGradient(0, 0, 0, 240);
    topGrad.addColorStop(0, "rgba(0, 0, 0, 0.45)");
    topGrad.addColorStop(1, "transparent");
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, 1080, 240);

    const bottomGrad = ctx.createLinearGradient(0, 1400, 0, 1920);
    bottomGrad.addColorStop(0, "transparent");
    bottomGrad.addColorStop(1, "rgba(0, 0, 0, 0.7)");
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, 1400, 1080, 520);
  } else {
    // Fondo base Dark OLED
    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1920);
    bgGrad.addColorStop(0, "#090d16");
    bgGrad.addColorStop(0.5, "#020617");
    bgGrad.addColorStop(1, "#0a0f1d");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Luces de neón ambientales
    const glow1 = ctx.createRadialGradient(850, 450, 50, 850, 450, 700);
    glow1.addColorStop(0, "rgba(16, 185, 129, 0.28)");
    glow1.addColorStop(0.6, "rgba(6, 182, 212, 0.08)");
    glow1.addColorStop(1, "transparent");
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, 1080, 1920);

    const glow2 = ctx.createRadialGradient(250, 1400, 50, 250, 1400, 800);
    glow2.addColorStop(0, "rgba(14, 165, 233, 0.22)");
    glow2.addColorStop(0.7, "rgba(139, 92, 246, 0.08)");
    glow2.addColorStop(1, "transparent");
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, 1080, 1920);

    // Patrón geométrico sutil
    ctx.strokeStyle = "rgba(255, 255, 255, 0.025)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 1080; i += 120) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1920);
      ctx.stroke();
    }
    for (let j = 0; j < 1920; j += 120) {
      ctx.beginPath();
      ctx.moveTo(0, j);
      ctx.lineTo(1080, j);
      ctx.stroke();
    }
  }

  // 2. EXTRAER DATOS REALES DE LA SESIÓN
  const duration = document.getElementById("summary-duration")?.textContent || "00:00:00";
  const dayData = routineData[activeTab] || { title: "Entrenamiento", day: "Sesión" };
  const dayTitle = dayData.title || "Entrenamiento";
  const daySubtitle = dayData.day ? dayData.day.toUpperCase() : "HOY";

  const storySlots = typeof resolveActiveDuoSlots === "function" ? resolveActiveDuoSlots() : null;
  const storyLegacy = typeof isLegacyCompatibilityMode === "function" ? isLegacyCompatibilityMode() : true;
  const primaryStoryLabel = storyLegacy ? "FACUNDO" : String(storySlots?.primary?.label || "Atleta").toUpperCase();
  const secondaryStoryLabel = storyLegacy ? "ALMA" : String(storySlots?.secondary?.label || "Compañero").toUpperCase();
  const primaryStoryColor = storyLegacy ? "#0ea5e9" : (storySlots?.primary?.accent || "#0ea5e9");
  const secondaryStoryColor = storyLegacy ? "#ec4899" : (storySlots?.secondary?.accent || "#ec4899");

  let userLabel = primaryStoryLabel;
  let userVol = calculateSessionVolume("facu");
  let userColor = primaryStoryColor;

  if (whoTrainsToday === "alma") {
    userLabel = secondaryStoryLabel;
    userVol = calculateSessionVolume("alma");
    userColor = secondaryStoryColor;
  } else if (whoTrainsToday === "both") {
    const volF = calculateSessionVolume("facu");
    const volA = calculateSessionVolume("alma");
    if (volF > 0 && volA > 0) {
      userLabel = storyLegacy ? "ALMA & FACU" : `${primaryStoryLabel} & ${secondaryStoryLabel}`;
      userVol = volF + volA;
      userColor = "#10b981"; // Emerald Duo
    } else if (volA > 0) {
      userLabel = secondaryStoryLabel;
      userVol = volA;
      userColor = secondaryStoryColor;
    } else {
      userLabel = primaryStoryLabel;
      userVol = volF;
      userColor = primaryStoryColor;
    }
  }

  // Contar series completadas
  let totalSetsCount = 0;
  let completedSetsCount = 0;
  if (dayData.exercises) {
    dayData.exercises.forEach((exercise, idx) => {
      const numSets = parseInt(exercise.sets) || 3;
      totalSetsCount += numSets;
      for (let s = 0; s < numSets; s++) {
        const setKey = `${activeTab}-${idx}-${s}`;
        const setData = completedSets[setKey];
        if (setData && (setData.facu || setData.alma)) {
          completedSetsCount++;
        }
      }
    });
  }
  if (totalSetsCount === 0) totalSetsCount = 15;
  if (completedSetsCount === 0) completedSetsCount = totalSetsCount;

  // Fecha en español (Sin emojis)
  const now = new Date();
  const dateStr = now.toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" }).toUpperCase();
  const fullDateStr = now.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();

  // =========================================================================
  // ESTILO 1: MINIMALISTA (CLEAN - SIN EMOJIS, FOTO PROTAGONISTA)
  // =========================================================================
  if (storyStyle === "clean") {
    // Top Left: Floating Pill con Logo Oficial de Vigor
    drawCanvasRoundedRect(ctx, 60, 60, 240, 64, 32, "rgba(15, 23, 42, 0.7)", "rgba(255, 255, 255, 0.2)", 1.5);
    drawOfficialVigorLogo(ctx, 100, 92, 38, true, "#ffffff");

    // Top Right: Floating Date Pill
    drawCanvasRoundedRect(ctx, 840, 60, 180, 64, 32, "rgba(15, 23, 42, 0.7)", "rgba(255, 255, 255, 0.2)", 1.5);
    ctx.font = "800 20px 'Outfit', 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "#e2e8f0";
    ctx.textAlign = "center";
    ctx.fillText(dateStr, 930, 100);
    ctx.textAlign = "left";

    // Bottom: Clean Floating Capsule HUD (Super Compacto y Elegante)
    const capX = 60;
    const capY = 1560;
    const capW = 960;
    const capH = 260;
    drawCanvasRoundedRect(ctx, capX, capY, capW, capH, 44, "rgba(15, 23, 42, 0.8)", "rgba(255, 255, 255, 0.18)", 2);

    // Header del Capsule
    ctx.beginPath();
    ctx.arc(capX + 40, capY + 45, 8, 0, Math.PI * 2);
    ctx.fillStyle = userColor;
    ctx.fill();

    ctx.font = "900 22px 'Outfit', 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "#ffffff";
    const routineShort = dayTitle.length > 25 ? dayTitle.substring(0, 23) + "..." : dayTitle;
    ctx.fillText(`${userLabel} • ${routineShort.toUpperCase()}`, capX + 60, capY + 53);

    // Badge Completado (Sin emojis)
    drawCanvasRoundedRect(ctx, capX + capW - 200, capY + 24, 160, 42, 21, "rgba(16, 185, 129, 0.2)", "#10b981", 1.5);
    ctx.font = "800 18px 'Outfit', sans-serif";
    ctx.fillStyle = "#34d399";
    ctx.textAlign = "center";
    ctx.fillText("COMPLETADO", capX + capW - 120, capY + 51);
    ctx.textAlign = "left";

    // Línea separadora
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(capX + 30, capY + 85);
    ctx.lineTo(capX + capW - 30, capY + 85);
    ctx.stroke();

    // 3 Columnas de Métricas Limpias (Sin Emojis)
    const colWidth = (capW - 60) / 3;

    // Col 1: Tiempo
    ctx.font = "700 18px 'Outfit', sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("TIEMPO", capX + 40, capY + 125);
    ctx.font = "900 44px 'JetBrains Mono', 'Outfit', monospace";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(duration, capX + 40, capY + 185);

    // Col 2: Volumen
    ctx.font = "700 18px 'Outfit', sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("VOLUMEN", capX + 40 + colWidth, capY + 125);
    ctx.font = "900 44px 'JetBrains Mono', 'Outfit', monospace";
    ctx.fillStyle = userColor;
    ctx.fillText(userVol.toLocaleString() + " KG", capX + 40 + colWidth, capY + 185);

    // Col 3: Series
    ctx.font = "700 18px 'Outfit', sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("SERIES", capX + 40 + colWidth * 2, capY + 125);
    ctx.font = "900 44px 'JetBrains Mono', 'Outfit', monospace";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(`${completedSetsCount}/${totalSetsCount}`, capX + 40 + colWidth * 2, capY + 185);

    // Watermark inferior limpio
    ctx.font = "800 18px 'Outfit', sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.textAlign = "center";
    ctx.fillText("VIGOR ATHLETE • VIGOR APP", 540, 1870);
    ctx.textAlign = "left";

  // =========================================================================
  // ESTILO 2: SELLO / STICKER (CORNER STAMP - SIN EMOJIS)
  // =========================================================================
  } else if (storyStyle === "badge") {
    // Watermark en texto simple arriba
    ctx.font = "900 36px 'Outfit', sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.shadowColor = "rgba(0,0,0,0.8)";
    ctx.shadowBlur = 10;
    ctx.fillText("VIGOR // " + dateStr, 60, 100);
    ctx.shadowBlur = 0;

    // Sello Gym / Floating Sticker en la esquina inferior derecha
    const stX = 460;
    const stY = 1420;
    const stW = 560;
    const stH = 420;
    drawCanvasRoundedRect(ctx, stX, stY, stW, stH, 40, "rgba(15, 23, 42, 0.85)", "rgba(16, 185, 129, 0.4)", 2.5);

    // Logo Oficial en sticker
    drawOfficialVigorLogo(ctx, stX + 60, stY + 56, 44, false);

    ctx.font = "900 30px 'Outfit', sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("VIGOR ATHLETE", stX + 115, stY + 66);

    ctx.font = "800 20px 'Outfit', sans-serif";
    ctx.fillStyle = userColor;
    ctx.fillText(userLabel + " • " + daySubtitle, stX + 40, stY + 120);

    // Gran número de tonelaje
    ctx.font = "900 68px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(userVol.toLocaleString() + " KG", stX + 40, stY + 210);

    ctx.font = "700 18px 'Outfit', sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("VOLUMEN TOTAL LEVANTADO", stX + 40, stY + 245);

    // Pill de tiempo y series abajo (Sin emojis)
    drawCanvasRoundedRect(ctx, stX + 40, stY + 280, stW - 80, 80, 24, "rgba(2, 6, 23, 0.7)", "rgba(255, 255, 255, 0.1)", 1);
    ctx.font = "800 22px 'JetBrains Mono', sans-serif";
    ctx.fillStyle = "#34d399";
    ctx.fillText(`TIEMPO: ${duration}`, stX + 60, stY + 330);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(`${completedSetsCount} SERIES`, stX + 320, stY + 330);

  // =========================================================================
  // ESTILO 3: TARJETA GLASS (COMPACT HUD - SIN EMOJIS)
  // =========================================================================
  } else {
    // Header superior compacto con logo oficial
    drawCanvasRoundedRect(ctx, 60, 60, 960, 110, 32, "rgba(15, 23, 42, 0.75)", "rgba(255, 255, 255, 0.15)", 1.5);
    drawOfficialVigorLogo(ctx, 110, 115, 46, true, "#ffffff");

    ctx.font = "800 22px 'Outfit', sans-serif";
    ctx.fillStyle = userColor;
    ctx.textAlign = "right";
    ctx.fillText(fullDateStr, 970, 122);
    ctx.textAlign = "left";

    // Tarjeta Glass Inferior
    const cardY = 1360;
    const cardH = 460;
    drawCanvasRoundedRect(ctx, 60, cardY, 960, cardH, 44, "rgba(15, 23, 42, 0.85)", "rgba(255, 255, 255, 0.18)", 2);

    // Título y usuario
    ctx.font = "900 28px 'Outfit', sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(dayTitle.toUpperCase(), 100, cardY + 60);

    drawCanvasRoundedRect(ctx, 800, cardY + 28, 180, 42, 21, `rgba(${userColor === '#ec4899' ? '236,72,153' : '14,165,233'}, 0.2)`, userColor, 1.5);
    ctx.font = "800 18px 'Outfit', sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(userLabel, 890, cardY + 55);
    ctx.textAlign = "left";

    // Grid 2x2 de métricas compactas (Sin Emojis)
    const wTile = 420;
    const hTile = 135;

    // Tile 1: Duración
    drawCanvasRoundedRect(ctx, 100, cardY + 100, wTile, hTile, 24, "rgba(2, 6, 23, 0.65)", "rgba(255, 255, 255, 0.08)", 1);
    ctx.font = "700 16px 'Outfit', sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("TIEMPO ACTIVO", 125, cardY + 138);
    ctx.font = "900 38px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(duration, 125, cardY + 195);

    // Tile 2: Volumen
    drawCanvasRoundedRect(ctx, 560, cardY + 100, wTile, hTile, 24, "rgba(2, 6, 23, 0.65)", "rgba(255, 255, 255, 0.08)", 1);
    ctx.font = "700 16px 'Outfit', sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("TONELAJE TOTAL", 585, cardY + 138);
    ctx.font = "900 38px 'JetBrains Mono', monospace";
    ctx.fillStyle = userColor;
    ctx.fillText(userVol.toLocaleString() + " KG", 585, cardY + 195);

    // Tile 3: Series
    drawCanvasRoundedRect(ctx, 100, cardY + 255, wTile, hTile, 24, "rgba(2, 6, 23, 0.65)", "rgba(255, 255, 255, 0.08)", 1);
    ctx.font = "700 16px 'Outfit', sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("SERIES COMPLETADAS", 125, cardY + 293);
    ctx.font = "900 38px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(`${completedSetsCount} / ${totalSetsCount}`, 125, cardY + 350);

    // Tile 4: Progreso / Sobrecarga
    drawCanvasRoundedRect(ctx, 560, cardY + 255, wTile, hTile, 24, "rgba(2, 6, 23, 0.65)", "rgba(255, 255, 255, 0.08)", 1);
    ctx.font = "700 16px 'Outfit', sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("SOBRECARGA", 585, cardY + 293);
    ctx.font = "900 34px 'Outfit', sans-serif";
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("+100 PTS • REGISTRADO", 585, cardY + 350);

    // Watermark
    ctx.font = "800 18px 'Outfit', sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.textAlign = "center";
    ctx.fillText("VIGOR ATHLETE • VIGOR APP", 540, 1870);
    ctx.textAlign = "left";
  }
}

async function shareStoryImage() {
  const canvas = document.getElementById("story-canvas");
  if (!canvas) return;

  try {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        downloadStoryImage();
        return;
      }

      const file = new File([blob], "vigor-workout-story.png", { type: "image/png" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: "Entrenamiento Vigor",
            text: "Entrenamiento completado en Vigor",
            files: [file],
          });
        } catch (err) {
          if (err.name !== "AbortError") {
            downloadStoryImage();
          }
        }
      } else {
        downloadStoryImage();
      }
    }, "image/png");
  } catch (e) {
    downloadStoryImage();
  }
}

async function downloadStoryImage() {
  const canvas = document.getElementById("story-canvas");
  if (!canvas) return;

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  canvas.toBlob(async (blob) => {
    if (!blob) return;
    const dateStr = getDateKey(new Date());
    const fileName = `vigor-story-${dateStr}.png`;
    const file = new File([blob], fileName, { type: "image/png" });

    // En iOS / Mobile, navigator.share permite guardar directamente en el carrete de Fotos ("Guardar imagen")
    if (isIOS && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: "Vigor Workout",
        });
        showToast("check-circle-2", "text-emerald-400", "¡Imagen lista para guardar en Fotos!");
        return;
      } catch (err) {
        if (err.name === "AbortError") return;
      }
    }

    // Fallback estándar de descarga (Android / PC)
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = fileName;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast("check-circle-2", "text-emerald-400", "¡Historia guardada en tu galería!");
    } catch (e) {
      const dataUrl = canvas.toDataURL("image/png");
      const newTab = window.open();
      if (newTab) {
        newTab.document.write(`<img src="${dataUrl}" style="width:100%;height:auto;" alt="Vigor Story"/>`);
      } else {
        alert("Mantené presionada la imagen para guardarla en tu galería.");
      }
    }
  }, "image/png");
}

window.openStoryPhotoModal = openStoryPhotoModal;
window.closeStoryPhotoModal = closeStoryPhotoModal;
window.setStoryStyle = setStoryStyle;
window.handleStoryPhotoUpload = handleStoryPhotoUpload;
window.useDefaultStoryBackground = useDefaultStoryBackground;
window.shareStoryImage = shareStoryImage;
window.downloadStoryImage = downloadStoryImage;

// ==========================================================================
// NUTRITION SCANNER & DAILY MACRO TRACKER
// ==========================================================================
var NUTRITION_GOALS_KEY = "gymNutritionGoals";
var NUTRITION_MEALS_KEY = "gymNutritionMeals";
var NUTRITION_ACTIVE_USER_KEY = "gymNutritionActiveUser";

function getNutritionCoreApi() {
  return window.NutritionCore || {
    MEAL_TYPES: ["Desayuno", "Almuerzo", "Merienda", "Cena", "Snack"],
    DEFAULT_NUTRITION_GOALS: { calories: 2200, protein: 150, carbs: 240, fat: 70 },
    recalculateItemByGrams: (item, grams) => ({ ...item, estimatedGrams: grams }),
    calculateMealTotals: () => ({ calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }),
    normalizeNutritionAnalysis: () => ({ ok: false, message: "Módulo nutricional no disponible" }),
    aggregateDailyNutrition: (meals, dateKey, userKey) => ({ dateKey, mealCount: 0, totals: { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }, meals: [] }),
    upsertMeal: (meals, meal) => [...(meals || []), meal],
    softDeleteMeal: (meals) => meals || [],
    repeatMealToDate: (meals) => ({ meals: meals || [], meal: null }),
  };
}

function getDefaultNutritionGoalForUser() {
  const defaults = getNutritionCoreApi().DEFAULT_NUTRITION_GOALS;
  return {
    calories: defaults.calories,
    protein: defaults.protein,
    carbs: defaults.carbs,
    fat: defaults.fat,
    updatedAt: null,
  };
}

function loadNutritionGoalsLocal() {
  const defaults = {
    facu: getDefaultNutritionGoalForUser(),
    alma: getDefaultNutritionGoalForUser(),
  };
  try {
    const raw = JSON.parse(localStorage.getItem(NUTRITION_GOALS_KEY) || "{}");
    return {
      facu: { ...defaults.facu, ...(raw.facu || {}) },
      alma: { ...defaults.alma, ...(raw.alma || {}) },
    };
  } catch (_) {
    return defaults;
  }
}

function loadNutritionMealsLocal() {
  try {
    const raw = JSON.parse(localStorage.getItem(NUTRITION_MEALS_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (_) {
    return [];
  }
}

var nutritionGoals = loadNutritionGoalsLocal();
var nutritionMeals = loadNutritionMealsLocal();
var nutritionSelectedDate = getDateKey(new Date());
var nutritionActiveUser = localStorage.getItem(NUTRITION_ACTIVE_USER_KEY) || (whoTrainsToday === "alma" ? "alma" : "facu");
var expandedNutritionMealIds = new Set();

var foodCameraStream = null;
var foodCameraDevices = [];
var foodCameraDeviceIndex = 0;
var foodCameraFacingMode = "environment";
var foodCameraRequestSeq = 0;
var foodScannerRequestSeq = 0;
var foodScannerAbortController = null;
var foodCameraFlashOn = false;
var foodCameraSupportsFlash = false;
var foodCameraSupportsZoom = false;
var foodCameraZoom = 1;
var foodCameraZoomRange = { min: 1, max: 1 };
var foodBarcodeScanInterval = null;
var foodBarcodeScanBusy = false;
var foodBarcodeDetector = null;
var foodBarcodeCanvas = null;
var foodLoadingTimers = [];
var foodSpeechRecognition = null;
var foodSpeechTargetId = null;
var foodSpeechButtonId = null;

var foodScannerState = {
  mode: "camera",
  captureMode: "plate",
  editingMealId: null,
  compressedImage: "",
  mealName: "",
  mealType: "Almuerzo",
  confidence: "media",
  briefNote: "",
  userNote: "",
  items: [],
  suggestedAddons: [],
  portionMultiplier: 1,
  labelInfo: null,
  labelScaleMode: "serving",
  labelServingItems: null,
};

function saveNutritionStateLocal() {
  try {
    localStorage.setItem(NUTRITION_GOALS_KEY, JSON.stringify(nutritionGoals));
    localStorage.setItem(NUTRITION_MEALS_KEY, JSON.stringify(nutritionMeals));
  } catch (e) {
    console.warn("Error saving nutrition state locally:", e);
  }
}

function getNutritionActiveUser() {
  if (typeof isLegacyCompatibilityMode === "function" && !isLegacyCompatibilityMode()) {
    return "facu";
  }
  if (whoTrainsToday === "facu") return "facu";
  if (whoTrainsToday === "alma") return "alma";
  return nutritionActiveUser === "alma" ? "alma" : "facu";
}

function getNutritionCloudUserId(userKey) {
  return userKey === "alma" ? getAlmaUserId() : getCloudUserId();
}

function resolveNutritionUserKey(userId) {
  const uid = String(userId || "").trim();
  const primaryAlma = typeof PRIMARY_ALMA_ID !== "undefined" ? PRIMARY_ALMA_ID : "197ab9a4-e3e6-40d3-8b61-55b3da6c108a";
  const almaId = typeof getAlmaUserId === "function" ? getAlmaUserId() : primaryAlma;
  if (uid === "alma" || uid === primaryAlma || (almaId && uid === almaId)) {
    return "alma";
  }
  return "facu";
}

function setNutritionActiveUser(userKey) {
  nutritionActiveUser = userKey === "alma" ? "alma" : "facu";
  localStorage.setItem(NUTRITION_ACTIVE_USER_KEY, nutritionActiveUser);
  renderNutritionView();
}

function buildNutritionCloudPayload() {
  const nowIso = new Date().toISOString();
  const goalsPayload = ["facu", "alma"]
    .filter((userKey) => {
      const goal = nutritionGoals[userKey];
      return Boolean(goal && goal.updatedAt !== null && goal.updatedAt !== undefined && goal.updatedAt !== "");
    })
    .map((userKey) => {
      const goal = nutritionGoals[userKey];
      return {
        user_id: getNutritionCloudUserId(userKey),
        calories_goal: Math.round(Number(goal.calories) || 2200),
        protein_goal: Number(goal.protein) || 150,
        carbs_goal: Number(goal.carbs) || 240,
        fat_goal: Number(goal.fat) || 70,
        updated_at: goal.updatedAt,
      };
    });

  const mealsPayload = (Array.isArray(nutritionMeals) ? nutritionMeals : [])
    .slice()
    .sort((a, b) => toTimestampMs(b?.updatedAt || b?.createdAt) - toTimestampMs(a?.updatedAt || a?.createdAt))
    .slice(0, 200)
    .map((meal) => ({
      id: meal.id,
      user_id: meal.userId || getNutritionCloudUserId(meal.userKey || "facu"),
      date_key: meal.dateKey,
      meal_type: meal.mealType || "Almuerzo",
      meal_name: meal.mealName || "",
      items: Array.isArray(meal.items) ? meal.items : [],
      totals: meal.totals || getNutritionCoreApi().calculateMealTotals(meal.items || []),
      confidence: meal.confidence || "media",
      brief_note: meal.briefNote || "",
      user_note: meal.userNote || "",
      deleted: !!meal.deleted,
      created_at: meal.createdAt || nowIso,
      updated_at: meal.updatedAt || meal.createdAt || nowIso,
    }));

  return {
    nutrition_goals: goalsPayload,
    nutrition_meals: mealsPayload,
  };
}

function toTimestampMs(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const parsed = Date.parse(String(value || ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function applyNutritionCloudState(state) {
  if (!state) return;
  if (!nutritionGoals || typeof nutritionGoals !== "object") {
    nutritionGoals = loadNutritionGoalsLocal();
  }
  if (!Array.isArray(nutritionMeals)) {
    nutritionMeals = loadNutritionMealsLocal();
  }
  let updated = false;

  if (Array.isArray(state.nutrition_goals) && state.nutrition_goals.length > 0) {
    state.nutrition_goals.forEach((row) => {
      if (!row || !row.user_id) return;
      const userKey = resolveNutritionUserKey(row.user_id);
      const localGoal = nutritionGoals[userKey] || getDefaultNutritionGoalForUser();
      const cloudTs = toTimestampMs(row.updated_at);
      const localTs = toTimestampMs(localGoal.updatedAt);
      if (!localGoal.updatedAt || cloudTs >= localTs) {
        nutritionGoals[userKey] = {
          calories: Number(row.calories_goal) || 2200,
          protein: Number(row.protein_goal) || 150,
          carbs: Number(row.carbs_goal) || 240,
          fat: Number(row.fat_goal) || 70,
          updatedAt: row.updated_at || new Date().toISOString(),
        };
        updated = true;
      }
    });
  }

  if (Array.isArray(state.nutrition_meals)) {
    const byId = new Map();
    (Array.isArray(nutritionMeals) ? nutritionMeals : []).forEach((meal) => {
      if (meal && meal.id) byId.set(meal.id, meal);
    });

    state.nutrition_meals.forEach((row) => {
      if (!row || !row.id) return;
      const userKey = resolveNutritionUserKey(row.user_id);
      const items = Array.isArray(row.items) ? row.items : [];
      const cloudMeal = {
        id: row.id,
        userKey,
        userId: row.user_id,
        dateKey: row.date_key,
        mealType: row.meal_type || "Almuerzo",
        mealName: row.meal_name || "",
        items,
        totals: row.totals && typeof row.totals === "object"
          ? row.totals
          : getNutritionCoreApi().calculateMealTotals(items),
        confidence: row.confidence || "media",
        briefNote: row.brief_note || "",
        userNote: row.user_note || "",
        deleted: !!row.deleted,
        createdAt: row.created_at || new Date().toISOString(),
        updatedAt: row.updated_at || row.created_at || new Date().toISOString(),
      };

      const existing = byId.get(cloudMeal.id);
      if (!existing) {
        byId.set(cloudMeal.id, cloudMeal);
        updated = true;
      } else {
        const cloudTs = toTimestampMs(row.updated_at || row.created_at);
        const localTs = toTimestampMs(existing.updatedAt || existing.createdAt);
        if (cloudTs > localTs || (cloudTs === localTs && cloudMeal.deleted && !existing.deleted)) {
          byId.set(cloudMeal.id, cloudMeal);
          updated = true;
        }
      }
    });

    if (updated) {
      nutritionMeals = Array.from(byId.values()).sort(
        (a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt),
      );
    }
  }

  if (updated) {
    saveNutritionStateLocal();
    if (currentView === "nutrition") {
      renderNutritionView();
    }
  }
}

function setNutritionDate(dateKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey || ""))) return;
  nutritionSelectedDate = dateKey;
  renderNutritionView();
}

function shiftNutritionDate(deltaDays) {
  const parts = nutritionSelectedDate.split("-").map(Number);
  const date = parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date();
  date.setDate(date.getDate() + Number(deltaDays || 0));
  nutritionSelectedDate = getDateKey(date);
  renderNutritionView();
}

function setNutritionDateToday() {
  nutritionSelectedDate = getDateKey(new Date());
  renderNutritionView();
}

function toggleNutritionGoalsEditor(forceState) {
  const editor = document.getElementById("nutrition-goals-editor");
  if (!editor) return;
  const shouldShow = typeof forceState === "boolean" ? forceState : editor.classList.contains("hidden");
  if (shouldShow) {
    const activeUser = getNutritionActiveUser();
    const goal = nutritionGoals[activeUser] || getDefaultNutritionGoalForUser();
    const calInput = document.getElementById("nutrition-goal-input-calories");
    const proInput = document.getElementById("nutrition-goal-input-protein");
    const carbInput = document.getElementById("nutrition-goal-input-carbs");
    const fatInput = document.getElementById("nutrition-goal-input-fat");
    if (calInput) calInput.value = Math.round(Number(goal.calories) || 2200);
    if (proInput) proInput.value = Math.round(Number(goal.protein) || 150);
    if (carbInput) carbInput.value = Math.round(Number(goal.carbs) || 240);
    if (fatInput) fatInput.value = Math.round(Number(goal.fat) || 70);
    editor.classList.remove("hidden");
  } else {
    editor.classList.add("hidden");
  }
}

function saveNutritionGoalsFromForm() {
  const activeUser = getNutritionActiveUser();
  const cal = Math.max(500, Math.round(Number(document.getElementById("nutrition-goal-input-calories")?.value) || 2200));
  const protein = Math.max(0, Math.round(Number(document.getElementById("nutrition-goal-input-protein")?.value) || 0));
  const carbs = Math.max(0, Math.round(Number(document.getElementById("nutrition-goal-input-carbs")?.value) || 0));
  const fat = Math.max(0, Math.round(Number(document.getElementById("nutrition-goal-input-fat")?.value) || 0));

  nutritionGoals[activeUser] = {
    calories: cal,
    protein,
    carbs,
    fat,
    updatedAt: new Date().toISOString(),
  };
  saveNutritionStateLocal();
  toggleNutritionGoalsEditor(false);
  renderNutritionView();
  saveToCloud();
  showToast("check-circle-2", "text-emerald-400", "Objetivos nutricionales guardados");
}

function getConfidenceBadgeClasses(confidence) {
  if (confidence === "alta") return "border-emerald-500/40 text-emerald-400 bg-slate-800";
  if (confidence === "baja") return "border-red-500/40 text-red-400 bg-slate-800";
  return "border-amber-500/40 text-amber-400 bg-slate-800";
}

function bindNutritionMealsListListener() {
  const listEl = document.getElementById("nutrition-meals-list");
  if (!listEl || listEl.dataset?.listenerBound === "true") return;
  if (!listEl.dataset) listEl.dataset = {};
  listEl.dataset.listenerBound = "true";
  listEl.addEventListener("click", (event) => {
    const btn = event.target?.closest?.("button[data-action][data-meal-id]");
    if (!btn || (typeof listEl.contains === "function" && !listEl.contains(btn))) return;
    const action = btn.getAttribute("data-action");
    const mealId = btn.getAttribute("data-meal-id");
    if (!mealId) return;
    if (action === "toggle") toggleNutritionMealDetails(mealId);
    else if (action === "edit") editNutritionMeal(mealId);
    else if (action === "repeat") repeatNutritionMeal(mealId);
    else if (action === "delete") deleteNutritionMeal(mealId);
  });
}

function renderNutritionView() {
  const activeUser = getNutritionActiveUser();
  const goal = nutritionGoals[activeUser] || getDefaultNutritionGoalForUser();
  const core = getNutritionCoreApi();
  const summary = core.aggregateDailyNutrition(nutritionMeals, nutritionSelectedDate, activeUser);
  const totals = summary.totals || { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

  const datePicker = document.getElementById("nutrition-date-picker");
  if (datePicker) datePicker.value = nutritionSelectedDate;

  const isLegacy = typeof isLegacyCompatibilityMode === "function" ? isLegacyCompatibilityMode() : true;
  const duoSlots = typeof resolveActiveDuoSlots === "function"
    ? resolveActiveDuoSlots()
    : { primary: { label: "Facu" }, secondary: { label: "Alma" } };

  const userBadge = document.getElementById("nutrition-active-user-badge");
  if (userBadge) {
    userBadge.textContent = isLegacy
      ? (activeUser === "alma" ? "Alma" : "Facu")
      : (duoSlots?.primary?.label || "Yo");
    userBadge.className = `px-2.5 py-1 rounded-md border text-xs font-mono uppercase tracking-wider ${
      activeUser === "alma"
        ? "border-[var(--accent-alma)] text-[var(--accent-alma)] bg-slate-800"
        : "border-[var(--accent-facu)] text-[var(--accent-facu)] bg-slate-800"
    }`;
  }

  const switcher = document.getElementById("nutrition-user-switcher");
  if (switcher) {
    switcher.classList.toggle("hidden", !isLegacy || whoTrainsToday !== "both");
    switcher.querySelectorAll("button[data-nutrition-user]").forEach((btn) => {
      const targetUser = btn.getAttribute("data-nutrition-user");
      const isActive = targetUser === activeUser;
      btn.className = isActive
        ? "px-3 py-1 rounded-md text-xs font-semibold bg-[var(--bg-elevated)] text-white border border-[var(--border-hover)]"
        : "px-3 py-1 rounded-md text-xs font-semibold text-slate-400 hover:text-white";
    });
  }

  const consumedEl = document.getElementById("nutrition-consumed-kcal");
  const goalEl = document.getElementById("nutrition-goal-kcal");
  const remainingEl = document.getElementById("nutrition-remaining-kcal");
  const calBarEl = document.getElementById("nutrition-calories-bar");

  const goalCalories = Math.max(1, Number(goal.calories) || 2200);
  const consumedCalories = Math.round(Number(totals.calories) || 0);
  const diffCalories = Math.round(goalCalories - consumedCalories);
  const calPct = Math.min(100, Math.max(0, Math.round((consumedCalories / goalCalories) * 100)));

  if (consumedEl) consumedEl.textContent = String(consumedCalories);
  if (goalEl) goalEl.textContent = String(goalCalories);
  if (remainingEl) {
    remainingEl.textContent = diffCalories >= 0
      ? `Restan ${diffCalories} kcal`
      : `Excedido por ${Math.abs(diffCalories)} kcal`;
  }
  if (calBarEl) {
    calBarEl.style.width = `${calPct}%`;
  }

  const macroConfigs = [
    { key: "protein", textId: "nutrition-protein-text", barId: "nutrition-protein-bar" },
    { key: "carbs", textId: "nutrition-carbs-text", barId: "nutrition-carbs-bar" },
    { key: "fat", textId: "nutrition-fat-text", barId: "nutrition-fat-bar" },
  ];
  macroConfigs.forEach(({ key, textId, barId }) => {
    const consumed = Math.round((Number(totals[key]) || 0) * 10) / 10;
    const target = Math.max(0, Math.round(Number(goal[key]) || 0));
    const pct = target > 0 ? Math.min(100, Math.max(0, Math.round((consumed / target) * 100))) : 0;
    const textEl = document.getElementById(textId);
    const barEl = document.getElementById(barId);
    if (textEl) textEl.textContent = `${consumed} / ${target} g`;
    if (barEl) barEl.style.width = `${pct}%`;
  });

  const countEl = document.getElementById("nutrition-meal-count");
  if (countEl) {
    countEl.textContent = `${summary.mealCount} ${summary.mealCount === 1 ? "registro" : "registros"}`;
  }

  const listEl = document.getElementById("nutrition-meals-list");
  if (listEl) {
    bindNutritionMealsListListener();
    if (!summary.meals.length) {
      listEl.innerHTML = `
        <div class="p-6 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-panel-alt)] text-center space-y-2">
          <i data-lucide="utensils" class="w-6 h-6 text-[var(--text-dim)] mx-auto"></i>
          <p class="text-sm font-medium text-[var(--text-main)]">Sin comidas registradas en esta fecha</p>
          <p class="text-xs text-[var(--text-dim)]">Escaneá un plato con la cámara o cargalo manualmente.</p>
        </div>
      `;
    } else {
      listEl.innerHTML = summary.meals
        .map((meal) => {
          const mealTotals = meal.totals || core.calculateMealTotals(meal.items || []);
          const items = Array.isArray(meal.items) ? meal.items : [];
          const isExpanded = expandedNutritionMealIds.has(meal.id);
          const safeId = escapeHTML(String(meal.id || ""));
          const safeName = escapeHTML(String(meal.mealName || "Comida sin título"));
          const safeType = escapeHTML(String(meal.mealType || "Comida"));
          const confidence = String(meal.confidence || "media");
          const safeConfidence = escapeHTML(confidence);
          const noteText = meal.briefNote || meal.userNote || "";

          return `
            <article class="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-panel-alt)] p-4 space-y-3">
              <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <button type="button" data-action="toggle" data-meal-id="${safeId}" class="text-left flex-1 space-y-1.5">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="px-2 py-0.5 rounded border border-[var(--border-strong)] bg-[var(--bg-panel)] text-[11px] font-mono uppercase text-[var(--text-main)]">${safeType}</span>
                    <span class="px-2 py-0.5 rounded border text-[11px] font-mono uppercase ${getConfidenceBadgeClasses(confidence)}">Confianza: ${safeConfidence}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <h4 class="text-sm font-bold text-[var(--text-main)]">${safeName}</h4>
                    <i data-lucide="${isExpanded ? "chevron-up" : "chevron-down"}" class="w-4 h-4 text-[var(--text-dim)]"></i>
                  </div>
                  <div class="flex flex-wrap items-center gap-3 text-xs text-[var(--text-dim)] tabular-nums font-mono">
                    <span class="text-[var(--text-main)] font-semibold">${Math.round(Number(mealTotals.calories) || 0)} kcal</span>
                    <span>P ${Number(mealTotals.protein) || 0} g</span>
                    <span>C ${Number(mealTotals.carbs) || 0} g</span>
                    <span>G ${Number(mealTotals.fat) || 0} g</span>
                  </div>
                </button>

                <div class="flex flex-wrap items-center gap-1.5">
                  <button type="button" data-action="edit" data-meal-id="${safeId}"
                    class="px-2.5 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-panel)] hover:border-[var(--border-hover)] text-xs font-semibold text-[var(--text-main)] flex items-center gap-1.5">
                    <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                    <span>Ver / Editar</span>
                  </button>
                  <button type="button" data-action="repeat" data-meal-id="${safeId}"
                    class="px-2.5 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-panel)] hover:border-[var(--border-hover)] text-xs font-semibold text-[var(--text-main)] flex items-center gap-1.5">
                    <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                    <span>Repetir comida</span>
                  </button>
                  <button type="button" data-action="delete" data-meal-id="${safeId}" aria-label="Eliminar comida"
                    class="p-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-panel)] hover:border-red-500/40 text-red-400">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </div>

              ${isExpanded ? `
                <div class="pt-3 border-t border-[var(--border-strong)] space-y-2">
                  ${noteText ? `<p class="text-xs text-[var(--text-dim)]">${escapeHTML(String(noteText))}</p>` : ""}
                  <div class="space-y-1.5">
                    ${items.map((item) => `
                      <div class="flex items-center justify-between gap-2 text-xs py-1 px-2.5 rounded bg-[var(--bg-panel)] border border-[var(--border-strong)]">
                        <span class="text-[var(--text-main)] truncate">${escapeHTML(String(item.name || "Alimento"))} (${Number(item.estimatedGrams) || 0} g)</span>
                        <span class="text-[var(--text-dim)] font-mono tabular-nums flex-shrink-0">
                          ${Math.round(Number(item.calories) || 0)} kcal · P ${Number(item.protein) || 0}g · C ${Number(item.carbs) || 0}g · G ${Number(item.fat) || 0}g
                        </span>
                      </div>
                    `).join("")}
                  </div>
                </div>
              ` : ""}
            </article>
          `;
        })
        .join("");
    }
  }

  safeCreateIcons();
}

function toggleNutritionMealDetails(mealId) {
  if (expandedNutritionMealIds.has(mealId)) {
    expandedNutritionMealIds.delete(mealId);
  } else {
    expandedNutritionMealIds.add(mealId);
  }
  renderNutritionView();
}

function repeatNutritionMeal(mealId) {
  const core = getNutritionCoreApi();
  const activeUser = getNutritionActiveUser();
  const nowIso = new Date().toISOString();
  const newId = `meal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const res = core.repeatMealToDate(nutritionMeals, mealId, nutritionSelectedDate, newId, nowIso);
  if (!res || !res.meal) return;

  res.meal.userKey = activeUser;
  res.meal.userId = getNutritionCloudUserId(activeUser);
  nutritionMeals = core.upsertMeal(nutritionMeals, res.meal);
  saveNutritionStateLocal();
  renderNutritionView();
  saveToCloud();
  showToast("copy", "text-emerald-400", "Comida repetida en el día seleccionado");
}

function deleteNutritionMeal(mealId) {
  showConfirmModal(
    "Eliminar comida",
    "Se eliminará este registro del historial nutricional.",
    () => {
      const core = getNutritionCoreApi();
      nutritionMeals = core.softDeleteMeal(nutritionMeals, mealId, new Date().toISOString());
      saveNutritionStateLocal();
      renderNutritionView();
      saveToCloud();
      showToast("trash-2", "text-red-400", "Comida eliminada");
    },
  );
}

function setScannerError(message) {
  const box = document.getElementById("food-scanner-error");
  const text = document.getElementById("food-scanner-error-text");
  if (!box || !text) return;
  if (!message) {
    box.classList.add("hidden");
    text.textContent = "";
  } else {
    text.textContent = message;
    box.classList.remove("hidden");
  }
}

function clearFoodLoadingStages() {
  if (!Array.isArray(foodLoadingTimers)) {
    foodLoadingTimers = [];
    return;
  }
  foodLoadingTimers.forEach((timerId) => clearTimeout(timerId));
  foodLoadingTimers = [];
}

function setFoodLoadingText(title, subtitle) {
  const titleEl = document.getElementById("food-loading-title");
  const subtitleEl = document.getElementById("food-loading-subtitle");
  if (titleEl && title) titleEl.textContent = title;
  if (subtitleEl && subtitle) subtitleEl.textContent = subtitle;
}

function startFoodLoadingStages(kind = "plate") {
  clearFoodLoadingStages();

  if (kind === "barcode") {
    setFoodLoadingText("Buscando producto...", "Consultando base de datos Open Food Facts");
    foodLoadingTimers.push(
      setTimeout(() => setFoodLoadingText("Procesando tabla nutricional...", "Calculando porción y macros"), 900),
    );
    return;
  }

  if (kind === "text") {
    setFoodLoadingText("Interpretando descripción...", "Identificando ingredientes y cantidades");
    foodLoadingTimers.push(
      setTimeout(() => setFoodLoadingText("Calculando macros...", "Estimando calorías y macronutrientes"), 900),
    );
    return;
  }

  if (kind === "refine") {
    setFoodLoadingText("Aplicando corrección...", "Recalculando porciones e ingredientes");
    foodLoadingTimers.push(
      setTimeout(() => setFoodLoadingText("Calculando macros...", "Actualizando balance nutricional"), 900),
    );
    return;
  }

  if (kind === "label") {
    setFoodLoadingText("Leyendo etiqueta nutricional...", "Extrayendo valores por porción y 100 g");
    foodLoadingTimers.push(
      setTimeout(() => setFoodLoadingText("Estimando porciones...", "Validando equivalencias calóricas"), 900),
      setTimeout(() => setFoodLoadingText("Calculando macros...", "Preparando resumen nutricional"), 1800),
    );
    return;
  }

  setFoodLoadingText("Identificando alimentos...", "Analizando composición del plato");
  foodLoadingTimers.push(
    setTimeout(() => setFoodLoadingText("Estimando porciones...", "Calculando gramos aproximados"), 900),
    setTimeout(() => setFoodLoadingText("Calculando macros...", "Verificando calorías, proteínas, carbos y grasas"), 1800),
  );
}

function setFoodScannerStep(step, loadingKind) {
  const modal = document.getElementById("food-scanner-modal");
  const headerEl = document.getElementById("food-scanner-header");
  const bodyEl = document.getElementById("food-scanner-body");
  const captureEl = document.getElementById("food-scanner-capture-step");
  const textEl = document.getElementById("food-scanner-text-step");
  const loadingEl = document.getElementById("food-scanner-loading");
  const reviewEl = document.getElementById("food-scanner-review-step");
  const footerEl = document.getElementById("food-scanner-footer");

  if (step !== "loading" && typeof clearFoodLoadingStages === "function") {
    clearFoodLoadingStages();
  }
  if (step !== "capture" && typeof stopBarcodeScanLoop === "function") {
    stopBarcodeScanLoop();
  }
  if (typeof stopFoodSpeechInput === "function") {
    stopFoodSpeechInput();
  }

  const isCapture = step === "capture";
  if (modal) modal.classList.toggle("scanner-capture-mode", isCapture);
  if (headerEl) headerEl.classList.toggle("hidden", isCapture);
  if (bodyEl) {
    bodyEl.classList.toggle("p-0", isCapture);
    bodyEl.classList.toggle("overflow-hidden", isCapture);
    bodyEl.classList.toggle("p-5", !isCapture);
    bodyEl.classList.toggle("overflow-y-auto", !isCapture);
    bodyEl.classList.toggle("space-y-4", !isCapture);
  }

  if (captureEl) captureEl.classList.toggle("hidden", !isCapture);
  if (textEl) textEl.classList.toggle("hidden", step !== "text");
  if (loadingEl) loadingEl.classList.toggle("hidden", step !== "loading");
  if (reviewEl) reviewEl.classList.toggle("hidden", step !== "review");
  if (footerEl) footerEl.classList.toggle("hidden", step !== "review");

  if (step === "loading" && typeof startFoodLoadingStages === "function") {
    startFoodLoadingStages(loadingKind || foodScannerState.captureMode || "plate");
  }
}

function updateFoodZoomControlsUI() {
  const controls = document.getElementById("food-zoom-controls");
  const btn1x = document.getElementById("btn-zoom-food-1x");
  const btn2x = document.getElementById("btn-zoom-food-2x");
  if (!controls) return;
  controls.classList.toggle("hidden", !foodCameraSupportsZoom);
  const is2x = Number(foodCameraZoom) >= 1.5;
  if (btn1x) {
    btn1x.className = `px-2.5 py-1 rounded-full text-[11px] font-mono font-bold transition-colors ${
      !is2x ? "bg-white text-black" : "text-white/80 hover:text-white"
    }`;
  }
  if (btn2x) {
    btn2x.className = `px-2.5 py-1 rounded-full text-[11px] font-mono font-bold transition-colors ${
      is2x ? "bg-white text-black" : "text-white/80 hover:text-white"
    }`;
  }
}

async function setFoodCameraZoom(factor) {
  const track = foodCameraStream?.getVideoTracks?.()[0];
  if (!track || typeof track.applyConstraints !== "function") return;
  const minZoom = Number(foodCameraZoomRange?.min) || 1;
  const maxZoom = Number(foodCameraZoomRange?.max) || 1;
  const targetZoom = Math.min(maxZoom, Math.max(minZoom, Number(factor) || 1));
  try {
    await track.applyConstraints({ advanced: [{ zoom: targetZoom }] });
    foodCameraZoom = Number(factor) || 1;
    updateFoodZoomControlsUI();
  } catch (err) {
    console.warn("Zoom constraint failed:", err);
  }
}

function updateFoodFlashButtonUI() {
  const btn = document.getElementById("btn-toggle-food-flash");
  if (!btn) return;
  btn.classList.toggle("hidden", !foodCameraSupportsFlash);
  btn.setAttribute("aria-pressed", foodCameraFlashOn ? "true" : "false");
  btn.className = `${foodCameraSupportsFlash ? "" : "hidden "}w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${
    foodCameraFlashOn
      ? "bg-amber-400 border-amber-300 text-black hover:bg-amber-300"
      : "bg-black/65 border-white/15 text-white hover:bg-black/85"
  }`;
  btn.innerHTML = `<i data-lucide="${foodCameraFlashOn ? "zap" : "zap-off"}" class="w-4 h-4"></i>`;
  safeCreateIcons();
}

async function toggleFoodCameraFlash() {
  const track = foodCameraStream?.getVideoTracks?.()[0];
  if (!track || typeof track.applyConstraints !== "function") {
    setScannerError("Tu cámara no está activa o no soporta control de flash.");
    return;
  }
  const nextState = !foodCameraFlashOn;
  try {
    await track.applyConstraints({ advanced: [{ torch: nextState }] });
    foodCameraFlashOn = nextState;
    setScannerError("");
    updateFoodFlashButtonUI();
  } catch (err) {
    console.warn("Torch constraint failed:", err);
    foodCameraFlashOn = false;
    updateFoodFlashButtonUI();
    setScannerError("Tu cámara o navegador no soporta activar el flash desde la web.");
  }
}

function cancelPendingFoodScannerRequests() {
  foodScannerRequestSeq += 1;
  if (foodScannerAbortController) {
    try {
      foodScannerAbortController.abort();
    } catch (_) {}
    foodScannerAbortController = null;
  }
}

function isFoodScannerRequestStale(opSeq, controller) {
  if (controller?.signal?.aborted) return true;
  if (opSeq !== foodScannerRequestSeq) return true;
  const modal = document.getElementById("food-scanner-modal");
  if (modal && modal.classList.contains("hidden")) return true;
  return false;
}

function stopBarcodeScanLoop() {
  if (foodBarcodeScanInterval) {
    clearInterval(foodBarcodeScanInterval);
    foodBarcodeScanInterval = null;
  }
  foodBarcodeScanBusy = false;
}

function releaseFoodCameraStreamOnly() {
  if (typeof stopBarcodeScanLoop === "function") stopBarcodeScanLoop();
  if (foodCameraStream) {
    foodCameraStream.getTracks().forEach((track) => {
      try {
        if (foodCameraFlashOn && track.kind === "video" && typeof track.applyConstraints === "function") {
          track.applyConstraints({ advanced: [{ torch: false }] }).catch(() => {});
        }
        track.stop();
      } catch (e) {
        console.warn("Error stopping camera track:", e);
      }
    });
    foodCameraStream = null;
  }
  foodCameraFlashOn = false;
  foodCameraSupportsFlash = false;
  foodCameraSupportsZoom = false;
  foodCameraZoom = 1;
  foodCameraZoomRange = { min: 1, max: 1 };
  if (typeof updateFoodFlashButtonUI === "function") updateFoodFlashButtonUI();
  if (typeof updateFoodZoomControlsUI === "function") updateFoodZoomControlsUI();
  const video = document.getElementById("food-camera-video");
  if (video) {
    video.srcObject = null;
  }
}

function stopFoodCamera() {
  foodCameraRequestSeq += 1;
  if (typeof releaseFoodCameraStreamOnly === "function") {
    releaseFoodCameraStreamOnly();
  }
}

async function startFoodCamera(facingMode, deviceId) {
  const reqId = ++foodCameraRequestSeq;
  if (typeof releaseFoodCameraStreamOnly === "function") {
    releaseFoodCameraStreamOnly();
  }
  const fallbackEl = document.getElementById("food-camera-fallback");
  const fallbackTextEl = document.getElementById("food-camera-fallback-text");
  const video = document.getElementById("food-camera-video");
  const switchBtn = document.getElementById("btn-switch-food-camera");
  const captureBtn = document.getElementById("btn-capture-food");

  if (fallbackEl) fallbackEl.classList.add("hidden");
  if (captureBtn) captureBtn.disabled = false;

  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
    if (fallbackTextEl) {
      fallbackTextEl.textContent = "Este navegador no soporta cámara en vivo. Podés elegir una foto desde tu galería.";
    }
    if (fallbackEl) fallbackEl.classList.remove("hidden");
    if (captureBtn) captureBtn.disabled = true;
    return;
  }

  try {
    const requestedFacing = facingMode || foodCameraFacingMode || "environment";
    const videoConstraints = deviceId
      ? { deviceId: { exact: deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
      : { facingMode: { ideal: requestedFacing }, width: { ideal: 1920 }, height: { ideal: 1080 } };

    const stream = await navigator.mediaDevices.getUserMedia({
      video: videoConstraints,
      audio: false,
    });

    const modal = document.getElementById("food-scanner-modal");
    if (reqId !== foodCameraRequestSeq || !modal || modal.classList.contains("hidden")) {
      stream.getTracks().forEach((track) => {
        try { track.stop(); } catch (_) {}
      });
      return;
    }

    if (typeof releaseFoodCameraStreamOnly === "function") {
      releaseFoodCameraStreamOnly();
    }
    foodCameraStream = stream;
    if (video) {
      let activeVideo = video;
      if (video.parentNode && typeof document.createElement === "function") {
        const freshVideo = document.createElement("video");
        freshVideo.id = video.id;
        freshVideo.className = video.className;
        freshVideo.playsInline = true;
        freshVideo.muted = true;
        freshVideo.autoplay = true;
        freshVideo.setAttribute("playsinline", "");
        freshVideo.setAttribute("muted", "");
        freshVideo.setAttribute("autoplay", "");
        video.parentNode.replaceChild(freshVideo, video);
        activeVideo = freshVideo;
      }
      activeVideo.srcObject = stream;
      if (reqId !== foodCameraRequestSeq || !modal || modal.classList.contains("hidden")) {
        if (typeof releaseFoodCameraStreamOnly === "function") releaseFoodCameraStreamOnly();
        return;
      }
      if (typeof activeVideo.play === "function") {
        await activeVideo.play();
      }
    }

    const activeVideoTrack = typeof stream.getVideoTracks === "function"
      ? stream.getVideoTracks()[0]
      : (typeof stream.getTracks === "function" ? stream.getTracks().find((t) => t.kind === "video") : null);
    const caps = activeVideoTrack && typeof activeVideoTrack.getCapabilities === "function"
      ? activeVideoTrack.getCapabilities()
      : null;
    const isTouchDevice = typeof window !== "undefined" && ("ontouchstart" in window || navigator.maxTouchPoints > 0);
    foodCameraSupportsFlash = Boolean(caps && caps.torch) || (isTouchDevice && requestedFacing === "environment");
    foodCameraFlashOn = false;
    if (typeof updateFoodFlashButtonUI === "function") updateFoodFlashButtonUI();

    const hasZoomCaps = Boolean(
      caps &&
      caps.zoom &&
      typeof caps.zoom.max === "number" &&
      caps.zoom.max > (Number(caps.zoom.min) || 1) &&
      activeVideoTrack &&
      typeof activeVideoTrack.applyConstraints === "function",
    );
    foodCameraSupportsZoom = hasZoomCaps;
    foodCameraZoom = 1;
    foodCameraZoomRange = hasZoomCaps
      ? { min: Number(caps.zoom.min) || 1, max: Number(caps.zoom.max) }
      : { min: 1, max: 1 };
    if (typeof updateFoodZoomControlsUI === "function") updateFoodZoomControlsUI();

    if (typeof navigator.mediaDevices.enumerateDevices === "function") {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        foodCameraDevices = devices.filter((d) => d.kind === "videoinput");
        if (switchBtn) {
          switchBtn.classList.toggle("hidden", foodCameraDevices.length <= 1);
        }
      } catch (_) {
        if (switchBtn) switchBtn.classList.add("hidden");
      }
    }

    if (reqId !== foodCameraRequestSeq || !modal || modal.classList.contains("hidden")) {
      if (typeof releaseFoodCameraStreamOnly === "function") releaseFoodCameraStreamOnly();
      return;
    }

    if (foodScannerState?.captureMode === "barcode" && typeof startBarcodeScanLoop === "function") {
      startBarcodeScanLoop();
    }
  } catch (err) {
    if (reqId !== foodCameraRequestSeq) return;
    if (typeof releaseFoodCameraStreamOnly === "function") releaseFoodCameraStreamOnly();
    console.warn("Food camera error:", err);
    if (fallbackTextEl) {
      fallbackTextEl.textContent = "Permiso de cámara denegado o cámara no disponible. Podés elegir una imagen desde tu galería.";
    }
    if (fallbackEl) fallbackEl.classList.remove("hidden");
    if (captureBtn) captureBtn.disabled = true;
  }
}

function switchFoodCamera() {
  if (foodCameraDevices.length > 1) {
    foodCameraDeviceIndex = (foodCameraDeviceIndex + 1) % foodCameraDevices.length;
    startFoodCamera(foodCameraFacingMode, foodCameraDevices[foodCameraDeviceIndex].deviceId);
  } else {
    foodCameraFacingMode = foodCameraFacingMode === "environment" ? "user" : "environment";
    startFoodCamera(foodCameraFacingMode);
  }
}

function setFoodCaptureMode(mode) {
  if (typeof cancelPendingFoodScannerRequests === "function") cancelPendingFoodScannerRequests();
  const nextMode = mode === "barcode" || mode === "label" ? mode : "plate";
  foodScannerState.captureMode = nextMode;
  if (typeof setScannerError === "function") setScannerError("");

  const badge = document.getElementById("food-capture-badge");
  if (badge) {
    badge.textContent =
      nextMode === "barcode"
        ? "Escaneá el código"
        : nextMode === "label"
          ? "Encuadrá la etiqueta"
          : "Encuadrá tu plato";
  }

  const framingGuide = document.getElementById("food-framing-guide");
  const framingReticle = document.getElementById("food-framing-reticle");
  const framingHint = document.getElementById("food-framing-hint");
  const barcodeGuide = document.getElementById("food-barcode-guide");
  const barcodeManualBar = document.getElementById("food-barcode-manual-bar");
  const barcodeNotFound = document.getElementById("food-barcode-not-found");
  const preNoteInput = document.getElementById("food-pre-note-input");

  if (framingGuide) framingGuide.classList.toggle("hidden", nextMode === "barcode");
  if (barcodeGuide) barcodeGuide.classList.toggle("hidden", nextMode !== "barcode");
  if (barcodeManualBar) barcodeManualBar.classList.toggle("hidden", nextMode !== "barcode");
  if (barcodeNotFound) barcodeNotFound.classList.add("hidden");
  if (preNoteInput) preNoteInput.classList.toggle("hidden", nextMode === "barcode");

  if (framingReticle) {
    framingReticle.className = nextMode === "label"
      ? "relative w-[68%] max-w-[260px] aspect-[3/4] transition-all duration-200"
      : "relative w-[74%] max-w-[320px] aspect-square transition-all duration-200";
  }
  if (framingHint) {
    framingHint.textContent = nextMode === "label"
      ? "Encuadrá la tabla nutricional nítida"
      : "Encuadrá el plato con buena luz";
  }

  const selector = document.getElementById("food-capture-mode-selector");
  if (selector && typeof selector.querySelectorAll === "function") {
    selector.querySelectorAll("button[data-capture-mode]").forEach((btn) => {
      const btnMode = btn.getAttribute("data-capture-mode");
      const active = btnMode === nextMode;
      btn.className = active
        ? "py-2 px-2 rounded-lg text-xs font-semibold transition-colors bg-emerald-500 text-white"
        : "py-2 px-2 rounded-lg text-xs font-semibold transition-colors text-zinc-300 hover:text-white";
    });
  }

  if (nextMode === "barcode") {
    if (typeof startBarcodeScanLoop === "function") startBarcodeScanLoop();
  } else {
    if (typeof stopBarcodeScanLoop === "function") stopBarcodeScanLoop();
  }
}

async function scanCurrentVideoFrameForBarcode() {
  const video = document.getElementById("food-camera-video");
  const scannerCore = typeof window !== "undefined" ? window.BarcodeScannerCore : null;
  if (!video || !video.videoWidth || !video.videoHeight || !scannerCore?.detectBarcodeFromCanvas) {
    return null;
  }

  const maxDim = 800;
  const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
  const targetW = Math.max(1, Math.round(video.videoWidth * scale));
  const targetH = Math.max(1, Math.round(video.videoHeight * scale));

  if (!foodBarcodeCanvas && typeof document.createElement === "function") {
    foodBarcodeCanvas = document.createElement("canvas");
  }
  if (!foodBarcodeCanvas) return null;

  foodBarcodeCanvas.width = targetW;
  foodBarcodeCanvas.height = targetH;
  const ctx = foodBarcodeCanvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, targetW, targetH);

  if (!foodBarcodeDetector && typeof scannerCore.createBarcodeDetectorIfSupported === "function") {
    foodBarcodeDetector = scannerCore.createBarcodeDetectorIfSupported();
  }
  return scannerCore.detectBarcodeFromCanvas(foodBarcodeCanvas, foodBarcodeDetector);
}

function startBarcodeScanLoop() {
  stopBarcodeScanLoop();
  const scannerCore = typeof window !== "undefined" ? window.BarcodeScannerCore : null;
  if (!scannerCore || typeof scannerCore.detectBarcodeFromCanvas !== "function") return;
  if (!foodBarcodeDetector && typeof scannerCore.createBarcodeDetectorIfSupported === "function") {
    foodBarcodeDetector = scannerCore.createBarcodeDetectorIfSupported();
  }

  foodBarcodeScanInterval = setInterval(async () => {
    if (foodScannerState.captureMode !== "barcode" || foodBarcodeScanBusy || !foodCameraStream) return;
    const modal = document.getElementById("food-scanner-modal");
    const captureEl = document.getElementById("food-scanner-capture-step");
    if (!modal || modal.classList.contains("hidden") || !captureEl || captureEl.classList.contains("hidden")) {
      return;
    }

    const opSeq = foodScannerRequestSeq;
    foodBarcodeScanBusy = true;
    try {
      const code = await scanCurrentVideoFrameForBarcode();
      if (
        code &&
        opSeq === foodScannerRequestSeq &&
        foodScannerState.captureMode === "barcode" &&
        !modal.classList.contains("hidden")
      ) {
        stopBarcodeScanLoop();
        await lookupFoodBarcode(code);
      }
    } catch (_) {
      // Ignore transient frame decode errors
    } finally {
      foodBarcodeScanBusy = false;
    }
  }, 250);
}

function retryBarcodeScan() {
  const notFoundBox = document.getElementById("food-barcode-not-found");
  if (notFoundBox) notFoundBox.classList.add("hidden");
  setScannerError("");
  if (foodScannerState.captureMode === "barcode") {
    startBarcodeScanLoop();
  }
}

function switchToLabelFromBarcodeError() {
  setFoodCaptureMode("label");
}

function submitManualBarcode() {
  const input = document.getElementById("food-manual-barcode-input");
  const code = (input?.value || "").trim();
  lookupFoodBarcode(code);
}

function triggerFoodGalleryPicker() {
  const input = document.getElementById("food-gallery-input");
  if (input) input.click();
}

function compressImageToJpegDataUrl(source, sourceWidth, sourceHeight) {
  const width = Math.max(1, Number(sourceWidth) || 1);
  const height = Math.max(1, Number(sourceHeight) || 1);
  const maxDimension = 1024;
  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas no disponible");
  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
  return canvas.toDataURL("image/jpeg", 0.78);
}

async function captureFoodFrame() {
  if (foodScannerState.captureMode === "barcode") {
    if (foodBarcodeScanBusy) return;
    const opSeq = foodScannerRequestSeq;
    setScannerError("");
    stopBarcodeScanLoop();
    foodBarcodeScanBusy = true;
    let code = null;
    try {
      code = await scanCurrentVideoFrameForBarcode();
    } catch (_) {
      code = null;
    } finally {
      foodBarcodeScanBusy = false;
    }
    const modal = document.getElementById("food-scanner-modal");
    if (
      opSeq !== foodScannerRequestSeq ||
      (modal && modal.classList.contains("hidden")) ||
      foodScannerState.captureMode !== "barcode"
    ) {
      return;
    }
    if (code) {
      lookupFoodBarcode(code);
    } else {
      setScannerError("No se detectó un código de barras. Alinealo al recuadro o ingresalo manualmente.");
    }
    return;
  }

  const video = document.getElementById("food-camera-video");
  if (!video || !video.videoWidth || !video.videoHeight) {
    setScannerError("La cámara todavía se está inicializando. Intentá de nuevo o elegí una imagen de la galería.");
    return;
  }

  const dataUrl = compressImageToJpegDataUrl(video, video.videoWidth, video.videoHeight);
  stopFoodCamera();

  const preNote = document.getElementById("food-pre-note-input")?.value?.trim() || "";
  const analysisMode = foodScannerState.captureMode === "label" ? "label" : "plate";
  foodScannerState.compressedImage = dataUrl;
  foodScannerState.userNote = preNote;
  analyzeFoodImage(dataUrl, preNote, analysisMode);
}

function handleFoodGallerySelect(event) {
  const file = event?.target?.files?.[0];
  if (event?.target) event.target.value = "";
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = async () => {
      if (foodScannerState.captureMode === "barcode" && window.BarcodeScannerCore?.detectBarcodeFromCanvas) {
        if (foodBarcodeScanBusy) return;
        const opSeq = foodScannerRequestSeq;
        stopBarcodeScanLoop();
        foodBarcodeScanBusy = true;
        let detected = null;
        try {
          const maxDim = 800;
          const w = img.naturalWidth || img.width || 1;
          const h = img.naturalHeight || img.height || 1;
          const scale = Math.min(1, maxDim / Math.max(w, h));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const detector = window.BarcodeScannerCore.createBarcodeDetectorIfSupported?.() || null;
            detected = await window.BarcodeScannerCore.detectBarcodeFromCanvas(canvas, detector);
          }
        } catch (_) {
          // Fall through to label/plate notice or image analysis
        } finally {
          foodBarcodeScanBusy = false;
        }
        const modal = document.getElementById("food-scanner-modal");
        if (
          opSeq !== foodScannerRequestSeq ||
          (modal && modal.classList.contains("hidden")) ||
          foodScannerState.captureMode !== "barcode"
        ) {
          return;
        }
        if (detected) {
          lookupFoodBarcode(detected);
          return;
        }
        setScannerError("No se detectó un código de barras en la imagen. Probá en modo Etiqueta o ingresá el código.");
        return;
      }

      const dataUrl = compressImageToJpegDataUrl(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
      stopFoodCamera();
      const preNote = document.getElementById("food-pre-note-input")?.value?.trim() || "";
      const analysisMode = foodScannerState.captureMode === "label" ? "label" : "plate";
      foodScannerState.compressedImage = dataUrl;
      foodScannerState.userNote = preNote;
      analyzeFoodImage(dataUrl, preNote, analysisMode);
    };
    img.onerror = () => {
      setScannerError("No se pudo leer la imagen seleccionada.");
    };
    img.src = String(reader.result || "");
  };
  reader.onerror = () => {
    setScannerError("No se pudo cargar el archivo seleccionado.");
  };
  reader.readAsDataURL(file);
}

function getAnalyzeFoodEndpoint() {
  const customUrl = getCloudApiBaseUrl();
  if (customUrl) {
    return `${customUrl.replace(/\/+$/, "")}/api/analyze-food`;
  }
  if (window.__CLOUD_API_URL__) {
    return `${window.__CLOUD_API_URL__.replace(/\/+$/, "")}/api/analyze-food`;
  }
  const isNative = Boolean(window.Capacitor?.isNativePlatform?.());
  if (
    !isNative &&
    typeof window !== "undefined" &&
    window.location &&
    /^https?:$/i.test(window.location.protocol) &&
    window.location.origin !== "null"
  ) {
    return `${window.location.origin}/api/analyze-food`;
  }
  return null;
}

function getBarcodeFoodEndpoint() {
  const customUrl = getCloudApiBaseUrl();
  if (customUrl) {
    return `${customUrl.replace(/\/+$/, "")}/api/barcode-food`;
  }
  if (window.__CLOUD_API_URL__) {
    return `${window.__CLOUD_API_URL__.replace(/\/+$/, "")}/api/barcode-food`;
  }
  const isNative = Boolean(window.Capacitor?.isNativePlatform?.());
  if (
    !isNative &&
    typeof window !== "undefined" &&
    window.location &&
    /^https?:$/i.test(window.location.protocol) &&
    window.location.origin !== "null"
  ) {
    return `${window.location.origin}/api/barcode-food`;
  }
  return null;
}

function applyAnalysisResponseToState(data, extras = {}) {
  foodScannerState.mealName = data.mealName || extras.defaultMealName || "Comida escaneada";
  foodScannerState.confidence = data.confidence || "media";
  foodScannerState.briefNote = data.briefNote || "";
  if (extras.userNote !== undefined) foodScannerState.userNote = extras.userNote;
  foodScannerState.items = Array.isArray(data.items)
    ? data.items.map((item) => ({ ...item }))
    : [];
  foodScannerState.suggestedAddons = Array.isArray(data.suggestedAddons)
    ? data.suggestedAddons.map((addon) => ({ ...addon, enabled: Boolean(addon.enabled) }))
    : [];
  foodScannerState.labelInfo = data.labelInfo || null;
  foodScannerState.labelScaleMode = "serving";
  foodScannerState.labelServingItems = foodScannerState.labelInfo
    ? foodScannerState.items.map((item) => ({ ...item }))
    : null;
  foodScannerState.portionMultiplier = 1;
}

async function lookupFoodBarcode(rawCode) {
  const code = String(rawCode || "").trim();
  if (!/^\d{8,14}$/.test(code)) {
    setScannerError("Ingresá un código de barras válido de 8 a 14 dígitos.");
    return;
  }

  if (typeof cancelPendingFoodScannerRequests === "function") {
    cancelPendingFoodScannerRequests();
  }
  const opSeq = ++foodScannerRequestSeq;
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  foodScannerAbortController = controller;

  setScannerError("");
  const notFoundBox = document.getElementById("food-barcode-not-found");
  if (notFoundBox) notFoundBox.classList.add("hidden");
  stopBarcodeScanLoop();
  setFoodScannerStep("loading", "barcode");

  const endpoint = getBarcodeFoodEndpoint();
  if (!endpoint) {
    if (foodScannerAbortController === controller) foodScannerAbortController = null;
    clearFoodLoadingStages();
    setScannerError("No hay un servidor configurado para buscar códigos de barras.");
    setFoodScannerStep("capture");
    return;
  }

  try {
    const response = await fetch(`${endpoint}?code=${encodeURIComponent(code)}`, {
      method: "GET",
      headers: {
        ...(typeof getApiAuthHeaders === "function" ? getApiAuthHeaders() : {}),
      },
      signal: controller?.signal,
    });
    if (isFoodScannerRequestStale(opSeq, controller)) return;

    const data = await response.json().catch(() => ({}));
    if (isFoodScannerRequestStale(opSeq, controller)) return;
    if (foodScannerAbortController === controller) foodScannerAbortController = null;
    clearFoodLoadingStages();

    if (response.status === 404 || data?.errorCode === "PRODUCT_NOT_FOUND") {
      setFoodScannerStep("capture");
      const notFoundEl = document.getElementById("food-barcode-not-found");
      const notFoundText = document.getElementById("food-barcode-not-found-text");
      if (notFoundText) {
        notFoundText.textContent = data?.error || "Producto no encontrado. Escaneá la etiqueta nutricional.";
      }
      if (notFoundEl) notFoundEl.classList.remove("hidden");
      return;
    }

    if (!response.ok) {
      setScannerError(data?.error || `No se pudo consultar el código (HTTP ${response.status}).`);
      setFoodScannerStep("capture");
      return;
    }

    stopFoodCamera();
    foodScannerState.mode = "barcode";
    foodScannerState.compressedImage = "";
    applyAnalysisResponseToState(data, { defaultMealName: "Producto escaneado", userNote: "" });
    foodScannerState.confidence = data.confidence || "alta";
    setFoodScannerStep("review");
    renderFoodReviewModal();
  } catch (err) {
    if (foodScannerAbortController === controller) foodScannerAbortController = null;
    if (isFoodScannerRequestStale(opSeq, controller) || err?.name === "AbortError") return;
    console.warn("lookupFoodBarcode error:", err);
    clearFoodLoadingStages();
    setScannerError("Error de conexión al buscar el producto. Verificá tu conexión o probá Escanear etiqueta.");
    setFoodScannerStep("capture");
  }
}

async function analyzeFoodImage(dataUrl, userNote = "", captureMode = "plate") {
  const mode = captureMode === "label" ? "label" : "plate";
  if (typeof cancelPendingFoodScannerRequests === "function") {
    cancelPendingFoodScannerRequests();
  }
  const opSeq = ++foodScannerRequestSeq;
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  foodScannerAbortController = controller;

  setScannerError("");
  setFoodScannerStep("loading", mode);

  const endpoint = getAnalyzeFoodEndpoint();
  if (!endpoint) {
    if (foodScannerAbortController === controller) foodScannerAbortController = null;
    clearFoodLoadingStages();
    setScannerError("No hay un servidor de análisis configurado. Podés cargar la comida manualmente.");
    foodScannerState.items = foodScannerState.items.length ? foodScannerState.items : [createEmptyReviewItem()];
    setFoodScannerStep("review");
    renderFoodReviewModal();
    return;
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(typeof getApiAuthHeaders === "function" ? getApiAuthHeaders() : {}),
      },
      body: JSON.stringify({ mode, image: dataUrl, userNote }),
      signal: controller?.signal,
    });
    if (isFoodScannerRequestStale(opSeq, controller)) return;

    const data = await response.json().catch(() => ({}));
    if (isFoodScannerRequestStale(opSeq, controller)) return;
    if (foodScannerAbortController === controller) foodScannerAbortController = null;
    clearFoodLoadingStages();
    if (!response.ok) {
      const errMsg = data?.error || `No se pudo analizar la imagen (HTTP ${response.status}).`;
      setScannerError(errMsg);
      if (foodScannerState.items.length > 0) {
        setFoodScannerStep("review");
        renderFoodReviewModal();
      } else {
        setFoodScannerStep("capture");
        startFoodCamera(foodCameraFacingMode);
      }
      return;
    }

    applyAnalysisResponseToState(data, {
      defaultMealName: mode === "label" ? "Producto de etiqueta" : "Comida escaneada",
      userNote: userNote || "",
    });

    setFoodScannerStep("review");
    renderFoodReviewModal();
  } catch (err) {
    if (foodScannerAbortController === controller) foodScannerAbortController = null;
    if (isFoodScannerRequestStale(opSeq, controller) || err?.name === "AbortError") return;
    console.warn("analyzeFoodImage error:", err);
    clearFoodLoadingStages();
    setScannerError("Error de conexión al analizar la imagen. Verificá tu conexión o cargala manualmente.");
    if (foodScannerState.items.length > 0) {
      setFoodScannerStep("review");
      renderFoodReviewModal();
    } else {
      setFoodScannerStep("capture");
      startFoodCamera(foodCameraFacingMode);
    }
  }
}

async function analyzeFoodText(text) {
  const cleanText = String(text || "").trim();
  if (!cleanText) {
    setScannerError("Describí la comida antes de analizar.");
    return;
  }

  if (typeof cancelPendingFoodScannerRequests === "function") {
    cancelPendingFoodScannerRequests();
  }
  const opSeq = ++foodScannerRequestSeq;
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  foodScannerAbortController = controller;

  setScannerError("");
  setFoodScannerStep("loading", "text");

  const endpoint = getAnalyzeFoodEndpoint();
  if (!endpoint) {
    if (foodScannerAbortController === controller) foodScannerAbortController = null;
    clearFoodLoadingStages();
    setScannerError("No hay un servidor de análisis configurado. Podés cargar la comida manualmente.");
    setFoodScannerStep("text");
    return;
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(typeof getApiAuthHeaders === "function" ? getApiAuthHeaders() : {}),
      },
      body: JSON.stringify({ mode: "text", text: cleanText }),
      signal: controller?.signal,
    });
    if (isFoodScannerRequestStale(opSeq, controller)) return;

    const data = await response.json().catch(() => ({}));
    if (isFoodScannerRequestStale(opSeq, controller)) return;
    if (foodScannerAbortController === controller) foodScannerAbortController = null;
    clearFoodLoadingStages();

    if (!response.ok) {
      setScannerError(data?.error || `No se pudo analizar la descripción (HTTP ${response.status}).`);
      setFoodScannerStep("text");
      return;
    }

    foodScannerState.mode = "text";
    foodScannerState.compressedImage = "";
    applyAnalysisResponseToState(data, { defaultMealName: "Comida descripta", userNote: cleanText });
    setFoodScannerStep("review");
    renderFoodReviewModal();
  } catch (err) {
    if (foodScannerAbortController === controller) foodScannerAbortController = null;
    if (isFoodScannerRequestStale(opSeq, controller) || err?.name === "AbortError") return;
    console.warn("analyzeFoodText error:", err);
    clearFoodLoadingStages();
    setScannerError("Error de conexión al analizar la descripción. Verificá tu conexión o cargala manualmente.");
    setFoodScannerStep("text");
  }
}

async function analyzeFoodRefine(correction) {
  const cleanCorrection = String(correction || "").trim();
  if (!cleanCorrection) {
    setScannerError("Escribí qué querés corregir o aclarar para re-analizar.");
    return;
  }

  if (typeof cancelPendingFoodScannerRequests === "function") {
    cancelPendingFoodScannerRequests();
  }
  const opSeq = ++foodScannerRequestSeq;
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  foodScannerAbortController = controller;

  setScannerError("");
  setFoodScannerStep("loading", "refine");

  const endpoint = getAnalyzeFoodEndpoint();
  if (!endpoint) {
    if (foodScannerAbortController === controller) foodScannerAbortController = null;
    clearFoodLoadingStages();
    setScannerError("No hay un servidor de análisis configurado.");
    setFoodScannerStep("review");
    renderFoodReviewModal();
    return;
  }

  const prevAddons = Array.isArray(foodScannerState.suggestedAddons) ? foodScannerState.suggestedAddons : [];
  const prevEnabledAddonIds = new Set(
    prevAddons.filter((a) => a && a.enabled === true && a.id).map((a) => String(a.id)),
  );
  const prevEnabledAddonNames = new Set(
    prevAddons
      .filter((a) => a && a.enabled === true && a.name)
      .map((a) => String(a.name).trim().toLowerCase()),
  );

  const previousAnalysis = {
    mealName: foodScannerState.mealName || "",
    items: Array.isArray(foodScannerState.items) ? foodScannerState.items : [],
    confidence: foodScannerState.confidence || "media",
    briefNote: foodScannerState.briefNote || "",
    suggestedAddons: prevAddons,
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(typeof getApiAuthHeaders === "function" ? getApiAuthHeaders() : {}),
      },
      body: JSON.stringify({
        mode: "refine",
        previousAnalysis,
        correction: cleanCorrection,
      }),
      signal: controller?.signal,
    });
    if (isFoodScannerRequestStale(opSeq, controller)) return;

    const data = await response.json().catch(() => ({}));
    if (isFoodScannerRequestStale(opSeq, controller)) return;
    if (foodScannerAbortController === controller) foodScannerAbortController = null;
    clearFoodLoadingStages();

    if (!response.ok) {
      setScannerError(data?.error || `No se pudo corregir el análisis (HTTP ${response.status}).`);
      setFoodScannerStep("review");
      renderFoodReviewModal();
      return;
    }

    const mergedAddons = Array.isArray(data.suggestedAddons)
      ? data.suggestedAddons.map((addon) => {
          if (!addon || typeof addon !== "object") return addon;
          const wasEnabled =
            (addon.id && prevEnabledAddonIds.has(String(addon.id))) ||
            (addon.name && prevEnabledAddonNames.has(String(addon.name).trim().toLowerCase()));
          return {
            ...addon,
            enabled: addon.enabled === true || Boolean(wasEnabled),
          };
        })
      : [];

    applyAnalysisResponseToState(
      { ...data, suggestedAddons: mergedAddons },
      {
        defaultMealName: foodScannerState.mealName || "Comida corregida",
        userNote: "",
      },
    );
    setFoodScannerStep("review");
    renderFoodReviewModal();
  } catch (err) {
    if (foodScannerAbortController === controller) foodScannerAbortController = null;
    if (isFoodScannerRequestStale(opSeq, controller) || err?.name === "AbortError") return;
    console.warn("analyzeFoodRefine error:", err);
    clearFoodLoadingStages();
    setScannerError("Error de conexión al corregir el análisis.");
    setFoodScannerStep("review");
    renderFoodReviewModal();
  }
}

function submitFoodTextDescription() {
  const input = document.getElementById("food-text-description-input");
  const text = (input?.value || "").trim();
  analyzeFoodText(text);
}

function updateSpeechButtonsVisibility() {
  const hasSpeech =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  ["btn-voice-food-text", "btn-voice-food-refine"].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.classList.toggle("hidden", !hasSpeech);
  });
}

function resetSpeechButtonUI(buttonId, isListening) {
  if (!buttonId) return;
  const btn = document.getElementById(buttonId);
  if (!btn) return;
  btn.setAttribute("aria-pressed", isListening ? "true" : "false");
  btn.classList.toggle("border-red-500/60", isListening);
  btn.classList.toggle("text-red-400", isListening);
  const label = btn.querySelector("span");
  if (label) label.textContent = isListening ? "Escuchando..." : "Dictar";
}

function stopFoodSpeechInput() {
  if (foodSpeechRecognition) {
    const rec = foodSpeechRecognition;
    foodSpeechRecognition = null;
    try {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      if (typeof rec.stop === "function") rec.stop();
    } catch (_) {}
  }
  if (foodSpeechButtonId) {
    resetSpeechButtonUI(foodSpeechButtonId, false);
  }
  foodSpeechTargetId = null;
  foodSpeechButtonId = null;
}

function toggleFoodSpeechInput(inputId, buttonId) {
  const SpeechRec = typeof window !== "undefined"
    ? (window.SpeechRecognition || window.webkitSpeechRecognition)
    : null;
  if (!SpeechRec) return;

  if (foodSpeechRecognition && foodSpeechTargetId === inputId) {
    stopFoodSpeechInput();
    return;
  }

  stopFoodSpeechInput();
  const inputEl = document.getElementById(inputId);
  if (!inputEl) return;

  try {
    const recognition = new SpeechRec();
    recognition.lang = "es-AR";
    recognition.interimResults = false;
    recognition.continuous = false;

    foodSpeechRecognition = recognition;
    foodSpeechTargetId = inputId;
    foodSpeechButtonId = buttonId;
    resetSpeechButtonUI(buttonId, true);

    recognition.onresult = (event) => {
      const transcript = Array.from(event?.results || [])
        .map((res) => res?.[0]?.transcript || "")
        .join(" ")
        .trim();
      if (transcript && inputEl) {
        const prev = (inputEl.value || "").trim();
        inputEl.value = prev ? `${prev} ${transcript}` : transcript;
      }
    };
    recognition.onerror = () => {
      stopFoodSpeechInput();
    };
    recognition.onend = () => {
      stopFoodSpeechInput();
    };

    recognition.start();
  } catch (err) {
    console.warn("SpeechRecognition error:", err);
    stopFoodSpeechInput();
  }
}

function reanalyzeCurrentFood() {
  const noteInput = document.getElementById("food-review-user-note");
  const userNote = noteInput ? noteInput.value.trim() : "";
  if (!userNote) {
    setScannerError("Escribí qué querés corregir o aclarar para re-analizar.");
    return;
  }
  foodScannerState.userNote = userNote;

  if (Array.isArray(foodScannerState.items) && foodScannerState.items.length > 0) {
    analyzeFoodRefine(userNote);
    return;
  }

  if (!foodScannerState.compressedImage) return;
  analyzeFoodImage(foodScannerState.compressedImage, userNote, foodScannerState.captureMode || "plate");
}

function createEmptyReviewItem() {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: "",
    estimatedGrams: 100,
    baseGrams: 100,
    calories: 0,
    baseCalories: 0,
    protein: 0,
    baseProtein: 0,
    carbs: 0,
    baseCarbs: 0,
    fat: 0,
    baseFat: 0,
  };
}

function inferDefaultMealTypeByHour() {
  const core = typeof getNutritionCoreApi === "function" ? getNutritionCoreApi() : null;
  if (core && typeof core.classifyMealTypeByHour === "function") {
    return core.classifyMealTypeByHour();
  }
  const hour = new Date().getHours();
  if (hour >= 5 && hour <= 10) return "Desayuno";
  if (hour >= 11 && hour <= 15) return "Almuerzo";
  if (hour >= 16 && hour <= 19) return "Merienda";
  if (hour >= 20 && hour <= 23) return "Cena";
  return "Snack";
}

function openFoodScannerModal(mode = "camera") {
  const modal = document.getElementById("food-scanner-modal");
  if (!modal) return;
  if (typeof cancelPendingFoodScannerRequests === "function") cancelPendingFoodScannerRequests();
  setScannerError("");
  stopFoodCamera();

  const preNoteInput = document.getElementById("food-pre-note-input");
  if (preNoteInput) preNoteInput.value = "";
  const textDescInput = document.getElementById("food-text-description-input");
  if (textDescInput && mode === "text") textDescInput.value = "";
  const manualBarcodeInput = document.getElementById("food-manual-barcode-input");
  if (manualBarcodeInput) manualBarcodeInput.value = "";

  foodScannerState = {
    mode,
    captureMode: "plate",
    editingMealId: null,
    compressedImage: "",
    mealName: mode === "manual" ? "" : "Comida escaneada",
    mealType: inferDefaultMealTypeByHour(),
    confidence: mode === "manual" ? "alta" : "media",
    briefNote: "",
    userNote: "",
    items: mode === "manual" ? [createEmptyReviewItem()] : [],
    suggestedAddons: [],
    portionMultiplier: 1,
    labelInfo: null,
    labelScaleMode: "serving",
    labelServingItems: null,
  };

  const titleEl = document.getElementById("food-scanner-modal-title");
  if (titleEl) {
    titleEl.textContent =
      mode === "manual"
        ? "Agregar comida manual"
        : mode === "text"
          ? "Describir comida"
          : "Escanear comida";
  }

  modal.classList.remove("hidden");
  updateSpeechButtonsVisibility();

  if (mode === "manual") {
    setFoodScannerStep("review");
    renderFoodReviewModal();
  } else if (mode === "text") {
    setFoodScannerStep("text");
    if (textDescInput && typeof textDescInput.focus === "function") {
      setTimeout(() => textDescInput.focus(), 50);
    }
  } else {
    setFoodCaptureMode("plate");
    setFoodScannerStep("capture");
    startFoodCamera(foodCameraFacingMode);
  }
  safeCreateIcons();
}

function editNutritionMeal(mealId) {
  const meal = (nutritionMeals || []).find((m) => m && m.id === mealId && !m.deleted);
  if (!meal) return;

  const modal = document.getElementById("food-scanner-modal");
  if (!modal) return;
  if (typeof cancelPendingFoodScannerRequests === "function") cancelPendingFoodScannerRequests();
  stopFoodCamera();
  setScannerError("");

  foodScannerState = {
    mode: "edit",
    captureMode: "plate",
    editingMealId: meal.id,
    compressedImage: "",
    mealName: meal.mealName || "",
    mealType: meal.mealType || "Almuerzo",
    confidence: meal.confidence || "media",
    briefNote: meal.briefNote || "",
    userNote: meal.userNote || "",
    items: Array.isArray(meal.items) && meal.items.length
      ? meal.items.map((item) => ({ ...item }))
      : [createEmptyReviewItem()],
    suggestedAddons: [],
    portionMultiplier: 1,
    labelInfo: null,
    labelScaleMode: "serving",
    labelServingItems: null,
  };

  const titleEl = document.getElementById("food-scanner-modal-title");
  if (titleEl) titleEl.textContent = "Editar comida";

  modal.classList.remove("hidden");
  setFoodScannerStep("review");
  renderFoodReviewModal();
}

function closeFoodScannerModal() {
  if (typeof cancelPendingFoodScannerRequests === "function") cancelPendingFoodScannerRequests();
  clearFoodLoadingStages();
  stopFoodSpeechInput();
  stopFoodCamera();
  const modal = document.getElementById("food-scanner-modal");
  if (modal) modal.classList.add("hidden");
  setScannerError("");
}

function updateFoodReviewTotalsUI() {
  const core = getNutritionCoreApi();
  const activeItems = typeof core.mergeActiveAddons === "function"
    ? core.mergeActiveAddons(foodScannerState.items, foodScannerState.suggestedAddons)
    : foodScannerState.items;
  const totals = core.calculateMealTotals(activeItems);
  const calEl = document.getElementById("food-total-calories");
  const proEl = document.getElementById("food-total-protein");
  const carbEl = document.getElementById("food-total-carbs");
  const fatEl = document.getElementById("food-total-fat");
  const densityEl = document.getElementById("food-review-density-badge");

  const kcal = Math.round(Number(totals.calories) || 0);
  const prot = Number(totals.protein) || 0;
  if (calEl) calEl.textContent = `${kcal} kcal`;
  if (proEl) proEl.textContent = `${prot} g`;
  if (carbEl) carbEl.textContent = `${Number(totals.carbs) || 0} g`;
  if (fatEl) fatEl.textContent = `${Number(totals.fat) || 0} g`;

  if (densityEl) {
    if (kcal > 0) {
      const protPer100 = Math.round(((prot / kcal) * 100) * 10) / 10;
      const protPct = Math.min(100, Math.round(((prot * 4) / kcal) * 100));
      densityEl.textContent = `${protPer100} g prot / 100 kcal · ${protPct}% prot`;
    } else {
      densityEl.textContent = "0 g prot / 100 kcal · 0% prot";
    }
  }
}

function setReviewMealType(mealType) {
  const nextType = mealType || "Almuerzo";
  foodScannerState.mealType = nextType;
  const mealTypeSelect = document.getElementById("food-review-meal-type");
  if (mealTypeSelect) mealTypeSelect.value = nextType;

  const chipsWrap = document.getElementById("food-review-meal-type-chips");
  if (chipsWrap && typeof chipsWrap.querySelectorAll === "function") {
    chipsWrap.querySelectorAll("button[data-meal-type]").forEach((btn) => {
      const active = btn.getAttribute("data-meal-type") === nextType;
      btn.className = active
        ? "px-2.5 py-1 rounded-md border border-emerald-500/50 bg-emerald-500/15 text-xs font-semibold text-emerald-400"
        : "px-2.5 py-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-panel-alt)] text-xs font-semibold text-[var(--text-dim)] hover:text-[var(--text-main)]";
    });
  }
}

function updatePortionMultiplierUI() {
  const pillsWrap = document.getElementById("food-portion-multiplier-pills");
  if (!pillsWrap || typeof pillsWrap.querySelectorAll !== "function") return;
  const current = Number(foodScannerState.portionMultiplier) || 1;
  pillsWrap.querySelectorAll("button[data-multiplier]").forEach((btn) => {
    const factor = Number(btn.getAttribute("data-multiplier"));
    const active = Math.abs(factor - current) < 0.01;
    btn.className = active
      ? "px-3 py-1.5 rounded-md border border-emerald-500/50 bg-emerald-500/15 text-xs font-mono font-semibold text-emerald-400"
      : "px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-panel)] text-xs font-mono font-semibold text-[var(--text-dim)] hover:text-[var(--text-main)]";
  });
}

function applyScannerPortionMultiplier(factor) {
  const core = getNutritionCoreApi();
  const safeFactor = Number(factor) || 1;
  if (typeof core.applyPortionMultiplier === "function") {
    foodScannerState.items = core.applyPortionMultiplier(foodScannerState.items, safeFactor);
  }
  foodScannerState.portionMultiplier = safeFactor;
  if (typeof updatePortionMultiplierUI === "function") updatePortionMultiplierUI();
  if (typeof renderFoodReviewItemsList === "function") renderFoodReviewItemsList();
  updateFoodReviewTotalsUI();
}

function renderSuggestedAddonsList() {
  const section = document.getElementById("food-suggested-addons-section");
  const listEl = document.getElementById("food-suggested-addons-list");
  const addons = Array.isArray(foodScannerState.suggestedAddons) ? foodScannerState.suggestedAddons : [];
  if (section) {
    section.classList.toggle("hidden", addons.length === 0);
  }
  if (!listEl) return;

  listEl.innerHTML = addons
    .map((addon) => {
      const enabled = Boolean(addon.enabled);
      const safeId = escapeHTML(String(addon.id || ""));
      const safeName = escapeHTML(String(addon.name || "Extra"));
      const kcal = Math.round(Number(addon.calories) || 0);
      return `
        <button type="button" data-addon-id="${safeId}" onclick="toggleScannerAddon(this.getAttribute('data-addon-id'))"
          aria-pressed="${enabled ? "true" : "false"}"
          class="px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
            enabled
              ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-400"
              : "border-[var(--border-strong)] bg-[var(--bg-panel)] text-[var(--text-main)] hover:border-[var(--border-hover)]"
          }">
          ${enabled ? "Agregado: " : "+ "}${safeName} · +${kcal} kcal
        </button>
      `;
    })
    .join("");
}

function toggleScannerAddon(addonId) {
  const core = getNutritionCoreApi();
  if (typeof core.toggleSuggestedAddon === "function") {
    foodScannerState.suggestedAddons = core.toggleSuggestedAddon(foodScannerState.suggestedAddons, addonId);
  }
  if (typeof renderSuggestedAddonsList === "function") renderSuggestedAddonsList();
  updateFoodReviewTotalsUI();
}

function renderFoodReviewItemsList() {
  const listEl = document.getElementById("food-review-items-list");
  if (!listEl) return;
  listEl.innerHTML = foodScannerState.items
    .map((item, idx) => `
      <div data-item-index="${idx}" class="p-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-panel-alt)] space-y-2.5">
        <div class="flex items-center gap-2">
          <input type="text" value="${escapeHTML(String(item.name || ""))}" placeholder="Nombre del alimento"
            oninput="updateReviewItemName(${idx}, this.value)"
            class="flex-1 px-2.5 py-1.5 text-sm" />
          <div class="flex items-center gap-1">
            <input type="number" min="0" step="1" value="${Number(item.estimatedGrams) || 0}"
              oninput="updateReviewItemGrams(${idx}, this.value)"
              aria-label="Gramos"
              class="w-20 px-2 py-1.5 text-sm text-right tabular-nums" />
            <span class="text-xs font-mono text-[var(--text-dim)]">g</span>
          </div>
          <button type="button" onclick="removeReviewItem(${idx})" aria-label="Quitar ítem"
            class="p-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-panel)] hover:border-red-500/40 text-red-400">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
        <div class="grid grid-cols-4 gap-2 text-xs">
          <label class="flex flex-col gap-0.5 text-[var(--text-dim)]">
            <span>kcal</span>
            <input type="number" min="0" step="1" data-macro-field="calories" value="${Math.round(Number(item.calories) || 0)}"
              oninput="updateReviewItemMacro(${idx}, 'calories', this.value)"
              class="px-2 py-1 text-xs tabular-nums" />
          </label>
          <label class="flex flex-col gap-0.5 text-[var(--text-dim)]">
            <span>Prot (g)</span>
            <input type="number" min="0" step="0.1" data-macro-field="protein" value="${Number(item.protein) || 0}"
              oninput="updateReviewItemMacro(${idx}, 'protein', this.value)"
              class="px-2 py-1 text-xs tabular-nums" />
          </label>
          <label class="flex flex-col gap-0.5 text-[var(--text-dim)]">
            <span>Carb (g)</span>
            <input type="number" min="0" step="0.1" data-macro-field="carbs" value="${Number(item.carbs) || 0}"
              oninput="updateReviewItemMacro(${idx}, 'carbs', this.value)"
              class="px-2 py-1 text-xs tabular-nums" />
          </label>
          <label class="flex flex-col gap-0.5 text-[var(--text-dim)]">
            <span>Grasa (g)</span>
            <input type="number" min="0" step="0.1" data-macro-field="fat" value="${Number(item.fat) || 0}"
              oninput="updateReviewItemMacro(${idx}, 'fat', this.value)"
              class="px-2 py-1 text-xs tabular-nums" />
          </label>
        </div>
      </div>
    `)
    .join("");
  safeCreateIcons();
}

function updateLabelInfoBarUI() {
  const bar = document.getElementById("food-label-info-bar");
  const textEl = document.getElementById("food-label-info-text");
  const btnServing = document.getElementById("btn-label-scale-serving");
  const btn100g = document.getElementById("btn-label-scale-100g");
  const info = foodScannerState.labelInfo;
  const hasLabelInfo = Boolean(info && (info.per100g || info.servingGrams > 0));

  if (bar) {
    bar.classList.toggle("hidden", !hasLabelInfo);
  }
  if (!hasLabelInfo) return;

  const servingDesc = info.servingLabel
    ? info.servingLabel
    : info.servingGrams > 0
      ? `${info.servingGrams} g`
      : "100 g";
  if (textEl) {
    textEl.textContent = `Porción etiqueta: ${servingDesc}`;
  }

  const isPer100g = foodScannerState.labelScaleMode === "per100g";
  const activeClass =
    "px-2.5 py-1 rounded-md border border-emerald-500/50 bg-emerald-500/15 text-xs font-semibold text-emerald-400";
  const inactiveClass =
    "px-2.5 py-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-panel)] text-xs font-semibold text-[var(--text-dim)] hover:text-[var(--text-main)]";

  if (btnServing) {
    btnServing.className = !isPer100g ? activeClass : inactiveClass;
  }
  if (btn100g) {
    btn100g.className = isPer100g ? activeClass : inactiveClass;
  }
}

function applyLabelScaleMode(mode) {
  const targetMode = mode === "per100g" ? "per100g" : "serving";
  const info = foodScannerState.labelInfo;
  if (!info || (!info.per100g && !(info.servingGrams > 0))) return;

  const core = getNutritionCoreApi();
  const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;

  if (targetMode === "per100g") {
    if (foodScannerState.labelScaleMode !== "per100g" && Array.isArray(foodScannerState.items)) {
      foodScannerState.labelServingItems = foodScannerState.items.map((item) => ({ ...item }));
    }
    const items = Array.isArray(foodScannerState.items) ? foodScannerState.items : [];
    if (info.per100g && items.length === 1) {
      const base = items[0];
      const p100 = info.per100g;
      const calories = Math.round(Number(p100.calories) || 0);
      const protein = round1(p100.protein);
      const carbs = round1(p100.carbs);
      const fat = round1(p100.fat);
      const fiber = round1(p100.fiber);
      foodScannerState.items = [
        {
          ...base,
          estimatedGrams: 100,
          baseGrams: 100,
          calories,
          baseCalories: calories,
          protein,
          baseProtein: protein,
          carbs,
          baseCarbs: carbs,
          fat,
          baseFat: fat,
          fiber,
          baseFiber: fiber,
        },
      ];
    } else if (info.servingGrams > 0) {
      const scaleFactor = 100 / info.servingGrams;
      const sourceItems = Array.isArray(foodScannerState.labelServingItems)
        ? foodScannerState.labelServingItems
        : items;
      foodScannerState.items = sourceItems.map((item) => {
        const baseGrams = Math.max(0, Number(item.baseGrams ?? item.estimatedGrams) || 0);
        const targetGrams = round1(baseGrams * scaleFactor);
        const scaled = typeof core.recalculateItemByGrams === "function"
          ? core.recalculateItemByGrams(item, targetGrams)
          : { ...item, estimatedGrams: targetGrams };
        const synced = {
          ...scaled,
          baseGrams: scaled.estimatedGrams,
          baseCalories: Math.round(Number(scaled.calories) || 0),
          baseProtein: round1(scaled.protein),
          baseCarbs: round1(scaled.carbs),
          baseFat: round1(scaled.fat),
        };
        if (scaled.fiber !== undefined) {
          synced.baseFiber = round1(scaled.fiber);
        }
        return synced;
      });
    }
    foodScannerState.labelScaleMode = "per100g";
  } else {
    if (Array.isArray(foodScannerState.labelServingItems)) {
      foodScannerState.items = foodScannerState.labelServingItems.map((item) => ({ ...item }));
    } else if (info.servingGrams > 0) {
      const ratio = info.servingGrams / 100;
      foodScannerState.items = (foodScannerState.items || []).map((item) => {
        const baseGrams = Math.max(0, Number(item.baseGrams ?? item.estimatedGrams) || 0);
        const targetGrams = round1(baseGrams * ratio);
        const scaled = typeof core.recalculateItemByGrams === "function"
          ? core.recalculateItemByGrams(item, targetGrams)
          : { ...item, estimatedGrams: targetGrams };
        return {
          ...scaled,
          baseGrams: scaled.estimatedGrams,
          baseCalories: Math.round(Number(scaled.calories) || 0),
          baseProtein: round1(scaled.protein),
          baseCarbs: round1(scaled.carbs),
          baseFat: round1(scaled.fat),
          ...(scaled.fiber !== undefined ? { baseFiber: round1(scaled.fiber) } : {}),
        };
      });
    }
    foodScannerState.labelScaleMode = "serving";
  }

  foodScannerState.portionMultiplier = 1;
  if (typeof updateLabelInfoBarUI === "function") updateLabelInfoBarUI();
  if (typeof updatePortionMultiplierUI === "function") updatePortionMultiplierUI();
  if (typeof renderFoodReviewItemsList === "function") renderFoodReviewItemsList();
  updateFoodReviewTotalsUI();
}

function renderFoodReviewModal() {
  const previewEl = document.getElementById("food-review-preview");
  if (previewEl) {
    if (foodScannerState.compressedImage) {
      previewEl.src = foodScannerState.compressedImage;
      previewEl.classList.remove("hidden");
    } else {
      previewEl.src = "";
      previewEl.classList.add("hidden");
    }
  }

  const reanalyzeBox = document.getElementById("food-reanalyze-box");
  if (reanalyzeBox) {
    const canRefine = (Array.isArray(foodScannerState.items) && foodScannerState.items.length > 0) || Boolean(foodScannerState.compressedImage);
    reanalyzeBox.classList.toggle("hidden", !canRefine);
  }

  const mealNameInput = document.getElementById("food-review-meal-name");
  if (mealNameInput) mealNameInput.value = foodScannerState.mealName || "";

  setReviewMealType(foodScannerState.mealType || "Almuerzo");

  const confEl = document.getElementById("food-review-confidence");
  if (confEl) {
    const conf = foodScannerState.confidence || "media";
    confEl.textContent = `Confianza: ${conf}`;
    confEl.className = `px-2 py-0.5 rounded border text-xs font-mono uppercase ${getConfidenceBadgeClasses(conf)}`;
  }

  const briefNoteEl = document.getElementById("food-review-brief-note");
  if (briefNoteEl) briefNoteEl.textContent = foodScannerState.briefNote || "";

  const userNoteInput = document.getElementById("food-review-user-note");
  if (userNoteInput) userNoteInput.value = foodScannerState.userNote || "";

  updateSpeechButtonsVisibility();
  if (typeof updateLabelInfoBarUI === "function") updateLabelInfoBarUI();
  updatePortionMultiplierUI();
  renderSuggestedAddonsList();
  renderFoodReviewItemsList();
  updateFoodReviewTotalsUI();
  safeCreateIcons();
}

function updateReviewItemName(index, value) {
  if (!foodScannerState.items[index]) return;
  foodScannerState.items[index].name = value;
}

function updateReviewItemGrams(index, rawValue) {
  const item = foodScannerState.items[index];
  if (!item) return;
  const grams = Math.max(0, Number(rawValue) || 0);
  const recalculated = getNutritionCoreApi().recalculateItemByGrams(item, grams);
  foodScannerState.items[index] = recalculated;

  const row = document.querySelector(`#food-review-items-list [data-item-index="${index}"]`);
  if (row) {
    ["calories", "protein", "carbs", "fat"].forEach((field) => {
      const input = row.querySelector(`input[data-macro-field="${field}"]`);
      if (input) input.value = recalculated[field] ?? 0;
    });
  }
  updateFoodReviewTotalsUI();
}

function updateReviewItemMacro(index, field, rawValue) {
  const item = foodScannerState.items[index];
  if (!item) return;
  const value = Math.max(0, Number(rawValue) || 0);
  item[field] = value;
  const mult = Number(foodScannerState.portionMultiplier) > 0 ? Number(foodScannerState.portionMultiplier) : 1;
  const round1 = (n) => Math.round(n * 10) / 10;
  item.baseGrams = round1(Math.max(0, Number(item.estimatedGrams) || 0) / mult);
  item.baseCalories = Math.round((Number(item.calories) || 0) / mult);
  ["protein", "carbs", "fat"].forEach((k) => {
    const bk = `base${k[0].toUpperCase()}${k.slice(1)}`;
    item[bk] = round1((Number(item[k]) || 0) / mult);
  });
  if (item.fiber !== undefined) {
    item.baseFiber = round1((Number(item.fiber) || 0) / mult);
  }
  updateFoodReviewTotalsUI();
}

function removeReviewItem(index) {
  foodScannerState.items.splice(index, 1);
  renderFoodReviewModal();
}

function addManualReviewItem() {
  foodScannerState.items.push(createEmptyReviewItem());
  renderFoodReviewModal();
}

function saveReviewedMeal() {
  const core = getNutritionCoreApi();
  const mealName = (document.getElementById("food-review-meal-name")?.value || "").trim() || "Comida registrada";
  const mealType = document.getElementById("food-review-meal-type")?.value || "Almuerzo";
  const userNote = (document.getElementById("food-review-user-note")?.value || foodScannerState.userNote || "").trim();

  const mergedItems = typeof core.mergeActiveAddons === "function"
    ? core.mergeActiveAddons(foodScannerState.items, foodScannerState.suggestedAddons)
    : foodScannerState.items;

  const cleanedItems = mergedItems
    .filter((item) => (item.name && item.name.trim()) || Number(item.calories) > 0)
    .map((item, idx) => {
      const estimatedGrams = Math.max(0, Number(item.estimatedGrams) || 0);
      const calories = Math.round(Number(item.calories) || 0);
      const protein = Math.max(0, Number(item.protein) || 0);
      const carbs = Math.max(0, Number(item.carbs) || 0);
      const fat = Math.max(0, Number(item.fat) || 0);
      const normalized = {
        ...item,
        id: item.id || `item-${idx + 1}`,
        name: (item.name || `Alimento ${idx + 1}`).trim(),
        estimatedGrams,
        baseGrams: estimatedGrams,
        calories,
        baseCalories: calories,
        protein,
        baseProtein: protein,
        carbs,
        baseCarbs: carbs,
        fat,
        baseFat: fat,
      };
      if (item.fiber !== undefined) {
        const fiber = Math.max(0, Number(item.fiber) || 0);
        normalized.fiber = fiber;
        normalized.baseFiber = fiber;
      }
      return normalized;
    });

  if (cleanedItems.length === 0) {
    setScannerError("Agregá al menos un alimento con nombre o calorías antes de guardar.");
    return;
  }

  const activeUser = getNutritionActiveUser();
  const nowIso = new Date().toISOString();
  const existing = foodScannerState.editingMealId
    ? nutritionMeals.find((m) => m && m.id === foodScannerState.editingMealId)
    : null;

  const meal = {
    id: existing ? existing.id : `meal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userKey: existing ? existing.userKey : activeUser,
    userId: existing ? existing.userId : getNutritionCloudUserId(activeUser),
    dateKey: existing ? existing.dateKey : nutritionSelectedDate,
    mealType,
    mealName,
    items: cleanedItems,
    totals: core.calculateMealTotals(cleanedItems),
    confidence: foodScannerState.confidence || "media",
    briefNote: foodScannerState.briefNote || "",
    userNote,
    deleted: false,
    createdAt: existing ? existing.createdAt : nowIso,
    updatedAt: nowIso,
  };

  nutritionMeals = core.upsertMeal(nutritionMeals, meal);
  saveNutritionStateLocal();
  closeFoodScannerModal();
  renderNutritionView();
  saveToCloud();
  showToast("check-circle-2", "text-emerald-400", "Comida guardada");
}

window.renderNutritionView = renderNutritionView;
window.setNutritionActiveUser = setNutritionActiveUser;
window.setNutritionDate = setNutritionDate;
window.shiftNutritionDate = shiftNutritionDate;
window.setNutritionDateToday = setNutritionDateToday;
window.toggleNutritionGoalsEditor = toggleNutritionGoalsEditor;
window.saveNutritionGoalsFromForm = saveNutritionGoalsFromForm;
window.toggleNutritionMealDetails = toggleNutritionMealDetails;
window.editNutritionMeal = editNutritionMeal;
window.repeatNutritionMeal = repeatNutritionMeal;
window.deleteNutritionMeal = deleteNutritionMeal;
window.openFoodScannerModal = openFoodScannerModal;
window.closeFoodScannerModal = closeFoodScannerModal;
window.startFoodCamera = startFoodCamera;
window.stopFoodCamera = stopFoodCamera;
window.switchFoodCamera = switchFoodCamera;
window.toggleFoodCameraFlash = toggleFoodCameraFlash;
window.setFoodCameraZoom = setFoodCameraZoom;
window.setFoodCaptureMode = setFoodCaptureMode;
window.submitManualBarcode = submitManualBarcode;
window.retryBarcodeScan = retryBarcodeScan;
window.switchToLabelFromBarcodeError = switchToLabelFromBarcodeError;
window.submitFoodTextDescription = submitFoodTextDescription;
window.toggleFoodSpeechInput = toggleFoodSpeechInput;
window.triggerFoodGalleryPicker = triggerFoodGalleryPicker;
window.handleFoodGallerySelect = handleFoodGallerySelect;
window.captureFoodFrame = captureFoodFrame;
window.reanalyzeCurrentFood = reanalyzeCurrentFood;
window.setReviewMealType = setReviewMealType;
window.applyLabelScaleMode = applyLabelScaleMode;
window.applyScannerPortionMultiplier = applyScannerPortionMultiplier;
window.toggleScannerAddon = toggleScannerAddon;
window.getBarcodeFoodEndpoint = getBarcodeFoodEndpoint;
window.updateReviewItemName = updateReviewItemName;
window.updateReviewItemGrams = updateReviewItemGrams;
window.updateReviewItemMacro = updateReviewItemMacro;
window.removeReviewItem = removeReviewItem;
window.addManualReviewItem = addManualReviewItem;
window.saveReviewedMeal = saveReviewedMeal;

onReady(() => {
  bindNutritionMealsListListener();
});

// ============================================================================
// MULTI-USER AUTH, THEME PREFERENCES, ACCOUNT SETTINGS & PRIVACY POLICY
// ============================================================================
var authSession = null;
var authUser = null;
var authProfile = null;
var currentAccentColor = (() => {
  try {
    return localStorage.getItem("vigor_accent_color") || "";
  } catch (_) {
    return "";
  }
})();

function getAuthCoreApi() {
  if (typeof AuthCore !== "undefined" && AuthCore) return AuthCore;
  if (typeof window !== "undefined" && window.AuthCore) return window.AuthCore;
  return null;
}

function getStoredAuthSession() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem("vigor_auth_session") : null;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (_) {
    return null;
  }
}

function getAuthBearerHeaders() {
  const session = getStoredAuthSession();
  const token = session && typeof session.access_token === "string" ? session.access_token.trim() : "";
  if (!token) return {};

  const core = getAuthCoreApi();
  if (
    session.expires_at !== undefined &&
    session.expires_at !== null &&
    core &&
    typeof core.isSessionExpired === "function" &&
    core.isSessionExpired(session)
  ) {
    return {};
  }

  if (core && typeof core.buildAuthHeaders === "function") {
    return core.buildAuthHeaders(token);
  }
  if (/[\r\n]/.test(token)) return {};
  return { Authorization: "Bearer " + token };
}

function getApiAuthHeaders() {
  return getAuthBearerHeaders();
}

function applyUserThemePreferences(preferences, options = {}) {
  const core = getAuthCoreApi();
  const input = preferences && typeof preferences === "object" ? preferences : {};
  const validated = core && typeof core.validateProfileTheme === "function"
    ? core.validateProfileTheme(input)
    : {
        theme_mode: String(input.theme_mode || "").toLowerCase() === "light" ? "light" : "dark",
        accent_color: typeof input.accent_color === "string" && input.accent_color.trim() ? input.accent_color.trim() : "#10b981",
        preset: {
          hex: typeof input.accent_color === "string" && input.accent_color.trim() ? input.accent_color.trim() : "#10b981",
          hoverHex: "#059669",
        },
      };

  const cssVars = core && typeof core.buildThemeCssVariables === "function"
    ? core.buildThemeCssVariables(validated)
    : {
        "--accent-vigor": validated.preset.hex,
        "--accent-vigor-hover": validated.preset.hoverHex || "#059669",
      };

  currentTheme = validated.theme_mode;
  const useCustomAccent = options.customAccent !== false;
  if (useCustomAccent) {
    currentAccentColor = validated.accent_color;
  }

  if (typeof document !== "undefined") {
    const html = document.documentElement;
    const body = document.body;

    if (validated.theme_mode === "light") {
      if (html && html.classList) html.classList.remove("dark");
      if (body && body.classList) {
        body.classList.add("light");
        body.classList.remove("dark");
      }
    } else {
      if (html && html.classList) html.classList.add("dark");
      if (body && body.classList) {
        body.classList.remove("light");
        body.classList.add("dark");
      }
    }

    if (html && html.style && typeof html.style.setProperty === "function") {
      Object.entries(cssVars).forEach(([prop, val]) => {
        html.style.setProperty(prop, val);
      });
    }

    if (body && body.classList) {
      if (useCustomAccent) {
        body.classList.add("custom-user-accent");
        if (body.style && typeof body.style.setProperty === "function") {
          Object.entries(cssVars).forEach(([prop, val]) => {
            body.style.setProperty(prop, val);
          });
        }
      } else {
        body.classList.remove("custom-user-accent");
        if (body.style && typeof body.style.removeProperty === "function") {
          body.style.removeProperty("--accent-vigor");
          body.style.removeProperty("--accent-vigor-hover");
        }
      }
    }

    const icon = document.getElementById("theme-icon");
    const sidebarIcon = document.getElementById("theme-icon-sidebar");
    const iconName = validated.theme_mode === "light" ? "sun" : "moon";
    if (icon) icon.outerHTML = `<i id="theme-icon" data-lucide="${iconName}" class="w-4 h-4 text-slate-300"></i>`;
    if (sidebarIcon) sidebarIcon.outerHTML = `<i id="theme-icon-sidebar" data-lucide="${iconName}" class="w-4 h-4 text-slate-400"></i>`;

    const themeColorMeta = typeof document.querySelector === "function"
      ? document.querySelector('meta[name="theme-color"]')
      : null;
    if (themeColorMeta && typeof themeColorMeta.setAttribute === "function") {
      themeColorMeta.setAttribute("content", validated.theme_mode === "light" ? "#f9fafb" : "#000000");
    }
  }

  if (options.persist !== false && typeof localStorage !== "undefined") {
    try {
      localStorage.setItem("gymTheme", validated.theme_mode);
      if (useCustomAccent) {
        localStorage.setItem("vigor_accent_color", validated.accent_color);
      }
    } catch (_) {}
  }

  if (typeof safeCreateIcons === "function") {
    safeCreateIcons();
  }
  if (typeof updateAccountThemeControlsUI === "function") {
    updateAccountThemeControlsUI();
  }

  return {
    theme_mode: validated.theme_mode,
    accent_color: validated.accent_color,
    cssVars,
  };
}

function clearLocalAccountState() {
  if (typeof _saveToCloudTimer !== "undefined" && _saveToCloudTimer) {
    clearTimeout(_saveToCloudTimer);
    _saveToCloudTimer = null;
  }
  if (typeof _cloudSyncTimer !== "undefined" && _cloudSyncTimer) {
    clearTimeout(_cloudSyncTimer);
    _cloudSyncTimer = null;
  }
  if (typeof syncIntervalId !== "undefined" && syncIntervalId) {
    clearInterval(syncIntervalId);
    syncIntervalId = null;
  }

  isSyncing = false;
  authSession = null;
  authUser = null;
  authProfile = null;
  currentAccentColor = "";
  if (typeof duoState !== "undefined") {
    duoState = {
      training_mode: "solo",
      onboarding_completed: true,
      partner: null,
      pending_invite: null,
    };
  }

  if (typeof routineWorkbench !== "undefined" && routineWorkbench) {
    routineWorkbench = null;
    if (routineDialog()?.open) routineDialog().close();
  }
  if (typeof aiRoutineDraft !== "undefined") aiRoutineDraft = null;
  if (typeof aiRoutineProvider !== "undefined") aiRoutineProvider = "";
  if (typeof aiRoutineLoading !== "undefined") aiRoutineLoading = false;
  if (typeof resetAiRoutineGenerator === "function") resetAiRoutineGenerator();
  if (typeof selectedProgressionExerciseId !== "undefined") selectedProgressionExerciseId = "";
  if (typeof progressionSearchQuery !== "undefined") progressionSearchQuery = "";
  if (typeof customExercisesCache !== "undefined") customExercisesCache = [];
  if (typeof customExercisesCacheLoaded !== "undefined") customExercisesCacheLoaded = false;
  if (typeof customExercisesCacheLoading !== "undefined") customExercisesCacheLoading = false;
  const progSearch = document.getElementById("progression-exercise-search");
  if (progSearch) progSearch.value = "";
  const progSelect = document.getElementById("progression-exercise-select");
  if (progSelect) progSelect.replaceChildren();
  const progDetail = document.getElementById("progression-detail-content");
  if (progDetail) progDetail.classList.add("hidden");
  const progEmpty = document.getElementById("progression-empty-state");
  if (progEmpty) progEmpty.classList.remove("hidden");
  const progBadge = document.getElementById("progression-trend-badge");
  if (progBadge) {
    progBadge.textContent = "";
    progBadge.classList.add("hidden");
  }
  for (const id of [
    "progression-exercise-meta",
    "progression-kpi-weight",
    "progression-kpi-weight-date",
    "progression-kpi-e1rm",
    "progression-kpi-e1rm-date",
    "progression-kpi-volume",
    "progression-kpi-volume-date",
  ]) {
    const el = document.getElementById(id);
    if (el) el.textContent = "";
  }
  for (const id of ["progression-chart-container", "progression-sessions-list"]) {
    const el = document.getElementById(id);
    if (el) el.replaceChildren();
  }

  if (typeof resetAdminPanelState === "function") {
    resetAdminPanelState();
  }
  if (typeof updateAdminVisibility === "function") {
    updateAdminVisibility();
  }
  if (typeof currentView !== "undefined" && currentView === "admin") {
    currentView = "routine";
  }

  routinesList = [];
  routineData = [];
  completedSets = {};
  setWeights = {};
  setReps = {};
  trainingHistory = {};
  gamification = {
    facu: {
      points: 0,
      streak: 0,
      freezes: 0,
      frozenDays: [],
      lastRescuePromptDate: null,
      achievements: [],
      lastReset: 0,
    },
    alma: {
      points: 0,
      streak: 0,
      freezes: 0,
      frozenDays: [],
      lastRescuePromptDate: null,
      achievements: [],
      lastReset: 0,
    },
  };
  waterState = {
    facu: 0,
    alma: 0,
    facuGoal: 2500,
    almaGoal: 2000,
    history: [],
    date: new Date().toDateString(),
  };
  nutritionMeals = [];
  nutritionGoals = typeof getDefaultNutritionGoalForUser === "function"
    ? { facu: getDefaultNutritionGoalForUser(), alma: getDefaultNutritionGoalForUser() }
    : {
        facu: { calories: 2200, protein: 150, carbs: 240, fat: 70, updatedAt: null },
        alma: { calories: 2200, protein: 150, carbs: 240, fat: 70, updatedAt: null },
      };
  chatMessages = [];
  if (typeof expandedNutritionMealIds !== "undefined" && expandedNutritionMealIds && typeof expandedNutritionMealIds.clear === "function") {
    expandedNutritionMealIds.clear();
  }

  const core = getAuthCoreApi();
  if (core && typeof core.sanitizeSensitiveLocalStorageKeys === "function") {
    try {
      core.sanitizeSensitiveLocalStorageKeys(typeof localStorage !== "undefined" ? localStorage : null);
    } catch (_) {}
  } else if (typeof localStorage !== "undefined" && typeof localStorage.removeItem === "function") {
    try {
      localStorage.removeItem("vigor_auth_session");
      localStorage.removeItem("vigor_user_profile");
    } catch (_) {}
  }

  if (typeof localStorage !== "undefined" && typeof localStorage.removeItem === "function") {
    try {
      localStorage.removeItem("vigor_accent_color");
      localStorage.removeItem("vigor_duo_state");
    } catch (_) {}
  }
  if (typeof applyDuoModeVisibility === "function" && typeof document !== "undefined") {
    try {
      applyDuoModeVisibility();
    } catch (_) {}
  }
}

function getAuthApiEndpoint(apiPath) {
  const customUrl = typeof getCloudApiBaseUrl === "function" ? getCloudApiBaseUrl() : "";
  if (customUrl) {
    return `${customUrl.replace(/\/+$/, "")}${apiPath}`;
  }
  if (typeof window !== "undefined" && window.__CLOUD_API_URL__) {
    return `${window.__CLOUD_API_URL__.replace(/\/+$/, "")}${apiPath}`;
  }
  const isNative = Boolean(typeof window !== "undefined" && window.Capacitor?.isNativePlatform?.());
  if (
    !isNative &&
    typeof window !== "undefined" &&
    window.location &&
    /^https?:$/i.test(window.location.protocol) &&
    window.location.origin !== "null"
  ) {
    return `${window.location.origin}${apiPath}`;
  }
  return null;
}

function setAuthScreenError(message) {
  const errEl = document.getElementById("auth-screen-error");
  if (!errEl) return;
  const text = String(message || "").trim();
  if (!text) {
    errEl.textContent = "";
    errEl.classList.add("hidden");
  } else {
    errEl.textContent = text;
    errEl.classList.remove("hidden");
  }
}

function switchAuthTab(tab) {
  const isRegister = tab === "register";
  const loginTab = document.getElementById("auth-tab-login");
  const registerTab = document.getElementById("auth-tab-register");
  const loginForm = document.getElementById("auth-login-form");
  const registerForm = document.getElementById("auth-register-form");

  setAuthScreenError("");
  if (loginForm) loginForm.classList.toggle("hidden", isRegister);
  if (registerForm) registerForm.classList.toggle("hidden", !isRegister);

  if (loginTab) {
    loginTab.className = isRegister
      ? "py-2 px-3 rounded-lg text-xs font-semibold transition-all text-[var(--text-dim)] hover:text-[var(--text-main)]"
      : "py-2 px-3 rounded-lg text-xs font-semibold transition-all vigor-accent-btn text-white";
  }
  if (registerTab) {
    registerTab.className = isRegister
      ? "py-2 px-3 rounded-lg text-xs font-semibold transition-all vigor-accent-btn text-white"
      : "py-2 px-3 rounded-lg text-xs font-semibold transition-all text-[var(--text-dim)] hover:text-[var(--text-main)]";
  }
}

function openAuthScreen(options = {}) {
  const modal = document.getElementById("auth-screen");
  if (!modal) return;
  setAuthScreenError("");
  switchAuthTab(options.tab === "register" ? "register" : "login");

  const legacyBtn = document.getElementById("btn-auth-legacy-continue");
  const closeBtn = document.getElementById("btn-auth-close");
  const forceRequired = Boolean(options.forceRequired);
  if (legacyBtn) legacyBtn.classList.toggle("hidden", forceRequired);
  if (closeBtn) closeBtn.classList.toggle("hidden", forceRequired);

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  safeCreateIcons();
}

function closeAuthScreen() {
  const modal = document.getElementById("auth-screen");
  if (!modal) return;
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  setAuthScreenError("");
}

function continueWithLegacyMode() {
  closeAuthScreen();
  if (!sessionTraineeSelected && typeof openWhoTrainsModal === "function") {
    openWhoTrainsModal();
  } else {
    const appContent = document.getElementById("app-content");
    if (appContent) {
      appContent.classList.remove("hidden");
      appContent.classList.add("flex");
    }
  }
}

async function signInWithSupabasePassword(email, password) {
  const { url, key } = getSupabaseConfig();
  const anonKey = (typeof window !== "undefined" && window.__SUPABASE_ANON_KEY__) || key;
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data || !data.access_token) {
    const msg = data?.error_description || data?.msg || data?.message || "Credenciales inválidas. Verificá tu email y contraseña.";
    throw new Error(msg);
  }

  const expiresAt = data.expires_at
    ? data.expires_at
    : Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600);

  const session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || "",
    expires_at: expiresAt,
    token_type: data.token_type || "bearer",
    user: data.user || { email },
  };

  authSession = session;
  authUser = session.user;
  localStorage.setItem("vigor_auth_session", JSON.stringify(session));

  if (session.user?.id) {
    localStorage.setItem("gymCloudUserId", String(session.user.id));
  }
  const fallbackName = session.user?.user_metadata?.display_name || email.split("@")[0];
  if (fallbackName) {
    localStorage.setItem("gymUserDisplayName", fallbackName);
  }

  await syncFromCloud().catch(() => false);
  await refreshDuoStatus().catch(() => null);
  applyDuoModeVisibility();
  closeAuthScreen();

  const onboardingNeeded = shouldPresentOnboarding();
  if (onboardingNeeded) {
    if (typeof closeWhoTrainsModal === "function") {
      closeWhoTrainsModal();
    }
    openOnboardingModal();
  } else if (!isDuoUIVisible()) {
    whoTrainsToday = "facu";
    sessionTraineeSelected = true;
    if (typeof closeWhoTrainsModal === "function") {
      closeWhoTrainsModal();
    }
  } else if (typeof closeWhoTrainsModal === "function" && sessionTraineeSelected) {
    closeWhoTrainsModal();
  }

  const appContent = document.getElementById("app-content");
  if (appContent && !document.getElementById("who-trains-gatekeeper")?.classList.contains("flex")) {
    appContent.classList.remove("hidden");
    appContent.classList.add("flex");
  }
  renderAccountSettingsModal();
  updateGamificationUI();
  renderContent();
  if (typeof renderAquaFlow === "function") renderAquaFlow();
  showToast("check-circle-2", "text-emerald-400", "Sesión iniciada");
}

async function submitAuthLogin() {
  const email = String(document.getElementById("auth-login-email")?.value || "").trim().toLowerCase();
  const password = String(document.getElementById("auth-login-password")?.value || "");
  const btn = document.getElementById("btn-auth-login-submit");

  if (!email || !password) {
    setAuthScreenError("Completá tu email y contraseña.");
    return;
  }

  setAuthScreenError("");
  if (btn) btn.disabled = true;
  try {
    await signInWithSupabasePassword(email, password);
  } catch (err) {
    setAuthScreenError(err?.message || "No se pudo iniciar sesión.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function submitInviteRegister() {
  const displayName = String(document.getElementById("auth-register-name")?.value || "").trim();
  const email = String(document.getElementById("auth-register-email")?.value || "").trim().toLowerCase();
  const password = String(document.getElementById("auth-register-password")?.value || "");
  const inviteCodeRaw = String(document.getElementById("auth-register-invite")?.value || "").trim();
  const btn = document.getElementById("btn-auth-register-submit");

  if (!displayName || !email || password.length < 6) {
    setAuthScreenError("Completá nombre, email válido y contraseña de al menos 6 caracteres.");
    return;
  }

  const core = getAuthCoreApi();
  let inviteCode = inviteCodeRaw.toUpperCase();
  if (core && typeof core.validateInviteCodeFormat === "function") {
    const check = core.validateInviteCodeFormat(inviteCodeRaw);
    if (!check.ok) {
      setAuthScreenError(check.message);
      return;
    }
    inviteCode = check.code;
  }

  setAuthScreenError("");
  if (btn) btn.disabled = true;
  try {
    const endpoint = getAuthApiEndpoint("/api/auth/register-invite");
    if (!endpoint) {
      setAuthScreenError("Falta configurar la URL del servidor (CLOUD_API_URL) para registrar cuentas.");
      return;
    }
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, displayName, inviteCode }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data?.ok) {
      setAuthScreenError(data?.error || `No se pudo crear la cuenta (HTTP ${response.status}).`);
      return;
    }

    await signInWithSupabasePassword(email, password);
  } catch (err) {
    setAuthScreenError(err?.message || "Error de conexión al registrar la cuenta.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

function openPrivacyPolicyModal() {
  const modal = document.getElementById("privacy-policy-modal");
  if (!modal) return;
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  safeCreateIcons();
}

function closePrivacyPolicyModal() {
  const modal = document.getElementById("privacy-policy-modal");
  if (!modal) return;
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function renderAccountAccentSwatches() {
  const container = document.getElementById("account-accent-swatches");
  if (!container) return;
  const core = getAuthCoreApi();
  const presets = core && Array.isArray(core.ACCENT_PRESETS) ? core.ACCENT_PRESETS : [
    { id: "emerald", label: "Esmeralda", hex: "#10b981" },
    { id: "sage", label: "Salvia", hex: "#5F7A61" },
    { id: "ocean", label: "Océano", hex: "#0ea5e9" },
    { id: "amber", label: "Ámbar", hex: "#d97706" },
    { id: "terracotta", label: "Terracota", hex: "#c2410c" },
    { id: "rose", label: "Carmín", hex: "#be185d" },
  ];

  container.innerHTML = presets
    .map(
      (preset) => `<button type="button" data-accent-hex="${preset.hex}" onclick="selectUserAccentPreset('${preset.hex}')" aria-label="${preset.label}" title="${preset.label}" class="accent-swatch-btn h-9 rounded-lg border border-[var(--border-strong)] flex items-center justify-center" style="background-color:${preset.hex};"><span class="sr-only">${preset.label}</span></button>`,
    )
    .join("");
  updateAccountThemeControlsUI();
}

function updateAccountThemeControlsUI() {
  const darkBtn = document.getElementById("btn-theme-mode-dark");
  const lightBtn = document.getElementById("btn-theme-mode-light");
  const isLight = currentTheme === "light";

  if (darkBtn) {
    darkBtn.className = isLight
      ? "py-2 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-panel-alt)] text-xs font-semibold text-[var(--text-dim)] flex items-center justify-center gap-2 transition-colors"
      : "py-2 px-3 rounded-xl border-2 border-[var(--accent-vigor)] bg-[var(--bg-panel-alt)] text-xs font-semibold text-[var(--text-main)] flex items-center justify-center gap-2 transition-colors";
  }
  if (lightBtn) {
    lightBtn.className = isLight
      ? "py-2 px-3 rounded-xl border-2 border-[var(--accent-vigor)] bg-[var(--bg-panel-alt)] text-xs font-semibold text-[var(--text-main)] flex items-center justify-center gap-2 transition-colors"
      : "py-2 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-panel-alt)] text-xs font-semibold text-[var(--text-dim)] flex items-center justify-center gap-2 transition-colors";
  }

  const activeHex = String(currentAccentColor || localStorage.getItem("vigor_accent_color") || "#10b981").toLowerCase();
  const swatches = document.querySelectorAll("#account-accent-swatches [data-accent-hex]");
  swatches.forEach((btn) => {
    const hex = String(btn.getAttribute("data-accent-hex") || "").toLowerCase();
    btn.classList.toggle("active", hex === activeHex);
  });
}

function renderAccountSettingsModal() {
  const session = getStoredAuthSession();
  const nameEl = document.getElementById("account-user-name");
  const emailEl = document.getElementById("account-user-email");
  const roleEl = document.getElementById("account-user-role-badge");
  const guestActions = document.getElementById("account-guest-actions");
  const logoutBtn = document.getElementById("btn-account-logout");
  const deleteTrigger = document.getElementById("btn-account-delete-trigger");

  const isAuthed = Boolean(session && session.access_token && session.user);
  if (nameEl) {
    nameEl.textContent = isAuthed
      ? authProfile?.display_name || session.user?.user_metadata?.display_name || localStorage.getItem("gymUserDisplayName") || "Atleta"
      : "Modo compatibilidad local";
  }
  if (emailEl) {
    emailEl.textContent = isAuthed ? session.user?.email || "" : "Sin cuenta iniciada";
  }
  if (roleEl) {
    roleEl.textContent = isAuthed ? (authProfile?.role === "admin" ? "Admin" : "Atleta") : "Local";
  }
  if (guestActions) guestActions.classList.toggle("hidden", isAuthed);
  if (logoutBtn) logoutBtn.classList.toggle("hidden", !isAuthed);
  if (deleteTrigger) deleteTrigger.classList.toggle("hidden", !isAuthed);

  toggleDeleteAccountConfirmation(false);
  updateAccountThemeControlsUI();
  if (typeof updateAdminVisibility === "function") {
    updateAdminVisibility();
  }
  if (typeof currentView !== "undefined" && currentView === "admin") {
    currentView = "routine";
  }
  if (typeof renderAccountDuoSection === "function") {
    renderAccountDuoSection();
  }
}

function openAccountSettingsModal() {
  const modal = document.getElementById("account-settings-modal");
  if (!modal) return;
  renderAccountAccentSwatches();
  renderAccountSettingsModal();
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  safeCreateIcons();
}

function closeAccountSettingsModal() {
  const modal = document.getElementById("account-settings-modal");
  if (!modal) return;
  toggleDeleteAccountConfirmation(false);
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

async function syncProfileThemeToCloud(themeMode, accentColor) {
  const session = getStoredAuthSession();
  if (!session || !session.access_token || !session.user?.id) return;
  try {
    await directSupabaseFetch(`profiles?id=eq.${encodeURIComponent(session.user.id)}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        theme_mode: themeMode,
        accent_color: accentColor,
      }),
    });
  } catch (err) {
    console.warn("No se pudo sincronizar el tema en Supabase:", err);
  }
}

function setUserThemeMode(mode) {
  const activeAccent = currentAccentColor || localStorage.getItem("vigor_accent_color") || "#10b981";
  const applied = applyUserThemePreferences(
    { theme_mode: mode, accent_color: activeAccent },
    { persist: true, customAccent: Boolean(currentAccentColor || localStorage.getItem("vigor_accent_color")) },
  );
  syncProfileThemeToCloud(applied.theme_mode, applied.accent_color);
}

function selectUserAccentPreset(hex) {
  const applied = applyUserThemePreferences(
    { theme_mode: currentTheme, accent_color: hex },
    { persist: true, customAccent: true },
  );
  syncProfileThemeToCloud(applied.theme_mode, applied.accent_color);
}

function toggleDeleteAccountConfirmation(show) {
  const box = document.getElementById("account-delete-confirm-box");
  if (!box) return;
  box.classList.toggle("hidden", !show);
}

async function clearBrowserCachesBestEffort() {
  if (typeof caches === "undefined" || typeof caches.keys !== "function") return;
  try {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  } catch (_) {}
}

async function logoutAccount() {
  clearLocalAccountState();
  await clearBrowserCachesBestEffort();
  applyUserThemePreferences({ theme_mode: currentTheme || "dark", accent_color: "#10b981" }, { persist: false, customAccent: false });
  applyDuoModeVisibility();
  closeOnboardingModal();
  closeAccountSettingsModal();
  renderAccountSettingsModal();
  openAuthScreen();
  showToast("log-out", "text-slate-300", "Sesión cerrada");
}

async function confirmDeleteAccount() {
  const btn = document.getElementById("btn-account-delete-confirm");
  if (btn) btn.disabled = true;
  try {
    const endpoint = getAuthApiEndpoint("/api/auth/account");
    if (!endpoint) {
      showToast("alert-circle", "text-red-400", "Falta configurar la URL del servidor (CLOUD_API_URL) para eliminar la cuenta.");
      return;
    }
    const response = await fetch(endpoint, {
      method: "DELETE",
      headers: {
        ...getApiAuthHeaders(),
      },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data?.ok) {
      showToast("alert-circle", "text-red-400", data?.error || "No se pudo eliminar la cuenta.");
      return;
    }

    clearLocalAccountState();
    await clearBrowserCachesBestEffort();
    applyUserThemePreferences({ theme_mode: "dark", accent_color: "#10b981" }, { persist: false, customAccent: false });
    applyDuoModeVisibility();
    closeOnboardingModal();
    closeAccountSettingsModal();
    renderAccountSettingsModal();
    openAuthScreen();
    showToast("check-circle-2", "text-emerald-400", "Cuenta y datos eliminados");
  } catch (err) {
    showToast("alert-circle", "text-red-400", err?.message || "Error al eliminar la cuenta.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

// ============================================================================
// SOLO / DUO TRAINING MODE, ONBOARDING & PAIRING UI
// ============================================================================

function getDuoCoreApi() {
  if (typeof DuoCore !== "undefined" && DuoCore) return DuoCore;
  if (typeof window !== "undefined" && window.DuoCore) return window.DuoCore;
  return null;
}

function getDuoApiEndpoint(action) {
  const clean = String(action || "").replace(/^\/+/, "");
  const apiPath = clean.startsWith("api/duo/") ? `/${clean}` : `/api/duo/${clean}`;
  return getAuthApiEndpoint(apiPath);
}

function isLegacyCompatibilityMode() {
  const session = typeof getStoredAuthSession === "function" ? getStoredAuthSession() : null;
  return !(session && typeof session.access_token === "string" && session.access_token.trim().length > 0);
}

function isDuoUIVisible() {
  const legacy = isLegacyCompatibilityMode();
  const core = getDuoCoreApi();
  const state = typeof duoState !== "undefined" && duoState ? duoState : { training_mode: "solo", partner: null };
  const opts = {
    isLegacyMode: legacy,
    training_mode: state.training_mode === "duo" ? "duo" : "solo",
    partner: state.partner || null,
  };
  if (core && typeof core.shouldShowDuoUI === "function") {
    return core.shouldShowDuoUI(opts);
  }
  return legacy || Boolean(opts.training_mode === "duo" && opts.partner && opts.partner.id);
}

function resolveActiveDuoSlots() {
  const legacy = isLegacyCompatibilityMode();
  const core = getDuoCoreApi();
  const session = typeof getStoredAuthSession === "function" ? getStoredAuthSession() : null;
  const cachedName = typeof localStorage !== "undefined" ? localStorage.getItem("gymUserDisplayName") : "";
  const selfProfile = {
    id: (typeof authProfile !== "undefined" && authProfile?.id) || session?.user?.id || "",
    display_name:
      (typeof authProfile !== "undefined" && authProfile?.display_name) ||
      session?.user?.user_metadata?.display_name ||
      cachedName ||
      "Yo",
    accent_color:
      (typeof authProfile !== "undefined" && authProfile?.accent_color) ||
      (typeof currentAccentColor === "string" && currentAccentColor) ||
      "#10b981",
  };
  const state = typeof duoState !== "undefined" && duoState ? duoState : null;
  const partnerProfile = state && state.training_mode === "duo" && state.partner && state.partner.id ? state.partner : null;

  if (core && typeof core.resolveDuoDisplaySlots === "function") {
    return core.resolveDuoDisplaySlots(selfProfile, partnerProfile, { isLegacyMode: legacy });
  }
  if (legacy) {
    return {
      primary: { id: "facu", key: "facu", label: "Facu", accent: "#0ea5e9" },
      secondary: { id: "alma", key: "alma", label: "Alma", accent: "#ec4899" },
    };
  }
  return {
    primary: {
      id: selfProfile.id,
      key: "self",
      label: selfProfile.display_name || "Yo",
      accent: selfProfile.accent_color || "#10b981",
    },
    secondary: partnerProfile
      ? {
          id: partnerProfile.id,
          key: "partner",
          label: partnerProfile.display_name || "Compañero",
          accent: partnerProfile.accent_color || "#0ea5e9",
        }
      : null,
  };
}

function shouldPresentOnboarding(profileOverride, sessionOverride) {
  const session = sessionOverride !== undefined
    ? sessionOverride
    : (typeof getStoredAuthSession === "function" ? getStoredAuthSession() : null);
  const core = getDuoCoreApi();
  const baseProfile = typeof authProfile !== "undefined" ? authProfile : null;
  const state = typeof duoState !== "undefined" ? duoState : null;

  let profile = profileOverride;
  if (profile === undefined) {
    if (baseProfile && typeof baseProfile.onboarding_completed === "boolean") {
      profile = baseProfile;
    } else if (state && typeof state.onboarding_completed === "boolean") {
      profile = { ...(baseProfile || {}), onboarding_completed: state.onboarding_completed };
    } else {
      profile = baseProfile;
    }
  }

  if (core && typeof core.shouldShowOnboarding === "function") {
    return core.shouldShowOnboarding(profile, session);
  }
  const hasToken = Boolean(session && typeof session.access_token === "string" && session.access_token.trim().length > 0);
  return Boolean(hasToken && profile && profile.onboarding_completed === false);
}

function applyDuoModeVisibility() {
  const legacy = isLegacyCompatibilityMode();
  const showDuo = isDuoUIVisible();
  const slots = resolveActiveDuoSlots();
  const primaryLabel = slots?.primary?.label || "Yo";
  const secondaryLabel = slots?.secondary?.label || "Compañero";
  const primaryAccent = slots?.primary?.accent || "#0ea5e9";
  const secondaryAccent = slots?.secondary?.accent || "#ec4899";

  if (!showDuo) {
    whoTrainsToday = "facu";
    sessionTraineeSelected = true;
  }

  if (typeof document === "undefined") return;

  const docEl = document.documentElement;
  if (docEl && docEl.style && typeof docEl.style.setProperty === "function") {
    if (legacy) {
      docEl.style.setProperty("--accent-facu", "#0ea5e9");
      docEl.style.setProperty("--accent-alma", "#ec4899");
    } else {
      docEl.style.setProperty("--accent-facu", primaryAccent);
      docEl.style.setProperty("--accent-alma", secondaryAccent);
    }
  }

  const headerBadge = document.getElementById("header-who-badge");
  if (headerBadge) {
    if (headerBadge.classList) headerBadge.classList.toggle("hidden", !showDuo);
    if (headerBadge.style) headerBadge.style.display = showDuo ? "flex" : "none";
  }

  const sidebarSubtitle = document.getElementById("sidebar-pair-subtitle");
  if (sidebarSubtitle) {
    sidebarSubtitle.textContent = legacy
      ? "Alma y Facu"
      : showDuo
        ? `${primaryLabel} y ${secondaryLabel}`
        : "Modo Solo";
  }

  const volPrimaryCard = document.getElementById("session-vol-primary-card") || document.querySelector(".user-volume-badge.facu");
  const volSecondaryCard = document.getElementById("session-vol-secondary-card") || document.querySelector(".user-volume-badge.alma");
  if (volPrimaryCard) {
    const hidePrimary = showDuo && whoTrainsToday === "alma";
    if (volPrimaryCard.classList) volPrimaryCard.classList.toggle("hidden", hidePrimary);
    if (volPrimaryCard.style) volPrimaryCard.style.display = hidePrimary ? "none" : "inline-flex";
  }
  if (volSecondaryCard) {
    const hideSecondary = !showDuo || whoTrainsToday === "facu";
    if (volSecondaryCard.classList) volSecondaryCard.classList.toggle("hidden", hideSecondary);
    if (volSecondaryCard.style) volSecondaryCard.style.display = hideSecondary ? "none" : "inline-flex";
  }

  const volPrimaryLabel = document.getElementById("session-vol-primary-label");
  if (volPrimaryLabel) volPrimaryLabel.textContent = `${primaryLabel}: `;
  const volSecondaryLabel = document.getElementById("session-vol-secondary-label");
  if (volSecondaryLabel) volSecondaryLabel.textContent = `${secondaryLabel}: `;

  const waterPrimaryName = document.getElementById("water-panel-primary-name");
  if (waterPrimaryName) waterPrimaryName.textContent = primaryLabel;
  const waterSecondaryName = document.getElementById("water-panel-secondary-name");
  if (waterSecondaryName) waterSecondaryName.textContent = secondaryLabel;

  const waterSecondaryPanel = document.getElementById("water-panel-secondary");
  if (waterSecondaryPanel) {
    if (waterSecondaryPanel.classList) waterSecondaryPanel.classList.toggle("hidden", !showDuo);
    if (waterSecondaryPanel.style) waterSecondaryPanel.style.display = showDuo ? "" : "none";
  }
  const waterGrid = document.getElementById("water-panels-grid");
  if (waterGrid && waterGrid.classList) {
    waterGrid.classList.toggle("md:grid-cols-2", showDuo);
    waterGrid.classList.toggle("md:grid-cols-1", !showDuo);
    waterGrid.classList.toggle("max-w-md", !showDuo);
    waterGrid.classList.toggle("mx-auto", !showDuo);
  }

  const toggleElHidden = (id, shouldHide) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.classList) el.classList.toggle("hidden", shouldHide);
    if (el.style) el.style.display = shouldHide ? "none" : "";
  };

  toggleElHidden("history-stat-secondary", !showDuo);
  toggleElHidden("history-stat-both", !showDuo);
  toggleElHidden("history-week-secondary", !showDuo);
  toggleElHidden("history-total-secondary", !showDuo);
  toggleElHidden("history-legend-duo", !showDuo);
  toggleElHidden("history-quickmark-secondary-btn", !showDuo);
  toggleElHidden("profile-secondary-card", !showDuo);
  toggleElHidden("day-modal-btn-secondary", !showDuo);
  toggleElHidden("day-modal-btn-both", !showDuo);

  const histGrid = document.getElementById("history-stats-grid");
  if (histGrid && histGrid.classList) {
    histGrid.classList.toggle("md:grid-cols-4", showDuo);
    histGrid.classList.toggle("md:grid-cols-2", !showDuo);
  }
  const histTotalPrimary = document.getElementById("history-total-primary");
  if (histTotalPrimary && histTotalPrimary.classList) {
    histTotalPrimary.classList.toggle("w-1/2", showDuo);
    histTotalPrimary.classList.toggle("w-full", !showDuo);
  }
  const histQuickmark = document.getElementById("history-quickmark-duo");
  if (histQuickmark && histQuickmark.classList) {
    histQuickmark.classList.toggle("grid-cols-2", showDuo);
    histQuickmark.classList.toggle("grid-cols-1", !showDuo);
  }

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  setText("history-stat-primary-label", primaryLabel);
  setText("history-stat-secondary-label", secondaryLabel);
  setText("history-week-primary-label", primaryLabel);
  setText("history-week-secondary-label", secondaryLabel);
  setText("history-total-primary-label", `${primaryLabel} Total`);
  setText("history-total-secondary-label", `${secondaryLabel} Total`);
  setText("history-legend-primary-label", primaryLabel);
  setText("history-legend-secondary-label", secondaryLabel);
  setText("history-quickmark-primary-label", primaryLabel);
  setText("history-quickmark-secondary-label", secondaryLabel);
  setText("summary-facu-label", legacy ? "FACUNDO" : primaryLabel.toUpperCase());
  setText("summary-alma-label", legacy ? "ALMA" : secondaryLabel.toUpperCase());
  setText("day-modal-primary-label", showDuo ? `Solo ${primaryLabel}` : primaryLabel);
  setText("day-modal-secondary-label", `Solo ${secondaryLabel}`);
  setText("gatekeeper-primary-name", legacy ? "FACUNDO" : primaryLabel.toUpperCase());
  setText("gatekeeper-primary-desc", `Series y pesos individuales de ${primaryLabel}`);
  setText("gatekeeper-secondary-name", legacy ? "ALMA" : secondaryLabel.toUpperCase());
  setText("gatekeeper-secondary-desc", `Series y pesos individuales de ${secondaryLabel}`);

  const profilePrimaryLabel = document.getElementById("profile-primary-label");
  if (profilePrimaryLabel) {
    profilePrimaryLabel.innerHTML = `<i data-lucide="user" class="w-4 h-4"></i> ${escapeHTML(primaryLabel)}`;
  }
  const profileSecondaryLabel = document.getElementById("profile-secondary-label");
  if (profileSecondaryLabel) {
    profileSecondaryLabel.innerHTML = `<i data-lucide="user" class="w-4 h-4"></i> ${escapeHTML(secondaryLabel)}`;
  }

  const shopDesc = document.getElementById("shop-protector-desc");
  if (shopDesc) {
    shopDesc.textContent = legacy
      ? "Si no completas tu meta semanal (Facu: 5, Alma: 3), este escudo se usará automáticamente para salvar tu racha."
      : "Si no completás tu meta semanal, este escudo se usará automáticamente para salvar tu racha.";
  }

  const nutritionSwitcher = document.getElementById("nutrition-user-switcher");
  if (nutritionSwitcher && nutritionSwitcher.classList) {
    nutritionSwitcher.classList.toggle("hidden", !legacy || whoTrainsToday !== "both");
  }
  const nutritionBadge = document.getElementById("nutrition-active-user-badge");
  if (nutritionBadge && !legacy) {
    nutritionBadge.textContent = primaryLabel;
  }

  if (typeof updateWhoTrainsUI === "function" && typeof document.getElementById === "function") {
    const headerLabel = document.getElementById("header-who-label");
    if (headerLabel && showDuo) {
      if (whoTrainsToday === "facu") headerLabel.textContent = primaryLabel;
      else if (whoTrainsToday === "alma") headerLabel.textContent = secondaryLabel;
      else headerLabel.textContent = "Ambos";
    }
  }
}

function setOnboardingError(message) {
  const errEl = document.getElementById("onboarding-duo-error");
  if (!errEl) return;
  const text = String(message || "").trim();
  errEl.textContent = text;
  errEl.classList.toggle("hidden", !text);
}

function setAccountDuoFeedback(message, isError = false) {
  const el = document.getElementById("account-duo-feedback");
  if (!el) return;
  const text = String(message || "").trim();
  el.textContent = text;
  el.classList.toggle("hidden", !text);
  el.classList.toggle("text-red-400", Boolean(isError && text));
  el.classList.toggle("border-red-500/40", Boolean(isError && text));
}

function syncDuoInviteDisplayUI() {
  const code = duoState?.pending_invite?.code || "";
  const onboardingBox = document.getElementById("duo-onboarding-code-box");
  const onboardingText = document.getElementById("onboarding-duo-code-text");
  if (onboardingBox && onboardingText) {
    onboardingText.textContent = code || "DUO-XXXX";
    onboardingBox.classList.toggle("hidden", !code);
  }
  const accountBox = document.getElementById("account-duo-code-box");
  const accountText = document.getElementById("account-duo-code-text");
  if (accountBox && accountText) {
    accountText.textContent = code || "DUO-XXXX";
    accountBox.classList.toggle("hidden", !code);
  }
}

function openOnboardingModal() {
  const modal = document.getElementById("onboarding-modal");
  if (!modal) return;
  setOnboardingError("");
  const duoPanel = document.getElementById("onboarding-duo-panel");
  if (duoPanel) duoPanel.classList.add("hidden");
  syncDuoInviteDisplayUI();
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  safeCreateIcons();
}

function closeOnboardingModal() {
  const modal = document.getElementById("onboarding-modal");
  if (!modal) return;
  setOnboardingError("");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function selectOnboardingDuo() {
  setOnboardingError("");
  const duoPanel = document.getElementById("onboarding-duo-panel");
  if (duoPanel) {
    duoPanel.classList.remove("hidden");
  }
  syncDuoInviteDisplayUI();
  safeCreateIcons();
}

async function persistOnboardingChoice(mode) {
  const endpoint = getDuoApiEndpoint("/api/duo/onboarding");
  if (!endpoint) {
    throw new Error("Falta configurar la URL del servidor (CLOUD_API_URL).");
  }
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getApiAuthHeaders(),
    },
    body: JSON.stringify({ training_mode: mode }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.ok) {
    throw new Error(data?.error || `No se pudo guardar el modo (${response.status}).`);
  }
  duoState.training_mode = data.training_mode === "duo" ? "duo" : "solo";
  duoState.onboarding_completed = true;
  if (authProfile && typeof authProfile === "object") {
    authProfile.training_mode = duoState.training_mode;
    authProfile.onboarding_completed = true;
    try {
      localStorage.setItem("vigor_user_profile", JSON.stringify(authProfile));
    } catch (_) {}
  }
  return data;
}

async function completeOnboardingSolo() {
  const btn = document.getElementById("btn-onboarding-solo");
  setOnboardingError("");
  if (btn) btn.disabled = true;
  try {
    await persistOnboardingChoice("solo");
    duoState.partner = null;
    whoTrainsToday = "facu";
    sessionTraineeSelected = true;
    closeOnboardingModal();
    applyDuoModeVisibility();
    renderAccountSettingsModal();
    updateGamificationUI();
    renderContent();
    if (typeof renderAquaFlow === "function") renderAquaFlow();
    showToast("check-circle-2", "text-emerald-400", "Modo Solo activado");
  } catch (err) {
    setOnboardingError(err?.message || "No se pudo guardar la configuración.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function continueOnboardingDuo() {
  setOnboardingError("");
  try {
    await persistOnboardingChoice("duo");
    closeOnboardingModal();
    applyDuoModeVisibility();
    renderAccountSettingsModal();
    updateGamificationUI();
    renderContent();
    showToast("users", "text-emerald-400", "Modo Dúo configurado");
  } catch (err) {
    setOnboardingError(err?.message || "No se pudo continuar en modo Dúo.");
  }
}

async function skipDuoOnboarding() {
  await continueOnboardingDuo();
}

async function refreshDuoStatus() {
  if (isLegacyCompatibilityMode()) {
    duoState = { training_mode: "solo", onboarding_completed: true, partner: null, pending_invite: null };
    applyDuoModeVisibility();
    return null;
  }
  const prevPartnerId = duoState?.partner?.id ? String(duoState.partner.id) : null;
  const endpoint = getDuoApiEndpoint("/api/duo/status");
  if (!endpoint) return null;

  const response = await fetch(endpoint, {
    method: "GET",
    headers: {
      ...getApiAuthHeaders(),
    },
  });
  if (!response.ok) return null;
  const data = await response.json().catch(() => null);
  if (!data || typeof data !== "object") return null;

  const core = getDuoCoreApi();
  duoState = {
    training_mode: data.training_mode === "duo" ? "duo" : "solo",
    onboarding_completed: Boolean(data.onboarding_completed),
    has_active_link: Boolean(data.has_active_link || (data.partner && data.partner.id)),
    partner: data.partner && data.partner.id
      ? (core && typeof core.normalizePartnerSummary === "function"
          ? core.normalizePartnerSummary(data.partner)
          : data.partner)
      : null,
    pending_invite: data.pending_invite && data.pending_invite.code ? data.pending_invite : null,
  };

  if (authProfile && typeof authProfile === "object") {
    authProfile.training_mode = duoState.training_mode;
    authProfile.onboarding_completed = duoState.onboarding_completed;
    try {
      localStorage.setItem("vigor_user_profile", JSON.stringify(authProfile));
    } catch (_) {}
  }

  try {
    localStorage.setItem("vigor_duo_state", JSON.stringify(duoState));
  } catch (_) {}

  const nextPartnerId = duoState?.partner?.id ? String(duoState.partner.id) : null;
  applyDuoModeVisibility();
  renderAccountSettingsModal();
  if (nextPartnerId !== prevPartnerId && typeof syncFromCloud === "function") {
    await syncFromCloud().catch(() => false);
    if (typeof renderContent === "function") renderContent();
    if (typeof renderCalendar === "function") renderCalendar();
  }
  if (shouldPresentOnboarding()) {
    openOnboardingModal();
  } else {
    updateGamificationUI();
    if (typeof renderAquaFlow === "function") renderAquaFlow();
  }
  return duoState;
}

async function generateDuoInvite(source = "onboarding") {
  const isAccount = source === "account";
  const btn = document.getElementById(isAccount ? "btn-account-duo-generate" : "btn-onboarding-generate-invite");
  if (isAccount) setAccountDuoFeedback("");
  else setOnboardingError("");

  if (btn) btn.disabled = true;
  try {
    const endpoint = getDuoApiEndpoint("/api/duo/invite");
    if (!endpoint) {
      throw new Error("Falta configurar la URL del servidor (CLOUD_API_URL).");
    }
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getApiAuthHeaders(),
      },
      body: JSON.stringify({}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data?.code) {
      if (data?.errorCode === "DUO_ALREADY_LINKED") {
        duoState.has_active_link = true;
        renderAccountDuoSection();
      }
      throw new Error(data?.error || `No se pudo generar el código (${response.status}).`);
    }
    duoState.pending_invite = { code: data.code, expires_at: data.expires_at || null };
    syncDuoInviteDisplayUI();
    showToast("key-round", "text-emerald-400", `Código generado: ${data.code}`);
    safeCreateIcons();
  } catch (err) {
    const msg = err?.message || "No se pudo generar el código.";
    if (isAccount) setAccountDuoFeedback(msg, true);
    else setOnboardingError(msg);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function copyDuoInviteCode() {
  const code =
    duoState?.pending_invite?.code ||
    document.getElementById("onboarding-duo-code-text")?.textContent?.trim() ||
    document.getElementById("account-duo-code-text")?.textContent?.trim() ||
    "";
  if (!code || code === "DUO-XXXX") return;

  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(code);
    }
    showToast("copy", "text-emerald-400", `Código ${code} copiado`);
  } catch (_) {
    showToast("copy", "text-slate-300", `Código: ${code}`);
  }
}

async function submitDuoJoinWithCode(rawCode, source = "onboarding") {
  const isAccount = source === "account";
  const btn = document.getElementById(isAccount ? "btn-account-duo-join-submit" : "btn-onboarding-join-submit");
  if (isAccount) setAccountDuoFeedback("");
  else setOnboardingError("");

  const core = getDuoCoreApi();
  let formattedCode = String(rawCode || "").trim().toUpperCase();
  if (core && typeof core.validateDuoCodeFormat === "function") {
    const check = core.validateDuoCodeFormat(rawCode);
    if (!check.ok) {
      if (isAccount) setAccountDuoFeedback(check.message, true);
      else setOnboardingError(check.message);
      return;
    }
    formattedCode = check.code;
  }

  if (btn) btn.disabled = true;
  try {
    const endpoint = getDuoApiEndpoint("/api/duo/join");
    if (!endpoint) {
      throw new Error("Falta configurar la URL del servidor (CLOUD_API_URL).");
    }
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getApiAuthHeaders(),
      },
      body: JSON.stringify({ code: formattedCode }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data?.ok) {
      throw new Error(data?.error || `No se pudo vincular el Dúo (${response.status}).`);
    }

    duoState.training_mode = "duo";
    duoState.onboarding_completed = true;
    duoState.has_active_link = true;
    duoState.pending_invite = null;
    duoState.partner = data.partner && data.partner.id
      ? (core && typeof core.normalizePartnerSummary === "function"
          ? core.normalizePartnerSummary(data.partner)
          : data.partner)
      : null;

    if (authProfile && typeof authProfile === "object") {
      authProfile.training_mode = "duo";
      authProfile.onboarding_completed = true;
    }

    whoTrainsToday = "both";
    sessionTraineeSelected = true;

    closeOnboardingModal();
    applyDuoModeVisibility();
    renderAccountSettingsModal();
    await syncFromCloud().catch(() => false);
    updateGamificationUI();
    renderContent();
    if (typeof renderAquaFlow === "function") renderAquaFlow();
    if (typeof renderCalendar === "function") renderCalendar();

    const partnerName = duoState.partner?.display_name || "tu compañero";
    showToast("users", "text-emerald-400", `Dúo vinculado con ${partnerName}`);
  } catch (err) {
    const msg = err?.message || "No se pudo vincular el Dúo.";
    if (isAccount) setAccountDuoFeedback(msg, true);
    else setOnboardingError(msg);
  } finally {
    if (btn) btn.disabled = false;
  }
}

function submitOnboardingDuoJoin() {
  const input = document.getElementById("duo-join-code-input");
  return submitDuoJoinWithCode(input ? input.value : "", "onboarding");
}

function submitAccountDuoJoin() {
  const input = document.getElementById("account-duo-join-input");
  return submitDuoJoinWithCode(input ? input.value : "", "account");
}

function toggleUnlinkDuoConfirmation(show) {
  const box = document.getElementById("account-duo-unlink-confirm");
  if (!box) return;
  box.classList.toggle("hidden", !show);
}

function renderAccountDuoSection() {
  const section = document.getElementById("account-duo-section");
  if (!section) return;
  const session = typeof getStoredAuthSession === "function" ? getStoredAuthSession() : null;
  const isAuthed = Boolean(session && session.access_token && session.user);
  section.classList.toggle("hidden", !isAuthed);
  if (!isAuthed) return;

  const isDuo = duoState?.training_mode === "duo";
  const hasPartner = Boolean(duoState?.partner && duoState.partner.id);
  const hasActiveLink = hasPartner || Boolean(duoState?.has_active_link);
  const badge = document.getElementById("account-duo-mode-badge");
  if (badge) {
    badge.textContent = hasPartner ? "Dúo activo" : hasActiveLink ? "Vínculo activo" : isDuo ? "Dúo (sin vincular)" : "Solo";
  }

  const soloBtn = document.getElementById("btn-account-mode-solo");
  const duoBtn = document.getElementById("btn-account-mode-duo");
  if (soloBtn) {
    soloBtn.classList.toggle("duo-mode-btn-active", !isDuo && !hasActiveLink);
    soloBtn.classList.toggle("duo-mode-btn-inactive", isDuo || hasActiveLink);
  }
  if (duoBtn) {
    duoBtn.classList.toggle("duo-mode-btn-active", isDuo || hasActiveLink);
    duoBtn.classList.toggle("duo-mode-btn-inactive", !isDuo && !hasActiveLink);
  }

  const unlinkedBox = document.getElementById("account-duo-unlinked-box");
  const linkedBox = document.getElementById("account-duo-linked-box");
  if (unlinkedBox) unlinkedBox.classList.toggle("hidden", !isDuo || hasActiveLink);
  if (linkedBox) linkedBox.classList.toggle("hidden", !hasActiveLink);

  if (hasActiveLink) {
    const partnerNameEl = document.getElementById("account-duo-partner-name");
    const partnerDotEl = document.getElementById("account-duo-partner-dot");
    if (partnerNameEl) {
      partnerNameEl.textContent = hasPartner ? (duoState.partner.display_name || "Compañero") : "Vínculo activo (sin perfil de pareja)";
    }
    if (partnerDotEl) partnerDotEl.style.backgroundColor = (hasPartner && duoState.partner.accent_color) || "#0ea5e9";
  }

  syncDuoInviteDisplayUI();
  toggleUnlinkDuoConfirmation(false);
}

async function switchAccountTrainingMode(mode) {
  setAccountDuoFeedback("");
  if (mode === "solo" && (duoState?.partner?.id || duoState?.has_active_link)) {
    setAccountDuoFeedback("Primero confirmá la desvinculación de tu Dúo activo para volver a modo Solo.", true);
    toggleUnlinkDuoConfirmation(true);
    return;
  }
  if (mode === "duo" && (duoState?.partner?.id || duoState?.has_active_link)) {
    renderAccountDuoSection();
    return;
  }
  try {
    await persistOnboardingChoice(mode === "duo" ? "duo" : "solo");
    applyDuoModeVisibility();
    renderAccountSettingsModal();
    updateGamificationUI();
    renderContent();
    if (typeof renderAquaFlow === "function") renderAquaFlow();
    showToast("check-circle-2", "text-emerald-400", mode === "duo" ? "Modo Dúo seleccionado" : "Modo Solo activado");
  } catch (err) {
    setAccountDuoFeedback(err?.message || "No se pudo cambiar el modo de entrenamiento.", true);
  }
}

async function confirmUnlinkDuo() {
  const btn = document.getElementById("btn-account-duo-unlink-confirm");
  setAccountDuoFeedback("");
  if (btn) btn.disabled = true;
  try {
    const endpoint = getDuoApiEndpoint("/api/duo/unlink");
    if (!endpoint) {
      throw new Error("Falta configurar la URL del servidor (CLOUD_API_URL).");
    }
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getApiAuthHeaders(),
      },
      body: JSON.stringify({}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data?.ok) {
      throw new Error(data?.error || `No se pudo desvincular el Dúo (${response.status}).`);
    }

    duoState.training_mode = "solo";
    duoState.has_active_link = false;
    duoState.partner = null;
    duoState.pending_invite = null;
    if (authProfile && typeof authProfile === "object") {
      authProfile.training_mode = "solo";
    }
    whoTrainsToday = "facu";
    sessionTraineeSelected = true;

    toggleUnlinkDuoConfirmation(false);
    applyDuoModeVisibility();
    renderAccountSettingsModal();
    updateGamificationUI();
    renderContent();
    if (typeof renderAquaFlow === "function") renderAquaFlow();
    if (typeof renderCalendar === "function") renderCalendar();
    showToast("check-circle-2", "text-emerald-400", "Dúo desvinculado. Tus rutinas e historial siguen intactos.");
  } catch (err) {
    setAccountDuoFeedback(err?.message || "No se pudo desvincular el Dúo.", true);
  } finally {
    if (btn) btn.disabled = false;
  }
}

// ============================================================================
// ADMIN PANEL (INVITE CODES & ACCOUNT STATUSES)
// ============================================================================

let adminActiveTab = "invites";
let adminInvitesCache = [];
let adminUsersCache = [];
let adminLastCreatedCodes = [];
let adminPendingSuspendUserId = null;

function getAdminCoreApi() {
  if (typeof AdminCore !== "undefined" && AdminCore) return AdminCore;
  if (typeof window !== "undefined" && window.AdminCore) return window.AdminCore;
  return null;
}

function getAdminApiEndpoint(subPath) {
  const clean = String(subPath || "").replace(/^\/+/, "");
  return getAuthApiEndpoint(`/api/admin/${clean}`);
}

function isCurrentUserAdmin() {
  const session = getStoredAuthSession();
  if (!session || !session.access_token || !authProfile) return false;
  return (
    String(authProfile.role || "").trim().toLowerCase() === "admin" &&
    String(authProfile.status || "").trim().toLowerCase() === "active"
  );
}

function updateAdminVisibility() {
  const visible = isCurrentUserAdmin();
  const sidebarBtn = document.getElementById("sidebar-admin-btn");
  const accountBtn = document.getElementById("account-open-admin-btn");
  const viewAdmin = document.getElementById("view-admin");
  if (sidebarBtn) sidebarBtn.classList.toggle("hidden", !visible);
  if (accountBtn) accountBtn.classList.toggle("hidden", !visible);
  if (!visible && viewAdmin && !viewAdmin.classList.contains("hidden")) {
    viewAdmin.classList.add("hidden");
    if (typeof resetAdminPanelState === "function") resetAdminPanelState();
    if (typeof currentView !== "undefined" && currentView === "admin") {
      currentView = "routine";
      const routineView = document.getElementById("routine-view");
      if (routineView) routineView.classList.remove("hidden");
    }
  } else if (!visible && typeof resetAdminPanelState === "function" && (adminInvitesCache.length || adminUsersCache.length)) {
    resetAdminPanelState();
  }
}

function setAdminPanelError(message) {
  const el = document.getElementById("admin-panel-error");
  if (!el) return;
  const text = String(message || "").trim();
  el.textContent = text;
  el.classList.toggle("hidden", !text);
}

function resetAdminPanelState() {
  adminActiveTab = "invites";
  adminInvitesCache = [];
  adminUsersCache = [];
  adminLastCreatedCodes = [];
  adminPendingSuspendUserId = null;
  setAdminPanelError("");
  for (const id of ["admin-invites-list", "admin-users-list", "admin-created-codes-list"]) {
    const el = document.getElementById(id);
    if (el) el.replaceChildren();
  }
  const createdBox = document.getElementById("admin-created-codes-box");
  if (createdBox) createdBox.classList.add("hidden");
  const confirmBox = document.getElementById("admin-user-confirm-box");
  if (confirmBox) confirmBox.classList.add("hidden");
  const confirmText = document.getElementById("admin-user-confirm-text");
  if (confirmText) confirmText.textContent = "";
  for (const id of ["admin-invite-label", "admin-invite-days", "admin-invite-search", "admin-user-search"]) {
    const el = document.getElementById(id);
    if (el) el.value = "";
  }
  const countEl = document.getElementById("admin-invite-count");
  if (countEl) countEl.value = "1";
  const maxUsesEl = document.getElementById("admin-invite-max-uses");
  if (maxUsesEl) maxUsesEl.value = "1";
  const invFilter = document.getElementById("admin-invite-status-filter");
  if (invFilter) invFilter.value = "all";
  const userFilter = document.getElementById("admin-user-status-filter");
  if (userFilter) userFilter.value = "all";
}

function switchAdminTab(tab) {
  adminActiveTab = tab === "users" ? "users" : "invites";
  const isUsers = adminActiveTab === "users";
  const tabInvites = document.getElementById("admin-tab-invites");
  const tabUsers = document.getElementById("admin-tab-users");
  const secInvites = document.getElementById("admin-invites-section");
  const secUsers = document.getElementById("admin-users-section");
  if (tabInvites) tabInvites.classList.toggle("active", !isUsers);
  if (tabUsers) tabUsers.classList.toggle("active", isUsers);
  if (secInvites) secInvites.classList.toggle("hidden", isUsers);
  if (secUsers) secUsers.classList.toggle("hidden", !isUsers);
  cancelAdminSuspendUser();
}

async function copyAdminInviteCode(code) {
  const value = String(code || "").trim();
  if (!value) return;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(value);
    } else {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    showToast("copy", "text-emerald-400", `Copiado: ${value}`);
  } catch (_) {
    showToast("alert-circle", "text-amber-400", "No se pudo copiar el código.");
  }
}

async function copyAllAdminCreatedCodes() {
  if (!adminLastCreatedCodes.length) return;
  await copyAdminInviteCode(adminLastCreatedCodes.join("\n"));
}

function formatAdminShortDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function renderAdminCreatedCodes() {
  const box = document.getElementById("admin-created-codes-box");
  const list = document.getElementById("admin-created-codes-list");
  if (!box || !list) return;
  list.replaceChildren();
  if (!adminLastCreatedCodes.length) {
    box.classList.add("hidden");
    return;
  }
  box.classList.remove("hidden");
  for (const code of adminLastCreatedCodes) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "px-2.5 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-panel-alt)] font-mono text-xs font-semibold text-[var(--text-main)] hover:border-[var(--accent-vigor)] transition-colors";
    btn.textContent = code;
    btn.title = "Copiar código";
    btn.addEventListener("click", () => copyAdminInviteCode(code));
    list.appendChild(btn);
  }
}

function renderAdminInvitesList() {
  const container = document.getElementById("admin-invites-list");
  if (!container) return;
  container.replaceChildren();

  const core = getAdminCoreApi();
  const statusFilter = document.getElementById("admin-invite-status-filter")?.value || "all";
  const query = document.getElementById("admin-invite-search")?.value || "";
  const rows = core && typeof core.filterInviteCodes === "function"
    ? core.filterInviteCodes(adminInvitesCache, { status: statusFilter, query })
    : adminInvitesCache;

  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "text-xs text-[var(--text-dim)] py-4 text-center";
    empty.textContent = "Sin códigos para el filtro seleccionado.";
    container.appendChild(empty);
    return;
  }

  const statusLabels = {
    active: { text: "Activo", cls: "admin-badge admin-badge-active" },
    revoked: { text: "Revocado", cls: "admin-badge admin-badge-danger" },
    expired: { text: "Vencido", cls: "admin-badge admin-badge-warn" },
    exhausted: { text: "Agotado", cls: "admin-badge" },
  };

  for (const invite of rows) {
    const card = document.createElement("div");
    card.className = "admin-row-card";

    const info = document.createElement("div");
    info.className = "min-w-0 space-y-1 flex-1";

    const top = document.createElement("div");
    top.className = "flex flex-wrap items-center gap-2";

    const codeEl = document.createElement("span");
    codeEl.className = "font-mono text-xs font-bold text-[var(--text-main)]";
    codeEl.textContent = invite.code;
    top.appendChild(codeEl);

    const badgeInfo = statusLabels[invite.status] || statusLabels.active;
    const badge = document.createElement("span");
    badge.className = badgeInfo.cls;
    badge.textContent = badgeInfo.text;
    top.appendChild(badge);
    info.appendChild(top);

    const meta = document.createElement("p");
    meta.className = "text-[11px] text-[var(--text-dim)] break-words";
    const metaParts = [`Usos: ${invite.usesCount}/${invite.maxUses}`];
    if (invite.label) metaParts.unshift(invite.label);
    if (invite.expiresAt) {
      const expStr = formatAdminShortDate(invite.expiresAt);
      if (expStr) metaParts.push(`Vence: ${expStr}`);
    }
    meta.textContent = metaParts.join(" · ");
    info.appendChild(meta);
    card.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "flex items-center gap-1.5 shrink-0";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "px-2.5 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-panel)] text-[11px] font-semibold text-[var(--text-main)] hover:border-[var(--border-hover)]";
    copyBtn.textContent = "Copiar";
    copyBtn.addEventListener("click", () => copyAdminInviteCode(invite.code));
    actions.appendChild(copyBtn);

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    const nextRevoked = !invite.revoked;
    toggleBtn.className = nextRevoked
      ? "px-2.5 py-1.5 rounded-lg border border-red-500/40 bg-red-500/10 text-[11px] font-semibold text-red-400"
      : "px-2.5 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-panel)] text-[11px] font-semibold text-[var(--accent-vigor)]";
    toggleBtn.textContent = nextRevoked ? "Revocar" : "Reactivar";
    toggleBtn.addEventListener("click", () => toggleAdminInviteRevoke(invite.code, nextRevoked));
    actions.appendChild(toggleBtn);

    card.appendChild(actions);
    container.appendChild(card);
  }
}

function renderAdminUsersList() {
  const container = document.getElementById("admin-users-list");
  if (!container) return;
  container.replaceChildren();

  const core = getAdminCoreApi();
  const statusFilter = document.getElementById("admin-user-status-filter")?.value || "all";
  const query = document.getElementById("admin-user-search")?.value || "";
  const rows = core && typeof core.filterAdminUsers === "function"
    ? core.filterAdminUsers(adminUsersCache, { status: statusFilter, query })
    : adminUsersCache;

  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "text-xs text-[var(--text-dim)] py-4 text-center";
    empty.textContent = "Sin cuentas para el filtro seleccionado.";
    container.appendChild(empty);
    return;
  }

  const actorId = String(authUser?.id || authProfile?.id || "").trim().toLowerCase();

  for (const user of rows) {
    const card = document.createElement("div");
    card.className = "admin-row-card";

    const info = document.createElement("div");
    info.className = "min-w-0 space-y-1 flex-1";

    const top = document.createElement("div");
    top.className = "flex flex-wrap items-center gap-2";

    const nameEl = document.createElement("span");
    nameEl.className = "text-xs font-bold text-[var(--text-main)] truncate";
    nameEl.textContent = user.displayName || "Atleta";
    top.appendChild(nameEl);

    const statusBadge = document.createElement("span");
    if (user.status === "suspended") {
      statusBadge.className = "admin-badge admin-badge-danger";
      statusBadge.textContent = "Suspendida";
    } else if (user.status === "pending") {
      statusBadge.className = "admin-badge admin-badge-warn";
      statusBadge.textContent = "Pendiente";
    } else {
      statusBadge.className = "admin-badge admin-badge-active";
      statusBadge.textContent = "Activa";
    }
    top.appendChild(statusBadge);

    if (user.role === "admin") {
      const roleBadge = document.createElement("span");
      roleBadge.className = "admin-badge";
      roleBadge.textContent = "Admin";
      top.appendChild(roleBadge);
    }
    info.appendChild(top);

    const meta = document.createElement("p");
    meta.className = "text-[11px] font-mono text-[var(--text-dim)] truncate";
    const createdStr = formatAdminShortDate(user.createdAt);
    meta.textContent = [
      user.id.slice(0, 8),
      user.trainingMode === "duo" ? "Dúo" : "Solo",
      createdStr ? `Alta: ${createdStr}` : "",
    ].filter(Boolean).join(" · ");
    info.appendChild(meta);
    card.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "flex items-center gap-1.5 shrink-0";
    const isSelf = actorId && actorId === String(user.id || "").toLowerCase();
    const isProtectedAdmin = user.role === "admin";

    if (isSelf) {
      const selfTag = document.createElement("span");
      selfTag.className = "text-[11px] font-mono text-[var(--text-dim)]";
      selfTag.textContent = "Tu cuenta";
      actions.appendChild(selfTag);
    } else if (user.status === "pending" || user.status === "suspended") {
      const approveBtn = document.createElement("button");
      approveBtn.type = "button";
      approveBtn.className = "px-2.5 py-1.5 rounded-lg border border-[var(--accent-vigor)] bg-[var(--bg-panel)] text-[11px] font-semibold text-[var(--accent-vigor)]";
      approveBtn.textContent = user.status === "pending" ? "Aprobar" : "Reactivar";
      approveBtn.addEventListener("click", () => updateAdminUserStatus(user.id, "active"));
      actions.appendChild(approveBtn);
    } else if (!isProtectedAdmin) {
      const suspendBtn = document.createElement("button");
      suspendBtn.type = "button";
      suspendBtn.className = "px-2.5 py-1.5 rounded-lg border border-red-500/40 bg-red-500/10 text-[11px] font-semibold text-red-400";
      suspendBtn.textContent = "Suspender";
      suspendBtn.addEventListener("click", () => requestAdminSuspendUser(user.id, user.displayName));
      actions.appendChild(suspendBtn);
    }

    card.appendChild(actions);
    container.appendChild(card);
  }
}

async function loadAdminPanelData() {
  if (!isCurrentUserAdmin()) {
    updateAdminVisibility();
    return;
  }
  const invitesEndpoint = getAdminApiEndpoint("invite-codes");
  const usersEndpoint = getAdminApiEndpoint("users");
  if (!invitesEndpoint || !usersEndpoint) {
    setAdminPanelError("Falta configurar la URL del servidor para el Panel Admin.");
    return;
  }

  const refreshBtn = document.getElementById("btn-admin-refresh");
  if (refreshBtn) refreshBtn.disabled = true;
  setAdminPanelError("");
  try {
    const headers = { ...getApiAuthHeaders() };
    const [invRes, usrRes] = await Promise.all([
      fetch(invitesEndpoint, { method: "GET", headers }),
      fetch(usersEndpoint, { method: "GET", headers }),
    ]);
    const invData = await invRes.json().catch(() => ({}));
    const usrData = await usrRes.json().catch(() => ({}));
    if (!invRes.ok) {
      setAdminPanelError(invData?.error || `No se pudieron cargar los códigos (HTTP ${invRes.status}).`);
      return;
    }
    if (!usrRes.ok) {
      setAdminPanelError(usrData?.error || `No se pudieron cargar las cuentas (HTTP ${usrRes.status}).`);
      return;
    }
    adminInvitesCache = Array.isArray(invData.invites) ? invData.invites : [];
    adminUsersCache = Array.isArray(usrData.users) ? usrData.users : [];
    renderAdminInvitesList();
    renderAdminUsersList();
  } catch (err) {
    setAdminPanelError(err?.message || "Error al cargar el Panel Admin.");
  } finally {
    if (refreshBtn) refreshBtn.disabled = false;
  }
}

async function submitCreateAdminInvites(event) {
  if (event && typeof event.preventDefault === "function") event.preventDefault();
  if (!isCurrentUserAdmin()) return;

  const endpoint = getAdminApiEndpoint("invite-codes");
  if (!endpoint) {
    setAdminPanelError("Falta configurar la URL del servidor.");
    return;
  }

  const label = String(document.getElementById("admin-invite-label")?.value || "").trim();
  const count = Number(document.getElementById("admin-invite-count")?.value || 1);
  const maxUses = Number(document.getElementById("admin-invite-max-uses")?.value || 1);
  const daysRaw = String(document.getElementById("admin-invite-days")?.value || "").trim();
  const payload = { count, label, maxUses };
  if (daysRaw) payload.expiresInDays = Number(daysRaw);

  const btn = document.getElementById("btn-admin-create-invites");
  if (btn) btn.disabled = true;
  setAdminPanelError("");
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getApiAuthHeaders(),
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setAdminPanelError(data?.error || `No se pudieron crear los códigos (HTTP ${res.status}).`);
      return;
    }
    const created = Array.isArray(data.invites) ? data.invites : [];
    adminLastCreatedCodes = created.map((i) => i.code);
    adminInvitesCache = [...created, ...adminInvitesCache.filter((old) => !adminLastCreatedCodes.includes(old.code))];
    renderAdminCreatedCodes();
    renderAdminInvitesList();
    showToast("check-circle-2", "text-emerald-400", `${created.length} código(s) creado(s)`);
  } catch (err) {
    setAdminPanelError(err?.message || "Error al crear códigos.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function toggleAdminInviteRevoke(code, nextRevoked) {
  if (!isCurrentUserAdmin()) return;
  const endpoint = getAdminApiEndpoint(`invite-codes/${encodeURIComponent(code)}`);
  if (!endpoint) return;
  setAdminPanelError("");
  try {
    const res = await fetch(endpoint, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...getApiAuthHeaders(),
      },
      body: JSON.stringify({ revoked: Boolean(nextRevoked) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setAdminPanelError(data?.error || `No se pudo actualizar el código (HTTP ${res.status}).`);
      return;
    }
    if (data.invite) {
      adminInvitesCache = adminInvitesCache.map((item) => (item.code === data.invite.code ? data.invite : item));
      renderAdminInvitesList();
      showToast("check-circle-2", "text-emerald-400", data.invite.revoked ? "Código revocado" : "Código reactivado");
    }
  } catch (err) {
    setAdminPanelError(err?.message || "Error al actualizar código.");
  }
}

function requestAdminSuspendUser(userId, displayName) {
  adminPendingSuspendUserId = userId;
  const box = document.getElementById("admin-user-confirm-box");
  const text = document.getElementById("admin-user-confirm-text");
  if (text) {
    text.textContent = `¿Confirmás suspender la cuenta "${displayName || "Atleta"}"? No podrá acceder a la app hasta que la reactives.`;
  }
  if (box) box.classList.remove("hidden");
}

function cancelAdminSuspendUser() {
  adminPendingSuspendUserId = null;
  const box = document.getElementById("admin-user-confirm-box");
  if (box) box.classList.add("hidden");
}

async function confirmAdminSuspendUser() {
  const userId = adminPendingSuspendUserId;
  if (!userId) return;
  cancelAdminSuspendUser();
  await updateAdminUserStatus(userId, "suspended");
}

async function updateAdminUserStatus(userId, nextStatus) {
  if (!isCurrentUserAdmin()) return;
  const endpoint = getAdminApiEndpoint(`users/${encodeURIComponent(userId)}`);
  if (!endpoint) return;
  setAdminPanelError("");
  try {
    const res = await fetch(endpoint, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...getApiAuthHeaders(),
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setAdminPanelError(data?.error || `No se pudo actualizar la cuenta (HTTP ${res.status}).`);
      return;
    }
    if (data.user) {
      adminUsersCache = adminUsersCache.map((u) => (u.id === data.user.id ? data.user : u));
      renderAdminUsersList();
      showToast("check-circle-2", "text-emerald-400", data.user.status === "suspended" ? "Cuenta suspendida" : "Cuenta activada");
    }
  } catch (err) {
    setAdminPanelError(err?.message || "Error al actualizar estado de cuenta.");
  }
}

window.isCurrentUserAdmin = isCurrentUserAdmin;
window.updateAdminVisibility = updateAdminVisibility;
window.resetAdminPanelState = resetAdminPanelState;
window.switchAdminTab = switchAdminTab;
window.loadAdminPanelData = loadAdminPanelData;
window.submitCreateAdminInvites = submitCreateAdminInvites;
window.toggleAdminInviteRevoke = toggleAdminInviteRevoke;
window.copyAdminInviteCode = copyAdminInviteCode;
window.copyAllAdminCreatedCodes = copyAllAdminCreatedCodes;
window.requestAdminSuspendUser = requestAdminSuspendUser;
window.cancelAdminSuspendUser = cancelAdminSuspendUser;
window.confirmAdminSuspendUser = confirmAdminSuspendUser;
window.updateAdminUserStatus = updateAdminUserStatus;

window.openAuthScreen = openAuthScreen;
window.closeAuthScreen = closeAuthScreen;
window.switchAuthTab = switchAuthTab;
window.submitAuthLogin = submitAuthLogin;
window.submitInviteRegister = submitInviteRegister;
window.continueWithLegacyMode = continueWithLegacyMode;
window.openPrivacyPolicyModal = openPrivacyPolicyModal;
window.closePrivacyPolicyModal = closePrivacyPolicyModal;
window.openAccountSettingsModal = openAccountSettingsModal;
window.closeAccountSettingsModal = closeAccountSettingsModal;
window.setUserThemeMode = setUserThemeMode;
window.selectUserAccentPreset = selectUserAccentPreset;
window.logoutAccount = logoutAccount;
window.toggleDeleteAccountConfirmation = toggleDeleteAccountConfirmation;
window.confirmDeleteAccount = confirmDeleteAccount;
window.applyUserThemePreferences = applyUserThemePreferences;
window.getAuthBearerHeaders = getAuthBearerHeaders;
window.getApiAuthHeaders = getApiAuthHeaders;
window.clearLocalAccountState = clearLocalAccountState;
window.refreshDuoStatus = refreshDuoStatus;
window.openOnboardingModal = openOnboardingModal;
window.closeOnboardingModal = closeOnboardingModal;
window.completeOnboardingSolo = completeOnboardingSolo;
window.selectOnboardingDuo = selectOnboardingDuo;
window.continueOnboardingDuo = continueOnboardingDuo;
window.skipDuoOnboarding = skipDuoOnboarding;
window.generateDuoInvite = generateDuoInvite;
window.copyDuoInviteCode = copyDuoInviteCode;
window.submitOnboardingDuoJoin = submitOnboardingDuoJoin;
window.submitAccountDuoJoin = submitAccountDuoJoin;
window.switchAccountTrainingMode = switchAccountTrainingMode;
window.toggleUnlinkDuoConfirmation = toggleUnlinkDuoConfirmation;
window.confirmUnlinkDuo = confirmUnlinkDuo;
window.applyDuoModeVisibility = applyDuoModeVisibility;
window.resolveActiveDuoSlots = resolveActiveDuoSlots;
window.shouldPresentOnboarding = shouldPresentOnboarding;
window.isLegacyCompatibilityMode = isLegacyCompatibilityMode;
window.isDuoUIVisible = isDuoUIVisible;

window.__vigorHandleAndroidBack = function handleAndroidBack() {
  // 1. Open native <dialog> elements (e.g. #routine-workbench)
  const openDialogs = document.querySelectorAll("dialog[open]");
  if (openDialogs.length > 0) {
    const topDialog = openDialogs[openDialogs.length - 1];
    if (typeof topDialog.close === "function") topDialog.close();
    return "handled";
  }

  // 2. Open navigation sidebar drawer
  const sidebarEl = document.getElementById("sidebar");
  if (sidebarEl && !sidebarEl.classList.contains("-translate-x-full") && typeof toggleSidebar === "function") {
    toggleSidebar();
    return "handled";
  }

  // 3. Visible modals/overlays ordered by descending z-index
  const modalStack = [
    ["rescue-modal", () => typeof closeRescueModal === "function" && closeRescueModal()],
    ["privacy-policy-modal", () => typeof closePrivacyPolicyModal === "function" && closePrivacyPolicyModal()],
    ["account-settings-modal", () => typeof closeAccountSettingsModal === "function" && closeAccountSettingsModal()],
    ["onboarding-modal", () => typeof closeOnboardingModal === "function" && closeOnboardingModal()],
    ["image-modal", () => typeof closeImageModal === "function" && closeImageModal()],
    ["auth-screen", () => {
      const closeBtn = document.getElementById("btn-auth-close");
      if (closeBtn && !closeBtn.classList.contains("hidden") && typeof closeAuthScreen === "function") {
        closeAuthScreen();
        return true;
      }
      return false;
    }],
    ["story-photo-modal", () => typeof closeStoryPhotoModal === "function" && closeStoryPhotoModal()],
    ["achievement-modal", () => typeof closeAchievementModal === "function" && closeAchievementModal()],
    ["workout-summary-modal", () => typeof closeWorkoutSummaryModal === "function" && closeWorkoutSummaryModal()],
    ["shop-modal", () => typeof closeShopModal === "function" && closeShopModal()],
    ["profile-modal", () => typeof closeProfileModal === "function" && closeProfileModal()],
    ["routines-manager-modal", () => typeof closeRoutinesManagerModal === "function" && closeRoutinesManagerModal()],
    ["muscle-map-modal", () => typeof closeMuscleMapModal === "function" && closeMuscleMapModal()],
    ["calculator-modal", () => typeof closeCalculatorModal === "function" && closeCalculatorModal()],
    ["history-details-modal", () => typeof closeHistoryDetailsModal === "function" && closeHistoryDetailsModal()],
    ["food-scanner-modal", () => typeof closeFoodScannerModal === "function" && closeFoodScannerModal()],
    ["permission-modal", () => typeof closePermissionModal === "function" && closePermissionModal()],
    ["confirm-modal", () => {
      if (typeof hideConfirmModal === "function") {
        hideConfirmModal();
      } else {
        const el = document.getElementById("confirm-modal");
        if (el) {
          el.classList.add("hidden");
          el.classList.remove("flex");
        }
      }
    }],
    ["day-modal", () => typeof closeDayModal === "function" && closeDayModal()],
  ];

  for (const [id, closeFn] of modalStack) {
    const el = document.getElementById(id);
    if (el && !el.classList.contains("hidden")) {
      const outcome = closeFn();
      if (outcome !== false) return "handled";
    }
  }

  // 4. Full-screen rest timer modal -> check #timer-full visibility (never trap when minimized!)
  const timerModal = document.getElementById("timer-modal");
  const timerFull = document.getElementById("timer-full");
  if (
    timerModal &&
    !timerModal.classList.contains("hidden") &&
    timerFull &&
    !timerFull.classList.contains("hidden")
  ) {
    const minBtn = document.getElementById("timer-minimize-btn");
    if (minBtn) {
      minBtn.click();
      return "handled";
    }
  }

  // 5. Return from secondary view to routine before exiting
  if (typeof currentView !== "undefined" && currentView && currentView !== "routine" && typeof navigateTo === "function") {
    navigateTo("routine");
    return "handled";
  }

  return "exit";
};

onReady(() => {
  authSession = getStoredAuthSession();
  authUser = authSession?.user || null;
  try {
    const cachedProfile = localStorage.getItem("vigor_user_profile");
    if (cachedProfile) authProfile = JSON.parse(cachedProfile);
  } catch (_) {}
  hydrateDuoStateFromStorage();
  const savedAccent = currentAccentColor || authProfile?.accent_color || "";
  if (savedAccent) {
    applyUserThemePreferences(
      { theme_mode: authProfile?.theme_mode || currentTheme, accent_color: savedAccent },
      { persist: false, customAccent: true },
    );
  }
  renderAccountAccentSwatches();
  applyDuoModeVisibility();
  updateAdminVisibility();
  renderAccountSettingsModal();
  if (authSession && authSession.access_token) {
    refreshDuoStatus().catch(() => null);
  }
});

