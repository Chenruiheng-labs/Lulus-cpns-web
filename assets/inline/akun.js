/* /akun.html + /tryout.html — account hub & launcher data (v4).
   One history renderer, per-section fault isolation, hub status line. */
(() => {
  const byId = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g,
    c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

  const PLAN_LABEL = {free: 'Gratis', pro: 'Pro', ultra: 'Ultra', max: 'Paket Lulus'};
  const API = 'https://api.luluscpns.biz.id';

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return isNaN(d) ? '—' : d.toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
  }
  function fmtTime(iso) {
    const d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'}).replace(':', '.');
  }

  async function api(path, opts) {
    let session = '';
    try { session = localStorage.getItem('sess') || ''; } catch (e) {}
    const res = await fetch(API + path, Object.assign({
      headers: {Accept: 'application/json', 'X-Session': session},
      credentials: 'include'}, opts || {}));
    if (!res.ok) { const err = new Error('HTTP ' + res.status); err.status = res.status; throw err; }
    return res.json();
  }

  function renderTier(me) {
    const box = byId('akunTier');
    if (!box) return;
    const plan = (me.plan || 'free').toLowerCase();
    const label = PLAN_LABEL[plan] || plan;
    let line = '<span class="cardTag">PAKET ANDA</span><h2>' + esc(label) + '</h2>';
    if (me.expires) line += '<p>Berlaku sampai ' + esc(fmtDate(me.expires)) + '</p>';
    line += '<div class="tier-grid">' +
      '<div><b>Check-in berturut-turut</b><span>' + esc(me.streak ?? 0) + ' hari</span></div>' +
      '<div><b>Kredit tryout</b><span>SKD ' + esc(me.credit_skd ?? 0) + ' · SKB ' + esc(me.credit_skb ?? 0) + '</span></div>' +
      '</div>';
    if (plan === 'free') line += '<a class="primary gold" href="/upgrade.html">Lihat paket upgrade</a>';
    box.innerHTML = line;
  }

  function renderResume(data) {
    const box = byId('akunResume');
    if (!box) return;
    if (data.has_active_session && data.active) {
      box.hidden = false;
      const a = data.active;
      byId('akunResumeMeta').textContent =
        (a.branch ? 'Tryout SKB · ' + a.branch : 'Tryout SKD') +
        ' · Dimulai pukul ' + fmtTime(a.started);
    } else {
      box.hidden = true;
    }
  }

  /* One history renderer: numeric score ONLY for done SKD with real marks. */
  function renderHistory(ul, rows, emptyHtml) {
    if (!ul) return;
    if (!rows.length) { ul.innerHTML = emptyHtml; return; }
    ul.innerHTML = rows.map(h => {
      const kind = h.kind === 'SKB' ? 'Tryout SKB · ' + esc(h.branch) : 'Tryout SKD';
      let when = esc(fmtDate(h.started));
      const sameDay = rows.filter(x => fmtDate(x.started) === fmtDate(h.started)).length > 1;
      if (sameDay) when = esc(fmtDate(h.started)) + ', ' + esc(fmtTime(h.started));
      let score;
      if (h.kind === 'SKD' && h.status === 'done' && Number.isFinite(h.score)) {
        score = '<span class="tl-score">' + esc(h.score) + ' / 550</span>';
      } else {
        score = '<span class="tl-score">Selesai</span>';
      }
      return '<li><span>' + kind + ' · ' + when + '</span>' + score + '</li>';
    }).join('');
  }

  function renderDrill(data) {
    const box = byId('akunDrill');
    if (!box) return;
    const rows = Object.entries(data.sections || {}).map(([sec, s]) => {
      const acc = s.accuracy == null ? 'Belum cukup data' : esc(s.accuracy) + '% akurat';
      const n = s.attempts ? esc(s.attempts) + ' soal dijawab' : 'Belum ada jawaban';
      return '<li><span>' + esc(sec) + '</span><span>' + acc + ' · ' + n + '</span></li>';
    }).join('');
    const q = data.quota || {};
    const quota = q.unlimited ? 'Kuota drill: tanpa batas'
      : 'Kuota drill hari ini: ' + esc(q.used ?? 0) + ' / ' + esc(q.limit ?? 10);
    box.innerHTML = '<ul class="tl-list">' + rows + '</ul><p class="hint">' + quota +
      ' · <a href="/analisis.html">Lihat analisis lengkap</a></p>';
  }

  function setStatus(msg, retryLabel, retryFn) {
    const st = byId('hubStatus');
    if (!st) return;
    if (!msg) { st.hidden = true; st.innerHTML = ''; return; }
    st.hidden = false;
    st.innerHTML = esc(msg) + (retryLabel ? ' <button type="button" class="quiet" id="hubRetry">' + esc(retryLabel) + '</button>' : '');
    if (retryLabel && retryFn) {
      const b = st.querySelector('#hubRetry');
      if (b) b.addEventListener('click', retryFn);
    }
  }

  function sectionError(id, msg) {
    const el = byId(id);
    if (!el) return;
    el.innerHTML = '<p>' + esc(msg) + ' <button type="button" class="quiet" data-retry="' + id + '">Coba lagi</button></p>';
  }

  let lastMe = null, lastTryouts = null;

  async function loadHistory() {
    try {
      const t = await api('/api/me/tryouts');
      lastTryouts = t;
      renderResume(t);
      renderHistory(byId('akunTryouts'), t.history,
        '<li>Belum ada hasil tryout.</li>');
      renderHistory(byId('tHistory'), t.history,
        '<li>Belum ada hasil tryout.</li>');
      // Per-page hints
      const ah = byId('akunTryouts');
      if (ah && ah.parentElement && !t.has_active_session) {
        const hint = ah.parentElement.querySelector('.hint');
        if (hint) hint.innerHTML = 'Semua riwayat di atas adalah sesi yang sudah selesai. <a href="/tryout.html">Buka halaman tryout</a>';
      }
      const th = byId('tHistory');
      if (th && th.parentElement) {
        const hint2 = th.parentElement.querySelector('.hint');
        if (hint2) hint2.innerHTML = 'Laporan akun Anda: <a href="/akun.html">Buka akun Anda</a>';
      }
      setStatus(null);
    } catch (e) {
      const loggedOut = e.status === 401 || e.status === 403;
      let msg;
      if (loggedOut) {
        msg = 'Sesi Anda berakhir. <button type="button" class="quiet" data-retry="reload">Muat ulang halaman</button>';
      } else {
        msg = 'Riwayat tryout belum dapat dimuat. <button type="button" class="quiet" data-retry="history">Coba lagi</button>';
      }
      if (byId('akunTryouts')) byId('akunTryouts').innerHTML = '<li>' + msg + '</li>';
      if (byId('tHistory')) byId('tHistory').innerHTML = '<li>' + msg + '</li>';
    }
  }

  async function loadDrill() {
    const box = byId('akunDrill');
    if (!box) return; // /tryout has no drill card
    try {
      const d = await api('/api/me/drill-stats');
      renderDrill(d);
    } catch (e) {
      if (e.status === 401 || e.status === 403) return;
      sectionError('akunDrill', 'Ringkasan latihan belum dapat dimuat.');
    }
  }

  // Delegated retry buttons
  document.addEventListener('click', ev => {
    const what = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-retry');
    if (!what) return;
    if (what === 'reload') location.reload();
    if (what === 'history') loadHistory();
    if (what === 'akunDrill') { byId('akunDrill').innerHTML = '<p>Memuat…</p>'; loadDrill(); }
  });

  function renderAuth(me) {
    document.documentElement.classList.remove('is-guest');
    if (byId('app')) byId('app').hidden = false;
    if (byId('login')) byId('login').hidden = true;
    setStatus(null);
    renderTier(me);
    loadHistory().catch(() => {});
    loadDrill();
  }

  // app.js boot() calls this after its own /api/me (sign-in, Telegram/Google).
  window.loadAccountHub = function (me) { renderAuth(me); };

  function renderGuest() {
    document.documentElement.classList.add('is-guest');
    if (byId('app')) byId('app').hidden = true;
    if (byId('login')) byId('login').hidden = false;
    setStatus(null);
  }

  async function load() {
    if (!byId('akunTier') && !byId('tHistory')) return; // page without hub DOM
    setStatus(byId('akunTier') ? 'Memuat akun Anda…' : 'Memuat tryout…');
    try {
      const me = await api('/api/me');
      renderAuth(me);
    } catch (e) {
      if (e.status === 401 || e.status === 403) { renderGuest(); return; }
      setStatus('Halaman belum dapat dimuat.', 'Coba lagi', () => { setStatus('Memuat…'); load(); });
    }
  }

  // Start/Resume buttons -> startTryout() (defined by tryout.js)
  const bind = (id, fn) => { const el = byId(id); if (el) el.addEventListener('click', fn); };
  bind('tStartBtn', () => startTryout());
  bind('tResumeBtn', () => startTryout());

  // Logout: server-side session kill first, then local cleanup.
  const logout = byId('akunLogout');
  if (logout) logout.addEventListener('click', async () => {
    logout.disabled = true;
    try { await api('/api/logout', {method: 'POST'}); } catch (e) { /* fail-open: local cleanup still runs */ }
    try { localStorage.clear(); sessionStorage.clear(); } catch (e) {}
    document.cookie = 'cpns_session=; path=/; max-age=0';
    location.href = '/';
  });

  load();
})();
