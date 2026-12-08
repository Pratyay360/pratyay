---
title: "Forgit: Multi-Forge Git CLI Guides"
description: One CLI for GitHub, GitLab, Gitea, Forgejo, Bitbucket, and SourceHut. Install, configure tokens, and automate multi-forge workflows.
---

Forgit is a single CLI for every Git forge—GitHub, GitLab, Gitea, Forgejo, Bitbucket, and SourceHut. Instead of juggling `gh`, `glab`, `tea`, `hut`, and `fj`, you get one command set for repos, issues, pull requests, and releases.

```bash
forgit repos
forgit issue list
forgit prs
forgit repo create testrepo --instance github --public
```

## Guides

| Guide | Description |
|-------|-------------|
| [Forgit: one CLI for all Git forges](/guides/forgit/forgit-a-cli-for-all-the-gitforges) | What Forgit is, how to install it, and how it compares to forge-specific CLIs. |
| [Configure Forgit](/guides/forgit/config) | Point one config file at every forge and wire in tokens from password managers. |
| [Default behaviour](/guides/forgit/default-behaviour) | How commands fan out across all forges and how `--instance` narrows them. |

## Quick links

- [Install Forgit](/guides/forgit/forgit-a-cli-for-all-the-gitforges)
- [Write a config file](/guides/forgit/config)
- [Target a single forge](/guides/forgit/default-behaviour)

---

- [GitHub Releases](https://github.com/Pratyay360/forgit/releases)
- [Source on GitHub](https://github.com/Pratyay360/forgit)
