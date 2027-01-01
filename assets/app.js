const API = 'https://api.luluscpns.biz.id/api';
const byId = id => document.getElementById(id);
const escT = s => String(s ?? '').replace(/[<>&"]/g, c => ({'<':'&lt;', '>':'&gt;', '&':'&amp;', '"':'&quot;'}[c]));
const VALID_PLANS = new Set(['free', 'pro', 'ultra', 'max']);
const GUEST_LOCKED_NAV = new Set(['tryout', 'practice', 'analysis']);

function syncGuestBottomNav(isGuest) {
  const nav = document.querySelector('.bottomnav, .mobile-site-nav');
  if (!nav) return;
  nav.querySelectorAll('a[data-site-destination] span').forEach(span => {
    const link = span.closest('a');
    if (!link || !GUEST_LOCKED_NAV.has(link.dataset.siteDestination)) return;
    const baseLabel = span.dataset.baseLabel || span.textContent.replace(/\s+🔒$/, '');
    span.dataset.baseLabel = baseLabel;
    span.textContent = isGuest ? `${baseLabel} 🔒` : baseLabel;
    link.classList.toggle('guest-locked', isGuest);
  });
}

function normalizePlan(value) {
  const plan = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return VALID_PLANS.has(plan) ? plan : 'free';
}

function showPlanFallbackNotice() {
  const box = byId('homeBootMsg') || byId('loginMsg') || byId('startMsg');
  if (!box) return;
  box.className = 'notice';
  box.textContent = 'Status paket belum tersedia. Sementara akun ditampilkan sebagai Free.';
}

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
      'Kuota drill gratis habis':'Kuota drill SKD hari ini sudah habis. Lihat paket untuk melanjutkan latihan.',
      'invalid choice':'Pilihan tidak dikenali. Pilih ulang jawabanmu, ya.',
      'invalid qnum':'Nomor soal tidak dikenali. Coba buka lagi try-out.',
      'session qids corrupt':'Sesi ini bermasalah dan tidak bisa disimpan. Mulai try-out baru, ya.'
    };
    const message = known[detail] || (path.startsWith('/auth/') && r.status === 403
      ? 'Login belum berhasil. Muat ulang halaman dan masuk lagi, ya.'
      : detail || 'Belum bisa memuat data. Coba lagi, ya.');
    const e = new Error(message);
    e.status = r.status;
    const remaining = r.headers.get('X-Drill-Remaining');
    if (r.status === 402 && remaining !== null && remaining !== '') {
      e.drillRemaining = remaining;
      e.message += ` Sisa kuota drill: ${remaining}.`;
    }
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

function showError(box, error, retry, options = {}) {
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
  if (options.scroll === true) {
    box.scrollIntoView?.({block:'nearest', inline:'nearest', behavior:'smooth'});
  }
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
  } catch (e) { showError(byId('loginMsg'), e, null, {scroll:true}); }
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
  try { sessionStorage.clear(); } catch {}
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

const UPGRADE_TIERS = new Set(['pro', 'ultra', 'max']);

function upgradePlanTarget() {
  if (!byId('login').hidden || byId('app').hidden) return 'login';
  if (byId('planBtns').hidden) return byId('pendArea').hidden ? 'upgradeCard' : 'pendArea';
  return 'payArea';
}

function syncUpgradePlanLinks() {
  if (!byId('upgradeCard')) return;
  const target = upgradePlanTarget();
  document.querySelectorAll('a[data-upgrade-tier]').forEach(link => {
    const tier = link.dataset.upgradeTier;
    if (!UPGRADE_TIERS.has(tier)) return;
    const url = new URL(location.href);
    url.searchParams.set('tier', tier);
    url.hash = target;
    link.href = url.pathname + url.search + url.hash;
  });
}

function selectUpgradePlan(event, tier) {
  if (event && (event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return true;
  if (!byId('upgradeCard') || !UPGRADE_TIERS.has(tier)) return true;
  const url = new URL(location.href);
  url.searchParams.set('tier', tier);
  url.hash = upgradePlanTarget();
  history.replaceState(history.state, '', url);
  syncUpgradePlanLinks();
  followBookmark();
  return false;
}

function followBookmark() {
  let id = location.hash.slice(1);
  if (byId('upgradeCard')) {
    const tier = new URLSearchParams(location.search).get('tier');
    if (UPGRADE_TIERS.has(tier)) {
      const target = upgradePlanTarget();
      if (target === 'payArea' && typeof pickPlan === 'function') {
        pickPlan(1, tier);
        // Consume only after selection; pending payments keep the intent.
        const url = new URL(location.href);
        url.searchParams.delete('tier');
        url.hash = 'payArea';
        history.replaceState(history.state, '', url);
      } else jumpTo(target === 'payArea' ? 'planBtns' : target);
      return;
    }
    if (id === 'login' && byId('login').hidden) {
      const target = upgradePlanTarget();
      id = target === 'payArea' ? 'planBtns' : target;
      const url = new URL(location.href);
      url.hash = id;
      history.replaceState(history.state, '', url);
    }
    if (['planBtns', 'payArea', 'pendArea'].includes(id) && !byId(id).getClientRects().length) {
      const target = upgradePlanTarget();
      id = target === 'payArea' ? 'planBtns' : target;
    }
  }
  if (!['drillCard','tryoutCard','faqCard','skbCard','refCard','checkinCard','upgradeCard','trialCard','ultraCard','affCard','login','planComparison','planBtns','payArea','pendArea','bonusPreview'].includes(id)) return;
  if (byId(id)) jumpTo(byId(id).getClientRects().length ? id : 'login');
}
window.addEventListener('hashchange', followBookmark);
// 12-30: bottom-nav "Akun" links to /#login — a same-hash tap fires no
// hashchange, so it looked dead (user report). Force the jump instead.
// 12-30b: generalized — Drill/Tryout nav links had the same dead-tap problem,
// and Drill routed to an SEO article instead of the interactive drill card.
// (review: modifier-key guard, same-page check, focus for a11y)
document.addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
  const a = e.target.closest('a[href$="#login"], a[href$="#drillCard"], a[href$="#tryoutCard"]');
  if (!a) return;
  // cross-page links must navigate natively — the target page's
  // followBookmark() handles the jump on load (helium review, High)
  if (a.origin !== location.origin || a.pathname !== location.pathname) return;
  const id = a.hash.slice(1);
  const target = byId(id);
  if (!target || target.hidden || !target.getClientRects().length) {
    // guest on this page: the app cards are hidden — land on the login card
    const login = byId('login');
    if (!login || a.hash === '#login') return;
    e.preventDefault();
    if (location.hash !== '#login') history.replaceState(history.state, '', '#login');
    login.scrollIntoView({behavior: 'smooth', block: 'start'});
    login.setAttribute('tabindex', '-1');
    login.focus({preventScroll: true});
    return;
  }
  e.preventDefault();
  if (location.hash !== a.hash) history.replaceState(history.state, '', a.hash);
  target.scrollIntoView({behavior: 'smooth', block: 'start'});
  target.setAttribute('tabindex', '-1');
  target.focus({preventScroll: true});
});

async function boot(pre) {
  // Double-boot guard (qwen+hydrogen e2e consult): concurrent callers
  // (pageboot.js + Telegram/Google auth + claimTrial) share one run.
  if (boot._inflight && !pre) return boot._inflight;
  const p = _bootRun(pre);
  if (!pre) {
    boot._inflight = p;
    try { await p; } finally { if (boot._inflight === p) boot._inflight = null; }
  }
  return p;
}
async function _bootRun(pre) {
  const homeBootMsg = byId('homeBootMsg');
  if (homeBootMsg) clearNotice(homeBootMsg);
  syncGuestBottomNav(document.documentElement.classList.contains('is-guest'));
  let me;
  try { me = pre || await api('/me'); }
  catch (e) {
    if (e.status !== 401 && e.status !== 403) {
      const notice = homeBootMsg && window.matchMedia('(max-width: 768px)').matches
        ? homeBootMsg : byId('loginMsg');
      showError(notice, e, () => boot());
    }
    document.documentElement.classList.add('is-guest');
    if (byId('login')) byId('login').hidden = false;
    // guest copy (verify round 1: helium Medium #1)
    const hc = byId('mobileHomeTitle'); if (hc) hc.textContent = 'Mulai latihanmu';
    const cl = byId('mobileContinueLabel'); if (cl) cl.textContent = 'Coba tryout pertama';
    const cs = byId('mobileContinueSub'); if (cs) cs.textContent = 'Gratis 1× per akun';
    syncGuestBottomNav(true);
    if (typeof resumeLocalTryout === 'function') await resumeLocalTryout(null);
    if (byId('guestCard')) {
      let done = false;
      try { done = localStorage.getItem('guestDone') === '1'; } catch {}
      if (!done && byId('guestCard').hidden) gLoad();
    }
    syncUpgradePlanLinks();
    followBookmark();
    return;
  }
  document.documentElement.classList.remove('is-guest');
    // restore logged-in copy (verify round 1)
    const hc2 = byId('mobileHomeTitle'); if (hc2) hc2.textContent = 'Ruang latihan Anda';
    const cl2 = byId('mobileContinueLabel'); if (cl2) cl2.textContent = 'Lanjut tryout';
    const cs2 = byId('mobileContinueSub'); if (cs2) cs2.textContent = '110 soal · 100 menit';
    if (byId('analysisGuest')) byId('analysisGuest').hidden = true;
    syncGuestBottomNav(false);
  byId('login').hidden = true;
  if (byId('guestCard')) byId('guestCard').hidden = true;
  byId('signIn').hidden = true;
  byId('app').hidden = false;
  // The CAT start card is public; its sibling cards require login.
  if (byId('drillCard')) byId('drillCard').hidden = byId('bankCard').hidden = false;
  if (byId('startMsg')) clearNotice(byId('startMsg'));
  const plan = normalizePlan(me?.plan);
  const invalidPlan = typeof me?.plan !== 'string'
    || !VALID_PLANS.has(me.plan.trim().toLowerCase());
  me = {...me, plan};
  const planBadge = byId('planBadge');
  if (planBadge) {
    planBadge.textContent = plan.toUpperCase();
    planBadge.hidden = false;
  }
  const logoutBtn = byId('logoutBtn');
  if (logoutBtn) logoutBtn.hidden = false;
  if (invalidPlan) showPlanFallbackNotice();
  trackWebRef();
  if (typeof loadAccountHub === 'function') loadAccountHub(me);
  if (byId('q')) loadQ();
  if (byId('skbBranch')) loadSkbBranches();
  if (byId('lead')) loadLeaderboard();
  if (byId('refLink')) loadReferral();
  if (byId('affBody')) loadAffiliate();
  if (byId('ciWeb')) loadCheckin();
  if (byId('upgradeCard')) {
    showPlans(me);
    syncUpgradePlanLinks();
  }
  followBookmark();
  if (typeof updateHomeScoreCard === 'function') updateHomeScoreCard(me);
  if (typeof resumeLocalTryout === 'function') await resumeLocalTryout(me);
}

// 12-30: the mobile home score card used to be static guest HTML — it never
// showed a logged-in user's latest tryout. Fill it from /api/me/last-tryout.
// (qwen+helium review: DOM-built nodes, numeric coercion, guard set on success)
let _homeScoreDone = false;
async function updateHomeScoreCard(me) {
  if (_homeScoreDone || !me || !me.chat_id) return;
  const card = document.querySelector('.mobile-app-score');
  if (!card) return;
  let res = null;
  try { res = await api('/me/last-tryout'); } catch { return; }
  if (!res || !res.has_result) { _homeScoreDone = true; return; }
  _homeScoreDone = true;
  const total = Math.max(0, Number(res.total) || 0);
  const maximum = Math.max(1, Number(res.maximum) || 550);
  const pgTotal = Math.max(1, Number(res.passing && res.passing.total) || 311);
  const empty = card.querySelector('.mobile-app-score-empty');
  if (empty) {
    empty.textContent = '';
    const strong = document.createElement('strong');
    strong.textContent = `${total} / ${maximum}`;
    const span = document.createElement('span');
    span.textContent = total >= pgTotal
      ? 'Hasil tryout terakhir Anda — di atas ambang lulus!'
      : `Hasil tryout terakhir Anda — tinggal ${pgTotal - total} poin lagi menuju ambang lulus.`;
    empty.append(strong, span);
  }
  const track = card.querySelector('.mobile-app-score-track');
  if (track) {
    const fill = track.querySelector('.mobile-app-score-track-fill');
    if (fill) fill.style.width = Math.min(100, Math.round(total / maximum * 100)) + '%';
    track.setAttribute('aria-label', `Skor terakhir ${total} dari ${maximum}, target passing grade kumulatif ${pgTotal}`);
  }
  // Per-subtes: match by label text, not DOM position (review: order-drift safe).
  const passing = res.passing || {};
  card.querySelectorAll('.mobile-app-thresholds > div').forEach(el => {
    const label = (el.querySelector('strong')?.textContent || '').trim().toLowerCase();
    const k = ({twk: 'twk', tiu: 'tiu', tkp: 'tkp'})[label];
    const span = el.querySelector('span');
    if (!k || !span || res.scores[k] == null) return;
    span.textContent = `${Number(res.scores[k]) || 0} / ${Number(passing[k]) || ''}`;
  });
  const prog = document.querySelector('.mobile-app-progress');
  if (prog && prog.querySelector('p')) {
    prog.querySelector('p').innerHTML = 'Progres dan skor Anda tersimpan di akun. Lihat rinciannya di <a href="/analisis"><strong>Analisis</strong></a>.';
  }
}

// The standalone analysis page has no pageboot script. Keep its API state
// honest by loading the weakness endpoint here and showing retry/login states.
async function loadAnalysisPage() {
  const root = byId('analysis-content');
  if (!root) return;
  const render = html => { root.innerHTML = html; };
  const ratio = value => {
    const n = Number(value);
    if (!Number.isFinite(n)) return null;
    return Math.min(1, Math.max(0, n > 1 ? n / 100 : n));
  };
  const load = async () => {
    render('<div class="card" role="status" aria-busy="true"><span class="cardTag">ANALISIS</span><h2>Memuat analisis…</h2><p>Riwayat jawaban sedang disiapkan.</p></div>');
    try {
      const data = await api('/drill/weakness?bank=skd');
      const topics = Array.isArray(data?.topics) ? data.topics : [];
      if (!topics.length) {
        render('<div class="card" role="status"><span class="cardTag">ANALISIS</span><h2>Belum ada data analisis</h2><p>Kerjakan drill atau tryout SKD terlebih dahulu. Setelah ada jawaban, prioritas topik akan tampil di sini.</p><a class="primary" href="/latihan-soal-skd.html">Mulai latihan</a></div>');
        return;
      }
      const rows = topics.map(topic => {
        const section = escT(String(topic.section || 'SKD').toUpperCase());
        const tag = escT(topic.topic_tag || 'Topik lainnya');
        const attempts = Math.max(0, Number(topic.attempts) || 0);
        const correct = Number.isFinite(Number(topic.correct)) ? Math.max(0, Number(topic.correct)) : null;
        const source = String(topic.section || '').toUpperCase() === 'TKP' ? topic.score_ratio : topic.accuracy;
        const fallback = source == null ? topic.score_ratio : source;
        const value = ratio(fallback);
        const percent = value == null ? null : Math.round(value * 100);
        const bar = percent == null ? '' : `<div class="diag-bar" aria-hidden="true"><span style="width:${percent}%"></span></div>`;
        const count = correct == null ? `${attempts} percobaan` : `${correct}/${attempts} benar`;
        const showBar = attempts >= 2;
        const status = showBar ? `${percent == null ? '' : `${percent}% · `}${count}` : `Belum cukup data (${attempts} percobaan)`;
        return `<li><strong><span class="cardTag">${section}</span> ${tag}</strong><span>${status}</span>${showBar ? bar : ''}</li>`;
      }).join('');
      render(`<div class="card"><span class="cardTag">ANALISIS</span><h2>Analisis kekuatan SKD</h2><p class="hint">Kemampuan per subtes dalam persentase. Semakin tinggi, semakin dekat ke ambang lulus.</p><ol class="diag-bar-list">${rows}</ol></div>`);
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        render('<div class="card notice" role="status"><span class="cardTag">ANALISIS</span><h2>Masuk untuk melihat analisis</h2><p>Sesi login diperlukan agar riwayat jawaban Anda aman.</p><a class="primary gold" href="/#login">Masuk / daftar</a></div>');
        return;
      }
      render('<div id="analysisError" class="card" role="status"><span class="cardTag">ANALISIS</span><h2>Analisis belum bisa dimuat</h2><p id="analysisErrorText"></p></div>');
      showError(byId('analysisErrorText'), error, load, {scroll:false});
    }
  };
  await load();
}

if (byId('analysis-content')) loadAnalysisPage();
