/* New tournament, asked step by step, and the "one file" reader (JSON, ZIP, Excel, CSV, plain text, pictures).
   Everything is kept in a draft; nothing is written to the database before the last button. */
const Setup = (() => {
  const esc = U.esc, up = s => String(s || '').trim().toUpperCase();
  const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '');
  const MAPS = ['ERANGEL', 'MIRAMAR', 'SANHOK', 'VIKENDI', 'RONDO', 'LIVIK', 'NUSA', 'KARAKIN'];
  const IMG = /\.(png|jpe?g|webp|gif|svg|bmp|avif)$/i;

  /* ---------- reading ---------- */
  const pick = (o, ...k) => { for (const x of k) if (o && o[x] !== undefined && o[x] !== null && o[x] !== '') return o[x]; return ''; };
  const str = v => typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
  const clean = s => s.replace(/^\s*(?:\d{1,2}\s*[.):]\s*|[-•*–]\s+)/, '').trim();
  const flagOf = s => /^[a-z]{2}$/i.test(s || '') ? s.toLowerCase() : '';
  function team(t, key) {
    if (Array.isArray(t)) t = { name: key, players: t };
    if (!t || typeof t !== 'object') return null;
    const name = str(pick(t, 'name', 'nom', 'nomi', 'team', 'jamoa', 'title')) || str(key), tag = str(pick(t, 'tag', 'teg', 'short'));
    let pl = pick(t, 'players', 'roster', 'oyinchilar', "o'yinchilar", 'members') || [];
    if (typeof pl === 'string') pl = pl.split(/[,;\n]/); if (!Array.isArray(pl)) pl = Object.values(pl);
    return name || tag ? { tag, name: name || tag, flag: flagOf(str(pick(t, 'flag', 'country', 'davlat'))), logo: str(pick(t, 'logo', 'avatar', 'image', 'rasm')),
      players: pl.map(p => p && typeof p === 'object' ? { name: str(pick(p, 'name', 'nick', 'nik', 'ign', 'nom')), photo: str(pick(p, 'photo', 'avatar', 'image', 'rasm', 'foto')) } : { name: str(p), photo: '' }).filter(p => p.name) } : null;
  }
  function fromJson(j) {
    const o = { teams: [], info: {} }, src = Array.isArray(j) ? j : pick(j, 'teams', 'jamoalar', 'komandalar') || [];
    o.teams = (Array.isArray(src) ? src.map(t => team(t)) : Object.entries(src).map(([k, t]) => team(t, k))).filter(Boolean);
    if (Array.isArray(j) || !j) return o;
    const t = j.tournament && typeof j.tournament === 'object' ? j.tournament : j.turnir && typeof j.turnir === 'object' ? j.turnir : j, i = o.info;
    i.name = str(j.tournament) || str(j.turnir) || str(pick(t, 'title', 'name', 'nom', 'nomi')); i.stage = str(pick(t, 'stage', 'bosqich')); i.logo = str(pick(t, 'logo', 'avatar'));
    i.prize = str(pick(t, 'prize', 'mukofot') || pick(j, 'prize', 'mukofot')); i.start = str(pick(t, 'start', 'date', 'sana') || pick(j, 'start', 'date', 'sana'));
    const rows = pick(t, 'prizes', 'mukofotlar') || pick(j, 'prizes', 'mukofotlar'); if (Array.isArray(rows)) i.prizes = rows.map((x, n) => str(x).includes('|') ? str(x) : `${n + 1}-o'rin | ${str(x)}`).join('\n');
    const m = pick(j, 'maps', 'kartalar', 'xaritalar'); if (Array.isArray(m)) i.maps = m.map(x => typeof x === 'object' && x ? { name: up(str(pick(x, 'name', 'nom', 'nomi'))), img: str(pick(x, 'image', 'img', 'rasm', 'photo')) } : { name: up(str(x)), img: '' }).filter(x => x.name);
    const p = pick(j, 'points', 'ballar'), pl = Array.isArray(p) ? p : p && pick(p, 'place', 'orin'); if (Array.isArray(pl)) i.place = pl.map(x => +x || 0);
    const k = p && !Array.isArray(p) ? pick(p, 'kill') : pick(j, 'kill'); if (k !== '' && !isNaN(+k)) i.kill = +k;
    const sp = pick(j, 'sponsors', 'homiylar'); if (Array.isArray(sp)) i.sponsors = sp.map(x => str(x) || str(pick(x, 'logo', 'image'))).filter(Boolean);
    const cs = pick(j, 'casters', 'sharhlovchilar'); if (Array.isArray(cs)) i.casters = cs.slice(0, 2).map(x => str(x) || str(pick(x, 'name', 'nom')));
    return o;
  }
  /* text -> { teams, info, error }. Accepts JSON; one team per line "TAG, Name, uz, Nick1 …" (comma, ";" or tab);
     or blocks separated by an empty line: the team name, then one nick per line. "#" lines are notes. */
  function parse(txt) {
    txt = String(txt || '').replace(/^\uFEFF/, '').trim().replace(/^```\w*\s*/, '').replace(/\s*```$/, '');
    if (/^[\[{]/.test(txt)) {
      try { return fromJson(JSON.parse(txt)); } catch (e) {
        const m = /position (\d+)/.exec(e.message), n = m ? txt.slice(0, +m[1]).split('\n').length : 0;
        return { teams: [], info: {}, error: `JSON faylda xato bor${n ? ` (${n}-qator atrofida)` : ''}: vergul yoki qo'shtirnoq tushib qolgan bo'lishi mumkin.` };
      }
    }
    const lines = txt.split(/\r?\n/).filter(l => !/^\s*#/.test(l)), blocks = lines.join('\n').split(/\n\s*\n/).map(b => b.split('\n').map(clean).filter(Boolean)).filter(b => b.length);
    if (!lines.some(l => /[,;\t]/.test(l)) && blocks.some(b => b.length > 2))
      return { info: {}, teams: blocks.map(b => ({ tag: '', name: b[0].replace(/\s*:$/, ''), flag: '', logo: '', players: b.slice(1).map(n => ({ name: n, photo: '' })) })) };
    const sep = lines.some(l => l.includes('\t')) ? '\t' : lines.some(l => l.includes(';')) && !lines.some(l => l.includes(',')) ? ';' : ',';
    const rows = lines.filter(l => l.trim()).map(l => l.split(sep).map(x => x.trim().replace(/^"(.*)"$/, '$1').trim()));
    if (rows.length && /^(tag|teg)$/i.test(rows[0][0])) rows.shift();
    return { info: {}, teams: rows.filter(a => a[0]).map(a => { const f = !a[2] || flagOf(a[2]); return { tag: a[0], name: a[1] || a[0], flag: flagOf(a[2]), logo: '', players: a.slice(f ? 3 : 2).filter(Boolean).map(n => ({ name: n, photo: '' })) }; }) };
  }
  async function unzip(buf) {
    const v = new DataView(buf), b = new Uint8Array(buf), out = []; let e = b.length - 22, total = 0;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('ZIP fayl buzilgan');
    let p = v.getUint32(e + 16, true);
    for (let n = Math.min(600, v.getUint16(e + 10, true)); n > 0 && v.getUint32(p, true) === 0x02014b50; n--) {
      const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), full = v.getUint32(p + 24, true), ln = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true);
      const name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + ln)); p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      if (/\/$|(^|\/)(__MACOSX|\.)/.test(name) || (how !== 0 && how !== 8)) continue;
      if ((total += full) > 150e6) throw new Error('ZIP juda katta (150 MB gacha)');
      const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = new Blob([b.subarray(s, s + size)]);
      out.push({ name, blob: how ? await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() : raw });
    }
    return out;
  }
  async function sheet(files) {                                    // first sheet of an .xlsx as tab-separated text
    const get = async re => { const f = files.filter(x => re.test(x.name)).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))[0]; return f ? new DOMParser().parseFromString(await f.blob.text(), 'text/xml') : null; };
    const tx = e => [...e.getElementsByTagName('t')].map(t => t.textContent).join(''), ss = await get(/sharedStrings\.xml$/), sh = await get(/worksheets\/sheet\d+\.xml$/);
    const S = ss ? [...ss.getElementsByTagName('si')].map(tx) : []; if (!sh) return '';
    return [...sh.getElementsByTagName('row')].map(r => { const a = [];
      [...r.getElementsByTagName('c')].forEach(c => { const col = [...(c.getAttribute('r') || '').replace(/\d/g, '')].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1, val = c.getElementsByTagName('v')[0], t = c.getAttribute('t');
        a[col < 0 ? a.length : col] = (t === 's' ? S[+val.textContent] || '' : t === 'inlineStr' ? tx(c) : val ? val.textContent : '').replace(/[\t\n]/g, ' '); });
      return Array.from(a, x => x || '').join('\t'); }).join('\n');
  }
  /* any mix of files -> { teams, info, imgs: [{name, blob}], errors } */
  async function read(files) {
    const o = { teams: [], info: {}, imgs: [], errors: [] };
    const text = t => { const r = parse(t); if (r.error) o.errors.push(r.error); o.teams.push(...r.teams); Object.keys(r.info).forEach(k => { const v = r.info[k]; if (v !== '' && v !== undefined) o.info[k] = v; }); };
    for (const f of files) {
      const name = f.webkitRelativePath || f.name;
      try {
        if (/\.xlsx$/i.test(name)) text(await sheet(await unzip(await f.arrayBuffer())));
        else if (/\.zip$/i.test(name)) for (const z of await unzip(await f.arrayBuffer())) {
          if (IMG.test(z.name)) o.imgs.push({ name: z.name, blob: /\.svg$/i.test(z.name) ? new Blob([z.blob], { type: 'image/svg+xml' }) : z.blob });
          else if (/\.xlsx$/i.test(z.name)) text(await sheet(await unzip(await z.blob.arrayBuffer())));
          else if (/\.(json|txt|csv|tsv)$/i.test(z.name)) text(await z.blob.text());
        }
        else if (IMG.test(name) || /^image\//.test(f.type)) o.imgs.push({ name, blob: f });
        else if (/\.(json|txt|csv|tsv)$/i.test(name) || /^text\/|json/.test(f.type)) text(await f.text());
        else o.errors.push(`${name}: bu turdagi fayl o'qilmaydi. JSON, Excel (.xlsx), CSV, TXT, ZIP yoki rasm bo'lsin.`);
      } catch (e) { o.errors.push(`${name}: fayl o'qilmadi (${e.message || e})`); }
    }
    return o;
  }
  /* The pictures go to their owners by file name. to = { teams, info }; img(blob, px) makes the small picture.
     A "logo" in the JSON may be a file name of the ZIP, a data: address or a link. Returns names nobody wanted. */
  async function attach(to, imgs, img, errors) {
    const base = n => n.split('/').pop().replace(/\.[^.]+$/, ''), used = new Set();
    const ref = async (v, px) => {
      if (!v) return '';
      const f = imgs.find(x => x.name === v || x.name.split('/').pop().toLowerCase() === v.split('/').pop().toLowerCase());
      if (f) { used.add(f); return img(f.blob, px); }
      if (!/^(data:image\/|https:\/\/)/i.test(v)) return '';
      try { const r = await fetch(v); if (!r.ok) throw 0; return await img(await r.blob(), px); } catch (e) { errors.push('Rasm havolasi ochilmadi, rasmni o\'zini yuklang: ' + v.slice(0, 80)); return ''; }
    };
    for (const t of to.teams) { if (t.logo && !t._ok) t.logo = await ref(t.logo, 200); for (const p of t.players) if (p.photo && !t._ok) p.photo = await ref(p.photo, 400); }
    if (to.info.logo) to.info.logo = await ref(to.info.logo, 400);
    if (to.info.maps) for (const m of to.info.maps) m.img = await ref(m.img, 1100);
    if (to.info.sponsors) { const s = []; for (const x of to.info.sponsors) { const r = await ref(x, 360); if (r) s.push(r); } to.info.sponsors = s; }
    const left = []; to.mapImgs = {};
    for (const f of imgs) {
      if (used.has(f)) continue;
      const n = norm(base(f.name)), dir = norm(f.name.split('/').slice(0, -1).join('/')), n1 = n.replace(/^(logo|team|jamoa)|(logo|avatar)$/g, '');
      const isMap = /map|xarita|karta/.test(dir) || MAPS.some(m => norm(m) === n) || (to.maps || []).some(m => m && norm(m) === n);
      const t = isMap ? null : n1 && (to.teams.find(t => norm(t.name) === n || norm(t.name) === n1) || to.teams.find(t => t.tag && (norm(t.tag) === n || norm(t.tag) === n1)) || (/^\d{1,2}$/.test(n1) ? to.teams[+n1 - 1] : null));
      const pl = isMap || t ? null : to.teams.flatMap(t => t.players).find(p => norm(p.name) && norm(p.name) === n);
      const px = isMap ? 1100 : pl ? 400 : t ? 200 : 400, sp = /sponsor|homiy/.test(dir + n), main = /^(logo|turnir|tournament|turnirlogo|tournamentlogo)$/.test(n);
      if (!isMap && !t && !pl && !sp && !main) { left.push(f); continue; }
      const src = await img(f.blob, px); if (!src) { errors.push(f.name + ': rasm o\'qilmadi (JPG yoki PNG qiling)'); continue; }
      if (isMap) to.mapImgs[up(base(f.name))] = src; else if (t) t.logo = src; else if (pl) pl.photo = src; else if (sp) (to.info.sponsors = to.info.sponsors || []).push(src); else to.info.logo = src;
    }
    return left;
  }
  const same = (a, b) => a.tag && b.tag ? up(a.tag).slice(0, 8) === up(b.tag).slice(0, 8) : norm(a.name) === norm(b.name);
  /* a list on top of the teams that are there: the same team is updated, players with the same nick keep their photo */
  function merge(teams, list) {
    let add = 0, upd = 0;
    list.forEach(a => {
      const tag = up(a.tag).slice(0, 8), mk = p => ({ id: U.uid(), name: p.name, photo: p.photo || '' }), t = teams.find(x => same(x, a));
      if (!t) { teams.push({ id: U.uid(), tag, name: a.name, flag: a.flag || '', logo: a.logo || '', players: a.players.map(mk) }); add++; return; }
      if (a.name) t.name = a.name; if (tag) t.tag = tag; if (a.flag) t.flag = a.flag; if (a.logo) t.logo = a.logo;
      if (a.players.length) t.players = a.players.map(p => { const o = t.players.find(x => x.name.toLowerCase() === p.name.toLowerCase()); if (o && p.photo) o.photo = p.photo; return o || mk(p); });
      upd++;
    });
    return { add, upd };
  }
  /* what is worth a look before the start */
  function issues(teams) {
    const out = [], nick = {}, tn = {}, nm = t => t.name || t.tag || '(nomsiz)';
    teams.forEach(t => {
      if (!t.name.trim()) out.push('Nomi yozilmagan jamoa bor');
      const k = norm(t.name); if (k && tn[k]) out.push(`${nm(t)}: ikki marta yozilgan`); tn[k] = 1;
      const n = t.players.filter(p => p.name.trim()).length; if (n < 4) out.push(`${nm(t)}: ${n} ta o'yinchi`); if (n > 6) out.push(`${nm(t)}: ${n} ta o'yinchi, ko'p emasmi?`);
      t.players.forEach(p => { const q = p.name.trim().toLowerCase(); if (!q) return; if (nick[q]) out.push(`${p.name} niki takrorlangan (${nick[q]}${nick[q] === nm(t) ? '' : ', ' + nm(t)})`); else nick[q] = nm(t); });
    });
    return [...new Set(out)];
  }
  const SAMPLE = { tournament: { name: 'QISH KUBOGI', stage: 'GRAND FINALS', logo: '', start: '2027-01-10 20:00', prize: "1 000 000 so'm", prizes: ['500 000', '300 000', '200 000'] },
    maps: [{ name: 'ERANGEL', image: 'erangel.jpg' }, { name: 'MIRAMAR', image: 'miramar.jpg' }, { name: 'SANHOK', image: '' }, { name: 'ERANGEL', image: '' }],
    points: { place: [10, 6, 5, 4, 3, 2, 1, 1], kill: 1 }, casters: ['', ''],
    teams: [{ name: 'ALPHA WOLVES', tag: 'ALPHA', flag: 'uz', logo: 'alpha.png', players: ['Nik1', 'Nik2', 'Nik3', 'Nik4'] }, { name: 'NIGHT OWLS', tag: 'OWLS', flag: 'uz', logo: 'owls.png', players: ['Nik5', 'Nik6', 'Nik7', 'Nik8'] }] };
  const PROMPT = `Quyidagi ro'yxatni (yoki rasmdagi ro'yxatni) faqat JSON qilib ber, boshqa hech narsa yozma. Niklarni aynan yozilgandek qoldir, bilmagan joyni bo'sh qoldir, o'zingdan qo'shma. Format:\n` + JSON.stringify({ tournament: { name: '' }, maps: ['ERANGEL', 'MIRAMAR'], teams: [{ name: 'Jamoa nomi', tag: 'TEG', flag: 'uz', players: ['Nik1', 'Nik2', 'Nik3', 'Nik4'] }] }, null, 1) + '\n\nRo\'yxat:\n';

  /* ---------- the steps ---------- */
  const KEY = 'pgo:setup', STEPS = ['Turnir', 'Jamoalar', 'Kartalar', 'Ball va mukofot', 'Strimer', 'Tekshirish'];
  const fresh = () => ({ step: 0, name: '', stage: 'GRAND FINALS', logo: '', theme: 'red', at: '', gap: 40, copy: '', teams: [], maps: ['', '', '', ''], imgs: {}, place: '10, 6, 5, 4, 3, 2, 1, 1', kill: 1, prize: '', prizes: '', sponsors: [], casters: ['', ''], members: [], room: '' });
  let d = fresh(), H = null, root = null, msg = null, paste = '', pend = [], busy = '', saveT = 0, lib = null, done = null;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => {
    const x = Object.assign({}, d, { members: d.members.map(m => Object.assign({}, m, { pw: '' })) });    // passwords are never kept on the computer
    try { localStorage.setItem(KEY, JSON.stringify(x)); } catch (e) { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(x, { imgs: {}, sponsors: [], teams: d.teams.map(t => Object.assign({}, t, { players: t.players.map(p => Object.assign({}, p, { photo: '' })) })) }))); } catch (e2) { /* full: the draft lives until the page closes */ } }
  }, 300); };
  const drop = () => { clearTimeout(saveT); localStorage.removeItem(KEY); };
  const pic = (src, w, id, label) => `<span class="up ${src ? 'has' : ''}" title="${label}">${src ? `<img src="${esc(src)}" alt="">` : `<i>+<small>${label}</small></i>`}<input type="file" accept="image/*" data-w="img" data-k="${w}" data-i="${id}" aria-label="${label}"></span>`;
  const fld = (k, label, ph, hint, x) => `<label class="wf"><b>${label}</b><input data-w="f" data-k="${k}" value="${esc(d[k])}" placeholder="${esc(ph)}" ${x || ''}>${hint ? `<span>${hint}</span>` : ''}</label>`;
  const mapsUsed = () => [...new Set(d.maps.map(up).filter(Boolean))];
  const VIEW = [
    () => `<h2>Turnir haqida</h2><p class="wl">Faqat nomi shart. Qolganini keyin ham o'zgartirsa bo'ladi.</p>
      <div class="wd sm" id="wdrop"><b>📁 Tayyor faylingiz bormi?</b><span>Bitta JSON yoki ZIP tashlang: nom, jamoalar, kartalar va mukofot o'zi to'ladi.</span><input type="file" multiple data-w="files" accept=".json,.xlsx,.csv,.tsv,.txt,.zip,image/*" aria-label="Tayyor fayl tanlash"></div>
      <div class="wa"><div>${pic(d.logo, 'logo', '', 'Turnir logosi')}</div><div>${fld('name', 'Turnir nomi *', 'Masalan: QISH KUBOGI', '', 'maxlength="40" autofocus')}${fld('stage', 'Bosqich', 'GRAND FINALS', "Ekranda nom ostida chiqadi", 'maxlength="30"')}</div></div>
      <div class="w2">${fld('at', "Birinchi match vaqti", '', "Yozsangiz, o'yinlar jadvali o'zi tuziladi", 'type="datetime-local"')}${fld('gap', 'Matchlar orasi (minut)', '40', '', 'type="number" min="10" max="240"')}</div>
      <div class="wf"><b>Overlay ko'rinishi</b><div class="wt">${Object.entries({ red: 'Suyuq qizil', winter: 'Qish', gold: 'Oltin final', neon: 'Neon shahar' }).map(([k, n]) => `<button type="button" class="${d.theme === k ? 'on' : ''}" data-w="theme" data-k="${k}"><img src="img/th/${k}.webp" alt=""><span>${n}</span></button>`).join('')}</div></div>
      ${H.rooms.length ? `<label class="wf"><b>Avvalgi turnirdan nusxa</b><select data-w="copy"><option value="">Yo'q, hammasini yangidan</option>${H.rooms.slice().reverse().map(r => `<option value="${esc(r.room)}" ${d.copy === r.room ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select><span>Jamoalar, logolar, kartalar va ballar tayyor bo'lib keladi, natijalar o'tmaydi.</span></label>` : ''}`,
    () => `<h2>Jamoalar va o'yinchilar</h2><p class="wl">Hammasini bitta fayl bilan yuklang yoki ro'yxatni shu yerga qo'ying.</p>
      <div class="wd" id="wdrop"><b>📁 Faylni shu yerga tashlang yoki bosing</b><span>JSON, Excel, CSV, TXT, ZIP va logolar. Bir nechtasini birga tanlasa ham bo'ladi.</span><input type="file" multiple data-w="files" accept=".json,.xlsx,.csv,.tsv,.txt,.zip,image/*" aria-label="Fayl tanlash"></div>
      <div class="row"><button data-w="sample">⬇ Namuna JSON</button><button data-w="prompt">🤖 AI uchun topshiriq</button><button data-w="addTeam">+ Bitta jamoa</button><button data-w="add20">+ 20 ta bo'sh jamoa</button></div>
      <details ${paste ? 'open' : ''}><summary>Matn qilib qo'yish (Telegramdan nusxalab)</summary><textarea data-w="paste" placeholder="ALPHA WOLVES&#10;Nik1&#10;Nik2&#10;Nik3&#10;Nik4&#10;&#10;NIGHT OWLS&#10;Nik5&#10;…">${esc(paste)}</textarea><button class="pri" data-w="addText">Ro'yxatni qo'shish</button><p class="hint">Yoki har qatorga bitta jamoa: TEG, Jamoa nomi, uz, Nik1, Nik2, Nik3, Nik4</p></details>
      <details><summary>Logolar qanday topiladi?</summary><p class="hint">Rasm nomi jamoa nomi yoki tegi bilan bir xil bo'lsin: <code>alpha.png</code>. Tartib raqami ham bo'ladi: <code>1.png</code>, <code>2.png</code>. O'yinchi rasmi nik bilan, karta rasmi karta nomi bilan: <code>erangel.jpg</code>. Hammasini JSON bilan birga bitta ZIP qilsangiz, bir marta yuklaysiz.</p></details>
      <div id="wsum"></div>
      <div class="wteams">${d.teams.map((t, i) => `<div class="wtm"><div class="wth">${pic(t.logo, 'team', t.id, 'Logo')}<div><input data-w="t" data-k="name" data-i="${t.id}" value="${esc(t.name)}" placeholder="${i + 1}-jamoa nomi" aria-label="Jamoa nomi"><input data-w="t" data-k="tag" data-i="${t.id}" value="${esc(t.tag)}" placeholder="Teg: ${esc(U.tag(t))}" maxlength="8" aria-label="Teg"></div><button class="dng" data-w="delTeam" data-i="${t.id}" title="Jamoani o'chirish">✕</button></div>
        <div class="wpl">${t.players.map((p, j) => `<input data-w="p" data-i="${t.id}" data-j="${j}" value="${esc(p.name)}" placeholder="${j + 1}-o'yinchi" aria-label="${j + 1}-o'yinchi niki">`).join('')}${t.players.length < 6 ? `<button data-w="addPl" data-i="${t.id}">+ O'yinchi</button>` : ''}</div></div>`).join('')}</div>`,
    () => `<h2>Kartalar</h2><p class="wl">Nechta match bo'ladi va har biri qaysi kartada?</p>
      <div class="wn" role="group" aria-label="Matchlar soni">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<button data-w="num" data-k="${n}" class="${d.maps.length === n ? 'on' : ''}">${n}</button>`).join('')}</div>
      <datalist id="wmaps">${MAPS.map(m => `<option value="${m}">`).join('')}</datalist>
      <div class="wmaps">${d.maps.map((m, i) => { const k = up(m); return `<div class="wmp"><b>${i + 1}-match</b><input list="wmaps" data-w="map" data-i="${i}" value="${esc(m)}" placeholder="Karta nomi" maxlength="20" aria-label="${i + 1}-match kartasi">${k ? pic(d.imgs[k], 'map', k, 'Karta rasmi') : '<span class="up off"><i><small>Avval nomini yozing</small></i></span>'}</div>`; }).join('')}</div>
      <p class="hint">Bir xil karta takrorlansa, rasmni bir marta yuklaysiz. ${lib && lib.n ? 'Avvalgi turnirlardagi karta rasmlari o\'zi qo\'yiladi.' : ''}</p>`,
    () => `<h2>Ball va mukofot</h2><p class="wl">Odatdagi ballar tayyor turibdi. O'zgartirmasangiz ham bo'ladi.</p>
      <div class="w2">${fld('place', "O'rin uchun ball", '10, 6, 5, 4, 3, 2, 1, 1', "1-o'rindan boshlab, vergul bilan")}${fld('kill', 'Har bir kill uchun', '1', '', 'type="number" min="0" max="20"')}</div>
      <div class="w2">${fld('prize', 'Umumiy mukofot', "Masalan: 1 000 000 so'm", "Yozsangiz, «Prize Pool» kartasi tayyor bo'ladi", 'maxlength="40"')}<label class="wf"><b>Mukofot taqsimoti</b><textarea data-w="f" data-k="prizes" placeholder="1-o'rin | 500 000&#10;2-o'rin | 300 000&#10;3-o'rin | 200 000">${esc(d.prizes)}</textarea></label></div>
      <div class="w2"><label class="wf"><b>1-sharhlovchi</b><input data-w="cast" data-i="0" value="${esc(d.casters[0])}" placeholder="Ixtiyoriy" maxlength="40"></label><label class="wf"><b>2-sharhlovchi</b><input data-w="cast" data-i="1" value="${esc(d.casters[1])}" placeholder="Ixtiyoriy" maxlength="40"></label></div>
      <div class="wf"><b>Homiy logolari</b><div class="spn">${d.sponsors.map((s, i) => `<span class="up has"><img src="${esc(s)}" alt=""><button class="dng" data-w="delSp" data-i="${i}" title="O'chirish">✕</button></span>`).join('')}${pic('', 'sponsor', '', 'Homiy')}</div></div>`,
    () => `<h2>Strimer va yordamchi adminlar</h2><p class="wl">Har biriga login va parol bering. Keyinroq ham qo'shsa bo'ladi.</p>
      <div class="wmem">${d.members.map((m, i) => `<div class="wmb"><select data-w="m" data-k="role" data-i="${i}" aria-label="Vazifasi"><option value="streamer" ${m.role !== 'admin' ? 'selected' : ''}>🎮 Strimer</option><option value="admin" ${m.role === 'admin' ? 'selected' : ''}>🛠 Admin</option></select><input data-w="m" data-k="login" data-i="${i}" value="${esc(m.login)}" placeholder="Login" autocapitalize="none" spellcheck="false" autocomplete="off"><input data-w="m" data-k="pw" data-i="${i}" value="${esc(m.pw)}" placeholder="Parol (kamida 6 belgi)" autocomplete="off"><button data-w="genPw" data-i="${i}" title="Parol o'ylab topish">🎲</button><button class="dng" data-w="delMem" data-i="${i}" title="O'chirish">✕</button></div>`).join('')}</div>
      <div class="row"><button class="pri" data-w="addMem">+ Strimer qo'shish</button></div>
      <p class="hint"><b>Strimer</b> pult orqali sahna, banner va musiqani boshqaradi. <b>Admin</b> butun panelni boshqaradi va killarni yozadi.</p>`,
    () => { const nP = d.teams.reduce((s, t) => s + t.players.filter(p => p.name.trim()).length, 0), nL = d.teams.filter(t => t.logo).length, mu = mapsUsed(), mi = mu.filter(m => d.imgs[m]).length, is = issues(d.teams);
      const r = (ok, s, h, t) => `<button class="wr" data-w="go" data-k="${s}"><i class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '!'}</i><span><b>${h}</b>${t}</span><em>O'zgartirish</em></button>`;
      return `<h2>Tekshirib oling</h2><p class="wl">Sariq belgi to'xtatmaydi, keyinroq to'ldirsangiz bo'ladi.</p>
      ${r(d.name.trim(), 0, esc(d.name || 'Nom yozilmagan'), `${esc(d.stage)}${d.at ? ' · ' + U.day(new Date(d.at)) + ' ' + U.hm(new Date(d.at)) : ''}`)}
      ${r(d.teams.length && !is.length, 1, `${d.teams.length} ta jamoa, ${nP} ta o'yinchi`, `Logo: ${nL} / ${d.teams.length}${is.length ? ` · ${is.length} ta ogohlantirish` : ''}`)}
      ${r(mu.length && mi === mu.length, 2, `${d.maps.length} ta match`, mu.length ? esc(d.maps.map(m => up(m) || '?').join(', ')) + ` · rasm: ${mi} / ${mu.length}` : 'Kartalar tanlanmagan')}
      ${r(true, 3, `Kill: ${+d.kill || 0} ball`, `O'rinlar: ${esc(d.place)}${d.prize ? ' · ' + esc(d.prize) : ''}`)}
      ${r(true, 4, d.members.length ? `${d.members.length} ta foydalanuvchi` : 'Strimer qo\'shilmagan', d.members.map(m => esc(m.login)).filter(Boolean).join(', ') || 'Keyin qo\'shsa bo\'ladi')}
      ${is.length ? `<details class="wis"><summary>Jamoalardagi ogohlantirishlar (${is.length})</summary>${is.slice(0, 40).map(x => `<div>${esc(x)}</div>`).join('')}</details>` : ''}`; }
  ];
  const doneHtml = () => `<div class="wz wdone"><h2>✔ ${esc(done.name)} tayyor</h2>${done.warn.length ? `<div class="box warn">${done.warn.map(esc).join('<br>')}</div>` : ''}
    <a class="btn pri wbig" href="${esc(done.href)}">Boshqarishni ochish →</a>
    <div class="wlk"><span><b>OBS havolasi</b>Browser manbasi, 1920 × 1080</span><button data-w="cp" data-v="${esc(done.obs)}">Nusxalash</button></div>
    <div class="wlk"><span><b>Tomoshabinlar jadvali</b>Telefonda ochiladi</span><button data-w="cp" data-v="${esc(done.table)}">Nusxalash</button></div>
    ${done.members.map(m => `<div class="wlk"><span><b>${m.role === 'admin' ? '🛠' : '🎮'} ${esc(m.login)}</b>Login, parol va havolalar bitta xabarda</span><button data-w="cp" data-v="${esc(m.msg)}">Xabarni nusxalash</button></div>`).join('')}
    ${done.members.length ? '<p class="hint">Parollar faqat hozir ko\'rinadi. Xabarni nusxalab, egasiga yuboring.</p>' : ''}<button data-w="close">Turnirlar ro'yxati</button></div>`;
  function sum() {
    const e = root.querySelector('#wsum'); if (!e) return; const is = issues(d.teams);
    e.innerHTML = d.teams.length ? `<div class="wsm"><b>${d.teams.length} jamoa</b><span>${d.teams.reduce((s, t) => s + t.players.filter(p => p.name.trim()).length, 0)} o'yinchi</span><span>Logo ${d.teams.filter(t => t.logo).length} / ${d.teams.length}</span><button class="dng" data-w="clear">Hammasini o'chirish</button></div>${is.length ? `<details class="wis"><summary>⚠ ${is.length} ta joyni tekshiring</summary>${is.slice(0, 40).map(x => `<div>${esc(x)}</div>`).join('')}</details>` : ''}` : '';
  }
  function render(top) {
    if (done) { root.innerHTML = doneHtml(); scrollTo(0, 0); return; }
    const last = d.step === STEPS.length - 1, y = scrollY;
    root.innerHTML = `<div class="wz"><div class="wtop"><button data-w="close">✕ Yopish</button><span>${d.step + 1} / ${STEPS.length}</span><button data-w="reset">Yangidan boshlash</button></div>
      <ol class="wst">${STEPS.map((s, i) => `<li class="${i === d.step ? 'on' : i < d.step ? 'ok' : ''}"><button data-w="go" data-k="${i}" ${i === d.step ? 'aria-current="step"' : ''}><i>${i < d.step ? '✓' : i + 1}</i><span>${s}</span></button></li>`).join('')}</ol>
      ${msg ? `<div class="wmsg ${msg.bad ? 'bad' : ''}" role="status">${msg.t.map(esc).join('<br>')}</div>` : ''}
      <section class="wbody">${VIEW[d.step]()}</section>
      <div class="wfoot">${d.step ? '<button data-w="back">← Orqaga</button>' : '<span></span>'}<button class="pri" data-w="${last ? 'create' : 'next'}" ${busy ? 'disabled' : ''}>${busy ? esc(busy) : last ? (d.room ? 'Yana urinish' : '✔ Turnirni yaratish') : d.step === 1 && !d.teams.length ? "Keyinroq kiritaman →" : 'Davom etish →'}</button></div></div>`;
    sum(); if (top) scrollTo(0, 0); else scrollTo(0, y);
  }
  const say = (t, bad) => { msg = t && t.length ? { t: [].concat(t), bad } : null; };
  async function take(o) {                                          // what a file or a pasted text brought
    const er = o.errors || [], img = (b, px) => H.image(b, px, px > 1000 ? .86 : .82), i = o.info;
    const before = d.teams.length, r = { teams: o.teams, info: i, maps: d.maps };
    // pictures sent alone belong to the teams already here
    let left;
    if (o.teams.length) left = await attach(r, o.imgs.concat(pend), img, er);
    const m = merge(d.teams, o.teams);
    const all = { teams: d.teams.map(t => Object.assign(t, { _ok: 1 })), info: o.teams.length ? {} : i, maps: d.maps };
    left = await attach(all, left || o.imgs.concat(pend), img, er); d.teams.forEach(t => delete t._ok);
    const inf = Object.assign({}, i, all.info.logo ? { logo: all.info.logo } : {}, all.info.sponsors ? { sponsors: all.info.sponsors } : {});
    const named = inf.name && !d.name.trim(); if (named) d.name = inf.name.slice(0, 40);   // a name typed by hand stays
    if (inf.stage) d.stage = inf.stage.slice(0, 30); if (inf.logo) d.logo = inf.logo; if (inf.prize) d.prize = inf.prize; if (inf.prizes) d.prizes = inf.prizes;
    if (inf.start) { const t = new Date(inf.start.replace(' ', 'T')); if (!isNaN(t)) d.at = local(t); }
    if (inf.maps && inf.maps.length) { d.maps = inf.maps.slice(0, 8).map(x => x.name.slice(0, 20)); inf.maps.forEach(x => { if (x.img) d.imgs[up(x.name).slice(0, 20)] = x.img; }); }
    Object.assign(d.imgs, r.mapImgs, all.mapImgs);
    if (inf.place) d.place = inf.place.join(', '); if (inf.kill !== undefined) d.kill = inf.kill; if (inf.sponsors) d.sponsors = d.sponsors.concat(inf.sponsors).slice(0, 12);
    if (inf.casters) d.casters = [0, 1].map(n => inf.casters[n] || d.casters[n]);
    pend = left; const t = [];
    if (m.add || m.upd) t.push(`✔ ${m.add} ta jamoa qo'shildi${m.upd ? `, ${m.upd} tasi yangilandi` : ''}. Logo: ${d.teams.filter(t => t.logo).length} / ${d.teams.length}.`); else if (o.imgs.length > left.length) t.push(`✔ Rasmlar joylandi. Logo: ${d.teams.filter(t => t.logo).length} / ${d.teams.length}.`);
    const got = [named && 'nomi', inf.maps && inf.maps.length && 'kartalar', (inf.prize || inf.prizes) && 'mukofot', inf.start && 'vaqti'].filter(Boolean); if (got.length) t.push('Fayldan yana olindi: ' + got.join(', ') + '.');
    if (left.length) t.push(`Egasi topilmagan rasmlar: ${left.slice(0, 8).map(f => f.name.split('/').pop()).join(', ')}${left.length > 8 ? '…' : ''}. Nomini jamoa nomi bilan bir xil qiling yoki qo'lda qo'ying.`);
    if (!t.length && !er.length) er.push("Ro'yxat topilmadi. Namuna JSON'ni yuklab, shunga o'xshatib to'ldiring.");
    say(t.concat(er.slice(0, 6)), er.length || (left.length && !m.add && d.teams.length === before)); save();
  }
  const local = t => new Date(t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  async function work(label, f) { busy = label; const b = root.querySelector('.wfoot .pri'); if (b) { b.disabled = true; b.textContent = label; } try { await f(); } catch (e) { say(['Xato: ' + (e.message || e)], 1); } busy = ''; render(); }
  async function library() {                                        // map pictures of the last tournaments
    if (lib) return; lib = { n: 0 };
    for (const r of H.rooms.slice(-3).reverse()) try { const m = U.normMaps(await Store.roomDoc(r.room, 'maps')); m.list.forEach(x => { const k = up(x.name); if (k && x.img && !lib[k]) { lib[k] = x.img; lib.n++; } }); } catch (e) { /* only a convenience */ }
    if (d.step === 2 && root.isConnected && !done) { fillImgs(); if (!root.contains(document.activeElement) || !/INPUT/.test(document.activeElement.tagName)) render(); }
  }
  const fillImgs = () => { if (lib) mapsUsed().forEach(k => { if (!d.imgs[k] && lib[k]) d.imgs[k] = lib[k]; }); };
  function check() {                                                // the only things that stop a step
    if (d.step === 0 && !d.name.trim()) return 'Turnir nomini yozing';
    if (d.step === 4) for (const m of d.members) { if (!m.login.trim() && !m.pw) continue; if (!m.login.trim()) return 'Loginni yozing yoki qatorni o\'chiring'; if (!m.ok && m.pw.trim().length < 6) return `${m.login}: parol kamida 6 belgi bo'lsin`; }
    return '';
  }
  function build(base) {
    const teams = d.teams.map(t => { const pl = t.players.filter(p => p.name.trim()); return { id: t.id, tag: up(t.tag), name: t.name.trim(), flag: t.flag || '', logo: t.logo || '', players: pl.map(p => Object.assign({}, p, { name: p.name.trim() })) }; }).filter(t => t.name || t.players.length);
    const rot = d.maps.map(m => up(m).replace(/,/g, ' ')), stage = up(d.stage) || 'GRAND FINALS', at = d.at ? new Date(d.at).getTime() : 0, place = d.place.split(/[,\s]+/).filter(Boolean).map(x => +x || 0);
    const c = U.normConfig(Object.assign(base || {}, { title: up(d.name), stages: [{ id: 'main', name: stage, teams: null }], stageId: 'main', stage, logo: d.logo, theme: d.theme, teams, sponsors: d.sponsors, rot: rot.some(Boolean) ? rot.join(', ') : '',
      points: { place: place.length ? place : [10, 6, 5, 4, 3, 2, 1, 1], kill: Math.max(0, +d.kill || 0) }, casters: d.casters.map(n => ({ name: up(n), sub: 'SHARHLOVCHI' })),
      sched: at ? d.maps.map((m, i) => ({ id: U.uid(), at: at + i * Math.max(10, +d.gap || 40) * 6e4, name: 'Match ' + (i + 1), map: rot[i] })) : [] }));
    c.cards = c.cards.filter(x => x.h1 !== 'PRIZE POOL'); if (d.prize.trim() || d.prizes.trim()) c.cards.unshift({ id: U.uid(), h1: 'PRIZE POOL', h2: '', big: d.prize.trim(), rows: d.prizes.trim() });
    const live = U.defLive(1); if (rot[0]) live.map = rot[0];
    return { config: c, live, maps: { list: mapsUsed().map(k => ({ id: U.uid(), name: k, img: d.imgs[k] || '', drops: {} })) } };
  }
  async function create() {
    if (!d.name.trim()) { d.step = 0; say(['Turnir nomini yozing'], 1); return render(1); }
    const at = d.step; d.step = 4; const bad = check(); if (bad) { say([bad], 1); return render(1); } d.step = at;
    await work('Yaratilmoqda…', async () => {
      let base = null; if (d.copy) { const c = await Store.roomDoc(d.copy, 'config'); if (c) base = H.copyOf(c, d.name); }
      if (!d.room) { const r = await Store.createRoom(d.name.trim()); if (r.error) throw new Error(r.error); d.room = r.room; save(); }   // a second try goes on with the same tournament
      const b = build(base), room = d.room, warn = [];
      await Store.setRoomDoc(room, 'config', b.config); await Store.setRoomDoc(room, 'maps', b.maps); await Store.setRoomDoc(room, 'live', b.live); await Store.setRoomDoc(room, 'pub', U.publicConfig(b.config));
      const mem = [];
      for (const m of d.members.filter(m => m.login.trim() && m.pw.trim())) {
        const mail = U.loginEmail(m.login.trim()), err = await Store.addRoomAdmin(room, m.login.trim(), m.role, m.pw.trim());
        if (err) { warn.push(`${m.login} qo'shilmadi: ${err}. Uni turnirlar ro'yxatida qayta qo'shing.`); continue; }
        mem.push({ role: m.role, login: U.loginName(mail), msg: `Kirish: ${H.base}admin.html\nLogin: ${U.loginName(mail)}\nParol: ${m.pw.trim()}${m.role === 'admin' ? '' : `\nOBS havolasi: ${H.streamerUrl(room, mail)}\nOBS: Sources → + → Browser, 1920 × 1080`}` });
      }
      const q = encodeURIComponent(room); done = { name: up(d.name), warn, members: mem, href: 'admin.html?room=' + q, obs: H.base + 'overlay.html?room=' + q, table: H.base + 'table.html?room=' + q };
      drop();
    });
  }
  const DO = {
    close() { if (done) { done = null; d = fresh(); } H.close(); },
    reset() { if (!confirm('Kiritilgan hamma narsa o\'chirilib, yangidan boshlansinmi?')) return; drop(); d = fresh(); pend = []; paste = ''; say(); render(1); },
    go(x) { const n = +x.k; if (n > d.step) { const e = check(); if (e) { say([e], 1); return render(1); } } say(); d.step = n; enter(); },
    back() { say(); d.step--; enter(); },
    next() { const e = check(); if (e) { say([e], 1); return render(1); } say(); d.step++; enter(); },
    create, theme(x) { d.theme = x.k; render(); },
    addTeam() { d.teams.push(blank()); render(); const l = root.querySelectorAll('.wtm [data-k=name]'); l[l.length - 1].focus(); },
    add20() { for (let i = 0; i < 20; i++) d.teams.push(blank()); render(); },
    delTeam(x) { d.teams = d.teams.filter(t => t.id !== x.i); render(); },
    clear() { if (confirm('Hamma jamoa ro\'yxatdan o\'chirilsinmi?')) { d.teams = []; pend = []; say(); render(); } },
    addPl(x) { d.teams.find(t => t.id === x.i).players.push({ id: U.uid(), name: '', photo: '' }); render(); },
    async addText() { if (!paste.trim()) return; const r = parse(paste); await work('O\'qilmoqda…', async () => { await take({ teams: r.teams, info: r.info, imgs: [], errors: r.error ? [r.error] : [] }); if (!r.error) paste = ''; }); scrollTo(0, 0); },
    sample() { H.download('turnir-namuna.json', new Blob([JSON.stringify(SAMPLE, null, 2)], { type: 'application/json' })); },
    prompt() { copy(PROMPT); say(['Topshiriq nusxalandi. Uni ChatGPT yoki Claude\'ga qo\'yib, ostiga ro\'yxatni yozing yoki rasmini yuboring. Kelgan JSON\'ni «Matn qilib qo\'yish»ga tashlang.']); render(1); },
    num(x) { const n = +x.k; while (d.maps.length < n) d.maps.push(''); d.maps.length = n; render(); },
    delSp(x) { d.sponsors.splice(+x.i, 1); render(); },
    addMem() { d.members.push({ role: 'streamer', login: '', pw: '' }); render(); const l = root.querySelectorAll('.wmb [data-k=login]'); l[l.length - 1].focus(); },
    delMem(x) { d.members.splice(+x.i, 1); render(); },
    genPw(x) { const a = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(10)); d.members[+x.i].pw = [...r].map(n => a[n % a.length]).join(''); render(); },
    cp(x, b) { copy(x.v); b.textContent = '✔ Nusxalandi'; }
  };
  const blank = () => ({ id: U.uid(), tag: '', name: '', flag: '', logo: '', players: [1, 2, 3, 4].map(() => ({ id: U.uid(), name: '', photo: '' })) });
  function copy(t) { if (navigator.clipboard) navigator.clipboard.writeText(t).catch(() => prompt('Nusxalab oling:', t)); else prompt('Nusxalab oling:', t); }
  function enter() { save(); if (d.step === 2) { library(); fillImgs(); } render(1); }
  const files = l => l.length && work('O\'qilmoqda…', async () => { await take(await read(l)); }).then(() => scrollTo(0, 0));
  function onClick(e) { const b = e.target.closest('[data-w]'); if (!b || !DO[b.dataset.w] || b.disabled) return; e.stopPropagation(); if (busy) return; DO[b.dataset.w](b.dataset, b); save(); if (done) drop(); }
  function onInput(e) {
    const el = e.target, x = el.dataset; e.stopPropagation();
    if (x.w === 'f') d[x.k] = el.value; else if (x.w === 'paste') paste = el.value; else if (x.w === 'cast') d.casters[+x.i] = el.value; else if (x.w === 'map') d.maps[+x.i] = el.value; else if (x.w === 'm') d.members[+x.i][x.k] = el.value;
    else if (x.w === 't') d.teams.find(t => t.id === x.i)[x.k] = el.value; else if (x.w === 'p') d.teams.find(t => t.id === x.i).players[+x.j].name = el.value; else return;
    save();
  }
  async function onChange(e) {
    const el = e.target, x = el.dataset; e.stopPropagation();
    if (x.w === 'files') { const l = [...el.files]; el.value = ''; return files(l); }
    if (x.w === 'img') {
      const f = el.files[0]; if (!f) return; const src = await H.image(f, x.k === 'map' ? 1100 : x.k === 'team' ? 200 : x.k === 'sponsor' ? 360 : 400, x.k === 'map' ? .86 : .82);
      if (!src) { say(['Rasm o\'qilmadi. JPG yoki PNG tanlang.'], 1); return render(1); }
      if (x.k === 'logo') d.logo = src; else if (x.k === 'map') d.imgs[x.i] = src; else if (x.k === 'sponsor') d.sponsors.push(src); else { const t = d.teams.find(t => t.id === x.i); if (t) t.logo = src; }
      save(); return render();
    }
    if (x.w === 'copy') { d.copy = el.value; if (!d.copy) { save(); return; }
      return work('Olinmoqda…', async () => {
        const [c0, m] = await Promise.all([Store.roomDoc(d.copy, 'config'), Store.roomDoc(d.copy, 'maps')]); if (!c0) { d.copy = ''; return say(['Tanlangan turnir bo\'sh ekan.'], 1); }
        const c = U.normConfig(U.clone(c0)); d.teams = c.teams.map(t => ({ id: t.id, tag: U.noTag(t) ? '' : t.tag, name: t.name || '', flag: t.flag || '', logo: t.logo || '', players: t.players }));
        d.logo = c.logo; d.theme = c.theme; d.sponsors = c.sponsors; d.place = c.points.place.join(', '); d.kill = c.points.kill; d.casters = c.casters.map(x => x.name);
        const pz = c.cards.find(x => x.h1 === 'PRIZE POOL'); if (pz) { d.prize = pz.big; d.prizes = pz.rows; }
        U.normMaps(m).list.forEach(x => { if (x.img) d.imgs[up(x.name)] = x.img; }); const rot = String(c.rot || '').split(',').map(up).filter(Boolean).slice(0, 8); if (rot.length) d.maps = rot;
        say([`✔ ${d.teams.length} ta jamoa va sozlamalar olindi. Keyingi qadamlarda o'zgartirsangiz bo'ladi.`]); save();
      }); }
    if (x.w === 'map') { fillImgs(); return setTimeout(() => { const f = document.activeElement, i = f && f.dataset && f.dataset.w === 'map' ? f.dataset.i : null; render(); if (i !== null) { const q = root.querySelector(`[data-w=map][data-i="${i}"]`); if (q) q.focus(); } }, 0); }
    if (x.w === 't' || x.w === 'p') sum();
  }
  /* h: { rooms, base, image(blob, px, q), copyOf, streamerUrl, download, close } */
  function open(el, h) {
    H = h; done = null; msg = null; busy = ''; pend = []; paste = ''; lib = null; d = fresh(); let old = null;
    try { old = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* no draft */ }
    if (old && (old.name || (old.teams || []).length)) { d = Object.assign(fresh(), old); if (d.copy && !h.rooms.some(r => r.room === d.copy)) d.copy = ''; if (d.room && !h.rooms.some(r => r.room === d.room)) d.room = ''; say(['Oxirgi marta to\'ldirganingiz saqlangan. Davom etavering.']); }
    el.innerHTML = '<div class="wroot"></div>'; root = el.firstChild;
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onChange);
    const over = v => { const z = root.querySelector('#wdrop'); if (z) z.classList.toggle('over', v); };
    root.addEventListener('dragover', e => { if (d.step < 2) { e.preventDefault(); over(true); } }); root.addEventListener('dragleave', () => over(false));
    root.addEventListener('drop', e => { if (d.step > 1 || !e.dataTransfer.files.length) return; e.preventDefault(); over(false); if (!busy) files([...e.dataTransfer.files]); });
    enter();
  }
  return { open, parse, read, attach, merge, same, issues, norm };
})();
