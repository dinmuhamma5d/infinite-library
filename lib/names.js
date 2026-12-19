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
  35: { title: 'Машина времени · Vaqt mashinasi', author: 'Герберт Уэллс · Уэлс · Gerbert Uells' },
  2554: { title: "Преступление и наказание · Jinoyat va jazo", author: "Фёдор Достоевский · Fyodor Dostoyevskiy" },
  28054: { title: "Братья Карамазовы · Aka-uka Karamazovlar", author: "Фёдор Достоевский · Fyodor Dostoyevskiy" },
  600: { title: "Записки из подполья · Yerto‘la yozuvlari", author: "Фёдор Достоевский · Fyodor Dostoyevskiy" },
  8117: { title: "Бесы · Jinlar", author: "Фёдор Достоевский · Fyodor Dostoyevskiy" },
  2302: { title: "Бедные люди · Bechora odamlar", author: "Фёдор Достоевский · Fyodor Dostoyevskiy" },
  2197: { title: "Игрок · Qimorboz", author: "Фёдор Достоевский · Fyodor Dostoyevskiy" },
  36034: { title: "Белые ночи · Oq tunlar", author: "Фёдор Достоевский · Fyodor Dostoyevskiy" },
  2600: { title: "Война и мир · Urush va tinchlik", author: "Лев Толстой · Lev Tolstoy" },
  1399: { title: "Анна Каренина · Anna Karenina", author: "Лев Толстой · Lev Tolstoy" },
  13415: { title: "Дама с собачкой и другие рассказы · Itli xonim", author: "Антон Чехов · Anton Chexov" },
  30723: { title: "Отцы и дети · Otalar va bolalar", author: "Иван Тургенев · Ivan Turgenev" },
  55024: { title: "Пиковая дама и другие повести · Pik qarta malikasi", author: "Александр Пушкин · Aleksandr Pushkin" },
  1342: { title: "Гордость и предубеждение · G‘urur va xurofot", author: "Джейн Остин · Остен · Jeyn Ostin" },
  98: { title: "Повесть о двух городах · Ikki shahar qissasi", author: "Чарльз Диккенс · Charlz Dikkens" },
  1400: { title: "Большие надежды · Buyuk umidlar", author: "Чарльз Диккенс · Charlz Dikkens" },
  2701: { title: "Моби Дик · Mobi Dik", author: "Герман Мелвилл · German Melvill" },
  135: { title: "Отверженные · Bechoralar", author: "Виктор Гюго · Viktor Gyugo" },
  1184: { title: "Граф Монте-Кристо · Monte-Kristo grafi", author: "Александр Дюма · Aleksandr Dyuma" },
  996: { title: "Дон Кихот · Don Kixot", author: "Мигель де Сервантес · Migel de Servantes" },
  1727: { title: "Одиссея · Odisseya", author: "Гомер · Gomer" },
  6130: { title: "Илиада · Iliada", author: "Гомер · Gomer" },
  1524: { title: "Гамлет · Gamlet", author: "Уильям Шекспир · Uilyam Shekspir" },
  76: { title: "Приключения Гекльберри Финна · Geklberri Finning sarguzashtlari", author: "Марк Твен · Mark Tven" },
  1661: { title: "Приключения Шерлока Холмса · Sherlok Xolms sarguzashtlari", author: "Артур Конан Дойл · Artur Konan Doyl" },
  174: { title: "Портрет Дориана Грея · Dorian Greyning portreti", author: "Оскар Уайльд · Oskar Uayld" },
  84: { title: "Франкенштейн · Frankenshteyn", author: "Мэри Шелли · Meri Shelli" },
  120: { title: "Остров сокровищ · Xazina oroli", author: "Роберт Льюис Стивенсон · Robert Lyuis Stivenson" },
  829: { title: "Путешествия Гулливера · Gulliverning sayohatlari", author: "Джонатан Свифт · Jonatan Svift" },
  521: { title: "Робинзон Крузо · Robinzon Kruzo", author: "Даниель Дефо · Daniel Defo" },
  164: { title: "Двадцать тысяч лье под водой · Suv ostida yigirma ming lye", author: "Жюль Верн · Jyul Vern" },
  1260: { title: "Джейн Эйр · Jeyn Eyr", author: "Шарлотта Бронте · Sharlotta Bronte" },
  768: { title: "Грозовой перевал · Bo‘ronli tepalik", author: "Эмили Бронте · Emili Bronte" },
  345: { title: "Дракула · Drakula", author: "Брэм Стокер · Brem Stoker" },
  25344: { title: "Алая буква · Qirmizi harf", author: "Натаниэль Готорн · Natanial Gotorn" }
};
// Well-known authors as people often type them in Russian or Uzbek, with the English spelling a catalog uses
const AUTHORS = {
  'достоевский': 'Dostoevsky', 'толстой': 'Tolstoy', 'чехов': 'Chekhov', 'пушкин': 'Pushkin', 'гоголь': 'Gogol', 'тургенев': 'Turgenev', 'лермонтов': 'Lermontov',
  'булгаков': 'Bulgakov', 'шекспир': 'Shakespeare', 'диккенс': 'Dickens', 'твен': 'Twain', 'дойл': 'Conan Doyle', 'конан дойл': 'Conan Doyle', 'гюго': 'Hugo',
  'дюма': 'Dumas', 'верн': 'Verne', 'жюль верн': 'Jules Verne', 'по': 'Poe', 'уайльд': 'Wilde', 'бронте': 'Brontë', 'шелли': 'Shelley', 'стокер': 'Stoker',
  'кафка': 'Kafka', 'толкин': 'Tolkien', 'оруэлл': 'Orwell', 'хемингуэй': 'Hemingway', 'навои': 'Navoiy', 'алишер навои': 'Alisher Navoiy', 'кодирий': 'Qodiriy',
  'остин': 'Austen', 'остен': 'Austen', 'кэрролл': 'Carroll', 'кэролл': 'Carroll', 'дарвин': 'Darwin', 'уэллс': 'Wells', 'уэлс': 'Wells',
  'мелвилл': 'Melville', 'сервантес': 'Cervantes', 'гомер': 'Homer', 'дефо': 'Defoe', 'свифт': 'Swift', 'стивенсон': 'Stevenson', 'готорн': 'Hawthorne'
};
const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h' };
const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[ʻʼ’'`‘]/g, '‘');
const translit = s => norm(s).replace(/[а-яёўқғҳ]/g, c => TR[c] ?? c);
const local = (id, part) => (LOCAL[id] && LOCAL[id][part]) || '';
// the English spelling of an author typed in Cyrillic, when it is a well-known name
function englishAuthor(q) { const k = norm(q).trim(); return AUTHORS[k] || AUTHORS[k.split(/\s+/).pop()] || null; }
module.exports = { local, translit, norm, englishAuthor };
