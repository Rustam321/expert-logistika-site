// Страница «Товарный профиль»: появление плит, меню, заглушки. Без JS всё видно сразу.
const html = document.documentElement;
const reveal = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && html.classList.contains('motion')) {
  const io = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, i) => {
      e.target.style.transitionDelay = Math.min(i, 3) * 30 + 'ms';
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -2% 0px' });
  reveal.forEach((el) => io.observe(el));
} else reveal.forEach((el) => el.classList.add('is-in'));

const menu = document.getElementById('menu');
menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.hidePopover?.(); });
matchMedia('(min-width: 1001px)').addEventListener('change', (e) => { if (e.matches && menu.hidePopover && menu.matches(':popover-open')) menu.hidePopover(); });

document.querySelectorAll('a.todo[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
html.classList.add('ready');
if (document.readyState === 'complete') html.classList.add('loaded');
else addEventListener('load', () => html.classList.add('loaded'));
