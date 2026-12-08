---
title: Drawy Self Hostable Excalidraw built for cloudflare's edge
description: >-
  Drawy is a self hostable, collaborative Excalidraw whiteboard with live
  cursors Cloudflare Workers.
date: '2026-11-19T14:41:56Z'
updated: '2026-12-02T00:00:00Z'
draft: false
slug: drawy
taxonomies:
  tags:
    - excalidraw
    - self-hosting
    - drawy
    - collaboration
    - whiteboard
    - open-source
    - cloudflare
    - workers
    - durable
---
Drawy is a shared, self hostable drawing workspace powered by Excalidraw. It includes the full Excalidraw editor an infinite canvas, shapes, arrows, freehand tools, frames, and images alongside team collaboration features: live cursors, shared canvases, version history, and reusable shape libraries.

For step by step user walkthroughs, see the [Drawy Guides](/guides/drawy). If you want an offline desktop app instead of a web workspace, check out [DrawX](/guides/drawx).

## Quick Start

### 1. Create an Account

No email required just pick a username and password.

```bash
# Open the hosted version
open https://drawy.pratyay.online/login

# Or self-host (see Self-Hosting section below)
```

- Usernames : letters, numbers, underscores, and hyphens (lowercased automatically)

### 2. Start a canvas

Click New canvas in the sidebar. Canvases group by last edit date so recent work stays visible.

Drawy autosaves as you draw. After a short pause the header shows Saved The Save button in the editor header forces an immediate save. See [Getting Started with Drawy](/guides/drawy/getting-started) for exporting `.excalidraw`, PNG, and SVG files.

### 3. Share &amp; collaborate

Open Share canvas to choose access (see the [Sharing &amp; Collaboration guide](/guides/drawy/sharing) for full details):


| Option             | Who can open         | Best for                                          |
| ------------------ | -------------------- | ------------------------------------------------- |
| Private (default)  | Only you             | Work in progress                                  |
| Invite by username | Specific Drawy user  | Editing together in real time                     |
| Read-only link     | Anyone with the link | Publishing finished drawings, collecting feedback |


Revoke access anytime without deleting the canvas.

## Core Features

### Real time collaboration

Multiple people can edit the same canvas simultaneously. Live cursors, selections, and strokes appear as they happen so you can point at a shape instead of describing it.

Powered by Cloudflare Durable Objects, the Worker relays Yjs updates between connected users.

### Version history

Drawy keeps the 50 most recent snapshots per canvas. Open History, click a snapshot, and roll back with one click.

### Libraries

Reusable shape collections (icons, diagram pieces, UI mockups) work across all your canvases. Read the full [Libraries guide](/guides/drawy/libraries) or browse directly:

- Public catalog: Browse [libraries.excalidraw.com](https://libraries.excalidraw.com) from the Libraries sidebar, preview items, and click Save to keep them.
- Personal library: Saved libraries live in browser local storage—available across canvases in the same browser, not tied to your account.
- From canvas: Select shapes in the editor and add them via Excalidraw's library panel.
- Import from Excalidraw.com: "Add to library" links on `excalidraw.com` open directly in Drawy.

## Self Hosting Drawy

Drawy is primarily built around the cloudflare ecosystem. All deploy together via `wrangler deploy`. For an expanded deployment walkthrough, see [Self-Hosting Drawy](/guides/drawy/selfhost).

### Prerequisites

- mise (version/task manager) — [mise.jdx.dev](https://mise.jdx.dev)
- Cloudflare account (necessary to deploy app)

### 1. Clone &amp; install

```bash
git clone https://github.com/Pratyay360/drawy.git
cd drawy
mise trust && mise deps
```

## Architecture (for developers)


| Layer                   | Technology                 | Role                                           |
| ----------------------- | -------------------------- | ---------------------------------------------- |
| Canvas &amp; editor     | Excalidraw                 | Drawing surface, tools, element model          |
| App shell &amp; routing | TanStack Start + Router    | Application framework &amp; routes             |
| API                     | oRPC                       | Typed API between client &amp; server          |
| Realtime                | Cloudflare Durable Objects | Presence &amp; Yjs sync for live collaboration |
| UI                      | Astryx                     | Component library &amp; theming                |


Data flow:

1. Client renders Excalidraw inside the TanStack Start app.
2. Live cursors, selections, and strokes sync via Cloudflare Durable Objects.
3. Canvases persist to Postgres, enabling autosave and version history.

---

## Privacy &amp; Security

### What Drawy Stores

- Account: Username + salted password hash.
- Canvas data: Content, title, version history (50 snapshots max per canvas).
- Sharing settings: Usernames with access and read-only link status.

### Images

Pasted or uploaded images are stored in Cloudflare's r2.

### Sessions &amp; error tracking

May use Sentry (when enabled) for error tracking, which collects technical details per its own policy.

### Data removal

- Delete canvas: Remove from the sidebar to delete the canvas and its version history.
- Uploaded images: May persist on the external host until removed there.
- Account removal: [Contact page](https://drawy.pratyay.online/contact) — or read the dedicated [Drawy Privacy &amp; Security guide](/guides/drawy/privacy-and-security).

## Resources &amp; Links

- Hosted instance: [https://drawy.pratyay.online](https://drawy.pratyay.online)
- GitHub: [https://github.com/Pratyay360/drawy](https://github.com/Pratyay360/drawy)
- DrawX desktop app: [DrawX offline whiteboard](/guides/drawx) ([GitHub](https://github.com/Pratyay360/drawx))
- Self-hosting walkthrough: [Self Hosting Drawy](/guides/drawy/selfhost)
- Issues: [https://github.com/Pratyay360/drawy/issues](https://github.com/Pratyay360/drawy/issues)
