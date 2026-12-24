const BOT_TOKEN = process.env.BOT_TOKEN;
const SITE_URL = process.env.SITE_URL;
const KV_URL = process.env.KV_REST_API_URL;
const KV_TOKEN = process.env.KV_REST_API_TOKEN;

const encoder = new TextEncoder();

async function sha256Bytes(text) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
}

async function hmacHex(keyBytes, text) {
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(text));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function verifyTelegram(query) {
  const hash = query.hash;
  if (!hash) return false;
  const data = [];
  for (const [k, v] of Object.entries(query)) {
    if (k === 'hash') continue;
    data.push(`${k}=${v}`);
  }
  data.sort();
  const dataCheckString = data.join('\n');
  const secretKeyBytes = await sha256Bytes(BOT_TOKEN);
  const calcHash = await hmacHex(secretKeyBytes, dataCheckString);
  if (calcHash !== hash) return false;
  const authDate = Number(query.auth_date || 0);
  if (!authDate || (Date.now() / 1000 - authDate) > 86400) return false;
  return true;
}

async function makeToken(userId) {
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const payload = `${userId}.${exp}`;
  const sig = await hmacHex(encoder.encode(BOT_TOKEN), payload);
  return `${payload}.${sig}`;
}

async function kvGet(key) {
  const r = await fetch(`${KV_URL}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${KV_TOKEN}` }
  });
  const j = await r.json();
  return j.result;
}

async function kvSet(key, value) {
  await fetch(`${KV_URL}/set/${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${KV_TOKEN}`, 'Content-Type': 'text/plain' },
    body: typeof value === 'string' ? value : JSON.stringify(value)
  });
}

export default async function handler(req, res) {
  if (!BOT_TOKEN || !SITE_URL || !KV_URL || !KV_TOKEN) {
    return res.status(500).send('Не настроены переменные окружения');
  }
  const ok = await verifyTelegram(req.query);
  if (!ok) return res.status(400).send('Ошибка проверки Telegram');

  const userId = String(req.query.id);
  const name = [req.query.first_name, req.query.last_name].filter(Boolean).join(' ').trim()
    || req.query.username || 'Пользователь';

  const key = `data:${userId}`;
  const existing = await kvGet(key);
  if (!existing) {
    await kvSet(key, {
      profile: { name, username: req.query.username || '' },
      projects: [], goals: [], tasks: [], reviews: []
    });
  }

  const token = await makeToken(userId);
  return res.redirect(302, `${SITE_URL}?tg_token=${encodeURIComponent(token)}`);
}