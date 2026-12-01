#!/usr/bin/env node
// Minify the site's CSS and JS in public/ after a Zine build.
//
// Zine copies assets/ verbatim into public/, so the readable sources in
// assets/ stay untouched and only the generated output gets minified.
// Already-minified files (*.min.js / *.min.css) and generated bundles
// (public/pagefind) are skipped.
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const lightningcss = require("lightningcss");
const swc = require("@swc/core");

const ROOT = path.resolve(import.meta.dirname, "..");
const TARGET_DIRS = ["public/css", "public/js"];
const SKIP_DIRS = new Set(["pagefind"]);

const isMinified = (file) => /\.min\.(?:js|css)$/i.test(file);

async function collect(dir, out = []) {
	const entries = await readdir(dir, { withFileTypes: true });
	for (const entry of entries) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			if (!SKIP_DIRS.has(entry.name)) await collect(full, out);
		} else if (/\.(?:js|css)$/i.test(entry.name) && !isMinified(entry.name)) {
			out.push(full);
		}
	}
	return out;
}

const files = (await Promise.all(TARGET_DIRS.map((dir) => collect(path.join(ROOT, dir))))).flat();

if (files.length === 0) {
	console.log("minify: nothing to minify");
	process.exit(0);
}

let before = 0;
let after = 0;
let failed = 0;

for (const file of files) {
	const size = (await stat(file)).size;
	try {
		if (file.endsWith(".css")) {
			const code = await readFile(file);
			const result = lightningcss.transform({
				filename: path.basename(file),
				code,
				minify: true,
			});
			await writeFile(file, result.code);
		} else {
			const code = await readFile(file, "utf8");
			const result = swc.minifySync(code, {
				compress: true,
				mangle: true,
				module: true,
			});
			await writeFile(file, result.code, "utf8");
		}
		const next = (await stat(file)).size;
		before += size;
		after += next;
		console.log(`  ${path.relative(ROOT, file)}: ${size} -> ${next} bytes`);
	} catch (err) {
		failed++;
		console.error(`  ${path.relative(ROOT, file)}: FAILED — ${err.message}`);
	}
}

const pct = before ? (100 - (after / before) * 100).toFixed(1) : "0.0";
console.log(`minify: ${files.length - failed}/${files.length} files, ${before} -> ${after} bytes (${pct}% smaller)`);

if (failed > 0) process.exit(1);
