#!/usr/bin/env bash

set -euo pipefail

git clone --depth 1  https://github.com/Pratyay360/blogs_md.git /tmp/blogs_md

# curl -fsSL https://raw.githubusercontent.com/light-cms/md2smd/refs/heads/main/install.sh | sh

md2smd /tmp/blogs_md/*

rm -rf /tmp/blogs_md/*/*/*.md


mv /tmp/blogs_md/content/posts/* content/blog/
# mv /tmp/blogs_md/content/blog/* content/blog/
mv /tmp/blogs_md/content/devlogs/* content/devlog/
mv /tmp/blogs_md/content/notes/* content/notes/
