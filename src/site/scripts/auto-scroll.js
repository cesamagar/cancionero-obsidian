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

  let container, btn, speedSlider, speedLabel;
  let rafId = null;
  let lastTime = null;
  let currentScrollY = window.scrollY; // posición acumulada en punto flotante

  function createUI() {
    container = document.createElement("div");
    container.className = "autoscroll-control";

    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "autoscroll-btn";
    btn.setAttribute("aria-pressed", "false");
    btn.title = "Activar/desactivar desplazamiento automático";
    btn.setAttribute("aria-label", "Activar/desactivar desplazamiento automático");
    btn.innerHTML = '<span class="autoscroll-icon">▶</span><span class="autoscroll-text">Desplazamiento</span>';

    speedSlider = document.createElement("input");
    speedSlider.type = "range";
    speedSlider.min = 1;
    speedSlider.max = 10;
    speedSlider.step = 1;
    speedSlider.value = speedToSlider(state.speed);
    speedSlider.className = "autoscroll-speed";
    speedSlider.title = "Velocidad de desplazamiento";

    speedLabel = document.createElement("span");
    speedLabel.className = "autoscroll-speed-label";
    speedLabel.textContent = "";

    container.appendChild(btn);
    container.appendChild(speedSlider);

    const block = document.querySelector(".chordpro[data-chordpro]");
    const toolbar = block && block.querySelector("[data-chordpro-toolbar]");
    if (toolbar) {
      toolbar.appendChild(container);
    } else {
      container.classList.add("autoscroll-control--fixed");
      document.body.appendChild(container);
    }
  }

  function updateBtn() {
    if (state.enabled) {
      btn.setAttribute("aria-pressed", "true");
      btn.classList.add("active");
      btn.querySelector(".autoscroll-icon").textContent = "⏸";
    } else {
      btn.setAttribute("aria-pressed", "false");
      btn.classList.remove("active");
      btn.querySelector(".autoscroll-icon").textContent = "▶";
    }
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
    btn.addEventListener("click", toggle);
    speedSlider.addEventListener("input", (e) => {
      const sliderValue = parseFloat(e.target.value);
      state.speed = sliderToSpeed(sliderValue);
      saveState();
    });
    window.addEventListener("wheel", onUserWheel, { passive: true });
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
