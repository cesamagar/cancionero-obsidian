import { describe, it, expect } from "vitest";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const {
  visibleProperties,
  searchableProperties,
  parseFields,
} = require("../noteProperties");

const NOTE = {
  Tipo: ["Contenido/Audio/Música/Canción"],
  Autor: ["Ain Karem"],
  "Tipo-Archivo": ["Letra", "Acordes"],
  Archivos: null,
  "Tiempo-Litúrgico": ["Navidad"],
  Ámbito: ["Misa/Ofertorio", "Misa/Comunión"],
  tags: ["encarnación"],
  Grabación: "https://www.youtube.com/watch?v=hSQ17dDCQIw",
  Letra: "Desde abajo, desde dentro, desde cerca",
  Idioma: "Español",
  Tonalidad: ["G#"],
  Capo: "1",
  BPM: null,
  dgShowProperties: true,
};

describe("noteProperties", () => {
  it("returns the default allowlist in order, skipping hidden and empty values", () => {
    const rows = visibleProperties(NOTE);
    expect(rows.map((row) => row.key)).toEqual([
      "Autor",
      "Ámbito",
      "Tiempo-Litúrgico",
      "Tipo-Archivo",
      "Idioma",
      "Tonalidad",
      "Capo",
      "Grabación",
    ]);
    expect(rows.map((row) => row.label)).toEqual([
      "Autor",
      "Ámbito",
      "Tiempo litúrgico",
      "Tipo de archivo",
      "Idioma",
      "Tonalidad",
      "Capo",
      "Grabación",
    ]);
    expect(rows.find((row) => row.key === "Ámbito").items).toEqual([
      { text: "Misa/Ofertorio", href: null, isLink: false },
      { text: "Misa/Comunión", href: null, isLink: false },
    ]);
    expect(rows.some((row) => ["Letra", "tags", "Tipo", "dgShowProperties"].includes(row.key))).toBe(false);
  });

  it("supports custom comma-separated and wildcard allowlists", () => {
    expect(parseFields(" Autor , ambito , ")).toEqual(["Autor", "ambito"]);
    expect(parseFields("*")).toBe("*");

    expect(visibleProperties(NOTE, "autor, ambito, missing").map((row) => row.key)).toEqual([
      "Autor",
      "Ámbito",
    ]);

    const all = visibleProperties(NOTE, "*").map((row) => row.key);
    expect(all).toContain("Tipo");
    expect(all).toContain("Autor");
    expect(all).not.toContain("Letra");
    expect(all).not.toContain("tags");
    expect(all).not.toContain("dgShowProperties");
  });

  it("detects http links, preserves 0/false and ignores unsafe URLs", () => {
    const rows = visibleProperties(
      {
        Grabación: "https://example.com/a?x=1&y=2",
        "Link-Acordes": "javascript:alert(1)",
        Capo: 0,
        BPM: false,
        Vacío: "   ",
        Lista: [null, "A", "", "B"],
      },
      "*"
    );
    const byKey = Object.fromEntries(rows.map((row) => [row.key, row]));

    expect(byKey.Grabación.items[0]).toEqual({
      text: "https://example.com/a?x=1&y=2",
      href: "https://example.com/a?x=1&y=2",
      isLink: true,
    });
    expect(byKey["Link-Acordes"].items[0]).toEqual({
      text: "javascript:alert(1)",
      href: null,
      isLink: false,
    });
    expect(byKey.Capo.items[0].text).toBe("0");
    expect(byKey.BPM.items[0].text).toBe("false");
    expect(byKey.Vacío).toBeUndefined();
    expect(byKey.Lista.items.map((item) => item.text)).toEqual(["A", "B"]);
  });

  it("builds searchable text from the visible properties", () => {
    const text = searchableProperties(NOTE);
    expect(text).toContain("Autor: Ain Karem");
    expect(text).toContain("Ámbito: Misa/Ofertorio, Misa/Comunión");
    expect(text).toContain("Tiempo litúrgico: Navidad");
    expect(text).toContain("Grabación: https://www.youtube.com/watch?v=hSQ17dDCQIw");
    expect(text).not.toContain("Desde abajo, desde dentro");
  });

  it("handles missing or malformed note props", () => {
    expect(visibleProperties(null)).toEqual([]);
    expect(visibleProperties(undefined, "*")).toEqual([]);
    expect(visibleProperties([])).toEqual([]);
    expect(searchableProperties(null)).toBe("");
  });
});
