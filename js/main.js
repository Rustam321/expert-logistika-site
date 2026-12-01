const html = document.documentElement;

// Появление блоков при прокрутке: 450–700 мс; внутри «пачки» задержка не больше трёх шагов по 30 мс (без каскада из десятков).
// Без JS, при reduced-motion и Save-Data (нет класса .motion) всё видно сразу.
const reveal = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && html.classList.contains('motion')) {
  const io = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, i) => {
      const el = e.target;
      el.style.transitionDelay = Math.min(i, 3) * 30 + 'ms';
      el.classList.add('is-in');
      el.addEventListener('transitionend', () => { el.style.transitionDelay = ''; }, { once: true });
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -2% 0px' }); // почти от края: после перехода по меню кнопка внизу блока не остаётся невидимой
  reveal.forEach((el) => io.observe(el));
} else {
  reveal.forEach((el) => el.classList.add('is-in'));
}

// Дуги глобуса и ключевые особенности стартуют, когда их уже видно, а не при появлении краешка блока (иначе проигрываются за экраном)
const onView = (sel, ratio, options) => document.querySelectorAll(sel).forEach((el) => {
  if (!('IntersectionObserver' in window)) return el.classList.add('is-live');
  new IntersectionObserver(([e], io) => { if (e.isIntersecting && e.intersectionRatio >= ratio) { el.classList.add('is-live'); io.disconnect(); } }, options).observe(el);
});
onView('.globe', .6, { threshold: .6 });
onView('.pillars', 0, { rootMargin: '0px 0px -10% 0px' });

// Первый экран «проявляется», когда фон уже декодирован: на медленной сети картинка не выскакивает после интро (запас 3 с — в <head>)
document.querySelector('.plate--a img').decode().catch(() => {}).finally(() => html.classList.add('lit'));

// Схема «Полный цикл»: вкладки (стрелки — вдоль списка, Home/End). Без JS все описания видны списком.
// На десктопе прокрутка (motion.js) сама переключает этапы, пока человек не выбрал этап вручную.
document.querySelectorAll('[data-scheme]').forEach((card) => {
  const scheme = card.querySelector('.scheme');
  const live = card.querySelector('.panels');
  const tablist = card.querySelector('[role=tablist]');
  const tabs = [...tablist.querySelectorAll('[role=tab]')];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  const vertical = matchMedia('(max-width: 1000px)'); // на телефоне и узком планшете этапы — вертикальный список
  let current = -1, manual = false, byKeys = false, from = null, glide = 0; // from — этап прокрутки в момент ручного выбора; glide — плавный возврат к ней
  // Фокус с клавиатуры запоминаем в момент получения: прокрутка стрелками после щелчка тоже делает вкладку :focus-visible
  tablist.addEventListener('focusin', (e) => { byKeys = e.target.matches(':focus-visible'); });
  tablist.addEventListener('focusout', () => { byKeys = false; });

  const orient = () => tablist.setAttribute('aria-orientation', vertical.matches ? 'vertical' : 'horizontal');
  vertical.addEventListener('change', orient);
  orient();

  live.setAttribute('aria-live', 'off'); // пока этапы листает прокрутка, экранный диктор молчит
  const arm = () => live.setAttribute('aria-live', 'polite'); // включаем заранее, до смены текста, иначе первое сообщение теряется
  tablist.addEventListener('pointerdown', arm);
  tablist.addEventListener('focusin', arm);

  const select = (i, focus) => {
    if (i !== current) {
      current = i;
      tabs.forEach((t, j) => {
        t.setAttribute('aria-selected', i === j);
        t.tabIndex = i === j ? 0 : -1;
        t.classList.toggle('reached', j < i);
        panels[j].hidden = i !== j;
      });
      scheme.style.setProperty('--a', i);
    }
    if (focus) tabs[i].focus();
  };
  const choose = (i, focus) => { manual = true; from = null; arm(); scheme.classList.remove('scrub'); select(i, focus); scheme.style.setProperty('--a', i); };
  tablist.addEventListener('pointerdown', () => card.classList.remove('kbd'));
  tablist.addEventListener('keydown', () => card.classList.add('kbd'), true); // с клавиатуры описание меняется без анимации

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => {
      choose(i);
      if (vertical.matches) live.scrollIntoView({ block: 'nearest', behavior: html.classList.contains('motion') ? 'smooth' : 'auto' }); // на телефоне описание под списком — показываем его
    });
    t.addEventListener('keydown', (e) => {
      // Стрелки только вдоль списка: вертикальные стрелки на горизонтальной схеме остаются прокруткой страницы
      const step = (vertical.matches ? { ArrowDown: 1, ArrowUp: -1 } : { ArrowRight: 1, ArrowLeft: -1 })[e.key];
      if (step) { e.preventDefault(); choose((i + step + tabs.length) % tabs.length, true); }
      else if (e.key === 'Home') { e.preventDefault(); choose(0, true); }
      else if (e.key === 'End') { e.preventDefault(); choose(tabs.length - 1, true); }
    });
  });

  card.addEventListener('scheme:scroll', (e) => {
    const { i, a, inside, visible } = e.detail;
    // Ручной выбор держится, пока прокрутка не ушла дальше соседнего этапа или из секции — потом этапы снова листает она
    if (manual && (!visible || (inside && Math.abs(i - (from ??= i)) > 1))) { manual = false; glide = Date.now() + 450; live.setAttribute('aria-live', 'off'); }
    if (!visible) live.setAttribute('aria-live', 'off'); // вне секции диктор о сменах не сообщает
    const held = manual || byKeys; // человек стоит на этапе клавиатурой — прокрутка его не переключает
    scheme.classList.toggle('scrub', inside && !held && Date.now() > glide); // пока этапы листает прокрутка, линия идёт за ней без запаздывания
    if (!held) { select(i); scheme.style.setProperty('--a', inside ? a.toFixed(3) : i); }
  });
  select(0);
});

