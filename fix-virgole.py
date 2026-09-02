import io
for f in ["ar", "be", "bg", "ca", "cs", "da", "de", "el"]:
    p = f"src/lib/i18n/{f}.ts"
    s = io.open(p, encoding="utf8", newline="").read()
    idx = s.find('"stickers.licenze"')
    if idx == -1:
        print(f, ": chiave assente?!")
        continue
    fine = s.find("\n", idx)
    riga = s[idx:fine]
    if riga.endswith('",,'):
        s = s[:idx] + riga[:-2] + '",' + s[fine:]
        io.open(p, "w", encoding="utf8", newline="").write(s)
        print(f, ": virgola doppia corretta")
    else:
        print(f, ": ok gia'", repr(riga[-12:]))
