import { describe, it, expect } from "vitest";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const {
  DEFAULT_FIELDS,
  visibleProperties,
  visiblePropertyGroups,
  searchableProperties,
  hiddenSearchableProperties,
  parseFields,
  parseFieldRows,
} = require("../noteProperties");
const { createAttachmentIndex } = require("../attachments");

const NOTE = {
  Tipo: ["Contenido/Audio/Música/Canción"],
  Autor: ["Ain Karem"],
  Idioma: "Español",
  Tonalidad: ["G#"],
  Capo: "1",
  BPM: "72",
  Compás: "4/4",
  Duración: "3:45",
  Grabación: "https://www.youtube.com/watch?v=hSQ17dDCQIw",
  "Tutorial-Canto": "https://example.com/tutorial",
  "Tipo-Archivo": ["Letra", "Acordes"],
  Archivos: ["partitura.pdf"],
  "Tiempo-Litúrgico": ["Navidad"],
  Ámbito: ["Misa/Ofertorio", "Misa/Comunión"],
  CitaBiblia: "Mt 1, 18-25",
  tags: ["encarnación"],
  "Link-Acordes": "https://example.com/acordes",
  Letra: "Desde abajo, desde dentro, desde cerca",
  dgShowProperties: true,
};

describe("noteProperties", () => {
  it("returns the default allowlist in order and hides internal properties", () => {
    const rows = visibleProperties(NOTE);
    expect(rows.map((row) => row.key)).toEqual([
      "Autor",
      "Idioma",
      "Tonalidad",
      "Capo",
      "BPM",
      "Compás",
      "Duración",
      "Grabación",
      "Tutorial-Canto",
      "Tipo-Archivo",
      "Archivos",
      "Tiempo-Litúrgico",
      "Ámbito",
      "CitaBiblia",
    ]);
    expect(rows.map((row) => row.label)).toEqual([
      "Autor",
      "Idioma",
      "Tonalidad",
      "Capo",
      "BPM",
      "Compás",
      "Duración",
      "Grabación",
      "Tutorial-Canto",
      "Tipo-Archivo",
      "Archivos",
      "Tiempo-Litúrgico",
      "Ámbito",
      "Cita Biblia",
    ]);
    expect(rows.find((row) => row.key === "Ámbito").items).toEqual([
      { text: "Misa/Ofertorio", href: null, isLink: false },
      { text: "Misa/Comunión", href: null, isLink: false },
    ]);
    expect(
      rows.some((row) =>
        ["Letra", "tags", "Tipo", "Link-Acordes", "dgShowProperties"].includes(row.key)
      )
    ).toBe(false);
  });

  it("groups the default allowlist into rows", () => {
    const groups = visiblePropertyGroups(NOTE);
    expect(groups.map((group) => group.map((row) => row.key))).toEqual([
      ["Autor", "Idioma"],
      ["Tonalidad", "Capo"],
      ["BPM", "Compás", "Duración"],
      ["Grabación", "Tutorial-Canto"],
      ["Tipo-Archivo", "Archivos"],
      ["Tiempo-Litúrgico", "Ámbito", "CitaBiblia"],
    ]);
  });

  it("shows configured properties and groups even when empty", () => {
    const data = {
      Autor: "Ain Karem",
      BPM: null,
      Compás: "",
      Duración: [],
      Archivos: ["", null],
      CitaBiblia: "   ",
    };
    const rows = visibleProperties(data);

    expect(rows.map((row) => row.key)).toEqual(DEFAULT_FIELDS);
    expect(rows.find((row) => row.key === "Autor").items.map((item) => item.text)).toEqual([
      "Ain Karem",
    ]);
    for (const key of [
      "Idioma",
      "BPM",
      "Compás",
      "Duración",
      "Grabación",
      "Tutorial-Canto",
      "Archivos",
      "Tiempo-Litúrgico",
      "Ámbito",
      "CitaBiblia",
    ]) {
      expect(rows.find((row) => row.key === key).items).toEqual([]);
    }

    const groups = visiblePropertyGroups(data);
    expect(groups.map((group) => group.map((row) => row.key))).toEqual([
      ["Autor", "Idioma"],
      ["Tonalidad", "Capo"],
      ["BPM", "Compás", "Duración"],
      ["Grabación", "Tutorial-Canto"],
      ["Tipo-Archivo", "Archivos"],
      ["Tiempo-Litúrgico", "Ámbito", "CitaBiblia"],
    ]);
    expect(searchableProperties(data)).toBe("Autor: Ain Karem");
  });

  it("muestra Lugar-uso como Lugar uso en la fila de Archivo de cancionero", () => {
    const groups = visiblePropertyGroups(
      {
        Tipo: ["Cancionero"],
        Archivo: "",
        "Lugar-uso": ["P. Henar, Valladolid"],
      },
      undefined,
      true,
      undefined,
      "Cancionero"
    );

    expect(groups.map((group) => group.map((row) => row.key))).toEqual([
      ["Archivo", "Lugar-uso"],
      ["Ámbito", "Fecha"],
      ["Ciclo", "Tiempo-Litúrgico"],
      ["N. Semana", "Día-Semana"],
    ]);
    expect(groups[0][1].label).toBe("Lugar uso");
    expect(groups[0][1].items.map((item) => item.text)).toEqual([
      "P. Henar, Valladolid",
    ]);
  });

  it("muestra las filas propias de Melodía", () => {
    const groups = visiblePropertyGroups(
      {
        Tipo: ["Contenido/Audio/Música/Melodía/Himno"],
        "Tipo-Archivo": ["Acordes"],
        Archivos: null,
        Grabación: ["https://example.com/audio.mp3"],
        "N. Versos": 4,
        Tonalidad: ["Do"],
        Capo: 3,
        Autor: ["No visible"],
      },
      undefined,
      true,
      undefined,
      "Contenido/Audio/Música/Melodía/Himno"
    );

    expect(groups.map((group) => group.map((row) => row.key))).toEqual([
      ["Tipo-Archivo", "Archivos", "Grabación"],
      ["N. Versos", "Tonalidad", "Capo"],
    ]);
    expect(groups[1][0].items.map((item) => item.text)).toEqual(["4"]);
    expect(groups[1][1].items.map((item) => item.text)).toEqual(["Do"]);
    expect(groups[1][2].items.map((item) => item.text)).toEqual(["3"]);
  });

  it("can omit empty fields when showEmpty is false", () => {
    const groups = visiblePropertyGroups(
      {
        Autor: "Ain Karem",
        BPM: null,
        Compás: "",
        Duración: "",
        Grabación: "https://example.com/video",
        Ámbito: "",
      },
      undefined,
      false
    );
    expect(groups.map((group) => group.map((row) => row.key))).toEqual([
      ["Autor"],
      ["Grabación"],
    ]);
  });

  it("supports custom comma-separated, row-separated and wildcard allowlists", () => {
    expect(parseFields(" Autor , ambito , ")).toEqual(["Autor", "ambito"]);
    expect(parseFieldRows(" Autor, Idioma | Tonalidad ")).toEqual([
      ["Autor", "Idioma"],
      ["Tonalidad"],
    ]);
    expect(parseFields("Autor,Idioma|Tonalidad")).toEqual([
      "Autor",
      "Idioma",
      "Tonalidad",
    ]);
    expect(parseFields("*")).toBe("*");

    expect(visibleProperties(NOTE, "autor, ambito, missing").map((row) => row.key)).toEqual([
      "Autor",
      "Ámbito",
      "missing",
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
    expect(byKey.Vacío.items).toEqual([]);
    expect(byKey.Lista.items.map((item) => item.text)).toEqual(["A", "B"]);
  });

  it("shows markdown links as their label and hides the URL", () => {
    const rows = visibleProperties({
      Grabación: [
        "[Original](https://www.youtube.com/watch?v=GIA_O2ZK9SY)",
        "[No válido](javascript:alert(1))",
      ],
      "Tutorial-Canto": "[Tutorial](https://example.com/tutorial)",
    });
    const byKey = Object.fromEntries(rows.map((row) => [row.key, row]));

    expect(byKey.Grabación.items).toEqual([
      {
        text: "Original",
        href: "https://www.youtube.com/watch?v=GIA_O2ZK9SY",
        isLink: true,
      },
      {
        text: "[No válido](javascript:alert(1))",
        href: null,
        isLink: false,
      },
    ]);
    expect(byKey["Tutorial-Canto"].items).toEqual([
      {
        text: "Tutorial",
        href: "https://example.com/tutorial",
        isLink: true,
      },
    ]);
  });

  it("builds searchable text from the visible properties", () => {
    const text = searchableProperties(NOTE);
    expect(text).toContain("Autor: Ain Karem");
    expect(text).toContain("Idioma: Español");
    expect(text).toContain("Ámbito: Misa/Ofertorio, Misa/Comunión");
    expect(text).toContain("Tiempo-Litúrgico: Navidad");
    expect(text).toContain("Cita Biblia: Mt 1, 18-25");
    expect(text).toContain("Grabación: https://www.youtube.com/watch?v=hSQ17dDCQIw");
    expect(text).not.toContain("Desde abajo, desde dentro");
    expect(text).not.toContain("example.com/acordes");
  });

  it("handles missing or malformed note props", () => {
    expect(visibleProperties(null)).toEqual([]);
    expect(visibleProperties(undefined, "*")).toEqual([]);
    expect(visibleProperties([])).toEqual([]);
    expect(searchableProperties(null)).toBe("");
  });
});

describe("noteProperties hidden searchable properties", () => {
  const attachmentIndex = createAttachmentIndex([]);
  const options = { index: attachmentIndex, warn: false };

  it("includes Letra and other non-visible properties in hidden searchable text", () => {
    const text = hiddenSearchableProperties(
      NOTE,
      "Autor, Idioma", // solo estas son visibles
      true,
      options
    );
    expect(text).toContain("Letra: Desde abajo, desde dentro, desde cerca");
    expect(text).toContain("Grabación: https://www.youtube.com/watch?v=hSQ17dDCQIw");
    expect(text).toContain("Tonalidad: G#");
    expect(text).toContain("Capo: 1");
    expect(text).not.toContain("Autor: Ain Karem"); // visible, no oculta
    expect(text).not.toContain("Idioma: Español"); // visible, no oculta
  });

  it("excludes internal system keys (dg-*, tags, cssclasses, permalink)", () => {
    const text = hiddenSearchableProperties(
      {
        Autor: "Ain Karem",
        dgShowProperties: true,
        permalink: "/cancionero/test/",
        tags: ["encarnación"],
        cssclasses: ["clase1"],
        Letra: "Letra de prueba",
      },
      "Autor", // solo Autor es visible, el resto son ocultas
      true,
      options
    );
    expect(text).toContain("Letra: Letra de prueba");
    expect(text).not.toContain("dgShowProperties");
    expect(text).not.toContain("permalink");
    expect(text).not.toContain("tags");
    expect(text).not.toContain("cssclasses");
  });

  it("returns empty string when there are no hidden properties", () => {
    const text = hiddenSearchableProperties(
      { Autor: "Ain Karem", Idioma: "Español" },
      "Autor, Idioma",
      true,
      options
    );
    expect(text).toBe("");
  });

  it("returns empty string for null or malformed props", () => {
    expect(hiddenSearchableProperties(null)).toBe("");
    expect(hiddenSearchableProperties(undefined)).toBe("");
    expect(hiddenSearchableProperties([])).toBe("");
  });
});

describe("noteProperties attachments", () => {
  const attachmentIndex = createAttachmentIndex([
    "Cancionero/Archivos/Audio/Cordero betsaida (D cap.2).m4a",
    "Cancionero/Archivos/PDF's/Desde abajo, Ain Karem.pdf",
  ]);
  const options = { index: attachmentIndex, warn: false };

  it("renderiza wikilink de PDF en propiedad Archivos", () => {
    const rows = visibleProperties(
      { Archivos: ["[[Desde abajo, Ain Karem.pdf]]"] },
      "Archivos",
      true,
      options
    );
    const item = rows.find((row) => row.key === "Archivos");
    expect(item.items).toEqual([
      {
        text: "Desde abajo, Ain Karem.pdf",
        href: "/img/user/Cancionero/Archivos/PDF's/Desde%20abajo%2C%20Ain%20Karem.pdf",
        isLink: true,
        kind: "pdf",
        isAttachment: true,
      },
    ]);
  });

  it("renderiza mezcla de enlace Markdown y audio en Grabación", () => {
    const rows = visibleProperties(
      {
        Grabación: [
          "[Original](https://www.youtube.com/watch?v=4lF3gK6jJrI)",
          "[[Cordero betsaida (D cap.2).m4a|Acústico (D cap.2)]]",
        ],
      },
      "Grabación",
      true,
      options
    );
    const item = rows.find((row) => row.key === "Grabación");
    expect(item.items).toEqual([
      {
        text: "Original",
        href: "https://www.youtube.com/watch?v=4lF3gK6jJrI",
        isLink: true,
      },
      {
        text: "Acústico (D cap.2)",
        href: "/img/user/Cancionero/Archivos/Audio/Cordero%20betsaida%20(D%20cap.2).m4a",
        isLink: true,
        kind: "audio",
        isAttachment: true,
      },
    ]);
  });

  it("adjunto inexistente no devuelve enlace roto", () => {
    const rows = visibleProperties(
      { Archivos: ["[[No existe.pdf]]"] },
      "Archivos",
      true,
      options
    );
    const item = rows.find((row) => row.key === "Archivos");
    expect(item.items).toEqual([
      { text: "No existe.pdf", href: null, isLink: false, kind: "pdf", isAttachment: true },
    ]);
  });
});
