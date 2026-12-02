(() => {
  'use strict';

  /* Responsive header popover nav */
  const header = document.getElementById('site-header');
  const inner = document.getElementById('header-inner');
  const menu = document.getElementById('site-menu');
  const menuBtn = header ? header.querySelector('.menu-btn') : null;
  let lastWidth = 0;

  const isPopoverOpen = (el) => { try { return el.matches(':popover-open'); } catch (e) { return false; } };

  const syncNav = () => {
    if (!header || !inner || !menu || !menuBtn) return;
    const wasOpen = isPopoverOpen(menu);
    const wasWide = header.classList.contains('is-wide');
    const currentW = inner.clientWidth;
    if (!wasWide && currentW > 0 && currentW <= lastWidth) return;
    lastWidth = currentW;

    header.classList.add('is-measuring', 'is-wide');
    menu.removeAttribute('popover');
    const wide = inner.scrollWidth <= inner.clientWidth;
    header.classList.toggle('is-wide', wide);

    if (!wide) {
      menu.setAttribute('popover', 'auto');
      if (wasOpen) {
        try { menu.showPopover(); } catch (e) { /* noop */ }
      }
      menuBtn.setAttribute('aria-expanded', String(isPopoverOpen(menu)));
    } else {
      menuBtn.setAttribute('aria-expanded', 'false');
    }
    requestAnimationFrame(() => header.classList.remove('is-measuring'));
  };

  if (menu && menuBtn) {
    menu.addEventListener('toggle', (e) => {
      if (!header.classList.contains('is-wide')) {
        menuBtn.setAttribute('aria-expanded', String(e.newState === 'open'));
      }
    });
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => syncNav());
      ro.observe(inner);
      ro.observe(menu);
    } else {
      window.addEventListener('resize', syncNav);
    }
    syncNav();
  }

  /* Live client-side filtering for projects, tools, and blog */
  const list = document.querySelector('[data-vb-list]');
  if (list) {
    const items = [...list.querySelectorAll('[data-vb-item]')];
    const searchInp = document.querySelector('[data-vb-search]');
    const seg = document.querySelector('[data-vb-seg]');
    const countEl = document.querySelector('[data-vb-count]');
    const emptyEl = document.querySelector('[data-vb-empty]');
    const state = { cat: 'all', q: '' };

    const applyFilter = () => {
      let shown = 0;
      for (const el of items) {
        const cats = (el.dataset.cat || '').split(/\s+/);
        const okCat = state.cat === 'all' || cats.includes(state.cat);
        const hay = (el.dataset.search || el.textContent || '').toLowerCase();
        const okQ = !state.q || hay.includes(state.q);
        const vis = okCat && okQ;
        el.hidden = !vis;
        if (vis) shown++;
      }
      if (countEl) countEl.textContent = `${shown} / ${items.length}`;
      if (emptyEl) emptyEl.hidden = shown > 0;
    };

    if (seg) {
      seg.addEventListener('seg', (e) => {
        state.cat = e.detail || 'all';
        applyFilter();
      });
    }
    if (searchInp) {
      searchInp.addEventListener('input', () => {
        state.q = searchInp.value.trim().toLowerCase();
        applyFilter();
      });
    }
    applyFilter();
  }
})();
