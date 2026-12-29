let paymentDraft = null;
const TIER_PRICE = {pro:30000, ultra:70000, max:79000}; // 12-29 promo: was 150000

function showPlans(me) {
  paymentDraft = null;
  const pending = !!me.pending_payment;
  // A rejected banner must not stick forever: dismiss is keyed by the
  // payment id, so a newer rejection still shows.
  let dismissed = null;
  try { dismissed = localStorage.getItem('luluscpns.dismissedPaymentId'); } catch { /* blocked */ }
  const rejected = !pending && me.last_payment?.status === 'rejected'
    && String(me.last_payment.id) !== dismissed;
  if (rejected) {
    const note = byId('paymentStatusNote');
    if (note && !byId('dismissRejected')) {
      const btn = document.createElement('button');
      btn.id = 'dismissRejected';
      btn.type = 'button';
      btn.textContent = 'Sembunyikan pemberitahuan ini';
      btn.onclick = () => {
        try { localStorage.setItem('luluscpns.dismissedPaymentId', String(me.last_payment.id)); } catch { /* blocked */ }
        byId('pendArea').hidden = true;
      };
      note.after(btn);
    }
  }
  window.PaymentStatusUI?.render(pending ? {stage: 'submitted'}
    : rejected ? {stage: 'rejected'} : null);
  byId('proofFile').value = '';
  byId('pendArea').hidden = !(pending || rejected);
  byId('planBtns').hidden = pending;
  byId('payArea').hidden = true;
  const comparisonLink = byId('planComparisonCta');
  if (comparisonLink) {
    comparisonLink.href = pending ? '#pendArea' : '#planBtns';
    comparisonLink.textContent = pending ? 'Lihat status pembayaran' : 'Pilih paket Pro atau Ultra';
  }
  const notes = {
    max:'Kamu sudah <b>Paket Lulus</b> — semua fitur terbuka!',
    ultra:'Kamu sudah <b>Ultra</b> — naik ke Paket Lulus untuk tryout SKD 10×/hari dan SKB 10×/hari selama 1 tahun.',
    pro:'Kamu sudah <b>Pro</b> — naik ke Ultra untuk SKB &amp; try-out SKB.'
  };
  byId('upNote').innerHTML = notes[me.plan] || '';
  // 12-29 fix: the public plan cards' CTAs are guest links (/ #login). For a
  // LOGGED-IN user that dumped them at the login section while already signed
  // in — reported as "the upgrade button doesn't work". Route them into the
  // real payment flow instead.
  if (me && me.chat_id) {
    const tierMap = {max: 1, ultra: 1, pro: 1};
    document.querySelectorAll('.public-plan[data-tier] a').forEach(a => {
      const tier = a.closest('.public-plan').dataset.tier;
      if (!Object.hasOwn(tierMap, tier)) return;
      a.href = '#planBtns';
      a.onclick = ev => { ev.preventDefault(); pickPlan(tierMap[tier], tier); };
    });
  }
}

function pickPlan(months, tier) {
  paymentDraft = null;
  if (byId('planBtns').hidden || !Object.hasOwn(TIER_PRICE, tier) || months !== 1) {
    byId('payArea').hidden = true;
    // 12-29 fix: never leave the tap silent. If a payment is pending (planBtns
    // hidden by showPlans), route the user to their payment status instead of
    // doing nothing — this was reported as "the upgrade button doesn't work".
    if (byId('planBtns').hidden) {
      const pend = byId('pendArea');
      if (pend && !pend.hidden) jumpTo('pendArea');
      else if (byId('payMsg'))
        showError(byId('payMsg'), new Error('Pembayaran sebelumnya masih diproses. Cek statusnya dulu ya.'));
    }
    return;
  }
  paymentDraft = {months, tier};
  const labels = {max:'paket 1 tahun', ultra:'Ultra · 1 bln', pro:'Pro · 1 bln'};
  const total = TIER_PRICE[tier] * months;
  byId('amount').textContent = `Rp ${total.toLocaleString('id-ID')} (${labels[tier]})`;
  byId('payArea').hidden = false;
  byId('proofFile').value = '';
  clearNotice(byId('payMsg'));
  loadApiImage(byId('qrisImg'), '/qris', byId('qrMsg'),
    'QRIS belum tampil. Muat ulang kode sebelum transfer.');
  jumpTo('payArea');
}

async function sendProof() {
  if (byId('sendBtn').disabled) return;
  if (!paymentDraft || byId('payArea').hidden) return jumpTo(byId('pendArea').hidden ? 'planBtns' : 'pendArea');
  const f = byId('proofFile').files[0];
  const msg = byId('payMsg');
  if (!f?.size) return showError(msg, new Error('Pilih foto bukti dulu ya.'));
  if (f.size > 8 * 1024 * 1024) return showError(msg, new Error('Foto terlalu besar. Pilih foto maksimal 8 MB, ya.'));
  const form = new FormData();
  form.append('months', paymentDraft.months);
  form.append('tier', paymentDraft.tier);
  form.append('photo', f);
  const buttons = document.querySelectorAll('#upgradeCard button');
  buttons.forEach(b => b.disabled = true);
  clearNotice(msg);
  msg.textContent = 'Mengirim bukti…';
  try {
    await api('/upgrade/photo', form, 'POST');
    paymentDraft = null;
    byId('proofFile').value = '';
    byId('planBtns').hidden = byId('payArea').hidden = true;
    byId('pendArea').hidden = false;
    window.PaymentStatusUI?.render({stage: 'submitted'});
    jumpTo('pendArea');
  } catch (e) { showError(msg, e, sendProof); }
  finally { buttons.forEach(b => b.disabled = false); }
}
