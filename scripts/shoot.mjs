/** Dev utility: full-page screenshots at real device widths.
 *  node scripts/shoot.mjs <url> <outDir> [widths=320,375,768,1024,1280,1440,1920] */
import puppeteer from 'puppeteer-core';
const [url = 'http://127.0.0.1:4321/', out = '.', widthsArg = '320,375,768,1024,1280,1440,1920'] = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const page = await browser.newPage();
await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));
for (const w of widthsArg.split(',').map(Number)) {
  await page.setViewport({ width: w, height: w < 768 ? 812 : 900, deviceScaleFactor: 1, isMobile: w < 768, hasTouch: w < 768 });
  await page.goto(url, { waitUntil: 'networkidle0' });
  // Scroll through so lazy images load
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); });
  await new Promise((r) => setTimeout(r, 400));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const name = new URL(url).pathname.replace(/\W+/g, '_') || 'home';
  await page.screenshot({ path: `${out}/${name}-${w}.png`, fullPage: true });
  console.log(`${w}px: horizontal overflow ${overflow}px`);
}
if (errors.length) console.log('console errors:', errors);
await browser.close();
