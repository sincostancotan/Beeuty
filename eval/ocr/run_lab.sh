#!/usr/bin/env bash
# Runs every labelled photo through all OCR variants in the lab page (/ocrlab) and stores the outputs in eval/ocr/lab/<img>.json.
# usage: eval/ocr/run_lab.sh <session> [base_url] [variants comma separated]  (explicit variants: merged into existing JSON)
set -u
S=${1:?session}; BASE=${2:-http://localhost:3123}
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"; PY="$ROOT/.venv/Scripts/python"
VARS=${3:-$("$PY" -c "import re;print(','.join(re.findall(r'name: \"(\w+)\"', open(r'$ROOT/frontend/lib/ocrpipeline.ts',encoding='utf-8').read())))")}
mkdir -p "$ROOT/eval/ocr/lab"
for f in $("$PY" -c "import json;print(' '.join(r['file'] for r in json.load(open(r'$ROOT/eval/ocr/labels.json',encoding='utf-8'))))"); do
  id=${f%.jpeg}
  [ -z "${3:-}" ] && [ -s "$ROOT/eval/ocr/lab/$id.json" ] && continue
  agent-browser --session "$S" open "$BASE/ocrlab/" >/dev/null 2>&1
  for i in $(seq 1 20); do [ "$(agent-browser --session "$S" eval '!!window.__lab' 2>/dev/null | tail -1)" = "true" ] && break; sleep 1; done
  agent-browser --session "$S" upload '#f' "$ROOT/data/raw/labels/$f" >/dev/null 2>&1
  names=$(echo "$VARS" | sed "s/[^,]*/'&'/g")
  agent-browser --session "$S" eval "window.__lab.runAll([$names]); 1" >/dev/null 2>&1
  for i in $(seq 1 240); do sleep 3; [ "$(agent-browser --session "$S" eval '!!window.__lab.out.__done' 2>/dev/null | tail -1)" = "true" ] && break; done
  agent-browser --session "$S" eval "JSON.stringify(window.__lab.out)" 2>/dev/null | tail -1 > "$ROOT/eval/ocr/lab/$id.tmp"
  "$PY" - "$ROOT/eval/ocr/lab/$id.tmp" "$ROOT/eval/ocr/lab/$id.json" <<'PY'
import json, sys
t = open(sys.argv[1], encoding="utf-8").read().strip()
d = json.loads(json.loads(t)) if t.startswith('"') else json.loads(t)
import os
old = json.load(open(sys.argv[2], encoding="utf-8")) if os.path.exists(sys.argv[2]) else {}
old.update(d)
d = old
open(sys.argv[2], "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False))
print(sys.argv[2].split("/")[-1], {k: v.get("ms") for k, v in d.items() if isinstance(v, dict)})
PY
  rm -f "$ROOT/eval/ocr/lab/$id.tmp"
done
