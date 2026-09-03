import io

p = "src/lib/i18n/pl.ts"
d = io.open(p, encoding="utf8", newline="").read()
assert '"stickers.licenze"' not in d
riga = '  "stickers.licenze": "Naklejki: {dettagli} — licencja sprawdzona w public/stickers/LICENSE.md",'
idx = d.rindex("};")
d = d[:idx] + riga + "\n" + d[idx:]
io.open(p, "w", encoding="utf8", newline="").write(d)
print("pl: inserita")
