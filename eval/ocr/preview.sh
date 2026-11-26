#!/usr/bin/env bash
# usage: eval/ocr/preview.sh <session> <img id> <variant> [out dir]   saves what Tesseract actually receives (downscaled to 1400 px) for a photo and variant
S=${1:?}; ID=${2:?}; V=${3:?}; OUT=${4:-eval/ocr/preview}
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"; mkdir -p "$ROOT/$OUT"
agent-browser --session "$S" open http://localhost:3123/ocrlab/ >/dev/null 2>&1
for i in $(seq 1 20); do [ "$(agent-browser --session "$S" eval '!!window.__lab' 2>/dev/null | tail -1)" = "true" ] && break; sleep 1; done
agent-browser --session "$S" upload '#f' "$ROOT/data/raw/labels/$ID.jpeg" >/dev/null 2>&1
agent-browser --session "$S" eval "window.__lab.preview('$V').then(u=>{window.__prev=u}); 1" >/dev/null 2>&1
for i in $(seq 1 60); do [ "$(agent-browser --session "$S" eval '!!window.__prev' 2>/dev/null | tail -1)" = "true" ] && break; sleep 2; done
agent-browser --session "$S" eval "window.__prev" 2>/dev/null | tail -1 | "$ROOT/.venv/Scripts/python" -c "
import sys,base64,json
t=sys.stdin.read().strip(); t=json.loads(t) if t.startswith('\"') else t
open(r'$ROOT/$OUT/${ID}_${V}.jpg','wb').write(base64.b64decode(t.split(',',1)[1]))"
echo "$OUT/${ID}_${V}.jpg"
