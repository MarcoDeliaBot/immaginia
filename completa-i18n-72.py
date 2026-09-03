# INCARICO 72 — completa la chiave stickers.licenze in TUTTI i dizionari
# lingua che la stanno a zero (esclude en.ts: chiave estratta, en-editor.ts gia' ok).
import io, glob, json

TRAD = {
    "it": "Sticker: {dettagli} — licenza verificata in public/stickers/LICENSE.md",
    "es": "Stickers: {dettagli} — licencia verificada en public/stickers/LICENSE.md",
    "fr": "Stickers : {dettagli} — licence vérifiée dans public/stickers/LICENSE.md",
    "de": "Sticker: {dettagli} — Lizenz geprüft in public/stickers/LICENSE.md",
    "pt": "Stickers: {dettagli} — licença verificada em public/stickers/LICENSE.md",
    "nl": "Stickers: {dettagli} — licentie gecontroleerd in public/stickers/LICENSE.md",
    "ru": "Стикеры: {dettagli} — лицензия проверена (public/stickers/LICENSE.md)",
    "uk": "Стікери: {dettagli} — ліцензію перевірено (public/stickers/LICENSE.md)",
    "be": "Стыкеры: {dettagli} — ліцэнзія праверана ў public/stickers/LICENSE.md",
    "bg": "Стикери: {dettagli} — лицензът е проверен в public/stickers/LICENSE.md",
    "cs": "Samolepky: {dettagli} — licence ověřena v public/stickers/LICENSE.md",
    "sk": "Samolepky: {dettagli} — licencia overená v public/stickers/LICENSE.md",
    "sl": "Nalepke: {dettagli} — licenca preverjena v public/stickers/LICENSE.md",
    "hr": "Nalepnice: {dettagli} — licenca provjerena u public/stickers/LICENSE.md",
    "el": "Αυτοκόλλητα: {dettagli} — η άδεια επαληθεύτηκε στο public/stickers/LICENSE.md",
    "lt": "Lipdukai: {dettagli} — licencija patikrinta public/stickers/LICENSE.md",
    "lv": "Uzlīmes: {dettagli} — licence pārbaudīta public/stickers/LICENSE.md",
    "sv": "Klistermärken: {dettagli} — licens kontrollerad i public/stickers/LICENSE.md",
    "da": "Klistermærker: {dettagli} — licens verificeret i public/stickers/LICENSE.md",
    "no": "Klistremerker: {dettagli} — lisens verifisert i public/stickers/LICENSE.md",
    "fi": "Tarrat: {dettagli} — lisenssi tarkistettu: public/stickers/LICENSE.md",
    "et": "Kleepsud: {dettagli} — litsents kontrollitud: public/stickers/LICENSE.md",
    "hu": "Matricák: {dettagli} — licenc ellenőrizve: public/stickers/LICENSE.md",
    "ro": "Abțibilduri: {dettagli} — licență verificată în public/stickers/LICENSE.md",
    "ca": "Adhesius: {dettagli} — llicència verificada a public/stickers/LICENSE.md",
    "eu": "Filmoxak: {dettagli} — lizentzia egiaztatuta public/stickers/LICENSE.md",
    "ga": "Greamáin: {dettagli} — ceadúnas fíoraithe i public/stickers/LICENSE.md",
    "mt": "Stickers: {dettagli} — liċenzja vverifikata f'public/stickers/LICENSE.md",
    "is": "Miðar: {dettagli} — leyfi staðfest í public/stickers/LICENSE.md",
    "sq": "Ngjitëset: {dettagli} — licenca e verifikuar në public/stickers/LICENSE.md",
    "ja": "ステッカー: {dettagli} — ライセンス確認済み (public/stickers/LICENSE.md)",
    "ko": "스티커: {dettagli} — 라이선스 확인됨 (public/stickers/LICENSE.md)",
    "zh": "贴纸：{dettagli} — 许可证已核验（public/stickers/LICENSE.md）",
    "ar": "الملصقات: {dettagli} — الترخيص مُتحقق منه في public/stickers/LICENSE.md",
}

fatti = 0
for lang, valore in sorted(TRAD.items()):
    p = f"src/lib/i18n/{lang}.ts"
    d = io.open(p, encoding="utf8", newline="").read()
    if '"stickers.licenze"' in d:
        continue
    ancora = "};"
    idx = d.rindex(ancora)
    capo = "\r\n" if d.count("\r\n") > d.count("\n") / 2 else "\n"
    d = d[:idx] + '  "stickers.licenze": ' + json.dumps(valore, ensure_ascii=False) + "," + capo + d[idx:]
    io.open(p, "w", encoding="utf8", newline="").write(d)
    fatti += 1
print("dizionari completati ora:", fatti)
mancanti = [l for l in TRAD if f'"stickers.licenze"' not in io.open(f"src/lib/i18n/{l}.ts", encoding="utf8").read()]
print("ancora senza:", mancanti or "nessuno")
