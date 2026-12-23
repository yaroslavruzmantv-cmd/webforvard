// Разбор письма с отзывом (уведомление Яндекс Формы) на поля name, city, text.

export function stripHtml(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
}

function cleanLine(s) {
  return String(s || '').replace(/\s+/g, ' ').trim().replace(/^[.\-–—:;]+|[.\-–—:;]+$/g, '').trim();
}

export function parseReviewEmail(raw) {
  const text = String(raw || '').replace(/\r\n?/g, '\n');
  const grab = (label, nextLabels) => {
    const stop = nextLabels.map(l => l + ':').join('|');
    const re = new RegExp(label + '\\s*:\\s*([\\s\\S]*?)(?=\\s*(?:' + stop + ')|$)', 'i');
    const m = text.match(re);
    return m ? m[1] : '';
  };

  const name = cleanLine(grab('Имя', ['Город', 'Отзыв']).split('\n')[0] || '');
  const city = cleanLine(grab('Город', ['Имя', 'Отзыв']).split('\n')[0] || '');
  let reviewText = grab('Отзыв', ['Имя', 'Город']);
  reviewText = reviewText
    .split(/\n\s*Это письмо содержит ответы|Яндекс не несёт ответственности|Yandex Forms/i)[0]
    .split('\n')
    .map(l => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { name, city, text: reviewText };
}

if (process.argv[1] && process.argv[1].endsWith('review-parser.mjs')) {
  const sample = process.argv[2] || 'Новый отзыв с сайта ВебФорвард.\nИмя: Ярослав\nГород: Москва\nОтзыв: Привет';
  console.log(JSON.stringify(parseReviewEmail(sample), null, 2));
}
