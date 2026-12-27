# Edenova Games

A minimal studio homepage and a separate portfolio page with an embedded ToolDeck video, screenshots, and contact links.

## Publishing

Static HTML and CSS served from the `main` branch root of `EdenovaGames.github.io`. No build step is required.

Link to pages without `.html` or `index.html` (`portfolio`, `ko/`). GitHub Pages serves the matching file; a plain local server or opening the file directly does not.

## Language

English pages live at the root and Korean pages under `ko/`. `lang.js` picks the default: the language the visitor chose with the header switch, otherwise Korean for visitors connecting from a Korean IP address and English for everyone else. The country comes from Cloudflare's `cdn-cgi/trace` (fallback: `api.country.is`); if both fail, the browser language decides.

## Pages

- `index.html`, `portfolio.html` (Ezer, then ToolDeck; entries are unnumbered): studio home and portfolio, with Korean versions under `ko/`.
- `ezer/`: the dedicated Ezer site and user guide (`ezer/` English, `ezer/ko/` Korean). The portfolio links to it.
- `shootthemup/privacy/`: ShootThemUp privacy policy.
