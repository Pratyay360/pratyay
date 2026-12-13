// Fill [data-views-path] slots with GoatCounter pageview counts.
// Counts come from the public visitor counter: <endpoint>counter/<path>.json
// Uses localStorage stale-while-revalidate caching and in-flight deduplication
// so archive navigation renders immediately without redundant network requests.
(() => {
	const script = document.querySelector("script[data-goatcounter]");
	const endpoint = script?.dataset.goatcounter;
	if (!endpoint) return;

	const base = endpoint.replace(/count\/?$/, "counter/");
	const targets = Array.from(
		document.querySelectorAll(".view-count[data-views-path]"),
	);
	if (targets.length === 0) return;

	const CACHE_PREFIX = "gc:views:v1:";
	const FRESH_TTL_MS = 15 * 60 * 1000;
	const MAX_STALE_MS = 24 * 60 * 60 * 1000;
	const inflight = new Map();

	const readCache = (path) => {
		try {
			const item = localStorage.getItem(`${CACHE_PREFIX}${path}`);
			if (!item) return null;
			const parsed = JSON.parse(item);
			if (
				!parsed ||
				typeof parsed.count !== "number" ||
				!Number.isFinite(parsed.count) ||
				parsed.count < 0 ||
				typeof parsed.raw !== "string" ||
				typeof parsed.ts !== "number"
			) {
				return null;
			}
			const age = Date.now() - parsed.ts;
			if (age < 0 || age > MAX_STALE_MS) {
				localStorage.removeItem(`${CACHE_PREFIX}${path}`);
				return null;
			}
			return {
				count: parsed.count,
				raw: parsed.raw,
				fresh: age < FRESH_TTL_MS,
			};
		} catch {
			return null;
		}
	};

	const writeCache = (path, count, raw) => {
		try {
			localStorage.setItem(
				`${CACHE_PREFIX}${path}`,
				JSON.stringify({ count, raw, ts: Date.now() }),
			);
		} catch {
			// Ignore storage quota or private-mode restrictions.
		}
	};

	const applyCount = (element, { count, raw }) => {
		element.textContent = `${raw} ${count === 1 ? "view" : "views"}`;
		element.setAttribute("title", `${raw} page views via GoatCounter`);
	};

	const fetchCount = (path) => {
		if (inflight.has(path)) return inflight.get(path);

		const promise = (async () => {
			try {
				const response = await fetch(
					`${base}${encodeURIComponent(path)}.json`,
					{ headers: { Accept: "application/json" } },
				);
				// GoatCounter returns HTTP 404 for paths with 0 views, but still supplies JSON: {"count_unique":"0", "count":"0"}
				if (response.status !== 200 && response.status !== 404) return null;

				const data = await response.json();
				const raw = String(data.count ?? "0");
				const count = Number(raw.replace(/,/g, ""));
				if (!Number.isFinite(count) || count < 0) return null;

				writeCache(path, count, raw);
				return { count, raw };
			} catch {
				// Counts are supplementary; a failed request leaves the slot empty or stale.
				return null;
			} finally {
				inflight.delete(path);
			}
		})();

		inflight.set(path, promise);
		return promise;
	};

	const toFetch = [];
	for (const element of targets) {
		let path = element.dataset.viewsPath || window.location.pathname;
		if (!path) continue;
		if (!path.startsWith("/")) path = `/${path}`;

		const cached = readCache(path);
		if (cached) {
			applyCount(element, cached);
			if (cached.fresh) continue;
		}
		toFetch.push({ element, path });
	}

	if (toFetch.length === 0) return;

	let index = 0;
	const worker = async () => {
		while (index < toFetch.length) {
			const { element, path } = toFetch[index++];
			const data = await fetchCount(path);
			if (data) applyCount(element, data);
		}
	};
	worker();
	if (toFetch.length > 1) worker();
})();
