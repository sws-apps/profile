# Kat Hervera — Portfolio

Personal portfolio of Kat Hervera — AI Developer, Product Manager, Systems Architect, and Licensed Professional Teacher. Founder of Scale With System.

Static site (HTML / CSS / vanilla JS), deployed via GitHub Pages.

- **Live:** https://sws-apps.github.io/profile
- **Edit content:** `index.html`
- **Styles:** `styles.css`
- **Behavior:** `script.js` (nav, scroll reveals, lightbox, and portfolio chat)
- **Images:** `images/`
- **AI chat service:** `chat-service/`

No build step. Open `index.html` locally or run `python3 -m http.server` in this folder to preview.

The chat starts with Lexi, an AI intake assistant. Lexi qualifies and confirms
the inquiry before handing it to the separate `Kat Arbiz` agent for the ongoing
project conversation. See `chat-service/README.md` for local connection and
production deployment requirements.
