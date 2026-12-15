'use strict';
// Russian and Uzbek names for the reviewed editions, so readers can search in their own language.
// Add an entry here when a book is added to data/reviewed.json (keyed by the same id).
const LOCAL = {
  1228: { title: 'Происхождение видов · Turlarning kelib chiqishi', author: 'Чарльз Дарвин · Charlz Darvin' },
  4763: { title: 'Логическая игра · Игра в логику · Mantiq o‘yini', author: 'Льюис Кэрролл · Кэролл · Lyuis Kerroll' },
  11: { title: 'Приключения Алисы в Стране чудес · Алиса в Стране чудес · Alisa mo‘jizalar mamlakatida', author: 'Льюис Кэрролл · Кэролл · Lyuis Kerroll' },
  29042: { title: 'Запутанная история · Узелки', author: 'Льюис Кэрролл · Кэролл · Lyuis Kerroll' },
  161: { title: 'Чувство и чувствительность · Разум и чувства', author: 'Джейн Остин · Остен · Jeyn Ostin' },
  158: { title: 'Эмма · Emma', author: 'Джейн Остин · Остен · Jeyn Ostin' },
  105: { title: 'Доводы рассудка · Убеждение', author: 'Джейн Остин · Остен · Jeyn Ostin' },
  35: { title: 'Машина времени · Vaqt mashinasi', author: 'Герберт Уэллс · Уэлс · Gerbert Uells' }
};
// Well-known authors as people often type them in Russian or Uzbek, with the English spelling a catalog uses
const AUTHORS = {
  'достоевский': 'Dostoevsky', 'толстой': 'Tolstoy', 'чехов': 'Chekhov', 'пушкин': 'Pushkin', 'гоголь': 'Gogol', 'тургенев': 'Turgenev', 'лермонтов': 'Lermontov',
  'булгаков': 'Bulgakov', 'шекспир': 'Shakespeare', 'диккенс': 'Dickens', 'твен': 'Twain', 'дойл': 'Conan Doyle', 'конан дойл': 'Conan Doyle', 'гюго': 'Hugo',
  'дюма': 'Dumas', 'верн': 'Verne', 'жюль верн': 'Jules Verne', 'по': 'Poe', 'уайльд': 'Wilde', 'бронте': 'Brontë', 'шелли': 'Shelley', 'стокер': 'Stoker',
  'кафка': 'Kafka', 'толкин': 'Tolkien', 'оруэлл': 'Orwell', 'хемингуэй': 'Hemingway', 'навои': 'Navoiy', 'алишер навои': 'Alisher Navoiy', 'кодирий': 'Qodiriy',
  'остин': 'Austen', 'остен': 'Austen', 'кэрролл': 'Carroll', 'кэролл': 'Carroll', 'дарвин': 'Darwin', 'уэллс': 'Wells', 'уэлс': 'Wells'
};
const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h' };
const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[ʻʼ’'`‘]/g, '‘');
const translit = s => norm(s).replace(/[а-яёўқғҳ]/g, c => TR[c] ?? c);
const local = (id, part) => (LOCAL[id] && LOCAL[id][part]) || '';
// the English spelling of an author typed in Cyrillic, when it is a well-known name
function englishAuthor(q) { const k = norm(q).trim(); return AUTHORS[k] || AUTHORS[k.split(/\s+/).pop()] || null; }
module.exports = { local, translit, norm, englishAuthor };
