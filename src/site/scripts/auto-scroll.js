(function () {
  "use strict";

  // Solo activar en páginas de canciones (cantos)
  if (!window.location.pathname.includes("/cancionero/cantos/")) return;

  const STORAGE_KEY = "cancionero-autoscroll";
  const DEFAULT_SPEED = 1; // px por frame
  const MIN_SPEED = 0.5;
  const MAX_SPEED = 5;

  // Leer preferencia guardada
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

  // Elementos del DOM
  let container, btn, speedSlider, speedLabel;
  let rafId = null;
  let lastScrollY = window.scrollY;
  let isUserScrolling = false;
  let userScrollTimer = null;

  // Crear UI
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

    // Insertar después del header-meta o al inicio del main
    const headerMeta = document.querySelector(".header-meta");
    const main = document.querySelector("main.content");
    if (headerMeta && main) {
      headerMeta.parentNode.insertBefore(container, headerMeta.nextSibling);
    } else if (main) {
      main.insertBefore(container, main.firstChild);
    }
  }

  // Actualizar texto del botón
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

  // Guardar estado
  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  // Iniciar auto-scroll
  function start() {
    if (state.enabled) return;
    state.enabled = true;
    updateBtn();
    saveState();
    scrollLoop();
  }

  // Detener auto-scroll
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

  // Toggle
  function toggle() {
    if (state.enabled) stop();
    else start();
  }

  // Bucle de scroll
  function scrollLoop() {
    if (!state.enabled) return;

    // Solo scroll si el usuario no está haciendo scroll manual
    if (!isUserScrolling) {
      window.scrollBy(0, state.speed);
    }

    rafId = requestAnimationFrame(scrollLoop);
  }

  // Detectar scroll manual del usuario
  function onUserScroll() {
    isUserScrolling = true;
    if (userScrollTimer) clearTimeout(userScrollTimer);
    userScrollTimer = setTimeout(() => {
      isUserScrolling = false;
    }, 300);

    // Si está activado y el usuario hace scroll, detener el auto-scroll
    if (state.enabled) {
      stop();
    }
  }

  // Event listeners
  function initListeners() {
    btn.addEventListener("click", toggle);
    speedSlider.addEventListener("input", (e) => {
      state.speed = parseFloat(e.target.value);
      speedLabel.textContent = state.speed.toFixed(1);
      saveState();
    });
    window.addEventListener("scroll", onUserScroll, { passive: true });
  }

  // Inicializar
  function init() {
    createUI();
    initListeners();
    updateBtn();

    // Si estaba activado antes, iniciar
    if (state.enabled) {
      start();
    }
  }

  // Esperar a que el DOM esté listo
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
