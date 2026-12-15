'use strict';
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const selected = params.get('lang') || navigator.language.slice(0,2);
$('lang').value = ['uz','ru','en'].includes(selected) ? selected : 'uz';
const t = (uz,ru,en) => ({uz,ru,en})[$('lang').value];
const edition = params.get('book');
if (/^[1-9]\d{0,6}$/.test(edition)) $('subject').value = 'Infinite Library · #' + edition;
let removed;
try { removed = sessionStorage.getItem('il_deleted'); sessionStorage.removeItem('il_deleted'); } catch {}
function text(id,...strings) { $(id).textContent = t(...strings); }
function draw() {
  document.documentElement.lang = $('lang').value;
  text('country','O‘zbekiston','Узбекистан','Uzbekistan');
  text('heading','Foydalanish shartlari','Условия использования','Terms of use');
  text('jump','Murojaat','Подать обращение','Report an issue');
  text('creditJump','Manbalar','Источники','Credits');
  text('privacy','Hisob va maxfiylik','Аккаунт и конфиденциальность','Account and privacy');
  $('terms').replaceChildren();
  function paragraph(title,body) {
    const h = document.createElement('h2'), p = document.createElement('p');
    h.textContent = title; p.textContent = body; $('terms').append(h,p);
  }
  paragraph(t('Kutubxona','Библиотека','Reading'),
    t('Stails tanlangan inglizcha kitoblarni bepul o‘qish imkonini beradi. Yosh belgilari tahririyat bahosidir. Yosh chekloviga rioya qiling. 18+ asarlar faqat voyaga yetganligini tasdiqlagan foydalanuvchilar uchun.',
      'Stails предоставляет бесплатный доступ к подборке книг на английском. Возрастные отметки отражают редакционную оценку. Соблюдайте возрастные ограничения. Издания 18+ доступны только через аккаунт с подтверждением совершеннолетия самим читателем.',
      'Stails offers selected English texts for free. Age labels are editorial assessments. Respect the indicated ages. Editions marked 18+ require an account with a declaration of adulthood.'));
  paragraph(t('Hisob va qaydlar','Аккаунт и заметки','Accounts and notes'),
    t('Hisob ochish uchun 18 yoshga to‘lgan bo‘lishingiz kerak. O‘z emailingizdan foydalaning, parolingizni bermang. Qaydlarga maxfiy yoki boshqa shaxslarning ma’lumotlarini kiritmang. Begona hisobga kirish, cheklovlarni chetlab o‘tish va xizmatga zarar yetkazish taqiqlanadi.',
      'Регистрация доступна с 18 лет. Используйте свою почту и храните пароль в тайне. Не вносите в заметки сведения о здоровье, убеждениях, иные чувствительные данные или данные других людей. Запрещены доступ к чужим аккаунтам, обход ограничений и действия, нарушающие работу сайта.',
      'Registration is for adults aged 18 or over. Use your own email and keep your password private. Keep sensitive information and other people’s personal data out of notes. Do not access other accounts, bypass restrictions or disrupt the service.'));
  paragraph(t('Huquqlar va o‘zgarishlar','Права и изменения','Rights and changes'),
    t('Muallif nomini va asar yaxlitligini hurmat qiling. Tarjimalar, yozuvlar, dizayn va boshqa materiallarga alohida huquqlar tatbiq etilishi mumkin. Tekshiruv vaqtida kitoblar olib tashlanishi mumkin. Qaydlaringizni My Library orqali yuklab oling.',
      'Сохраняйте имя автора и уважайте целостность произведения. Переводы, записи, оформление и другие материалы могут охраняться отдельно. Доступ к книге может быть приостановлен для проверки. Сохраняйте копии заметок через My Library. Условия не ограничивают права, предоставленные законом.',
      'Respect authorship and the integrity of the text. Translations, recordings, design and other materials may have separate rights. Access may be suspended for review. Download copies of your notes from My Library. These terms do not limit statutory rights.'));
  paragraph(t('Shaxsiy ma’lumotlar','Персональные данные','Personal data'),
    t('My Library → Privacy & cookies orqali ma’lumotlarni yuklab olish, rozilikni qaytarish va hisobni o‘chirish mumkin. Ma’lumot olish, tuzatish yoki ishlov berishni to‘xtatish uchun pastdagi manzilga yozing. Vakolatli organ yoki sudga murojaat qilishingiz mumkin.',
      'В My Library → Privacy & cookies можно скачать данные, отозвать согласие и удалить аккаунт. Для запроса сведений об операторе, обработки обращений о доступе, исправлении, ограничении, удалении или отзыве согласия используйте почту ниже. Можно обратиться в уполномоченный орган или суд.',
      'Use My Library → Privacy & cookies to export data, withdraw consent and delete the account. Contact us below to request operator details, access, correction, restriction, deletion or withdrawal. You may contact the competent authority or a court.'));
  text('reportTitle','Murojaat va shikoyatlar','Обращения и жалобы','Requests and reports');
  text('explain','Kitob va bo‘limni, muammoni, zarur bo‘lsa huquqni tasdiqlovchi havolani ko‘rsating. Parol yoki pasport yubormang. Xat pochta dasturida ochiladi. O‘zingiz yuboring.',
    'Укажите книгу и главу, опишите проблему. Для жалобы о правах добавьте ссылку на подтверждение полномочий. Не присылайте пароль или паспорт. Сайт подготовит черновик в почтовом приложении. Отправьте его там самостоятельно.',
    'Identify the book, chapter and issue. Include a link to evidence for rights claims. Never send passwords or passports. A draft opens in your email app. You decide when to send it.');
  text('kindLabel','Mavzu','Тема','Topic');
  const k = Math.max(0,$('kind').selectedIndex);
  const topics = [t('Kitob mazmuni yoki yosh belgisi','Содержание или возрастная отметка','Content or age rating'),t('Mualliflik huquqi','Авторские права','Copyright'),t('Ma’lumotlarni olish yoki tuzatish','Доступ или исправление данных','Access or correction'),t('Ishlovni to‘xtatish','Приостановка обработки','Restrict processing'),t('Rozilikni qaytarish yoki o‘chirish','Отзыв согласия или удаление','Withdrawal or deletion'),t('Boshqa','Другое','Other')];
  $('kind').replaceChildren(...topics.map(label=>new Option(label))); $('kind').selectedIndex=k;
  text('subjectLabel','Kitob yoki so‘rov','Книга или предмет обращения','Title or request');
  text('detailLabel','Tafsilotlar','Подробности','Details');
  text('send','Xat tayyorlash','Подготовить письмо','Prepare email');
  text('copy','Nusxa olish','Скопировать','Copy text');
  text('creditTitle','Manbalar va litsenziyalar','Источники и лицензии','Sources and licences');
  text('sources','Lug‘at ruscha Wiktionary ma’lumotlaridan qisqartirilib moslashtirilgan. Inglizcha kitoblar matn ko‘rinishida berilgan.',
    'Словарь составлен из сокращённых и переформатированных статей русского Викисловаря. Английские книги представлены в текстовом формате. В издании A Tangled Tale опущена реклама издателя.',
    'Dictionary entries are shortened and reformatted from Russian Wiktionary. English editions are text only. The publisher’s advertisement is omitted from A Tangled Tale.');
  if (removed && Number.isFinite(Date.parse(removed))) {
    $('receipt').hidden = false;
    text('receiptTitle','Hisob o‘chirildi','Аккаунт удалён','Account deleted');
    text('deleted','Hisob va kutubxona faol bazadan o‘chirildi. Barcha seanslar tugatildi. Zaxira nusxalari muddati hostingga bog‘liq.',
      'Аккаунт и библиотека удалены из рабочей базы. Все сеансы завершены. Срок хранения резервных копий зависит от провайдера.',
      'Your account and library were removed from active storage. All sessions ended. Provider backup retention may differ.');
    $('timestamp').textContent = 'Stails · ' + removed + ' · formafreelanceuz@gmail.com';
    text('saveReceipt','Xabarni saqlash','Скачать уведомление','Download notice');
  }
  update();
}
function draft() { return [$('kind').value,$('subject').value,$('detail').value].join('\n\n'); }
function update() {
  $('send').href='mailto:formafreelanceuz@gmail.com?subject='+encodeURIComponent('Infinite Library · '+$('kind').value)+'&body='+encodeURIComponent(draft());
  $('status').textContent='';
}
$('request').oninput=update;
$('request').onsubmit=e=>e.preventDefault();
$('lang').onchange=draw;
$('copy').onclick=async()=>{
  try { await navigator.clipboard.writeText(draft());text('status','Nusxa olindi','Скопировано','Copied'); }
  catch { $('status').textContent=draft(); }
};
$('saveReceipt').onclick=()=>{
  const a=document.createElement('a');
  a.download='stails-notice.txt';
  a.href=URL.createObjectURL(new Blob([['receiptTitle','deleted','timestamp'].map(k=>$(k).textContent).join('\n')],{type:'text/plain;charset=utf-8'}));
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
};
draw();
if (location.hash==='#report') $('report').scrollIntoView();
