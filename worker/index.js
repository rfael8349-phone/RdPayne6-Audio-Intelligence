import Replicate from "replicate";

const MODEL_VERSION = "25a173108cff36ef9f80f854c162d01df9e6528be175794b81158fa03836d953";
const STEMS = new Set(["vocals", "drums", "bass", "guitar", "piano", "other"]);
const ISSUER = "rdpayne6-audio-intelligence";
const MAX_UPLOAD = 100 * 1024 * 1024;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers }
  });
}
function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = (env.ALLOWED_ORIGINS || "https://rfael8349-phone.github.io").split(",").map(x => x.trim());
  const headers = { "Vary": "Origin" };
  if (origin && allowed.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type";
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
  }
  return headers;
}
function b64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function fromB64url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(base64);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}
async function sign(payload, secret) {
  const body = b64url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)));
  return body + "." + b64url(signature);
}
async function verify(token, secret) {
  if (!token || !secret) return false;
  const [body, signature] = token.split(".");
  if (!body || !signature) return false;
  try {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const valid = await crypto.subtle.verify("HMAC", key, fromB64url(signature), new TextEncoder().encode(body));
    if (!valid) return false;
    const payload = JSON.parse(new TextDecoder().decode(fromB64url(body)));
    return payload.exp > Date.now() && payload.iss === ISSUER;
  } catch { return false; }
}
function bearer(request) {
  return (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
}
async function replicateRequest(env, path) {
  return fetch("https://api.replicate.com/v1" + path, {
    headers: { Authorization: "Bearer " + env.REPLICATE_API_TOKEN }
  });
}
async function handle(request, env) {
  const cors = corsHeaders(request, env);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === "/health" && request.method === "GET") {
    return json({
      ok: true,
      service: "RdPayne6 Audio Intelligence Separation API",
      engine: "Demucs / Replicate",
      configured: Boolean(env.AUDIO_INTELLIGENCE_ACCESS_CODE && env.SESSION_SIGNING_SECRET && env.REPLICATE_API_TOKEN)
    }, 200, cors);
  }

  if (path === "/api/session" && request.method === "POST") {
    if (!env.AUDIO_INTELLIGENCE_ACCESS_CODE || !env.SESSION_SIGNING_SECRET || !env.REPLICATE_API_TOKEN) {
      return json({ error: "El motor no está configurado en el servidor." }, 503, cors);
    }
    let body;
    try { body = await request.json(); } catch { return json({ error: "Solicitud no válida." }, 400, cors); }
    const supplied = String(body?.accessCode || "");
    if (supplied !== env.AUDIO_INTELLIGENCE_ACCESS_CODE) return json({ error: "Código de acceso incorrecto." }, 401, cors);
    const expiresAt = Date.now() + 12 * 60 * 60 * 1000;
    const token = await sign({ iss: ISSUER, exp: expiresAt }, env.SESSION_SIGNING_SECRET);
    return json({ token, expiresAt }, 200, cors);
  }

  if (path.startsWith("/api/")) {
    if (!(await verify(bearer(request), env.SESSION_SIGNING_SECRET))) {
      return json({ error: "Sesión no válida o caducada. Vuelve a conectar el motor." }, 401, cors);
    }
  }

  if (path === "/api/separations" && request.method === "POST") {
    if (!env.REPLICATE_API_TOKEN) return json({ error: "Falta configurar REPLICATE_API_TOKEN." }, 503, cors);
    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > MAX_UPLOAD) return json({ error: "El archivo supera el límite de 100 MB." }, 413, cors);
    let form;
    try { form = await request.formData(); } catch { return json({ error: "No se pudo leer el archivo enviado." }, 400, cors); }
    const file = form.get("audio");
    if (!(file instanceof File) || file.size === 0) return json({ error: "No se recibió ningún archivo de audio." }, 400, cors);
    if (file.size > MAX_UPLOAD) return json({ error: "El archivo supera el límite de 100 MB." }, 413, cors);
    const valid = /^audio\//i.test(file.type) || /\.(wav|mp3|m4a|aac|ogg|flac|aiff?)$/i.test(file.name);
    if (!valid) return json({ error: "Formato de audio no compatible." }, 400, cors);
    try {
      const replicate = new Replicate({ auth: env.REPLICATE_API_TOKEN });
      const prediction = await replicate.predictions.create({
        version: MODEL_VERSION,
        input: { audio: file, model_name: "htdemucs_6s", output_format: "wav", shifts: 2, overlap: 0.25, clip_mode: "rescale" }
      });
      return json({
        id: prediction.id, status: prediction.status,
        model: "cjwbw/demucs · htdemucs",
        sourceFile: file.name,
        message: "Audio enviado al motor de separación."
      }, 202, cors);
    } catch (error) {
      console.error("Replicate create failed:", error?.message || error);
      return json({ error: "Replicate no pudo iniciar la separación. Comprueba el token, el formato y los límites del archivo." }, 502, cors);
    }
  }

  const match = path.match(/^\/api\/separations\/([a-z0-9]+)(?:\/stems\/(vocals|drums|bass|guitar|piano|other))?$/i);
  if (match && request.method === "GET") {
    const [, id, stem] = match;
    try {
      const response = await replicateRequest(env, "/predictions/" + id);
      if (!response.ok) return json({ error: "No se pudo consultar la tarea en Replicate." }, 502, cors);
      const prediction = await response.json();
      if (stem) {
        if (!STEMS.has(stem)) return json({ error: "Stem no encontrado." }, 404, cors);
        const outputUrl = prediction.output && typeof prediction.output === "object" ? prediction.output[stem] : null;
        if (typeof outputUrl !== "string" || !outputUrl.startsWith("https://replicate.delivery/")) {
          return json({ error: "El archivo de audio todavía no está disponible." }, 404, cors);
        }
        const upstream = await fetch(outputUrl);
        if (!upstream.ok || !upstream.body) return json({ error: "No se pudo descargar el stem." }, 502, cors);
        const headers = new Headers(cors);
        headers.set("Content-Type", "audio/wav");
        headers.set("Content-Disposition", 'attachment; filename="' + stem + '.wav"');
        headers.set("Cache-Control", "private, no-store");
        return new Response(upstream.body, { status: 200, headers });
      }
      const output = prediction.output && typeof prediction.output === "object" ? prediction.output : {};
      const stems = {};
      for (const name of STEMS) {
        const value = output[name];
        if (typeof value === "string" && /^https:\/\//i.test(value)) stems[name] = value;
      }
      return json({
        id: prediction.id, status: prediction.status,
        error: prediction.status === "failed" ? "El modelo no pudo separar este audio." : null,
        stems, metrics: prediction.metrics || null
      }, 200, cors);
    } catch (error) {
      console.error("Replicate status/download failed:", error?.message || error);
      return json({ error: "No se pudo consultar o descargar el resultado." }, 502, cors);
    }
  }
  return json({ error: "Ruta no encontrada." }, 404, cors);
}

export default {
  async fetch(request, env) {
    try { return await handle(request, env); }
    catch (error) {
      console.error("Worker error:", error?.message || error);
      return json({ error: "Error interno del motor." }, 500, corsHeaders(request, env));
    }
  }
};
