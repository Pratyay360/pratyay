import fs from "node:fs";
import path from "node:path";

const CONTENT_DIRS = ["content/blog", "content/devlog", "content/notes"];
const DROP_KEYS = new Set(["isCJKLanguage", "headless"]);
const SUBSECTION_DEFAULTS = {
	sort_by: "date",
	page_template: "post.html",
	insert_anchor_links: "right",
};

function unquoteScalar(value) {
	return value.trim().replace(/^['"]|['"]$/g, "");
}

function normalizeFrontmatter(yamlBlock, isSectionIndex) {
	const lines = yamlBlock.split(/\r?\n/);
	const out = [];
	const tagLines = [];
	const presentKeys = new Set();
	let slug = null;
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
			presentKeys.add(key);

			if (DROP_KEYS.has(key)) {
				inSkippingBlock = true;
				continue;
			}

			if (key === "tags" && !hasTaxonomies) {
				inTags = true;
				tagLines.push(rest.trim());
				continue;
			}

			if (key === "slug") {
				slug = unquoteScalar(rest);
			}

			if (key === "date") {
				out.push(`date: ${unquoteScalar(rest)}`);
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

	if (isSectionIndex) {
		for (const [key, value] of Object.entries(SUBSECTION_DEFAULTS)) {
			if (!presentKeys.has(key)) {
				out.push(`${key}: ${value}`);
			}
		}
	}

	return { yaml: out.join("\n"), slug };
}

function collectMarkdownFiles(dir, rootDir = dir) {
	const files = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			files.push(...collectMarkdownFiles(full, rootDir));
		} else if (entry.isFile() && entry.name.endsWith(".md")) {
			const rel = path.relative(rootDir, full).replace(/\\/g, "/");
			// Skip root section _index.md (owned by this repo), but include nested _index.md
			if (rel === "_index.md") continue;
			files.push({ full, rel, isSectionIndex: entry.name === "_index.md" });
		}
	}
	return files;
}

function resolveZolaPath(sectionDir, rel, slug, isSectionIndex) {
	const sectionName = path.basename(sectionDir);
	const dirPart = path.dirname(rel).replace(/\\/g, "/");
	const prefix =
		dirPart === "." ? `/${sectionName}` : `/${sectionName}/${dirPart}`;
	if (isSectionIndex) {
		return `${prefix}/`;
	}
	const baseSlug = slug || path.basename(rel, ".md");
	return `${prefix}/${baseSlug}/`;
}

function buildRouteAliases(entries) {
	const aliasToTarget = new Map();
	const knownTargets = new Set();

	for (const entry of entries) {
		knownTargets.add(entry.zolaPath);
		const relNoExt = entry.rel.replace(/\.md$/, "");
		const sectionName = path.basename(entry.sectionDir);

		if (sectionName === "notes") {
			if (entry.isSectionIndex) {
				const dir = path.dirname(entry.rel).replace(/\\/g, "/");
				aliasToTarget.set(`/guides/${dir}`, entry.zolaPath);
			} else {
				aliasToTarget.set(`/guides/${relNoExt}`, entry.zolaPath);
			}
		} else if (sectionName === "blog" && !entry.isSectionIndex) {
			aliasToTarget.set(`/posts/${relNoExt}`, entry.zolaPath);
		} else if (sectionName === "devlog" && !entry.isSectionIndex) {
			aliasToTarget.set(`/devlogs/${relNoExt}`, entry.zolaPath);
		}
	}

	if (knownTargets.has("/notes/drawy/selfhost/")) {
		aliasToTarget.set("/projects/drawy", "/notes/drawy/selfhost/");
	} else if (knownTargets.has("/notes/drawy/")) {
		aliasToTarget.set("/projects/drawy", "/notes/drawy/");
	}

	return aliasToTarget;
}

function rewriteTargetUrl(rawUrl, aliasToTarget) {
	const splitIdx = rawUrl.search(/[?#]/);
	const pathname = splitIdx === -1 ? rawUrl : rawUrl.slice(0, splitIdx);
	const suffix = splitIdx === -1 ? "" : rawUrl.slice(splitIdx);
	const normalized =
		pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;

	const mapped = aliasToTarget.get(normalized);
	if (mapped) {
		return `${mapped}${suffix}`;
	}

	if (normalized.startsWith("/guides/")) {
		const rest = normalized.slice("/guides/".length);
		const hasExtension = /\.[A-Za-z0-9]+$/.test(rest);
		return `/notes/${rest}${hasExtension ? "" : "/"}${suffix}`;
	}

	return rawUrl;
}

function rewriteBodyLinks(body, aliasToTarget) {
	const lines = body.split(/\r?\n/);
	let activeFence = null;

	const rewritten = lines.map((line) => {
		const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
		if (fenceMatch) {
			const marker = fenceMatch[1];
			if (!activeFence) {
				activeFence = marker[0];
			} else if (marker[0] === activeFence) {
				activeFence = null;
			}
			return line;
		}
		if (activeFence) return line;

		// Preserve inline code spans while rewriting markdown and HTML links outside them
		return line
			.split(/(`[^`]*`)/g)
			.map((segment, index) => {
				if (index % 2 === 1) return segment;
				return segment
					.replace(
						/(\[[^\]]*\]\()(\/[^)\s"]+)((\s+"[^"]*")?\))/g,
						(_full, pre, url, post) => {
							return `${pre}${rewriteTargetUrl(url, aliasToTarget)}${post}`;
						},
					)
					.replace(
						/(<(?:a|img)\b[^>]*\b(?:href|src)=["'])(\/[^"']+)(["'])/gi,
						(_full, pre, url, post) => {
							return `${pre}${rewriteTargetUrl(url, aliasToTarget)}${post}`;
						},
					);
			})
			.join("");
	});

	return rewritten.join("\n");
}

const entries = [];
for (const dir of CONTENT_DIRS) {
	if (!fs.existsSync(dir)) continue;
	for (const item of collectMarkdownFiles(dir)) {
		const raw = fs.readFileSync(item.full, "utf8");
		const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
		if (!match) continue;

		const { yaml, slug } = normalizeFrontmatter(match[1], item.isSectionIndex);
		entries.push({
			...item,
			sectionDir: dir,
			raw,
			normalizedYaml: yaml,
			body: match[2],
			zolaPath: resolveZolaPath(dir, item.rel, slug, item.isSectionIndex),
		});
	}
}

const aliasToTarget = buildRouteAliases(entries);
let processed = 0;
let updated = 0;

for (const entry of entries) {
	const nextBody = rewriteBodyLinks(entry.body, aliasToTarget);
	const next = `---\n${entry.normalizedYaml}\n---\n${nextBody}`;
	if (next !== entry.raw) {
		fs.writeFileSync(entry.full, next, "utf8");
		updated++;
	}
	processed++;
}

console.log(
	`Prepared ${processed} Markdown posts for Zola (${updated} updated).`,
);
