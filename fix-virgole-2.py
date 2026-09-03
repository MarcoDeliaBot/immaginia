import io, re

for f in ["ar", "be", "bg", "ca", "cs", "da", "de", "el"]:
    p = f"src/lib/i18n/{f}.ts"
    s = io.open(p, encoding="utf8", newline="").read()
    righe = s.split("\n")
    corretta = False
    for i, r in enumerate(righe):
        if '"stickers.licenze"' not in r:
            continue
        m = re.match(r'^(\s*"stickers\.licenze": ")(.*)(",?)\s*$', r.rstrip("\r"))
        if m:
            valore = m.group(2)
            if valore.endswith('"'):
                valore = valore[:-1]
            righe[i] = m.group(1) + valore + '\",'
            corretta = True
        else:
            print(f, ": pattern non riconosciuto:", repr(r[:100]))
        break
    if corretta:
        io.open(p, "w", encoding="utf8", newline="").write("\n".join(righe))
        print(f, ": riscritto")
    else:
        print(f, ": nessuna correzione necessaria o possibile")
