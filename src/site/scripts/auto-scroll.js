(function () {
  "use strict";

  // Solo activar en páginas de canciones (cantos)
  if (!window.location.pathname.includes("/cancionero/cantos/")) return;

  const STORAGE_KEY = "cancionero-autoscroll";
  const DEFAULT_SPEED = 1; // px por frame
  const MIN_SPEED = 0.5;
  const MAX_SPEED = 5;

  let saved = localStorage.getItem(STORAGE_KEY);
  let state = {
    enabled: false,
    speed: DEFAULT_SPEED,
  };

  if (saved) {
    try {
      state = JSON.parse(saved);
    } catch (e) {
      // ignore
    }
  }

  let container, btn, speedSlider, speedLabel;
  let rafId = null;
  let expectedScrollY = 0; // Posición Y que esperamos después de cada scrollBy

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
    speedSlider.step = 0.5;
    speedSlider.value = state.speed;
    speedSlider.className = "autoscroll-speed";
    speedSlider.title = "Velocidad de desplazamiento";

    speedLabel = document.createElement("span");
    speedLabel.className = "autoscroll-speed-label";
    speedLabel.textContent = state.speed.toFixed(1);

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
      btn.querySelector(".autoscroll-text").textContent = "Desplazando";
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
    expectedScrollY = window.scrollY;
    updateBtn();
    saveState();
    scrollLoop();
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
  }

  function toggle() {
    if (state.enabled) stop();
    else start();
  }

  function scrollLoop() {
    if (!state.enabled) return;

    // Detectar fin de página
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 10;
    if (atBottom) {
      stop();
      return;
    }

    // Avanzar posición esperada y hacer scroll
    expectedScrollY += state.speed;
    window.scrollTo(0, expectedScrollY);

    rafId = requestAnimationFrame(scrollLoop);
  }

  function onUserScroll() {
    // Si el scroll actual no coincide con lo que esperábamos, es scroll del usuario
    if (Math.abs(window.scrollY - expectedScrollY) > 1) {
      stop();
    } else {
      // Sincronizar la posición esperada con la real para evitar deriva
      expectedScrollY = window.scrollY;
    }
  }

  function initListeners() {
    btn.addEventListener("click", toggle);
    speedSlider.addEventListener("input", (e) => {
      state.speed = parseFloat(e.target.value);
      speedLabel.textContent = state.speed.toFixed(1);
      saveState();
    });
    window.addEventListener("scroll", onUserScroll, { passive: true });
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
