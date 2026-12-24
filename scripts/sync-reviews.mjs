// Забирает одобренные отзывы из почты (папка «Опубликовано»), добавляет в data/site.json и пересобирает сайт.
// Нужны переменные окружения: MAIL_USER, MAIL_PASS. Необязательно: REVIEW_FOLDER (по умолчанию «Опубликовано»).
// Запуск: node scripts/sync-reviews.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { parseReviewEmail, stripHtml } from './review-parser.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const sitePath = path.join(ROOT, 'data', 'site.json');
const processedPath = path.join(ROOT, 'data', 'reviews-processed.json');

const MAIL_USER = process.env.MAIL_USER;
const MAIL_PASS = process.env.MAIL_PASS;
const FOLDER = process.env.REVIEW_FOLDER || 'Опубликовано';

if (!MAIL_USER || !MAIL_PASS) {
  console.log('Нет MAIL_USER или MAIL_PASS — синхронизация отзывов пропущена.');
  process.exit(0);
}

const { ImapFlow } = await import('imapflow');
const { simpleParser } = await import('mailparser');

function loadProcessed() {
  try {
    const arr = JSON.parse(fs.readFileSync(processedPath, 'utf8'));
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

const processed = loadProcessed();
const client = new ImapFlow({
  host: process.env.MAIL_HOST || 'imap.mail.ru',
  port: Number(process.env.MAIL_PORT || 993),
  secure: true,
  auth: { user: MAIL_USER, pass: MAIL_PASS },
  logger: false
});

const newReviews = [];
const newIds = [];

try {
  await client.connect();
  const boxes = await client.list();
  const target = boxes.find(b => (b.path || '').toLowerCase() === FOLDER.toLowerCase())
    || boxes.find(b => (b.name || '').toLowerCase() === FOLDER.toLowerCase())
    || boxes.find(b => (b.path || '').toLowerCase().includes(FOLDER.toLowerCase()));
  if (!target) {
    console.log('Папка «' + FOLDER + '» не найдена в почте. Найдены: ' + boxes.map(b => b.path).join(', '));
    await client.logout();
    process.exit(0);
  }

  const lock = await client.getMailboxLock(target.path, { readOnly: true });
  try {
    const uids = [];
    for await (const msg of client.fetch('1:*', { uid: true })) uids.push(msg.uid);
    for (const uid of uids) {
      const msg = await client.fetchOne(uid, { source: true, envelope: true }, { uid: true });
      if (!msg || !msg.source) continue;
      const parsed = await simpleParser(msg.source);
      const messageId = parsed.messageId || ('uid-' + uid + '-' + (msg.envelope?.date?.toISOString?.() || ''));
      if (processed.has(messageId)) continue;
      const body = parsed.text && parsed.text.trim()
        ? parsed.text
        : stripHtml(parsed.html || '');
      const review = parseReviewEmail(body);
      if (!review.name || !review.text) {
        console.log('Письмо без полей Имя/Отзыв — пропущено: ' + (parsed.subject || messageId));
        newIds.push(messageId);
        continue;
      }
      newReviews.push(review);
      newIds.push(messageId);
      console.log('Найден отзыв: ' + review.name + ', ' + (review.city || '—'));
    }
  } finally {
    lock.release();
  }
  await client.logout();
} catch (err) {
  const details = [
    err && err.message ? err.message : String(err),
    err && err.code ? 'code=' + err.code : '',
    err && err.responseStatus ? 'status=' + err.responseStatus : '',
    err && err.responseText ? 'response=' + err.responseText : '',
    err && err.serverResponseCode ? 'serverCode=' + err.serverResponseCode : '',
    err && typeof err.authenticationFailed !== 'undefined' ? 'authFailed=' + err.authenticationFailed : ''
  ].filter(Boolean);
  console.error('Ошибка почты: ' + details.join(' | '));
  process.exit(1);
}

const allIds = new Set([...processed, ...newIds]);
fs.writeFileSync(processedPath, JSON.stringify([...allIds], null, 2) + '\n');

if (!newReviews.length) {
  console.log('Новых отзывов нет.');
  process.exit(0);
}

const site = JSON.parse(fs.readFileSync(sitePath, 'utf8'));
site.reviews = site.reviews || {};
let items = Array.isArray(site.reviews.items) ? site.reviews.items : [];
// Убираем заглушки Lorem ipsum, когда появляется первый реальный отзыв.
items = items.filter(it => !(it && it.name === 'Имя клиента' && /lorem ipsum/i.test(it.text || '')));
items.push(...newReviews);
site.reviews.items = items;
fs.writeFileSync(sitePath, JSON.stringify(site, null, 2) + '\n');
console.log('Добавлено отзывов: ' + newReviews.length + '. Всего в site.json: ' + items.length);

execFileSync(process.execPath, ['build.js'], { cwd: ROOT, stdio: 'inherit' });
console.log('Сайт пересобран.');
