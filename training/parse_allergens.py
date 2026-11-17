"""Fragrance allergens (must be named in the ingredient list) from the consolidated Regulation (EC) 1223/2009,
Annex III, version 2023-08-16 (includes Regulation (EU) 2023/1545). Output: knowledge/allergens_eu.csv.
Source: https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02009R1223-20230816
Selected rows: Annex III entries whose conditions say the substance must be indicated in the list of ingredients."""
import csv, html, re, urllib.request

URL = "https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02009R1223-20230816"
CAS = re.compile(r"^\d{2,7}-\d{2}-\d")
import os, sys
CACHE = os.path.join(os.environ.get("TEMP", "."), "c_20230816.html")  # EUR-Lex sometimes serves a 84 KB error page; cache a good copy
t = open(CACHE, encoding="utf-8").read() if os.path.exists(CACHE) else ""
if len(t) < 1_000_000:
    t = urllib.request.urlopen(urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"}), timeout=180).read().decode("utf-8")
    open(CACHE, "w", encoding="utf-8").write(t)
assert len(t) > 1_000_000, "EUR-Lex returned an error page"
clean = lambda s: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s)).replace("\xa0", " ")).strip()
rows, seen = [], set()
for tr in re.findall(r"(?s)<tr>.*?</tr>", t):
    cells = [clean(c) for c in re.findall(r"(?s)<td[^>]*>(.*?)</td>", tr)]
    if len(cells) < 8 or not CAS.match(cells[3]):
        continue
    if not re.search(r"indicated.{0,40}in the list of ingredients", " ".join(cells[5:])):
        continue
    ref, chem, inci, cas = cells[0], cells[1], cells[2], cells[3]
    inci = re.sub(r"\(\*\d\)|\(\d+\)", "", inci).strip(" ;")
    if cas in seen:
        continue
    seen.add(cas)
    rows.append((ref, inci, re.sub(r"\(\*\d\)|\(\d+\)", "", chem).strip(" ;"), cas))
with open("knowledge/allergens_eu.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["annex_iii_entry", "inci", "chemical_name", "cas", "source"])
    w.writerows([(*r, "Reg. (EC) 1223/2009 Annex III, consol. 2023-08-16") for r in rows])
print("rows", len(rows))
names = " ".join(r[1].lower() for r in rows)
need = ["amyl cinnamal", "benzyl alcohol", "cinnamal", "cinnamyl alcohol", "citral", "citronellol", "coumarin", "eugenol", "farnesol",
        "geraniol", "hexyl cinnamal", "hydroxycitronellal", "isoeugenol", "limonene", "linalool", "benzyl benzoate", "benzyl salicylate"]
miss = [n for n in need if n not in names]
print("missing:", miss)
assert not miss and len(rows) >= 80, (len(rows), miss)
