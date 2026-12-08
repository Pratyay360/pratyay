---
title: 'ensor: Secret Detection, Redaction & Env CLI'
description: >-
  ensor is an open-source Go CLI that detects hardcoded secrets, redacts them
  into .env placeholders interactively, and converts .env, JSON, YAML, and TOML.
date: '2026-11-17T10:25:51.812Z'
updated: '2026-12-02T00:00:00Z'
draft: false
weight: 3
slug: ensor
taxonomies:
  tags:
    - cli
    - security
    - devops
    - go
    - secret
    - open-source
---

Hardcoded secrets in codebases (API keys, database URLs, tokens) are a top cause of breaches. Most tools scan and stop there—you still have to manually rotate secrets and update `.env` Files.

*ensor* Detects and redacts secrets in one interactive flow. It extracts discovered credentials into a `.env` File and replaces them with configurable placeholders across your project.

```bash
# Install
mise use github:github.com/pratyay360/ensor@latest
# or: brew install pratyay360/tap/ensor

ensor
```

## Why ensor?


| Problem                | ensor Approach                              |
| ---------------------- | ------------------------------------------- |
| Scanners only detect   | Detects and remediates in one pass          |
| Manual .env management | Auto-generates `.env` with descriptive keys |
| Format fragmentation   | Converts `.env` ↔ JSON ↔ YAML ↔ TOML        |
| CI/CD integration      | Non-interactive JSON mode for pipelines     |
| False positive fatigue | Interactive review before redaction         |


## Key Features

- 50+ secret patterns: AWS, GitHub, Slack, Stripe, JWT, private keys, database URLs, and generic high-entropy strings.
- Interactive redaction: TUI prompts for each piece of finding—accept the suggested key name, customize it, or skip.
- Smart `.env` Mapping: If a detected value matches existing `.env` Entry, ensor reuses that key automatically.
- Zero configuration by default.
- Format conversion: `ensor convert` converts `.env` ↔ JSON ↔ YAML ↔ TOML.
- Safe defaults: Skips `.env*`, `.git/*`, `node_modules/`, and `vendor/` By default.
- CI/CD ready: `ensor scan --json` For automated pipeline integration.

## Installation


| Method          | Command                                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| mise            | `mise use github:github.com/pratyay360/ensor@latest`                                                                           |
| Homebrew        | `brew tap pratyay360/tap && brew install pratyay360/tap/ensor`                                                                 |
| Go install      | `go install github.com/pratyay360/ensor@latest`                                                                                |
| Shell script    | `curl -sSL https://raw.githubusercontent.com/Pratyay360/ensor/main/install.sh \| sh`                                           |
| goblin          | `curl -sf http://goblin.run/github.com/pratyay360/ensor \| PREFIX=~/.local/bin sh`                                             |
| Scoop (Windows) | `scoop bucket add pratyay360 https://github.com/pratyay360/scoop-bucket && scoop install pratyay360/ensor`                     |
| Stew            | `stew install pratyay360/ensor`                                                                                                |
| Prebuilt        | [GitHub Releases](https://github.com/Pratyay360/ensor/releases) — `.deb`, `.rpm`, `.apk`, Linux/macOS/Windows/FreeBSD binaries |


## Usage

### Scan &amp; redact (interactive)

```bash
ensor
```

### Convert environment formats

```bash
# .env → JSON
ensor convert .env env.json

# JSON → YAML
ensor convert env.json env.yaml

# YAML → TOML
ensor convert env.yaml env.toml
```

### How It Works

1. Scan — Walks project files (respects `.gitignore` and configurable skip paths).
2. Detect — Runs the gitleaks/betterleaks engine plus custom patterns.
3. Map or prompt:
   - Match found in `.env`? Reuses the existing key.
   - New secret? Suggests a name (e.g., `STRIPE_SECRET_KEY`) or prompts you.
4. Redact — Replaces the hardcoded value with a `{KEY}` placeholder.
5. Store — Writes secrets to `.env` (or your specified format).

## Demo


| Demo                     | Link                                                   |
| ------------------------ | ------------------------------------------------------ |
| Video walkthrough        | [YouTube](https://www.youtube.com/watch?v=3d1xLYkeVsA) |
| Secret scan &amp; redact | [asciinema](https://asciinema.org/a/1264776)           |
| Env file conversion      | [asciinema](https://asciinema.org/a/1264777)           |


## Best Practices

- Run `ensor` before committing changes that may include credentials.
- Keep generated `.env` files out of version control (add them to `.gitignore`).
- Review redactions to confirm placeholders match your app's configuration.
- Use `ensor convert` when migrating configuration formats across tools and projects.

## Comparison: ensor vs. gitleaks vs. trufflehog


| Feature               | ensor               | gitleaks | trufflehog |
| --------------------- | ------------------- | -------- | ---------- |
| Detection             | ✅ (gitleaks engine) | ✅        | ✅          |
| Interactive redaction | ✅                   | ❌        | ❌          |
| Auto .env generation  | ✅                   | ❌        | ❌          |
| Format conversion     | ✅                   | ❌        | ❌          |
| TUI/Interactive       | ✅ (Bubble Tea)      | ❌        | ❌          |
| CI/CD JSON output     | ✅                   | ✅        | ✅          |
| Custom patterns       | ✅                   | ✅        | ✅          |


## Built With

- Go — Single binary, cross-platform
- Bubble Tea — Terminal UI framework
- Huh — Forms and prompts for TUI
- gitleaks / betterleaks — Detection engine
- Cobra — CLI structure

## Links

- GitHub: [https://github.com/Pratyay360/ensor](https://github.com/Pratyay360/ensor)
- Releases: [https://github.com/Pratyay360/ensor/releases](https://github.com/Pratyay360/ensor/releases)
- Issues: [https://github.com/Pratyay360/ensor/issues](https://github.com/Pratyay360/ensor/issues)
- Discussions: [https://github.com/Pratyay360/ensor/discussions](https://github.com/Pratyay360/ensor/discussions)
- License: Apache 2.0

[![ensor interactive secret scanning and redaction asciicast](https://asciinema.org/a/1270301.svg)](https://asciinema.org/a/1270301)

[![ensor environment file conversion asciicast](https://asciinema.org/a/1270303.svg)](https://asciinema.org/a/1270303)

[![ensor CLI secret remediation workflow asciicast](https://asciinema.org/a/1270273.svg)](https://asciinema.org/a/1270273)

[![ensor CLI video walkthrough on YouTube](https://img.youtube.com/vi/3d1xLYkeVsA/hqdefault.jpg)](https://www.youtube.com/watch?v=3d1xLYkeVsA "ensor cli")
