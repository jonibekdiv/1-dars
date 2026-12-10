/* Kill-feed reader with Claude vision (Vercel serverless function).
   The browser sends small pictures of NEW feed rows; this function keeps the API key secret,
   checks that the caller is a signed-in admin, limits the daily number of rows and asks Claude.
   Needs the environment variable ANTHROPIC_API_KEY (Vercel -> Settings -> Environment Variables). */
const SB_URL = process.env.SUPABASE_URL || 'https://rohzlcbvbjbfvobqpwdi.supabase.co';
const SB_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJvaHpsY2J2YmpiZnZvYnFwd2RpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3MjY5NDAsImV4cCI6MjExMDMwMjk0MH0.dVxi6tOdQzoDkY6_wZKdX5HTSSbSzYNaHrezCduLCQs';
const FAST = process.env.AI_MODEL || 'claude-haiku-5-5', STRONG = process.env.AI_MODEL_STRONG || 'claude-sonnet-5-5';
const CAP = +process.env.AI_DAILY_CAP || 3000;                 // rows per admin per day
const used = new Map();                                        // userId -> { day, n }   (per server instance: a soft limit)

const PROMPT = roster => `Each image is ONE row of the kill feed of a PUBG Mobile esports broadcast (names are often Cyrillic or Latin with symbols).
A row looks like: [attacker name] [weapon icon] [optional icon] [victim name]. Icons: a crawling-person icon means KNOCK (the victim is down), no such icon means KILL, a car icon means VEHICLE kill, a lone victim name with a lightning/zone icon and no attacker means ZONE.
Known players (spell names exactly like this when a name matches one of them, otherwise copy what you read):
${roster.map(n => '- ' + n).join('\n')}
Answer with ONLY a JSON array, one object per image in the same order:
[{"i":0,"attacker":"name or null","victim":"name","type":"knock|kill|vehicle|zone","conf":0.0-1.0}]
Use "?" for a name you cannot read, and lower "conf" when unsure. Never invent names.`;

async function ask(model, images, roster) {
  const content = images.map(d => { const m = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(d); return m && { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }; }).filter(Boolean);
  if (!content.length) return { rows: [] };
  content.push({ type: 'text', text: PROMPT(roster) });
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model, max_tokens: 120 * images.length + 60, messages: [{ role: 'user', content }] })
  });
  const j = await r.json();
  if (!r.ok) throw new Error((j.error && j.error.message) || 'AI error ' + r.status);
  const text = ((j.content || []).find(c => c.type === 'text') || {}).text || '[]';
  const m = /\[[\s\S]*\]/.exec(text);
  let rows = []; try { rows = JSON.parse(m ? m[0] : '[]'); } catch (e) { rows = []; }
  return { rows, usage: j.usage };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'no_key' });
  // only a signed-in admin may spend the key
  const tok = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!tok) return res.status(401).json({ error: 'login' });
  let user;
  try {
    const u = await fetch(SB_URL + '/auth/v1/user', { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + tok } });
    if (!u.ok) return res.status(401).json({ error: 'login' });
    user = await u.json();
  } catch (e) { return res.status(502).json({ error: 'auth_unreachable' }); }
  const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch (e) { return {}; } })() : (req.body || {});
  const images = (Array.isArray(body.images) ? body.images : []).filter(x => typeof x === 'string' && x.length < 400000).slice(0, 6);
  const roster = (Array.isArray(body.roster) ? body.roster : []).map(x => String(x).slice(0, 40)).slice(0, 240);
  if (!images.length) return res.status(400).json({ error: 'no_images' });
  const day = new Date().toISOString().slice(0, 10), u = used.get(user.id) || { day, n: 0 };
  if (u.day !== day) { u.day = day; u.n = 0; }
  if (u.n + images.length > CAP) return res.status(429).json({ error: 'daily_cap', cap: CAP });
  u.n += images.length; used.set(user.id, u);
  try {
    let { rows, usage } = await ask(FAST, images, roster);
    // doubtful rows are asked again with the stronger model
    const weak = images.map((_, i) => i).filter(i => { const r = rows.find(x => x.i === i); return !r || (r.conf || 0) < .7 || r.victim === '?' || r.attacker === '?'; });
    if (weak.length && STRONG && STRONG !== FAST) {
      const again = await ask(STRONG, weak.map(i => images[i]), roster);
      again.rows.forEach((r, k) => { const i = weak[k]; rows = rows.filter(x => x.i !== i).concat(Object.assign({}, r, { i, strong: true })); });
    }
    res.status(200).json({ rows, used: u.n, cap: CAP, usage });
  } catch (e) { res.status(502).json({ error: String(e.message || e).slice(0, 200) }); }
};
