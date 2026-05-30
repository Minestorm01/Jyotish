# Navaratna — The Nine Gems of Jyotish

A single-file web app that rebuilds the **sidereal sky** for any birth moment and reveals which of the nine planetary gemstones (the *Navaratna*) belongs to a person — with a written chart "portrait" and an optional AI-generated reading.

No build step, no framework, no dependencies. Just `index.html`.

---

## What it does

- Takes a **birth date, time and place** (type any town — powered by the free [Open-Meteo geocoder](https://open-meteo.com/en/docs/geocoding-api), which also auto-detects the historical timezone).
- Computes the **sidereal** Ascendant (Lagna), Sun and Moon (Lahiri ayanāṁśa).
- Names the **life stone** (ascendant-lord gem) plus supporting trine/Moon stones, and flags the four "handle-with-care" gems.
- Writes an instant **portrait** from the chart's significations.
- Optionally **summons a deeper reading** from Claude (Anthropic) *or* ChatGPT (OpenAI), using a key you supply.

> Jyotish is a traditional symbolic system, not an empirical science. Read it as living mythology and craft. The sky is computed well enough for exploration; confirm against a precise ephemeris for any serious reading, and always judge a gem's real quality before anyone wears it.

---

## Put it on GitHub Pages (free hosting)

1. Create a new repo on GitHub (e.g. `navaratna`).
2. Add `index.html` (and this `README.md`, `.gitignore`) to it:

   ```bash
   git init
   git add index.html README.md .gitignore
   git commit -m "Navaratna jyotish calculator"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/navaratna.git
   git push -u origin main
   ```

3. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, pick `main` / `/ (root)`, Save.
4. After a minute your site is live at `https://YOUR-USERNAME.github.io/navaratna/`.

---

### ⚠️ Security — read this once

**Never hard-code an API key into the page, and never commit one to GitHub.** A public repo or page exposes the key to the world, and anyone can spend your credits. There is no way to "hide" a key in a static site — if it's in the page, it's public.

You have two safe options:

- **Bring-your-own-key (default):** each visitor types their own key into the ⚙ panel. Your key is never in the code. Good for personal use or testing.
- **Hosted proxy (recommended for a public shopfront):** *you* pay, visitors need nothing, and your key stays secret on a server. Set this up below.

---

## Hosted readings — no key needed for visitors (Cloudflare Worker)

This keeps your key off the public page entirely. Free tier is plenty for a small shop.

1. Install the CLI and sign in:
   ```bash
   npm install -g wrangler
   wrangler login
   ```
2. In a folder with `worker.js` and `wrangler.toml`, edit `worker.js` and set `ALLOWED_ORIGIN` to your Pages URL (e.g. `https://your-username.github.io`). This stops other sites from using your proxy.
3. Add your key as a **secret** (never in the files, never in git):
   ```bash
   wrangler secret put OPENAI_KEY        # for ChatGPT
   # or
   wrangler secret put ANTHROPIC_KEY     # for Claude
   ```
   The Worker auto-selects the provider from whichever secret is set. To pin a model, uncomment `MODEL` in `wrangler.toml`.
4. Deploy:
   ```bash
   wrangler deploy
   ```
   You'll get a URL like `https://navaratna-reading-proxy.your-name.workers.dev`.
5. Open `index.html`, find `const PROXY_URL = "";` near the top, and paste your Worker URL between the quotes. Commit and push.

Now the page's **Hosted — no key needed** engine works for everyone, and your key never leaves Cloudflare.

> Because the proxy is public, anyone who finds the URL could call it. `ALLOWED_ORIGIN` blocks other websites; for extra safety add a Cloudflare **Rate Limiting** rule in the dashboard, and keep the `MAX_TOKENS` / prompt-length caps in `worker.js`.

### Plain BYOK calls (no proxy)

| Engine | Endpoint | Auth | Default model (editable) |
|---|---|---|---|
| Claude · Anthropic | `https://api.anthropic.com/v1/messages` | `x-api-key` + `anthropic-version: 2023-06-01` + `anthropic-dangerous-direct-browser-access: true` | `claude-sonnet-4-6` |
| ChatGPT · OpenAI | `https://api.openai.com/v1/chat/completions` | `Authorization: Bearer <key>` | `gpt-5.4-mini` |

Get keys at the [Anthropic Console](https://console.anthropic.com/) and the [OpenAI Platform](https://platform.openai.com/api-keys). Set the **Model** field to whatever your key can access — names change often; a "model not found" error means fix that field.

---

## Tech notes

- **Astronomy:** Sun (Meeus low-precision), Moon (truncated ELP main terms), Ascendant (RAMC + obliquity + latitude), all minus Lahiri ayanāṁśa for sidereal positions. Good for sign/degree exploration, not a substitute for professional ephemeris software.
- **Timezone:** resolved from the IANA zone via the browser's `Intl` API, including historical daylight-saving rules.
- **Storage:** API settings optionally persist via `localStorage` ("Remember on this device"); otherwise they live only for the session.

## License

MIT — do what you like; attribution welcome, no warranty.
