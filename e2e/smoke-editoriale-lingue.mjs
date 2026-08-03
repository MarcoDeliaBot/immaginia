import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://localhost:3100";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const failures = [];
const check = (ok, label) => { if (!ok) failures.push(label); };

const markets = [
  ["en_us", "ltr", "Professional tools"],
  ["pt_pt", "ltr", "Ferramentas profissionais"],
  ["ru_ru", "ltr", "Профессиональные инструменты"],
  ["ar_sa", "rtl", "أدوات احترافية"],
  ["zh_cn", "ltr", "专业工具"],
  ["zh_tw", "ltr", "專業工具"],
  ["ja_jp", "ltr", "プロ向けツール"],
  ["ko_kr", "ltr", "전문 도구"],
];

for (const [locale, dir, nativeText] of markets) {
  const response = await page.goto(`${base}/${locale}`, { waitUntil: "networkidle" });
  check(response?.status() === 200, `${locale}: risponde 200`);
  check(await page.locator("html").getAttribute("lang") !== "it-IT", `${locale}: lang non italiano`);
  check(await page.locator("html").getAttribute("dir") === dir, `${locale}: dir=${dir}`);
  check(await page.locator(`[dir="${dir}"]`).count() > 0, `${locale}: wrapper direzionale`);
  check((await page.locator("body").innerText()).toLocaleLowerCase().includes(nativeText.toLocaleLowerCase()), `${locale}: testo nativo visibile`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${locale}: nessun overflow mobile`);
}

await page.goto(`${base}/ar_sa`, { waitUntil: "networkidle" });
const rtlGeometry = await page.evaluate(() => {
  const root = document.querySelector('[data-writing-system="arabic"]');
  const style = root ? getComputedStyle(root) : null;
  return { direction: style?.direction, textAlign: style?.textAlign };
});
check(rtlGeometry.direction === "rtl", "arabo: direzione CSS realmente RTL");
check(rtlGeometry.textAlign === "start" || rtlGeometry.textAlign === "right", "arabo: testo allineato sul lato iniziale");

await browser.close();
if (failures.length) {
  console.error(`Editoriale lingue: ${failures.length} rosse\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log(`Editoriale lingue: ${markets.length * 6 + 2}/${markets.length * 6 + 2} verifiche verdi`);
