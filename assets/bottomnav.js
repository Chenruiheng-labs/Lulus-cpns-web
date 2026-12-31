(() => {
  const slot = document.querySelector('[data-bottom-nav]');
  if (!slot) return;

  const dialog = document.querySelector('dialog#tryoutOverlay');
  slot.classList.add('bottomnav');
  slot.innerHTML = `<nav class="mobile-exam-nav" aria-label="Navigasi aplikasi">
    <a href="/" data-site-destination="home"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10H3zM9 20v-7h6v7"/></svg><span>Beranda</span></a>
    <a href="/tryout.html" data-site-destination="tryout" data-guest-lock data-tryout-current><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/></svg><span>Tryout</span></a>
    <a href="/latihan-soal-skd.html" data-site-destination="practice" data-guest-lock><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="m14 3-9 11h6l-1 7 9-11h-6z"/></svg><span>Drill</span></a>
    <a href="/skb#skbCard" data-site-destination="skb"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V3h8v4M3 12c5 3 13 3 18 0M10 14h4"/></svg><span>SKB</span></a>
    <a href="/akun.html" data-site-destination="akun"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg><span>Akun</span></a>
  </nav>`;
  const nav = slot.firstElementChild;
  const tryout = nav.querySelector('[data-tryout-current]');

  const path = location.pathname;
  let page;
  if (path === '/' || path.startsWith('/index')) page = 'home';
  else if (path.startsWith('/skb')) page = 'skb';
  else if (path.startsWith('/latihan-') || path.startsWith('/drill')) page = 'practice';
  else if (path.startsWith('/akun')) page = 'akun';
  else if (path.startsWith('/tryout')) page = 'tryout';

  function syncCurrent() {
    // A closed dialog hides its children; an open modal makes the page inert.
    if (dialog) {
      if (dialog.open) dialog.append(slot);
      else if (slot.closest('dialog')) dialog.before(slot); // restore only if trapped inside
      tryout.classList.toggle('is-current', dialog.open);
    }
    const active = dialog?.open ? 'tryout' : page;
    for (const link of nav.querySelectorAll('a')) {
      const current = link.dataset.siteDestination === active;
      link.classList.toggle('on', current);
      if (current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }

  if (dialog) {
    tryout.addEventListener('click', event => {
      if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (dialog.open) return;
      if (typeof jumpTo === 'function') jumpTo(dialog.id);
      else dialog.showModal();
    });
    new MutationObserver(syncCurrent).observe(dialog, {attributes: true, attributeFilter: ['open']});
  } else {
    // Content pages style the five-column grid on body > div.mobile-site-nav.
    slot.classList.add('mobile-site-nav');
    nav.style.cssText = 'display: inherit; grid-column: 1 / -1; grid-template-columns: inherit;';
  }
  syncCurrent();

  function syncLocks() {
    const guest = document.documentElement.classList.contains('is-guest');
    if (typeof syncGuestBottomNav === 'function') return syncGuestBottomNav(guest);
    for (const link of nav.querySelectorAll('[data-guest-lock]')) {
      const label = link.querySelector('span');
      label.dataset.baseLabel ||= label.textContent;
      label.textContent = label.dataset.baseLabel + (guest ? ' 🔒' : '');
      link.classList.toggle('guest-locked', guest);
    }
  }
  syncLocks();
  new MutationObserver(syncLocks).observe(document.documentElement, {attributes: true, attributeFilter: ['class']});
})();
