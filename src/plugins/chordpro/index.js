const CHORDPRO_BLOCK_TYPES = new Set(["chords", "chordpro"]);

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cleanLyrics(source) {
  const lines = String(source)
    .replace(/\r\n?/g, "\n")
    .split("\n");
  const cleaned = [];
  let previousBlank = false;

  for (const line of lines) {
    if (/^\s*#/.test(line)) {
      continue;
    }

    const text = line
      .replace(/\{[^{}]*\}/g, "")
      .replace(/\[[^\]]*\]/g, "")
      .replace(/[ \t]+/g, " ")
      .trim();

    if (text === "") {
      if (cleaned.length > 0 && !previousBlank) {
        cleaned.push("");
      }
      previousBlank = true;
      continue;
    }

    cleaned.push(text);
    previousBlank = false;
  }

  while (cleaned.length > 0 && cleaned[cleaned.length - 1] === "") {
    cleaned.pop();
  }

  return cleaned.join("\n");
}

function formatCapoLabel(value) {
  const text = String(value).trim();
  if (!text) {
    return "";
  }
  const rest = text.replace(/^capo\b\s*:?\s*/i, "");
  return rest ? `Capo: ${rest}` : "Capo:";
}

function renderCapoComments(source) {
  const lines = [];

  String(source)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .forEach(function (line) {
      lines.push(line);
      const match = line.match(/^\s*\{\s*capo\s*:\s*(.*?)\s*\}\s*$/i);
      if (!match) {
        return;
      }

      const label = formatCapoLabel(match[1]);
      if (label) {
        lines.push(`{c: ${label}}`);
      }
    });

  return lines.join("\n");
}

function normalizeCommentBoxDirectives(source) {
  return String(source)
    .replace(
      /\{\s*cb_start\s*\}([\s\S]*?)\{\s*cb_end\s*\}/gi,
      function (_, content) {
        const lines = content.split("\n");
        for (let i = 1; i < lines.length - 1; i++) {
          if (/^[ \t]*$/.test(lines[i])) {
            lines[i] = " ";
          }
        }
        return "{start_of_comment}" + lines.join("\n") + "{end_of_comment}";
      },
    )
    .replace(/\{\s*cb_start\s*\}/gi, "{start_of_comment}")
    .replace(/\{\s*cb_end\s*\}/gi, "{end_of_comment}");
}

function extractMetadata(source) {
  const metadata = { title: "", author: "" };
  const lines = [];

  String(source)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .forEach(function (line) {
      const match = line.match(
        /^\s*\{\s*(title|t|autor|author)\s*:\s*(.*?)\s*\}\s*$/i,
      );
      if (!match) {
        lines.push(line);
        return;
      }

      const key = match[1].toLowerCase();
      const value = match[2].trim();
      if (key === "title" || key === "t") {
        if (!metadata.title) metadata.title = value;
      } else if (!metadata.author) {
        metadata.author = value;
      }
    });

  return { metadata, source: lines.join("\n").trim() };
}

function renderPrintHeader(metadata) {
  if (!metadata.title && !metadata.author) {
    return "";
  }

  const parts = ['<div class="chordpro-print-header">'];
  if (metadata.title) {
    parts.push(
      `<h1 class="chordpro-print-title">${escapeHtml(metadata.title)}</h1>`,
    );
  }
  if (metadata.author) {
    parts.push(
      `<p class="chordpro-print-author">${escapeHtml(metadata.author)}</p>`,
    );
  }
  parts.push("</div>");
  return parts.join("\n");
}

function renderChordBlock(source) {
  const extracted = extractMetadata(source);
  const metadata = extracted.metadata;
  let raw = extracted.source;

  raw = renderCapoComments(raw);

  // Soporte para anotaciones no estandar en la linea de acordes:
  // [*texto] -> [texto] (aparece junto a los acordes, no es un acorde real)
  // Ejemplo: [Em]vientre [*+7]se encarn[A]o  =>  Em   +7   A
  raw = raw.replace(/\[(\*([^\]]*))\]/g, '[$2]');
  raw = normalizeCommentBoxDirectives(raw);

  const lyrics = cleanLyrics(raw);
  const encoded = escapeHtml(raw);
  const printHeader = renderPrintHeader(metadata);

  return [
    `<div class="chordpro" data-chordpro="${encoded}">`,
    '<div class="chordpro-toolbar" data-chordpro-toolbar hidden></div>',
    printHeader,
    `<div class="chordpro-output" data-chordpro-output><pre class="chordpro-fallback">${escapeHtml(lyrics)}</pre></div>`,
    "</div>",
  ]
    .filter(Boolean)
    .join("\n");
}

function setupMarkdown(md) {
  const defaultFence =
    md.renderer.rules.fence ||
    function (tokens, idx, options, env, self) {
      return self.renderToken(tokens, idx, options, env, self);
    };

  md.renderer.rules.fence = function (tokens, idx, options, env, self) {
    const token = tokens[idx];
    const info = (token.info || "").trim().split(/\s+/)[0].toLowerCase();

    if (CHORDPRO_BLOCK_TYPES.has(info)) {
      return renderChordBlock(token.content);
    }

    return defaultFence(tokens, idx, options, env, self);
  };
}

module.exports = {
  setupMarkdown,
  cleanLyrics,
  extractMetadata,
  formatCapoLabel,
  normalizeCommentBoxDirectives,
  renderCapoComments,
  renderChordBlock,
};
