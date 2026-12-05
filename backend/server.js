import express from "express";
import multer from "multer";
import Replicate from "replicate";
import { createHmac, timingSafeEqual } from "node:crypto";

const app = express();
const PORT = Number(process.env.PORT || 8080);
const ACCESS_CODE = process.env.AUDIO_INTELLIGENCE_ACCESS_CODE;
const JWT_SECRET = process.env.SESSION_SIGNING_SECRET;
const REPLICATE_API_TOKEN = process.env.REPLICATE_API_TOKEN;
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "https://rfael8349-phone.github.io")
  .split(",").map(value => value.trim()).filter(Boolean);
const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
const STEMS = new Set(["vocals", "drums", "bass", "guitar", "piano", "other"]);
const replicate = REPLICATE_API_TOKEN ? new Replicate({ auth: REPLICATE_API_TOKEN }) : null;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, done) => {
    const allowed = /^audio\//i.test(file.mimetype) || /\.(wav|mp3|m4a|aac|ogg|flac|aiff?)$/i.test(file.originalname);
    done(allowed ? null : new Error("Formato de audio no compatible."), allowed);
  }
});

app.disable("x-powered-by");
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: "16kb" }));

function b64url(value) {
  return Buffer.from(value).toString("base64url");
}
function sign(payload) {
  const body = b64url(JSON.stringify(payload));
  const signature = createHmac("sha256", JWT_SECRET).update(body).digest("base64url");
  return body + "." + signature;
}
function verify(token) {
  if (!token || !JWT_SECRET) return false;
  const [body, signature] = token.split(".");
  if (!body || !signature) return false;
  const expected = createHmac("sha256", JWT_SECRET).update(body).digest();
  let actual;
  try { actual = Buffer.from(signature, "base64url"); } catch { return false; }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return payload.exp > Date.now() && payload.iss === "rdpayne6-audio-intelligence";
  } catch { return false; }
}
function requireSession(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!verify(token)) return res.status(401).json({ error: "Sesión no válida o caducada. Vuelve a conectar el motor." });
  next();
}
const attempts = new Map();
function limitAttempts(req, res, next) {
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const recent = (attempts.get(key) || []).filter(time => now - time < 5 * 60 * 1000);
  if (recent.length >= 5) return res.status(429).json({ error: "Demasiados intentos. Espera cinco minutos." });
  recent.push(now); attempts.set(key, recent);
  next();
}

app.get("/health", (_req, res) => res.json({
  ok: true,
  service: "RdPayne6 Audio Intelligence Separation API",
  engine: "Demucs / Replicate",
  configured: Boolean(ACCESS_CODE && JWT_SECRET && replicate)
}));

app.post("/api/session", limitAttempts, (req, res) => {
  if (!ACCESS_CODE || !JWT_SECRET || !replicate) {
    return res.status(503).json({ error: "El motor no está configurado en el servidor." });
  }
  const supplied = String(req.body?.accessCode || "");
  const a = Buffer.from(supplied);
  const b = Buffer.from(ACCESS_CODE);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return res.status(401).json({ error: "Código de acceso incorrecto." });
  }
  const expiresAt = Date.now() + 12 * 60 * 60 * 1000;
  res.json({
    token: sign({ iss: "rdpayne6-audio-intelligence", exp: expiresAt }),
    expiresAt
  });
});

app.post("/api/separations", requireSession, upload.single("audio"), async (req, res) => {
  if (!replicate) return res.status(503).json({ error: "Falta configurar REPLICATE_API_TOKEN." });
  if (!req.file) return res.status(400).json({ error: "No se recibió ningún archivo de audio." });
  try {
    const prediction = await replicate.predictions.create({
      version: "25a173108cff36ef9f80f854c162d01df9e6528be175794b81158fa03836d953",
      input: {
        audio: req.file.buffer,
        model_name: "htdemucs",
        output_format: "wav",
        shifts: 2,
        overlap: 0.25,
        clip_mode: "rescale"
      }
    });
    res.status(202).json({
      id: prediction.id,
      status: prediction.status,
      model: "cjwbw/demucs · htdemucs",
      sourceFile: req.file.originalname,
      message: "Audio enviado al motor de separación."
    });
  } catch (error) {
    console.error("Separation create failed:", error?.message || error);
    res.status(502).json({ error: "El proveedor no pudo iniciar la separación. Comprueba el token, el formato y los límites del archivo." });
  }
});

app.get("/api/separations/:id", requireSession, async (req, res) => {
  if (!replicate) return res.status(503).json({ error: "Motor no configurado." });
  if (!/^[a-z0-9]+$/i.test(req.params.id)) return res.status(400).json({ error: "Identificador de tarea no válido." });
  try {
    const prediction = await replicate.predictions.get(req.params.id);
    const output = prediction.output && typeof prediction.output === "object" ? prediction.output : {};
    const stems = {};
    for (const name of STEMS) {
      const value = output[name];
      if (typeof value === "string" && /^https:\/\//i.test(value)) stems[name] = value;
    }
    res.json({
      id: prediction.id,
      status: prediction.status,
      error: prediction.status === "failed" ? "El modelo no pudo separar este audio." : null,
      stems,
      metrics: prediction.metrics || null
    });
  } catch (error) {
    console.error("Separation status failed:", error?.message || error);
    res.status(502).json({ error: "No se pudo consultar el estado de la separación." });
  }
});

app.get("/api/separations/:id/stems/:stem", requireSession, async (req, res) => {
  if (!replicate || !STEMS.has(req.params.stem)) return res.status(404).json({ error: "Stem no encontrado." });
  try {
    const prediction = await replicate.predictions.get(req.params.id);
    const url = prediction.output?.[req.params.stem];
    if (typeof url !== "string" || !url.startsWith("https://replicate.delivery/")) {
      return res.status(404).json({ error: "El archivo de audio todavía no está disponible." });
    }
    const upstream = await fetch(url);
    if (!upstream.ok || !upstream.body) return res.status(502).json({ error: "No se pudo descargar el stem." });
    res.setHeader("Content-Type", "audio/wav");
    res.setHeader("Content-Disposition", `attachment; filename="${req.params.stem}.wav"`);
    res.setHeader("Cache-Control", "private, no-store");
    upstream.body.pipeTo(new WritableStream({
      write(chunk) { res.write(Buffer.from(chunk)); },
      close() { res.end(); },
      abort() { res.end(); }
    })).catch(() => res.end());
  } catch (error) {
    console.error("Stem download failed:", error?.message || error);
    if (!res.headersSent) res.status(502).json({ error: "No se pudo descargar el stem." });
  }
});

app.use((error, _req, res, _next) => {
  const status = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
  res.status(status).json({ error: status === 413 ? "El archivo supera el límite de 100 MB." : (error.message || "Solicitud no válida.") });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Audio Intelligence API listening on ${PORT}`);
});
