#!/usr/bin/env bash

set -euo pipefail

SRC_DIR="/tmp/blogs_md"
rm -rf "$SRC_DIR"
if ! git clone --depth 1 https://github.com/Pratyay360/blogs_md.git "$SRC_DIR" 2>/dev/null; then
	if [ -d "blogs_md/content" ]; then
		echo "Using local blogs_md submodule."
		SRC_DIR="blogs_md"
	else
		echo "Error: failed to clone blogs_md and no local blogs_md/content directory found." >&2
		exit 1
	fi
fi

mkdir -p content/blog content/devlog content/notes

find content/blog -maxdepth 1 \( -type f -o -type l \) -name '*.md' ! -name '_index.md' -delete
find content/devlog -maxdepth 1 \( -type f -o -type l \) -name '*.md' ! -name '_index.md' -delete
find content/notes -mindepth 1 -maxdepth 1 ! -name '_index.md' -exec rm -rf {} +

find "$SRC_DIR/content/posts" -maxdepth 1 -name '*.md' ! -name '_index.md' -exec cp {} content/blog/ \;
find "$SRC_DIR/content/devlogs" -maxdepth 1 -name '*.md' ! -name '_index.md' -exec cp {} content/devlog/ \;
find "$SRC_DIR/content/notes" -maxdepth 1 -name '*.md' ! -name '_index.md' -exec cp {} content/notes/ \;
if [ -d "$SRC_DIR/content/guides" ]; then
	find "$SRC_DIR/content/guides" \( -type f -o -type l \) -name '*.md' ! -path "$SRC_DIR/content/guides/_index.md" -print0 | while IFS= read -r -d '' file; do
		rel="${file#"$SRC_DIR/content/guides/"}"
		mkdir -p "content/notes/$(dirname "$rel")"
		cp "$file" "content/notes/$rel"
	done
fi


node scripts/prepare-posts.mjs
