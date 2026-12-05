const fs = require("node:fs");
const path = require("node:path");

const SITE_URL = "https://www.pratyay.online";
const AUTHOR_NAME = "Pratyay Mustafi";
const LOGO_URL = `${SITE_URL}/fanzine.webp`;

function walk(dir, ext = ".html", files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, ext, files);
    else if (entry.name.endsWith(ext)) files.push(full);
  }
  return files;
}

function stripHtml(html) {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)));
}

const XML_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function decodeXmlEntities(str) {
  return str.replace(/&(amp|lt|gt|quot|apos);|&#(\d+);|&#x([0-9a-f]+);/gi, (match, named, dec, hex) => {
    if (named) return XML_ENTITIES[named.toLowerCase()] ?? match;
    if (dec) return String.fromCodePoint(Number(dec));
    return String.fromCodePoint(Number.parseInt(hex, 16));
  });
}

function encodeXmlEntities(str) {
  return str.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      case "'": return "&apos;";
      default: return ch;
    }
  });
}

/**
 * Unwraps <figure> elements nested inside <p> tags (emitted by Zine for SuperMD images)
 * so HTML5 parsers do not implicitly close <p> and leave stray </p> end tags.
 */
function unwrapFigureParagraphs(html) {
  let result = html;
  let prev;
  do {
    prev = result;
    result = result.replace(/(<p(?:\s[^>]*)?>)((?:(?!<\/?p(?:\s|>))[\s\S])*?)<\/p>/gi, (match, openTag, inner) => {
      const figMatch = inner.match(/^([\s\S]*?)(<figure\b[^>]*>[\s\S]*?<\/figure>)([\s\S]*)$/i);
      if (!figMatch) return match;
      const before = figMatch[1].trim();
      const figure = figMatch[2];
      const after = figMatch[3].trim();
      const parts = [];
      if (before) parts.push(`${openTag}${before}</p>`);
      parts.push(figure);
      if (after) parts.push(`${openTag}${after}</p>`);
      return parts.join("");
    });
  } while (result !== prev);
  return result;
}

function toAbsoluteUrl(pathOrUrl) {
  if (!pathOrUrl) return null;
  try {
    const resolved = new URL(pathOrUrl.trim(), SITE_URL);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return null;
    return resolved.href;
  } catch {
    return null;
  }
}

function generateBreadcrumbs(urlPath, pageTitle) {
  const parts = urlPath.replace(/^\/|\/$/g, "").split("/").filter(Boolean);
  if (parts.length === 0) return null;

  const homeUrl = toAbsoluteUrl("/");
  if (!homeUrl) return null;

  const items = [
    {
      "@type": "ListItem",
      "position": 1,
      "name": "Home",
      "item": homeUrl
    }
  ];

  let currentPath = "";
  for (let i = 0; i < parts.length; i++) {
    const segment = parts[i];
    currentPath += `/${segment}`;
    const isLast = i === parts.length - 1;
    let name = segment.charAt(0).toUpperCase() + segment.slice(1);

    if (segment === "blog") name = "Blog";
    else if (segment === "devlog") name = "Devlog";
    else if (segment === "notes") name = "Notes";
    else if (segment === "contactme") name = "Contact";
    else if (isLast && pageTitle) name = pageTitle;

    const listItem = {
      "@type": "ListItem",
      "position": i + 2,
      "name": name
    };

    // Google's Breadcrumb spec treats "item" as optional on the final ListItem
    // (defaulting to the containing page URL) and validates intermediate "item" URLs.
    if (!isLast) {
      const itemUrl = toAbsoluteUrl(`${currentPath}/`);
      if (!itemUrl) return null;
      listItem.item = itemUrl;
    }

    items.push(listItem);
  }

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items
  };
}

