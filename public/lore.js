// Infinite Library — the official story, found a page at a time.
// Fragments are placed in rooms (world.js, forbidden.js); discovering one shows it on an unfolding page and adds it to
// the Library Chronicles. Progress is one document ('lore') in the visitor's existing account storage (app.js Store):
// saved for signed-in readers, kept only for this tab for guests (the app stores nothing in the browser for guests).
(function () {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- the story ----------
  const CHAPTERS = [
    { id: 'prologue', n: 'Prologue', title: 'Before the First Page', area: 'Main Library' },
    { id: 'keepers', n: 'Chapter I', title: 'The Seven Keepers', area: 'Main Library' },
    { id: 'staircase', n: 'Chapter II', title: 'The Endless Staircase', area: 'Endless Staircase' },
    { id: 'forbidden', n: 'Chapter III', title: 'Forbidden', area: 'Forbidden' },
    { id: 'visitor', n: 'Chapter IV', title: 'The Visitor', area: 'Memory Hall' },
    { id: 'unfinished', n: 'Chapter V', title: 'The Unfinished Story', area: 'Hidden Vault and Final Archive' }
  ];
  // where: the room id the fragment lives in; place: shown once found; future: the closed place it waits in (vault, archive)
  const FRAGMENTS = [
    { id: 'p1', ch: 'prologue', kind: 'Ancient page', title: 'A Place Beyond the Known World', where: 'hall', place: 'On the librarian’s desk · Grand Hall',
      text: ['Before the first civilization was born, before anyone wrote the first word, there was a place beyond the boundaries of the known world.', 'A place without a beginning and without an end.', 'It was called the Infinite Library.'] },
    { id: 'p2', ch: 'prologue', kind: 'Forgotten manuscript', title: 'The First Book', where: 'hall', place: 'Tucked into a shelf on the first gallery · Grand Hall',
      text: ['At first, there was only one book.', 'No one knows who created it, where it came from, or what its pages contained. But after its appearance, something extraordinary happened.', 'More books began to appear.', 'Then came shelves, endless halls, enormous staircases, hidden rooms, and corridors stretching beyond imagination.'] },
    { id: 'p3', ch: 'prologue', kind: 'Ancient page', title: 'Every Possible Story', where: 'literature', place: 'Between two novels · Literature wing',
      text: ['Every book contained something different: a memory, a forgotten discovery, a dream, a story, or even an entire world.', 'Some books described events that had already happened.', 'Others described events that had not yet come to pass.', 'And some contained stories that no living person had ever imagined.', 'The Library was no longer simply a place where books were kept.', 'It became a place where every possible story could exist.'] },
    { id: 'k1', ch: 'keepers', kind: 'Keeper record', title: 'Seven Figures', where: 'history', place: 'Among the chronicles · History wing',
      text: ['As the Library continued to grow, seven mysterious figures appeared.', 'They became known as the Seven Keepers.', 'Each Keeper protected a different part of the Library and watched over its secrets.', 'They did not write the books. They did not decide which stories deserved to exist.', 'Their purpose was to preserve the balance of the Library.'] },
    { id: 'k2', ch: 'keepers', kind: 'Keeper record', title: 'Books Without Authors', where: 'science', place: 'In a case of observations · Science wing',
      text: ['For a long time, everything remained peaceful.', 'Until the Keepers discovered something unusual.', 'New books were appearing without titles, authors, or known origins.', 'Some contained memories of people who had never visited the Library.', 'Others described places that did not exist.', 'And a few contained events that had not happened yet.'] },
    { id: 'k3', ch: 'keepers', kind: 'Old letter', title: 'What They Did Not Say', where: 'philosophy', place: 'Slipped into a commentary · Philosophy wing',
      text: ['The Keepers realized that the Library was preserving something far greater than the history of the world.', 'But they never revealed everything they had discovered.'] },
    { id: 's1', ch: 'staircase', kind: 'Inscription', title: 'The Staircase at the Centre', where: 'hall', place: 'Carved round the central column · Endless Staircase',
      text: ['At the very center of the Library stood an enormous staircase.', 'It rose through countless floors, disappearing into darkness above.', 'No one knew where it ended.', 'The Keepers believed that the staircase led to the oldest part of the Library, perhaps even to the place where the first book had appeared.', 'For centuries, nobody reached its highest point.'] },
    { id: 's2', ch: 'staircase', kind: 'Inscription', title: 'A Portal Above the Stair', where: 'hall', place: 'Beside the portal · top of the Endless Staircase',
      text: ['Then, one day, something changed.', 'A mysterious portal appeared above the staircase.', 'Beyond it was a place that had been hidden from ordinary visitors.', 'A place known only through whispers and fragments of ancient records.', 'Its name was Forbidden.'] },
    { id: 'f1', ch: 'forbidden', kind: 'Mysterious symbols', title: 'A Sealed Archive', where: 'forbidden-room', place: 'The first standing stone · Forbidden',
      text: ['Forbidden was not another ordinary room.', 'It was a sealed archive containing knowledge that the Seven Keepers had decided to protect.'] },
    { id: 'f2', ch: 'forbidden', kind: 'Fragment of the original book', title: 'The Chained Book', where: 'forbidden-room', place: 'Beneath the seals of the ancient book · Forbidden',
      text: ['At its center stood an ancient book.', 'It was larger and older than any other book in the Library.', 'Heavy chains surrounded it, while seven mysterious seals protected its cover.', 'Around the book stood the statues of the Keepers.', 'Their faces were hidden, and their purpose remained unknown.'] },
    { id: 'f3', ch: 'forbidden', kind: 'Mysterious symbols', title: 'Seven Keys', where: 'forbidden-room', place: 'The second standing stone · Forbidden',
      text: ['The Keepers had left behind seven keys.', 'Each key represented a part of the Library’s forgotten history.', 'Together, the keys could open the seven seals.', 'But the Keepers never explained what would happen when the final seal disappeared.'] },
    { id: 'f4', ch: 'forbidden', kind: 'Forgotten manuscript', title: 'Two Records', where: 'forbidden', place: 'On the altar · Forbidden Archives wing',
      text: ['Some records suggest that the book contains the true origin of the Library.', 'Others claim that it contains something the Library itself has been trying to forget.', 'No one knows which story is true.'] },
    { id: 'v1', ch: 'visitor', kind: 'Old letter', title: 'The Library Seemed Alive', where: 'personal', place: 'By the fireside · Personal Library',
      text: ['Centuries passed.', 'The Library continued to change.', 'New rooms appeared. Old corridors disappeared. Forgotten books returned to the shelves.', 'Sometimes, visitors heard pages turning in empty rooms.', 'Sometimes, lights appeared in places where nobody had been.', 'The Library seemed to be alive.'] },
    { id: 'v2', ch: 'visitor', kind: 'Hidden story', title: 'A New Visitor', where: 'forbidden-room', place: 'In a floating book · Forbidden',
      text: ['Then a new visitor arrived.', 'At first, nothing seemed unusual.', 'They walked through the halls, explored the rooms, and discovered forgotten objects.', 'But something unexpected happened when they entered Forbidden.'] },
    { id: 'v3', ch: 'visitor', kind: 'Keeper record', title: 'The Seal That Woke', where: 'forbidden-room', place: 'The moment you entered Forbidden',
      text: ['One of the seven seals began to glow.', 'It had not reacted for centuries.', 'The Library had recognized someone.', 'But why?', 'And what made this visitor different?', 'Even the remaining records of the Keepers offered no answer.'] },
    { id: 'u1', ch: 'unfinished', kind: 'Forgotten manuscript', title: 'Seven Keys Remain', where: 'vault', place: 'On the Keepers’ lectern · Hidden Vault', future: 'Hidden Vault',
      text: ['The visitor’s journey had only begun.', 'Somewhere inside the Library, seven keys remain hidden.', 'Forgotten manuscripts contain pieces of the Keepers’ history.', 'Ancient objects preserve memories of events that nobody remembers.', 'And at the highest point of the Endless Staircase, a secret still waits to be discovered.'] },
    { id: 'u2', ch: 'unfinished', kind: 'Keeper record', title: 'Questions Without Answers', where: 'archive', place: 'Among the endless shelves · Final Archive', future: 'Final Archive',
      text: ['The Library holds countless stories.', 'But its own story remains unfinished.', 'Who created the first book?', 'What happened to the Seven Keepers?', 'Why was Forbidden sealed?', 'And what will happen when the final seal is opened?'] },
    { id: 'u3', ch: 'unfinished', kind: 'Fragment of the original book', title: 'Somewhere Even Deeper', where: 'archive', place: 'In the light above the shelves · Final Archive', future: 'Final Archive',
      text: ['Perhaps the answers are hidden inside the oldest book.', 'Perhaps they are hidden somewhere even deeper.', 'Or perhaps the Library is waiting for someone to write the next chapter.'] },
    { id: 'u4', ch: 'unfinished', kind: 'Final words', title: 'Your Story Begins Here', where: 'archive', place: 'In the open book · Final Archive', future: 'Final Archive',
      text: ['Some stories are written.', 'Others are waiting to be discovered.', 'Welcome to the Infinite Library.', 'Your story begins here.'] }
  ];
  // ---------- Русский ----------
  const RU_CH = {
    prologue: ['Пролог', 'До первой страницы', 'Главная библиотека'],
    keepers: ['Глава I', 'Семь Хранителей', 'Главная библиотека'],
    staircase: ['Глава II', 'Бесконечная лестница', 'Бесконечная лестница'],
    forbidden: ['Глава III', 'Forbidden', 'Forbidden'],
    visitor: ['Глава IV', 'Посетитель', 'Зал памяти'],
    unfinished: ['Глава V', 'Незаконченная история', 'Тайное хранилище и Последний архив']
  };
  const RU_KIND = { 'Ancient page': 'Древняя страница', 'Forgotten manuscript': 'Забытая рукопись', 'Old letter': 'Старое письмо', 'Keeper record': 'Запись Хранителя', 'Inscription': 'Надпись',
    'Mysterious symbols': 'Таинственные символы', 'Fragment of the original book': 'Фрагмент первой книги', 'Hidden story': 'Скрытая история', 'Final words': 'Последние слова' };
  const RU = {
    p1: { title: 'Место за пределами известного мира', place: 'На столе библиотекаря · Большой зал',
      text: ['Прежде чем родилась первая цивилизация, прежде чем кто-то написал первое слово, существовало место за границами известного мира.', 'Место без начала и без конца.', 'Его называли Бесконечной библиотекой.'] },
    p2: { title: 'Первая книга', place: 'На полке первой галереи · Большой зал',
      text: ['Сначала была лишь одна книга.', 'Никто не знает, кто её создал, откуда она появилась и что было на её страницах. Но после её появления случилось нечто необычайное.', 'Стали появляться другие книги.', 'Затем — полки, бесконечные залы, огромные лестницы, потайные комнаты и коридоры, уходящие дальше, чем может представить воображение.'] },
    p3: { title: 'Любая возможная история', place: 'Между двумя романами · крыло литературы',
      text: ['Каждая книга хранила что-то своё: воспоминание, забытое открытие, сон, историю или даже целый мир.', 'Одни книги описывали события, которые уже произошли.', 'Другие — события, которым ещё только предстояло случиться.', 'А в некоторых были истории, которых не представлял себе ни один живущий человек.', 'Библиотека перестала быть просто местом, где хранятся книги.', 'Она стала местом, где может существовать любая возможная история.'] },
    k1: { title: 'Семь фигур', place: 'Среди хроник · крыло истории',
      text: ['Библиотека продолжала расти, и однажды в ней появились семь таинственных фигур.', 'Их стали называть Семью Хранителями.', 'Каждый Хранитель оберегал свою часть Библиотеки и стерёг её тайны.', 'Они не писали книг. Они не решали, каким историям суждено существовать.', 'Их предназначением было хранить равновесие Библиотеки.'] },
    k2: { title: 'Книги без авторов', place: 'В витрине с наблюдениями · крыло науки',
      text: ['Долгое время всё оставалось спокойным.', 'Пока Хранители не обнаружили нечто странное.', 'Стали появляться новые книги — без названий, без авторов, без известного происхождения.', 'В одних были воспоминания людей, никогда не бывавших в Библиотеке.', 'Другие описывали места, которых не существует.', 'А в нескольких были события, которые ещё не произошли.'] },
    k3: { title: 'О чём они промолчали', place: 'Вложено в комментарий · крыло философии',
      text: ['Хранители поняли, что Библиотека хранит нечто гораздо большее, чем история мира.', 'Но они так и не рассказали обо всём, что узнали.'] },
    s1: { title: 'Лестница в центре', place: 'Вырезано вокруг центральной колонны · Бесконечная лестница',
      text: ['В самом центре Библиотеки возвышалась огромная лестница.', 'Она поднималась сквозь бесчисленные этажи и исчезала во тьме наверху.', 'Никто не знал, где она кончается.', 'Хранители верили, что лестница ведёт в древнейшую часть Библиотеки — быть может, туда, где появилась первая книга.', 'Веками никто не мог добраться до её вершины.'] },
    s2: { title: 'Портал над лестницей', place: 'Рядом с порталом · вершина Бесконечной лестницы',
      text: ['А потом, однажды, что-то изменилось.', 'Над лестницей появился таинственный портал.', 'За ним лежало место, скрытое от обычных посетителей.', 'Место, известное лишь по слухам и обрывкам древних записей.', 'Его имя было Forbidden.'] },
    f1: { title: 'Запечатанный архив', place: 'Первый камень · Forbidden',
      text: ['Forbidden не был ещё одной обычной комнатой.', 'Это был запечатанный архив со знаниями, которые Семь Хранителей решили уберечь.'] },
    f2: { title: 'Книга в цепях', place: 'Под печатями древней книги · Forbidden',
      text: ['В его центре лежала древняя книга.', 'Она была больше и старше любой другой книги Библиотеки.', 'Её окружали тяжёлые цепи, а обложку охраняли семь таинственных печатей.', 'Вокруг книги стояли статуи Хранителей.', 'Их лица были скрыты, а их предназначение оставалось неизвестным.'] },
    f3: { title: 'Семь ключей', place: 'Второй камень · Forbidden',
      text: ['Хранители оставили после себя семь ключей.', 'Каждый ключ олицетворял часть забытой истории Библиотеки.', 'Вместе ключи могли открыть семь печатей.', 'Но Хранители так и не объяснили, что случится, когда исчезнет последняя печать.'] },
    f4: { title: 'Две записи', place: 'На алтаре · крыло Запретных архивов',
      text: ['Одни записи говорят, что книга хранит истинное происхождение Библиотеки.', 'Другие утверждают, что в ней то, что сама Библиотека пытается забыть.', 'Никто не знает, какая из историй правдива.'] },
    v1: { title: 'Библиотека будто ожила', place: 'У камина · Личная библиотека',
      text: ['Прошли века.', 'Библиотека продолжала меняться.', 'Появлялись новые комнаты. Исчезали старые коридоры. Забытые книги возвращались на полки.', 'Иногда посетители слышали, как в пустых комнатах переворачиваются страницы.', 'Иногда свет загорался там, где никого не было.', 'Казалось, Библиотека жива.'] },
    v2: { title: 'Новый посетитель', place: 'В парящей книге · Forbidden',
      text: ['А потом пришёл новый посетитель.', 'Поначалу ничто не казалось необычным.', 'Он бродил по залам, исследовал комнаты и находил забытые вещи.', 'Но когда он вошёл в Forbidden, случилось неожиданное.'] },
    v3: { title: 'Печать проснулась', place: 'В тот миг, когда вы вошли в Forbidden',
      text: ['Одна из семи печатей начала светиться.', 'Веками она ни на что не откликалась.', 'Библиотека кого-то узнала.', 'Но почему?', 'И чем этот посетитель отличался от других?', 'Даже уцелевшие записи Хранителей не давали ответа.'] },
    u1: { title: 'Семь ключей ещё спрятаны', place: 'На пюпитре Хранителей · Тайное хранилище', future: 'Тайное хранилище',
      text: ['Путешествие посетителя только началось.', 'Где-то в Библиотеке всё ещё спрятаны семь ключей.', 'Забытые рукописи хранят частицы истории Хранителей.', 'Древние предметы берегут память о событиях, которых никто не помнит.', 'А на самой вершине Бесконечной лестницы всё ещё ждёт своего часа тайна.'] },
    u2: { title: 'Вопросы без ответов', place: 'Среди бесконечных полок · Последний архив', future: 'Последний архив',
      text: ['Библиотека хранит бесчисленные истории.', 'Но её собственная история ещё не закончена.', 'Кто создал первую книгу?', 'Что случилось с Семью Хранителями?', 'Почему Forbidden запечатали?', 'И что произойдёт, когда откроется последняя печать?'] },
    u3: { title: 'Где-то ещё глубже', place: 'В свете над полками · Последний архив', future: 'Последний архив',
      text: ['Быть может, ответы спрятаны в самой древней книге.', 'Быть может, они спрятаны где-то ещё глубже.', 'А может быть, Библиотека ждёт того, кто напишет следующую главу.'] },
    u4: { title: 'Ваша история начинается здесь', place: 'В открытой книге · Последний архив', future: 'Последний архив',
      text: ['Одни истории уже написаны.', 'Другие ждут, когда их откроют.', 'Добро пожаловать в Бесконечную библиотеку.', 'Ваша история начинается здесь.'] }
  };
  const UI = {
    en: { newd: 'NEW DISCOVERY', frag: 'Fragment', found: 'Found:', chron: 'Library Chronicles', close: 'Close', closeChron: 'Close the Chronicles', connecting: 'Connecting to your account…',
      guestPage: 'You are exploring as a guest: this page stays in your Chronicles until you close the tab. Sign in to keep your discoveries.',
      count: (n, t) => `${n} of ${t} fragments found`, guest: 'Exploring as a guest: discoveries stay until you close this tab.', signin: 'Sign in', keep: ' to keep them in your account.', keepAll: 'Sign in to keep them in your account.',
      undisc: 'Undiscovered fragment', somewhere: a => 'Somewhere in ' + a, waits: 'A page that waits behind a closed door', notOpen: ' · not yet open',
      areas: { hall: 'the Grand Hall', 'forbidden-room': 'Forbidden', forbidden: 'the Forbidden Archives', personal: 'the Personal Library', vault: 'the Hidden Vault', archive: 'the Final Archive', other: 'the wings of the Main Library' },
      mini: (n, t) => `${n} of ${t} fragments of the Library’s story found`, mini0: 'The Library’s own story, hidden in its rooms. Nothing found yet.', lang: 'Story language',
      read: 'Read', take: 'Take', objs: { page: 'An ancient page', letter: 'An old letter', record: 'A Keeper record', inscription: 'An inscription', stair: 'An inscription on the staircase', key: 'A golden key' },
      listen: 'Listen', stop: 'Stop', share: 'Share card', cardTitle: 'My discoveries in the Infinite Library', cardDone: 'I opened the Final Archive', cardSub: 'Some stories are waiting to be discovered.', cardFrag: 'fragments', cardKeys: 'keys', cardAch: 'achievements', achNew: 'Achievement', achs: 'Achievements', keysH: 'The Seven Keys', keyFound: 'Key found', keyOf: (n) => `${n} of 7 keys`,
      keyLocked: 'Hidden beside a page you have not read yet', keyWait: 'Appears beside a page you have read: look again', keySet: 'set into a seal', keyHeld: 'carried',
      sealsLine: (n, k) => `Seals broken: ${n} of 7 · keys carried: ${k}`, vaultHint: n => n >= 3 ? 'The Hidden Vault in Forbidden is open.' : `The Hidden Vault in Forbidden opens with ${3 - n} more key${3 - n === 1 ? '' : 's'}.` },
    ru: { newd: 'НОВАЯ НАХОДКА', frag: 'Фрагмент', found: 'Найдено:', chron: 'Летопись Библиотеки', close: 'Закрыть', closeChron: 'Закрыть Летопись', connecting: 'Подключаемся к аккаунту…',
      guestPage: 'Вы исследуете как гость: эта страница останется в Летописи, пока вы не закроете вкладку. Войдите, чтобы сохранить находки.',
      count: (n, t) => `Найдено фрагментов: ${n} из ${t}`, guest: 'Вы исследуете как гость: находки сохранятся, пока вы не закроете вкладку.', signin: 'Войдите', keep: ', чтобы сохранить их в аккаунте.', keepAll: 'Войдите, чтобы сохранить их в аккаунте.',
      undisc: 'Неоткрытый фрагмент', somewhere: a => 'Где-то в ' + a, waits: 'Страница ждёт за закрытой дверью', notOpen: ' · ещё не открыто',
      areas: { hall: 'Большом зале', 'forbidden-room': 'Forbidden', forbidden: 'Запретных архивах', personal: 'Личной библиотеке', vault: 'Тайном хранилище', archive: 'Последнем архиве', other: 'крыльях Главной библиотеки' },
      mini: (n, t) => `Найдено ${n} из ${t} фрагментов истории Библиотеки`, mini0: 'Собственная история Библиотеки спрятана в её комнатах. Пока ничего не найдено.', lang: 'Язык истории',
      read: 'Читать', take: 'Взять', objs: { page: 'Древняя страница', letter: 'Старое письмо', record: 'Запись Хранителя', inscription: 'Надпись', stair: 'Надпись на лестнице', key: 'Золотой ключ' },
      listen: 'Слушать', stop: 'Стоп', share: 'Поделиться карточкой', cardTitle: 'Мои находки в Бесконечной библиотеке', cardDone: 'Я открыл Последний архив', cardSub: 'Некоторые истории ждут, когда их откроют.', cardFrag: 'фрагментов', cardKeys: 'ключей', cardAch: 'достижений', achNew: 'Достижение', achs: 'Достижения', keysH: 'Семь ключей', keyFound: 'Найден ключ', keyOf: (n) => `${n} из 7 ключей`,
      keyLocked: 'Спрятан рядом со страницей, которую вы ещё не прочли', keyWait: 'Появился рядом с прочитанной страницей: вернитесь туда', keySet: 'вставлен в печать', keyHeld: 'у вас',
      sealsLine: (n, k) => `Снято печатей: ${n} из 7 · ключей при себе: ${k}`, vaultHint: n => n >= 3 ? 'Тайное хранилище в Forbidden открыто.' : `Тайное хранилище в Forbidden откроется, когда найдёте ещё ${3 - n} ${3 - n === 1 ? 'ключ' : 'ключа'}.` }
  };
  FRAGMENTS.forEach((f, i) => { f.n = i + 1; });
  const byId = new Map(FRAGMENTS.map(f => [f.id, f]));
  const chapterOf = f => CHAPTERS.find(c => c.id === f.ch);

  // ---------- progress, through the app's account storage ----------
  let A = { get: () => null, set: () => {}, mode: () => 'guest', sfx: () => {}, signIn: null, onChange: () => {} };
  const state = () => A.get('lore') || { type: 'lore', found: {} };
  const found = id => !!state().found[id];
  const foundIds = () => Object.keys(state().found).filter(id => byId.has(id));
  function remember(id) { const s = state(); if (s.found[id]) return false; A.set('lore', { ...s, type: 'lore', found: { ...s.found, [id]: Date.now() } }); return true; }
  // the story's language: the reader's choice (kept with their progress), else the browser's language
  let langPick = null;
  const lang = () => { const l = langPick || state().lang; return l === 'ru' || l === 'en' ? l : (/^ru\b/i.test(navigator.language || '') ? 'ru' : 'en'); };
  const tr = () => UI[lang()];
  function setLang(l) { if (l !== 'ru' && l !== 'en' || l === lang()) return; stopVoice(); langPick = l; const s = state(); A.set('lore', { ...s, type: 'lore', found: s.found || {}, lang: l }); rerender(); A.onChange(); }
  const ru = () => lang() === 'ru';
  const fT = f => ru() ? RU[f.id].title : f.title, fText = f => ru() ? RU[f.id].text : f.text, fKind = f => ru() ? RU_KIND[f.kind] || f.kind : f.kind;
  const fPlace = f => ru() ? RU[f.id].place : f.place, fFuture = f => ru() ? RU[f.id].future : f.future;
  const cN = c => ru() ? RU_CH[c.id][0] : c.n, cT = c => ru() ? RU_CH[c.id][1] : c.title, cA = c => ru() ? RU_CH[c.id][2] : c.area;
  const langHTML = cls => `<span class="lore-lang ${cls || ''}" role="group" aria-label="${tr().lang}">${['en', 'ru'].map(l => `<button type="button" data-lang="${l}" aria-pressed="${lang() === l}">${l.toUpperCase()}</button>`).join('')}</span>`;
  let curPage = null;
  function rerender() { if (pageEl && curPage) showPage(curPage.f, curPage.isNew, true); if (chronEl && chronEl._render) chronEl._render(); const m = document.getElementById('loreMini'); if (m) m.innerHTML = miniHTML(); }
  // ---------- the seven keys, the seals and what they open ----------
  // a key appears beside one page once that page is read; seals break when keys are set into the Codex
  const KEYS = [
    { id: 'k-hall', frag: 'p2', room: 'hall', en: 'Key of the First Book', ru: 'Ключ Первой книги' },
    { id: 'k-lit', frag: 'p3', room: 'literature', en: 'Key of Stories', ru: 'Ключ Историй' },
    { id: 'k-hist', frag: 'k1', room: 'history', en: 'Key of Chronicles', ru: 'Ключ Хроник' },
    { id: 'k-sci', frag: 'k2', room: 'science', en: 'Key of Discoveries', ru: 'Ключ Открытий' },
    { id: 'k-phil', frag: 'k3', room: 'philosophy', en: 'Key of Silence', ru: 'Ключ Молчания' },
    { id: 'k-mem', frag: 'v1', room: 'personal', en: 'Key of Memory', ru: 'Ключ Памяти' },
    { id: 'k-forb', frag: 'f4', room: 'forbidden', en: 'Key of the Forbidden', ru: 'Ключ Запретного' }
  ];
  const VAULT_KEYS = 3; // keys needed to open the Hidden Vault
  const keyById = new Map(KEYS.map(k => [k.id, k]));
  const keyIds = () => Object.keys(state().keys || {}).filter(id => keyById.has(id));
  const sealsBroken = () => Math.min(7, Math.max(0, state().seals | 0));
  const doorOpen = where => where === 'vault' ? keyIds().length >= VAULT_KEYS : where === 'archive' ? sealsBroken() >= 7 : true;
  const kName = k => ru() ? k.ru : k.en;
  function save(patch) { const s = state(); A.set('lore', { ...s, type: 'lore', found: s.found || {}, ...patch }); }

  // ---------- achievements: worked out from progress, so nothing extra is stored ----------
  const ACH = [
    ...CHAPTERS.map(c => ({ id: 'ch-' + c.id, icon: '❦', test: s => FRAGMENTS.filter(f => f.ch === c.id).every(f => s.found[f.id]),
      en: () => ['Chapter read', c.n + ' · ' + c.title], ru: () => ['Глава прочитана', RU_CH[c.id][0] + ' · ' + RU_CH[c.id][1]] })),
    { id: 'vault', icon: '⚿', test: s => Object.keys(s.keys || {}).length >= VAULT_KEYS, en: () => ['The Hidden Vault', 'Found three keys and opened the vault'], ru: () => ['Тайное хранилище', 'Найдены три ключа, хранилище открыто'] },
    { id: 'keys7', icon: '⚷', test: s => KEYS.every(k => (s.keys || {})[k.id]), en: () => ['Seven Keys', 'Every key the Keepers left behind'], ru: () => ['Семь ключей', 'Все ключи, оставленные Хранителями'] },
    { id: 'seals7', icon: '✺', test: s => (s.seals | 0) >= 7, en: () => ['The Last Seal', 'Opened the Sealed Codex'], ru: () => ['Последняя печать', 'Запечатанный Кодекс открыт'] },
    { id: 'all', icon: '✦', test: s => FRAGMENTS.every(f => s.found[f.id]), en: () => ['The Whole Story', 'All 19 fragments found'], ru: () => ['Вся история', 'Найдены все 19 фрагментов'] }
  ];
  const earned = () => { const s = state(); s.found = s.found || {}; return new Set(ACH.filter(a => a.test(s)).map(a => a.id)); };
  const achText = a => ru() ? a.ru() : a.en();
  // run a change, then announce any achievement it completed
  function withAch(fn) { const before = earned(); const r = fn(); const after = earned(); ACH.filter(a => after.has(a.id) && !before.has(a.id)).forEach((a, i) => setTimeout(() => toast(a.icon, tr().achNew, achText(a)[0]), 900 + i * 2600)); return r; }

  // ---------- a trophy card to share: drawn in the browser, shared with the system sheet or saved as a picture ----------
  function stats() { const s = state(); s.found = s.found || {}; return { found: foundIds().length, total: FRAGMENTS.length, keys: keyIds().length, seals: sealsBroken(), ach: earned().size, achTotal: ACH.length, done: sealsBroken() >= 7 && !!s.found.u4 }; }
  async function cardBlob() {
    try { await document.fonts.load('600 60px Cinzel'); await document.fonts.load('40px "EB Garamond"'); } catch (e) {}
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), st = stats(), L = tr();
    const bg = g.createRadialGradient(W / 2, H * .42, 40, W / 2, H * .5, H * .75); bg.addColorStop(0, '#3a2a14'); bg.addColorStop(.55, '#17110a'); bg.addColorStop(1, '#0a0705'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) { const x = Math.random() * W, y = Math.random() * H, r = Math.random() * 2.2; g.fillStyle = `rgba(255,214,150,${Math.random() * .35})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(212,168,87,.75)'; g.lineWidth = 3; g.strokeRect(46, 46, W - 92, H - 92); g.strokeStyle = 'rgba(212,168,87,.35)'; g.lineWidth = 1.5; g.strokeRect(64, 64, W - 128, H - 128);
    // an emblem: seven seals around an open book
    const cx = W / 2, cy = 400; const halo = g.createRadialGradient(cx, cy, 10, cx, cy, 230); halo.addColorStop(0, 'rgba(255,200,120,.45)'); halo.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = halo; g.beginPath(); g.arc(cx, cy, 230, 0, 7); g.fill();
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * 165, y = cy + Math.sin(a) * 165, broken = k < st.seals;
      g.beginPath(); g.arc(x, y, 26, 0, 7); g.fillStyle = broken ? 'rgba(236,212,155,.95)' : 'rgba(40,30,20,.9)'; g.fill(); g.strokeStyle = '#d4a857'; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = broken ? '#3a2610' : '#d4a857'; g.font = '600 20px Cinzel, Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][k], x, y + 1); }
    g.save(); g.translate(cx, cy + 10); g.fillStyle = '#efe1bf'; g.strokeStyle = '#8a5f1c'; g.lineWidth = 3;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -50); g.quadraticCurveTo(s * 50, -70, s * 100, -55); g.lineTo(s * 100, 55); g.quadraticCurveTo(s * 50, 40, 0, 60); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(138,95,28,.5)'; g.lineWidth = 2; for (let l = 0; l < 5; l++) { g.beginPath(); g.moveTo(s * 18, -30 + l * 18); g.lineTo(s * 82, -38 + l * 18); g.stroke(); } g.strokeStyle = '#8a5f1c'; g.lineWidth = 3; }
    g.restore();
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#d4a857'; g.font = '600 30px Cinzel, Georgia'; g.fillText('INFINITE LIBRARY', cx, 140);
    const title = st.done ? L.cardDone : L.cardTitle; g.fillStyle = '#f4e4bc'; g.font = '600 62px Cinzel, Georgia';
    wrap(g, title, cx, 730, W - 200, 74);
    g.fillStyle = '#cdbfa6'; g.font = 'italic 38px "EB Garamond", Georgia'; g.fillText(L.cardSub, cx, 905);
    const rows = [[st.found + ' / ' + st.total, L.cardFrag], [st.keys + ' / 7', L.cardKeys], [st.ach + ' / ' + st.achTotal, L.cardAch]];
    rows.forEach(([n, l], i) => { const x = 250 + i * 290; g.fillStyle = '#ecd49b'; g.font = '600 58px Cinzel, Georgia'; g.fillText(n, x, 1060); g.fillStyle = '#a8987e'; g.font = '28px "EB Garamond", Georgia'; g.fillText(l, x, 1105); });
    g.strokeStyle = 'rgba(212,168,87,.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(240, 1180); g.lineTo(W - 240, 1180); g.stroke();
    g.fillStyle = '#d4a857'; g.font = '30px "EB Garamond", Georgia'; g.fillText(location.host, cx, 1235);
    return new Promise(r => c.toBlob(r, 'image/png'));
  }
  function wrap(g, text, x, y, max, lh) { const words = text.split(' '), lines = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t; } lines.push(cur);
    const y0 = y - (lines.length - 1) * lh / 2; lines.forEach((l, i) => g.fillText(l, x, y0 + i * lh)); }
  async function shareCard() {
    const blob = await cardBlob(); if (!blob) return; const file = new File([blob], 'Infinite Library.png', { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Infinite Library', text: stats().done ? tr().cardDone : tr().cardTitle }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Infinite Library.png'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  // ---------- a small banner for keys and achievements ----------
  let toastBox = null;
  function toast(icon, kicker, text) {
    style(); if (!toastBox) { toastBox = document.createElement('div'); toastBox.className = 'lore-toasts'; toastBox.setAttribute('aria-live', 'polite'); document.body.appendChild(toastBox); }
    const el = document.createElement('div'); el.className = 'lore-toast'; el.innerHTML = `<span class="ti" aria-hidden="true">${icon}</span><span><small>${esc(kicker)}</small><b>${esc(text)}</b></span>`;
    toastBox.appendChild(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on'))); A.sfx('chime');
    setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 500); }, 4200);
  }

  // ---------- reading a page aloud (the browser's own voices; nothing is sent anywhere) ----------
  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  let speaking = false;
  function stopVoice() { if (canSpeak && (speaking || speechSynthesis.speaking)) speechSynthesis.cancel(); speaking = false; const b = pageEl && pageEl.querySelector('[data-l=voice]'); if (b) b.setAttribute('aria-pressed', 'false'), b.lastChild.textContent = tr().listen; }
  function speak(f) {
    if (!canSpeak) return; if (speaking) return stopVoice();
    const code = ru() ? 'ru' : 'en', vs = speechSynthesis.getVoices(), v = vs.find(x => x.lang.toLowerCase().startsWith(code) && /natural|neural|premium|enhanced/i.test(x.name)) || vs.find(x => x.lang.toLowerCase().startsWith(code));
    const u = new SpeechSynthesisUtterance(fT(f) + '. ' + fText(f).join(' ')); u.lang = ru() ? 'ru-RU' : 'en-GB'; if (v) u.voice = v; u.rate = .92; u.pitch = .95;
    u.onend = u.onerror = () => { speaking = false; const b = pageEl && pageEl.querySelector('[data-l=voice]'); if (b) b.setAttribute('aria-pressed', 'false'), b.lastChild.textContent = tr().listen; };
    speechSynthesis.cancel(); speechSynthesis.speak(u); speaking = true;
    const b = pageEl && pageEl.querySelector('[data-l=voice]'); if (b) b.setAttribute('aria-pressed', 'true'), b.lastChild.textContent = tr().stop;
  }

  // ---------- styles ----------
  const css = `
.lore-scrim{position:fixed;inset:0;z-index:130;display:grid;place-items:center;padding:20px;background:radial-gradient(ellipse at 50% 45%,rgba(30,20,10,.55),rgba(6,4,3,.86));opacity:0;transition:opacity .35s}
.lore-scrim.on{opacity:1}
.lore-page{position:relative;width:min(520px,100%);max-height:calc(100dvh - 40px);overflow:auto;padding:34px 34px 24px;border-radius:6px;color:#2a1d10;
  background:radial-gradient(ellipse at 30% 20%,rgba(255,250,235,.55),transparent 60%),radial-gradient(ellipse at 80% 90%,rgba(120,80,30,.18),transparent 55%),linear-gradient(160deg,#efe1bf,#e3cfa2 55%,#d8c08c);
  box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 1px rgba(120,84,30,.35),inset 0 0 60px rgba(120,80,30,.22),0 0 90px rgba(212,168,87,.16);
  transform-origin:50% 0;transform:perspective(1200px) rotateX(-62deg) translateY(30px) scale(.94);opacity:0;transition:transform .9s cubic-bezier(.2,.8,.2,1),opacity .6s}
.lore-scrim.on .lore-page{transform:none;opacity:1}
.lore-page::before{content:"";position:absolute;inset:10px;border:1px solid rgba(140,98,36,.45);border-radius:3px;pointer-events:none}
.lore-page .lk{font:600 11.5px var(--disp,Georgia);letter-spacing:.18em;color:#8a5f1c;text-transform:uppercase;margin:0}
.lore-page h2{font:600 26px/1.15 var(--disp,Georgia);color:#3a2610;margin:10px 0 4px}
.lore-page .lkind{font:italic 15px var(--serif,Georgia);color:#7a5a2e;margin:0 0 16px}
.lore-page .ltext p{font:19px/1.55 var(--serif,Georgia);margin:0 0 10px;color:#2a1d10}
.lore-page .ltext p:first-child::first-letter{font:600 44px/0.9 var(--disp,Georgia);float:left;margin:4px 8px 0 0;color:#8a5f1c}
.lore-page .lfoot{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-top:18px;padding-top:12px;border-top:1px solid rgba(140,98,36,.35);font:14px var(--serif,Georgia);color:#6a4c22}
.lore-page .lnew{display:inline-block;margin:0 0 10px;font:600 11px var(--disp,Georgia);letter-spacing:.16em;color:#fff6dc;background:#8a5f1c;padding:5px 9px;border-radius:999px}
.lore-btns{display:flex;gap:8px;flex-wrap:wrap}
.lore-btns button{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid rgba(120,84,30,.45);background:rgba(255,248,230,.5);color:#3a2610;font:15px var(--sans,system-ui);cursor:pointer}
.lore-btns button.pri{background:#3a2610;color:#f4e4bc;border-color:#3a2610}
.lore-btns button:focus-visible{outline:2px solid #8a5f1c;outline-offset:2px}
.lore-note{font:13px var(--sans,system-ui);color:#7a5a2e;margin:12px 0 0}
.lore-spark{position:fixed;inset:0;z-index:131;pointer-events:none}
.lore-chron{position:fixed;inset:0;z-index:129;display:grid;place-items:center;padding:16px;background:rgba(6,4,3,.78);opacity:0;transition:opacity .3s}
.lore-chron.on{opacity:1}
.lore-chron .lc{width:min(760px,100%);max-height:calc(100dvh - 32px);overflow:auto;background:#17120d;color:#efe6d4;border:1px solid rgba(212,168,87,.25);border-radius:16px;box-shadow:0 30px 80px rgba(0,0,0,.6)}
.lc-head{position:sticky;top:0;background:linear-gradient(#17120d 85%,rgba(23,18,13,0));padding:22px 24px 10px;z-index:1}
.lc-row{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
.lc-head h2{font:600 24px var(--disp,Georgia);color:#ecd49b;margin:0}
.lc-head p{margin:4px 0 0;color:#a8987e;font:15px var(--serif,Georgia)}
.lc-x{width:44px;height:44px;border-radius:10px;border:1px solid rgba(212,168,87,.25);background:none;color:#cdbfa6;font-size:20px;cursor:pointer;flex:none}
.lc-body{padding:0 24px 24px}
.lc-bar{height:6px;border-radius:6px;background:rgba(212,168,87,.15);overflow:hidden;margin:6px 0 4px}.lc-bar i{display:block;height:100%;background:linear-gradient(90deg,#b8893c,#ecd49b);border-radius:6px}
.lc-ch{margin-top:20px}
.lc-ch h3{font:600 15px var(--disp,Georgia);letter-spacing:.08em;color:#d4a857;margin:0;display:flex;justify-content:space-between;gap:10px;align-items:baseline}
.lc-ch h3 small{font:13px var(--sans,system-ui);letter-spacing:0;color:#a8987e}
.lc-ch .lc-area{font:italic 14px var(--serif,Georgia);color:#8f8170;margin:2px 0 8px}
.lc-list{display:grid;gap:8px}
.lc-it{display:flex;gap:12px;align-items:center;width:100%;text-align:left;padding:10px 12px;border-radius:10px;border:1px solid rgba(212,168,87,.16);background:rgba(255,240,210,.03);color:inherit;font:inherit;min-height:56px}
button.lc-it{cursor:pointer}button.lc-it:hover{border-color:rgba(212,168,87,.5)}
.lc-it .num{flex:none;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font:600 12px var(--disp,Georgia);border:1px solid rgba(212,168,87,.45);color:#ecd49b}
.lc-it b{display:block;font:600 17px var(--serif,Georgia);color:#efe6d4}
.lc-it small{display:block;font:13px var(--sans,system-ui);color:#a8987e;margin-top:2px}
.lc-it.locked{opacity:.62}.lc-it.locked .num{border-style:dashed;color:#8f8170}.lc-it.locked b{color:#a8987e;font-style:italic;font-weight:400}
.lc-guest{margin:6px 0 0;padding:10px 12px;border-radius:10px;border:1px dashed rgba(212,168,87,.3);color:#cdbfa6;font:14px var(--sans,system-ui)}
.lc-guest button{background:none;border:0;color:#ecd49b;text-decoration:underline;cursor:pointer;font:inherit;padding:0}
.lore-mini{display:flex;gap:14px;align-items:center;padding:14px 16px;border-radius:14px;border:1px solid var(--line,rgba(212,168,87,.2));background:var(--panel,#17120d);margin:6px 0 18px;cursor:pointer;width:100%;text-align:left;color:inherit;font:inherit}
.lore-mini:hover{border-color:var(--gold,#d4a857)}
.lore-mini b{font:600 17px var(--disp,Georgia)}.lore-mini small{display:block;color:var(--muted,#a8987e);font-size:13px;margin-top:2px}
.lore-mini .lc-bar{flex:0 0 22%;min-width:60px;margin:0}
.lore-lang{display:inline-flex;border:1px solid rgba(212,168,87,.35);border-radius:999px;overflow:hidden;flex:none}
.lore-lang button{min-width:44px;min-height:36px;padding:0 10px;border:0;background:none;color:#cdbfa6;font:600 12px var(--sans,system-ui);letter-spacing:.08em;cursor:pointer}
.lore-lang button[aria-pressed=true]{background:#d4a857;color:#1a130b}
.lore-lang.paper{border-color:rgba(120,84,30,.45)}.lore-lang.paper button{color:#6a4c22}.lore-lang.paper button[aria-pressed=true]{background:#3a2610;color:#f4e4bc}
.lore-page .ltop{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.lc-tools{display:flex;gap:8px;align-items:center;flex:none}
.lore-toasts{position:fixed;top:calc(70px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:140;display:grid;gap:8px;pointer-events:none;width:min(420px,calc(100vw - 24px))}
.lore-toast{display:flex;gap:12px;align-items:center;padding:12px 16px;border-radius:14px;background:rgba(23,18,13,.94);border:1px solid rgba(212,168,87,.45);box-shadow:0 14px 40px rgba(0,0,0,.5),0 0 30px rgba(212,168,87,.15);color:#efe6d4;opacity:0;transform:translateY(-10px);transition:opacity .4s,transform .4s}
.lore-toast.on{opacity:1;transform:none}.lore-toast .ti{font-size:24px;color:#ecd49b;flex:none;width:32px;text-align:center}.lore-toast small{display:block;font:600 11px var(--disp,Georgia);letter-spacing:.16em;text-transform:uppercase;color:#d4a857}.lore-toast b{font:600 17px var(--serif,Georgia)}
.lc-sec{margin-top:18px}.lc-sec h3{font:600 15px var(--disp,Georgia);letter-spacing:.08em;color:#d4a857;margin:0 0 4px;display:flex;justify-content:space-between;gap:10px;align-items:baseline}.lc-sec h3 small{font:13px var(--sans,system-ui);letter-spacing:0;color:#a8987e}
.lc-sec>p{margin:0 0 8px;font:14px var(--sans,system-ui);color:#a8987e}
.lc-keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.lc-key{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;border:1px solid rgba(212,168,87,.16);min-height:52px}
.lc-key i{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:16px;border:1px solid rgba(212,168,87,.45);color:#ecd49b}
.lc-key b{display:block;font:600 14px var(--serif,Georgia);color:#efe6d4}.lc-key small{display:block;font:12px var(--sans,system-ui);color:#a8987e}
.lc-key.no{opacity:.55}.lc-key.no i{border-style:dashed;color:#8f8170}.lc-key.set i{background:rgba(212,168,87,.25)}
.lc-ach{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.lc-ach div{padding:10px;border-radius:10px;border:1px solid rgba(212,168,87,.35);background:rgba(212,168,87,.07)}.lc-ach div.no{opacity:.45;border-style:dashed;background:none}
.lc-ach span{font-size:18px;color:#ecd49b}.lc-ach b{display:block;font:600 14px var(--serif,Georgia);color:#efe6d4;margin-top:2px}.lc-ach small{display:block;font:12px var(--sans,system-ui);color:#a8987e}
.lore-btns button[data-l=voice]{display:inline-flex;align-items:center;gap:6px}.lore-btns button[aria-pressed=true]{background:#8a5f1c;color:#fff6dc;border-color:#8a5f1c}
@media (prefers-reduced-motion:reduce){.lore-toast{transition:opacity .2s}.lore-scrim,.lore-page,.lore-chron{transition:opacity .2s!important}.lore-page{transform:none!important}}
@media(max-width:560px){.lore-page{padding:26px 22px 18px}.lore-page h2{font-size:22px}.lore-page .ltext p{font-size:18px}.lc-head,.lc-body{padding-left:16px;padding-right:16px}}`;
  let styled = false;
  function style() { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }

  // ---------- golden motes when a page is found (a short canvas burst, skipped for reduced motion) ----------
  function sparkle() {
    if (reduced.matches) return;
    const c = document.createElement('canvas'); c.className = 'lore-spark'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
    const g = c.getContext('2d'), n = Math.min(70, Math.round(innerWidth / 14)), P = [];
    for (let i = 0; i < n; i++) P.push({ x: innerWidth / 2 + (Math.random() - .5) * Math.min(520, innerWidth * .8), y: innerHeight * (.45 + Math.random() * .3), vx: (Math.random() - .5) * 18, vy: -(14 + Math.random() * 40), r: .8 + Math.random() * 1.8, l: 1, d: .35 + Math.random() * .4 });
    let last = performance.now();
    const step = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; g.clearRect(0, 0, c.width, c.height); let alive = 0;
      for (const p of P) { if (p.l <= 0) continue; alive++; p.l -= dt * p.d; p.x += p.vx * dt; p.y += p.vy * dt; const a = Math.max(0, p.l);
        const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5); gr.addColorStop(0, `rgba(255,226,160,${a})`); gr.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r * 5, 0, 7); g.fill(); }
      if (alive) requestAnimationFrame(step); else c.remove(); };
    requestAnimationFrame(step);
  }

  // ---------- the unfolding page ----------
  let pageEl = null, lastFocus = null;
  function closePage() { if (!pageEl) return; stopVoice(); const el = pageEl; pageEl = null; curPage = null; el.classList.remove('on'); setTimeout(() => el.remove(), 350); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function showPage(f, isNew, swap) {
    const keepFocus = swap ? lastFocus : null;
    style(); if (swap && pageEl) { pageEl.remove(); pageEl = null; } else closePage(); lastFocus = keepFocus || document.activeElement; curPage = { f, isNew };
    const L = tr();
    const c = chapterOf(f), at = state().found[f.id];
    const el = document.createElement('div'); el.className = 'lore-scrim'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'loreT');
    el.lang = lang();
    el.innerHTML = `<article class="lore-page"><div class="ltop"><span>${isNew ? `<span class="lnew">${L.newd}</span>` : ''}</span>${langHTML('paper')}</div>
      <p class="lk">${L.frag} ${String(f.n).padStart(2, '0')} · ${esc(cN(c))} — ${esc(cT(c))}</p>
      <h2 id="loreT">${esc(fT(f))}</h2><p class="lkind">${esc(fKind(f))}</p>
      <div class="ltext">${fText(f).map(p => `<p>${esc(p)}</p>`).join('')}</div>
      <div class="lfoot"><span>${L.found} ${esc(fPlace(f))}${at ? ' · ' + new Date(at).toLocaleDateString(ru() ? 'ru-RU' : undefined) : ''}</span>
        <div class="lore-btns">${canSpeak ? `<button type="button" data-l="voice" aria-pressed="false"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg><span>${L.listen}</span></button>` : ''}<button type="button" data-l="chron">${L.chron}</button><button type="button" class="pri" data-l="close">${L.close}</button></div></div>
      ${A.mode() !== 'db' && isNew ? `<p class="lore-note">${A.mode() === 'pending' ? L.connecting : L.guestPage}</p>` : ''}
    </article>`;
    el.addEventListener('click', e => { const g = e.target.closest('[data-lang]'); if (g) { setLang(g.dataset.lang); const nb = pageEl && pageEl.querySelector(`[data-lang=${g.dataset.lang}]`); nb && nb.focus({ preventScroll: true }); return; }
      const b = e.target.closest('[data-l]'); if (b && b.dataset.l === 'voice') return speak(f); if (e.target === el || (b && b.dataset.l === 'close')) closePage(); else if (b && b.dataset.l === 'chron') { closePage(); openChronicles(); } });
    el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); closePage(); } if (e.key === 'Tab') { const fs = [...el.querySelectorAll('button')]; const i = fs.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); fs[fs.length - 1].focus(); } else if (!e.shiftKey && i === fs.length - 1) { e.preventDefault(); fs[0].focus(); } } });
    ['keydown', 'keyup'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation()));
    ['pointerdown', 'wheel', 'touchstart'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    document.body.appendChild(el); pageEl = el;
    if (swap) { el.classList.add('on'); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    setTimeout(() => { const b = el.querySelector('[data-l=close]'); b && b.focus({ preventScroll: true }); }, 60);
    A.sfx('page'); if (isNew) sparkle();
  }

  // ---------- Library Chronicles ----------
  function chroniclesHTML(compact) {
    const ids = new Set(foundIds()), total = FRAGMENTS.length, n = ids.size, L = tr();
    const head = `<p>${L.count(n, total)}</p><div class="lc-bar" aria-hidden="true"><i style="width:${(n / total * 100).toFixed(1)}%"></i></div>`;
    const guest = A.mode() === 'db' ? '' : `<p class="lc-guest">${A.mode() === 'pending' ? L.connecting : `${L.guest} ${A.signIn ? `<button type="button" data-l="signin">${L.signin}</button>${L.keep}` : L.keepAll}`}</p>`;
    const chapters = CHAPTERS.map(c => { const fs = FRAGMENTS.filter(f => f.ch === c.id), k = fs.filter(f => ids.has(f.id)).length;
      return `<section class="lc-ch"><h3>${esc(cN(c))} · ${esc(cT(c))} <small>${k} / ${fs.length}</small></h3><p class="lc-area">${esc(cA(c))}</p><div class="lc-list">${fs.map(f => ids.has(f.id)
        ? `<button type="button" class="lc-it" data-read="${f.id}"><span class="num">${f.n}</span><span><b>${esc(fT(f))}</b><small>${esc(fKind(f))} · ${esc(fPlace(f))}</small></span></button>`
        : `<div class="lc-it locked"><span class="num">${f.n}</span><span><b>${f.future && !doorOpen(f.where) ? L.waits : L.undisc}</b><small>${f.future && !doorOpen(f.where) ? esc(fFuture(f)) + L.notOpen : L.somewhere(esc(areaOf(f)))}</small></span></div>`).join('')}</div></section>`; }).join('');
    const kids = new Set(keyIds()), sb = sealsBroken(), seen = new Set(foundIds()), st = state(), ea = earned();
    const keys = `<section class="lc-sec"><h3>${L.keysH} <small>${L.keyOf(kids.size)}</small></h3><p>${L.sealsLine(sb, Math.max(0, kids.size - sb))} · ${L.vaultHint(kids.size)}</p><div class="lc-keys">${KEYS.map((k, i) => { const has = kids.has(k.id), set = has && i < sb;
      return `<div class="lc-key ${has ? (set ? 'set' : '') : 'no'}"><i aria-hidden="true">${has ? '⚷' : '?'}</i><span><b>${has ? esc(kName(k)) : '· · ·'}</b><small>${has ? (set ? L.keySet : L.keyHeld) : seen.has(k.frag) ? L.keyWait : L.keyLocked}</small></span></div>`; }).join('')}</div></section>`;
    const achs = `<section class="lc-sec"><h3>${L.achs} <small>${ea.size} / ${ACH.length}</small></h3><div class="lc-ach">${ACH.map(a => { const [t1, t2] = achText(a), on = ea.has(a.id);
      return `<div class="${on ? '' : 'no'}"><span aria-hidden="true">${a.icon}</span><b>${esc(t1)}</b><small>${esc(t2)}</small></div>`; }).join('')}</div></section>`;
    return { head, guest, chapters: keys + achs + chapters, n, total };
  }
  const areaOf = f => { const a = tr().areas; return a[f.where] || a.other; };
  let chronEl = null;
  function openChronicles() {
    style(); closeChronicles(true); lastFocus = document.activeElement;
    const el = document.createElement('div'); el.className = 'lore-chron'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'lcT');
    const render = () => { const h = chroniclesHTML(), L = tr(), sc = el.querySelector('.lc'), top = sc ? sc.scrollTop : 0; el.lang = lang();
      el.innerHTML = `<div class="lc"><header class="lc-head"><div class="lc-row"><h2 id="lcT">${L.chron}</h2><div class="lc-tools"><button type="button" class="lc-x lc-share" data-l="share" aria-label="${L.share}" title="${L.share}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg></button>${langHTML()}<button type="button" class="lc-x" data-l="x" aria-label="${L.closeChron}">✕</button></div></div>${h.head}${h.guest}</header><div class="lc-body">${h.chapters}</div></div>`;
      el.querySelector('.lc').scrollTop = top; };
    render(); el._render = render;
    el.addEventListener('click', e => { const g = e.target.closest('[data-lang]'); if (g) { setLang(g.dataset.lang); const nb = chronEl && chronEl.querySelector(`[data-lang=${g.dataset.lang}]`); nb && nb.focus({ preventScroll: true }); return; }
      const b = e.target.closest('[data-read],[data-l]'); if (e.target === el || (b && b.dataset.l === 'x')) return closeChronicles(); if (!b) return;
      if (b.dataset.read) showPage(byId.get(b.dataset.read), false); if (b.dataset.l === 'signin' && A.signIn) { closeChronicles(); A.signIn(); } if (b.dataset.l === 'share') shareCard(); });
    el.addEventListener('keydown', e => { if (e.key === 'Escape' && !pageEl) { e.preventDefault(); closeChronicles(); } });
    ['keydown', 'keyup'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation()));
    ['pointerdown', 'wheel', 'touchstart'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    document.body.appendChild(el); chronEl = el; requestAnimationFrame(() => el.classList.add('on'));
    setTimeout(() => { const x = el.querySelector('[data-l=x]'); x && x.focus({ preventScroll: true }); }, 50);
  }
  function closeChronicles(instant) { if (!chronEl) return; const el = chronEl; chronEl = null; if (instant) return el.remove(); el.classList.remove('on'); setTimeout(() => el.remove(), 300); }

  // a compact card for My Library that opens the Chronicles
  function miniHTML() { style(); const ids = foundIds(), n = ids.length, t = FRAGMENTS.length;
    return `<button type="button" class="lore-mini" data-lore-open><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:var(--gold,#d4a857);flex:none"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/><path d="M10 8h5"/></svg><span style="flex:1 1 auto;min-width:0" lang="${lang()}"><b>${tr().chron}</b><small>${n ? tr().mini(n, t) : tr().mini0}${keyIds().length ? ' · ' + tr().keyOf(keyIds().length) : ''}</small></span><span class="lc-bar" aria-hidden="true"><i style="width:${(n / t * 100).toFixed(1)}%"></i></span></button>`; }
  document.addEventListener('click', e => { if (e.target.closest('[data-lore-open]')) openChronicles(); });

  // ---------- public ----------
  window.Lore = {
    CHAPTERS, FRAGMENTS,
    init(bridge) { A = { ...A, ...bridge }; },
    found, foundIds,
    get lang() { return lang(); }, setLang,
    KEYS, VAULT_KEYS, keys: keyIds, hasKey: id => !!(state().keys || {})[id], seals: sealsBroken, doorOpen, keyName: id => keyById.has(id) ? kName(keyById.get(id)) : '',
    // a key picked up in the world: saved, announced, and the Chronicles move on
    takeKey(id) { const k = keyById.get(id); if (!k || (state().keys || {})[id]) return false;
      withAch(() => save({ keys: { ...(state().keys || {}), [id]: Date.now() } })); toast('⚷', tr().keyFound, kName(k) + ' · ' + tr().keyOf(keyIds().length)); A.onChange(); rerender(); return true; },
    // set one carried key into the Codex: one more seal breaks
    breakSeal() { const n = sealsBroken(); if (n >= 7 || keyIds().length <= n) return n; withAch(() => save({ seals: n + 1 })); A.onChange(); rerender(); return n + 1; },
    toast, stats, shareCard, cardBlob,
    // words for things in the world (the Ask prompt and object labels follow the story's language)
    t(key, sub) { const L = tr(); return sub ? (L[key] || {})[sub] : L[key]; },
    // a fragment met in the world: saved the first time, then always readable again
    discover(id) { const f = byId.get(id); if (!f) return false; const isNew = withAch(() => remember(id)); showPage(f, isNew); A.onChange(); if (chronEl && chronEl._render) chronEl._render(); return isNew; },
    read(id) { const f = byId.get(id); if (f && found(id)) showPage(f, false); },
    open: openChronicles, close() { closePage(); closeChronicles(); }, miniHTML,
    get reading() { return !!(pageEl || chronEl); },
    refresh() { if (chronEl && chronEl._render) chronEl._render(); }
  };
})();
