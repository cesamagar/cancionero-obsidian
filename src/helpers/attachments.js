const fs = require("fs");
const path = require("path");

const DEFAULT_ROOT = path.resolve(__dirname, "..", "site", "img", "user");
const BASE_URL = "/img/user/";
const PDF_EXTENSIONS = new Set([".pdf"]);
const AUDIO_EXTENSIONS = new Set([
  ".m4a", ".mp3", ".wav", ".ogg", ".oga", ".opus", ".aac", ".flac",
]);
const DOCUMENT_EXTENSIONS = new Set([".docx", ".odt"]);

const warnedMissing = new Set();

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

function normalizeTarget(target) {
  let value = String(target || "").trim().replace(/\\/g, "/");
  try {
    if (value.includes("%")) value = decodeURIComponent(value);
  } catch {
    // Si no es una URL codificada válida, se deja tal cual.
  }
  value = value.replace(/^(\.\.\/)+/, "").replace(/^\.?\//, "");
  return value;
}

function getAttachmentKind(filePath) {
  const ext = path.posix.extname(normalizeTarget(filePath)).toLowerCase();
  if (PDF_EXTENSIONS.has(ext)) return "pdf";
  if (AUDIO_EXTENSIONS.has(ext)) return "audio";
  if (DOCUMENT_EXTENSIONS.has(ext)) return "documento";
  return null;
}

function parseAttachmentWikilink(value) {
  if (typeof value !== "string") return null;

  const match = value.trim().match(/^(!?)\[\[([^\]]+)\]\]$/);
  if (!match) return null;

  const embed = match[1] === "!";
  let inner = match[2];
  let alias = null;

  const pipe = inner.indexOf("|");
  if (pipe !== -1) {
    alias = inner.slice(pipe + 1).trim() || null;
    inner = inner.slice(0, pipe);
  }

  inner = inner.replace(/\\$/, "").trim();

  let fragment = null;
  const hash = inner.indexOf("#");
  if (hash !== -1) {
    fragment = inner.slice(hash + 1).trim() || null;
    inner = inner.slice(0, hash).trim();
  }

  const target = inner.replace(/\\/g, "/");
  const kind = getAttachmentKind(target);
  if (!kind) return null;

  return { target, alias, embed, kind, fragment };
}

function scanDir(rootDir) {
  const results = [];
  const walk = (dir, prefix) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(path.join(dir, entry.name), rel);
      } else if (entry.isFile()) {
        results.push(rel);
      }
    }
  };
  walk(rootDir, "");
  return results;
}

function createAttachmentIndex(paths = []) {
  const files = (Array.isArray(paths) ? paths : []).map((p) =>
    String(p).replace(/\\/g, "/").replace(/^\/+/, "")
  );

  const byBasename = new Map();
  for (const file of files) {
    const basename = file.toLowerCase().split("/").pop();
    if (!byBasename.has(basename)) byBasename.set(basename, []);
    byBasename.get(basename).push(file);
  }

  return {
    files,
    resolve(target) {
      const normalized = normalizeTarget(target).toLowerCase();
      if (!normalized) return null;

      const candidates = byBasename.get(normalized.split("/").pop()) || [];
      const matches = candidates.filter((file) => {
        const lower = file.toLowerCase();
        return lower === normalized || lower.endsWith("/" + normalized);
      });

      if (matches.length === 0) return null;

      matches.sort((a, b) => a.length - b.length || a.localeCompare(b));
      return matches[0];
    },
  };
}

let defaultIndex = null;

function getAttachmentIndex() {
  if (!defaultIndex) {
    defaultIndex = createAttachmentIndex(scanDir(DEFAULT_ROOT));
  }
  return defaultIndex;
}

function resetAttachmentIndex() {
  defaultIndex = null;
}

