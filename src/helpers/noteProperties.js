const DEFAULT_FIELD_ROWS = [
  ["Autor", "Idioma"],
  ["Tonalidad", "Capo"],
  ["BPM", "Compás", "Duración"],
  ["Grabación", "Tutorial-Canto"],
  ["Tipo-Archivo", "Archivos"],
  ["Tiempo-Litúrgico", "Ámbito", "CitaBiblia"],
];

const DEFAULT_FIELDS = DEFAULT_FIELD_ROWS.flat();

const FIELD_LABELS = {
  citabiblia: "Cita Biblia",
  "lugar-uso": "Lugar uso",
};

const SYSTEM_KEYS = new Set(["tags", "cssclasses", "permalink", "letra"]);
const { getAttachmentLinkData } = require("./attachments");

// Campos por tipo de nota. Cuando el tipo es undefined o no coincide, se
// usan los campos por defecto (canciones).
const TYPE_FIELD_ROWS = {
  cancionero: [
    ["Archivo", "Lugar-uso"],
    ["Ámbito", "Fecha"],
    ["Ciclo", "Tiempo-Litúrgico"],
    ["N. Semana", "Día-Semana"],
  ],
  melodia: [
    ["Tipo-Archivo", "Archivos", "Grabación"],
    ["N. Versos", "Tonalidad", "Capo"],
  ],
  ws: [],
};

/**
 * Devuelve las filas de campos según el tipo de nota.
 * - tipo "cancionero": filas específicas de cancionero
 * - tipo "melodía": filas específicas de melodía
 * - tipo "ws": sin campos (vacío)
 * - cualquier otro / undefined: campos por defecto (canciones)
 */
