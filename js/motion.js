// Motion по разделу 5 мастер-промпта. Без WebGL: двигаем готовый фон (.world) и несколько DOM-элементов.
// Включается только классом .motion — его ставит скрипт в <head>, если нет prefers-reduced-motion и Save-Data.
// Всё сглаживает один rAF-цикл, он засыпает, когда значения дошли до цели. Прокрутку не перехватываем.
// Фон за курсором не двигается: заказчик попросил убрать параллакс (правки к дизайну).
if (document.documentElement.classList.contains('motion')) {
  const $ = (s) => document.querySelector(s);
  const worlds = [...document.querySelectorAll('.world')]; // два окна одной полосы двигаются одинаково, поэтому стык не расходится
  const contact = $('.contact'), align = $('.contact .align'), cycle = $('.cycle'), narrow = matchMedia('(max-width: 900px)');
  const card = $('.cycle [data-scheme]'), sticky = $('.cycle .in');
  const stages = card.querySelectorAll('[role=tab]').length; // этапов схемы: сколько вкладок, столько равных отрезков прокрутки
  const fine = matchMedia('(hover: hover) and (pointer: fine)'); // камера — не на тач-экранах
  const pin = matchMedia('(min-width: 1001px) and (min-height: 640px) and (hover: hover) and (pointer: fine)'); // то же условие, что у sticky в CSS
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const tgt = { cam: 0, p: 0 };
  const cur = { ...tgt };
  let raf = 0, snap = true, last = 0, sent = '';

  const frame = (ts) => {
    raf = 0;
    const now = ts || performance.now();
    const k = 1 - 0.86 ** (Math.min(64, now - last) / 16.7); // сглаживание не зависит от частоты кадров (на 60 Гц — 0,14 за кадр)
    last = now;
    const vh = innerHeight;

    // Сначала все чтения макета, потом записи: иначе каждый кадр принудительно пересчитывает раскладку
    const aTop = align.getBoundingClientRect().top;
    const r = pin.matches ? cycle.getBoundingClientRect() : null;
    const sH = r ? sticky.offsetHeight : 0;

    tgt.cam = fine.matches ? clamp(scrollY / (0.9 * vh)) : 0; // камера приближается на первом экране прокрутки
    tgt.p = narrow.matches ? clamp((vh - aTop) / (0.35 * vh)) : clamp((0.9 * vh - aTop) / (0.55 * vh)); // «палочки»: 0 — разобщены, 1 — выровнены; сборка идёт, пока они на виду (на телефоне они ниже кнопки и собираются раньше)
    let busy = false;
    for (const key in tgt) {
      const d = tgt[key] - cur[key];
      if (snap || document.hidden || Math.abs(d) < 0.0008) cur[key] = tgt[key]; // в фоновой вкладке не разгоняемся: сразу итоговое состояние
      else { cur[key] += d * k; busy = true; }
    }
    snap = false; // первый кадр — без разгона с нуля (страницу могли открыть посреди прокрутки)

    const cam = cur.cam.toFixed(4);
    for (const w of worlds) w.style.setProperty('--cam', cam);
    contact.style.setProperty('--p', cur.p.toFixed(4));

    if (r) { // sticky-эпизод: равные отрезки прокрутки — по числу этапов; путь = высота секции − высота закреплённого блока
      const len = r.height - Math.max(vh, sH);
      if (len > 0) {
        const p = clamp(-r.top / len), i = Math.min(stages - 1, Math.floor(p * stages));
        const a = Math.min(stages - 1, p * stages); // положение линии: доходит до узла i в момент, когда этап i становится активным
        const inside = r.top <= 0 && r.bottom >= Math.max(vh, sH), visible = r.top < vh && r.bottom > 0;
        const key = `${i}${inside ? 'i' + a.toFixed(2) : ''}${visible ? 'v' : ''}`;
        if (key !== sent) { // событие — при смене состояния и, пока эпизод идёт, при заметном сдвиге линии
          sent = key;
          cycle.style.setProperty('--pinp', p.toFixed(3));
          card.dispatchEvent(new CustomEvent('scheme:scroll', { detail: { i, a, inside, visible } }));
        }
      }
    }
    if (busy) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (document.hidden) frame(); else if (!raf) raf = requestAnimationFrame(frame); };

  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  pin.addEventListener('change', kick);
  document.fonts.ready.then(kick);
  kick();
}
