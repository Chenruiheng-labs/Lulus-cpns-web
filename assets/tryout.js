let T = null;
const exam = byId('tryoutOverlay');
exam.addEventListener('cancel', e => {
  e.preventDefault();
  if (!byId('tScore').hidden) closeTryout();
});

async function startTryout(branch) {
  const msg = byId('startMsg');
  clearNotice(msg);
  const button = document.querySelector('#tryoutCard button, #skbCard .gold');
  button.disabled = true;
  try {
    const s = branch ? await api('/skb/tryout/start', {branch}, 'POST') : await api('/tryout/start', {}, 'POST');
    try { sessionStorage.setItem('tryout', JSON.stringify(s)); } catch {}
    openTryout(s);
  } catch (e) { showError(msg, e); }
  finally { button.disabled = false; }
}
function openTryout(s) {
  const startedAt = Date.now();
  T = {session:s.session, questions:s.questions, sections:s.sections, branch:s.branch,
    answers:new Array(s.questions.length).fill(null), startedAt, q:0, timer:null, minutes:s.minutes || 100,
    deadline:startedAt + (s.minutes || 100) * 60000};
  byId('tScore').hidden = true;
  byId('tQuiz').hidden = false;
  byId('tTitle').textContent = s.branch ? 'Try-out SKB' : 'Tryout CAT';
  byId('tTotal').textContent = s.questions.length;
  byId('progress').max = s.questions.length;
  clearNotice(byId('tMsg'));
  exam.showModal();
  renderTQ();
  T.timer = setInterval(tTick, 1000);
  tTick();
}
function tTick() {
  const seconds = Math.max(0, Math.ceil((T.deadline - Date.now()) / 1000));
  byId('tClock').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2,'0')}`;
  if (!seconds) finishTryout();
}
function renderTQ() {
  const i = T.q, q = T.questions[i];
  byId('tSec').textContent = T.sections[i];
  byId('tQnum').textContent = i + 1;
  renderStem(byId('tStem'), q);
  renderOptions(byId('tOpts'), q.options, pickT, 'tOpt');
  if (T.answers[i] !== null) {
    for (const b of byId('tOpts').children) b.disabled = true;
    markOption(byId('tOpts').children[T.answers[i]], 'picked');
  }
  const last = i === T.questions.length - 1;
  byId('tPrev').disabled = i === 0;
  byId('tNext').disabled = byId('tNextBtn').disabled = false;
  byId('tNext').hidden = !last;
  byId('tNextBtn').hidden = last;
  const done = T.answers.filter(a => a !== null).length;
  byId('progress').value = done;
  byId('tProg').textContent = `${done}/${T.questions.length} terjawab`;
}
async function pickT(oi) {
  const i = T.q;
  if (T.answers[i] !== null || T.saving || T.finishing) return;
  clearNotice(byId('tMsg'));
  T.answers[i] = oi;
  renderTQ();
  // Finish must wait for the last answer. Allow a retry only if saving failed.
  const session = T;
  for (const b of exam.querySelectorAll('.examNav button')) b.disabled = true;
  session.saving = api('/tryout/answer', {session:T.session, qnum:i + 1, item_id:T.questions[i].id, chosen:oi}, 'POST');
  try { await session.saving; }
  catch (e) {
    session.answers[i] = null;
    showError(byId('tMsg'), e);
  } finally {
    session.saving = null;
    if (T === session && !session.finishing) renderTQ();
  }
}
function tNav(d) {
  if (T.saving || T.finishing) return;
  if (!d) return finishTryout();
  const next = T.q + d;
  if (next < 0 || next >= T.questions.length) return;
  T.q = next;
  clearNotice(byId('tMsg'));
  renderTQ();
  exam.scrollTop = 0;
  byId('tStem').focus({preventScroll:true});
}
async function finishTryout() {
  const session = T;
  if (!session || session.finishing) return;
  const unanswered = session.answers.filter(a => a === null).length;
  if (Date.now() < session.deadline && unanswered && !confirm(`${unanswered} soal belum dijawab. Kumpulkan sekarang?`)) return;
  session.finishing = true;
  clearInterval(session.timer);
  session.finishedAt = Math.min(Date.now(), session.deadline);
  try {
    if (session.saving) await session.saving.catch(() => {});
    const res = await api('/tryout/finish/' + session.session);
    byId('tQuiz').hidden = true;
    const box = byId('tScore');
    box.hidden = false;
    renderResult(box, res);
    box.focus({preventScroll:true});
    exam.scrollTop = 0;
    try { sessionStorage.removeItem('tryout'); } catch {}
  } catch (e) {
    session.finishing = false;
    const ended = e.status === 404 || e.status === 401;
    if (ended || Date.now() >= session.deadline) {
      // The server may have closed the session while this tab was in the background.
      byId('tQuiz').hidden = true;
      const box = byId('tScore');
      box.hidden = false;
      box.innerHTML = '<h2>Hasil try-out belum bisa dibuka</h2><div role="status"></div><button class="primary" onclick="closeTryout()">Tutup</button>';
      showError(box.querySelector('[role="status"]'), e, ended ? null : finishTryout);
      box.focus();
    } else {
      showError(byId('tMsg'), e, finishTryout);
      session.timer = setInterval(tTick, 1000);
    }
  }
}
function closeTryout() {
  if (T?.timer) clearInterval(T.timer);
  exam.close();
  T = null;
  boot();
}

function skdResult(res) {
  // The finish response gives TKP's maximum. The exam itself carries the
  // actual section counts, including short sessions with missing sections.
  const maxPoints = (name, fallback) => Array.isArray(T?.sections)
    ? 5 * T.sections.filter(section => section === name).length : fallback;
  const sections = [
    ['TWK', res.twk, maxPoints('TWK', 150), 65],
    ['TIU', res.tiu, maxPoints('TIU', 175), 80],
    ['TKP', res.tkp, maxPoints('TKP', Number(res.tkp_max ?? 225)), 166]
  ];
  const short = sections.some(([, , max, threshold]) => max < threshold);
  const pass = !short && sections.every(([, points, , threshold]) => points >= threshold);
  const maximum = sections.reduce((sum, [, , max]) => sum + max, 0);
  return {sections, pass, maximum, short};
}

function resultCount(res) {
  const total = T?.questions?.length ?? T?.sections?.length ?? (res.branch ? 100 : 110);
  const answered = Math.max(0, Math.min(total, Number(res.answered) || 0));
  return `${answered}/${total}`;
}

function renderResult(box, res) {
  const skb = !!res.branch;
  const skd = skb ? null : skdResult(res);
  const sectionMarkup = skb
    ? Object.entries(res.sections || {}).map(([k, v]) =>
        `<div class="stat"><span>${escT(k)}</span><b>${escT(v.ok)}/${escT(v.total)}</b></div>`).join('')
    : skd.sections.map(([k, value, max, threshold]) =>
        `<div class="stat"><span>${k}</span><b>${escT(value)}/${max}</b>${max >= threshold ? `<span>Ambang ${threshold}</span>` : ''}</div>`).join('');
  const breakdown = sectionMarkup || '<p class="empty">Rincian skor belum tersedia. Coba buka hasilnya lagi nanti.</p>';
  const totalLabel = skb ? `${escT(res.score)} (${escT(res.pct)}%)` : `${escT(res.total)}/${skd.maximum}`;
  box.innerHTML = `<div class="celebrate"><h2>Hasil Tryout ${skb ? 'SKB — ' + escT(res.branch) : 'SKD'}</h2>
    <b>${totalLabel}</b></div>
    <div class="results${skb ? '' : ' skd'}">${breakdown}</div>
    ${skb ? '' : `<p>${skd.short ? 'Sesi singkat ini belum bisa dinilai dengan ambang SKD penuh.' : skd.pass ? 'Lolos ambang SKD!' : 'Belum lolos ambang — gas latihan lagi!'}</p>`}
    <p>Terjawab: <b>${resultCount(res)}</b> soal · skor tersimpan di dashboard${skb ? '' : ' &amp; leaderboard'}.</p>
    <div class="actions"><button class="primary" onclick="closeTryout()">Tutup</button></div>`;
  if (!skb && typeof showShareCard === 'function') {
    const share = document.createElement('button');
    share.className = 'primary gold';
    share.textContent = 'Kartu Hasil';
    share.onclick = () => showShareCard(res);
    box.querySelector('.actions').prepend(share);
  }
}
