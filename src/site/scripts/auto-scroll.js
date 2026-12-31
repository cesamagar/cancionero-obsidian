(function () {
  "use strict";

  // Solo activar en páginas de canciones (cantos)
  if (!window.location.pathname.includes("/cancionero/cantos/")) return;

  const STORAGE_KEY = "cancionero-autoscroll";
const DEFAULT_SPEED = 20; // píxeles por segundo
const MIN_SPEED = 10;
const MAX_SPEED = 50;

// Mapeo entre slider visual (1-10) y velocidad real (px/s)
const sliderToSpeed = (v) => v * 5;
const speedToSlider = (s) => Math.round(s / 5);

  let saved = localStorage.getItem(STORAGE_KEY);
  let state = {
    enabled: false,
    speed: DEFAULT_SPEED,
  };

  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      state.enabled = parsed.enabled === true;
      state.speed = parseFloat(parsed.speed) || DEFAULT_SPEED;
    } catch (e) {
      // ignore
    }
  }

  let container, trigger = null, panel, btn, speedSlider;
  let embeddedMount = null;
  let rafId = null;
  let lastTime = null;
  let currentScrollY = window.scrollY; // posición acumulada en punto flotante

  function createControls() {
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "autoscroll-btn";
    btn.setAttribute("aria-pressed", "false");
    btn.setAttribute("aria-label", "Iniciar desplazamiento");
    btn.title = "Iniciar desplazamiento";
    btn.innerHTML = '<span class="autoscroll-icon">▶</span>';

    speedSlider = document.createElement("input");
    speedSlider.type = "range";
    speedSlider.min = 1;
    speedSlider.max = 10;
    speedSlider.step = 1;
    speedSlider.value = speedToSlider(state.speed);
    speedSlider.className = "autoscroll-speed";
    speedSlider.title = "Velocidad de desplazamiento";
    speedSlider.setAttribute("aria-label", "Velocidad de desplazamiento");
  }

  function createEmbeddedUI(mount) {
    embeddedMount = mount;
    container = document.createElement("div");
    container.className = "autoscroll-control autoscroll-control--embedded";

    const label = document.createElement("div");
    label.className = "autoscroll-label";
    label.textContent = "Desplazamiento";

    panel = document.createElement("div");
    panel.className = "autoscroll-panel";

    createControls();
    panel.appendChild(btn);
    panel.appendChild(speedSlider);
    container.appendChild(label);
    container.appendChild(panel);
    mount.appendChild(container);
  }

  function createFloatingUI() {
    container = document.createElement("div");
    container.className = "autoscroll-control";

    trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "autoscroll-trigger";
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", "autoscroll-panel");
    trigger.title = "Mostrar controles de desplazamiento";
    trigger.innerHTML =
      '<svg class="autoscroll-trigger-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12l7 7 7-7"/></svg>' +
      '<span class="autoscroll-text">Desplazamiento</span>';

    panel = document.createElement("div");
    panel.id = "autoscroll-panel";
    panel.className = "autoscroll-panel";
    panel.hidden = true;

    createControls();
    panel.appendChild(btn);
    panel.appendChild(speedSlider);
    container.appendChild(trigger);
    container.appendChild(panel);

    document.body.appendChild(container);
  }

  function createUI() {
    const mount = document.querySelector("[data-chordpro-autoscroll]");
    if (mount) {
      createEmbeddedUI(mount);
      return;
    }
    createFloatingUI();
  }

  function updateBtn() {
    if (state.enabled) {
      btn.setAttribute("aria-pressed", "true");
      btn.classList.add("active");
      btn.setAttribute("aria-label", "Pausar desplazamiento");
      btn.title = "Pausar desplazamiento";
      btn.querySelector(".autoscroll-icon").textContent = "⏸";
      if (trigger) {
        trigger.classList.add("playing");
      }
    } else {
      btn.setAttribute("aria-pressed", "false");
      btn.classList.remove("active");
      btn.setAttribute("aria-label", "Iniciar desplazamiento");
      btn.title = "Iniciar desplazamiento";
      btn.querySelector(".autoscroll-icon").textContent = "▶";
      if (trigger) {
        trigger.classList.remove("playing");
      }
    }
    if (embeddedMount) {
      const wrap = embeddedMount.closest(".chordpro-menu-wrap");
      const toggle = wrap ? wrap.querySelector(".chordpro-menu-toggle") : null;
      if (toggle) {
        toggle.classList.toggle("is-playing", state.enabled);
      }
    }
  }

  function setPanelOpen(open) {
    if (!trigger) return;
    panel.hidden = !open;
    trigger.setAttribute("aria-expanded", open ? "true" : "false");
    container.classList.toggle("open", open);
  }

  function togglePanel() {
    if (!trigger) return;
    setPanelOpen(panel.hidden);
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function start() {
    if (state.enabled) return;
    state.enabled = true;
    currentScrollY = window.scrollY;
    updateBtn();
    saveState();
    lastTime = null;
    rafId = requestAnimationFrame(scrollLoop);
  }

  function stop() {
    if (!state.enabled) return;
    state.enabled = false;
    updateBtn();
    saveState();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTime = null;
  }

  function toggle() {
    if (state.enabled) stop();
    else start();
  }

  function scrollLoop(timestamp) {
    if (!state.enabled) return;

    // Detectar fin de página
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 10;
    if (atBottom) {
      stop();
      return;
    }

    // Calcular delta time en segundos
    if (lastTime === null) {
      lastTime = timestamp;
      rafId = requestAnimationFrame(scrollLoop);
      return;
    }

    const deltaTime = (timestamp - lastTime) / 1000; // segundos
    lastTime = timestamp;

    // Desplazar proporcional al tiempo y velocidad
    const pixelsToMove = state.speed * deltaTime;
    currentScrollY += pixelsToMove;
    window.scrollTo(0, currentScrollY);

    rafId = requestAnimationFrame(scrollLoop);
  }

  function onUserWheel() {
    // 'wheel' solo se dispara con interacción del usuario
    if (state.enabled) {
      stop();
    }
  }

  function initListeners() {
    if (trigger) {
      trigger.addEventListener("click", togglePanel);
    }
    btn.addEventListener("click", toggle);
    speedSlider.addEventListener("input", (e) => {
      const sliderValue = parseFloat(e.target.value);
      state.speed = sliderToSpeed(sliderValue);
      saveState();
    });
    window.addEventListener("wheel", onUserWheel, { passive: true });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && trigger && !panel.hidden) {
        setPanelOpen(false);
      }
    });
  }

  function init() {
    createUI();
    initListeners();
    updateBtn();

    if (state.enabled) {
      start();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
