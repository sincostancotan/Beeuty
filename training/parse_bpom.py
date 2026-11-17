"""Parse Lampiran V (banned substances) of BPOM Regulation 25/2025 into knowledge/bpom_banned.csv.
Rows are numbered consecutively, so we walk the expected sequence number and cut the text between
'\n<n> ' markers. The ACD column may be '264 / 1170'; it is stripped from the front of each row."""
import csv, re
import pypdf

PDF = "data/regulasi/peraturan-bpom-25-2025.pdf"
START = 242  # 1-based first page of Lampiran V (found by header scan)
r = pypdf.PdfReader(PDF)
txt = "\n" + "\n".join((r.pages[i].extract_text() or "") for i in range(START - 1, len(r.pages)))
txt = re.sub(r"\n\s*- \d+ -\s*", "\n", txt)
txt = re.sub(r"NO NOMOR ACD NAMA BAHAN\s*NO CAS \(\*\)", "", txt)
pos, seq, rows, missing = [], 1, [], []
cur = 0
LAST = 4000  # upper bound; loop ends after 25 consecutive numbers are not found
miss_run = 0
while seq <= LAST and miss_run < 25:
    # row marker '<seq>' at a line start or mid-line (rows can share a line); next token starts with a digit
    m = re.compile(rf"(?<![\d/.,\-])(?<=[\s])(?:{seq})\s+(?=[A-Za-z]?\d)").search(txt, cur)
    if not m:
        missing.append(seq)
        miss_run += 1
        seq += 1
        continue
    miss_run = 0
    pos.append((seq, m.start(), m.end()))
    cur, seq = m.end(), seq + 1
missing = missing[:len(missing) - miss_run] if miss_run else missing
for k, (n, s, e) in enumerate(pos):
    end = pos[k + 1][1] if k + 1 < len(pos) else len(txt)
    body = re.sub(r"\s+", " ", txt[e:end]).strip()
    m = re.match(r"((?:[A-Z]?\d{1,4}\s*/\s*)*[A-Z]?\d{1,4})\s+(.*)$", body)  # '264 / 1170 Name...' or '1012/ 1110 Name'
    acd, rest = (m.group(1), m.group(2)) if m else ("", body)
    cas = list(dict.fromkeys(re.findall(r"\b\d{2,7}-\d{2}-\d\b", rest)))
    name = re.sub(r"\b\d{2,7}-\d{2}-\d\b\s*[;/]?", " ", rest)
    name = re.sub(r"\s+", " ", name).split(" (*) :")[0].strip(" ;,/")  # drop trailing table footnote
    rows.append([n, re.sub(r"\s+", "", acd), name, ";".join(cas)])
with open("knowledge/bpom_banned.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["no", "acd", "name", "cas"])
    w.writerows(rows)
print("rows", len(rows), "missing seq numbers:", len(missing), missing[:20])
blob = " | ".join(x[2].lower() for x in rows)
for must in ["tretinoin", "mercury", "hydroquinone", "dexamethasone", "clobetasol", "chloroform"]:
    print(must, must in blob)
assert len(rows) > 1600 and len(missing) <= 5, (len(rows), missing)  # 402/437 are "dipindah" notes, not substances
assert all(k in blob for k in ["tretinoin", "mercury", "glucocorticoids", "hydroquinone"])
