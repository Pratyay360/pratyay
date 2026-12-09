#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

REPO_URL="${BLOGS_MD_REPO:-https://github.com/Pratyay360/blogs_md.git}"
TMP_CLONE_DIR=""

cleanup() {
	if [ -n "$TMP_CLONE_DIR" ] && [ -d "$TMP_CLONE_DIR" ]; then
		rm -rf "$TMP_CLONE_DIR"
	fi
}
trap cleanup EXIT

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

	TMP_CLONE_DIR="$(mktemp -d "${TMPDIR:-/tmp}/blogs_md.XXXXXX")"
	local clone_err
	if clone_err="$(git clone --depth 1 "$REPO_URL" "$TMP_CLONE_DIR" 2>&1)"; then
		printf '%s\n' "$TMP_CLONE_DIR"
		return 0
	fi

	if [ -d "blogs_md/content" ]; then
		echo "Warning: failed to clone $REPO_URL; using local blogs_md/ directory." >&2
		printf '%s\n' "blogs_md"
		return 0
	fi

	echo "Error: failed to clone $REPO_URL and no local blogs_md/content directory found." >&2
	printf '%s\n' "$clone_err" >&2
	return 1
}

clean_content_dir() {
	local dir="$1"
	mkdir -p "$dir"
	find "$dir" -mindepth 1 -maxdepth 1 ! -name '_index.md' -exec rm -rf {} +
}

copy_markdown_tree() {
	local src_dir="$1"
	local dest_dir="$2"
	[ -d "$src_dir" ] || return 0

	while IFS= read -r -d '' file; do
		local rel="${file#"$src_dir/"}"
		mkdir -p "$dest_dir/$(dirname "$rel")"
		cp "$file" "$dest_dir/$rel"
	done < <(find "$src_dir" \( -type f -o -type l \) -name '*.md' ! -path "$src_dir/_index.md" -print0)
}

SRC_DIR="$(resolve_source_dir)"

clean_content_dir "content/blog"
clean_content_dir "content/devlog"
clean_content_dir "content/notes"

copy_markdown_tree "$SRC_DIR/content/posts" "content/blog"
copy_markdown_tree "$SRC_DIR/content/devlogs" "content/devlog"
copy_markdown_tree "$SRC_DIR/content/notes" "content/notes"
copy_markdown_tree "$SRC_DIR/content/guides" "content/notes"

node scripts/prepare-posts.mjs
