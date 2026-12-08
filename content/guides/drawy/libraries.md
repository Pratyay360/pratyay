---
title: Using Excalidraw Libraries in Drawy
description: "Browse, save, and reuse Excalidraw shape libraries in Drawy from libraries.excalidraw.com or your own canvas selections."
date: 2026-11-04T18:43:35.221Z
updated: 2026-12-02T00:00:00Z
draft: false
taxonomies:
  tags:
    - library
    - excalidraw
    - drawy
    - cloudflare
    - collaboration
---

A library is a reusable set of shapes—icons, diagram pieces, UI mockups—that you can drop onto any canvas.

Drawy uses Excalidraw's library format, so anything written for Excalidraw works here too.

## Browse the catalog

Select Libraries in the sidebar. The browser loads the public catalog from [libraries.excalidraw.com](https://libraries.excalidraw.com). Search by name, open a library to preview its items, and choose Save to keep it. Saved libraries show their item count in the same place.

## Saved libraries

Saving a library downloads its items into your personal library, which the Excalidraw editor then shows on every canvas. Manage saved libraries from the same browser:

- Refresh re-downloads the items if the upstream library changed.
- Browse reopens that library's items.
- Remove deletes the saved copy. Items you already added to your library stay in the editor until you remove them there.

Saved libraries and library items live in your browser's local storage. They are not tied to your account and do not sync to another browser or device.

## Add items from the canvas

Select shapes in the editor, then add them from Excalidraw's library panel. Drawy persists the library as it changes, so your items are still there the next time you open a canvas.

## Import from excalidraw.com

"Add to library" links on `excalidraw.com` point back at Drawy. When such a link opens, Drawy reads the library file it points to and adds its items to your library.

## Related

- [Getting started with Drawy](/guides/drawy/getting-started) — where the library panel lives
- [Drawy privacy and security](/guides/drawy/privacy-and-security) — libraries never reach the server
