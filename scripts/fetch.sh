#!/usr/bin/env bash

set -euo pipefail

rm -rf /tmp/blogs_md
git clone --depth 1 https://github.com/Pratyay360/blogs_md.git /tmp/blogs_md

find content/blog -maxdepth 1 -type f -name '*.md' ! -name '_index.md' -delete
find content/devlog -maxdepth 1 -type f -name '*.md' ! -name '_index.md' -delete
find content/notes -maxdepth 1 -type f -name '*.md' ! -name '_index.md' -delete

cp -r /tmp/blogs_md/content/posts/* content/blog/
cp -r /tmp/blogs_md/content/devlogs/* content/devlog/
cp -r /tmp/blogs_md/content/notes/* content/notes/

node scripts/prepare-posts.mjs
