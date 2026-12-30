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

  function isCommentOnlyRow(row) {
    if (!row || row.nodeType !== 1 || !row.classList.contains("row")) {
      return false;
    }
    if (!row.querySelector(".comment")) {
      return false;
    }
    return !row.querySelector(".chord, .lyrics, .column");
  }

  function splitLeadingComments(output) {
    var sheet = output.querySelector(".chord-sheet");
    if (!sheet) {
      return;
    }
    var preamble = null;

    function getPreamble() {
      if (!preamble) {
        preamble = document.createElement("div");
        preamble.className = "chordpro-preamble";
        output.insertBefore(preamble, sheet);
      }
      return preamble;
    }

    var paragraphs = Array.prototype.slice.call(sheet.children);
    for (var i = 0; i < paragraphs.length; i++) {
      var paragraph = paragraphs[i];
      if (!paragraph.classList.contains("paragraph")) {
        break;
      }
      if (paragraph.classList.contains("comment")) {
        getPreamble().appendChild(paragraph);
        continue;
      }
      var rows = Array.prototype.slice.call(paragraph.children).filter(
        function (child) {
          return child.classList && child.classList.contains("row");
        },
      );
      var leading = 0;
      while (leading < rows.length && isCommentOnlyRow(rows[leading])) {
        leading += 1;
      }
      if (leading === 0) {
        break;
      }
      if (leading === rows.length) {
        getPreamble().appendChild(paragraph);
        continue;
      }
      var commentParagraph = document.createElement("div");
      commentParagraph.className = "paragraph chordpro-preamble-comments";
      for (var j = 0; j < leading; j += 1) {
        commentParagraph.appendChild(rows[j]);
      }
      getPreamble().appendChild(commentParagraph);
      break;
    }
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
    var preamble = source.querySelector(".chordpro-preamble");
    var sheet = source.querySelector(".chordpro-output .chord-sheet");
    var paragraphs = sheet
      ? Array.prototype.slice.call(sheet.children)
      : [];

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

    var topHeight = 0;
    [header, preamble].forEach(function (node) {
      if (!node) {
        return;
      }
      var parent = measureContent;
      var holder = null;
      if (node === preamble) {
        holder = document.createElement("div");
        holder.className = "chordpro-output";
        measureContent.appendChild(holder);
        parent = holder;
      }
      var copy = node.cloneNode(true);
      parent.appendChild(copy);
      var style = window.getComputedStyle(copy);
      topHeight +=
        copy.getBoundingClientRect().height +
        (parseFloat(style.marginTop) || 0) +
        (parseFloat(style.marginBottom) || 0);
      parent.removeChild(copy);
      if (holder) {
        measureContent.removeChild(holder);
      }
    });

    measureContent.style.width = columnWidth + "px";
    measureContent.innerHTML =
      '<div class="chordpro-output"><div class="chord-sheet"></div></div>';
    var measureSheet = measureContent.querySelector(".chord-sheet");
    var sentinel = document.createElement("div");
    sentinel.className = "chordpro-print-measure-sentinel";

    function measureNode(node) {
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

    var pages = [{ columns: [] }];
    var pageIndex = 0;
    var columnIndex = 0;
    var usedHeight = 0;
    for (var i = 0; i < columns; i++) {
      pages[0].columns.push([]);
    }

    function columnLimit() {
      return innerHeight - (pageIndex === 0 ? topHeight : 0);
    }

    function currentColumn() {
      return pages[pageIndex].columns[columnIndex];
    }

    function remainingHeight() {
      return columnLimit() - usedHeight;
    }

    function nextColumn() {
      columnIndex += 1;
      usedHeight = 0;
      if (columnIndex >= columns) {
        columnIndex = 0;
        pageIndex += 1;
        pages.push({ columns: [] });
        for (var j = 0; j < columns; j++) {
          pages[pageIndex].columns.push([]);
        }
      }
    }

    function placeNode(node, height) {
      currentColumn().push({ node: node, height: height });
      usedHeight += height;
    }

    function fitsCount(paragraph, nodes, count, capacity) {
      var chunk = cloneParagraph(paragraph, nodes.slice(0, count));
      return measureNode(chunk) <= capacity + 0.5;
    }

    function findFitCount(paragraph, nodes, capacity) {
      if (!fitsCount(paragraph, nodes, 1, capacity)) {
        return 0;
      }
      var low = 1;
      var high = nodes.length;
      while (low < high) {
        var mid = Math.ceil((low + high) / 2);
        if (fitsCount(paragraph, nodes, mid, capacity)) {
          low = mid;
        } else {
          high = mid - 1;
        }
      }
      return low;
    }

    function placeParagraph(paragraph) {
      var fullClone = paragraph.cloneNode(true);
      var fullHeight = measureNode(fullClone);
      if (fullHeight <= remainingHeight() + 0.5) {
        placeNode(fullClone, fullHeight);
        return;
      }
      if (currentColumn().length > 0) {
        nextColumn();
        placeParagraph(paragraph);
        return;
      }

      var nodes = splittableNodes(paragraph.childNodes);
      if (nodes.length <= 1) {
        placeNode(fullClone, fullHeight);
        return;
      }

      var remainingNodes = nodes;
      while (remainingNodes.length > 0) {
        var capacity = remainingHeight();
        var fitCount = findFitCount(paragraph, remainingNodes, capacity);
        if (fitCount === 0) {
          if (currentColumn().length > 0) {
            nextColumn();
            continue;
          }
          var firstChunk = cloneParagraph(paragraph, [remainingNodes[0]]);
          var firstHeight = measureNode(firstChunk);
          placeNode(firstChunk, firstHeight);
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
        var chunkHeight = measureNode(chunk);
        placeNode(chunk, chunkHeight);
        remainingNodes = remainingNodes.slice(fitCount);
        if (remainingNodes.length > 0) {
          nextColumn();
        }
      }
    }

    if (sheet) {
      paragraphs.forEach(placeParagraph);
    } else {
      var outputFallback = source.querySelector(".chordpro-output");
      if (outputFallback) {
        placeNode(outputFallback, 0);
      }
    }

    function balanceLastPage() {
      var lastPage = pages[pages.length - 1];
      var entries = [];
      lastPage.columns.forEach(function (column) {
        column.forEach(function (entry) {
          entries.push(entry);
        });
      });
      if (entries.length <= 1) {
        return;
      }
      var available =
        innerHeight - (pages.length === 1 ? topHeight : 0);
      var prefix = [0];
      entries.forEach(function (entry) {
        prefix.push(prefix[prefix.length - 1] + entry.height);
      });
      var parts = Math.min(columns, entries.length);
      var best = null;

      function consider(cuts, maxHeight) {
        var bounds = [0].concat(cuts, [entries.length]);
        for (var i = 0; i < bounds.length - 1; i++) {
          if (prefix[bounds[i + 1]] - prefix[bounds[i]] > available + 0.5) {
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
      if (!best) {
        return;
      }

      lastPage.columns = [];
      for (var c = 0; c < columns; c++) {
        lastPage.columns.push([]);
      }
      var bounds = [0].concat(best.cuts, [entries.length]);
      for (var p = 0; p < bounds.length - 1; p++) {
        for (var index = bounds[p]; index < bounds[p + 1]; index++) {
          lastPage.columns[p].push(entries[index]);
        }
      }
    }

    balanceLastPage();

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
      if (pageNumber === 0 && preamble) {
        output.appendChild(preamble.cloneNode(true));
      }
      var grid = document.createElement("div");
      grid.className = "chord-sheet chordpro-print-preview-columns";
      grid.style.gridTemplateColumns =
        "repeat(" + columns + ", minmax(0, 1fr))";

      page.columns.forEach(function (columnEntries) {
        var column = document.createElement("div");
        column.className = "chordpro-print-preview-column";
        columnEntries.forEach(function (entry) {
          column.appendChild(entry.node);
        });
        grid.appendChild(column);
      });

      output.appendChild(grid);
      content.appendChild(output);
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
        splitLeadingComments(output);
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
