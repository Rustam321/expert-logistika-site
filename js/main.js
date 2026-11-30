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
  }, { rootMargin: '0px 0px -8% 0px' });
  reveal.forEach((el) => io.observe(el));
} else {
  reveal.forEach((el) => el.classList.add('is-in'));
}

// Схема «Полный цикл»: вкладки (стрелки — вдоль списка, Home/End). Без JS все описания видны списком.
// На десктопе прокрутка (motion.js) сама переключает этапы, пока человек не выбрал этап вручную.
document.querySelectorAll('[data-scheme]').forEach((card) => {
  const scheme = card.querySelector('.scheme');
  const live = card.querySelector('.panels');
  const tablist = card.querySelector('[role=tablist]');
  const tabs = [...tablist.querySelectorAll('[role=tab]')];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  const vertical = matchMedia('(max-width: 900px)'); // на телефоне этапы — вертикальный список
  let current = -1, manual = false;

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
  const choose = (i, focus) => { manual = true; arm(); scheme.classList.remove('scrub'); select(i, focus); scheme.style.setProperty('--a', i); };
  tablist.addEventListener('pointerdown', () => card.classList.remove('kbd'));
  tablist.addEventListener('keydown', () => card.classList.add('kbd'), true); // с клавиатуры описание меняется без анимации

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => choose(i));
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
    if (!visible) { manual = false; live.setAttribute('aria-live', 'off'); select(i); scheme.style.setProperty('--a', i); } // вышли из секции — автоматика снова
    scheme.classList.toggle('scrub', inside && !manual); // пока этапы листает прокрутка, линия идёт за ней без запаздывания
    if (inside && !manual) { select(i); scheme.style.setProperty('--a', a.toFixed(3)); }
  });
  select(0);
});

// Карусель «Товарный профиль»: сама прокрутка — scroll-snap в css, здесь стрелки и автопрокрутка. Автопрокрутка (раз в 4,5 с) стоит,
// пока на карусель наведена мышь или в ней фокус, пока её не видно, 10 с после свайпа и стрелок и пока человек не нажал
// «Остановить»; при reduced-motion и Save-Data выключена с начала (WCAG 2.2.2: движение дольше 5 секунд должно останавливаться).
const profile = document.querySelector('.profile');
const track = profile.querySelector('.carousel__track'), play = profile.querySelector('[data-play]');
{
  const carousel = track.parentElement, smooth = html.classList.contains('motion') ? 'smooth' : 'auto';
  let paused = false, hold = false, seen = false, touched = 0;
  const wait = () => { touched = Date.now(); }; // человек листает сам — не уводим картинку из-под пальца
  const go = (dir) => {
    const step = track.querySelector('.slide').offsetWidth + (parseFloat(getComputedStyle(track).columnGap) || 0);
    const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    const left = dir > 0 ? (end ? 0 : track.scrollLeft + step) : (track.scrollLeft < 4 ? track.scrollWidth : track.scrollLeft - step);
    track.scrollTo({ left, behavior: smooth });
  };
  const setPaused = (p) => {
    paused = p;
    profile.classList.toggle('is-paused', p);
    play.setAttribute('aria-label', p ? 'Запустить автопрокрутку' : 'Остановить автопрокрутку');
  };
  profile.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => { wait(); go(+b.dataset.dir); }));
  play.addEventListener('click', () => { touched = 0; setPaused(!paused); });
  track.addEventListener('touchstart', wait, { passive: true });
  const hover = (on) => (e) => { if (e.pointerType === 'mouse') hold = on; }; // касание не должно «залипать» паузой
  carousel.addEventListener('pointerenter', hover(true));
  carousel.addEventListener('pointerleave', hover(false));
  carousel.addEventListener('focusin', () => { hold = true; });
  carousel.addEventListener('focusout', () => { hold = false; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(carousel);
  setPaused(!html.classList.contains('motion'));
  setInterval(() => { if (!paused && !hold && seen && !document.hidden && Date.now() - touched > 10000) go(1); }, 4500);
}

// Подсветка пункта меню по положению на странице (полоса в середине окна). У «Товарного профиля» своего пункта нет — горит «География»
const links = [...document.querySelectorAll('.top nav a, .menu a:not(.btn)')]; // меню шапки и меню телефона
const spy = new IntersectionObserver((entries) => {
  entries.filter((e) => e.isIntersecting).forEach((e) => {
    const id = e.target.id === 'profile' ? 'geo' : e.target.id;
    links.forEach((a) => (a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
[document.querySelector('.hero'), ...['about', 'cycle', 'geo', 'profile', 'simurg', 'contact'].map((id) => document.getElementById(id))]
  .forEach((el) => spy.observe(el));

// Огоньки по дугам глобуса — копии дуг (тот же путь и --i), анимацию задаёт css после появления блока
if (html.classList.contains('motion')) {
  document.querySelectorAll('.globe .arc').forEach((a) => { const r = a.cloneNode(); r.setAttribute('class', 'ride'); a.after(r); });
}

// Меню разделов на телефоне: после выбора раздела и при расширении окна закрывается
const menu = document.getElementById('menu');
menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.hidePopover?.(); });
matchMedia('(min-width: 1001px)').addEventListener('change', (e) => { if (e.matches && menu.hidePopover && menu.matches(':popover-open')) menu.hidePopover(); });

// Логотип: на первом экране без плашки, после прокрутки — с плашкой и компактнее (css .brand)
const onScroll = () => html.classList.toggle('scrolled', scrollY > 24);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Заглушки без адреса (.todo с href="#"): клик не должен открывать новую вкладку с этой же страницей
document.querySelectorAll('a.todo[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));

html.classList.add('ready'); // скрипт отработал: css отменяет запасное появление блоков
// Плавная прокрутка — только после загрузки: при открытии с #якорем страница не «пролетает» все блоки
if (document.readyState === 'complete') html.classList.add('loaded');
else addEventListener('load', () => html.classList.add('loaded'));
