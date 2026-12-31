/* /akun.html — account hub: tier, tryout history, drill snapshot, logout. */
(() => {
  const byId = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g,
    c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

  const PLAN_LABEL = {free: 'Gratis', pro: 'Pro', ultra: 'Ultra', max: 'Paket Lulus'};

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return isNaN(d) ? '—' : d.toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
  }

  async function api(path) {
    let session = '';
    try { session = localStorage.getItem('sess') || ''; } catch (e) {}
    const res = await fetch('https://api.luluscpns.biz.id' + path, {
      headers: {Accept: 'application/json', 'X-Session': session},
      credentials: 'include'});
    if (!res.ok) { const err = new Error('HTTP ' + res.status); err.status = res.status; throw err; }
    return res.json();
  }

  function renderTier(me) {
    const plan = (me.plan || 'free').toLowerCase();
    const label = PLAN_LABEL[plan] || plan;
    const box = byId('akunTier');
    let line = '<span class="cardTag">PAKET ANDA</span><h2>' + esc(label) + '</h2>';
    if (me.expires) line += '<p>Berlaku sampai ' + esc(fmtDate(me.expires)) + '</p>';
    line += '<div class="tier-grid">' +
      '<div><b>Streak check-in</b><span>' + esc(me.streak ?? 0) + ' hari</span></div>' +
      '<div><b>Kredit tryout</b><span>SKD ' + esc(me.credit_skd ?? 0) + ' · SKB ' + esc(me.credit_skb ?? 0) + '</span></div>' +
      '</div>';
    if (plan === 'free') line += '<a class="primary gold" href="/upgrade.html">Lihat paket upgrade</a>';
    box.innerHTML = line;
  }

  function renderTryouts(data) {
    const ul = byId('akunTryouts');
    if (data.has_active_session && data.active) {
      byId('akunResume').hidden = false;
      const a = data.active;
      byId('akunResumeMeta').textContent =
        (a.branch ? 'Tryout SKB · ' + a.branch : 'Tryout SKD') + ' · dimulai ' + fmtDate(a.started);
    }
    if (!data.history.length) {
      ul.innerHTML = '<li>Belum ada sesi tryout selesai. <a href="/tryout.html">Mulai tryout pertama</a>.</li>';
      return;
    }
    ul.innerHTML = data.history.map(h => {
      const kind = h.kind === 'SKB' ? 'Tryout SKB · ' + esc(h.branch) : 'Tryout SKD';
      const score = h.score == null ? '<span class="tl-score">Belum dinilai</span>'
        : '<span class="tl-score">' + esc(h.score) + ' / 550</span>';
      return '<li><span>' + esc(kind) + ' · ' + esc(fmtDate(h.started)) + '</span>' + score + '</li>';
    }).join('');
  }

  function renderDrill(data) {
    const box = byId('akunDrill');
    const rows = Object.entries(data.sections || {}).map(([sec, s]) =>
      '<li><span>' + esc(sec) + '</span><span>' +
      (s.accuracy == null ? 'Belum cukup data' : esc(s.accuracy) + '% akurat') +
      ' · ' + esc(s.attempts) + ' soal (30 hari)</span></li>').join('');
    const q = data.quota || {};
    const quota = q.unlimited ? 'Kuota drill: tanpa batas'
      : 'Kuota drill hari ini: ' + esc(q.used ?? 0) + ' / ' + esc(q.limit ?? 10);
    box.innerHTML = '<ul class="tl-list">' + rows + '</ul><p class="hint">' + quota +
      ' · <a href="/analisis.html">Lihat analisis lengkap</a></p>';
  }

  async function load(me) {
    try {
      if (byId('akunTier')) renderTier(me);
      const t = await api('/api/me/tryouts');
      if (byId('akunTryouts')) renderTryouts(t);
      if (byId('tHistory')) {
        const ul = byId('tHistory');
        ul.innerHTML = t.has_active_session
          ? '<li>Sesi tryout aktif — buka di atas untuk melanjutkan.</li>'
          : (t.history.length
             ? t.history.map(h => '<li><span>' + esc(h.kind === 'SKB' ? 'Tryout SKB · ' + esc(h.branch) : 'Tryout SKD') + ' · ' + esc(fmtDate(h.started)) + '</span>' + (h.score == null ? '<span class="tl-score">Belum dinilai</span>' : '<span class="tl-score">' + esc(h.score) + ' / 550</span>') + '</li>').join('')
             : '<li>Belum ada sesi tryout selesai.</li>');
      }
      const d = await api('/api/me/drill-stats');
      if (byId('akunDrill')) renderDrill(d);
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        if (byId('app')) byId('app').hidden = true;
        if (byId('login')) byId('login').hidden = false;
        if (byId('signIn')) byId('signIn').hidden = false;
        document.documentElement.classList.add('is-guest');
        return;
      }
      if (byId('akunTryouts')) byId('akunTryouts').innerHTML = '<li>Data akun belum bisa dimuat. Coba lagi sebentar.</li>';
      if (byId('tHistory')) byId('tHistory').innerHTML = '<li>Riwayat belum bisa dimuat. Coba lagi sebentar.</li>';
    }
  }

  byId('tStartBtn')?.addEventListener('click', () => startTryout());
  byId('tResumeBtn')?.addEventListener('click', () => startTryout());

  const logout = byId('akunLogout');
  if (logout) logout.addEventListener('click', () => {
    try { localStorage.clear(); } catch (e) {}
    document.cookie = 'cpns_session=; path=/; max-age=0';
    location.href = '/';
  });

  if (byId('akunTier') || byId('tHistory')) {
    window.loadAccountHub = load;
    boot();
  }
})();
