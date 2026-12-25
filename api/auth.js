const BOT_TOKEN = process.env.BOT_TOKEN;
const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const encoder = new TextEncoder();

async function hmacBytes(keyBytes, text) {
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(text)));
}
async function hmacHex(keyBytes, text) {
  const b = await hmacBytes(keyBytes, text);
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function verifyMiniApp(initData) {
  const p = new URLSearchParams(initData);
  const hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const entries = [...p.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const check = entries.map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = await hmacBytes(encoder.encode('WebAppData'), BOT_TOKEN);
  const calc = await hmacHex(secret, check);
  if (calc !== hash) return null;
  const authDate = Number(p.get('auth_date') || 0);
  if (!authDate || (Date.now() / 1000 - authDate) > 86400) return null;
  try { return JSON.parse(p.get('user') || 'null'); } catch { return null; }
}
async function makeToken(userId) {
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const payload = `${userId}.${exp}`;
  const sig = await hmacHex(encoder.encode(BOT_TOKEN), payload);
  return `${payload}.${sig}`;
}
async function kvGet(key) {
  const r = await fetch(`${KV_URL}/get/${encodeURIComponent(key)}`, { headers: { Authorization: `Bearer ${KV_TOKEN}` } });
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
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!BOT_TOKEN || !KV_URL || !KV_TOKEN) return res.status(500).json({ error: 'Env not configured' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  // ЛОГИРОВАНИЕ: проверяем, приходит ли initData
  console.log('INIT_DATA_LEN:', (body.initData || '').length);
  console.log('INIT_DATA_HEAD:', (body.initData || '').slice(0, 150));
  console.log('HAS_HASH:', (body.initData || '').includes('hash='));

  const user = await verifyMiniApp(body.initData || '');
  console.log('VERIFY_RESULT:', user ? ('OK user.id=' + user.id) : 'FAILED');

  if (!user || !user.id) return res.status(400).json({ error: 'Invalid initData' });

  const userId = String(user.id);
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ').trim() || user.username || 'Пользователь';
  const key = `data:${userId}`;
  const existing = await kvGet(key);
  if (!existing) {
    await kvSet(key, { profile: { name, username: user.username || '' }, projects: [], goals: [], tasks: [], reviews: [] });
  }
  const token = await makeToken(userId);
  return res.status(200).json({ token, name });
}
