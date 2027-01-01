// The API supplies a streak length, not a dated check-in history. Show the
// current run of seven days, with rewards at the actual multiples of 3 and 7.
function renderStreak(streak) {
  const start = Math.max(0, Math.floor((streak - 1) / 7) * 7);
  const days = byId('streakDays');
  days.replaceChildren();
  for (let day = start + 1; day <= start + 7; day++) {
    const tile = document.createElement('li');
    const earned = day <= streak;
    const rewards = [day % 3 ? '' : 'SKD', day % 7 ? '' : 'SKB'].filter(Boolean);
    tile.classList.toggle('earned', earned);
    tile.classList.toggle('reward', rewards.length > 0);
    tile.setAttribute('aria-label', `Hari ${day}, ${earned ? 'tercapai' : 'belum tercapai'} ${rewards.join(' dan ')}`);
    tile.innerHTML = `<b>${day}</b>${earned ? '' : rewards.length ? '' : '·'}`;
    days.append(tile);
  }
}

async function loadCheckin(message = '') {
  const box = byId('ciWeb'), button = byId('ciBtn');
  try {
    const s = await api('/checkin');
    renderStreak(s.streak);
    clearNotice(box);
    box.innerHTML = `${message ? escT(message) + '<br>' : ''}Streak: <b>${Number(s.streak) || 0} hari</b> · kupon SKD: <b>${Number(s.credit_skd) || 0}</b> · kupon SKB: <b>${Number(s.credit_skb) || 0}</b>`;
    button.disabled = s.checked_today;
    button.textContent = s.checked_today ? 'Sudah check-in hari ini' : 'Check-in Sekarang';
  } catch (e) { showError(box, e, loadCheckin); }
}
async function webCheckin() {
  const button = byId('ciBtn');
  button.disabled = true;
  try {
    const d = await api('/checkin', {}, 'POST');
    renderStreak(d.streak);
    button.textContent = 'Sudah check-in hari ini';
    await loadCheckin(d.msg);
  } catch (e) {
    button.disabled = false;
    showError(byId('ciWeb'), e);
  }
}
async function claimDay() {
  const button = byId('dayBtn'), msg = byId('dayMsg');
  button.disabled = true;
  try {
    const d = await api('/claim/day', {}, 'POST');
    clearNotice(msg);
    msg.textContent = d.msg;
    if (d.ok) {
      button.textContent = 'Terklaim';
      byId('planBadge').textContent = 'ULTRA';
    } else button.disabled = false;
  } catch (e) {
    button.disabled = false;
    showError(msg, e);
  }
}
async function claimTrialCard() {
  const button = byId('trialBtn'), msg = byId('trialMsg');
  button.disabled = true;
  let d;
  try {
    d = await api('/trial/claim', {}, 'POST');
  } catch (e) {
    button.disabled = false;
    showError(msg, e);
    return;
  }

  if (d.status === 'ok') {
    try {
      clearNotice(msg);
      msg.textContent = `${d.msg} Berlaku 3 hari.`;
      button.textContent = 'Terklaim';
      const badge = byId('planBadge');
      if (badge) badge.textContent = 'PRO';
    } catch {}
    try { await boot(); } catch {}
  } else {
    try {
      clearNotice(msg);
      msg.textContent = d.msg;
      if (d.status === 'ispro') button.textContent = 'Sudah PRO';
      else button.disabled = false;
    } catch {}
  }
}
function followBonusBookmark() {
  const id = location.hash.slice(1);
  const app = byId('app');
  if (app && byId(id) && ['trialCard', 'ultraCard'].includes(id) && !app.hidden) jumpTo(id);
}
window.addEventListener('hashchange', followBonusBookmark);
const bonusBookmarkApp = byId('app');
if (bonusBookmarkApp) {
  if (bonusBookmarkApp.hidden) {
    const bonusBookmarkObserver = new MutationObserver(() => {
      if (!bonusBookmarkApp.hidden) {
        followBonusBookmark();
        bonusBookmarkObserver.disconnect();
      }
    });
    bonusBookmarkObserver.observe(bonusBookmarkApp, {attributes: true, attributeFilter: ['hidden']});
  } else followBonusBookmark();
}

