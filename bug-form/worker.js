// Cloudflare Worker: nimmt das Fehlerformular der Plugin-Seite an und schickt es an deinen Telegram-Chat.
// Einstellungen im Worker (Settings > Variables and Secrets):
//   BOT_TOKEN       (Secret)  Token deines Bots von @BotFather
//   CHAT_ID         (Text)    deine Chat-ID
//   ALLOWED_ORIGIN  (Text)    z. B. https://lucase91.github.io  (ohne / am Ende)
//
// Ablauf: 1. POST /  mit JSON -> Textnachricht, Antwort { ok, ticket }
//         2. POST /file?ticket=...&n=1..3  mit der Datei als Body -> Bild/Video als Antwort auf die Nachricht
// Grenzen von Telegram fuer Bots: Fotos bis 10 MB, andere Dateien bis 50 MB.

const LIMITS = { plugin: 60, version: 40, what: 2000, contact: 120 };
const MAX_FILE = 20 * 1024 * 1024;     // bewusst klein: sicher unter Telegrams 50 MB und Cloudflares Rechenzeit
const MAX_PHOTO = 10 * 1024 * 1024;
const MAX_FILES = 3;
const TICKET_MS = 15 * 60 * 1000;      // Dateien bis 15 min nach der Meldung
const recent = new Map();              // grobe Bremse pro IP (gilt je Worker-Instanz)

function cors(env) {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}
function reply(env, status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...cors(env) } });
}
const clean = (v, n) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, n);
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Ticket = Nachrichten-ID + Zeit + HMAC, damit nur zu einer echten Meldung Dateien kommen koennen
async function sign(env, text) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.BOT_TOKEN), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].slice(0, 16).map(b => b.toString(16).padStart(2, "0")).join("");
}
async function makeTicket(env, msgId) {
  const t = `${msgId}.${Date.now()}`;
  return `${t}.${await sign(env, t)}`;
}
async function checkTicket(env, ticket) {
  const [id, ts, sig] = String(ticket || "").split(".");
  if (!id || !ts || !sig) return 0;
  if (Date.now() - Number(ts) > TICKET_MS) return 0;
  return (await sign(env, `${id}.${ts}`)) === sig ? Number(id) : 0;
}

async function handleReport(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "?";
  const now = Date.now();
  if (now - (recent.get(ip) || 0) < 30000) return reply(env, 429, { ok: false, error: "slow" });
  recent.set(ip, now);

  let d;
  try { d = await request.json(); } catch { return reply(env, 400, { ok: false }); }
  if (d.website) return reply(env, 200, { ok: true });          // Honigtopf: Bots fuellen das versteckte Feld aus
  const f = Object.fromEntries(Object.entries(LIMITS).map(([k, n]) => [k, clean(d[k], n)]));
  if (f.what.length < 5) return reply(env, 400, { ok: false, error: "short" });
  const files = Math.max(0, Math.min(MAX_FILES, Number(d.files) || 0));

  const text =
    `🐞 <b>Neue Fehlermeldung</b>\n` +
    `<b>Plugin:</b> ${esc(f.plugin || "–")}\n` +
    `<b>BLECHTRIBE:</b> ${esc(f.version || "–")}\n` +
    `<b>Kontakt:</b> ${esc(f.contact || "–")}\n` +
    (files ? `<b>Anhänge:</b> ${files} (folgen)\n` : "") +
    `\n${esc(f.what)}`;

  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: env.CHAT_ID, text, parse_mode: "HTML", link_preview_options: { is_disabled: true } }),
  });
  if (!r.ok) return reply(env, 502, { ok: false });
  const j = await r.json();
  return reply(env, 200, { ok: true, ticket: files ? await makeTicket(env, j.result.message_id) : null });
}

async function handleFile(request, env, url) {
  const msgId = await checkTicket(env, url.searchParams.get("ticket"));
  const n = Number(url.searchParams.get("n"));
  if (!msgId || !(n >= 1 && n <= MAX_FILES)) return reply(env, 403, { ok: false });

  const type = (request.headers.get("Content-Type") || "").toLowerCase();
  const size = Number(request.headers.get("Content-Length") || 0);
  const isImg = /^image\/(jpeg|png|gif|webp|heic|heif)$/.test(type);
  const isVid = /^video\//.test(type);
  if (!isImg && !isVid) return reply(env, 415, { ok: false, error: "type" });
  if (!size || size > MAX_FILE) return reply(env, 413, { ok: false, error: "size" });

  const blob = await request.blob();
  if (blob.size > MAX_FILE) return reply(env, 413, { ok: false, error: "size" });

  // Fotos bis 10 MB als Bild, Videos als Video, alles andere als Datei (bis 50 MB)
  const photoOk = isImg && blob.size <= MAX_PHOTO && !/heic|heif/.test(type);
  const method = photoOk ? "sendPhoto" : isVid ? "sendVideo" : "sendDocument";
  const field = photoOk ? "photo" : isVid ? "video" : "document";
  const ext = (type.split("/")[1] || "bin").replace("quicktime", "mov").replace("jpeg", "jpg");

  const form = new FormData();
  form.append("chat_id", env.CHAT_ID);
  form.append("reply_parameters", JSON.stringify({ message_id: msgId, allow_sending_without_reply: true }));
  form.append(field, blob, `anhang-${n}.${ext}`);
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, { method: "POST", body: form });
  return reply(env, r.ok ? 200 : 502, { ok: r.ok });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: cors(env) });
    if (request.method !== "POST") return reply(env, 405, { ok: false });
    if (env.ALLOWED_ORIGIN && request.headers.get("Origin") !== env.ALLOWED_ORIGIN) return reply(env, 403, { ok: false });
    const url = new URL(request.url);
    if (url.pathname === "/file") return handleFile(request, env, url);
    return handleReport(request, env);
  },
};
