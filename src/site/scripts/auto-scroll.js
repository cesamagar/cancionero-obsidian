(function () {
  "use strict";

  // Solo activar en páginas de canciones (cantos)
  if (!window.location.pathname.includes("/cancionero/cantos/")) return;

  const STORAGE_KEY = "cancionero-autoscroll";
  const DEFAULT_SPEED = 20; // píxeles por segundo
  const MIN_SPEED = 5;
  const MAX_SPEED = 100;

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
    btn.innerHTML = '<span class="autoscroll-icon">▶</span><span class="autoscroll-text">Desplazar</span>';

    speedSlider = document.createElement("input");
    speedSlider.type = "range";
    speedSlider.min = MIN_SPEED;
    speedSlider.max = MAX_SPEED;
    speedSlider.step = 1;
    speedSlider.value = state.speed;
    speedSlider.className = "autoscroll-speed";
    speedSlider.title = "Velocidad de desplazamiento (px/s)";

    speedLabel = document.createElement("span");
    speedLabel.className = "autoscroll-speed-label";
    speedLabel.textContent = state.speed.toFixed(0) + " px/s";

    container.appendChild(btn);
    container.appendChild(speedSlider);
    container.appendChild(speedLabel);

    document.body.appendChild(container);
  }

  function updateBtn() {
    if (state.enabled) {
      btn.setAttribute("aria-pressed", "true");
      btn.classList.add("active");
      btn.querySelector(".autoscroll-icon").textContent = "⏸";
      btn.querySelector(".autoscroll-text").textContent = `Desplazando (${Math.round(state.speed)} px/s)`;
    } else {
      btn.setAttribute("aria-pressed", "false");
      btn.classList.remove("active");
      btn.querySelector(".autoscroll-icon").textContent = "▶";
      btn.querySelector(".autoscroll-text").textContent = "Desplazar";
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
      state.speed = parseFloat(e.target.value);
      speedLabel.textContent = Math.round(state.speed) + " px/s";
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
