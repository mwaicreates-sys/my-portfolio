# Gerry Mwai — Portfolio

Static portfolio site for Gerry Mwai, Web Designer & Developer (Nairobi, Kenya).
No build step, no dependencies, no framework — plain HTML, CSS, and JavaScript.

## Structure

```
index.html                     Public portfolio site
admin.html                     Passcode-gated CMS (noindex)
vercel.json                    Static hosting config + headers
robots.txt                     Disallows /admin.html
assets/css/styles.css          Design tokens + public site styles
assets/css/admin.css           Dashboard styles (extends styles.css tokens)
assets/js/projects.js          Shared data layer (used by both pages)
assets/js/main.js              Public site behaviour
assets/js/admin.js             CMS behaviour
assets/images/logo.svg         Brand mark
assets/images/icons/           UI icons (whatsapp.svg)
assets/images/hero/            Placeholder — hero images upload via CMS
assets/images/projects/        Placeholder — project images upload via CMS
```

## Local preview

Open `index.html` directly, or serve the folder to avoid any file:// quirks:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deployment

Vercel, framework preset **Other**. No build command, no output directory,
no install step. `index.html` serves at `/`, `admin.html` at `/admin.html`.

## Data storage

All project, technology, and inquiry data is stored in the visitor's own
browser via `localStorage` (keys prefixed `gm-`). There is no backend and no
database.

**Important consequence:** content edited in `/admin.html` is saved only in the
browser that made the edit. It is not published to visitors. Every visitor
sees the defaults hardcoded in `assets/js/projects.js`. Editing the site's
public content therefore means editing `projects.js` and redeploying.
