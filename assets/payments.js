let paymentDraft = null;
const PAYMENT_PLAN = Object.freeze({
  pro: Object.freeze({price: 30000, label: 'Pro · 1 bln', duration: '1 bulan'}),
  ultra: Object.freeze({price: 70000, label: 'Ultra · 1 bln', duration: '1 bulan'}),
  max: Object.freeze({price: 79000, label: 'Paket Lulus · 1 tahun', duration: '1 tahun'})
});
const TIER_PRICE = Object.freeze(Object.fromEntries(
  Object.entries(PAYMENT_PLAN).map(([tier, plan]) => [tier, plan.price])
));
// Client deadlines, not a promise about the server's processing time.
const PAYMENT_UPLOAD_TIMEOUT_MS = 30000;
const PAYMENT_STATUS_TIMEOUT_MS = 10000;
const PAYMENT_ATTEMPT_KEY = 'luluscpns.paymentAttempt.v1';
const paymentAttempts = new Map();
let paymentMe = null;
let paymentBusy = false;

function paymentAttemptKey(me) {
  const owner = me?.chat_id ?? me?.id;
  return owner == null ? PAYMENT_ATTEMPT_KEY : PAYMENT_ATTEMPT_KEY + ':' + encodeURIComponent(String(owner));
}

function readPaymentAttempt(key) {
  for (const candidate of new Set([key, PAYMENT_ATTEMPT_KEY])) {
    if (paymentAttempts.has(candidate)) return paymentAttempts.get(candidate);
    for (const storageName of ['localStorage', 'sessionStorage']) {
      let raw;
      try {
        raw = window[storageName]?.getItem(candidate);
      } catch { continue; }
      if (!raw) continue;
      let attempt = {key: candidate, invalid: true};
      try {
        const saved = JSON.parse(raw);
        const valid = saved?.version === 1 && (saved.baselineId === null || typeof saved.baselineId === 'string');
        if (valid) attempt = {...saved, key: candidate};
      } catch { /* A damaged receipt must not unlock a duplicate submission. */ }
      paymentAttempts.set(candidate, attempt);
      return attempt;
    }
  }
  return null;
}

function rememberPaymentAttempt(attempt) {
  paymentAttempts.set(attempt.key, attempt);
  const saved = JSON.stringify({version: 1, baselineId: attempt.baselineId, accepted: !!attempt.accepted});
  for (const storageName of ['localStorage', 'sessionStorage']) {
    try { window[storageName]?.setItem(attempt.key, saved); } catch { /* Keep the in-memory guard. */ }
  }
}

function clearPaymentAttempt(attempt) {
  paymentAttempts.delete(attempt.key);
  for (const storageName of ['localStorage', 'sessionStorage']) {
    try { window[storageName]?.removeItem(attempt.key); } catch { /* A stale guard is safer than a duplicate. */ }
  }
}

function paymentAttemptResolved(me, attempt) {
  if (attempt.invalid) return false;
  const stage = paymentStage(me);
  if (stage === 'submitted' || stage === 'reviewing') return true;
  const id = me?.last_payment?.id;
  return (stage === 'active' || stage === 'rejected') && id != null && String(id) !== attempt.baselineId;
}

async function paymentRequest(path, body, method = 'GET') {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error('Batas waktu koneksi pembayaran tercapai.');
      error.name = 'TimeoutError';
      reject(error);
      controller?.abort();
    }, method === 'POST' ? PAYMENT_UPLOAD_TIMEOUT_MS : PAYMENT_STATUS_TIMEOUT_MS);
  });
  const request = (async () => {
    const headers = {};
    const session = sessTok();
    if (session) headers['X-Session'] = session;
    const response = await fetch(API + path, {method, credentials: 'include', headers, body,
      ...(controller ? {signal: controller.signal} : {})});
    const data = await response.json().catch(() => null);
    if (!response.ok || !data || typeof data !== 'object' || Array.isArray(data)) {
      const error = new Error(typeof data?.detail === 'string' ? data.detail : 'Status pembayaran belum bisa dipastikan.');
      error.status = response.status;
      throw error;
    }
    return data;
  })();
  try { return await Promise.race([request, deadline]); }
  finally { clearTimeout(timer); }
}

function paymentUnknown(attempt, message) {
  paymentDraft = null;
  byId('planBtns').hidden = byId('payArea').hidden = true;
  byId('pendArea').hidden = false;
  const dismiss = byId('dismissRejected');
  if (dismiss) { dismiss.hidden = true; dismiss.onclick = null; }
  window.PaymentStatusUI?.render({unconfirmed: true, message: message || (attempt.accepted
    ? 'Bukti telah diterima. Periksa pembaruan status sebelum mengirim bukti lain.'
    : 'Hasil pengiriman belum dapat dipastikan. Periksa status sebelum mengirim ulang. Jika belum berubah, hubungi admin.'),
    onCheck: reconcilePayment, checking: paymentBusy});
  const link = byId('planComparisonCta');
  if (link) { link.href = '#pendArea'; link.textContent = 'Lihat status pembayaran'; }
}

