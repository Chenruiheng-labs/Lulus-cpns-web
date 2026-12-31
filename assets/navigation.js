// Tautan tetap bisa dibuka lewat papan ketik dan disimpan sebagai penanda.
const drawer = document.getElementById('drawer');
const burger = document.getElementById('burger');

function toggleMenu() {
  if (!drawer || !burger) return;
  if (drawer.open) drawer.close();
  else {
    drawer.showModal();
    burger.setAttribute('aria-expanded', 'true');
  }
  syncNavigationCurrent();
}

function jumpTo(id) {
  const target = document.getElementById(id);
  if (!target) return;
  const dialog = target.closest('dialog:not([open])');
  if (dialog) return dialog.showModal();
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
  if (!drawer || !burger) {
    syncNavigationCurrent();
    return;
  }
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
    ['Latihan singkat', 'drillCard'], ['Tryout CAT (1x gratis)', 'tryoutCard'],
    ['Pilih paket', 'LINK:/upgrade'], ['Latihan SKB per bidang', 'LINK:/skb'],
    ['Bonus harian dan komisi', 'LINK:/bonus'], ['Cari Formasi', 'LINK:/formasi'],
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
  syncNavigationCurrent();
}

function navigationPath(path) {
  return path.replace(/\/index(?:\.html)?$/, '/').replace(/\.html$/, '').replace(/\/$/, '') || '/';
}

function syncNavigationCurrent() {
  const navigations = [...document.querySelectorAll('nav, [role="navigation"]')];
  for (const nav of navigations) {
    nav.querySelectorAll('a[aria-current="page"], a[aria-current="location"]').forEach(a => a.removeAttribute('aria-current'));
  }
  const exam = document.getElementById('tryoutOverlay');
  if (exam?.open) {
    const examCurrent = exam.querySelector('[data-tryout-current]');
    if (examCurrent) {
      examCurrent.setAttribute('aria-current', 'location');
      return;
    }
  }
  const path = navigationPath(location.pathname);
  for (const nav of navigations) {
    const candidates = [...nav.querySelectorAll('a[href]')].filter(a => {
      if (a.closest('nav, [role="navigation"]') !== nav) return false;
      if (!a.getClientRects().length || a.closest('dialog:not([open])')) return false;
      return a.origin === location.origin && navigationPath(a.pathname) === path;
    });
    const current = candidates.find(a => a.hash && a.hash === location.hash)
      || candidates.find(a => !a.hash);
    if (current) current.setAttribute('aria-current', current.hash ? 'location' : 'page');
  }
}

window.syncNavigationCurrent = syncNavigationCurrent;

// Gunakan tujuan kembali yang sudah disediakan halaman tanpa mengakhiri sesi.
for (const back of document.querySelectorAll('.mobile-exam-back')) {
  const overlay = back.closest('dialog');
  if (!overlay) continue;
  if (back.getAttribute('href') === '#tryoutCard' && !document.getElementById('tryoutCard')) {
    const fallback = overlay.querySelector('#tEmptyReload');
    if (fallback) back.href = fallback.href;
  }
  back.addEventListener('click', event => {
    if (event.defaultPrevented || event.button > 0
        || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !overlay.open) return;
    const session = typeof T !== 'undefined' ? T : null;
    if (session && !session.complete) {
      // Jangan tinggalkan submit yang berjalan atau jawaban yang belum tersalin.
      if (session.finishing || typeof saveLocalTryout !== 'function') {
        event.preventDefault();
        return;
      }
      saveLocalTryout();
      if (!session.locallySaved) {
        event.preventDefault();
        const status = document.getElementById('tSaveStatus');
        if (status) {
          status.textContent += ' Tetap di tryout agar jawaban tidak hilang saat kembali.';
          status.scrollIntoView({block: 'nearest'});
        }
        return;
      }
    }
    if (typeof closeTryout === 'function') closeTryout();
    else {
      overlay.close();
      syncNavigationCurrent();
    }
  });
}

if (drawer && burger) {
  drawer.addEventListener('close', () => {
    burger.setAttribute('aria-expanded', 'false');
    syncNavigationCurrent();
  });
  drawer.addEventListener('click', e => {
    if (e.target === drawer && e.clientX < drawer.getBoundingClientRect().left) drawer.close();
  });
}
buildMenu();
window.addEventListener('hashchange', buildMenu);
window.addEventListener('resize', syncNavigationCurrent);

