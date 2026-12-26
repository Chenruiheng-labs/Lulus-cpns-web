// Shared by the completed tryout, its tab-local recap, and the topic analysis.
const SkdUI = (() => {
  const sections = ['TWK', 'TIU', 'TKP'];
  const tiuSlugs = new Set([
    'silogisme', 'penalaran-induktif', 'analitis', 'berhitung', 'deret-angka',
    'deret-angka-tabel', 'perbandingan-kuantitatif', 'soal-cerita', 'kecukupan-data',
    'analogi-gambar', 'serial-gambar', 'penalaran-matriks'
  ]);

  function observe(root) {
    if (!window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        target.classList.add('in-view');
        observer.unobserve(target);
      }
    });
    root.querySelectorAll('.diag-bar').forEach(bar => observer.observe(bar));
  }

  function latest() {
    try {
      const r = JSON.parse(sessionStorage.getItem('skdResult'));
      if (r && [r.total, r.maximum, r.answered, r.seconds, r.pg, r.needed, r.previous ?? 0].every(Number.isFinite)
          && r.rows.length && r.rows.every(row => sections.includes(row.name)
            && [row.points, row.max, row.attempts, row.pg].every(Number.isFinite))) return r;
    } catch { /* Storage can be unavailable in private browsing. */ }
    return null;
  }

  // The topic API mixes drills and tryouts. Keep its actual counts separate from exam scores.
  async function loadTopics() {
    const data = await api('/drill/weakness?bank=skd');
    return (Array.isArray(data.topics) ? data.topics : []).map(topic => {
      const name = String(topic.section).toUpperCase();
      const attempts = Number(topic.attempts) || 0;
      const max = 5 * attempts;
      const tag = String(topic.topic_tag || 'Topik lainnya');
      const weighted = name === 'TKP';
      const value = weighted ? topic.score_ratio : topic.accuracy;
      // Counts disambiguate 1% from 1/1. TKP uses 1–5 points per answer.
      const ratio = !weighted && Number.isFinite(topic.correct) ? topic.correct / attempts
        : !Number.isFinite(value) ? null : value <= 1 ? value : value / 100;
      const points = ratio == null || !attempts ? null : Math.min(max, Math.max(0,
        weighted ? Math.round(max * ratio) : 5 * Math.round(attempts * ratio)));
      return {name, tag, attempts, max, points, ratio: points == null ? null : points / max};
    }).filter(t => sections.includes(t.name)).sort((a, b) =>
      (a.ratio ?? 2) - (b.ratio ?? 2) || b.attempts - a.attempts || a.tag.localeCompare(b.tag));
  }

  function topicName(tag) {
    return tag.replace(/[_-]+/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
  }

  function drills(topics) {
    const targets = new Set();
    for (const t of topics) {
      if (t.name !== 'TIU' || t.attempts < 5 || t.ratio == null) continue;
      const slug = t.tag.trim().toLowerCase().replace(/[\s_-]+/g, '-').replace(/^tiu-/, '')
        .replace(/^(verbal|numerik|figural)-/, '').replace(/^penalaran-analitis$/, 'analitis')
        .replace(/^deret-angka-bentuk-tabel$/, 'deret-angka-tabel');
      if (tiuSlugs.has(slug)) targets.add(slug);
      if (targets.size === 3) break;
    }
    const choices = targets.size ? [...targets] : ['berhitung', 'silogisme', 'analogi-gambar'];
    return `<section class="reco-card">
      <h2>Tingkatkan area ini</h2>
      <p class="hint">${targets.size ? 'Prioritas TIU berdasarkan riwayat jawaban Anda.' : 'Pilih materi TIU untuk latihan berikutnya.'}</p>
      <div class="drill-links">${choices.map(slug =>
        `<a href="/latihan-tiu-${slug}.html">${topicName(slug)}</a>`).join('')}</div>
    </section>`;
  }

  function hero(r) {
    const status = r.history ? 'Latihan &amp; tryout' : r.short ? 'Sesi singkat'
      : r.needed ? `Tinggal ${r.needed} poin lagi menuju passing grade 💪`
      : r.total === r.pg ? 'Tepat di passing grade ✨' : 'Di atas passing grade ✨';
    let comparison = r.history ? 'Akumulasi poin dari seluruh materi yang dinilai.' : 'Hasil tryout SKD Anda';
    if (r.previous != null) {
      const gain = r.total - r.previous;
      comparison = gain > 0 ? `<strong>+${gain} poin</strong> dari tryout sebelumnya (${r.previous})`
        : gain === 0 ? `Skor Anda konsisten di ${r.total} poin.`
        : `Skor sebelumnya ${r.previous} · <strong>${-gain} poin lagi</strong> untuk menyamainya.`;
    }
    return `<section class="score-hero">
      <h2 class="score-label">Skor Anda</h2>
      <span class="score-status${r.needed && !r.short ? ' is-near' : ''}">${status}</span>
      <div class="score-total">${r.total} <small>/ ${r.maximum}</small></div>
      <div class="score-history">${comparison}</div>
    </section>`;
  }

  function tile(label, value, path, tone = '') {
    return `<div class="stat ${tone}"><strong><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${value}</strong><span>${label}</span></div>`;
  }

  function accuracy(r) {
    const binary = r.rows.filter(row => row.name !== 'TKP');
    const attempts = binary.reduce((sum, row) => sum + row.attempts, 0);
    const correct = binary.reduce((sum, row) => sum + row.points / 5, 0);
    const acc = attempts ? Math.round(100 * correct / attempts) : 0;
    const count = r.maximum / 5;
    const duration = r.seconds < 60 ? `${r.seconds} dtk` : `${Math.floor(r.seconds / 60)} mnt`;
    return `<section class="result-card accuracy-card" aria-label="Ringkasan jawaban">
      <div class="accuracy-summary">
        <div class="score-ring">
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="${acc} 100"/></svg>
          <strong>${attempts ? acc + '%' : '—'}</strong>Akurasi
        </div>
        <div><strong>${r.history ? count : r.answered + '/' + count} soal dijawab</strong>
          <p class="hint">Akurasi dihitung dari jawaban TWK dan TIU. TKP menggunakan poin.</p></div>
      </div>
      <div class="stat-trio">
        ${tile('Benar', correct, 'M4 12l5 5L20 6', 'stat-correct')}
        ${tile('Peluang meningkat', attempts - correct, 'M3 17l6-6 4 4 8-9m-7 0h7v7', 'stat-opportunity')}
        ${r.history ? tile('Soal TWK dan TIU', attempts, 'M5 3h14v18H5z M9 9h6m-6 5h6') : `
        ${tile('Belum dijawab', count - r.answered, 'M5 3h14v18l-7-4-7 4z', 'stat-opportunity')}
        ${tile('Durasi', duration, 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2')}`}
      </div>
    </section>`;
  }

  function scale(label, value, max, pg) {
    return `<div class="marker-scale" style="--pg:${100 * pg / max}%">
      <div class="marker-track" aria-hidden="true">
        <span class="marker-fill" style="width:${100 * value / max}%"><span class="marker-you"></span></span><i></i>
      </div>
      <div class="marker-ticks"><b>${label} ${value}</b><span class="marker-key">PG ${pg}</span><span>Maks ${max}</span></div>
    </div>`;
  }

  function distance(r) {
    if (r.history || r.short) return '';
    const gap = r.needed ? `Perlu +${r.needed} poin lagi — Anda dekat!`
      : r.total === r.pg ? 'Tepat di PG' : `+${r.total - r.pg} poin di atas PG`;
    // A total above 311 can still have a section to work on. Mark that section's own target.
    const scales = r.needed ? r.rows.filter(s => s.points < s.pg).map(s => scale(s.name, s.points, s.max, s.pg)).join('')
      : scale('Anda', r.total, r.maximum, r.pg);
    return `<section class="result-card pg-card">
      <div class="pg-heading"><strong>Jarak ke PG</strong><span class="score-gap">${gap}</span></div>${scales}
    </section>`;
  }

  function strip(row, focus = false) {
    const {name, tag, points, attempts, max, pg} = row;
    const weighted = name === 'TKP';
    const correct = points / 5;
    const value = points == null ? `${attempts} soal` : !attempts ? 'Belum dijawab'
      : weighted ? `${points} dari ${max} poin` : `${correct} benar · ${attempts - correct} peluang meningkat`;
    const percent = weighted ? 100 * points / max : attempts ? 100 * correct / attempts : 0;
    const detail = tag ? (attempts < 5 ? `${5 - attempts} soal lagi untuk melengkapi analisis topik ini.` : '')
      : (weighted ? `${attempts} soal dijawab` : `${points}/${max} poin`) + (pg && max >= pg ? ` · PG ${pg}` : '');
    return `<li data-section="${name}" class="${focus ? 'is-focus' : ''}${percent >= 80 ? ' is-strong' : ''}">
      <strong>${tag ? `<span class="cardTag">${name}</span> ${escT(topicName(tag))}` : name}</strong><span>${value}</span>
      ${points == null ? '' : `<div class="diag-bar" aria-hidden="true"><span style="width:${percent}%"></span></div>`}
      ${detail ? `<p class="hint">${detail}</p>` : ''}
    </li>`;
  }

  function summary(r) {
    return hero(r) + accuracy(r) + distance(r) + `<section class="result-card">
      <h2>Hasil per subtes</h2>
      <ol class="diag-bar-list">${r.rows.map(row => strip(row)).join('')}</ol>
    </section>`;
  }

  function showResult(box, report) {
    box.innerHTML = summary(report) + drills([]);
    observe(box);
    const card = box.querySelector('.reco-card');
    loadTopics().then(topics => {
      if (card.isConnected) card.outerHTML = drills(topics);
    }).catch(() => { /* Keep the general TIU choices when history is unavailable. */ });
  }

  function finish(box, res, skd, exam) {
    const {maximum, short, pg, needed} = skd;
    const rows = skd.sections.filter(([, , max]) => max).map(([name, points, max, pg]) => {
      const attempts = exam.sections.reduce((n, section, i) => n + (section === name && exam.answers[i] != null), 0);
      return {name, points: Number(points), max, pg, attempts};
    });
    const seconds = Math.floor((exam.finishedAt - exam.startedAt) / 1000);
    const report = {rows, maximum, short, pg, needed, seconds, answered: Number(res.answered), total: Number(res.total)};
    const last = latest();
    if (last && last.maximum === maximum && !short && !last.short) report.previous = last.total;
    try {
      sessionStorage.setItem('skdResult', JSON.stringify(report));
      byId('lastResult').hidden = false;
    } catch { /* The result dialog works without storage. */ }
    showResult(box, report);
  }

  const recap = document.getElementById('result-content');
  const link = document.getElementById('lastResult');
  if (recap || link) {
    const report = latest();
    if (link) link.hidden = !report;
    if (recap && report) showResult(recap, report);
  } else if (document.querySelector('.diag-bar')) {
    observe(document); // Static showcase
  }

  return {sections, observe, latest, loadTopics, topicName, drills, strip, summary, finish};
})();
