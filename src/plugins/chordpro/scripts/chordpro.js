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
    toolbar.appendChild(
      makeButton(
        "data-chordpro-print",
        "",
        "Imprimir PDF",
        "Imprimir sólo este bloque ChordPro en PDF",
        "chordpro-btn chordpro-btn--print",
      ),
    );

    return offsetLabel;
  }

  var printCleanup = null;

  function printBlock(block) {
    if (printCleanup) {
      printCleanup();
    }

    block.classList.add("chordpro--print-target");
    document.body.classList.add("chordpro-print-mode");

    function cleanup() {
      document.body.classList.remove("chordpro-print-mode");
      block.classList.remove("chordpro--print-target");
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
