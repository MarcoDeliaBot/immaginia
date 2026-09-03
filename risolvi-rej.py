# INCARICO 72 — risolve i .rej di p140: inserisce la riga rifiutata
# nel punto che il registro usa per le chiavi (prima dell'ultima chiusura).
import io, glob, re

for rej in sorted(glob.glob("*.rej")) + sorted(glob.glob("src/lib/i18n/*.rej")):
    testo = io.open(rej, encoding="utf8", newline="").read()
    # la riga positiva del hunk rifiutato (senza il + iniziale)
    positive = [l[1:] for l in testo.split("\n") if l.startswith("+") and l[1:2] not in ("", "+")]
    if not positive:
        print(rej, ": nessuna riga positiva, SKIPO")
        continue
    if rej == "package.json.rej":
        # il hunk vuole la e2e dentro la catena smoke: appendo in coda alla stringa
        s = io.open("package.json", encoding="utf8", newline="").read()
        riga = positive[-1].strip()
        if riga in s:
            print("package.json: gia' presente")
            continue
        # appendo prima dell'ultima voce della catena smoke
        ancora = 'e2e/smoke-admin-blog-ai.mjs"'
        if ancora in s:
            s = s.replace(ancora, ancora[1:-1] and ancora[:-1] + " e2e/test-sticker-licenze-63.mjs\"") if False else s
        # inserimento semplice: dopo l'ultima voce citata
        import re as _re
        m = _re.search(r'("test:e2e:smoke": "[^"]*)"', s)
        if m and "test-sticker-licenze-63" not in m.group(1):
            s = s[: m.end(1) - 1] + ' e2e/test-sticker-licenze-63.mjs' + s[m.end(1) - 1:]
            print("package.json: e2e registrata in test:e2e:smoke")
        else:
            print("package.json: gia' dentro o non trovato")
        io.open("package.json", "w", encoding="utf8", newline="").write(s)
        continue
    # dizionari i18n: inserisci prima dell'ultima };
    lang_file = rej.replace(".rej", "")
    d = io.open(lang_file, encoding="utf8", newline="").read()
    if '"stickers.licenze"' in d:
        print(lang_file, ": gia' presente")
        continue
    idx = d.rindex("};")
    capo = "\r\n" if d.count("\r\n") > d.count("\n") / 2 else "\n"
    d2 = d[:idx] + positive[0].strip() + "," + capo + d[idx:]
    io.open(lang_file, "w", encoding="utf8", newline="").write(d2)
    print(lang_file, ": inserita →", positive[0].strip()[:70])
