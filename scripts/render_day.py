#!/usr/bin/env python3
import json, sys, html, subprocess, shutil, os, tempfile
d = json.load(open(sys.argv[1])); out = sys.argv[2]
E = lambda x: html.escape(str(x if x is not None else ""))
STAR = {1: "#f4a6c8", 2: "#ff6fa5", 3: "#f5c02e", 4: "#9be04a", 5: "#79cdee"}
CSS = """*{box-sizing:border-box;margin:0;padding:0}html{background:#0a0908}body{position:relative;width:1920px;background:#0a0908;font-family:'Inter','DejaVu Sans',sans-serif;color:#f4efe4;padding:48px 56px 56px;overflow:hidden}
body:before{content:"";position:absolute;left:0;top:0;width:1920px;height:1000px;background:radial-gradient(900px 420px at 78% 0%,rgba(232,195,90,.22),transparent 70%),radial-gradient(700px 400px at 5% 12%,rgba(150,90,40,.20),transparent 70%);z-index:0}
body>*{position:relative;z-index:1}
.top{display:flex;justify-content:space-between;font-size:24px;color:#e8c35a;font-weight:700;letter-spacing:2px;text-transform:uppercase}h1{font-size:84px;font-weight:800;letter-spacing:-2px;margin:8px 0 30px;line-height:1;color:#fff}
.row{display:grid;gap:20px;margin-bottom:20px}.stats{grid-template-columns:repeat(5,minmax(0,1fr))}.four{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1.05fr)}.four .h{font-size:25px}.sec{align-items:stretch}.card{height:100%}
.card{background:linear-gradient(160deg,rgba(255,255,255,.10),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 18px 40px rgba(0,0,0,.35);border-radius:26px;padding:26px 28px;min-width:0}
.nota{margin-top:16px;font-size:21px;font-weight:600;color:#f1d98a;background:rgba(232,195,90,.12);border:1px solid rgba(232,195,90,.28);border-radius:14px;padding:12px 14px;line-height:1.3}
.stat .l{font-size:20px;color:#a59f93;font-weight:700;letter-spacing:1.5px;text-transform:uppercase}.stat .v{font-size:76px;font-weight:800;line-height:1.05;margin-top:8px}
.stat .v small{font-size:30px;font-weight:600;color:#a59f93;margin-left:4px}.stat .s{font-size:21px;color:#a59f93;margin-top:4px;font-weight:500}
.sec{display:grid;grid-template-columns:8px minmax(0,1fr);gap:14px}.bar{border-radius:6px;background:linear-gradient(#f3d77a,#b88a2a)!important}
.h{font-size:27px;font-weight:800;letter-spacing:2px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:baseline;gap:14px;color:#e8c35a}.h span{font-size:21px;white-space:nowrap;color:#a59f93;font-weight:600;letter-spacing:0}
.tl .r{display:grid;grid-template-columns:110px 26px 1fr;column-gap:18px;padding:12px 0;border-top:1px solid rgba(255,255,255,.10);font-size:25px;line-height:1.25;align-items:start}.tl .r:first-child{border-top:0;padding-top:4px}
.t{font-weight:800;color:#fff}.sq{width:26px;height:26px;border-radius:8px;margin-top:2px}.d b{font-weight:800;color:#fff}.d i{display:block;font-style:normal;font-size:23px;color:#a59f93;margin-top:3px}
.two{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.kv{display:grid;grid-template-columns:auto 1fr;column-gap:14px;row-gap:12px;font-size:23px}
.kv div:nth-child(odd){color:#a59f93;font-weight:500}.kv div:nth-child(even){font-weight:800;text-align:right;white-space:normal;color:#fff}
.strip{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px}.day{aspect-ratio:1;border-radius:12px;background:rgba(255,255,255,.05);border:2px dashed rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;font-size:21px;font-weight:700;color:#8d877b}
.day.s{border:0;color:#1a1409}.lg{display:flex;gap:10px 12px;align-items:center;margin-top:16px;font-size:20px;color:#a59f93;font-weight:500;flex-wrap:wrap}.lg i{display:inline-block;width:18px;height:18px;border-radius:5px;margin-right:6px;vertical-align:-3px}
.hab{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px 18px}.hb{display:grid;grid-template-columns:34px 1fr auto;column-gap:10px;align-items:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:13px 14px;font-size:21px;font-weight:600;min-height:64px}
.hb .c{width:30px;height:30px;border-radius:9px;border:3px solid rgba(255,255,255,.28);background:transparent;display:flex;align-items:center;justify-content:center;color:#0a0908;font-size:20px;font-weight:800}
.hb .n{font-size:19px;color:#a59f93;font-weight:700;text-align:right;white-space:nowrap;line-height:1.15}.hb.done{background:rgba(232,195,90,.14);border-color:rgba(232,195,90,.35)}.hb.done .c{background:#e8c35a;border-color:#e8c35a}
.hb.done .nm{text-decoration:line-through;color:#a59f93}.hb.done .n{color:#e8c35a}.ojo{background:linear-gradient(135deg,#f3d77a,#c89a30);color:#1a1409;border-radius:26px;padding:24px 30px;font-size:27px;font-weight:800;box-shadow:0 18px 40px rgba(0,0,0,.35)}"""
def kv(rows): return '<div class="kv">' + ''.join(f'<div>{E(k)}</div><div>{E(v)}</div>' for k, v in rows) + '</div>'
stats = ''.join(f'<div class="card stat"><div class="l">{E(s["l"])}</div><div class="v" style="color:{s.get("color","#ffffff")}">{E(s["v"])}'
                + (f'<small>{E(s["u"])}</small>' if s.get("u") else '') + f'</div><div class="s">{E(s.get("s",""))}</div></div>' for s in d["stats"])
