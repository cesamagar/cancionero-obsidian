(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ChordProLayout = factory();
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  function splitLayoutSections(source) {
    var lines = String(source).replace(/\r\n?/g, "\n").split("\n");
    var sections = [];
    var current = { layout: "columns", lines: [] };
    var inFullwidth = false;

    function flush() {
      if (current.lines.length > 0) {
        sections.push({
          layout: current.layout,
          source: current.lines.join("\n"),
        });
      }
    }

    lines.forEach(function (line) {
      var trimmed = line.trim();

      if (
        /^\{\s*start_of_fullwidth\s*\}$/i.test(trimmed) ||
        /^\{\s*start_of_columns\s*\}$/i.test(trimmed)
      ) {
        if (/^\{\s*start_of_fullwidth\s*\}$/i.test(trimmed) && !inFullwidth) {
          flush();
          current = { layout: "fullwidth", lines: [] };
          inFullwidth = true;
        }
        return;
      }

      if (
        /^\{\s*end_of_fullwidth\s*\}$/i.test(trimmed) ||
        /^\{\s*end_of_columns\s*\}$/i.test(trimmed)
      ) {
        if (/^\{\s*end_of_fullwidth\s*\}$/i.test(trimmed) && inFullwidth) {
          flush();
          current = { layout: "columns", lines: [] };
          inFullwidth = false;
        }
        return;
      }

      current.lines.push(line);
    });

    flush();
    return sections;
  }

  function isCommentBlockStart(line) {
    return /^\s*\{\s*(?:start_of_comment|cb_start)\b/i.test(line);
  }

  function isCommentBlockEnd(line) {
    return /^\s*\{\s*(?:end_of_comment|cb_end)\s*\}/i.test(line);
  }

  function isInlineCommentDirective(line) {
    return /^\s*\{\s*(?:c|comment|ci|comment_italic|cb|comment_box)\s*:/i.test(
      line,
    );
  }

  function isMetadataDirective(line) {
    var match = line.match(/^\s*\{\s*([A-Za-z0-9_-]+)\s*:/);
    if (!match) {
      return false;
    }
    var name = match[1].toLowerCase();
    if (name.indexOf("start_of_") === 0 || name.indexOf("end_of_") === 0) {
      return false;
    }
    return (
      ["c", "comment", "ci", "comment_italic", "cb", "comment_box"].indexOf(
        name,
      ) === -1
    );
  }

  function splitPreamble(source) {
    var lines = String(source).replace(/\r\n?/g, "\n").split("\n");
    var paragraphs = [];
    var current = null;
    var inCommentBlock = false;

    lines.forEach(function (line) {
      if (inCommentBlock) {
        current.lines.push(line);
        current.hasComment = true;
        if (isCommentBlockEnd(line)) {
          inCommentBlock = false;
        }
        return;
      }

      if (/^\s*$/.test(line)) {
        if (current) {
          paragraphs.push(current);
          current = null;
        }
        return;
      }

      if (!current) {
        current = { lines: [], hasComment: false, hasContent: false };
      }
      current.lines.push(line);

      if (isCommentBlockStart(line)) {
        current.hasComment = true;
        inCommentBlock = true;
      } else if (isInlineCommentDirective(line)) {
        current.hasComment = true;
      } else if (!isMetadataDirective(line)) {
        current.hasContent = true;
      }
    });

    if (current) {
      paragraphs.push(current);
    }

    var preamble = [];
    var body = [];
    var foundContent = false;

    paragraphs.forEach(function (paragraph) {
      if (!foundContent && !paragraph.hasContent && paragraph.hasComment) {
        preamble.push(paragraph);
        return;
      }
      if (paragraph.hasContent) {
        foundContent = true;
      }
      body.push(paragraph);
    });

    function joinParagraphs(list) {
      return list
        .map(function (paragraph) {
          return paragraph.lines.join("\n");
        })
        .join("\n\n");
    }

    return {
      preamble: joinParagraphs(preamble),
      body: joinParagraphs(body),
    };
  }

  function buildSections(source) {
    var sections = splitLayoutSections(source);
    var preamble = "";

    if (sections.length > 0 && sections[0].layout === "columns") {
      var split = splitPreamble(sections[0].source);
      preamble = split.preamble;
      sections[0].source = split.body;
    }

    var result = [];
    if (preamble.trim()) {
      result.push({
        layout: "fullwidth",
        source: preamble,
        preamble: true,
      });
    }

    sections.forEach(function (section) {
      if (section.source.trim()) {
        result.push(section);
      }
    });

    return result;
  }

  return {
    buildSections: buildSections,
    splitLayoutSections: splitLayoutSections,
    splitPreamble: splitPreamble,
  };
});
