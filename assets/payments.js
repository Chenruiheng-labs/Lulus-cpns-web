let paymentDraft = null;
const TIER_PRICE = {pro:30000, ultra:70000, max:150000};

function showPlans(me) {
  paymentDraft = null;
  const pending = !!me.pending_payment;
  window.PaymentStatusUI?.render(pending ? {stage: 'submitted'} : null);
  byId('proofFile').value = '';
  byId('pendArea').hidden = !pending;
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
}

function pickPlan(months, tier) {
  paymentDraft = null;
  if (byId('planBtns').hidden || !Object.hasOwn(TIER_PRICE, tier) || months !== 1) {
    byId('payArea').hidden = true;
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