tl = ''.join(f'<div class="r"><div class="t">{E(r["t"])}</div><div><div class="sq" style="background:{E(r["color"])}"></div></div><div class="d"><b>{E(r["title"])}</b>'
             + (f'<i>{E(r["sub"])}</i>' if r.get("sub") else '') + '</div></div>' for r in d["timeline"])
days = ''.join((f'<div class="day s" style="background:{STAR[x["stars"]]}">{E(x["label"])}</div>' if x.get("stars") else f'<div class="day">{E(x["label"])}</div>') for x in d["week"]["days"])
legend = ''.join(f'<span><i style="background:{c}"></i>{n}</span>' for n, c in STAR.items()) + '<span><i style="background:transparent;border:2px dashed rgba(255,255,255,.3)"></i>sin registro</span>'
hb = ''; done = 0; pts = 0
for h in d["habits"]:
    g = h.get("goal", 1); n = h.get("done", 0); ok = g > 0 and n >= g and not h.get("quit")
    if ok: done += 1; pts += h.get("pts", 0)
    right = (h["extra"] if h.get("extra") else f'{n}/{g}') + f'<br>+{h.get("pts",0)}'
    hb += f'<div class="hb{" done" if ok else ""}"><div class="c">{"✓" if ok else ""}</div><div class="nm">{E(h["name"])}</div><div class="n">{right}</div></div>'
body = f'''<div class="top"><div>{E(d["date_label"])}</div><div>{E(d["race_label"])}</div></div><h1>{E(d["title"])}</h1>
<div class="row stats">{stats}</div>
<div class="row four">
<div class="sec"><div class="bar"></div><div class="card"><div class="h">{E(d["today_title"])} <span>{E(d.get("today_note",""))}</span></div><div class="tl">{tl}</div></div></div>
<div class="sec"><div class="bar"></div><div class="card"><div class="h">{E(d["ayer"]["title"])} <span>{E(d["ayer"].get("sub",""))}</span></div>{kv(d["ayer"]["rows"])}</div></div>
<div class="sec"><div class="bar"></div><div class="card"><div class="h">{E(d["comida"]["title"])} <span>{E(d["comida"].get("sub",""))}</span></div>{kv(d["comida"]["rows"])}<div class="nota">{E(d["comida"].get("nota",""))}</div></div></div>
<div class="sec"><div class="bar"></div><div class="card"><div class="h">7 DÍAS <span>{E(d["week"].get("range",""))}</span></div><div class="strip">{days}</div><div class="lg">{legend}</div>
<div class="h" style="margin:22px 0 12px;font-size:23px">SEMANA <span>Garmin</span></div>{kv(d["week"]["rows"])}</div></div></div>
<div class="row"><div class="sec"><div class="bar"></div><div class="card"><div class="h">HÁBITOS <span>{done} de {len(d["habits"])} · {pts} pts</span></div><div class="hab">{hb}</div></div></div></div>
<div class="ojo">{E(d["ojo"])}</div>'''
tmp = tempfile.mkdtemp(); hp = os.path.join(tmp, "p.html"); raw = os.path.join(tmp, "raw.png")
open(hp, "w", encoding="utf-8").write(f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>{body}</body></html>')
chrome = next((c for c in ("google-chrome", "chromium", "chromium-browser", "google-chrome-stable") if shutil.which(c)), None)
if not chrome: sys.exit("NO_CHROME")
subprocess.run([chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                "--window-size=1920,2400", f"--screenshot={raw}", "file://" + hp], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=90)
from PIL import Image
im = Image.open(raw).convert("RGB"); w, h = im.size; bg = im.getpixel((2, h - 3)); last = 0
for y in range(h - 1, 0, -1):
    if any(im.getpixel((x, y)) != bg for x in range(0, w, 10)): last = y; break
im.crop((0, 0, w, min(h, last + 64))).save(out); print("OK", out, w, min(h, last + 64))
