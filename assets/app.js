const API = 'https://api.luluscpns.biz.id/api';
const byId = id => document.getElementById(id);
const escT = s => String(s ?? '').replace(/[<>&"]/g, c => ({'<':'&lt;', '>':'&gt;', '&':'&amp;', '"':'&quot;'}[c]));

// Keep the current login usable in this tab if private mode blocks storage.
let sessionFallback = '';
function sessTok() {
  if (sessionFallback) return sessionFallback;
  try { return localStorage.getItem('sess') || ''; } catch { return ''; }
}
function saveSess(tok) {
  try { localStorage.setItem('sess', tok); sessionFallback = ''; }
  catch { sessionFallback = tok; }
}
async function api(path, body, method = 'GET', responseType = 'json', onHeaders) {
  const headers = {};
  const session = sessTok();
  if (session) headers['X-Session'] = session;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const r = await fetch(API + path, {method, credentials: 'include', headers, body});
  if (onHeaders) onHeaders(r.headers, r.ok);
  if (r.ok && responseType === 'blob') return r.blob();
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) {
    const detail = typeof data?.detail === 'string' ? data.detail : '';
    const known = {
      'item not found':'Soal ini sudah tidak tersedia. Ambil soal berikutnya, ya.',
      'Bank soal tidak tersedia':'Bank soal ini belum tersedia. Pilih formasi lain atau coba lagi nanti.',
      'Kamu punya try-out yang masih berjalan':'Masih ada try-out yang berjalan. Selesaikan dulu atau tunggu waktunya habis, ya.',
      "answer does not match this session's question":'Jawaban belum cocok dengan soal ini. Cek nomor soal lalu pilih lagi.',
      'tryout not found':'Sesi try-out tidak ditemukan. Buka try-out baru dari halaman latihan.',
      'session not found':'Hasil sesi belum tersedia. Coba buka kembali halaman latihan.',
      'Bukti bayar sudah diproses / tidak ada.':'Bukti ini sudah diproses. Muat ulang halaman untuk melihat status terbarunya.',
      'Waktu try-out sudah habis — jawaban tidak disimpan.':'Waktu habis. Jawaban yang sudah tersimpan tetap dihitung; buka hasil try-out untuk melihat nilaimu.',
      'Not Found':'Data ini tidak tersedia. Coba muat ulang halaman.',
      'not logged in':'Sesi login sudah berakhir. Masuk lagi untuk melanjutkan.',
      'session expired — login again':'Sesi login sudah berakhir. Masuk lagi untuk melanjutkan.',
      'too many requests':'Tunggu sebentar, lalu coba lagi, ya.',
      'invalid choice':'Pilihan tidak dikenali. Pilih ulang jawabanmu, ya.',
      'invalid qnum':'Nomor soal tidak dikenali. Coba buka lagi try-out.',
      'session qids corrupt':'Sesi ini bermasalah dan tidak bisa disimpan. Mulai try-out baru, ya.'
    };
    const message = known[detail] || (path.startsWith('/auth/') && r.status === 403
      ? 'Login belum berhasil. Muat ulang halaman dan masuk lagi, ya.'
      : detail || 'Belum bisa memuat data. Coba lagi, ya.');
    const e = new Error(message);
    e.status = r.status;
    throw e;
  }
  return data;
}

const imageRequests = new WeakMap();
async function loadApiImage(img, path, status, message) {
  const request = api(path, undefined, 'GET', 'blob');
  imageRequests.set(img, request);
  img.hidden = true;
  clearNotice(status);
  let url;
  try {
    const blob = await request;
    if (!img.isConnected || imageRequests.get(img) !== request) return;
    url = URL.createObjectURL(blob);
    img.src = url;
    await img.decode();
    if (imageRequests.get(img) === request) img.hidden = false;
  } catch (e) {
    if (!img.isConnected || imageRequests.get(img) !== request) return;
    showError(status, e.status === 401 ? e : new Error(message),
      () => loadApiImage(img, path, status, message));
  } finally {
    if (url) URL.revokeObjectURL(url);
    if (imageRequests.get(img) === request) imageRequests.delete(img);
  }
}

function showError(box, error, retry) {
  const message = error instanceof TypeError ? 'Koneksi terputus. Cek internetmu dan coba lagi, ya.' : error.message;
  box.classList.add('notice', 'error');
  box.textContent = message;
  if (error.status === 402) {
    const link = document.createElement('a');
    link.className = 'primary gold';
    link.href = '/upgrade';
    link.textContent = 'Lihat Paket';
    box.append(link);
  } else if (retry) {
    const button = document.createElement('button');
    button.className = 'quiet';
    button.textContent = 'Coba lagi';
    button.onclick = () => { clearNotice(box); retry(); };
    box.append(button);
  }
  box.scrollIntoView?.({block:'nearest'});
}
function clearNotice(box) {
  box.classList.remove('notice', 'error');
  box.textContent = '';
}
function skeleton(box) {
  clearNotice(box);
  box.setAttribute('aria-busy', 'true');
  box.innerHTML = '<div class="skeleton" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>';
}

window.onTelegramAuth = async user => {
  try {
    const res = await api('/auth/telegram', user, 'POST');
    saveSess(res.token || '');
    try { sessionStorage.setItem('me', JSON.stringify(res.user)); } catch {}
    boot();
  } catch (e) { showError(byId('loginMsg'), e); }
};

async function claimTrial() {
  if (!byId('login').hidden) return jumpTo('login');
  try {
    const r = await api('/trial/claim', {}, 'POST');
    alert(r.msg);
    boot();
  } catch (e) { alert(e.message); }
}
async function doLogout() {
  try { await api('/logout', {}, 'POST'); } catch {}
  sessionFallback = '';
  try { localStorage.removeItem('sess'); } catch {}
  try {
    sessionStorage.removeItem('me');
    sessionStorage.removeItem('skdResult');
  } catch {}
  try { localStorage.removeItem('luluscpns.tryout.v1'); } catch {}
  location.reload();
}
function botGo(payload) {
  window.open('https://t.me/Lulus_cpns_bot?start=' + payload, '_blank', 'noopener');
}

// Remember the landing link until the user's first authenticated visit.
try {
  const params = new URLSearchParams(location.search);
  const code = params.get('ref') || params.get('start');
  if (code?.startsWith('ref')) localStorage.setItem('webref', code.slice(0, 40));
} catch {}
async function trackWebRef() {
  try {
    const code = localStorage.getItem('webref');
    if (!code) return;
    await api('/referral/track', {code}, 'POST');
    localStorage.removeItem('webref');
  } catch { /* retry on the next authenticated visit */ }
}

function followBookmark() {
  const id = location.hash.slice(1);
  if (!['drillCard','tryoutCard','faqCard','skbCard','refCard','checkinCard','upgradeCard','trialCard','ultraCard','affCard','login','planComparison','bonusPreview'].includes(id)) return;
  if (byId(id)) jumpTo(byId(id).getClientRects().length ? id : 'login');
}
window.addEventListener('hashchange', followBookmark);

async function boot(pre) {
  let me;
  try { me = pre || await api('/me'); }
  catch (e) {
    if (e.status !== 401 && e.status !== 403) showError(byId('loginMsg'), e, () => boot());
    if (typeof resumeLocalTryout === 'function') await resumeLocalTryout(null);
    if (byId('guestCard')) {
      let done = false;
      try { done = localStorage.getItem('guestDone') === '1'; } catch {}
      if (!done && byId('guestCard').hidden) gLoad();
    }
    followBookmark();
    return;
  }
  byId('login').hidden = true;
  if (byId('guestCard')) byId('guestCard').hidden = true;
  byId('signIn').hidden = true;
  byId('app').hidden = false;
  // The CAT start card is public; its sibling cards require login.
  if (byId('drillCard')) byId('drillCard').hidden = byId('bankCard').hidden = false;
  if (byId('startMsg')) clearNotice(byId('startMsg'));
  byId('planBadge').textContent = me.plan.toUpperCase();
  byId('planBadge').hidden = byId('logoutBtn').hidden = false;
  trackWebRef();
  if (byId('q')) loadQ();
  if (byId('skbBranch')) loadSkbBranches();
  if (byId('lead')) loadLeaderboard();
  if (byId('refLink')) loadReferral();
  if (byId('affBody')) loadAffiliate();
  if (byId('ciWeb')) loadCheckin();
  if (byId('upgradeCard')) showPlans(me);
  followBookmark();
  if (typeof resumeLocalTryout === 'function') await resumeLocalTryout(me);
}
