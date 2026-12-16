# Vaurel Concierge — chat server

The AI chat on the website (`js/chat.js`) sends each conversation to this small server.
The server adds the Vaurel knowledge base, asks Claude (Anthropic) for a reply and streams it
back. It runs on Cloudflare Workers, and the Anthropic API key is stored only there, never in
the website's code.

| File | What it is |
| --- | --- |
| `src/knowledge.js` | **What the assistant knows and how it behaves.** Update it whenever prices, watches or policies change on the site. |
| `src/index.js` | The server: accepts chats only from the Vaurel website, checks message size, limits each visitor to 20 messages per 10 minutes, streams Claude's reply. |
| `wrangler.toml` | Cloudflare settings, including which websites may use the chat (`ALLOWED_ORIGINS`). |
| `test/worker.test.js` | Tests that run the server against a simulated API (`npm test`). No key or cost. |

## How it answers

- Model: Claude Opus 5.5 (`claude-opus-5-5`) at low effort, which suits short chat replies.
- If Claude declines a question, the API automatically tries another model (server-side fallback).
- The knowledge base is cached between requests to lower the cost.
- Rough cost: about 1 to 2 US cents per reply.

## Setting it up (one time)

1. **Anthropic account.** Sign up at console.anthropic.com, add a payment method, and set a
   monthly spend limit (for example $20) under Billing so costs can never run away. Create an
   API key and keep it somewhere safe. You will paste it into Cloudflare in step 4.
2. **Cloudflare account.** Sign up for free at dash.cloudflare.com.
3. **Deploy the server.** From this folder run `npm install`, then `npm run deploy` (it signs in
   to Cloudflare in your browser the first time). Cloudflare prints the server's address, for
   example `https://vaurel-chat.your-name.workers.dev`.
4. **Add the key.** In the Cloudflare dashboard open Workers & Pages, then `vaurel-chat`, then
   Settings, then Variables and Secrets. Add a **Secret** named `ANTHROPIC_API_KEY` and paste your
   Anthropic key.
5. **Switch the chat on.** Put the server's address in `CHAT_ENDPOINT` at the top of
   `js/chat.js`, raise the `?v=` number in the HTML files, and publish the site. Until then, no
   chat button appears on the site.

When you connect your own domain later, add it to `ALLOWED_ORIGINS` in `wrangler.toml`
(comma-separated) and deploy again.
