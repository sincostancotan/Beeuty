"""Extract fragrance allergens (INCI + CAS) from the annex of Regulation (EU) 2023/1545 into knowledge/allergens_eu.csv.
Source: https://eur-lex.europa.eu/eli/reg/2023/1545 . This regulation only lists NEW and REPLACED Annex III
entries; allergens that were already listed and not changed are not in this file (see docs/progress.md)."""
import csv, html, re, sys, urllib.request

URL = "https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R1545"
req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
t = urllib.request.urlopen(req, timeout=60).read().decode("utf-8")
t = re.sub(r"(?s)<(script|style).*?</\1>", "", t)
t = re.sub(r"</(tr|p|div|h\d|td|th)>", "\n", t)
t = html.unescape(re.sub(r"<[^>]+>", "", t)).replace("\xa0", " ")
lines = [re.sub(r"\s+", " ", l).strip() for l in t.split("\n")]
lines = [l for l in lines if l]
start = next(i for i, l in enumerate(lines) if l.startswith("Annex III to Regulation"))
lines = lines[start:]
CAS = re.compile(r"^\d{2,7}-\d{2}-\d(?:\s*/\s*\d{2,7}-\d{2}-\d)*/?$")
rows = []
for i, l in enumerate(lines):
    if CAS.match(l) and i >= 2:
        cas_all = [l.rstrip("/")]
        j = i + 1
        while lines[j - 1].endswith("/") and j < len(lines) and CAS.match(lines[j]):  # CAS continued on next line
            cas_all.append(lines[j]); j += 1
        inci, chem = lines[i - 1], lines[i - 2]
        if re.match(r"^[\d�]*\d*$", inci):  # when INCI cell is a bare reference number
            continue
        rows.append((re.sub(r"\(\*\d\)|\(\d+\)", "", inci).strip(" ;"), re.sub(r"\(\*\d\)|\(\d+\)", "", chem).strip(" ;"),
                     ";".join(c.replace(" ", "") for c in cas_all)))
seen, out = set(), []
for inci, chem, cas in rows:
    if cas not in seen:
        seen.add(cas); out.append((inci, chem, cas))
with open("knowledge/allergens_eu.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(["inci", "chemical_name", "cas", "source"])
    w.writerows([(a, b, c, "Regulation (EU) 2023/1545 Annex III") for a, b, c in out])
print("rows", len(out))
names = " ".join(o[0].lower() + " " + o[1].lower() for o in out)
print({k: (k in names) for k in ["citral", "isoeugenol", "citronellol", "benzyl alcohol", "geraniol", "linalool", "limonene"]})
assert len(out) >= 45, len(out)
