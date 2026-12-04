#!/usr/bin/env python3
"""Export curated sample questions from the judged bank into static pages.

Run on the VM:  python3 scripts/export_samples.py
Reads /opt/cpns-bot/out/items.jsonl, writes contoh-soal-skd.html in this repo.
Pick rules: medium difficulty (d2), short stems, plain-text options (no figural
images), 3 per section (TWK/TIU/TKP). Deterministic: lowest item index wins so
re-runs are stable. No answers hidden — this page is marketing for the bank.
"""
import json, html, os, random

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BANK = "/opt/cpns-bot/out/items.jsonl"
PER_SECTION = 3

def esc(s): return html.escape(str(s), quote=False)

def pick():
    random.seed(20261205)
    cands = {"TWK": [], "TIU": [], "TKP": []}
    with open(BANK) as f:
        for line in f:
            try: d = json.loads(line)
            except Exception: continue
            sec = d.get("section")
            if sec not in cands or d.get("difficulty") != 2: continue
            stem = (d.get("stem") or "").strip()
            opts = d.get("options") or []
            if not (40 <= len(stem) <= (400 if sec == "TKP" else 240)): continue
            if not (4 <= len(opts) <= 5): continue
            if any(len(o.get("text") or "") > (160 if sec == "TKP" else 90) for o in opts): continue
            if any(not (o.get("rationale") or "").strip() for o in opts): continue
            if sec == "TKP":
                if not any(o.get("weight") for o in opts): continue
                if sum(1 for o in opts if o.get("weight") == 5) != 1: continue
            else:
                if len([o for o in opts if o.get("is_correct")]) != 1: continue
            cands[sec].append(d)
    out = []
    for sec in ("TWK", "TIU", "TKP"):
        random.shuffle(cands[sec])
        out.extend(cands[sec][:PER_SECTION])
    return out

def q_html(d, i):
    sec = esc(d["section"])
    stem = esc((d.get("stem") or "").strip())
    opts = d["options"]
    best_letter = next(o["letter"] for o in opts if o.get("is_correct") or o.get("weight") == 5)
    rows = []
    for o in opts:
        mark = " ✅" if o["letter"] == best_letter else ""
        w = f" (bobot {o['weight']})" if o.get("weight") else ""
        r = esc((o.get("rationale") or "").strip())
        rows.append(f"<p><b>{esc(o['letter'])}. {esc(o['text'])}{mark}{w}</b><br>{r}</p>")
    opt_html = "".join(f"<li>{esc(o['letter'])}. {esc(o['text'])}</li>" for o in opts)
    return f"""
<article class="q">
<h3>{i}. [{sec}] {esc(d.get('topic_tag') or '')}</h3>
<p class="stem">{stem}</p>
<ul>{opt_html}</ul>
<details><summary>Lihat Pembahasan</summary>
{''.join(rows)}
<p class="tagline">Tag: {sec} • {'Materi: ' + esc(d.get('topic_tag') or '-')} • Latihan soal seperti ini setiap hari di <a href="/">Lulus CPNS</a>.</p>
</details>
</article>"""

def main():
    qs = pick()
    assert len(qs) == PER_SECTION * 3, f"picked {len(qs)}"
    body = "".join(q_html(d, i + 1) for i, d in enumerate(qs))
    page = open(os.path.join(REPO, "contoh-soal-skd.template.html")).read()
    out = page.replace("<!--QUESTIONS-->", body)
    open(os.path.join(REPO, "contoh-soal-skd.html"), "w").write(out)
    print(f"exported {len(qs)} questions: " + ", ".join(d["section"] for d in qs))

if __name__ == "__main__":
    main()
