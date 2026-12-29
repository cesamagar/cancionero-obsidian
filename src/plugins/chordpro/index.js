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

function renderChordBlock(source) {
  let raw = String(source)
    .replace(/\r\n?/g, "\n")
    .trim();

  // Soporte para anotaciones no estandar en la linea de acordes:
  // [*texto] -> [texto] (aparece junto a los acordes, no es un acorde real)
  // Ejemplo: [Em]vientre [*+7]se encarn[A]o  =>  Em   +7   A
  raw = raw.replace(/\[(\*([^\]]*))\]/g, '[$2]');
  raw = normalizeCommentBoxDirectives(raw);

  const lyrics = cleanLyrics(raw);
  const encoded = escapeHtml(raw);

  return [
    `<div class="chordpro" data-chordpro="${encoded}">`,
    '<div class="chordpro-toolbar" data-chordpro-toolbar hidden></div>',
    `<div class="chordpro-output" data-chordpro-output><pre class="chordpro-fallback">${escapeHtml(lyrics)}</pre></div>`,
    "</div>",
  ].join("\n");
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
  normalizeCommentBoxDirectives,
  renderChordBlock,
};
