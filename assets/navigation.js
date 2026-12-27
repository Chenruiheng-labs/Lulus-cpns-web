// Keep public destinations as real links for keyboard navigation and bookmarks.
const drawer = document.getElementById('drawer');
const burger = document.getElementById('burger');

function toggleMenu() {
  if (!drawer || !burger) return;
  if (drawer.open) drawer.close();
  else {
    drawer.showModal();
    burger.setAttribute('aria-expanded', 'true');
  }
}

function jumpTo(id) {
  const target = document.getElementById(id);
  if (!target) return;
  target.setAttribute('tabindex', '-1');
  target.focus({preventScroll: true});
  target.scrollIntoView({block: 'start'});
}

function menuPick(item) {
  drawer.close();
  const target = item[2];
  if (typeof T !== 'undefined' && T) {
    if (['TRIAL', 'drillCard', 'tryoutCard', 'LINK:/upgrade'].includes(target)) {
      alert('Try-out masih berjalan — selesaikan atau tekan Selesai dulu ya!');
      return;
    }
    if (target.startsWith('LINK:')) {
      if (!confirm('Try-out masih berjalan dan akan hangus jika kamu pindah halaman. Tetap pindah?')) return;
      closeTryout();
    }
  }
  if (target === 'TRIAL') return claimTrial();
  if (target.startsWith('LINK:')) { location.href = target.slice(5); return; }
  const el = document.getElementById(target) || document.getElementById(item[3]);
  if (el) jumpTo(el.getClientRects().length ? el.id : 'login');
  else location.href = '/#' + target;
}

function buildMenu() {
  if (!drawer || !burger) return;
  const menu = drawer.querySelector('nav');
  let login = drawer.querySelector('[data-auth-link]');
  if (!login) {
    login = document.createElement('a');
    login.className = 'primary drawer-login';
    login.dataset.authLink = '';
    login.textContent = 'Masuk / Daftar';
    menu.before(login);
  }
  login.href = document.getElementById('login') ? '#login' : '/#login';
  login.onclick = event => {
    drawer.close();
    if (document.getElementById('login')) {
      event.preventDefault();
      jumpTo('login');
    }
  };
  login.hidden = !!document.getElementById('signIn')?.hidden;
  menu.querySelectorAll('[data-destination]').forEach(el => el.remove());
  const entries = [
    ['Drill cepat', 'drillCard'], ['Tryout CAT (1x gratis)', 'tryoutCard'],
    ['Upgrade — pilih paket', 'LINK:/upgrade'], ['Latihan SKB spesialisasi', 'LINK:/skb'],
    ['Bonus — check-in, klaim & komisi', 'LINK:/bonus'], ['Cek Formasi CPNS', 'LINK:/formasi'],
    ['Analisis Formasi', 'LINK:/formasi-cpns-2026'], ['Jadwal CPNS 2026', 'LINK:/jadwal-cpns-2026'],
    ['Panduan', 'LINK:/panduan-cpns-2026'], ['Rangkuman', 'LINK:/rangkuman-materi-skd'],
    ['Cara Belajar', 'LINK:/cara-belajar-cpns-pemula'], ['Hasil SKD', 'LINK:/cek-hasil-skd'],
    ['FAQ', 'faqCard'], ['Kebijakan Privasi', 'LINK:/privacy']
  ];
  if (document.getElementById('app')) entries.splice(2, 0, ['Klaim Trial Pro 3 Hari', 'TRIAL']);
  for (const [label, target] of entries) {
    const el = document.createElement(target === 'TRIAL' ? 'button' : 'a');
    if (el.tagName === 'A') el.href = target.startsWith('LINK:') ? target.slice(5) : '/#' + target;
    el.textContent = label;
    el.dataset.destination = target;
    el.onclick = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      menuPick(['', label, target]);
    };
    menu.insertBefore(el, menu.querySelector('[data-channel]'));
  }
  const path = location.pathname.replace(/(?:index)?\.html$/, '');
  for (const a of document.querySelectorAll('nav a')) {
    const current = a.pathname === path && (!a.hash || a.hash === location.hash || (!location.hash && a.hash === '#drillCard'));
    if (current) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

if (drawer && burger) {
  drawer.addEventListener('close', () => burger.setAttribute('aria-expanded', 'false'));
  drawer.addEventListener('click', e => {
    if (e.target === drawer && e.clientX < drawer.getBoundingClientRect().left) drawer.close();
  });
}
buildMenu();
window.addEventListener('hashchange', buildMenu);

const accountLink = document.getElementById('signIn');
if (accountLink && drawer) new MutationObserver(() => {
  const login = drawer.querySelector('[data-auth-link]');
  if (login) login.hidden = accountLink.hidden;
}).observe(accountLink, {attributes: true, attributeFilter: ['hidden']});

// Content pages share a direct route to sign in even when they have no account row.
const siteHeader = document.querySelector('body > header');
if (siteHeader && !siteHeader.querySelector('#signIn, a[href$="#login"]')) {
  const login = document.createElement('a');
  login.className = 'header-login';
  login.href = '/#login';
  login.textContent = 'Masuk';
  (siteHeader.querySelector('nav') || siteHeader).append(login);
}

const stickyNavigation = document.getElementById('appNav');
function updateAnchorOffset() {
  const height = stickyNavigation ? Math.ceil(stickyNavigation.getBoundingClientRect().height) : 0;
  document.documentElement.style.setProperty('--anchor-offset', `${height + 16}px`);
}
updateAnchorOffset();
if (stickyNavigation && window.ResizeObserver) new ResizeObserver(updateAnchorOffset).observe(stickyNavigation);
window.addEventListener('resize', updateAnchorOffset);
