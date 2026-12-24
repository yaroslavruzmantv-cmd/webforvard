// Скриншот первого экрана демо-страницы Хана в 16:9 и конвертация в WebP.
// Запуск из папки webforvard: node scripts/make-screenshot.mjs
// Результат: webforvard/assets/hana-demo.webp

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const demoPath = path.resolve(root, '../beauty-demos/dist/khan/index.html');
const outPath = path.join(root, 'assets', 'hana-demo.webp');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(demoPath).href, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2500);
const png = await page.screenshot({ type: 'png' });

const convert = await browser.newPage();
const b64 = await convert.evaluate(async (data) => {
  const img = new Image();
  img.src = 'data:image/png;base64,' + data;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  canvas.getContext('2d').drawImage(img, 0, 0);
  const webp = canvas.toDataURL('image/webp', 0.86);
  return webp.split(',')[1];
}, png.toString('base64'));

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
await browser.close();
console.log('Сохранено:', outPath, (fs.statSync(outPath).size / 1024).toFixed(1) + ' КБ');