function encodeAttachmentPath(relativePath) {
  return relativePath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function appendFragment(url, fragment) {
  if (!fragment) return url;
  return `${url}#${encodeURI(fragment).replace(/#/g, "%23")}`;
}

function resolveAttachment(target, options = {}) {
  const normalized = normalizeTarget(target);
  const kind = getAttachmentKind(normalized);
  if (!kind) return null;

  const index = options.index || getAttachmentIndex();
  const relativePath = index.resolve(normalized);

  if (!relativePath) {
    if (options.warn !== false && !warnedMissing.has(normalized)) {
      warnedMissing.add(normalized);
      console.warn(`[attachments] No se encontró el adjunto: ${normalized}`);
    }
    return null;
  }

  const baseUrl = options.baseUrl || BASE_URL;

  return {
    target: normalized,
    relativePath,
    kind,
    extension: path.posix.extname(relativePath).toLowerCase(),
    fileName: relativePath.split("/").pop(),
    url: `${baseUrl}${encodeAttachmentPath(relativePath)}`,
  };
}

function getAttachmentLinkData(value, options = {}) {
  const link = parseAttachmentWikilink(value);
  if (!link) return null;

  const resolved = resolveAttachment(link.target, options);
  const label = link.alias || link.target.split("/").pop() || link.target;

  if (!resolved) {
    return {
      text: label,
      href: null,
      isLink: false,
      kind: link.kind,
      isAttachment: true,
    };
  }

  return {
    text: label,
    href: appendFragment(resolved.url, link.fragment),
    isLink: true,
    kind: link.kind,
    isAttachment: true,
  };
}

function renderAttachmentLink(value, options = {}) {
  const data = getAttachmentLinkData(value, options);
  if (!data) return null;

  if (!data.isLink) {
    return `<span class="attachment-missing" title="Archivo no encontrado">${escapeHtml(data.text)}</span>`;
  }

  return `<a href="${escapeHtml(data.href)}" class="attachment-link attachment-link-${data.kind}" target="_blank" rel="noopener noreferrer">${escapeHtml(data.text)}</a>`;
}

function renderAttachmentEmbed(value, options = {}) {
  const link = parseAttachmentWikilink(value);
  if (!link || !link.embed) return null;

  const data = getAttachmentLinkData(value, options);
  const label = data
    ? data.text
    : link.alias || link.target.split("/").pop() || link.target;

  if (!data || !data.isLink) {
    return `<span class="attachment-missing" title="Archivo no encontrado">${escapeHtml(label)}</span>`;
  }

  const href = escapeHtml(data.href);
  const title = escapeHtml(label);

  if (link.kind === "audio") {
    return [
      '<span class="attachment-embed attachment-audio">',
      `<audio controls preload="metadata" src="${href}" aria-label="${title}">`,
      `Tu navegador no admite audio. <a href="${href}" target="_blank" rel="noopener noreferrer">Abrir audio</a>`,
      "</audio>",
      `<a class="attachment-fallback" href="${href}" target="_blank" rel="noopener noreferrer">Abrir audio</a>`,
      "</span>",
    ].join("");
  }

  if (link.kind === "pdf") {
    return [
      '<span class="attachment-embed attachment-pdf">',
      `<iframe src="${href}" title="${title}" loading="lazy"></iframe>`,
      `<a class="attachment-fallback" href="${href}" target="_blank" rel="noopener noreferrer">Abrir PDF</a>`,
      "</span>",
    ].join("");
  }

  if (link.kind === "documento") {
    return renderAttachmentLink(value, options);
  }

  return null;
}

function markdownItPlugin(md, options = {}) {
  md.inline.ruler.before("image", "obsidian_attachment", (state, silent) => {
    const pos = state.pos;
    const src = state.src;

    const isEmbed = src.startsWith("![[", pos);
    const isLink = !isEmbed && src.startsWith("[[", pos);
    if (!isEmbed && !isLink) return false;

    const openingLength = isEmbed ? 3 : 2;
    const end = src.indexOf("]]", pos + openingLength);
    if (end === -1) return false;

    const inner = src.slice(pos + openingLength, end);
    if (!inner || inner.includes("\n")) return false;

    const raw = `${isEmbed ? "!" : ""}[[${inner}]]`;
    if (!parseAttachmentWikilink(raw)) return false;
    if (silent) return true;

    const html = isEmbed
      ? renderAttachmentEmbed(raw, options)
      : renderAttachmentLink(raw, options);
    if (!html) return false;

    const token = state.push("html_inline", "", 0);
    token.content = html;
    state.pos = end + 2;
    return true;
  });
}

module.exports = {
  createAttachmentIndex,
  getAttachmentLinkData,
  getAttachmentKind,
  markdownItPlugin,
  parseAttachmentWikilink,
  renderAttachmentEmbed,
  renderAttachmentLink,
  resetAttachmentIndex,
  resolveAttachment,
};
