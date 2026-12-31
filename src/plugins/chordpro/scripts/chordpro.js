(function () {
  "use strict";

  var chordSheet = window.ChordSheetJS;
  var chordLayout = window.ChordProLayout;
  var menuSequence = 0;
  var NOTE_NAMES = {
    C: "Do",
    D: "Re",
    E: "Mi",
    F: "Fa",
    G: "Sol",
    A: "La",
    B: "Si",
  };
  var NOTATION_STORAGE_KEY = "cancionero-chordpro-notation";

  function translateChordPart(part) {
    var match = /^([A-G])([#b♭♯]?)(.*)$/.exec(part);
    if (!match) {
      return part;
    }
    return NOTE_NAMES[match[1]] + match[2] + match[3];
  }

  function translateChordName(chord) {
    return String(chord)
      .split("/")
      .map(translateChordPart)
      .join("/");
  }

  function applyChordNotation(output, notation) {
    if (notation !== "spanish") {
      return;
    }
    output.querySelectorAll(".chord").forEach(function (chord) {
      var text = chord.textContent.trim();
      if (text) {
        chord.textContent = translateChordName(text);
      }
    });
  }

  function loadChordNotation() {
    try {
      return window.localStorage.getItem(NOTATION_STORAGE_KEY) === "spanish"
        ? "spanish"
        : "american";
    } catch (error) {
      return "american";
    }
  }

  function saveChordNotation(notation) {
    try {
      window.localStorage.setItem(NOTATION_STORAGE_KEY, notation);
    } catch (error) {
      // ignore
    }
  }

  function updateNotationButton(button, notation) {
    if (!button) {
      return;
    }
    var isSpanish = notation === "spanish";
    var label = button.querySelector("[data-chordpro-notation-label]");
    if (label) {
      label.textContent = isSpanish
        ? "Acordes: Español"
        : "Acordes: Americano";
    }
    var action = isSpanish
      ? "Cambiar a nomenclatura americana (C, D, E…)"
      : "Cambiar a nomenclatura española (Do, Re, Mi…)";
    button.title = action;
    button.setAttribute(
      "aria-label",
      (isSpanish ? "Acordes: Español" : "Acordes: Americano") +
        ". " +
        action,
    );
  }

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

  function formatSource(source, offset) {
    var song = new chordSheet.ChordProParser().parse(source);
    if (offset !== 0) {
      song = song.transpose(offset);
    }
    return new chordSheet.HtmlDivFormatter().format(song);
  }

  function render(source, offset) {
    return chordLayout.buildSections(source)
      .map(function (section) {
        var classes = [
          "chordpro-section",
          "chordpro-section--" + section.layout,
        ];
        if (section.preamble) {
          classes.push("chordpro-preamble");
        }
        return (
          '<div class="' +
          classes.join(" ") +
          '" data-chordpro-layout="' +
          section.layout +
          '">' +
          formatSource(section.source, offset) +
          "</div>"
        );
      })
      .join("");
  }

  function pruneEmptySections(output) {
    output.querySelectorAll(".chordpro-section").forEach(function (section) {
      section.querySelectorAll(".paragraph").forEach(function (paragraph) {
        if (!paragraph.children.length && !paragraph.textContent.trim()) {
          paragraph.remove();
        }
      });
      var sheet = section.querySelector(".chord-sheet");
      if (!sheet || sheet.children.length === 0) {
        section.remove();
      }
    });
  }

  function markCommentRows(output) {
    output.querySelectorAll(".row").forEach(function (row) {
      var comment = row.querySelector(".comment");
      if (!comment) {
        return;
      }
      var chords = row.querySelectorAll(".chord");
      var hasChord = Array.prototype.some.call(chords, function (chord) {
        return chord.textContent.trim() !== "";
      });
      var lyrics = row.querySelectorAll(".lyrics");
      var hasLyrics = Array.prototype.some.call(lyrics, function (lyric) {
        return lyric.textContent.trim() !== "";
      });
      var commentOnly = !hasChord && !hasLyrics;
      row.classList.toggle("chordpro-row--comment-only", commentOnly);
      row.classList.toggle(
        "chordpro-row--capo",
        commentOnly && /^Capo\s*:/i.test(comment.textContent.trim()),
      );
    });

    output.querySelectorAll(".paragraph").forEach(function (paragraph) {
      var rows = Array.prototype.slice.call(paragraph.children).filter(
        function (child) {
          return child.classList && child.classList.contains("row");
        },
      );
      if (rows.length === 0) {
        return;
      }
      var allComments = rows.every(function (row) {
        return row.classList.contains("chordpro-row--comment-only");
      });
      var allCapo = rows.every(function (row) {
        return row.classList.contains("chordpro-row--capo");
      });
      var hasCapo = rows.some(function (row) {
        return row.classList.contains("chordpro-row--capo");
      });
      paragraph.classList.toggle(
        "chordpro-paragraph--comments-only",
        allComments,
      );
      paragraph.classList.toggle("chordpro-paragraph--capo-only", allCapo);
      paragraph.classList.toggle("chordpro-paragraph--has-capo", hasCapo);
    });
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

    var menuId = "chordpro-menu-" + (++menuSequence);
    var menuWrap = document.createElement("div");
    menuWrap.className = "chordpro-menu-wrap";

    var menuButton = document.createElement("button");
    menuButton.type = "button";
    menuButton.className = "chordpro-btn chordpro-menu-toggle";
    menuButton.title = "Opciones";
    menuButton.setAttribute("aria-label", "Abrir menú de opciones");
    menuButton.setAttribute("aria-haspopup", "true");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-controls", menuId);
    menuButton.setAttribute("data-chordpro-menu-toggle", "");
    menuButton.innerHTML =
      '<svg class="chordpro-menu-toggle-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';

    var menu = document.createElement("div");
    menu.id = menuId;
    menu.className = "chordpro-menu";
    menu.hidden = true;

    var autoscrollMount = document.createElement("div");
    autoscrollMount.className = "chordpro-menu-autoscroll";
    autoscrollMount.setAttribute("data-chordpro-autoscroll", "");
    menu.appendChild(autoscrollMount);

    var separator = document.createElement("div");
    separator.className = "chordpro-menu-separator";
    separator.setAttribute("role", "separator");

    var notationButton = document.createElement("button");
    notationButton.type = "button";
    notationButton.className =
      "chordpro-menu-item chordpro-menu-item--notation";
    notationButton.setAttribute("data-chordpro-notation-toggle", "");
    notationButton.innerHTML =
      '<svg class="chordpro-menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg><span data-chordpro-notation-label>Acordes: Americano</span>';
    updateNotationButton(notationButton, "american");
    menu.appendChild(notationButton);
    menu.appendChild(separator);

    var exportSection = document.createElement("div");
    exportSection.className = "chordpro-menu-section";
    exportSection.setAttribute("role", "group");

    var exportLabel = document.createElement("div");
    exportLabel.className = "chordpro-menu-section-label";
    exportLabel.id = menuId + "-export";
    exportLabel.textContent = "Exportar";
    exportSection.setAttribute("aria-labelledby", exportLabel.id);

    var exportActions = document.createElement("div");
    exportActions.className = "chordpro-menu-actions";

    var downloadButton = document.createElement("button");
    downloadButton.type = "button";
    downloadButton.className = "chordpro-menu-action";
    downloadButton.title = "Descargar fuente ChordPro original (.cho)";
    downloadButton.setAttribute(
      "aria-label",
      "Descargar fuente ChordPro original (.cho)",
    );
    downloadButton.setAttribute("data-chordpro-download", "");
    downloadButton.innerHTML =
      '<svg class="chordpro-menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="m10 13-2 2 2 2"/><path d="m14 17 2-2-2-2"/></svg><span>ChordPro</span>';

    var printButton = document.createElement("button");
    printButton.type = "button";
    printButton.className = "chordpro-menu-action";
    printButton.title = "Imprimir sólo este bloque ChordPro en PDF";
    printButton.setAttribute(
      "aria-label",
      "Imprimir sólo este bloque ChordPro en PDF",
    );
    printButton.setAttribute("data-chordpro-print", "");
    printButton.innerHTML =
      '<svg class="chordpro-menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/></svg><span>PDF</span>';

    exportActions.appendChild(downloadButton);
    exportActions.appendChild(printButton);
    exportSection.appendChild(exportLabel);
    exportSection.appendChild(exportActions);
    menu.appendChild(exportSection);

    menuWrap.appendChild(menuButton);
    menuWrap.appendChild(menu);
    toolbar.appendChild(menuWrap);

    return offsetLabel;
  }

  var printCleanup = null;
  var PRINT_SETTINGS_KEY = "cancionero-chordpro-print";
  var DEFAULT_PRINT_SETTINGS = {
    fontSize: 12,
    columns: 1,
    showTitle: true,
    showAuthor: true,
    showCapo: true,
    showComments: true,
  };
  var PRINT_VISIBILITY_KEYS = [
    "showTitle",
    "showAuthor",
    "showCapo",
    "showComments",
  ];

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
      showTitle: DEFAULT_PRINT_SETTINGS.showTitle,
      showAuthor: DEFAULT_PRINT_SETTINGS.showAuthor,
      showCapo: DEFAULT_PRINT_SETTINGS.showCapo,
      showComments: DEFAULT_PRINT_SETTINGS.showComments,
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
        PRINT_VISIBILITY_KEYS.forEach(function (key) {
          if (typeof saved[key] === "boolean") {
            settings[key] = saved[key];
          }
        });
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
  var measureRoot = null;
  var previewFrame = null;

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
      '<fieldset class="chordpro-print-field chordpro-print-fieldset">',
      '<legend>Mostrar</legend>',
      '<div class="chordpro-print-checks">',
      '<label class="chordpro-print-check"><input type="checkbox" name="showTitle"> Título</label>',
      '<label class="chordpro-print-check"><input type="checkbox" name="showAuthor"> Autor</label>',
      '<label class="chordpro-print-check"><input type="checkbox" name="showCapo"> Capo</label>',
      '<label class="chordpro-print-check"><input type="checkbox" name="showComments"> Comentarios</label>',
      '</div>',
      '</fieldset>',
      '<div class="chordpro-print-actions"><button type="button" class="chordpro-btn chordpro-print-cancel">Cancelar</button><button type="submit" class="chordpro-btn chordpro-print-submit">Imprimir PDF</button></div>',
      "</form>",
      '<aside class="chordpro-print-preview">',
      "<h3>Vista previa</h3>",
      '<div class="chordpro-print-preview-viewport"><div class="chordpro-print-preview-pages"></div></div>',
      "</aside>",
      "</div>",
    ].join("");

    var form = printDialog.querySelector("form");
    var fontSizeInput = form.elements.fontSize;
    var columnsSelect = form.elements.columns;

    fontSizeInput.addEventListener("input", updatePrintPreview);
    columnsSelect.addEventListener("change", updatePrintPreview);
    PRINT_VISIBILITY_KEYS.forEach(function (key) {
      form.elements[key].addEventListener("change", updatePrintPreview);
    });

    printDialog
      .querySelector(".chordpro-print-cancel")
      .addEventListener("click", function () {
        printDialog.close();
      });

    printDialog.addEventListener("close", function () {
      activePrintBlock = null;
      cancelPreviewFrame();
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
      PRINT_VISIBILITY_KEYS.forEach(function (key) {
        printSettings[key] = Boolean(form.elements[key].checked);
      });
      savePrintSettings();
      printDialog.close();
      if (block) {
        printBlock(block);
      }
    });

    document.body.appendChild(printDialog);
    window.addEventListener("resize", function () {
      if (
        printDialog &&
        printDialog.hasAttribute("open") &&
        activePrintBlock
      ) {
        schedulePrintPreviewRender();
      }
    });
    return printDialog;
  }

  function getMeasureRoot() {
    if (!measureRoot) {
      measureRoot = document.createElement("div");
      measureRoot.className = "chordpro-print-measure";
      document.body.appendChild(measureRoot);
    }
    return measureRoot;
  }

  function cancelPreviewFrame() {
    if (previewFrame !== null) {
      window.cancelAnimationFrame(previewFrame);
      previewFrame = null;
    }
  }

  function schedulePrintPreviewRender() {
    if (previewFrame !== null) {
      return;
    }
    previewFrame = window.requestAnimationFrame(function () {
      previewFrame = null;
      renderPrintPreview();
    });
  }

  function updatePrintPreview() {
    if (!printDialog) {
      return;
    }
    var form = printDialog.querySelector("form");
    var output = form.querySelector("output");
    output.textContent = form.elements.fontSize.value + " pt";
    schedulePrintPreviewRender();
  }

  function splittableNodes(nodeList) {
    return Array.prototype.slice.call(nodeList).filter(function (node) {
      return (
        node.nodeType === 1 ||
        (node.nodeType === 3 && node.textContent.trim() !== "")
      );
    });
  }

  function cloneParagraph(paragraph, nodes) {
    var clone = paragraph.cloneNode(false);
    nodes.forEach(function (node) {
      clone.appendChild(node.cloneNode(true));
    });
    return clone;
  }

  function renderPrintPreview() {
    if (!printDialog || !activePrintBlock) {
      return;
    }

    var form = printDialog.querySelector("form");
    var fontSize = normalizeInt(
      Number(form.elements.fontSize.value),
      8,
      18,
      DEFAULT_PRINT_SETTINGS.fontSize,
    );
    var columns = normalizeInt(
      Number(form.elements.columns.value),
      1,
      3,
      DEFAULT_PRINT_SETTINGS.columns,
    );
    var visibility = {
      title: Boolean(form.elements.showTitle.checked),
      author: Boolean(form.elements.showAuthor.checked),
      capo: Boolean(form.elements.showCapo.checked),
      comments: Boolean(form.elements.showComments.checked),
    };
    var previewPages = printDialog.querySelector(
      ".chordpro-print-preview-pages",
    );
    if (!previewPages) {
      return;
    }

    var source = activePrintBlock.cloneNode(true);
    source.removeAttribute("data-chordpro");
    var toolbar = source.querySelector(".chordpro-toolbar");
    if (toolbar) {
      toolbar.remove();
    }
    var header = source.querySelector(".chordpro-print-header");
    if (header) {
      if (!visibility.title) {
        header
          .querySelectorAll(".chordpro-print-title")
          .forEach(function (node) {
            node.remove();
          });
      }
      if (!visibility.author) {
        header
          .querySelectorAll(".chordpro-print-author")
          .forEach(function (node) {
            node.remove();
          });
      }
      if (
        !header.querySelector(
          ".chordpro-print-title, .chordpro-print-author",
        )
      ) {
        header.remove();
        header = null;
      }
    }

    if (!visibility.capo) {
      source.querySelectorAll(".chordpro-row--capo").forEach(function (row) {
        row.remove();
      });
    }
    if (!visibility.comments) {
      source
        .querySelectorAll(".paragraph.comment")
        .forEach(function (paragraph) {
          paragraph.remove();
        });
      source.querySelectorAll(".comment").forEach(function (comment) {
        var row = comment.closest(".row");
        if (row && row.classList.contains("chordpro-row--capo")) {
          return;
        }
        if (row && !row.querySelector(".chord, .lyrics")) {
          row.remove();
          return;
        }
        comment.remove();
      });
    }
    source.querySelectorAll(".paragraph").forEach(function (paragraph) {
      if (
        !paragraph.textContent.trim() &&
        !paragraph.querySelector(".chord")
      ) {
        paragraph.remove();
      }
    });

    var sectionNodes = Array.prototype.slice.call(
      source.querySelectorAll(".chordpro-output .chordpro-section"),
    );
    var sections = sectionNodes
      .map(function (section) {
        return {
          layout: section.classList.contains("chordpro-section--fullwidth")
            ? "fullwidth"
            : "columns",
          paragraphs: Array.prototype.slice.call(
            section.querySelectorAll(".chord-sheet > .paragraph"),
          ),
        };
      })
      .filter(function (section) {
        return section.paragraphs.length > 0;
      });

    if (sections.length === 0) {
      var fallback = source.querySelector(".chordpro-output");
      if (fallback) {
        sections.push({ layout: "fullwidth", paragraphs: [fallback] });
      }
    }

    var measure = getMeasureRoot();
    measure.innerHTML = [
      '<div class="chordpro-print-preview-paper">',
      '<div class="chordpro-print-preview-content"></div>',
      "</div>",
    ].join("");
    var measurePage = measure.querySelector(".chordpro-print-preview-paper");
    var measureContent = measure.querySelector(
      ".chordpro-print-preview-content",
    );
    measureContent.style.setProperty(
      "--chordpro-print-font-size",
      fontSize + "pt",
    );
    measureContent.style.setProperty(
      "--chordpro-print-columns",
      String(columns),
    );

    var pageRect = measurePage.getBoundingClientRect();
    var pageStyle = window.getComputedStyle(measurePage);
    var innerWidth =
      pageRect.width -
      (parseFloat(pageStyle.paddingLeft) || 0) -
      (parseFloat(pageStyle.paddingRight) || 0);
    var innerHeight =
      pageRect.height -
      (parseFloat(pageStyle.paddingTop) || 0) -
      (parseFloat(pageStyle.paddingBottom) || 0);
    var fontSizePx =
      parseFloat(window.getComputedStyle(measureContent).fontSize) || 16;
    var columnGap = fontSizePx * 2;
    var columnWidth = (innerWidth - columnGap * (columns - 1)) / columns;

    measureContent.style.width = innerWidth + "px";
    var headerHeight = 0;
    if (header) {
      var headerCopy = header.cloneNode(true);
      measureContent.appendChild(headerCopy);
      var headerStyle = window.getComputedStyle(headerCopy);
      headerHeight =
        headerCopy.getBoundingClientRect().height +
        (parseFloat(headerStyle.marginTop) || 0) +
        (parseFloat(headerStyle.marginBottom) || 0);
      measureContent.removeChild(headerCopy);
    }

    measureContent.innerHTML =
      '<div class="chordpro-output"><div class="chord-sheet"></div></div>';
    var measureSheet = measureContent.querySelector(".chord-sheet");
    var sentinel = document.createElement("div");
    sentinel.className = "chordpro-print-measure-sentinel";

    function measureNodeAt(node, width) {
      measureContent.style.width = width + "px";
      measureSheet.innerHTML = "";
      measureSheet.appendChild(node);
      measureSheet.appendChild(sentinel);
      var rect = node.getBoundingClientRect();
      var style = window.getComputedStyle(node);
      return (
        rect.height +
        (parseFloat(style.marginTop) || 0) +
        (parseFloat(style.marginBottom) || 0)
      );
    }

    function fitsCount(paragraph, nodes, count, capacity, width) {
      var chunk = cloneParagraph(paragraph, nodes.slice(0, count));
      return measureNodeAt(chunk, width) <= capacity + 0.5;
    }

    function findFitCount(paragraph, nodes, capacity, width) {
      if (!fitsCount(paragraph, nodes, 1, capacity, width)) {
        return 0;
      }
      var low = 1;
      var high = nodes.length;
      while (low < high) {
        var mid = Math.ceil((low + high) / 2);
        if (fitsCount(paragraph, nodes, mid, capacity, width)) {
          low = mid;
        } else {
          high = mid - 1;
        }
      }
      return low;
    }

    var pages = [{ bands: [] }];
    var usedHeight = headerHeight;

    function currentPage() {
      return pages[pages.length - 1];
    }

    function newPage() {
      pages.push({ bands: [] });
      usedHeight = 0;
    }

    function pageRemainingHeight() {
      return innerHeight - usedHeight;
    }

    function addBand(band, height) {
      currentPage().bands.push(band);
      usedHeight += height;
    }

    function makeFullBand(paragraph) {
      var band = document.createElement("div");
      band.className =
        "chordpro-print-preview-band chordpro-print-preview-band--full";
      var sheet = document.createElement("div");
      sheet.className = "chord-sheet chordpro-print-preview-full";
      sheet.appendChild(paragraph);
      band.appendChild(sheet);
      return band;
    }

    function makeColumnsBand(columnEntries) {
      var band = document.createElement("div");
      band.className =
        "chordpro-print-preview-band chordpro-print-preview-band--columns";
      var grid = document.createElement("div");
      grid.className = "chord-sheet chordpro-print-preview-columns";
      grid.style.gridTemplateColumns =
        "repeat(" + columns + ", minmax(0, 1fr))";
      columnEntries.forEach(function (entries) {
        var column = document.createElement("div");
        column.className = "chordpro-print-preview-column";
        entries.forEach(function (entry) {
          column.appendChild(entry.node);
        });
        grid.appendChild(column);
      });
      band.appendChild(grid);
      return band;
    }

    function placeFullParagraph(paragraph) {
      var fullClone = paragraph.cloneNode(true);
      var fullHeight = measureNodeAt(fullClone, innerWidth);
      if (fullHeight <= pageRemainingHeight() + 0.5) {
        addBand(makeFullBand(fullClone), fullHeight);
        return;
      }
      if (usedHeight > 0.5) {
        newPage();
        placeFullParagraph(paragraph);
        return;
      }

      var nodes = splittableNodes(paragraph.childNodes);
      if (nodes.length <= 1) {
        addBand(makeFullBand(fullClone), fullHeight);
        return;
      }

      var remainingNodes = nodes;
      while (remainingNodes.length > 0) {
        var capacity = pageRemainingHeight();
        var fitCount = findFitCount(
          paragraph,
          remainingNodes,
          capacity,
          innerWidth,
        );
        if (fitCount === 0) {
          if (usedHeight > 0.5) {
            newPage();
            continue;
          }
          var firstChunk = cloneParagraph(paragraph, [remainingNodes[0]]);
          var firstHeight = measureNodeAt(firstChunk, innerWidth);
          addBand(makeFullBand(firstChunk), firstHeight);
          remainingNodes = remainingNodes.slice(1);
          if (remainingNodes.length > 0) {
            newPage();
          }
          continue;
        }
        var chunk = cloneParagraph(
          paragraph,
          remainingNodes.slice(0, fitCount),
        );
        var chunkHeight = measureNodeAt(chunk, innerWidth);
        addBand(makeFullBand(chunk), chunkHeight);
        remainingNodes = remainingNodes.slice(fitCount);
        if (remainingNodes.length > 0) {
          newPage();
        }
      }
    }

    function layoutColumnsSection(paragraphs, firstCapacity) {
      var fragments = [];

      function startFragment(capacity) {
        var columnList = [];
        for (var c = 0; c < columns; c++) {
          columnList.push([]);
        }
        var fragment = {
          capacity: capacity,
          columns: columnList,
          columnIndex: 0,
          used: 0,
        };
        fragments.push(fragment);
        return fragment;
      }

      function currentFragment() {
        return fragments[fragments.length - 1];
      }

      function currentColumn() {
        var fragment = currentFragment();
        return fragment.columns[fragment.columnIndex];
      }

      function remainingHeight() {
        var fragment = currentFragment();
        return fragment.capacity - fragment.used;
      }

      function nextColumn() {
        var fragment = currentFragment();
        fragment.columnIndex += 1;
        fragment.used = 0;
        if (fragment.columnIndex >= columns) {
          startFragment(innerHeight);
        }
      }

      function placeEntry(node, height) {
        var fragment = currentFragment();
        fragment.columns[fragment.columnIndex].push({
          node: node,
          height: height,
        });
        fragment.used += height;
      }

      function placeParagraph(paragraph) {
        var fullClone = paragraph.cloneNode(true);
        var fullHeight = measureNodeAt(fullClone, columnWidth);
        if (fullHeight <= remainingHeight() + 0.5) {
          placeEntry(fullClone, fullHeight);
          return;
        }
        if (currentColumn().length > 0) {
          nextColumn();
          placeParagraph(paragraph);
          return;
        }

        var nodes = splittableNodes(paragraph.childNodes);
        if (nodes.length <= 1) {
          placeEntry(fullClone, fullHeight);
          return;
        }

        var remainingNodes = nodes;
        while (remainingNodes.length > 0) {
          var capacity = remainingHeight();
          var fitCount = findFitCount(
            paragraph,
            remainingNodes,
            capacity,
            columnWidth,
          );
          if (fitCount === 0) {
            if (currentColumn().length > 0) {
              nextColumn();
              continue;
            }
            var firstChunk = cloneParagraph(paragraph, [remainingNodes[0]]);
            var firstHeight = measureNodeAt(firstChunk, columnWidth);
            placeEntry(firstChunk, firstHeight);
            remainingNodes = remainingNodes.slice(1);
            if (remainingNodes.length > 0) {
              nextColumn();
            }
            continue;
          }
          var chunk = cloneParagraph(
            paragraph,
            remainingNodes.slice(0, fitCount),
          );
          var chunkHeight = measureNodeAt(chunk, columnWidth);
          placeEntry(chunk, chunkHeight);
          remainingNodes = remainingNodes.slice(fitCount);
          if (remainingNodes.length > 0) {
            nextColumn();
          }
        }
      }

      startFragment(firstCapacity);
      paragraphs.forEach(placeParagraph);

      var last = currentFragment();
      var entries = [];
      last.columns.forEach(function (column) {
        column.forEach(function (entry) {
          entries.push(entry);
        });
      });
      if (entries.length > 1) {
        var available = last.capacity;
        var prefix = [0];
        entries.forEach(function (entry) {
          prefix.push(prefix[prefix.length - 1] + entry.height);
        });
        var parts = Math.min(columns, entries.length);
        var best = null;

        function consider(cuts, maxHeight) {
          var bounds = [0].concat(cuts, [entries.length]);
          for (var i = 0; i < bounds.length - 1; i++) {
            if (
              prefix[bounds[i + 1]] - prefix[bounds[i]] >
              available + 0.5
            ) {
              return;
            }
          }
          if (!best || maxHeight < best.maxHeight) {
            best = { cuts: cuts.slice(), maxHeight: maxHeight };
          }
        }

        function search(start, remaining, cuts, maxHeight) {
          if (remaining === 1) {
            var lastHeight = prefix[entries.length] - prefix[start];
            consider(cuts, Math.max(maxHeight, lastHeight));
            return;
          }
          var maxCut = entries.length - (remaining - 1);
          for (var cut = start + 1; cut <= maxCut; cut++) {
            var height = prefix[cut] - prefix[start];
            if (height > available + 0.5) {
              break;
            }
            cuts.push(cut);
            search(cut, remaining - 1, cuts, Math.max(maxHeight, height));
            cuts.pop();
          }
        }

        search(0, parts, [], 0);
        if (best) {
          last.columns = [];
          for (var c = 0; c < columns; c++) {
            last.columns.push([]);
          }
          var bounds = [0].concat(best.cuts, [entries.length]);
          for (var p = 0; p < bounds.length - 1; p++) {
            for (var index = bounds[p]; index < bounds[p + 1]; index++) {
              last.columns[p].push(entries[index]);
            }
          }
        }
      }

      return fragments.map(function (fragment) {
        var height = 0;
        fragment.columns.forEach(function (column) {
          var sum = 0;
          column.forEach(function (entry) {
            sum += entry.height;
          });
          if (sum > height) {
            height = sum;
          }
        });
        return { columns: fragment.columns, height: height };
      });
    }

    function placeColumnsSection(paragraphs) {
      if (paragraphs.length === 0) {
        return;
      }
      if (pageRemainingHeight() <= 0.5) {
        newPage();
      }
      var fragments = layoutColumnsSection(paragraphs, pageRemainingHeight());
      fragments.forEach(function (fragment, index) {
        if (index > 0) {
          newPage();
        }
        addBand(makeColumnsBand(fragment.columns), fragment.height);
      });
    }

    sections.forEach(function (section) {
      if (section.layout === "fullwidth") {
        section.paragraphs.forEach(placeFullParagraph);
      } else {
        placeColumnsSection(section.paragraphs);
      }
    });

    previewPages.innerHTML = "";
    var pageWrappers = [];
    pages.forEach(function (page, pageNumber) {
      var wrapper = document.createElement("div");
      wrapper.className = "chordpro-print-preview-page";

      var paper = document.createElement("div");
      paper.className = "chordpro-print-preview-paper";

      var content = document.createElement("div");
      content.className = "chordpro-print-preview-content";
      content.style.setProperty(
        "--chordpro-print-font-size",
        fontSize + "pt",
      );
      content.style.setProperty("--chordpro-print-columns", String(columns));
      if (pageNumber === 0 && header) {
        content.appendChild(header.cloneNode(true));
      }

      var output = document.createElement("div");
      output.className = "chordpro-output";
      page.bands.forEach(function (band) {
        output.appendChild(band);
      });
      if (output.children.length > 0) {
        content.appendChild(output);
      }

      paper.appendChild(content);
      wrapper.appendChild(paper);
      previewPages.appendChild(wrapper);
      pageWrappers.push(wrapper);
    });

    var viewport = printDialog.querySelector(
      ".chordpro-print-preview-viewport",
    );
    if (viewport) {
      var viewportStyle = window.getComputedStyle(viewport);
      var availableWidth =
        viewport.clientWidth -
        (parseFloat(viewportStyle.paddingLeft) || 0) -
        (parseFloat(viewportStyle.paddingRight) || 0);
      var scale =
        availableWidth > 0
          ? Math.min(1, availableWidth / pageRect.width)
          : 1;
      if (!(scale > 0) || !Number.isFinite(scale)) {
        scale = 1;
      }
      previewPages.style.setProperty(
        "--chordpro-preview-scale",
        String(scale),
      );
      pageWrappers.forEach(function (wrapper) {
        wrapper.style.width = pageRect.width * scale + "px";
        wrapper.style.height = pageRect.height * scale + "px";
      });
    }

    measure.innerHTML = "";
  }

  function openPrintDialog(block) {
    var dialog = ensurePrintDialog();
    var form = dialog.querySelector("form");
    form.elements.fontSize.value = String(printSettings.fontSize);
    form.elements.columns.value = String(printSettings.columns);
    PRINT_VISIBILITY_KEYS.forEach(function (key) {
      form.elements[key].checked = Boolean(printSettings[key]);
    });
    form.querySelector("output").textContent = printSettings.fontSize + " pt";
    activePrintBlock = block;

    if (typeof dialog.showModal === "function") {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      dialog.setAttribute("open", "");
    }
    renderPrintPreview();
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
    block.classList.toggle("chordpro-hide-title", !printSettings.showTitle);
    block.classList.toggle("chordpro-hide-author", !printSettings.showAuthor);
    block.classList.toggle("chordpro-hide-capo", !printSettings.showCapo);
    block.classList.toggle(
      "chordpro-hide-comments",
      !printSettings.showComments,
    );
    document.body.classList.add("chordpro-print-mode");

    function cleanup() {
      document.body.classList.remove("chordpro-print-mode");
      block.classList.remove("chordpro--print-target");
      block.classList.remove(
        "chordpro-hide-title",
        "chordpro-hide-author",
        "chordpro-hide-capo",
        "chordpro-hide-comments",
      );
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

  function slugifyFilename(text) {
    return (
      String(text || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "cancion"
    );
  }

  function getSongTitle(block) {
    var title = block.querySelector(".chordpro-print-title");
    if (title && title.textContent.trim()) {
      return title.textContent.trim();
    }
    var heading = document.querySelector(".content h1");
    if (heading && heading.textContent.trim()) {
      return heading.textContent.trim();
    }
    return "cancion";
  }

  function downloadChordproSource(block) {
    var source = block.getAttribute("data-chordpro") || "";
    var filename = slugifyFilename(getSongTitle(block)) + ".cho";
    var blob = new Blob([source], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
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
    var notation = loadChordNotation();

    function paint() {
      try {
        output.innerHTML = render(source, offset);
        pruneEmptySections(output);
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
        markCommentRows(output);
        applyChordNotation(output, notation);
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

    var menu = toolbar.querySelector(".chordpro-menu");
    var menuButton = toolbar.querySelector(".chordpro-menu-toggle");
    var notationButton = toolbar.querySelector(
      "[data-chordpro-notation-toggle]",
    );
    updateNotationButton(notationButton, notation);

    function setMenuOpen(open) {
      if (!menu || !menuButton) {
        return;
      }
      menu.hidden = !open;
      menuButton.setAttribute("aria-expanded", open ? "true" : "false");
    }

    document.addEventListener("click", function (event) {
      if (menu && !menu.hidden && !toolbar.contains(event.target)) {
        setMenuOpen(false);
      }
    });
    document.addEventListener("keydown", function (event) {
      if (menu && !menu.hidden && event.key === "Escape") {
        setMenuOpen(false);
        if (menuButton) {
          menuButton.focus();
        }
      }
    });

    toolbar.addEventListener("click", function (event) {
      var button = event.target.closest("button");
      if (!button || !toolbar.contains(button)) {
        return;
      }

      if (button.hasAttribute("data-chordpro-menu-toggle")) {
        setMenuOpen(menu ? menu.hidden : false);
        return;
      }

      if (
        button.closest(".chordpro-menu") &&
        !button.hasAttribute("data-chordpro-notation-toggle")
      ) {
        setMenuOpen(false);
      }

      if (button.hasAttribute("data-chordpro-print")) {
        openPrintDialog(block);
        return;
      }

      if (button.hasAttribute("data-chordpro-download")) {
        downloadChordproSource(block);
        return;
      }

      if (button.hasAttribute("data-chordpro-notation-toggle")) {
        notation = notation === "spanish" ? "american" : "spanish";
        saveChordNotation(notation);
        updateNotationButton(notationButton, notation);
        paint();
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
      !chordSheet.HtmlDivFormatter ||
      !chordLayout ||
      !chordLayout.buildSections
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
