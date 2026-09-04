import io, glob, re

# ── IL TAGLIO (incarico 87): righe intere con ESATTAMENTE le due chiavi. ──
bersaglio = re.compile(r'^(\s*)"media\.tab\.(icons|shapes)":.*$')
file_toccati = []
righe_tolte = 0
for p in sorted(glob.glob("src/lib/i18n/*.ts")):
    s = io.open(p, encoding="utf-8").read()
    righe = s.split("\n")
    nuove = []
    tolte_qui = 0
    for r in righe:
        if bersaglio.match(r):
            tolte_qui += 1
            continue
        nuove.append(r)
    if tolte_qui:
        io.open(p, "w", encoding="utf-8", newline="").write("\n".join(nuove))
        file_toccati.append((p, tolte_qui))
        righe_tolte += tolte_qui

print(f"file toccati: {len(file_toccati)}")
for p, n in file_toccati:
    print(f"  {n} · {p}")
print(f"totale righe tolte: {righe_tolte}")

residuo = 0
for p in glob.glob("src/lib/i18n/*.ts"):
    for r in io.open(p, encoding="utf-8"):
        if '"media.tab.icons"' in r or '"media.tab.shapes"' in r:
            residuo += 1
print("occorrenze residue nei dizionari:", residuo)
