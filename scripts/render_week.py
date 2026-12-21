#!/usr/bin/env python3
import json, sys, html, subprocess, shutil, os, tempfile
d = json.load(open(sys.argv[1])); out = sys.argv[2]
E = lambda x: html.escape(str(x if x is not None else ""))
STAR = {1: "#f4a6c8", 2: "#ff6fa5", 3: "#f5c02e", 4: "#9be04a", 5: "#79cdee"}
CSS = """*{box-sizing:border-box;margin:0;padding:0}html{background:#0a0908}body{position:relative;width:1920px;background:#0a0908;font-family:'Inter','DejaVu Sans',sans-serif;color:#f4efe4;padding:48px 56px 56px;overflow:hidden}
body:before{content:"";position:absolute;left:0;top:0;width:1920px;height:1000px;background:radial-gradient(900px 420px at 78% 0%,rgba(232,195,90,.22),transparent 70%),radial-gradient(700px 400px at 5% 12%,rgba(150,90,40,.20),transparent 70%);z-index:0}
body>*{position:relative;z-index:1}
.top{display:flex;justify-content:space-between;font-size:24px;color:#e8c35a;font-weight:700;letter-spacing:2px;text-transform:uppercase}h1{font-size:84px;font-weight:800;letter-spacing:-2px;margin:8px 0 30px;line-height:1;color:#fff}
.row{display:grid;gap:20px;margin-bottom:20px}.stats{grid-template-columns:repeat(5,minmax(0,1fr))}.two{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}
.card{background:linear-gradient(160deg,rgba(255,255,255,.10),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 18px 40px rgba(0,0,0,.35);border-radius:26px;padding:26px 28px;min-width:0;height:100%}
.stat .l{font-size:20px;color:#a59f93;font-weight:700;letter-spacing:1.5px;text-transform:uppercase}.stat .v{font-size:76px;font-weight:800;line-height:1.05;margin-top:8px}
.stat .v small{font-size:30px;font-weight:600;color:#a59f93;margin-left:4px}.stat .s{font-size:21px;color:#a59f93;margin-top:4px;font-weight:500}
.sec{display:grid;grid-template-columns:8px minmax(0,1fr);gap:14px;align-items:stretch}.bar{border-radius:6px;background:linear-gradient(#f3d77a,#b88a2a)}
.h{font-size:27px;font-weight:800;letter-spacing:2px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:baseline;gap:14px;color:#e8c35a}.h span{font-size:21px;color:#a59f93;font-weight:600;letter-spacing:0}
table{width:100%;border-collapse:collapse;font-size:24px}th{font-size:19px;color:#a59f93;font-weight:700;text-align:left;text-transform:uppercase;letter-spacing:1px;padding:0 8px 10px}
td{padding:12px 8px;border-top:1px solid rgba(255,255,255,.10);font-weight:600;color:#fff}td.d{font-weight:800;color:#e8c35a}.mut{color:#8d877b}
.dot{display:inline-block;width:22px;height:22px;border-radius:7px;vertical-align:-4px;margin-right:8px}
.pv{margin-bottom:18px}.pv .t{display:flex;justify-content:space-between;font-size:24px;font-weight:700;margin-bottom:8px;color:#fff}.pv .t span{color:#a59f93;font-weight:600}
.trk{height:22px;border-radius:11px;background:rgba(255,255,255,.09);overflow:hidden}.fill{height:100%;border-radius:11px}
.kv{display:grid;grid-template-columns:auto 1fr;column-gap:14px;row-gap:12px;font-size:24px}.kv div:nth-child(odd){color:#a59f93;font-weight:500}.kv div:nth-child(even){font-weight:800;text-align:right;color:#fff}
.nota{margin-top:16px;font-size:22px;font-weight:600;color:#f1d98a;background:rgba(232,195,90,.12);border:1px solid rgba(232,195,90,.28);border-radius:14px;padding:12px 14px;line-height:1.3}
.ojo{background:linear-gradient(135deg,#f3d77a,#c89a30);color:#1a1409;border-radius:26px;padding:24px 30px;font-size:27px;font-weight:800;box-shadow:0 18px 40px rgba(0,0,0,.35)}"""
stats = ''.join(f'<div class="card stat"><div class="l">{E(s["l"])}</div><div class="v" style="color:{s.get("color","#ffffff")}">{E(s["v"])}'
                + (f'<small>{E(s["u"])}</small>' if s.get("u") else '') + f'</div><div class="s">{E(s.get("s",""))}</div></div>' for s in d["stats"])
rows = ''
for r in d["days"]:
    st = r.get("stars")
    star = f'<span class="dot" style="background:{STAR[st]}"></span>{E(r.get("score","—"))}' if st else '<span class="mut">—</span>'
    rows += (f'<tr><td class="d">{E(r["label"])}</td><td>{E(r.get("rec","—"))}</td><td>{E(r.get("sleep","—"))}</td>'
             f'<td>{E(r.get("did","—"))}</td><td>{star}</td></tr>')
pv = ''
for p in d["plan"]:
    tot = float(p.get("planned") or 0); dn = float(p.get("done") or 0)
    pct = 0 if tot <= 0 else min(100, round(dn / tot * 100))
    pv += (f'<div class="pv"><div class="t"><div>{E(p["name"])}</div><span>{E(p["text"])}</span></div>'
           f'<div class="trk"><div class="fill" style="width:{pct}%;background:{E(p["color"])}"></div></div></div>')
kv = ''.join(f'<div>{E(k)}</div><div>{E(v)}</div>' for k, v in d["comida"]["rows"])
body = f'''<div class="top"><div>{E(d["range_label"])}</div><div>{E(d["race_label"])}</div></div><h1>RESUMEN DE LA SEMANA</h1>
<div class="row stats">{stats}</div>
<div class="row two">
<div class="sec"><div class="bar"></div><div class="card"><div class="h">DÍA POR DÍA <span>recuperación · sueño · lo que hiciste · calificación</span></div>
<table><tr><th>Día</th><th>Recup.</th><th>Sueño</th><th>Entreno</th><th>Calif.</th></tr>{rows}</table></div></div>
<div class="sec"><div class="bar"></div><div class="card"><div class="h">PLAN VS REAL <span>{E(d.get("plan_note",""))}</span></div>{pv}
<div class="h" style="margin:26px 0 12px">COMIDA <span>{E(d["comida"].get("sub",""))}</span></div><div class="kv">{kv}</div><div class="nota">{E(d["comida"].get("nota",""))}</div></div></div></div>
<div class="ojo">{E(d["ojo"])}</div>'''
tmp = tempfile.mkdtemp(); hp = os.path.join(tmp, "p.html"); raw = os.path.join(tmp, "raw.png")
open(hp, "w", encoding="utf-8").write(f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>{body}</body></html>')
chrome = next((c for c in ("google-chrome", "chromium", "chromium-browser", "google-chrome-stable") if shutil.which(c)), None)
if not chrome: sys.exit("NO_CHROME")
subprocess.run([chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                "--window-size=1920,2000", f"--screenshot={raw}", "file://" + hp], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=90)
from PIL import Image
im = Image.open(raw).convert("RGB"); w, h = im.size; bg = im.getpixel((2, h - 3)); last = 0
for y in range(h - 1, 0, -1):
    if any(im.getpixel((x, y)) != bg for x in range(0, w, 10)): last = y; break
im.crop((0, 0, w, min(h, last + 64))).save(out); print("OK", out, w, min(h, last + 64))
