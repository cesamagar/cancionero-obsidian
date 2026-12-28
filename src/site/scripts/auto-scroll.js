(function () {
  "use strict";

  // Solo activar en páginas de canciones (cantos)
  if (!window.location.pathname.includes("/cancionero/cantos/")) return;

  const STORAGE_KEY = "cancionero-autoscroll";
const DEFAULT_SPEED = 1; // px por frame
const MIN_SPEED = 0.5;
const MAX_SPEED = 5;
const AUTO_SCROLL_GRACE_MS = 200; // ventana de gracia para distinguir scroll automático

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
  let isUserScrolling = false;
  let userScrollTimer = null;
  let autoScrollUntil = 0; // timestamp hasta el cual ignorar scrolls automáticos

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

    // Insertar al final del body, como elemento fijo superpuesto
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

    // Detectar si llegamos al final de la página y detener
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 10;
    if (atBottom) {
      stop();
      return;
    }

    // Solo scroll si el usuario no está haciendo scroll manual
    // y no estamos en medio de un scroll automático (ventana de gracia)
    if (!isUserScrolling && Date.now() >= autoScrollUntil) {
      autoScrollUntil = Date.now() + AUTO_SCROLL_GRACE_MS;
      window.scrollBy(0, state.speed);
    }

    rafId = requestAnimationFrame(scrollLoop);
  }

  function onUserScroll() {
    // Si estamos dentro de la ventana de gracia del auto-scroll, ignorar
    if (Date.now() < autoScrollUntil) {
      return;
    }

    isUserScrolling = true;
    if (userScrollTimer) clearTimeout(userScrollTimer);
    userScrollTimer = setTimeout(() => {
      isUserScrolling = false;
    }, 300);

    if (state.enabled) {
      stop();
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
