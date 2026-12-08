---
title: Forgit Multi Forge configuration
date: 2026-11-25T18:15:17.912Z
updated: '2026-12-02T00:00:00Z'
description: Learn how Forgit runs commands across all configured Git forges in parallel by default and how to target a single forge with --instance.
draft: false
taxonomies:
  tags:
    - cli
    - forgit
    - go
    - open-source
    - git
    - github
    - gitlab
    - gitea
    - forgejo
---

By default, Forgit runs an action against all configured forges in parallel. Every forge that has a token in `$HOME/.config/forgit/config.toml` takes part, so one command can list or create repositories across GitHub, GitLab, Codeberg, and self-hosted instances at once.

## Targeted operations on a single forge

Pass `--instance <forge>` to run the action on one forge only:

```bash
forgit repo create testrepo --instance github --public
```

`--instance` accepts a built-in forge name (`github`, `gitlab`, `forgejo`, `bitbucket`, `sourcehut`) or the `name` of any custom `[[instance]]` from your config.

## Related

- [Configure Forgit](/guides/forgit/config) — define forges, password manager commands, and custom instances
- [Forgit: one CLI for all Git forges](/guides/forgit/forgit-a-cli-for-all-the-gitforges) — installation and CLI comparison
