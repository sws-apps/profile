# Kat Hervera — Portfolio

Personal portfolio of Kat Hervera — AI Developer, Product Manager, Systems Architect, and Licensed Professional Teacher. Founder of Scale With System.

Static site (HTML / CSS / vanilla JS), deployed via GitHub Pages.

- **Live:** https://kathervera.com
- **Edit content:** `index.html`
- **Redesign styles:** `journey.css`
- **Behavior:** `journey.js` and `script.js` (nav, motion, theme variations, and portfolio chat)
- **Images:** `images/`
- **AI chat service:** `chat-service/`

No build step. Open `index.html` locally or run `python3 -m http.server` in this folder to preview.

## 3D hero + editorial journey workbench

The original portfolio is preserved unchanged on `main`. The hero-led redesign lives on
`redesign/3d-journey-v1`, so the two versions never need to overwrite each other.

The 3D interaction is intentionally limited to the opening portrait. The journey,
work, outcomes, advocacy, and contact sections use flat editorial layouts for clear reading.

The redesign includes three visual moods backed by the same content:

- `?theme=editorial` — structured editorial storytelling with a continuous coral thread (default)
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