async function loadReferral() {
  try {
    const d = await api('/referral');
    byId('refLink').textContent = d.link;
    byId('refLinkWeb').textContent = 'https://luluscpns.biz.id/?ref=' + d.code;
    byId('refCount').textContent = d.invited;
    byId('refPro').textContent = d.paying;
    document.querySelectorAll('.links button').forEach(b => b.disabled = false);
    byId('claimBtn').hidden = !d.claimable_days;
    byId('claimBtn').textContent = `Klaim ${d.claimable_days} Hari Pro`;
  } catch (e) { showError(byId('refMsg'), e, loadReferral); }
}
function refUrl(which) {
  return byId(which ? 'refLinkWeb' : 'refLink').textContent;
}
async function copyRef(which) {
  const url = refUrl(which), message = byId('refMsg');
  clearNotice(message);
  try { await navigator.clipboard.writeText(url); }
  catch {
    const input = document.createElement('textarea');
    input.value = url;
    input.className = 'sr-only';
    document.body.append(input);
    input.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch {}
    input.remove();
    if (!copied) { prompt('Salin link ini untuk dibagikan ke teman:', url); return; }
  }
  message.textContent = 'Link dikopi! Tinggal share ke teman. ';
}
async function shareRef(which) {
  if (!navigator.share) return copyRef(which);
  try { await navigator.share({title:'Lulus CPNS', text:'Gas latihan, sat-set lulus!', url:refUrl(which)}); }
  catch (e) { if (e.name !== 'AbortError') return copyRef(which); }
}
async function claimDays() {
  byId('claimBtn').disabled = true;
  try {
    const d = await api('/referral/claim', {}, 'POST');
    byId('refMsg').textContent = ` ${d.claimed} hari PRO aktif! Sampai ${d.expires}`;
    boot();
  } catch (e) { showError(byId('refMsg'), e); }
  finally { byId('claimBtn').disabled = false; }
}

async function loadLeaderboard() {
  const box = byId('lead');
  try {
    const {leaders} = await api('/leaderboard');
    if (!leaders.length) {
      box.innerHTML = '<p class="empty">Belum ada skor — jadi yang pertama! <a href="/#tryoutCard">Mulai Tryout</a></p>';
      return;
    }
    const name = l => escT(l.id);  // 12-20: server now sends masked ids (bot censor parity)
    const top = leaders.slice(0,3).map(l => `<div class="stat"><b>#${Number(l.pos) || 0}</b>${name(l)}<br><span>${Number(l.score) || 0}/550</span></div>`);
    const rest = leaders.slice(3).map(l => `<div class="lead"><span>#${Number(l.pos) || 0} ${name(l)}</span><b>${Number(l.score) || 0}/550</b></div>`);
    box.innerHTML = `<div class="podium">${top.join('')}</div>${rest.join('')}`;
  } catch (e) { showError(box, e, loadLeaderboard); }
}

async function loadAffiliate() {
  const body = byId('affBody');
  try {
    const a = await api('/affiliate');
    byId('affForm').hidden = a.status !== 'none';
    if (a.status === 'none') {
      body.innerHTML = '<p>Belum terdaftar. Syarat: min 1.000 followers. Komisi 10% dari setiap orang yang Pro lewat kodemu!</p>';
      return;
    }
    const rp = n => 'Rp ' + n.toLocaleString('id-ID');
    let html = `<p>Status: <b>${escT(a.status)}</b> · Kode: <code>${escT(a.code)}</code></p>
      <p>Saldo: <b>${rp(a.balance)}</b> · Dibayar: ${rp(a.paid)} · ${escT(a.ewallet)}</p>`;
    if (a.commissions.length) html += '<p>Komisi terakhir: ' + a.commissions.map(c => `${rp(c.amount)} (${escT(c.ts)})`).join(', ') + '</p>';
    if (a.status === 'approved') html += '<button class="primary gold" onclick="affPayout()">Tarik komisi (min Rp 50rb, ≤24 jam)</button>';
    if (a.status === 'pending') html += '<p>Menunggu verifikasi admin — kirim screenshot profilmu ke bot ya!</p>';
    body.innerHTML = html;
  } catch (e) { showError(body, e, loadAffiliate); }
}
async function affSubmit() {
  try {
    const d = await api('/affiliate/signup', {
      followers: parseInt(byId('affFoll').value || '0'), social_link: byId('affLink').value,
      wallet_kind: byId('affWallet').value, wallet_number: byId('affWalletNo').value
    }, 'POST');
    byId('affMsg').textContent = d.msg;
    loadAffiliate();
  } catch (e) { showError(byId('affMsg'), e); }
}
async function affPayout() {
  try {
    const d = await api('/affiliate/payout', {}, 'POST');
    byId('affMsg').textContent = d.msg;
    loadAffiliate();
  } catch (e) { showError(byId('affMsg'), e); }
}
