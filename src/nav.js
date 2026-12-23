// The top bar: marks the section on screen, scrolls to a section on click, opens as a full-screen menu on phones.
export function createNav(root, scrollToSection) {
  const bar = root.querySelector('.bar'), button = bar.querySelector('button'), first = root.querySelector('#home');
  const targets = [...bar.querySelectorAll('nav a[href^="#"]')].map((link) => ({ link, section: root.querySelector(link.getAttribute('href')) }));
  const wide = matchMedia('(min-width: 861px)'), off = [];
  const on = (t, e, f) => { t.addEventListener(e, f); off.push(() => t.removeEventListener(e, f)); };
  let current = null;

  const setMenu = (open) => {
    bar.classList.toggle('menu-open', open); document.documentElement.classList.toggle('no-scroll', open);
    button.setAttribute('aria-expanded', String(open)); button.textContent = open ? 'Close' : 'Menu';
  };
  on(button, 'click', () => setMenu(!bar.classList.contains('menu-open')));
  on(bar, 'keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('menu-open')) { setMenu(false); button.focus(); } });
  on(bar, 'focusout', (e) => { if (e.relatedTarget && !bar.contains(e.relatedTarget)) setMenu(false); });
  on(wide, 'change', () => setMenu(false));
  on(bar, 'click', (e) => {
    const link = e.target.closest('a[href^="#"]'); if (!link) return;
    const section = root.querySelector(link.getAttribute('href')); if (!section) return;
    e.preventDefault(); setMenu(false); section.focus({ preventScroll: true }); scrollToSection(section);
  });

  return {
    update() {
      bar.classList.toggle('solid', first.getBoundingClientRect().top < -8);
      const passed = targets.filter((t) => t.section.getBoundingClientRect().top <= innerHeight * 0.5), next = passed.length ? passed[passed.length - 1].link : null;
      if (next === current) return;
      if (current) current.removeAttribute('aria-current');
      if (next) next.setAttribute('aria-current', 'true');
      current = next;
    },
    destroy() { setMenu(false); off.forEach((f) => f()); },
  };
}
