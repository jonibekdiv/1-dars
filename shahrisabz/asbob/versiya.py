#!/usr/bin/env python3
"""Saytga joylashdan oldin: har bir faylga mazmunidan ?v= va umumiy versiyani index.html ga yozadi.
Shunda telefon eski faylni xotirasidan olmaydi, o'zgarmagan fayl esa qayta yuklanmaydi."""
import hashlib, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
h = lambda p: hashlib.sha256((R / p).read_bytes()).hexdigest()[:10]
s = (R / 'index.html').read_text(encoding='utf-8')
s = re.sub(r'((?:src|href)=")((?:js|assets|lib)/[\w.-]+|style\.css)(?:\?v=\w+)?"', lambda m: f'{m[1]}{m[2]}?v={h(m[2])}"', s)
s = re.sub(r'<meta name="versiya"[^>]*>\n', '', s)
j = hashlib.sha256(s.encode())
for p in sorted((R / 'modellar').glob('*.glb')): j.update(p.name.encode() + p.read_bytes())
v = j.hexdigest()[:12]
s = s.replace('<meta charset="utf-8">\n', f'<meta charset="utf-8">\n<meta name="versiya" content="{v}">\n', 1)
(R / 'index.html').write_text(s, encoding='utf-8', newline='\n'); print(v)
