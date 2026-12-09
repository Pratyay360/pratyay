import fs from "node:fs";
import path from "node:path";

const CONTENT_DIRS = ["content/blog", "content/devlog", "content/notes"];
const DROP_KEYS = new Set(["isCJKLanguage", "headless"]);

function normalizeFrontmatter(yamlBlock) {
	const lines = yamlBlock.split(/\r?\n/);
	const out = [];
	const tagLines = [];
	let inTags = false;
	let hasTaxonomies = false;
	let inSkippingBlock = false;

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];

		if (/^taxonomies\s*:/.test(line)) {
			hasTaxonomies = true;
		}

		// Top-level key match (no leading indentation)
		const topKeyMatch = line.match(/^([A-Za-z0-9_-]+)\s*:(.*)$/);
		if (topKeyMatch) {
			inTags = false;
			inSkippingBlock = false;
			const key = topKeyMatch[1];
			const rest = topKeyMatch[2];

			if (DROP_KEYS.has(key)) {
				inSkippingBlock = true;
				continue;
			}

			if (key === "tags" && !hasTaxonomies) {
				inTags = true;
				tagLines.push(rest.trim());
				continue;
			}

			if (key === "date") {
				const unquoted = rest.trim().replace(/^['"]|['"]$/g, "");
				out.push(`date: ${unquoted}`);
				continue;
			}

			out.push(line);
			continue;
		}

		if (inSkippingBlock) {
			if (/^\s+/.test(line) || line.trim() === "") continue;
			inSkippingBlock = false;
		}

		if (inTags) {
			if (/^\s+-/.test(line) || line.trim() === "") {
				if (line.trim() !== "") tagLines.push(line);
				continue;
			}
			inTags = false;
		}

		out.push(line);
	}

	if (tagLines.length > 0 && !hasTaxonomies) {
		const inlineVal = tagLines[0];
		const listItems = tagLines.slice(1);
		if (inlineVal || listItems.length > 0) {
			out.push("taxonomies:");
			if (inlineVal) {
				out.push(`  tags: ${inlineVal}`);
			} else {
				out.push("  tags:");
				for (const item of listItems) {
					out.push(`  ${item}`);
				}
			}
		}
	}

	return out.join("\n");
}

function processFile(filePath) {
	const raw = fs.readFileSync(filePath, "utf8");
	const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
	if (!match) return false;

	const normalizedYaml = normalizeFrontmatter(match[1]);
	const body = match[2];
	const next = `---\n${normalizedYaml}\n---\n${body}`;
	if (next !== raw) {
		fs.writeFileSync(filePath, next, "utf8");
	}
	return true;
}

function collectMarkdownFiles(dir) {
	const files = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			files.push(...collectMarkdownFiles(full));
		} else if (entry.isFile() && entry.name.endsWith(".md") && entry.name !== "_index.md") {
			files.push(full);
		}
	}
	return files;
}

let processed = 0;
for (const dir of CONTENT_DIRS) {
	if (!fs.existsSync(dir)) continue;
	for (const full of collectMarkdownFiles(dir)) {
		if (processFile(full)) processed++;
	}
}

console.log(`Prepared ${processed} Markdown posts for Zola.`);
