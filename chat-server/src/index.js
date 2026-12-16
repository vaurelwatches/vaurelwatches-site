/* ==========================================================================
   Vaurel concierge — chat server (Cloudflare Worker)
   The website sends the conversation here; this server adds the Vaurel
   knowledge base, asks Claude, and streams the reply back as plain text.
   The Anthropic API key lives only here, as the secret ANTHROPIC_API_KEY.
   ========================================================================== */
import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT, FALLBACK_REPLY } from "./knowledge.js";

const MODEL = "claude-opus-5-5";
const DEFAULT_ORIGINS = "https://vaurelwatches.github.io";

// Limits that keep conversations short and the bill predictable
const MAX_MESSAGES = 20;          // turns kept from the conversation
const MAX_MESSAGE_CHARS = 2000;   // per message
const MAX_TOTAL_CHARS = 16000;    // whole conversation
const RATE_LIMIT = 20;            // requests per visitor...
const RATE_WINDOW_MS = 10 * 60 * 1000; // ...per 10 minutes

const hits = new Map(); // visitor IP -> recent request times (per server instance)

function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin") || "";
  const list = (env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(",").map((s) => s.trim()).filter(Boolean);
  return list.includes(origin) ? origin : null;
}

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function jsonError(status, message, origin) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json", ...(origin ? corsHeaders(origin) : {}) },
  });
}

function rateLimited(ip, now = Date.now()) {
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear(); // keep memory bounded
  return recent.length > RATE_LIMIT;
}

// Accept only a plain alternating user/assistant conversation of strings
export function cleanMessages(input) {
  if (!Array.isArray(input) || input.length === 0) return null;
  const messages = input.slice(-MAX_MESSAGES).map((m) => ({
    role: m && m.role === "assistant" ? "assistant" : m && m.role === "user" ? "user" : null,
    content: m && typeof m.content === "string" ? m.content.trim().slice(0, MAX_MESSAGE_CHARS) : "",
  }));
  if (messages.some((m) => !m.role || !m.content)) return null;
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") return null;
  for (let i = 1; i < messages.length; i++) {
    if (messages[i].role === messages[i - 1].role) return null;
  }
  let total = 0;
  for (const m of messages) total += m.content.length;
  if (total > MAX_TOTAL_CHARS) return null;
  return messages;
}

export async function handleRequest(request, env, makeClient = (e) => new Anthropic({ apiKey: e.ANTHROPIC_API_KEY })) {
  const origin = allowedOrigin(request, env);

  if (request.method === "OPTIONS") {
    return origin ? new Response(null, { status: 204, headers: corsHeaders(origin) }) : new Response(null, { status: 403 });
  }
  if (request.method !== "POST") return jsonError(405, "Method not allowed", origin);
  if (!origin) return jsonError(403, "This chat only works on the Vaurel website.", null);

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (rateLimited(ip)) return jsonError(429, "You're sending messages very quickly. Please wait a few minutes and try again.", origin);

  let body;
  try {
    const text = await request.text();
    if (text.length > MAX_TOTAL_CHARS * 2) return jsonError(413, "That conversation is too long.", origin);
    body = JSON.parse(text);
  } catch {
    return jsonError(400, "Invalid request.", origin);
  }
  const messages = cleanMessages(body && body.messages);
  if (!messages) return jsonError(400, "Invalid conversation.", origin);

  const client = makeClient(env);
  const encoder = new TextEncoder();

  const readable = new ReadableStream({
    async start(controller) {
      let sentText = false;
      try {
        const stream = client.beta.messages.stream({
          model: MODEL,
          max_tokens: 8000,
          output_config: { effort: "low" }, // short, conversational answers
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default", // if Claude declines, another model answers instead
          system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
          messages,
        });
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta" && event.delta.text) {
            sentText = true;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal" || !sentText) {
          controller.enqueue(encoder.encode((sentText ? "\n\n" : "") + FALLBACK_REPLY));
        }
      } catch (err) {
        if (err instanceof Anthropic.RateLimitError) {
          console.error("Anthropic rate limit:", err.message);
        } else if (err instanceof Anthropic.AuthenticationError) {
          console.error("Anthropic API key missing or invalid");
        } else if (err instanceof Anthropic.APIError) {
          console.error(`Anthropic API error ${err.status}:`, err.message);
        } else {
          console.error("Chat error:", err && err.message);
        }
        controller.enqueue(encoder.encode((sentText ? "\n\n" : "") +
          "Sorry, the concierge is unavailable right now. Please email vaurelwatches@gmail.com and we will reply within 3 business days."));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...corsHeaders(origin),
    },
  });
}

export default {
  fetch(request, env) {
    return handleRequest(request, env);
  },
};
