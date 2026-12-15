// Consent remembers only the choice and expiry, never a reader identifier.
window.ILPrivacy = (() => {
  const $ = id => document.getElementById(id);
  const key = 'il_privacy_v1';
  const deviceKeys = ['il_sound', 'il_ui', 'il_dict_hint', 'il_dict_to'];
  function read() {
    try {
      const choice = JSON.parse(localStorage.getItem(key));
      if (choice?.until > Date.now() && ['device', 'essential'].includes(choice.mode)) return choice.mode;
    } catch {}
    return '';
  }
  function clearDevice() {
    try { for (const k of deviceKeys) localStorage.removeItem(k); } catch {}
  }
  const device = {
    getItem(k) { try { if (read() === 'device') return localStorage.getItem(k); } catch {} return null; },
    setItem(k, value) { try { if (read() === 'device') localStorage.setItem(k, value); } catch {} }
  };
  if (read() !== 'device') clearDevice();
  const dialog = $('privacy');
  const lang = $('privacyLang');
  lang.value = ['ru', 'uz'].includes(navigator.language.slice(0, 2)) ? navigator.language.slice(0, 2) : 'en';
  let storage;
  const t = (en, ru, uz) => ({en, ru, uz})[lang.value];
  function authLabels(create) {
    const signIn = t('Sign in', 'Войти', 'Kirish');
    $('authT').textContent = $('aGo').textContent = create ? t('Create account', 'Создать аккаунт', 'Hisob yaratish') : signIn;
    $('aSwitch').textContent = create ? t('Already registered? Sign in', 'Уже есть аккаунт? Войти', 'Hisobingiz bormi? Kirish') : t('Create account', 'Создать аккаунт', 'Hisob yaratish');
    $('aName').placeholder = t('Nickname (optional)', 'Псевдоним (необязательно)', 'Taxallus (ixtiyoriy)');
    $('aPass').placeholder = t('Password (8+ characters)', 'Пароль (от 8 символов)', 'Parol (kamida 8 belgi)');
    $('authSub').textContent = t('Sync books, notes and settings between your devices.', 'Сохраняйте книги, заметки и настройки на всех устройствах.', 'Kitoblar, qaydlar va sozlamalarni qurilmalaringiz orasida sinxronlang.');
  }
  function registrationNotice() {
    try {
      if (sessionStorage.getItem('il_show_notice') !== '1') return;
      sessionStorage.removeItem('il_show_notice');
    } catch { return; }
    $('accountNotice').hidden = false;
    $('privacy').showModal();
    $('privacy').scrollTop = 0;
  }
  function draw() {
    authLabels($('agree').required);
    dialog.lang = $('cookieBar').lang = lang.value;
    $('cookieDetails').textContent = $('privacyHeading').textContent = t('Privacy & cookies','Данные и cookie','Maxfiylik va cookie');
    $('cookieIntro').textContent = t(
      'Sign-in uses a necessary cookie. May we also remember sound, controls and dictionary hints on this device? No advertising or analytics.',
      'Для входа нужен cookie. Запоминать звук, управление и подсказки словаря на этом устройстве? Рекламы и аналитики нет.',
      'Kirish uchun cookie kerak. Ovoz, boshqaruv va lug‘at sozlamalari shu qurilmada saqlansinmi? Reklama va tahlil yo‘q.');
    const labels = {essential:t('Necessary only','Только необходимые','Faqat zarur'),device:t('Remember settings','Запоминать настройки','Sozlamalarni saqlash')};
    for (const b of document.querySelectorAll('[data-choice]')) {
      b.textContent = labels[b.dataset.choice];
      b.setAttribute('aria-pressed', String(read() === b.dataset.choice));
    }
    $('cookieState').textContent = $('cookieIntro').textContent;
    $('agreement').textContent = t(
      'I am 18 or older and consent to Stails processing my account and library data as described in the privacy notice.',
      'Мне исполнилось 18 лет. Я даю Stails согласие на обработку данных аккаунта и библиотеки согласно политике конфиденциальности.',
      '18 yoshga to‘lganman. Stails hisob va kutubxona ma’lumotlarimni maxfiylik siyosatiga muvofiq qayta ishlashiga roziman.');
    $('transferText').textContent = t(
      'I agree to the transfer and storage of my account and library data with Render in Germany until I delete my account.',
      'Согласен на передачу и хранение данных аккаунта и библиотеки в Германии у Render до удаления аккаунта.',
      'Hisobim va kutubxonam ma’lumotlarini hisob o‘chirilguncha Germaniyadagi Render xizmatiga uzatish va saqlashga roziman.');
    $('accountNotice').textContent = t(
      'Account created. Stails uses Render to store and synchronise your library. Below are your rights and how to exercise them.',
      'Аккаунт создан. Stails использует Render для хранения и синхронизации библиотеки. Ниже указаны ваши права и способы ими воспользоваться.',
      'Hisob yaratildi. Stails kutubxonani saqlash va sinxronlash uchun Render xizmatidan foydalanadi. Huquqlaringiz quyida keltirilgan.');
    $('termsLabel').textContent = t('I accept the', 'Я принимаю', 'Quyidagilarga roziman');
    $('termsLink').textContent = t('Terms of Use', 'условия использования', 'Foydalanish shartlari');
    $('legalLink').textContent = t('Terms, rights and reports', 'Условия, права и жалобы', 'Shartlar, huquqlar va murojaatlar');
    for (const id of ['termsLink','legalLink']) $(id).href = '/legal.html?lang=' + lang.value;
    $('pauseNotice').textContent = t('New accounts are paused while we verify hosting. Guest reading is available.','Регистрация на паузе до проверки размещения данных. Можно читать без входа.','Ma’lumotlar saqlanadigan joy tekshirilmoqda. Ro‘yxatdan o‘tish vaqtincha yopiq. Mehmon sifatida o‘qish mumkin.');
    $('policyText').replaceChildren();
    function section(title, text) {
      const h = document.createElement('h3'), p = document.createElement('p');
      h.textContent = title; p.textContent = text; $('policyText').append(h,p);
    }
    section(t('On this device','На устройстве','Qurilmada'), t(
      'The il_s cookie signs you in for up to 60 days or until sign-out. We remember this choice in localStorage for 180 days. Optional settings are removed when you decline or next visit after expiry. Guest notes and books stay in the tab unless you choose to import them.',
      'Cookie il_s поддерживает вход до 60 дней или до выхода. Выбор хранится в localStorage 180 дней. Дополнительные настройки удаляются при отказе или первом посещении после истечения срока. Гостевые заметки и книги остаются во вкладке, пока вы не выберете перенос.',
      'il_s cookie hisobdan chiqmaguningizcha yoki 60 kungacha amal qiladi. Tanlov localStorage’da 180 kun saqlanadi. Qo‘shimcha sozlamalar rad etilganda yoki muddat tugagach keyingi tashrifda o‘chadi. Mehmon kitoblari va qaydlari ko‘chirishni tanlamaguningizcha shu varaqda qoladi.'));
    section(t('Account and storage','Аккаунт и хранение','Hisob va saqlash'), t(
      'Stails uses email, nickname, password hash, sessions and consent records for sign-in and account management. Your shelf, progress, collections, vocabulary, notes and settings sync until account deletion. Registration is for adults. Avoid sensitive data in notes. We temporarily use IP addresses for rate limiting.',
      'Stails использует почту, псевдоним, хеш пароля, сеансы и сведения о согласии для входа и управления аккаунтом. Полка, прогресс, подборки, словарь, заметки и настройки синхронизируются до удаления аккаунта. Регистрация для взрослых. Не вносите чувствительные данные в заметки. IP временно используется для ограничения частоты запросов.',
      'Stails kirish va hisobni boshqarish uchun email, taxallus, parol xeshi, seans va rozilik yozuvlaridan foydalanadi. Kitoblar, o‘qish tarixi, to‘plamlar, lug‘at, qaydlar va sozlamalar hisob o‘chirilguncha sinxronlanadi. Ro‘yxatdan o‘tish kattalar uchun. Qaydlarga maxfiy ma’lumot kiritmang. IP manzil so‘rovlar sonini cheklash uchun vaqtincha ishlatiladi.'));
    if (storage) {
      const region = {
        frankfurt: t('Render Postgres · Frankfurt, Germany (based on deployment configuration and technical checks).','Render Postgres · Франкфурт, Германия (по конфигурации и технической проверке).','Render Postgres · Frankfurt, Germaniya (sozlamalar va texnik tekshiruv asosida).'),
        oregon: t('Oregon, USA','Орегон, США','Oregon, AQSH'),
        ohio: t('Ohio, USA','Огайо, США','Ogayo, AQSH'),
        virginia: t('Virginia, USA','Виргиния, США','Virjiniya, AQSH'),
        singapore: t('Singapore','Сингапур','Singapur')
      }[storage];
      section(t('Account storage','Хранение аккаунтов','Hisoblar saqlanishi'), region ||
        (storage === 'memory'
          ? t('No persistent account database is connected.', 'Постоянная база аккаунтов не подключена.', 'Doimiy hisoblar bazasi ulanmagan.')
          : t('PostgreSQL is connected. Region pending verification.', 'PostgreSQL подключена. Регион уточняется.', 'PostgreSQL ulangan. Hudud tekshirilmoqda.')));
    }
    section(t('Hosting and other services','Хостинг и внешние службы','Hosting va tashqi xizmatlar'),t(
      'Render hosts the site and database. Cloudflare delivers network traffic. Hosting logs and backup retention depend on the provider. The dictionary uses a local copy. The reading guide works in this browser. No passages are sent to a translation or AI service.',
      'Сайт и базу обслуживает Render. Трафик проходит через Cloudflare. Срок хранения журналов и резервных копий зависит от провайдера. Словарь работает с локальной копией, помощник работает в браузере. Фрагменты книг не отправляются сервисам перевода или ИИ.',
      'Sayt va bazani Render joylashtiradi. Trafik Cloudflare orqali o‘tadi. Jurnal va zaxira nusxalarining saqlanish muddati provayderga bog‘liq. Lug‘at mahalliy nusxadan foydalanadi, yordamchi brauzerda ishlaydi. Matn tashqi tarjima yoki AI xizmatiga yuborilmaydi.'));
    section(t('Your rights','Ваши права','Huquqlaringiz'), t(
      'Open My Library → Privacy & cookies to change your choice, download your data or withdraw consent and delete your account. For access, correction, restriction or withdrawal, contact the operator below. Never email your password.',
      'В разделе My Library → Privacy & cookies можно изменить выбор, скачать данные, отозвать согласие и удалить аккаунт. По вопросам доступа, исправления, ограничения обработки или отзыва согласия напишите оператору. Не отправляйте пароль.',
      'My Library → Privacy & cookies orqali tanlovni o‘zgartiring, ma’lumotlarni yuklab oling yoki rozilikni qaytarib, hisobni o‘chiring. Ma’lumotlarni olish, tuzatish, qayta ishlashni cheklash yoki rozilikni qaytarish uchun operatorga yozing. Parolni yubormang.'));
    section(t('Access and complaints','Доступ и обращения','Kirish va murojaatlar'), t(
      'Ask Stails who can access your data, how it is processed or to suspend processing of inaccurate, unnecessary or unlawfully obtained data. You may contact the competent authority or a court.',
      'У Stails можно узнать, кто имеет доступ к данным и как они обрабатываются, потребовать приостановить обработку неточных, избыточных или незаконно полученных данных. Вы вправе обратиться в уполномоченный орган или суд.',
      'Stails’dan ma’lumotlaringizga kim kirishi va ishlov berish tartibini so‘rashingiz, noto‘g‘ri, ortiqcha yoki noqonuniy olingan ma’lumotlarga ishlov berishni to‘xtatishni talab qilishingiz mumkin. Vakolatli organga yoki sudga murojaat qilishingiz mumkin.'));
    $('country').textContent = t('Uzbekistan','Узбекистан','O‘zbekiston');
    $('exportAccount').textContent = t('Download my data','Скачать мои данные','Ma’lumotlarimni yuklab olish');
    $('deleteTitle').textContent = t('Withdraw consent and delete account','Отозвать согласие и удалить аккаунт','Rozilikni qaytarish va hisobni o‘chirish');
    $('deleteWarning').textContent = t('Permanently removes your account and library from the active database and ends all sessions. Enter your password.','Аккаунт и библиотека будут безвозвратно удалены из рабочей базы. Все сеансы завершатся. Введите пароль.','Hisob va kutubxona asosiy bazadan butunlay o‘chadi. Barcha seanslar tugaydi. Parolni kiriting.');
    $('confirmPassword').placeholder = t('Password','Пароль','Parol');
    $('deleteAccount').textContent = t('Delete permanently','Удалить навсегда','Butunlay o‘chirish');
  }
  function update() { draw(); $('cookieBar').hidden = !!read(); }
  lang.onchange = draw;
  for (const b of document.querySelectorAll('[data-privacy]')) b.onclick = () => { draw(); dialog.showModal(); dialog.scrollTop = 0; };
  $('privacyX').onclick = () => dialog.close();
  dialog.onclose = () => { $('accountNotice').hidden = true; $('removeAccount').reset(); dialog.querySelector('details').open = false; $('accountError').textContent = ''; };
  for (const b of document.querySelectorAll('[data-choice]')) b.onclick = () => {
    const mode = b.dataset.choice;
    if (mode === 'essential') clearDevice();
    try { localStorage.setItem(key, JSON.stringify({mode, until: Date.now() + 180 * 86400000})); } catch {}
    draw(); $('cookieBar').hidden = true;
  };
  addEventListener('storage', event => { if (event.key === key) update(); });
  update();
  function changeNotice(method, timestamp) {
    const label = method === 'DELETE'
      ? t('Yozuv o‘chirildi','Запись удалена','Record deleted')
      : t('Kutubxona ma’lumotlari saqlandi','Изменения в библиотеке сохранены','Library changes saved');
    $('changeNotice').textContent = label + ' · ' + new Date(timestamp).toLocaleString();
    $('changeNotice').hidden = false;
  }
  return { device, changeNotice, authLabels, registrationNotice, setStorage(value) { storage = value; draw(); } };
})();