let count = 0;
for (const file of walk("public", ".html")) {
  count++;
  let html = fs.readFileSync(file, "utf8");
  const relPath = path.relative("public", file);
  const urlPath = "/" + relPath.replace(/index\.html$/, "").replace(/\\/g, "/");

  // 0. Unwrap <figure> elements nested inside <p> tags
  html = unwrapFigureParagraphs(html);

  // 1. Fix external links with rel="noopener noreferrer"
  html = html.replace(/<a\b([^>]*?)>/g, (match, attrs) => {
    if (!/href=["']https?:\/\//i.test(attrs)) return match;
    // Don't modify internal links if host is matched
    if (/href=["']https?:\/\/(?:www\.)?pratyay\.online/i.test(attrs)) return match;

    if (!/rel=/i.test(attrs)) {
      return `<a${attrs} rel="noopener noreferrer">`;
    }
    return match.replace(/rel=["']([^"']*)["']/i, (relMatch, relVal) => {
      let tokens = relVal.trim() ? relVal.trim().split(/\s+/) : [];
      if (!tokens.includes("noopener")) tokens.push("noopener");
      if (!tokens.includes("noreferrer")) tokens.push("noreferrer");
      return `rel="${tokens.join(" ")}"`;
    });
  });

  // 2. Ensure <img> tags have alt attributes for accessibility & SEO
  html = html.replace(/<img\b((?:(?!alt=)[^>])*)>/gi, (match, attrs) => {
    return `<img${attrs} alt="">`;
  });

  // 3. Extract metadata for Schema.org JSON-LD
  const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
  let rawTitle = titleMatch ? decodeHtmlEntities(titleMatch[1].trim()) : "";
  let cleanTitle = rawTitle.replace(/\s*[-|]\s*Pratyay Mustafi.*$/i, "").trim();
  if (!cleanTitle) cleanTitle = rawTitle;

  const descMatch = html.match(/<meta\s+name=["']description["']\s+content=["'](.*?)["']/i);
  const description = descMatch ? decodeHtmlEntities(descMatch[1].trim()) : "";

  const canonicalMatch = html.match(/<link\s+rel=["']canonical["']\s+href=["'](.*?)["']/i);
  const canonicalUrl = toAbsoluteUrl(canonicalMatch ? canonicalMatch[1] : urlPath) || `${SITE_URL}${urlPath}`;

  const isNoindex = /<meta\s+name=["']robots["']\s+content=["'][^"']*noindex/i.test(html);

  const dateMatch = html.match(/<meta\s+property=["']article:published_time["']\s+content=["'](.*?)["']/i);
  const publishedDate = dateMatch ? dateMatch[1].trim() : "";

  const tagMatches = [...html.matchAll(/<meta\s+property=["']article:tag["']\s+content=["'](.*?)["']/gi)];
  const tags = tagMatches.map(m => decodeHtmlEntities(m[1].trim()));

  const jsonLdSnippets = [];

  // 4. Breadcrumb schema for non-root indexable pages (skip error/noindex pages)
  const is404 = urlPath === "/404/" || urlPath === "/404.html" || urlPath.startsWith("/404");
  if (urlPath !== "/" && urlPath !== "" && !is404 && !isNoindex) {
    const breadcrumbs = generateBreadcrumbs(urlPath, cleanTitle);
    if (breadcrumbs) {
      jsonLdSnippets.push(breadcrumbs);
    }
  }

  // 5. BlogPosting / Article schema for blog posts, notes, and devlog entries
  const isBlogPost = urlPath.startsWith("/blog/") && urlPath !== "/blog/" && html.includes('itemtype="https://schema.org/BlogPosting"');
  const isArticleNote = (urlPath.startsWith("/notes/") && urlPath !== "/notes/") || (urlPath.startsWith("/devlog/") && urlPath !== "/devlog/");
  if (isBlogPost || isArticleNote) {
    let wordCount = 0;
    const contentMatch = html.match(/<div class="(?:e-content|post)"[^>]*>([\s\S]*?)<\/div>/i);
    if (contentMatch) {
      const text = stripHtml(contentMatch[1]);
      wordCount = text.split(/\s+/).filter(Boolean).length;
    }

    const articleSchema = {
      "@context": "https://schema.org",
      "@type": isBlogPost ? "BlogPosting" : "Article",
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": canonicalUrl
      },
      "url": canonicalUrl,
      "headline": cleanTitle,
      "description": description || undefined,
      "image": LOGO_URL,
      "datePublished": publishedDate || undefined,
      "dateModified": publishedDate || undefined,
      "author": {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        "name": AUTHOR_NAME,
        "url": `${SITE_URL}/`
      },
      "publisher": {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        "name": AUTHOR_NAME,
        "url": `${SITE_URL}/`,
        "image": LOGO_URL
      },
      "inLanguage": "en-US",
      "keywords": tags.length > 0 ? tags.join(", ") : undefined,
      "wordCount": wordCount > 0 ? wordCount : undefined
    };

    jsonLdSnippets.push(articleSchema);
  }

  // Remove any previously injected SEO JSON-LD to prevent duplication on multiple runs
  html = html.replace(/\s*<!-- INJECTED_SEO_JSON_LD -->[\s\S]*?<!-- \/INJECTED_SEO_JSON_LD -->/g, "");
  html = html.replace(/\s*<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi, (match, jsonText) => {
    try {
      const parsed = JSON.parse(jsonText);
      const type = parsed && parsed["@type"];
      if (type === "BreadcrumbList" || type === "BlogPosting" || type === "Article") {
        return "";
      }
    } catch {
      // Leave unrelated or malformed non-injected scripts untouched
    }
    return match;
  });

  // Inject JSON-LD before </head> if any snippets exist
  if (jsonLdSnippets.length > 0) {
    const scripts = jsonLdSnippets
      .map(s => `\t<script type="application/ld+json">\n${JSON.stringify(s, null, 2)}\n\t</script>`)
      .join("\n");
    const wrapped = `\n<!-- INJECTED_SEO_JSON_LD -->\n${scripts}\n<!-- /INJECTED_SEO_JSON_LD -->\n`;
    html = html.replace("</head>", `${wrapped}</head>`);
  }

  fs.writeFileSync(file, html);
}

let rssCount = 0;
for (const xmlFile of walk("public", ".xml")) {
  const xml = fs.readFileSync(xmlFile, "utf8");
  if (!/<rss\b/i.test(xml)) continue;
  const fixedXml = xml.replace(/<description>([\s\S]*?)<\/description>/gi, (_, inner) => {
    const decoded = decodeXmlEntities(inner);
    const unwrapped = unwrapFigureParagraphs(decoded);
    return `<description>${encodeXmlEntities(unwrapped)}</description>`;
  });
  if (fixedXml !== xml) {
    fs.writeFileSync(xmlFile, fixedXml);
  }
  rssCount++;
}

console.log(`SEO Enhancement & External Link Audit: Processed ${count} HTML files and ${rssCount} RSS XML files in public/.`);
