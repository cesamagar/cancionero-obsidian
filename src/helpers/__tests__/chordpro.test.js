import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import vm from "vm";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const markdownIt = require("markdown-it");
const chordpro = require("../../plugins/chordpro/index.js");
const chordLayout = require("../../plugins/chordpro/scripts/layout.js");

const SAMPLE = `{start_of_verse}
Desde a[G]bajo, (desde dentro), [C]desde [G]cerca
te en[C]carnas en Naza[D]ret
y en las [G]cosas [C] más pe[B-]queñas [E-]
nos in[G]vitas [C]a [D]cre-[G]er.  [C/D]
{end_of_verse}`;

function renderMarkdown(markdown) {
	const md = markdownIt({ breaks: true, html: true, linkify: true });
	chordpro.setupMarkdown(md);
	return md.render(markdown);
}

function loadChordSheetBundle() {
	const source = fs.readFileSync(
		path.join(
			__dirname,
			"../../plugins/chordpro/assets/chordsheetjs.bundle.js",
		),
		"utf8",
	);
	const context = {};
	vm.createContext(context);
	vm.runInContext(
		`${source}\n;globalThis.__ChordSheetJS = ChordSheetJS;`,
		context,
	);
	return context.__ChordSheetJS;
}

describe("chordpro plugin", () => {
	it("extracts clean lyrics without directives or chords", () => {
		expect(chordpro.cleanLyrics(SAMPLE)).toBe(
			[
				"Desde abajo, (desde dentro), desde cerca",
				"te encarnas en Nazaret",
				"y en las cosas más pequeñas",
				"nos invitas a cre-er.",
			].join("\n"),
		);
	});

	it("renders a chords fence with a clean searchable fallback", () => {
		const html = renderMarkdown(`\`\`\`chords\n${SAMPLE}\n\`\`\``);

		expect(html).toContain('<div class="chordpro" data-chordpro="');
		expect(html).toContain(
			'<div class="chordpro-toolbar" data-chordpro-toolbar hidden></div>',
		);
		expect(html).not.toContain("data-chordpro-step");

		const fallback = html.match(
			/<pre class="chordpro-fallback">([\s\S]*?)<\/pre>/,
		)?.[1];
		expect(fallback).toContain("Desde abajo, (desde dentro), desde cerca");
		expect(fallback).not.toContain("[G]");
		expect(fallback).not.toContain("{start_of_verse}");
		expect(fallback).not.toContain("B-");
	});

	it("supports the chordpro fence alias", () => {
		const html = renderMarkdown("```chordpro\n[G]Hola\n```");
		expect(html).toContain('<div class="chordpro" data-chordpro="[G]Hola">');
	});

	it("leaves other fenced blocks untouched", () => {
		const html = renderMarkdown("```js\nconst chord = '[G]Hola';\n```");
		expect(html).not.toContain('class="chordpro"');
		expect(html).toContain('<code class="language-js">');
	});

	it("escapes quotes and markup in the raw ChordPro attribute", () => {
		const html = chordpro.renderChordBlock('[G]Di "hola" & adiós');
		expect(html).toContain(
			'data-chordpro="[G]Di &quot;hola&quot; &amp; adiós"',
		);
	});

	it("exposes chorus paragraphs for section styling", () => {
		const library = loadChordSheetBundle();
		const source = [
			"{start_of_verse}",
			"[G]Verso",
			"{end_of_verse}",
			"",
			"{start_of_chorus}",
			"[C]Estribillo",
			"{end_of_chorus}",
		].join("\n");
		const song = new library.ChordProParser().parse(source);
		const html = new library.HtmlDivFormatter().format(song);

		expect(html).toContain('<div class="paragraph verse">');
		expect(html).toContain('<div class="paragraph chorus">');
	});

	it("convierte cb_start/cb_end en cajas de comentario", () => {
		const source = ["{cb_start}", "Nota importante", "{cb_end}"].join("\n");
		const normalized = chordpro.normalizeCommentBoxDirectives(source);

		expect(normalized).toBe(
			["{start_of_comment}", "Nota importante", "{end_of_comment}"].join(
				"\n",
			),
		);

		const library = loadChordSheetBundle();
		const song = new library.ChordProParser().parse(normalized);
		const html = new library.HtmlDivFormatter().format(song);

		expect(html).toContain('<div class="paragraph comment">');
		expect(html).toContain("Nota importante");
	});

	it("mantiene un unico contenedor aunque haya lineas en blanco", () => {
		const source = [
			"{cb_start}",
			"Primera linea",
			"",
			"Segunda linea",
			"{cb_end}",
		].join("\n");
		const normalized = chordpro.normalizeCommentBoxDirectives(source);
		const library = loadChordSheetBundle();
		const song = new library.ChordProParser().parse(normalized);
		const html = new library.HtmlDivFormatter().format(song);

		expect(html.match(/<div class="paragraph comment">/g)).toHaveLength(1);
		expect(html).toContain("Primera linea");
		expect(html).toContain("Segunda linea");
	});

	it("mantiene el texto de cb_start/cb_end en el fallback sin directivas", () => {
		const html = chordpro.renderChordBlock(
			["{cb_start}", "Nota importante", "{cb_end}"].join("\n"),
		);

		expect(html).toContain(
			'data-chordpro="{start_of_comment}\nNota importante\n{end_of_comment}"',
		);

		const fallback = html.match(
			/<pre class="chordpro-fallback">([\s\S]*?)<\/pre>/,
		)?.[1];
		expect(fallback).toContain("Nota importante");
		expect(fallback).not.toContain("cb_start");
		expect(fallback).not.toContain("cb_end");
	});

	it("vendored bundle parses, formats and transposes chords", () => {
		const library = loadChordSheetBundle();

		expect(typeof library.ChordProParser).toBe("function");
		expect(typeof library.HtmlDivFormatter).toBe("function");

		const song = new library.ChordProParser().parse(SAMPLE);
		const original = new library.HtmlDivFormatter().format(song);
		const transposed = new library.HtmlDivFormatter().format(
			song.transpose(1),
		);

		expect(original).toContain('<div class="chord">G</div>');
		expect(original).toContain('<div class="chord">Bm</div>');
		expect(original).toContain('<div class="chord">Em</div>');
		expect(transposed).toContain('<div class="chord">G#</div>');
		expect(transposed).toContain('<div class="chord">Cm</div>');
		expect(transposed).not.toBe(original);
	});

	it("convierte comment_box/cb en cajas de comentario", () => {
		const source = ["{comment_box: Nota importante}", "", "[C]Hola"].join(
			"\n",
		);
		const normalized = chordpro.normalizeCommentDirectives(source);

		expect(normalized).toBe(
			[
				"{start_of_comment}",
				"Nota importante",
				"{end_of_comment}",
				"",
				"[C]Hola",
			].join("\n"),
		);

		const library = loadChordSheetBundle();
		const song = new library.ChordProParser().parse(normalized);
		const html = new library.HtmlDivFormatter().format(song);
		expect(html).toContain('<div class="paragraph comment">');
		expect(html).toContain("Nota importante");

		const block = chordpro.renderChordBlock(source);
		expect(block).toContain("{start_of_comment}\nNota importante\n{end_of_comment}");
		const fallback = block.match(
			/<pre class="chordpro-fallback">([\s\S]*?)<\/pre>/,
		)?.[1];
		expect(fallback).toContain("Nota importante");
		expect(fallback).not.toContain("comment_box");
	});

	it("separa la caja aunque vaya precedida de comentarios inline", () => {
		const source = [
			"{c: aviso}",
			"{ci: nota}",
			"{cb: recuadro}",
			"[C]Hola",
		].join("\n");
		const normalized = chordpro.normalizeCommentDirectives(source);

		expect(normalized).toBe(
			[
				"{c: aviso}",
				"{c: nota}",
				"",
				"{start_of_comment}",
				"recuadro",
				"{end_of_comment}",
				"[C]Hola",
			].join("\n"),
		);

		const library = loadChordSheetBundle();
		const song = new library.ChordProParser().parse(normalized);
		const html = new library.HtmlDivFormatter().format(song);
		expect(html).toContain(
			'<div class="paragraph"><div class="row"><div class="comment">aviso</div></div>',
		);
		expect(html).toContain('<div class="paragraph comment">');
	});

	it("convierte comment_italic/ci en comentarios inline", () => {
		const library = loadChordSheetBundle();

		for (const directive of ["comment_italic", "ci"]) {
			const source = `{${directive}: Nota al margen}\n[C]Hola`;
			const normalized = chordpro.normalizeCommentDirectives(source);

			expect(normalized).toBe("{c: Nota al margen}\n[C]Hola");

			const song = new library.ChordProParser().parse(normalized);
			const html = new library.HtmlDivFormatter().format(song);
			expect(html).toContain('<div class="comment">Nota al margen</div>');
			expect(html).not.toContain('<div class="paragraph comment">');
		}
	});

	it("separa como preambulo solo los comentarios iniciales con linea vacia", () => {
		const separated = chordLayout.buildSections(
			"{c: Cabecera}\n\n[G]Hola",
		);
		expect(separated).toEqual([
			{ layout: "fullwidth", source: "{c: Cabecera}", preamble: true },
			{ layout: "columns", source: "[G]Hola" },
		]);

		const attached = chordLayout.buildSections("{c: Intro}\n[G]Hola");
		expect(attached).toEqual([
			{ layout: "columns", source: "{c: Intro}\n[G]Hola" },
		]);

		const headerAndAttached = chordLayout.buildSections(
			"{c: Cabecera}\n\n{c: Intro}\n[G]Hola",
		);
		expect(headerAndAttached).toEqual([
			{ layout: "fullwidth", source: "{c: Cabecera}", preamble: true },
			{ layout: "columns", source: "{c: Intro}\n[G]Hola" },
		]);
	});

	it("mantiene metadatos y cajas de comentario en la regla de preambulo", () => {
		const separated = chordLayout.buildSections(
			[
				"{capo: 2}",
				"{c: Capo: 2}",
				"{key: G}",
				"",
				"[G]Hola",
			].join("\n"),
		);
		expect(separated[0]).toMatchObject({ layout: "fullwidth", preamble: true });

		const attachedBox = chordLayout.buildSections(
			"{start_of_comment}\nAviso\n{end_of_comment}\n[G]Hola",
		);
		expect(attachedBox).toHaveLength(1);
		expect(attachedBox[0].layout).toBe("columns");

		const separatedBox = chordLayout.buildSections(
			"{start_of_comment}\nAviso\n{end_of_comment}\n\n[G]Hola",
		);
		expect(separatedBox[0]).toMatchObject({
			layout: "fullwidth",
			preamble: true,
		});
	});

	it("divide bloques fullwidth y vuelve a columnas por defecto", () => {
		const source = [
			"{c: Cabecera}",
			"",
			"[G]Primera",
			"",
			"{start_of_fullwidth}",
			"Texto completo",
			"",
			"{start_of_chorus}",
			"[C]Coro",
			"{end_of_chorus}",
			"{end_of_fullwidth}",
			"",
			"{start_of_columns}",
			"[D]Segunda",
			"{end_of_columns}",
		].join("\n");
		const sections = chordLayout.buildSections(source);

		expect(sections.map((section) => section.layout)).toEqual([
			"fullwidth",
			"columns",
			"fullwidth",
			"columns",
		]);
		expect(sections[0].preamble).toBe(true);
		expect(sections[2].source).toContain("{start_of_chorus}");
		expect(sections[2].source).not.toContain("fullwidth");

		const library = loadChordSheetBundle();
		const fullwidthSong = new library.ChordProParser().parse(
			sections[2].source,
		);
		expect(fullwidthSong.warnings).toHaveLength(0);
		expect(new library.HtmlDivFormatter().format(fullwidthSong)).toContain(
			'<div class="paragraph chorus">',
		);
	});

	it("convierte [*texto] en [texto] para que aparezca en la linea de acordes", () => {
		const html = chordpro.renderChordBlock(
			"[Em]vientre [*+7]se encarn[A]o",
		);
		expect(html).toContain('data-chordpro="[Em]vientre [+7]se encarn[A]o"');
		expect(html).not.toContain("[*+7]");
	});

	it("elimina [*texto] del texto limpio de respaldo", () => {
		const html = chordpro.renderChordBlock(
			"[Em]vientre [*+7]se encarn[A]o",
		);
		const fallback = html.match(
			/<pre class="chordpro-fallback">([\s\S]*?)<\/pre>/,
		)?.[1];
		expect(fallback).toContain("vientre se encarn");
		expect(fallback).not.toContain("+7");
		expect(fallback).not.toContain("[");
		expect(fallback).not.toContain("]");
	});

	it("extrae title y autor de la vista web y los prepara para impresión", () => {
		const source = [
			"{title: Corpus Christi}",
			"{autor: Jésed}",
			"[G]Hola",
		].join("\n");
		expect(chordpro.extractMetadata(source)).toEqual({
			metadata: { title: "Corpus Christi", author: "Jésed" },
			source: "[G]Hola",
		});

		const html = chordpro.renderChordBlock(source);
		expect(html).toContain('data-chordpro="[G]Hola"');
		expect(html).toContain(
			'<div class="chordpro-print-header">',
		);
		expect(html).toContain(
			'<h1 class="chordpro-print-title">Corpus Christi</h1>',
		);
		expect(html).toContain(
			'<p class="chordpro-print-author">Jésed</p>',
		);

		const fallback = html.match(
			/<pre class="chordpro-fallback">([\s\S]*?)<\/pre>/,
		)?.[1];
		expect(fallback).toBe("Hola");
	});

	it("renderiza capo como comentario visible sin duplicar la etiqueta", () => {
		expect(chordpro.formatCapoLabel("Capo 2 o 3")).toBe("Capo: 2 o 3");
		expect(chordpro.formatCapoLabel("Capo: 2")).toBe("Capo: 2");
		expect(chordpro.formatCapoLabel("2")).toBe("Capo: 2");
		expect(chordpro.formatCapoLabel("Capo:")).toBe("Capo:");
		expect(chordpro.formatCapoLabel("")).toBe("");

		const source = [
			"{capo: Capo 2 o 3}",
			"{key: G}",
			"{c: Versión corta}",
			"[G]Hola",
		].join("\n");
		const renderedSource = chordpro.renderCapoComments(source);
		expect(renderedSource).toContain(
			"{capo: Capo 2 o 3}\n{c: Capo: 2 o 3}",
		);
		expect(renderedSource).toContain("{key: G}");

		const html = chordpro.renderChordBlock(source);
		expect(html).toContain("Capo: 2 o 3");
		const fallback = html.match(
			/<pre class="chordpro-fallback">([\s\S]*?)<\/pre>/,
		)?.[1];
		expect(fallback).toBe("Hola");
		expect(fallback).not.toContain("Capo");

		const ChordSheetJS = loadChordSheetBundle();
		const song = new ChordSheetJS.ChordProParser().parse(renderedSource);
		const formatted = new ChordSheetJS.HtmlDivFormatter().format(song);
		expect(formatted).toContain(
			'<div class="comment">Capo: 2 o 3</div>',
		);
		expect(formatted).toContain(
			'<div class="comment">Versión corta</div>',
		);
	});

	it("escapa title y autor y admite author como alias", () => {
		const html = chordpro.renderChordBlock(
			'{title: "Hola" & <adiós>}\n{author: A & B}\n[C]Texto',
		);
		expect(html).toContain(
			'<h1 class="chordpro-print-title">&quot;Hola&quot; &amp; &lt;adiós&gt;</h1>',
		);
		expect(html).toContain(
			'<p class="chordpro-print-author">A &amp; B</p>',
		);
		expect(html).toContain('data-chordpro="[C]Texto"');
	});
});
