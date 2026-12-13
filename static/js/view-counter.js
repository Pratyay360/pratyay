// Pageview counter using GoatCounter's public counter endpoint.
//
// The path is rendered into the markup with data-path (Zine's $page.link()),
// so the count always matches the path the tracking pixel reports.
//
// GoatCounter replies 404 for paths that have no hits yet, but the body is
// still valid JSON ({"count": "0", "count_unique": "0"}), so the body must be
// parsed before the status is treated as a failure. Otherwise new posts would
// never show a count.
(() => {
	const el = document.querySelector("[data-view-counter]");
	if (!el) return;

	let path = el.dataset.path || window.location.pathname;
	if (!path.startsWith("/")) path = `/${path}`;

	const CACHE_KEY = `gc:views:v1:${path}`;
	const FRESH_TTL_MS = 15 * 60 * 1000;
	const MAX_STALE_MS = 24 * 60 * 60 * 1000;

	const render = (count) => {
		const output = el.querySelector("[data-views]");
		if (output) output.textContent = count.toLocaleString();

		const label = el.querySelector("[data-views-label]");
		if (label) label.textContent = count === 1 ? "view" : "views";

		el.hidden = false;
	};

	const readCache = () => {
		try {
			const item = localStorage.getItem(CACHE_KEY);
			if (!item) return null;
			const parsed = JSON.parse(item);
			if (
				!parsed ||
				typeof parsed.count !== "number" ||
				!Number.isFinite(parsed.count) ||
				parsed.count < 0 ||
				typeof parsed.ts !== "number"
			) {
				return null;
			}
			const age = Date.now() - parsed.ts;
			if (age < 0 || age > MAX_STALE_MS) {
				localStorage.removeItem(CACHE_KEY);
				return null;
			}
			return { count: parsed.count, fresh: age < FRESH_TTL_MS };
		} catch {
			return null;
		}
	};

	const cached = readCache();
	if (cached) {
		render(cached.count);
		if (cached.fresh) return;
	}

	const url = `https://pratyay.goatcounter.com/counter/${encodeURIComponent(path)}.json`;

	fetch(url)
		.then((res) =>
			res.json().catch(() => Promise.reject(new Error(`HTTP ${res.status}`))),
		)
		.then((data) => {
			const count = Number(String(data.count).replace(/[^\d]/g, ""));
			if (!Number.isFinite(count) || count < 0) {
				throw new Error("invalid count");
			}

			try {
				localStorage.setItem(
					CACHE_KEY,
					JSON.stringify({
						count,
						raw: count.toLocaleString(),
						ts: Date.now(),
					}),
				);
			} catch {
				// Ignore storage quota or private-mode restrictions.
			}

			render(count);
		})
		.catch(() => {
			// Only leave the counter hidden when GoatCounter is genuinely
			// unreachable or public counts are disabled (and nothing cached).
			if (!cached) el.hidden = true;
		});
})();