function resolveNoteTypeFields(tipo, fieldsDefault) {
  const tipoNormalizado = String(tipo || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (tipoNormalizado === "ws" || tipoNormalizado.includes("ws")) {
    return null;
  }

  if (tipoNormalizado === "cancionero" || tipoNormalizado.includes("cancionero")) {
    return TYPE_FIELD_ROWS.cancionero;
  }

  if (tipoNormalizado.includes("melodia")) {
    return TYPE_FIELD_ROWS.melodia;
  }

  return fieldsDefault;
}

/**
 * Formatea una fecha ISO (YYYY-MM-DD o YYYY-MM-DDTHH:mm:ss) a DD-MM-YYYY.
 * Devuelve la cadena original si no es una fecha válida.
 */
function formatDateDDMMYYYY(fecha) {
  if (!fecha) return "";
  const match = String(fecha).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return String(fecha);
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function normalizeKey(key) {
  return key
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function isSystemKey(key) {
  const lower = key.toLowerCase();
  return lower.startsWith("dg") || SYSTEM_KEYS.has(normalizeKey(key));
}

function labelFor(key) {
  const normalized = normalizeKey(key);
  return FIELD_LABELS[normalized] || key;
}

function hasValue(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(hasValue);
  if (typeof value === "object") return Object.keys(value).length > 0;
  return true;
}

function toText(value) {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function parseMarkdownLink(value) {
  if (typeof value !== "string") return null;
  const match = value.trim().match(/^\[([^\]]+)\]\((https?:\/\/\S+)\)$/i);
  if (!match) return null;
  const label = match[1].trim();
  if (!label) return null;
  return { label, href: match[2] };
}

function toItems(value, options) {
  const values = Array.isArray(value) ? value : [value];
  return values.filter(hasValue).map((entry) => {
    const text = toText(entry);
    const attachment = getAttachmentLinkData(text, options);
    if (attachment) return attachment;

    const markdown = parseMarkdownLink(text);
    if (markdown) {
      return { text: markdown.label, href: markdown.href, isLink: true };
    }
    const href = /^https?:\/\/\S+$/i.test(text.trim()) ? text.trim() : null;
    return { text, href, isLink: Boolean(href) };
  });
}

function defaultFieldRows() {
  return DEFAULT_FIELD_ROWS.map((row) => row.slice());
}

function parseFieldRows(fields) {
  if (fields === undefined || fields === null) {
    fields = process.env.NOTE_PROPERTIES_FIELDS;
  }
  if (fields === undefined || fields === null || fields === "") {
    return defaultFieldRows();
  }
  if (Array.isArray(fields)) {
    if (fields.length === 0) return defaultFieldRows();
    if (fields.every(Array.isArray)) {
      const rows = fields
        .map((row) => row.map(String).map((field) => field.trim()).filter(Boolean))
        .filter((row) => row.length > 0);
      return rows.length > 0 ? rows : defaultFieldRows();
    }
    const row = fields.map(String).map((field) => field.trim()).filter(Boolean);
    return row.length > 0 ? [row] : defaultFieldRows();
  }
  if (typeof fields === "string") {
    const trimmed = fields.trim();
    if (!trimmed) return defaultFieldRows();
    if (trimmed === "*") return "*";
    const rows = trimmed
      .split("|")
      .map((row) =>
        row
          .split(",")
          .map((field) => field.trim())
          .filter(Boolean)
      )
      .filter((row) => row.length > 0);
    return rows.length > 0 ? rows : defaultFieldRows();
  }
  return defaultFieldRows();
}

function parseFields(fields) {
  const rows = parseFieldRows(fields);
  return rows === "*" ? "*" : rows.flat();
}

function visiblePropertyGroups(noteProps, fields, showEmpty = true, options, tipo) {
  if (!noteProps || typeof noteProps !== "object" || Array.isArray(noteProps)) {
    return [];
  }

  const resolvedFields = resolveNoteTypeFields(tipo, fields);

  // Si resolvedFields es null, el tipo no tiene campos configurados (ej. WS).
  if (resolvedFields === null) {
    return [];
  }

  const parsedRows = parseFieldRows(resolvedFields);
  const isWildcard = parsedRows === "*";
  const rows = isWildcard ? [Object.keys(noteProps)] : parsedRows;
  const byNormalized = new Map(
    Object.keys(noteProps).map((key) => [normalizeKey(key), key])
  );
  const seen = new Set();
  const groups = [];

  for (const rowFields of rows) {
    const group = [];

    for (const requested of rowFields) {
      const actual = byNormalized.get(normalizeKey(requested));
      const key = actual || requested;
      if (!actual && isWildcard) continue;
      if (!actual && isSystemKey(requested)) continue;

      const normalized = normalizeKey(key);
      if (seen.has(normalized) || isSystemKey(key)) continue;
      seen.add(normalized);

      const items = actual ? toItems(noteProps[actual], options) : [];
      if (!showEmpty && items.length === 0) continue;

      group.push({
        key,
        label: labelFor(key),
        items,
      });
    }

    if (group.length > 0) groups.push(group);
  }

  return groups;
}

function visibleProperties(noteProps, fields, showEmpty = true, options, tipo) {
  return visiblePropertyGroups(noteProps, fields, showEmpty, options, tipo).flat();
}

function searchableProperties(noteProps, fields, options) {
  return visiblePropertyGroups(noteProps, fields, true, options)
    .flat()
    .filter((row) => row.items.length > 0)
    .map((row) => `${row.label}: ${row.items.map((item) => item.text).join(", ")}`)
    .join(" ");
}

/**
 * Devuelve texto de búsqueda para todas las propiedades que tienen valor
 * pero NO están en la lista de campos visibles (fields).
 *
 * Se excluyen claves internas del sistema (dg-*, tags, cssclasses, permalink)
 * para no indexar metadatos del plugin. Se incluye Letra y cualquier otra
 * propiedad personalizada del usuario.
 *
 * Este texto se añade al índice de búsqueda pero NO se renderiza en la página.
 */
function hiddenSearchableProperties(noteProps, fields, options) {
  if (!noteProps || typeof noteProps !== "object" || Array.isArray(noteProps)) {
    return "";
  }

  const parsedRows = parseFieldRows(fields);
  const isWildcard = parsedRows === "*";
  const visibleFields = isWildcard
    ? Object.keys(noteProps)
    : parsedRows.flat();
  const visibleNormalized = new Set(visibleFields.map((f) => normalizeKey(f)));

  const parts = [];

  for (const [key, value] of Object.entries(noteProps)) {
    const lower = key.toLowerCase();
    // Claves internas del plugin: no indexar
    if (lower.startsWith("dg")) continue;
    if (["tags", "cssclasses", "permalink"].includes(lower)) continue;
    // Ya está visible: no duplicar
    if (visibleNormalized.has(normalizeKey(key))) continue;

    const items = toItems(value, options);
    if (items.length === 0) continue;

    parts.push(`${labelFor(key)}: ${items.map((item) => item.text).join(", ")}`);
  }

  return parts.join(" ");
}

module.exports = {
  DEFAULT_FIELD_ROWS,
  DEFAULT_FIELDS,
  parseFieldRows,
  parseFields,
  parseMarkdownLink,
  visiblePropertyGroups,
  visibleProperties,
  searchableProperties,
  hiddenSearchableProperties,
  resolveNoteTypeFields,
  formatDateDDMMYYYY,
};
