#!/usr/bin/env bash
# Runs every labelled photo through the real label scanner (Tesseract.js in the browser, same code as the site) via the /cek page.
# usage: eval/ocr/run_ocr.sh <session> <base_url> <out_dir>      (serve the built site first, e.g. npx serve frontend/out -l 3123)
set -u
S=${1:?session}; BASE=${2:-http://localhost:3123}; OUT=${3:-eval/ocr/raw}
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
mkdir -p "$ROOT/$OUT"
for f in $("$ROOT/.venv/Scripts/python" -c "import json;print(' '.join(r['file'] for r in json.load(open(r'$ROOT/eval/ocr/labels.json',encoding='utf-8'))))"); do
  id=${f%.jpeg}
  [ -s "$ROOT/$OUT/$id.json" ] && continue
  agent-browser --session "$S" open "$BASE/cek/" >/dev/null 2>&1
  agent-browser --session "$S" wait 1500 >/dev/null 2>&1
  agent-browser --session "$S" upload 'input[type=file]' "$ROOT/data/raw/labels/$f" >/dev/null 2>&1
  t0=$(date +%s); seen_second=0; status=""
  for i in $(seq 1 120); do
    sleep 3
    status=$(agent-browser --session "$S" eval "document.querySelector('p[role=status]')?.innerText || ''" 2>/dev/null | tail -1 | sed 's/^"//; s/"$//')
    case "$status" in *kedua*) seen_second=1;; esac
    case "$status" in *Selesai*|*"tidak terbaca"*|*Gagal*) break;; esac
  done
  secs=$(( $(date +%s) - t0 ))
  text=$(agent-browser --session "$S" eval "JSON.stringify({text: document.querySelector('textarea').value, bpom: document.body.innerText.match(/BPOM terbaca: (\w+)/)?.[1] || null})" 2>/dev/null | tail -1)
  "$ROOT/.venv/Scripts/python" - "$ROOT/$OUT/$id.json" "$id" "$secs" "$seen_second" "$status" "$text" <<'PY'
import json, sys
p, id_, secs, second, status, text = sys.argv[1:7]
t = json.loads(json.loads(text)) if text.startswith('"') else json.loads(text)
open(p, "w", encoding="utf-8").write(json.dumps({"id": id_, "seconds": int(secs), "second_pass_tried": second == "1", "status": status, **t}, ensure_ascii=False))
PY
  echo "$id ${secs}s second=$seen_second status=${status:0:40}"
done
