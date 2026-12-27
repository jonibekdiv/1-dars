/* Kill-feed reader with Claude vision (Vercel serverless function).
   The browser sends small pictures of NEW feed rows; this function keeps the API key secret,
   checks that the caller is a signed-in admin, limits the daily number of rows and asks Claude.
   Needs the environment variable ANTHROPIC_API_KEY (Vercel -> Settings -> Environment Variables). */
const SB_URL = process.env.SUPABASE_URL || 'https://rohzlcbvbjbfvobqpwdi.supabase.co';
const SB_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJvaHpsY2J2YmpiZnZvYnFwd2RpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3MjY5NDAsImV4cCI6MjExMDMwMjk0MH0.dVxi6tOdQzoDkY6_wZKdX5HTSSbSzYNaHrezCduLCQs';
const FAST = process.env.AI_MODEL || 'claude-haiku-5-5', STRONG = process.env.AI_MODEL_STRONG || 'claude-sonnet-5-5';
const CAP = +process.env.AI_DAILY_CAP || 3000;                 // rows per admin per day
const PRICE = { 'claude-haiku-5-5': [0.1, 0.5], 'claude-sonnet-5-5': [2, 10] };   // US dollars per million tokens: input, output
const usd = (model, u) => { const p = PRICE[model]; return p && u ? ((u.input_tokens || 0) * p[0] + (u.output_tokens || 0) * p[1]) / 1e6 : 0; };
/* Reading one feed row needs no long thinking. These models refuse `temperature`, and each turns thinking off its own way. */
const TUNE = {
  'claude-haiku-5-5': { thinking: { type: 'disabled' }, output_config: { effort: 'low' } },
  'claude-sonnet-5-5': { thinking: { type: 'between_tools' }, output_config: { effort: 'low' }, fallbacks: 'default' }
};
const used = new Map();                                        // userId -> { day, n }   (per server instance: a soft limit)

const PROMPT = roster => `Each image is ONE row of the kill feed of a PUBG Mobile esports broadcast, cut from the observer screen and enlarged.
A row reads left to right: [attacker team tag + name] [weapon icon] [optional small icon] [victim team tag + name].
- A crawling / kneeling person icon after the weapon means KNOCK (victim is down, not dead).
- No such icon means KILL. A car icon means VEHICLE kill.
- Only a victim name with a zone / lightning / fall / bomb icon and NO attacker name means ZONE (no attacker).
- Team tags are usually short (2-5 characters) and written right before the player name; the attacker and the victim are always in DIFFERENT teams.
Players in this match, as "TAG | name" (when what you read matches one of them, answer with the name spelled EXACTLY like in this list; prefer the closest list entry over your own spelling):
${roster.map(r => '- ' + (r.tag ? r.tag + ' | ' : '') + r.name).join('\n')}
Answer with ONLY a JSON array, one object per image in the same order:
[{"i":0,"attacker":"name or null","attacker_tag":"tag or null","victim":"name","victim_tag":"tag or null","type":"knock|kill|vehicle|zone","conf":0.0-1.0}]
Use "?" for a name you cannot read and lower "conf" when unsure. If an image is not a kill-feed row at all, return {"i":n,"victim":"?","conf":0}. Never invent names.`;

async function ask(model, images, roster) {
  const content = images.map(d => { const m = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(d); return m && { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }; }).filter(Boolean);
  if (!content.length) return { rows: [] };
  content.push({ type: 'text', text: PROMPT(roster) });
  const tune = TUNE[model] || {};
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: Object.assign({ 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, tune.fallbacks ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}),
    body: JSON.stringify(Object.assign({ model, max_tokens: 160 * images.length + 80, messages: [{ role: 'user', content }] }, tune))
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
  // the key costs money: the caller must be real tournament staff (owner, admin or streamer), not just any signed-in account.
  // RLS already limits these rows to the caller, so a non-empty answer means they belong to at least one tournament.
  try {
    const h = { apikey: SB_KEY, Authorization: 'Bearer ' + tok };
    const [am, ow] = await Promise.all([
      fetch(SB_URL + '/rest/v1/overlay_room_admins?select=room&limit=1', { headers: h }),
      fetch(SB_URL + '/rest/v1/overlay_owners?select=email&limit=1', { headers: h })
    ]);
    if (!am.ok || !ow.ok) return res.status(502).json({ error: 'auth_unreachable' });
    const staff = ((await am.json()) || []).length || ((await ow.json()) || []).length;
    if (!staff) return res.status(403).json({ error: 'not_staff' });
  } catch (e) { return res.status(502).json({ error: 'auth_unreachable' }); }
  const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch (e) { return {}; } })() : (req.body || {});
  const images = (Array.isArray(body.images) ? body.images : []).filter(x => typeof x === 'string' && x.length < 600000).slice(0, 8);
  const roster = (Array.isArray(body.roster) ? body.roster : []).map(x => typeof x === 'object' && x ? { name: String(x.name || '').slice(0, 40), tag: String(x.tag || '').slice(0, 12) } : { name: String(x).slice(0, 40), tag: '' }).filter(r => r.name).slice(0, 240);
  if (!images.length) return res.status(400).json({ error: 'no_images' });
  const day = new Date().toISOString().slice(0, 10), u = used.get(user.id) || { day, n: 0 };
  if (u.day !== day) { u.day = day; u.n = 0; }
  if (u.n + images.length > CAP) return res.status(429).json({ error: 'daily_cap', cap: CAP });
  u.n += images.length; used.set(user.id, u);
  try {
    let { rows, usage } = await ask(FAST, images, roster);
    let cost = usd(FAST, usage);
    // doubtful rows are asked again with the stronger model
    const known = new Set(roster.map(r => r.name.toLowerCase()));
    const off = n => n && n !== '?' && n !== 'null' && known.size && !known.has(String(n).toLowerCase());   // a name that is not on the list = probably misread
    const weak = images.map((_, i) => i).filter(i => { const r = rows.find(x => x.i === i); return !r || (r.conf || 0) < .8 || r.victim === '?' || r.attacker === '?' || off(r.victim) || off(r.attacker); });
    if (weak.length && STRONG && STRONG !== FAST) {
      // the second opinion is a bonus: if it fails, the first reading still goes back
      const again = await ask(STRONG, weak.map(i => images[i]), roster).catch(() => ({ rows: [] }));
      cost += usd(STRONG, again.usage);
      again.rows.forEach((r, k) => { const i = weak[k]; rows = rows.filter(x => x.i !== i).concat(Object.assign({}, r, { i, strong: true })); });
    }
    res.status(200).json({ rows, used: u.n, cap: CAP, usage, cost });
  } catch (e) { res.status(502).json({ error: String(e.message || e).slice(0, 200) }); }
};