function lockPaymentControls() {
  paymentBusy = true;
  const buttons = Array.from(document.querySelectorAll('#upgradeCard button'), button => [button, button.disabled]);
  buttons.forEach(([button]) => { button.disabled = true; });
  return () => {
    buttons.forEach(([button, disabled]) => { button.disabled = disabled; });
    paymentBusy = false;
    const check = byId('paymentRecheck');
    if (check) check.disabled = false;
  };
}

async function refreshPaymentOutcome(attempt) {
  const me = await paymentRequest('/me');
  const key = paymentAttemptKey(me);
  if (attempt.key !== key && attempt.key !== PAYMENT_ATTEMPT_KEY) {
    throw new Error('Masuk kembali ke akun pengirim untuk memeriksa pembayaran ini.');
  }
  if (paymentAttemptResolved(me, attempt)) clearPaymentAttempt(attempt);
  showPlans(me);
}

async function reconcilePayment() {
  if (paymentBusy) return;
  const unlock = lockPaymentControls();
  const attempt = readPaymentAttempt(paymentAttemptKey(paymentMe));
  try {
    if (attempt) await refreshPaymentOutcome(attempt);
    else showPlans(await paymentRequest('/me'));
  } catch (error) {
    if (attempt) paymentUnknown(attempt, 'Status pembayaran belum bisa diperiksa. Jangan kirim ulang; coba periksa status lagi atau hubungi admin.');
    else showError(byId('payMsg'), error, reconcilePayment, {scroll:true});
  } finally { unlock(); }
}

function paymentStage(me) {
  const payment = me?.last_payment && typeof me.last_payment === 'object' ? me.last_payment : null;
  const pending = me?.pending_payment && typeof me.pending_payment === 'object' ? me.pending_payment : null;
  const status = String(payment?.status || pending?.status || '').trim().toLowerCase();
  if (status === 'approved') return 'active';
  if (status === 'reviewing') return 'reviewing';
  if (status === 'rejected') return 'rejected';
  if (status === 'pending' || me?.pending_payment === true || pending) return 'submitted';
  return null;
}


function showPlans(me) {
  paymentMe = me;
  paymentDraft = null;
  const stage = paymentStage(me);
  const awaiting = stage === 'submitted' || stage === 'reviewing';
  // A rejected banner must not stick forever: dismiss is keyed by the
  // payment id, so a newer rejection still shows.
  let dismissed = null;
  try { dismissed = localStorage.getItem('luluscpns.dismissedPaymentId'); } catch { /* blocked */ }
  const rejectedId = me.last_payment?.id;
  const rejected = stage === 'rejected' && (rejectedId == null || String(rejectedId) !== dismissed);
  const note = byId('paymentStatusNote');
  let dismissButton = byId('dismissRejected');
  if (rejected && rejectedId != null && note && !dismissButton) {
    dismissButton = document.createElement('button');
    dismissButton.id = 'dismissRejected';
    dismissButton.type = 'button';
    dismissButton.textContent = 'Sembunyikan pemberitahuan ini';
    note.after(dismissButton);
  }
  if (dismissButton) {
    dismissButton.hidden = !rejected || rejectedId == null;
    // Rebind on every response: a reused button must target the active proof.
    dismissButton.onclick = rejected && rejectedId != null ? () => {
      try { localStorage.setItem('luluscpns.dismissedPaymentId', String(rejectedId)); } catch { /* blocked */ }
      byId('pendArea').hidden = true;
      const link = byId('planComparisonCta');
      if (link) { link.href = '#planBtns'; link.textContent = 'Pilih paket latihan'; }
    } : null;
  }
  window.PaymentStatusUI?.render(stage ? {stage} : null);
  byId('proofFile').value = '';
  const statusVisible = !!stage && (stage !== 'rejected' || rejected);
  byId('pendArea').hidden = !statusVisible;
  byId('planBtns').hidden = awaiting || stage === 'active';
  byId('payArea').hidden = true;
  const comparisonLink = byId('planComparisonCta');
  if (comparisonLink) {
    comparisonLink.href = statusVisible ? '#pendArea' : '#planBtns';
    comparisonLink.textContent = statusVisible ? 'Lihat status pembayaran' : 'Pilih paket latihan';
  }
  const notes = {
    max:'Kamu sudah <b>Paket Lulus</b> — semua fitur terbuka!',
    ultra:'Kamu sudah <b>Ultra</b> — naik ke Paket Lulus untuk tryout SKD 10×/hari dan SKB 10×/hari selama 1 tahun.',
    pro:'Kamu sudah <b>Pro</b> — naik ke Ultra untuk SKB &amp; try-out SKB.'
  };
  const plan = typeof normalizePlan === 'function' ? normalizePlan(me?.plan) : 'free';
  byId('upNote').innerHTML = notes[plan] || '';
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
  const attempt = readPaymentAttempt(paymentAttemptKey(me));
  if (attempt) {
    if (paymentAttemptResolved(me, attempt)) clearPaymentAttempt(attempt);
    else paymentUnknown(attempt);
  }
}

