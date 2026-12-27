const DEFAULT_FIELDS = [
  "Autor",
  "Ámbito",
  "Tiempo-Litúrgico",
  "Tipo-Archivo",
  "Idioma",
  "Tonalidad",
  "Capo",
  "CitaBiblia",
  "Grabación",
  "Tutorial-Canto",
  "Link-Acordes",
  "Archivos",
  "BPM",
  "Compás",
  "Duración",
];

const FIELD_LABELS = {
  autor: "Autor",
  ámbito: "Ámbito",
  "tiempo-litúrgico": "Tiempo litúrgico",
  "tipo-archivo": "Tipo de archivo",
  idioma: "Idioma",
  tonalidad: "Tonalidad",
  capo: "Capo",
  citabiblia: "Cita bíblica",
  grabación: "Grabación",
  "tutorial-canto": "Tutorial del canto",
  "link-acordes": "Enlace a acordes",
  archivos: "Archivos",
  bpm: "BPM",
  compás: "Compás",
  duración: "Duración",
  tipo: "Tipo",
};

const SYSTEM_KEYS = new Set(["tags", "cssclasses", "permalink", "letra"]);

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
  const normalized = key.toLowerCase();
  if (FIELD_LABELS[normalized]) return FIELD_LABELS[normalized];
  const text = key.replace(/[-_]+/g, " ").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : key;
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

function toItems(value) {
  const values = Array.isArray(value) ? value : [value];
  return values.filter(hasValue).map((entry) => {
    const text = toText(entry);
    const href = /^https?:\/\/\S+$/i.test(text.trim()) ? text.trim() : null;
    return { text, href, isLink: Boolean(href) };
  });
}

function parseFields(fields) {
  if (fields === undefined || fields === null) {
    fields = process.env.NOTE_PROPERTIES_FIELDS;
  }
  if (fields === undefined || fields === null || fields === "") {
    return DEFAULT_FIELDS.slice();
  }
  if (Array.isArray(fields)) {
    return fields.map(String).map((field) => field.trim()).filter(Boolean);
  }
  if (typeof fields === "string") {
    const trimmed = fields.trim();
    if (!trimmed) return DEFAULT_FIELDS.slice();
    if (trimmed === "*") return "*";
    return trimmed
      .split(",")
      .map((field) => field.trim())
      .filter(Boolean);
  }
  return DEFAULT_FIELDS.slice();
}

function visibleProperties(noteProps, fields) {
  if (!noteProps || typeof noteProps !== "object" || Array.isArray(noteProps)) {
    return [];
  }

  const parsed = parseFields(fields);
  const keys = parsed === "*" ? Object.keys(noteProps) : parsed;
  const byNormalized = new Map(
    Object.keys(noteProps).map((key) => [normalizeKey(key), key])
  );
  const seen = new Set();
  const rows = [];

  for (const requested of keys) {
    const actual = byNormalized.get(normalizeKey(requested));
    if (!actual) continue;

    const normalized = normalizeKey(actual);
    if (seen.has(normalized) || isSystemKey(actual)) continue;
    seen.add(normalized);

    const items = toItems(noteProps[actual]);
    if (items.length === 0) continue;

    rows.push({
      key: actual,
      label: labelFor(actual),
      items,
    });
  }

  return rows;
}

function searchableProperties(noteProps, fields) {
  return visibleProperties(noteProps, fields)
    .map((row) => `${row.label}: ${row.items.map((item) => item.text).join(", ")}`)
    .join(" ");
}

module.exports = {
  DEFAULT_FIELDS,
  parseFields,
  visibleProperties,
  searchableProperties,
};
