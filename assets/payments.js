let chosenMonths = 1, chosenTier = 'pro';
const TIER_PRICE = {pro:30000, ultra:70000, max:150000};

function showPlans(me) {
  // Keep renewals and upgrades available to paid users.
  const pending = me.plan === 'free' && !!me.pending_payment;
  byId('pendArea').hidden = !pending;
  byId('planBtns').hidden = pending;
  byId('payArea').hidden = true;
  const notes = {
    max:'Kamu sudah <b>Paket Lulus</b> — semua fitur terbuka!',
    ultra:'Kamu sudah <b>Ultra</b> — naik ke Paket Lulus untuk 3 bulan + 4× tryout/hari.',
    pro:'Kamu sudah <b>Pro</b> — naik ke Ultra untuk SKB &amp; try-out SKB.'
  };
  byId('upNote').innerHTML = notes[me.plan] || '';
}

function pickPlan(m, tier) {
  chosenMonths = m;
  chosenTier = tier || 'pro';
  const labels = {max:'paket 3 bulan', ultra:'Ultra · 1 bln', pro:'Pro · 1 bln'};
  const total = TIER_PRICE[chosenTier] * chosenMonths;
  byId('amount').textContent = `Rp ${total.toLocaleString('id-ID')} (${labels[chosenTier]})`;
  byId('payArea').hidden = false;
  byId('proofFile').value = '';
  clearNotice(byId('payMsg'));
  clearNotice(byId('qrMsg'));
  const qr = byId('qrisImg');
  qr.onload = () => clearNotice(byId('qrMsg'));
  qr.onerror = () => showError(byId('qrMsg'), new Error('QRIS belum tampil. Muat ulang kode sebelum transfer.'), () => { qr.src = API + '/qris'; });
  qr.src = API + '/qris';
  jumpTo('payArea');
}

async function sendProof() {
  const f = byId('proofFile').files[0];
  const msg = byId('payMsg');
  if (!f) return showError(msg, new Error('Pilih foto bukti dulu ya.'));
  if (f.size > 8 * 1024 * 1024) return showError(msg, new Error('Foto terlalu besar. Pilih foto maksimal 8 MB, ya.'));
  const form = new FormData();
  form.append('months', chosenMonths);
  form.append('tier', chosenTier);
  form.append('photo', f);
  const buttons = document.querySelectorAll('#upgradeCard button');
  buttons.forEach(b => b.disabled = true);
  clearNotice(msg);
  msg.textContent = 'Mengirim bukti…';
  try {
    await api('/upgrade/photo', form, 'POST');
    byId('planBtns').hidden = byId('payArea').hidden = true;
    byId('pendArea').hidden = false;
    jumpTo('pendArea');
  } catch (e) { showError(msg, e); }
  finally { buttons.forEach(b => b.disabled = false); }
}
