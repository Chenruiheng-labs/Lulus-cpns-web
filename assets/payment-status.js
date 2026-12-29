// /me exposes pending_payment plus last_payment (any status), so a rejected
// proof renders as 'rejected' instead of disappearing.
window.PaymentStatusUI = (() => {
  const stages = ['submitted', 'reviewing', 'active', 'rejected'];
  const messages = {
    submitted: 'Bukti pembayaran telah diajukan. Rincian tahap pemeriksaan belum tersedia.',
    reviewing: 'Bukti pembayaran sedang diperiksa admin.',
    active: 'Pembayaran disetujui dan paket telah diaktifkan.',
    rejected: 'Pengajuan pembayaran ditolak. Periksa keterangan admin sebelum mengajukan ulang.'
  };

  function render(payment) {
    const card = document.getElementById('pendArea');
    if (!card) return;
    const stage = payment?.unconfirmed ? null : payment?.stage;
    const known = stages.includes(stage);
    const note = document.getElementById('paymentStatusNote');
    if (!note) return;
    let check = document.getElementById('paymentRecheck');
    if (!check && typeof payment?.onCheck === 'function') {
      check = document.createElement('button');
      check.id = 'paymentRecheck';
      check.type = 'button';
      check.className = 'quiet';
      check.textContent = 'Periksa status pembayaran';
      note.after(check);
    }
    if (check) {
      check.hidden = typeof payment?.onCheck !== 'function';
      check.onclick = check.hidden ? null : payment.onCheck;
      check.disabled = !!payment?.checking;
    }
    note.textContent = payment?.message || (known ? messages[stage] : 'Status pembayaran belum dapat dipastikan.');
    card.querySelectorAll('[data-payment-stage]').forEach(item => {
      const current = known && item.dataset.paymentStage === stage;
      const submitted = known && item.dataset.paymentStage === 'submitted' && stage !== 'submitted';
      item.classList.toggle('is-complete', submitted);
      if (current) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
      item.querySelector('span').textContent = current ? 'Status saat ini' : submitted ? 'Sudah diajukan' : 'Belum diketahui';
    });
  }

  return {render};
})();
