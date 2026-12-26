#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

REPO_URL="${BLOGS_MD_REPO:-https://github.com/Pratyay360/blogs_md.git}"
CACHE_DIR="${BLOGS_MD_CACHE_DIR:-$ROOT_DIR/.cache/blogs_md}"

resolve_source_dir() {
	if [ -n "${BLOGS_MD_DIR:-}" ]; then
		if [ -d "$BLOGS_MD_DIR/content" ]; then
			echo "Using BLOGS_MD_DIR: $BLOGS_MD_DIR" >&2
			printf '%s\n' "$BLOGS_MD_DIR"
			return 0
		fi
		echo "Error: BLOGS_MD_DIR ($BLOGS_MD_DIR) has no content/ directory." >&2
		return 1
	fi

	local git_err=""
	if [ -d "$CACHE_DIR/.git" ]; then
		git -C "$CACHE_DIR" remote set-url origin "$REPO_URL" 2>/dev/null || true
		if git_err="$(git -C "$CACHE_DIR" fetch --depth 1 origin 2>&1)" &&
			git_err="$(git -C "$CACHE_DIR" reset --hard FETCH_HEAD 2>&1)" &&
			[ -d "$CACHE_DIR/content" ]; then
			printf '%s\n' "$CACHE_DIR"
			return 0
		fi
		if [ -d "$CACHE_DIR/content" ]; then
			echo "Warning: failed to update cached $REPO_URL; using existing cache at $CACHE_DIR." >&2
			printf '%s\n' "$CACHE_DIR"
			return 0
		fi
		rm -rf "$CACHE_DIR"
	fi

	rm -rf "$CACHE_DIR"
	mkdir -p "$(dirname "$CACHE_DIR")"
	if git_err="$(git clone --depth 1 "$REPO_URL" "$CACHE_DIR" 2>&1)"; then
		printf '%s\n' "$CACHE_DIR"
		return 0
	fi

	if [ -d "blogs_md/content" ]; then
		echo "Warning: failed to clone $REPO_URL; using local blogs_md/ directory." >&2
		printf '%s\n' "blogs_md"
		return 0
	fi

	echo "Error: failed to clone $REPO_URL and no local blogs_md/content directory found." >&2
	printf '%s\n' "$git_err" >&2
	return 1
}

clean_content_dir() {
	local dir="$1"
	mkdir -p "$dir"
	find "$dir" -mindepth 1 -maxdepth 1 ! -name '_index.md' -exec rm -rf {} +
}

# blogs_md uses Hugo-style top-level `tags`, which Zola ignores. Move them
# under `taxonomies` so Zola generates /tags/ and individual term pages.
normalize_front_matter() {
	local file="$1"
	local first_line=""
	IFS= read -r first_line < "$file" || return 0

	if [[ "$first_line" == "---" ]]; then
		local -a fm=()
		local line delim_line=0 n=0
		while IFS= read -r line || [[ -n "$line" ]]; do
			n=$((n + 1))
			if (( n == 1 )); then
				continue
			fi
			if [[ "$line" == "---" ]]; then
				delim_line=$n
				break
			fi
			fm+=("$line")
		done < "$file"
		(( delim_line > 0 )) || return 0

		for line in "${fm[@]}"; do
			[[ "$line" =~ ^taxonomies: ]] && return 0
		done

		local tmp in_tags=0 converted=0
		tmp="$(mktemp)"
		{
			printf '%s\n' "---"
			for line in "${fm[@]}"; do
				if (( in_tags )); then
					if [[ "$line" =~ ^[[:space:]]+-[[:space:]] || "$line" =~ ^[[:space:]]+$ ]]; then
						printf '  %s\n' "$line"
						continue
					fi
					in_tags=0
				fi
				if [[ "$line" =~ ^tags:[[:space:]]*$ ]]; then
					printf 'taxonomies:\n  tags:\n'
					in_tags=1
					converted=1
				elif [[ "$line" =~ ^tags: ]]; then
					printf 'taxonomies:\n  %s\n' "$line"
					converted=1
				else
					printf '%s\n' "$line"
				fi
			done
			printf '%s\n' "---"
			tail -n +"$((delim_line + 1))" "$file"
		} > "$tmp"
		if (( converted )); then
			cat "$tmp" > "$file"
		fi
		rm -f "$tmp"
	fi
}

copy_markdown_tree() {
	local src_dir="$1"
	local dest_dir="$2"
	[ -d "$src_dir" ] || return 0

	while IFS= read -r -d '' file; do
		local rel="${file#"$src_dir/"}"
		mkdir -p "$dest_dir/$(dirname "$rel")"
		cp "$file" "$dest_dir/$rel"
		normalize_front_matter "$dest_dir/$rel"
	done < <(find "$src_dir" \( -type f -o -type l \) -name '*.md' ! -path "$src_dir/_index.md" -print0)
}

SRC_DIR="$(resolve_source_dir)"

clean_content_dir "content/blog"
clean_content_dir "content/devlog"
clean_content_dir "content/notes"

copy_markdown_tree "$SRC_DIR/content/posts" "content/blog"
copy_markdown_tree "$SRC_DIR/content/devlogs" "content/devlog"
copy_markdown_tree "$SRC_DIR/content/notes" "content/notes"
