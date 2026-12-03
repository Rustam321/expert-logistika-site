// Окно «Обсудить задачу»: нативный <dialog>, проверка полей с подсказками, отправка в
// contact.php и ответ прямо в окне. contact.php работает только на хостинге с PHP; если он не ответил (в том числе на
// GitHub Pages) — «Не удалось отправить» со ссылкой на письмо с набранным текстом, чтобы он не пропал.
// Без JS и без <dialog> кнопки с data-ask остаются обычными ссылками (на блок 07 или письмо).
(() => {
  if (typeof HTMLDialogElement !== 'function' || !HTMLDialogElement.prototype.showModal) return;
  const MAIL = 'info@x-logistics.ru'; // меняется и в подвале, и в contact.php
  const T = {
    valueMissing: 'Заполните это поле', consentMissing: 'Без согласия заявку принять нельзя', typeMismatch: 'Проверьте адрес почты',
    invalid: 'Проверьте значение', checkFields: 'Проверьте отмеченные поля.', sending: 'Отправляем…',
    sent: 'Заявка отправлена. Мы свяжемся с Вами.', failed: 'Не удалось отправить. Напишите нам на ',
  };
  const clean = (s) => s.replace(/\s+/g, ' ').trim();
  const field = (label, input) => `<label${input.includes('<textarea') || input.includes('<select') ? ' class="ask__wide"' : ''}><span>${label}</span>${input}<small class="ask__error" aria-hidden="true"></small></label>`;
  const req = '<b aria-hidden="true">*</b>';

  const dlg = document.createElement('dialog');
  dlg.className = 'ask';
  dlg.setAttribute('aria-labelledby', 'ask-title');
  dlg.innerHTML = `
    <button class="ask__close" type="button" aria-label="Закрыть"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <div class="ask__body">
      <h2 class="ask__title" id="ask-title"><span class="title">Обсудить задачу</span></h2>
      <p class="ask__lead">Опишите Вашу задачу&nbsp;— обсудим возможную архитектуру сделки и&nbsp;следующий&nbsp;шаг</p>
      <form class="ask__form" action="contact.php" method="post" novalidate>
        ${field(`Имя ${req}`, '<input name="name" required autocomplete="name" maxlength="200">')}
        ${field('Компания', '<input name="company" autocomplete="organization" maxlength="200">')}
        ${field(`Эл. почта ${req}`, '<input name="email" type="email" required autocomplete="email" maxlength="200">')}
        ${field('Телефон', '<input name="phone" type="tel" autocomplete="tel" maxlength="60">')}
        ${field('Категория товара', '<select name="category"><option value="">Не выбрано</option></select>')}
        ${field(`Задача ${req}`, '<textarea name="message" rows="4" required maxlength="5000" placeholder="Товар, объём, откуда и куда поставка"></textarea>')}
        <label class="ask__check ask__wide"><input type="checkbox" name="consent" value="1" required><span>Я согласен на обработку моих персональных данных в&nbsp;соответствии с&nbsp;<a class="todo" href="#">Политикой конфиденциальности</a></span><small class="ask__error" aria-hidden="true"></small></label>
        <input type="hidden" name="ts" value="">
        <div class="vh" aria-hidden="true"><label>Не заполняйте это поле<input name="website" tabindex="-1" autocomplete="off"></label></div>
        <div class="ask__foot ask__wide">
          <button class="btn" type="submit">Отправить заявку</button>
          <p>Можно позвонить: <a href="tel:+79966770811">+7-996-677-08-11</a></p>
        </div>
        <div class="ask__status ask__wide" role="status"></div>
      </form>
    </div>`;
  const form = dlg.querySelector('form'), status = dlg.querySelector('.ask__status'), submit = form.querySelector('[type=submit]');
  const fields = [...form.querySelectorAll('input:not([type=hidden]):not([name=website]), select, textarea')];
  // подсказка — описание поля, а не часть его названия: диктор читает её при фокусе на поле
  fields.forEach((el) => { const err = el.closest('label').querySelector('.ask__error'); err.id = `ask-err-${el.name}`; el.setAttribute('aria-describedby', err.id); });
  // категории — из самой страницы: список на главной или плиты на странице товаров
  document.querySelectorAll('.pidx span, .pcard:not([data-category]) h2').forEach((e) => form.elements.category.add(new Option(clean(e.textContent))));
  form.elements.category.add(new Option('Другое'));
  // политика конфиденциальности — заглушка (.todo), пока заказчик не прислал текст
  dlg.querySelector('a.todo').addEventListener('click', (e) => e.preventDefault());
  document.body.append(dlg);

  const showError = (el) => {
    const v = el.validity, blank = el.required && el.type !== 'checkbox' && !el.value.trim();
    const text = blank || v.valueMissing ? (el.type === 'checkbox' ? T.consentMissing : T.valueMissing)
      : v.typeMismatch ? T.typeMismatch : v.valid ? '' : T.invalid;
    el.closest('label').querySelector('.ask__error').textContent = text;
    if (text) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    return !text;
  };
  // проверяем при уходе из поля, а не на каждой букве; исправление убирает подсказку сразу
  fields.forEach((el) => {
    el.addEventListener('blur', () => { if (el.value || el.required) showError(el); });
    el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid')) showError(el); });
  });

  const say = (text, kind = '') => { status.className = `ask__status ask__wide ${kind}`; status.textContent = text; };

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-ask]');
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const card = a.closest('.pcard');
    if (card) form.elements.category.value = card.dataset.category || clean(card.querySelector('h2').textContent);
    say('');
    fields.forEach((el) => { el.removeAttribute('aria-invalid'); el.closest('label').querySelector('.ask__error').textContent = ''; });
    opened = Date.now();
    dlg.showModal();
  });
  let opened = Date.now(); // когда открыли окно; при отправке уходит в ts, сервер отсеет отправку быстрее трёх секунд (часы посетителя не важны)
  dlg.querySelector('.ask__close').addEventListener('click', () => dlg.close());
  // щелчок по затемнению закрывает; выделение текста, отпущенное за краем окна, — нет
  let down = null;
  dlg.addEventListener('pointerdown', (e) => { down = e.target; });
  dlg.addEventListener('click', (e) => { if (e.target === dlg && down === dlg) dlg.close(); });

  // не отправилось: причина от обработчика, письмо с набранным текстом и копирование
  const fail = (reason, data) => {
    const f = Object.fromEntries([...data].map(([k, v]) => [k, String(v).trim()]));
    const text = [['Имя', f.name], ['Компания', f.company], ['Эл. почта', f.email], ['Телефон', f.phone], ['Категория товара', f.category]]
      .filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\nЗадача:\n${f.message}`;
    const subject = f.category && f.category !== 'Другое' ? `Поставка: ${f.category}` : 'Обсудить задачу';
    const full = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text.replace(/\r?\n/g, '\r\n'))}`;
    if (reason && !/[.!?…]$/.test(reason)) reason += '.';
    say(`${reason ? reason + ' ' : ''}${T.failed}`, 'is-fail');
    const mail = Object.assign(document.createElement('a'), { textContent: MAIL, href: full.length > 1900 ? `mailto:${MAIL}?subject=${encodeURIComponent(subject)}` : full }); // длинные ссылки часть программ обрезает
    const copy = Object.assign(document.createElement('button'), { type: 'button', className: 'ask__copy', textContent: 'Скопировать текст' });
    copy.addEventListener('click', () => (navigator.clipboard ? navigator.clipboard.writeText(`Кому: ${MAIL}\nТема: ${subject}\n\n${text}`) : Promise.reject(new Error('no clipboard')))
      .then(() => { copy.textContent = 'Скопировано'; }, () => { copy.textContent = 'Не удалось скопировать'; }));
    status.append(mail, '.', document.createElement('br'), copy);
    copy.scrollIntoView({ block: 'nearest' });
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = fields.filter((el) => !showError(el));
    if (bad.length) { bad[0].focus(); say(T.checkFields, 'is-fail'); return; }
    form.elements.ts.value = String(Date.now() - opened);
    const data = new FormData(form);
    submit.disabled = true;
    say(T.sending);
    try {
      const r = await fetch(form.action, { method: 'POST', body: data, headers: { 'X-Requested-With': 'fetch' } });
      const answer = await r.json().catch(() => ({ ok: false })); // не JSON — отвечал не обработчик (нет PHP, прокси, кеш)
      if (!answer.ok) throw Object.assign(new Error(answer.error || ''), { fromServer: true });
      form.reset();
      say(T.sent, 'is-ok');
      status.scrollIntoView({ block: 'nearest' });
    } catch (err) {
      fail(err.fromServer ? err.message.trim() : '', data);
    } finally {
      submit.disabled = false;
      if ([document.body, dlg].includes(document.activeElement)) submit.focus(); // выключенная кнопка теряет фокус
    }
  });
})();
