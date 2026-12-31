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

  let container, panel, btn, speedSlider, closeBtn;
  let menuMount = null;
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

  function createMenuButton(mount) {
    menuMount = mount;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chordpro-menu-item";
    button.setAttribute("data-autoscroll-open", "");
    button.title = "Mostrar controles de desplazamiento";
    button.innerHTML =
      '<svg class="chordpro-menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12l7 7 7-7"/></svg>' +
      "<span>Desplazamiento</span>";
    button.addEventListener("click", showControl);
    mount.appendChild(button);
  }

  function createFloatingControl() {
    container = document.createElement("div");
    container.className = "autoscroll-control";
    container.hidden = true;

    panel = document.createElement("div");
    panel.className = "autoscroll-panel";
    panel.setAttribute("role", "group");
    panel.setAttribute("aria-label", "Control de desplazamiento");

    createControls();

    closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "autoscroll-close";
    closeBtn.setAttribute("aria-label", "Cerrar control de desplazamiento");
    closeBtn.title = "Cerrar control de desplazamiento";
    closeBtn.innerHTML = "&times;";
    closeBtn.addEventListener("click", hideControl);

    panel.appendChild(btn);
    panel.appendChild(speedSlider);
    panel.appendChild(closeBtn);
    container.appendChild(panel);
    document.body.appendChild(container);
  }

  function createUI() {
    const mount = document.querySelector("[data-chordpro-autoscroll]");
    createFloatingControl();
    if (mount) {
      createMenuButton(mount);
      container.hidden = true;
    } else {
      container.hidden = false;
    }
  }

  function showControl() {
    container.hidden = false;
  }

  function hideControl() {
    stop();
    container.hidden = true;
  }

  function updateBtn() {
    if (state.enabled) {
      btn.setAttribute("aria-pressed", "true");
      btn.classList.add("active");
      btn.setAttribute("aria-label", "Pausar desplazamiento");
      btn.title = "Pausar desplazamiento";
      btn.querySelector(".autoscroll-icon").textContent = "⏸";
    } else {
      btn.setAttribute("aria-pressed", "false");
      btn.classList.remove("active");
      btn.setAttribute("aria-label", "Iniciar desplazamiento");
      btn.title = "Iniciar desplazamiento";
      btn.querySelector(".autoscroll-icon").textContent = "▶";
    }
    if (menuMount) {
      const wrap = menuMount.closest(".chordpro-menu-wrap");
      const toggle = wrap ? wrap.querySelector(".chordpro-menu-toggle") : null;
      if (toggle) {
        toggle.classList.toggle("is-playing", state.enabled);
      }
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function start() {
    if (rafId !== null) return;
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
    const atBottom =
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 10;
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
    window.scrollTo({ top: currentScrollY, left: 0, behavior: "instant" });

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
      showControl();
      start();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
