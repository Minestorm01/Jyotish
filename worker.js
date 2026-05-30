/*  worker.js — Navaratna reading proxy (Cloudflare Workers)
 *
 *  Holds your provider API key as a server-side SECRET so it never touches
 *  the public page. The site sends { prompt }, the Worker calls OpenAI or
 *  Anthropic, and returns { text }.
 *
 *  SETUP (see README for full steps):
 *    1. Edit ALLOWED_ORIGIN below to your GitHub Pages URL.
 *    2. Set one secret:  npx wrangler secret put OPENAI_KEY
 *                   (or) npx wrangler secret put ANTHROPIC_KEY
 *       Optionally set a model:  add MODEL under [vars] in wrangler.toml
 *    3. Deploy:  npx wrangler deploy
 *    4. Paste the deployed URL into PROXY_URL in index.html.
 */

const ALLOWED_ORIGIN = "https://YOUR-USERNAME.github.io"; // "*" to allow any (not recommended)
const MAX_TOKENS = 1000;
const MAX_PROMPT_CHARS = 4000;

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "access-control-allow-origin": ALLOWED_ORIGIN,
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      "content-type": "application/json",
    };

    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST") return reply({ error: "POST only" }, 405, cors);
    if (ALLOWED_ORIGIN !== "*" && origin && origin !== ALLOWED_ORIGIN) {
      return reply({ error: "Origin not allowed" }, 403, cors);
    }

    let prompt = "";
    try { ({ prompt } = await request.json()); } catch (_) {}
    if (!prompt || typeof prompt !== "string") return reply({ error: "Missing prompt" }, 400, cors);
    if (prompt.length > MAX_PROMPT_CHARS) prompt = prompt.slice(0, MAX_PROMPT_CHARS);

    try {
      let text = "";

      if (env.ANTHROPIC_KEY) {
        const r = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": env.ANTHROPIC_KEY,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: env.MODEL || "claude-sonnet-4-6",
            max_tokens: MAX_TOKENS,
            messages: [{ role: "user", content: prompt }],
          }),
        });
        const d = await r.json();
        if (d.error) return reply({ error: d.error.message || "Anthropic error" }, 502, cors);
        text = (d.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n\n").trim();

      } else if (env.OPENAI_KEY) {
        const r = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "authorization": "Bearer " + env.OPENAI_KEY,
          },
          body: JSON.stringify({
            model: env.MODEL || "gpt-4o-mini",
            max_completion_tokens: MAX_TOKENS,
            messages: [{ role: "user", content: prompt }],
          }),
        });
        const d = await r.json();
        if (d.error) return reply({ error: d.error.message || "OpenAI error" }, 502, cors);
        text = (((d.choices || [])[0] || {}).message || {}).content || "";

      } else {
        return reply({ error: "No provider key configured on the server" }, 500, cors);
      }

      return reply({ text }, 200, cors);
    } catch (e) {
      return reply({ error: "Upstream request failed" }, 502, cors);
    }
  },
};

function reply(obj, status, cors) {
  return new Response(JSON.stringify(obj), { status, headers: cors });
}