// Подсветка пункта меню по положению на странице (полоса в середине окна). У «Товарного профиля» своего пункта нет — горит
// «География», у блока с формулой пункта нет. «Контакты» — подвал: он ниже середины окна, поэтому горит, когда виден наполовину
const links = [...document.querySelectorAll('.top nav a, .menu a:not(.btn)')]; // меню шапки и меню телефона
let section = '', atFoot = false;
const mark = () => { const id = atFoot ? 'contacts' : section; links.forEach((a) => (a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); };
const spy = new IntersectionObserver((entries) => {
  entries.filter((e) => e.isIntersecting).forEach((e) => { section = e.target.id === 'profile' ? 'geo' : e.target.id; });
  mark();
}, { rootMargin: '-45% 0px -50% 0px' });
[document.querySelector('.hero'), ...['about', 'cycle', 'geo', 'profile', 'contact', 'simurg'].map((id) => document.getElementById(id))]
  .forEach((el) => spy.observe(el));
new IntersectionObserver(([e]) => { atFoot = e.intersectionRatio >= .5; mark(); }, { threshold: .5 }).observe(document.getElementById('contacts'));

// Глобус в движении: свечение и молочный ореол дуг и «огоньки» — копии тех же путей (тот же --i), без дорогих фильтров.
// Анимацию задаёт css, когда глобус на экране
if (html.classList.contains('motion')) {
  const copy = (a, cls) => { const c = a.cloneNode(); c.setAttribute('class', cls); return c; };
  document.querySelectorAll('.globe .arc').forEach((a) => {
    const cls = a.getAttribute('class');
    a.before(copy(a, cls + ' glow'), copy(a, cls + ' under'));
    a.after(copy(a, 'ride under'), copy(a, 'ride'));
  });
}

// Направления: подпись на глобусе и строка списка — один выбор. Нажатие держит подсветку своих дуг, повторное снимает
const picks = [...document.querySelectorAll('button.tag, button.route')];
picks.forEach((b) => {
  b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; picks.forEach((p) => p.setAttribute('aria-pressed', String(on && p.dataset.k === b.dataset.k))); });
});

// Меню разделов на телефоне: после выбора раздела и при расширении окна закрывается
const menu = document.getElementById('menu');
menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.hidePopover?.(); });
matchMedia('(min-width: 1001px)').addEventListener('change', (e) => { if (e.matches && menu.hidePopover && menu.matches(':popover-open')) menu.hidePopover(); });

// Заглушки без адреса (.todo с href="#"): клик не должен открывать новую вкладку с этой же страницей
document.querySelectorAll('a.todo[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));

html.classList.add('ready'); // скрипт отработал: css отменяет запасное появление блоков
// Плавная прокрутка — только после загрузки: при открытии с #якорем страница не «пролетает» все блоки
if (document.readyState === 'complete') html.classList.add('loaded');
else addEventListener('load', () => html.classList.add('loaded'));
