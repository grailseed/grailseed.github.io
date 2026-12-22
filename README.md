# Grailseed Studio

Public-facing studio page for **Grailseed Studio** — an indie game and software studio building an open-world evolution simulator, one episode at a time.

Live at: `https://<your-username>.github.io/grailseed-studio/`

---

## Stack

Pure static HTML/CSS/JS. No framework, no build step, no server.

```
├── index.html   # Structure and copy
├── style.css    # Styles, design tokens, dark mode
├── world.js     # Hero simulation: terrain, genes, selection, pixel renderer
├── app.js       # Simulation controls, hourglazs status fetch
├── favicon.svg
└── fonts/       # Self-hosted, SIL Open Font License
```

Preview locally with `python3 -m http.server`.

---

## Hourglazs integration

On page load, `app.js` reads task statuses from
`rfldn0/hourglazs/data/projects/goblet-of-fire-track-a.json` and updates the devlog.
Rows are matched by `data-task` in `index.html`.

| hourglazs status | Devlog status |
|---|---|
| `doing` | In progress |
| `done` | Done |
| anything else | Upcoming |

If the request fails or JavaScript is off, the statuses written in `index.html` are shown.

---

## Deploy to GitHub Pages

1. Push this repo to GitHub
2. Go to **Settings → Pages**
3. Set source to **Deploy from a branch → `main` / `(root)`**
4. Save — your site will be live in ~1 minute

---

## Customise

| What | Where |
|---|---|
| Copy, links, episode titles | `index.html` |
| Link a published episode | wrap its `<h3>` title in an `<a>` in `index.html` |
| Color tokens | `style.css` → `:root` |
| Simulation rules | `world.js` → `World.step()` |
| Opening world | `app.js` → `build(3644)` |
| hourglazs project | `app.js` → `HOURGLAZS_URL` |