const accountLink = document.getElementById('signIn');
if (accountLink && drawer) new MutationObserver(() => {
  const login = drawer.querySelector('[data-auth-link]');
  if (login) login.hidden = accountLink.hidden;
}).observe(accountLink, {attributes: true, attributeFilter: ['hidden']});

// Halaman bacaan juga menyediakan tautan masuk — TAPI hanya untuk tamu.
// 12-30 fix: logged-in users saw "Masuk" on every content page with no way
// to log out. Check the session; swap to a Keluar (logout) button when
// signed in, keep Masuk for guests.
const siteHeader = document.querySelector('body > header');
if (siteHeader && !siteHeader.querySelector('#signIn, a[href$="#login"]')) {
  const login = document.createElement('a');
  login.className = 'header-login';
  login.href = '/#login';
  login.textContent = 'Masuk';
  (siteHeader.querySelector('nav') || siteHeader).append(login);
  // (qwen+helium review: cookie-only sessions must also hit /api/me; re-read
  // the token inside handlers, guard double-taps)
  const meHeaders = () => {
    const h = {credentials: 'include'};
    const s = (localStorage.getItem('sess') || '').trim();
    if (s) h.headers = {'X-Session': s};
    return h;
  };
  fetch('https://api.luluscpns.biz.id/api/me', meHeaders())
    .then(r => (r.ok ? r.json() : null))
    .then(me => {
      if (!me || !me.chat_id) return;
      const out = document.createElement('button');
      out.type = 'button';
      out.className = 'header-login';
      out.id = 'logoutBtn';
      out.textContent = 'Keluar';
      out.onclick = async () => {
        if (out.disabled) return;
        out.disabled = true;
        const token = (localStorage.getItem('sess') || '').trim();
        try { await fetch('https://api.luluscpns.biz.id/api/logout', {method: 'POST', credentials: 'include', headers: token ? {'X-Session': token} : {}}); } catch {}
        try { localStorage.removeItem('sess'); sessionStorage.removeItem('me'); } catch {}
        location.reload();
      };
      login.replaceWith(out);
    })
    .catch(() => {});
}

const stickyNavigation = document.getElementById('appNav');
const connectionSpace = document.createElement('div');
connectionSpace.className = 'site-connection-space';
connectionSpace.hidden = true;
const connectionStatus = document.createElement('div');
connectionStatus.className = 'site-connection-status';
connectionStatus.setAttribute('role', 'status');
connectionStatus.setAttribute('aria-live', 'polite');
connectionStatus.setAttribute('aria-atomic', 'true');
connectionSpace.append(connectionStatus);
document.body.prepend(connectionSpace);

function updateAnchorOffset() {
  const statusHeight = connectionSpace.hidden ? 0 : Math.ceil(connectionStatus.getBoundingClientRect().height);
  const navHeight = stickyNavigation && window.getComputedStyle(stickyNavigation).position === 'sticky'
    ? Math.ceil(stickyNavigation.getBoundingClientRect().height) : 0;
  document.documentElement.style.setProperty('--connection-status-height', `${statusHeight}px`);
  document.documentElement.style.setProperty('--anchor-offset', `${statusHeight + navHeight + 16}px`);
}

function syncConnectionStatus(offline = navigator.onLine === false) {
  connectionSpace.hidden = !offline;
  const message = offline ? 'Koneksi internet terputus. Periksa koneksimu, lalu coba lagi.' : '';
  if (connectionStatus.textContent !== message) connectionStatus.textContent = message;
  updateAnchorOffset();
}

syncConnectionStatus();
window.addEventListener('offline', () => syncConnectionStatus(true));
window.addEventListener('online', () => syncConnectionStatus(false));
window.addEventListener('pageshow', () => {
  syncConnectionStatus();
  syncNavigationCurrent();
});
if (window.ResizeObserver) {
  const observer = new ResizeObserver(updateAnchorOffset);
  observer.observe(connectionStatus);
  if (stickyNavigation) observer.observe(stickyNavigation);
}
window.addEventListener('resize', updateAnchorOffset);
