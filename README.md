# Kat Hervera — Portfolio

Personal portfolio of Kat Hervera — AI Developer, Product Manager, Systems Architect, and Licensed Professional Teacher. Founder of Scale With System.

Static site (HTML / CSS / vanilla JS), deployed via GitHub Pages.

- **Live:** https://kathervera.com
- **Edit content:** `index.html`
- **Styles:** `styles.css`
- **Behavior:** `script.js` (nav, scroll reveals, lightbox, and portfolio chat)
- **Images:** `images/`
- **AI chat service:** `chat-service/`

No build step. Open `index.html` locally or run `python3 -m http.server` in this folder to preview.

## 3D journey redesign workbench

The original portfolio is preserved unchanged on `main`. The 3D redesign lives on
`redesign/3d-journey-v1`, so the two versions never need to overwrite each other.

The redesign includes three visual moods backed by the same content:

- `?theme=orbit` — cinematic obsidian, coral, and mint (default)
- `?theme=human` — warmer, more personal earth and lilac palette
- `?theme=civic` — structured navy, gold, and cyan system

Use the floating **View** control to compare them. The selection is remembered on
the current device and can also be shared with the query-string URLs above.

To return to the original design:

```bash
git switch main
```

To return to this redesign:

```bash
git switch redesign/3d-journey-v1
```

The chat starts with Lexi, an AI intake assistant. Lexi qualifies and confirms
the inquiry before handing it to the separate `Kat Arbiz` agent for the ongoing
project conversation. See `chat-service/README.md` for local connection and
production deployment requirements.
