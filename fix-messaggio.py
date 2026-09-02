import io
p = 'scripts/check-build-warnings.mjs'
s = io.open(p, encoding='utf8', newline='').read()
# 1. il tetto torna al valore del rituale
assert 'const TETTO_HEAP_BUILD_MB = 256;' in s
s = s.replace('const TETTO_HEAP_BUILD_MB = 256;', 'const TETTO_HEAP_BUILD_MB = 6144;')
# 2. il numero nel messaggio diventa dinamico (niente 8192 fisso che puo mentire)
vecchia = '(8192 MB sono margine sul picco misurato ~3 GiB: alzare il tetto non è allentare un cancello — indagine 195 §1c.)'
nuova = '(${TETTO_HEAP_BUILD_MB} MB sono margine sul picco misurato ~3 GiB: alzare il tetto non è allentare un cancello — indagine 195 §1c.)'
assert s.count(vecchia) == 1, s.count(vecchia)
s = s.replace(vecchia, nuova)
io.open(p, 'w', encoding='utf8', newline='').write(s)
print('ripristinato a 6144, messaggio dinamico')
