---
title: "Drawy Privacy & Security"
description: Understand what Drawy stores (usernames, salted password hashes, 50 canvas snapshots), how image uploads work, and how to delete your data.
slug: privacy-and-security
date: 2026-11-04T18:43:35.221Z
updated: 2026-12-02T00:00:00Z
draft: false
taxonomies:
  tags:
    - drawy
    - privacy
    - security
    - cloudflare
---

Drawy keeps your drawings private by default. Here is what that means.

## What is stored

- Your account: username and salted password hash. The original password is never stored and cannot be recovered.
- Your canvases: content, title, and version history, capped at the newest 50 snapshots per canvas.
- Sharing settings: usernames a canvas is shared with, and whether its public link is enabled.

## What is not stored

- No email address is required or collected.
- No advertising cookies, and nothing is sold to advertisers.
- No third-party analytics profile is built about you.

## Images

Pasted or uploaded images are sent to an external image host; only the resulting URL is saved with the canvas. Content already on that host is outside our control—contact us via [email](mailto:pratyaymustafi@outlook.com) for takedowns. Self-hosters can keep images on their own infrastructure by replacing the upload call in `src/lib/s3.ts`.

## Libraries

Saved libraries and library items live in your browser's local storage, not on the server. They are not tied to your account and do not follow you to another device.

## Error monitoring

Sentry collects error and performance data, including sampled session replays, to diagnose problems.

## Reporting a vulnerability

Report security issues through [GitHub issues](https://github.com/Pratyay360/drawy/issues). Include steps to reproduce.

## Related

- [Sharing and collaboration](/guides/drawy/sharing) — who can see a canvas
- [Self-hosting Drawy](/guides/drawy/selfhost) — keep data on your own database

![Drawy privacy settings and canvas workspace screenshot](https://i.ibb.co/TBKGbjM1/Screenshot-2026-11-04-at-17-05-26-Drawy-png.png)
