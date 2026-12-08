---
title: "Forgit: One CLI for All Git Forges"
description: Install and use Forgit to manage repositories, issues, and pull requests across GitHub, GitLab, Gitea, Forgejo, Bitbucket, and SourceHut.
date: 2026-11-19T15:35:35.000Z
updated: '2026-12-02T00:00:00Z'
draft: false
slug: forgit-a-cli-for-all-the-gitforges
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
    - sourcehut
---

Managing code across multiple Git forges can already be done with a single CLI—[Git](https://git-scm.com/)—so why use 10 different tools like `gh`, `glab`, `fj`, and `hut` just to interact with issues, PRs, and repositories?

Forgit solves this: one CLI and one command set for all your Git forges.

```bash
forgit repos
forgit issue list
forgit prs
forgit repo create testrepo --instance github --public
forgit repo delete --instance gitlab --owner pratyay360 testrepo
```

## Installation

Pick your package manager:

#### [mise](https://mise.jdx.dev/)

```bash
mise use github:github.com/pratyay360/forgit@latest
```

#### [Homebrew](https://brew.sh/)

```bash
brew trust --cask pratyay360/tap/forgit
brew install pratyay360/tap/forgit
```

#### [Scoop (Windows)](https://scoop.sh/)

```powershell
scoop bucket add pratyay360 https://github.com/Pratyay360/scoop-bucket
scoop install pratyay360/forgit
```

#### [WinGet (Windows)](https://learn.microsoft.com/en-us/windows/package-manager/)

```powershell
winget install pratyay360.forgit
```

#### [Stew](https://stew.sh/)

```bash
stew install pratyay360/forgit
```

#### Direct download

[Latest release on GitHub](https://github.com/Pratyay360/forgit/releases)

[![Forgit multi-forge CLI terminal demo on asciinema](https://asciinema.org/a/1273284.svg)](https://asciinema.org/a/1273284)

## Configuration

One `$HOME/.config/forgit/config.toml` file defines all your forges (see the full [Configure Forgit guide](/guides/forgit/config)):

```toml
## $HOME/.config/forgit/config.toml

[github]
token = "echo $GITHUB_PAT"

[gitlab]
url = "https://gitlab.com"
token = "echo $GITLAB_PAT"

[forgejo]
url = "https://codeberg.org"
token = "echo $CODEBERG_PAT"

[bitbucket]
token = "echo $BITBUCKET_PAT"
username = "pratyaymustafi@outlook.com" # bitbucket registered email

[sourcehut]
token = "echo $SOURCE_HUT_PAT"

[[instance]]
name = "gitgud"
type = "gitlab"
url = "https://gitgud.io"
token = "echo $GITGUD_PAT"
```

## Comparison: Forgit vs. forge-specific CLIs

| Task               | `gh`                             | `glab`                             | `fj`                                   | `forgit`                                                                  |
| ------------------ | -------------------------------- | ---------------------------------- | -------------------------------------- | ------------------------------------------------------------------------- |
| List repos         | `gh repo list`                   | `glab repo list`                   | `fj repo list --hostname codeberg.org` | `forgit repos`                                                            |
| Auth per forge | `gh auth login`                  | `glab auth login`                  | `fj auth login`                        | One config file                                                           |
| Create repo        | `gh repo create test --public`   | `glab repo create demo --public`   | `fj repo create test --public`         | `forgit repo create --instance bitbucket --owner pratyaymustafi testrepo` |
| Delete repo        | `gh repo delete Pratyay360/test` | `glab repo delete Pratyay360/demo` | `fj repo delete <owner>/<repo>`        | `forgit repo delete --instance sourcehut pratyaymustafi/testrepo`         |

## Next Steps

- [Configure Forgit](/guides/forgit/config) — pull tokens dynamically from `rbw`, `doppler`, or `pass`.
- [Default behaviour of Forgit](/guides/forgit/default-behaviour) — parallel fan-out across forges and `--instance` targeting.

## Contributing

Forgit uses [mise](https://mise.jdx.dev/) during development to keep tooling identical across machines:

```bash
git clone https://github.com/Pratyay360/forgit
cd forgit
mise deps
mise run test
```

[Open an issue or pull request on GitHub](https://github.com/Pratyay360/forgit)—contributions are always welcome.
