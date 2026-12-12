# Grailseed Studio

Public-facing studio page for **Grailseed Studio** — an indie game and software studio building an open-world evolution simulator, one episode at a time.

Live at: `https://<your-username>.github.io/grailseed-studio/`

---

## Stack

Pure static HTML/CSS/JS. No framework, no build step, no server.

```
grailseed-studio/
├── index.html   # Structure
├── style.css    # Styles & design tokens
└── app.js       # Menu, scroll-reveal, hourglazs data fetch
```

---

## Hourglazs integration

The devlog, roadmap, and stats sections are **live-driven** by [hourglazs](https://github.com/rfldn0/hourglazs).

On every page load, `app.js` fetches:

```
https://raw.githubusercontent.com/rfldn0/hourglazs/main/data/projects/goblet-of-fire-track-a.json
```

Task statuses map to episode cards automatically:

| hourglazs status | Episode pill |
|---|---|
| `doing` | In progress |
| `done` | Done |
| `backlog` / `todo` | Upcoming |

**To update the site:** push a status change in hourglazs. The page reflects it on the next visit — no redeploy needed.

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
| Social links (YouTube, Instagram, etc.) | `index.html` → Follow section |
| About text & founder name | `index.html` → About section |
| Color tokens | `style.css` → `:root` |
| Episode titles & concepts | `app.js` → `EPISODES` array |
| Roadmap phases & dates | `app.js` → `PHASES` array |
| hourglazs project slug | `app.js` → `HOURGLAZS_URL` |
