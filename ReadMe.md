## blogging guide



[![asciicast](https://asciinema.org/a/1258209.svg)](https://asciinema.org/a/1258209)

Built with [Zola](https://www.getzola.org/) and the [Duckquill](https://duckquill.daudix.one/) theme. Posts are written in standard Markdown in [blogs_md](https://github.com/Pratyay360/blogs_md) and synced at build time via `mise run fetch` ([scripts/fetch.sh](scripts/fetch.sh)).


```bash
 surge pratyay.online config --redirect www.pratyay.online --public --force https --cors "*"
```
