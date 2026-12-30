(function () {
  "use strict";

  var chordSheet = window.ChordSheetJS;

  function formatOffset(offset) {
    if (offset === 0) {
      return "0 semitonos";
    }
    var amount = Math.abs(offset);
    return (
      (offset > 0 ? "+" : "−") +
      amount +
      (amount === 1 ? " semitono" : " semitonos")
    );
  }

  function render(source, offset) {
    var song = new chordSheet.ChordProParser().parse(source);
    if (offset !== 0) {
      song = song.transpose(offset);
    }
    return new chordSheet.HtmlDivFormatter().format(song);
  }

  function makeButton(attribute, value, label, title, className) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = className || "chordpro-btn";
    button.textContent = label;
    button.title = title;
    button.setAttribute("aria-label", title);
    button.setAttribute(attribute, value);
    return button;
  }

  function buildToolbar(toolbar) {
    var offsetLabel = document.createElement("span");
    offsetLabel.className = "chordpro-offset";
    offsetLabel.setAttribute("data-chordpro-offset", "");
    offsetLabel.setAttribute("aria-live", "polite");
    offsetLabel.textContent = "0 semitonos";

    toolbar.appendChild(
      makeButton(
        "data-chordpro-step",
        "-1",
        "−",
        "Bajar medio tono",
      ),
    );
    toolbar.appendChild(
      makeButton(
        "data-chordpro-reset",
        "",
        "Original",
        "Volver al tono original",
        "chordpro-btn chordpro-btn--reset",
      ),
    );
    toolbar.appendChild(
      makeButton("data-chordpro-step", "1", "+", "Subir medio tono"),
    );
    toolbar.appendChild(offsetLabel);

    var printButton = document.createElement("button");
    printButton.type = "button";
    printButton.className = "chordpro-btn chordpro-btn--print";
    printButton.title = "Imprimir sólo este bloque ChordPro en PDF";
    printButton.setAttribute(
      "aria-label",
      "Imprimir sólo este bloque ChordPro en PDF",
    );
    printButton.setAttribute("data-chordpro-print", "");
    printButton.innerHTML =
      '<svg class="chordpro-btn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>';
    toolbar.appendChild(printButton);

    return offsetLabel;
  }

  var printCleanup = null;
  var PRINT_SETTINGS_KEY = "cancionero-chordpro-print";
  var DEFAULT_PRINT_SETTINGS = { fontSize: 12, columns: 1 };

  function normalizeInt(value, min, max, fallback) {
    if (!Number.isFinite(value)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, Math.round(value)));
  }

  function loadPrintSettings() {
    var settings = {
      fontSize: DEFAULT_PRINT_SETTINGS.fontSize,
      columns: DEFAULT_PRINT_SETTINGS.columns,
    };
    try {
      var saved = JSON.parse(localStorage.getItem(PRINT_SETTINGS_KEY) || "null");
      if (saved && typeof saved === "object") {
        settings.fontSize = normalizeInt(
          Number(saved.fontSize),
          8,
          18,
          settings.fontSize,
        );
        settings.columns = normalizeInt(
          Number(saved.columns),
          1,
          3,
          settings.columns,
        );
      }
    } catch (error) {
      // ignore
    }
    return settings;
  }

  function savePrintSettings() {
    try {
      localStorage.setItem(PRINT_SETTINGS_KEY, JSON.stringify(printSettings));
    } catch (error) {
      // ignore
    }
  }

  var printSettings = loadPrintSettings();
  var printDialog = null;
  var activePrintBlock = null;

  function ensurePrintDialog() {
    if (printDialog) {
      return printDialog;
    }

    printDialog = document.createElement("dialog");
    printDialog.className = "chordpro-print-dialog";
    printDialog.setAttribute("aria-labelledby", "chordpro-print-dialog-title");
    printDialog.innerHTML = [
      '<div class="chordpro-print-layout">',
      '<form method="dialog" class="chordpro-print-form">',
      '<h2 id="chordpro-print-dialog-title">Imprimir ChordPro en PDF</h2>',
      '<label class="chordpro-print-field"><span>Tamaño de letra</span><span class="chordpro-print-range"><input type="range" name="fontSize" min="8" max="18" step="1"><output></output></span></label>',
      '<label class="chordpro-print-field"><span>Columnas</span><select name="columns"><option value="1">1 columna</option><option value="2">2 columnas</option><option value="3">3 columnas</option></select></label>',
      '<div class="chordpro-print-actions"><button type="button" class="chordpro-btn chordpro-print-cancel">Cancelar</button><button type="submit" class="chordpro-btn chordpro-print-submit">Imprimir PDF</button></div>',
      "</form>",
      '<aside class="chordpro-print-preview">',
      "<h3>Vista previa</h3>",
      '<div class="chordpro-print-preview-viewport"><div class="chordpro-print-preview-paper"></div></div>',
      "</aside>",
      "</div>",
    ].join("");

    var form = printDialog.querySelector("form");
    var fontSizeInput = form.elements.fontSize;
    var columnsSelect = form.elements.columns;

    fontSizeInput.addEventListener("input", updatePrintPreview);
    columnsSelect.addEventListener("change", updatePrintPreview);

    printDialog
      .querySelector(".chordpro-print-cancel")
      .addEventListener("click", function () {
        printDialog.close();
      });

    printDialog.addEventListener("close", function () {
      activePrintBlock = null;
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var block = activePrintBlock;
      printSettings.fontSize = normalizeInt(
        Number(fontSizeInput.value),
        8,
        18,
        DEFAULT_PRINT_SETTINGS.fontSize,
      );
      printSettings.columns = normalizeInt(
        Number(form.elements.columns.value),
        1,
        3,
        DEFAULT_PRINT_SETTINGS.columns,
      );
      savePrintSettings();
      printDialog.close();
      if (block) {
        printBlock(block);
      }
    });

    document.body.appendChild(printDialog);
    return printDialog;
  }

  function updatePrintPreview() {
    if (!printDialog) {
      return;
    }
    var form = printDialog.querySelector("form");
    var fontSizeInput = form.elements.fontSize;
    var columnsSelect = form.elements.columns;
    var output = form.querySelector("output");
    output.textContent = fontSizeInput.value + " pt";

    var preview = printDialog.querySelector(
      ".chordpro-print-preview-content",
    );
    if (!preview) {
      return;
    }
    preview.style.setProperty(
      "--chordpro-print-font-size",
      fontSizeInput.value + "pt",
    );
    preview.style.setProperty(
      "--chordpro-print-columns",
      columnsSelect.value,
    );
  }

  function renderPrintPreview(block) {
    if (!printDialog || !block) {
      return;
    }
    var paper = printDialog.querySelector(".chordpro-print-preview-paper");
    if (!paper) {
      return;
    }
    var clone = block.cloneNode(true);
    clone.classList.add("chordpro-print-preview-content");
    clone.removeAttribute("data-chordpro");
    var toolbar = clone.querySelector(".chordpro-toolbar");
    if (toolbar) {
      toolbar.remove();
    }
    paper.innerHTML = "";
    paper.appendChild(clone);
  }

  function openPrintDialog(block) {
    var dialog = ensurePrintDialog();
    var form = dialog.querySelector("form");
    form.elements.fontSize.value = String(printSettings.fontSize);
    form.elements.columns.value = String(printSettings.columns);
    form.querySelector("output").textContent = printSettings.fontSize + " pt";
    activePrintBlock = block;
    renderPrintPreview(block);
    updatePrintPreview();

    if (typeof dialog.showModal === "function") {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      dialog.setAttribute("open", "");
    }
  }

  function printBlock(block) {
    if (printCleanup) {
      printCleanup();
    }

    block.style.setProperty(
      "--chordpro-print-font-size",
      printSettings.fontSize + "pt",
    );
    block.style.setProperty(
      "--chordpro-print-columns",
      String(printSettings.columns),
    );
    block.classList.add("chordpro--print-target");
    document.body.classList.add("chordpro-print-mode");

    function cleanup() {
      document.body.classList.remove("chordpro-print-mode");
      block.classList.remove("chordpro--print-target");
      block.style.removeProperty("--chordpro-print-font-size");
      block.style.removeProperty("--chordpro-print-columns");
      window.removeEventListener("afterprint", cleanup);
      if (printCleanup === cleanup) {
        printCleanup = null;
      }
    }

    printCleanup = cleanup;
    window.addEventListener("afterprint", cleanup);

    try {
      window.print();
    } catch (error) {
      cleanup();
    }
  }

  function initBlock(block) {
    if (block.dataset.chordproReady === "true") {
      return;
    }

    var output = block.querySelector("[data-chordpro-output]");
    var toolbar = block.querySelector("[data-chordpro-toolbar]");
    if (!output || !toolbar) {
      return;
    }

    var offsetLabel =
      block.querySelector("[data-chordpro-offset]") || buildToolbar(toolbar);

    var source = block.getAttribute("data-chordpro") || "";
    var offset = 0;

    function paint() {
      try {
        output.innerHTML = render(source, offset);
        output.querySelectorAll(".row").forEach(function (row) {
          var chords = row.querySelectorAll(".chord");
          var hasChord = Array.prototype.some.call(chords, function (chord) {
            return chord.textContent.trim() !== "";
          });
          var lyrics = row.querySelectorAll(".lyrics");
          var hasLyrics = Array.prototype.some.call(lyrics, function (lyric) {
            return lyric.textContent.trim() !== "";
          });
          row.classList.toggle("chordpro-row--no-chords", !hasChord);
          row.classList.toggle("chordpro-row--chords-only", hasChord && !hasLyrics);
        });
        block.dataset.chordproReady = "true";
        toolbar.hidden = false;
        if (offsetLabel) {
          offsetLabel.textContent = formatOffset(offset);
        }
      } catch (error) {
        if (offset !== 0) {
          offset = 0;
          paint();
          return;
        }
        toolbar.hidden = true;
      }
    }

    toolbar.addEventListener("click", function (event) {
      var button = event.target.closest("button");
      if (!button || !toolbar.contains(button)) {
        return;
      }

      if (button.hasAttribute("data-chordpro-print")) {
        openPrintDialog(block);
        return;
      }

      if (button.hasAttribute("data-chordpro-reset")) {
        offset = 0;
      } else {
        var step = Number(button.getAttribute("data-chordpro-step"));
        if (!Number.isFinite(step) || step === 0) {
          return;
        }
        offset += step;
      }

      paint();
    });

    paint();
  }

  function initAll() {
    if (
      !chordSheet ||
      !chordSheet.ChordProParser ||
      !chordSheet.HtmlDivFormatter
    ) {
      return;
    }

    document.querySelectorAll(".chordpro[data-chordpro]").forEach(initBlock);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
