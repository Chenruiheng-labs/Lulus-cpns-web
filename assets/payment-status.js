// UI contract only. The current /me response exposes pending_payment, which
// establishes submission but does not establish a review or payment decision.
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
    const stage = payment?.stage;
    if (!stages.includes(stage)) return;
    document.getElementById('paymentStatusNote').textContent = payment.message || messages[stage];
    card.querySelectorAll('[data-payment-stage]').forEach(item => {
      const current = item.dataset.paymentStage === stage;
      const submitted = item.dataset.paymentStage === 'submitted' && stage !== 'submitted';
      item.classList.toggle('is-complete', submitted);
      if (current) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
      item.querySelector('span').textContent = current ? 'Status saat ini' : submitted ? 'Sudah diajukan' : 'Belum diketahui';
    });
  }

  return {render};
})();
