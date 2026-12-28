import { describe, it, expect } from "vitest";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const markdownIt = require("markdown-it");
const {
  createAttachmentIndex,
  getAttachmentLinkData,
  markdownItPlugin,
  renderAttachmentEmbed,
  renderAttachmentLink,
} = require("../attachments");

const index = createAttachmentIndex([
  "Cancionero/Archivos/Audio/Cordero betsaida (D cap.2).m4a",
  "Cancionero/Archivos/PDF's/Desde abajo, Ain Karem.pdf",
  "Cancionero/Archivos/PDF's/Letra y acordes.docx",
  "Cancionero/Archivos/PDF's/Partitura.odt",
]);

describe("attachments", () => {
  it("resuelve PDF por nombre completo y conserva alias", () => {
    const data = getAttachmentLinkData(
      "[[Desde abajo, Ain Karem.pdf|Partitura]]",
      { index }
    );
    expect(data).toMatchObject({
      text: "Partitura",
      isLink: true,
      kind: "pdf",
      isAttachment: true,
    });
    expect(data.href).toContain("/img/user/Cancionero/Archivos/PDF's/Desde%20abajo%2C%20Ain%20Karem.pdf");
  });

  it("resuelve audio por nombre de archivo", () => {
    const data = getAttachmentLinkData(
      "[[Cordero betsaida (D cap.2).m4a|Acústico]]",
      { index }
    );
    expect(data.kind).toBe("audio");
    expect(data.href).toContain("/img/user/Cancionero/Archivos/Audio/Cordero%20betsaida%20(D%20cap.2).m4a");
  });

  it("renderiza enlace de PDF", () => {
    const html = renderAttachmentLink(
      "[[Desde abajo, Ain Karem.pdf|Partitura]]",
      { index }
    );
    expect(html).toContain('<a ');
    expect(html).toContain('target="_blank"');
    expect(html).toContain("Partitura");
    expect(html).toContain('class="attachment-link attachment-link-pdf"');
  });

  it("renderiza enlace de audio", () => {
    const html = renderAttachmentLink(
      "[[Cordero betsaida (D cap.2).m4a|Acústico]]",
      { index }
    );
    expect(html).toContain("class=\"attachment-link attachment-link-audio\"");
    expect(html).toContain("Acústico");
  });

  it("renderiza embed de audio", () => {
    const html = renderAttachmentEmbed("![[Cordero betsaida (D cap.2).m4a]]", {
      index,
    });
    expect(html).toContain("<audio controls");
    expect(html).toContain("preload=\"metadata\"");
    expect(html).toContain("Abrir audio");
  });

  it("renderiza embed de PDF", () => {
    const html = renderAttachmentEmbed("![[Desde abajo, Ain Karem.pdf]]", {
      index,
    });
    expect(html).toContain("<iframe");
    expect(html).toContain("title=\"Desde abajo, Ain Karem.pdf\"");
    expect(html).toContain("Abrir PDF");
  });

  it("no convierte wikilinks que no son adjuntos", () => {
    const data = getAttachmentLinkData("[[Nota normal]]", { index });
    expect(data).toBeNull();
  });

  it("no convierte enlaces Markdown", () => {
    const data = getAttachmentLinkData(
      "[Partitura](/img/user/archivo.pdf)",
      { index }
    );
    expect(data).toBeNull();
  });

  it("adjunto inexistente devuelve texto sin enlace", () => {
    const data = getAttachmentLinkData("[[No existe.pdf|Faltante]]", {
      index,
      warn: false,
    });
    expect(data.isLink).toBe(false);
    expect(data.text).toBe("Faltante");
  });

  it("convierte wikilinks en Markdown-it", () => {
    const md = markdownIt({ html: true }).use(markdownItPlugin, { index });
    const audioHtml = md.render("![[Cordero betsaida (D cap.2).m4a]]");
    expect(audioHtml).toContain("<audio controls");
    const pdfHtml = md.render("![[Desde abajo, Ain Karem.pdf|Partitura]]");
    expect(pdfHtml).toContain("<iframe");
    const noteHtml = md.render("[[Nota normal]]");
    expect(noteHtml).not.toContain("attachment-link");
  });

  it("resuelve y renderiza documento .docx", () => {
    const data = getAttachmentLinkData(
      "[[Letra y acordes.docx|Letra]]",
      { index }
    );
    expect(data).toMatchObject({
      text: "Letra",
      isLink: true,
      kind: "documento",
      isAttachment: true,
    });
    expect(data.href).toContain("/img/user/Cancionero/Archivos/PDF's/Letra%20y%20acordes.docx");

    const html = renderAttachmentLink("[[Letra y acordes.docx]]", { index });
    expect(html).toContain('class="attachment-link attachment-link-documento"');
    expect(html).toContain("target=\"_blank\"");
  });

  it("resuelve y renderiza documento .odt", () => {
    const data = getAttachmentLinkData(
      "[[Partitura.odt]]",
      { index }
    );
    expect(data.kind).toBe("documento");
    expect(data.href).toContain("/img/user/Cancionero/Archivos/PDF's/Partitura.odt");

    const html = renderAttachmentEmbed("![[Partitura.odt]]", { index });
    expect(html).toContain('<a ');
    expect(html).toContain("target=\"_blank\"");
  });
});
