# Edenova Games

A minimal studio homepage and a separate products page with screenshots and contact links.

## Publishing

Static HTML and CSS served from the `main` branch root of `EdenovaGames.github.io`. No build step is required.

Link to pages without `.html` or `index.html` (`products`, `ko/`). GitHub Pages serves the matching file; a plain local server or opening the file directly does not.

## Language

English pages live at the root and Korean pages under `ko/`. `lang.js` picks the default: the language the visitor chose with the header switch, otherwise Korean for visitors connecting from a Korean IP address and English for everyone else. The country comes from Cloudflare's `cdn-cgi/trace` (fallback: `api.country.is`); if both fail, the browser language decides.

## Pages

- `index.html`, `products.html` (Ezer, then ToolDeck; entries are unnumbered): studio home and products, with Korean versions under `ko/`.
- `ezer/`: the dedicated Ezer site and user guide (`ezer/` English, `ezer/ko/` Korean). The products page links to it. `portfolio.html` and `ko/portfolio.html` only forward the old address.
- `contact.html` (Korean `ko/contact.html`): grid of contact topics. Each card opens `compose.html` (`ko/compose.html`) with `contact.js`; both pages share `contact.css`. The topic picks the alias (support, contact, business, billing, security or privacy `@edenovagames.com`) and the template, whose headings are fixed. "Send" posts the message and any attached images or documents (chosen or dropped anywhere on the page; up to 5 files, 30 MB in total; images and GIFs get a thumbnail that opens larger, drawn from a temporary in-browser `blob:` URL that is revoked on removal or after sending) to the Cloudflare Worker in `_mailer/` (deployed with `npx wrangler deploy` from that folder; not served by GitHub Pages), which checks Turnstile and mails it to the alias through Spacemail. The browser encodes the files; the Worker only checks origin and size and hands the request stream to a Durable Object (`Mailer`, included in the free plan, no storage used), which streams the files to the mail server with SMTP `BDAT` without reading them. This keeps the Worker's CPU time flat, well under the free plan's 10 ms, whatever the attachment size. It also sends the visitor an automatic reply. Reply addresses with `edenovagames` as the name before the @ (dots and `+` tags ignored) or anywhere after it are refused, by the page and by the Worker. All mail designs are in `_mailer/templates.js`; `node preview.mjs` renders them to `_mailer/previews/`. Its secrets (`SMTP_USER`, `SMTP_PASSWORD`, `TURNSTILE_SECRET`) live only in Cloudflare. The draft stays in the tab's `sessionStorage`. Emptying `SEND` in `contact.js` falls back to opening the visitor's mail app, Gmail or Outlook. Link straight to a template with `compose?type=billing&topic=refund`.
- `shootthemup/privacy/`: ShootThemUp privacy policy.
