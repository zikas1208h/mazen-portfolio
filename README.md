# Mazen Hossam — Engineering Portfolio

Zero-dependency static developer portfolio showcasing flagship backend, native mobile, and algorithmic systems from [`github.com/zikas1208h`](https://github.com/zikas1208h).

## Files

- `index.html` — Semantic layout, flagship engineering dossiers, inline SVG system diagrams, benchmarks, and quick WhatsApp/Email project brief builder.
- `styles.css` — Technical monograph styling with Obsidian Dark (default) and Archival Paper Light themes.
- `app.js` — Accessible tab switching, theme persistence, clipboard copy, mobile drawer, and brief link builder.

## Preview Locally

No install or build step is required:

1. Double-click `index.html` to open directly in your browser, **or**
2. Serve locally with any static server, e.g.:

```bash
npx serve .
```

## Deploy for Free

### Option 1: GitHub Pages (`https://zikas1208h.github.io`)

1. Create a public GitHub repository named **`zikas1208h.github.io`**.
2. Push this folder:

```bash
git init
git add .
git commit -m "Initial engineering portfolio"
git branch -M main
git remote add origin https://github.com/zikas1208h/zikas1208h.github.io.git
git push -u origin main
```

3. In GitHub → **Settings → Pages**, verify source is set to `main` branch (`/` root). Your portfolio will be live at `https://zikas1208h.github.io` within ~1 minute.

### Option 2: Vercel

Push this folder to any GitHub repo, import it in [vercel.com](https://vercel.com), leave the build command empty (static output `.`), and click **Deploy**.

## Security & Anti-Spam Hardening

- **Strict Content Security Policy (CSP):** Zero inline `<script>` tags (`script-src 'self'`), `object-src 'none'`, `connect-src 'none'`, `base-uri 'self'`, and `form-action 'self' mailto: https://wa.me`.
- **Server-Level Security Headers (`vercel.json` & `_headers`):** Adds `HSTS` preload, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, and `CORP`. Deploying on **Vercel** or **Cloudflare Pages** activates these automatically. *(GitHub Pages still enforces the `<meta>` CSP, anti-scraper masking, and form anti-spam guards.)*
- **Anti-Scraper Contact Obfuscation:** No plaintext email address, phone number, `mailto:`, `tel:`, or `wa.me` links appear in raw `index.html`. Contacts are decoded only after user interaction (`REVEAL`, `WHATSAPP`, `CALL`, or `COPY`).
- **Anti-Spam Form Guards:** Hidden honeypot field (`#brief-hp`), minimum human dwell-time gate (`1.5s`), explicit anti-spam confirmation checkbox (`#brief-human`), rolling rate limiter (`3` actions per `5 min` via `localStorage`), input length caps & control-char sanitization, and strict allowlist checks on scope/timeline values.
- **DOM XSS Hardening:** Sanitizes demo input fields (`#p-ipn-input`) and renders dynamic verification badges via `textContent` rather than raw HTML interpolation.