function pickPlan(months, tier) {
  if (paymentBusy) return;
  const attempt = readPaymentAttempt(paymentAttemptKey(paymentMe));
  if (attempt) { paymentUnknown(attempt); return; }
  paymentDraft = null;
  if (byId('planBtns').hidden || !Object.hasOwn(PAYMENT_PLAN, tier) || months !== 1) {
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
  const plan = PAYMENT_PLAN[tier];
  paymentDraft = {months: 1, tier};
  byId('amount').textContent = `Rp ${plan.price.toLocaleString('id-ID')} (${plan.label})`;
  byId('payArea').hidden = false;
  byId('proofFile').value = '';
  clearNotice(byId('payMsg'));
  loadApiImage(byId('qrisImg'), '/qris', byId('qrMsg'),
    'QRIS belum tampil. Muat ulang kode sebelum transfer.');
  jumpTo('payArea');
}

async function sendProof() {
  if (paymentBusy || byId('sendBtn').disabled) return;
  if (readPaymentAttempt(paymentAttemptKey(paymentMe))) return reconcilePayment();
  if (!paymentDraft || byId('payArea').hidden) return jumpTo(byId('pendArea').hidden ? 'planBtns' : 'pendArea');
  const draft = paymentDraft;
  if (draft.months !== 1 || !Object.hasOwn(PAYMENT_PLAN, draft.tier)) {
    paymentDraft = null;
    return showError(byId('payMsg'), new Error('Paket pembayaran tidak dikenali. Pilih ulang paketnya.'), null, {scroll:true});
  }
  const f = byId('proofFile').files[0];
  const msg = byId('payMsg');
  if (!f?.size) return showError(msg, new Error('Pilih foto bukti dulu ya.'), null, {scroll:true});
  if (f.size > 8 * 1024 * 1024) return showError(msg, new Error('Foto terlalu besar. Pilih foto maksimal 8 MB, ya.'), null, {scroll:true});
  const form = new FormData();
  // The server is the source of truth for amount_idr. The web sends only the
  // validated tier and months=1, while the amount shown above comes from the
  // same table used for validation.
  form.append('months', '1');
  form.append('tier', draft.tier);
  form.append('photo', f);
  const unlock = lockPaymentControls();
  let attempt = null;
  clearNotice(msg);
  msg.textContent = 'Memeriksa status pembayaran…';
  try {
    // A read-only preflight also catches another tab's already-pending proof.
    const me = await paymentRequest('/me');
    if (paymentAttemptKey(me) !== paymentAttemptKey(paymentMe)) {
      showPlans(me);
      return;
    }
    const existing = readPaymentAttempt(paymentAttemptKey(me));
    if (existing) {
      if (paymentAttemptResolved(me, existing)) clearPaymentAttempt(existing);
      showPlans(me);
      return;
    }
    const stage = paymentStage(me);
    if (stage === 'submitted' || stage === 'reviewing' || stage === 'active') {
      showPlans(me);
      return;
    }
    if (me.pending_payment !== false || (me.last_payment != null && stage !== 'rejected')) {
      throw new Error('Status pembayaran belum lengkap. Periksa status sebelum mengirim bukti.');
    }
    attempt = {key: paymentAttemptKey(me), baselineId: me.last_payment?.id == null ? null : String(me.last_payment.id)};
    rememberPaymentAttempt(attempt);
    msg.textContent = 'Mengirim bukti…';
    await paymentRequest('/upgrade/photo', form, 'POST');
    // Keep a receipt guard until /me confirms the new payment, including after reload.
    attempt.accepted = true;
    rememberPaymentAttempt(attempt);
    paymentDraft = null;
    byId('proofFile').value = '';
    byId('planBtns').hidden = byId('payArea').hidden = true;
    byId('pendArea').hidden = false;
    window.PaymentStatusUI?.render({stage: 'submitted', onCheck: reconcilePayment});
    jumpTo('pendArea');
  } catch (error) {
    const rejected = error.status >= 400 && error.status < 500 && ![408, 409, 429].includes(error.status);
    if (!attempt || rejected) {
      if (attempt) clearPaymentAttempt(attempt);
      showError(msg, error, reconcilePayment, {scroll:true});
    } else {
      paymentUnknown(attempt);
      try { await refreshPaymentOutcome(attempt); }
      catch { paymentUnknown(attempt, 'Status pembayaran belum bisa diperiksa. Jangan kirim ulang; coba periksa status lagi atau hubungi admin.'); }
      jumpTo('pendArea');
    }
  } finally { unlock(); }
}
