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
  var PAGE_STYLE_ID = "chordpro-print-page-style";

  function cssString(value) {
    return (
      '"' +
      String(value)
        .replace(/\\/g, "\\\\")
        .replace(/"/g, '\\"')
        .replace(/\r?\n/g, "\\a ") +
      '"'
    );
  }

  function preparePrintPageStyle(block) {
    var existing = document.getElementById(PAGE_STYLE_ID);
    if (existing) {
      existing.remove();
    }

    var printTitle = block.querySelector(".chordpro-print-title");
    var pageName =
      (printTitle && printTitle.textContent.trim()) ||
      document.title.trim();
    var siteUrl = window.location.origin;
    var date = new Date().toLocaleDateString("es-ES");

    var baseStyle =
      "font-family: Arial, Helvetica, sans-serif; font-size: 8.5pt; color: #444; vertical-align: middle;";

    var style = document.createElement("style");
    style.id = PAGE_STYLE_ID;
    style.textContent = [
      "@media print {",
      "  @page {",
      "    margin: 14mm 14mm 20mm;",
      "    @bottom-left { content: " + cssString(pageName) + "; " + baseStyle + " }",
      "    @bottom-center { content: " + cssString(siteUrl) + "; " + baseStyle + " }",
      "    @bottom-right { content: " + cssString(date) + "; " + baseStyle + " }",
      "  }",
      "}",
    ].join("\n");
    document.head.appendChild(style);
  }

  function printBlock(block) {
    if (printCleanup) {
      printCleanup();
    }

    preparePrintPageStyle(block);
    block.classList.add("chordpro--print-target");
    document.body.classList.add("chordpro-print-mode");

    function cleanup() {
      document.body.classList.remove("chordpro-print-mode");
      block.classList.remove("chordpro--print-target");
      var pageStyle = document.getElementById(PAGE_STYLE_ID);
      if (pageStyle) {
        pageStyle.remove();
      }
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
        printBlock(block);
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
