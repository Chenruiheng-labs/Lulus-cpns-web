let T = null;
const exam = byId('tryoutOverlay');
exam.addEventListener('cancel', e => {
  e.preventDefault();
  if (!byId('tScore').hidden) closeTryout();
});

function showTryoutLogin(msg) {
  byId('login').hidden = byId('signIn').hidden = false;
  msg.className = 'notice';
  msg.textContent = msg.id === 'startMsg'
    ? 'Masuk dulu untuk mulai tryout — lewat Telegram atau Google di pojok atas.'
    : 'Sesi login habis — masuk lagi untuk mengirim jawaban.';
  const login = document.createElement('button');
  login.type = 'button';
  login.className = 'primary gold';
  login.textContent = 'Masuk';
  login.addEventListener('click', () => {
    if (exam.open) {
      // The login widgets are inert behind a modal. Keep the answers and original deadline.
      clearInterval(T.timer);
      exam.close();
    }
    jumpTo('login');
  });
  msg.append(login);
  msg.scrollIntoView?.({block:'nearest'});
}

const qnav = byId('qnav'), qnavToggle = byId('qnavToggle');
function setQnavOpen(open) {
  qnav.hidden = !open;
  qnavToggle.setAttribute('aria-expanded', String(open));
}
qnavToggle?.addEventListener('click', () => {
  setQnavOpen(qnav.hidden);
  if (!qnav.hidden) qnav.scrollIntoView?.({block:'nearest'});
});

async function startTryout(branch) {
  const msg = byId('startMsg');
  clearNotice(msg);
  if (!sessTok()) return showTryoutLogin(msg);
  const button = document.querySelector('#tryoutCard button, #skbCard .gold');
  button.disabled = true;
  try {
    const s = branch ? await api('/skb/tryout/start', {branch}, 'POST') : await api('/tryout/start', {}, 'POST');
    try { sessionStorage.setItem('tryout', JSON.stringify(s)); } catch {}
    openTryout(s);
  } catch (e) {
    if (e.status === 401) return showTryoutLogin(msg);
    showError(msg, e);
  }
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
  if (qnav) {
    setQnavOpen(window.matchMedia('(min-width: 480px)').matches);
    qnav.replaceChildren(...s.questions.map((_, i) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.textContent = i + 1;
      chip.addEventListener('click', () => jumpTQ(i));
      return chip;
    }));
  }
  resumeTryout();
}
function resumeTryout() {
  if (!T || exam.open) return;
  clearNotice(byId('tMsg'));
  renderTQ();
  exam.showModal();
  T.timer = setInterval(tTick, 1000);
  tTick();
}
function tTick() {
  const seconds = Math.max(0, Math.ceil((T.deadline - Date.now()) / 1000));
  byId('tClock').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2,'0')}`;
  if (!seconds) {
    clearInterval(T.timer);
    finishTryout();
  }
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
  if (qnav) T.answers.forEach((answer, n) => {
    const chip = qnav.children[n];
    chip.classList.toggle('answered', answer !== null);
    chip.setAttribute('aria-current', n === i ? 'step' : 'false');
    chip.setAttribute('aria-label', `Soal ${n + 1}, ${answer !== null ? 'terjawab' : 'belum dijawab'}`);
  });
}
async function pickT(oi) {
  const i = T.q;
  if (T.answers[i] !== null || T.saving || T.finishing) return;
  if (!sessTok()) return showTryoutLogin(byId('tMsg'));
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
    if (e.status === 401) showTryoutLogin(byId('tMsg'));
    else showError(byId('tMsg'), e);
  } finally {
    session.saving = null;
    if (T === session && !session.finishing) renderTQ();
  }
}
function tNav(d) {
  if (!d) return finishTryout();
  jumpTQ(T.q + d);
}
function jumpTQ(next) {
  if (T.saving || T.finishing) return;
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
  if (!sessTok()) return showTryoutLogin(byId('tMsg'));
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
    if (e.status === 401) {
      if (Date.now() < session.deadline) session.timer = setInterval(tTick, 1000);
      return showTryoutLogin(byId('tMsg'));
    }
    const ended = e.status === 404;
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
  // Points earned beyond one threshold cannot replace points in another section.
  const needed = sections.reduce((sum, [, value, , pg]) => sum + Math.max(0, pg - value), 0);
  const pg = sections.reduce((sum, [, , , threshold]) => sum + threshold, 0);
  const maximum = sections.reduce((sum, [, , max]) => sum + max, 0);
  return {sections, pass: !short && needed === 0, maximum, short, needed, pg};
}

function resultCount(res) {
  const total = T?.questions?.length ?? T?.sections?.length ?? (res.branch ? 100 : 110);
  const answered = Math.max(0, Math.min(total, Number(res.answered) || 0));
  return `${answered}/${total}`;
}

function renderResult(box, res) {
  if (res.branch) {
    const breakdown = Object.entries(res.sections || {}).map(([k, v]) =>
      `<div class="stat"><span>${escT(k)}</span><b>${escT(v.ok)}/${escT(v.total)}</b></div>`).join('');
    box.innerHTML = `<div class="celebrate"><h2>Hasil Tryout SKB — ${escT(res.branch)}</h2>
      <b>${escT(res.score)} (${escT(res.pct)}%)</b></div>
      <div class="results">${breakdown || '<p class="empty">Rincian skor belum tersedia. Coba buka hasilnya lagi nanti.</p>'}</div>
      <p>Terjawab: <b>${resultCount(res)}</b> soal · skor tersimpan di dashboard.</p>`;
  } else {
    SkdUI.finish(box, res, skdResult(res), T);
  }
  const actions = document.createElement('div');
  actions.className = 'actions';
  if (!res.branch && typeof showShareCard === 'function') {
    const share = document.createElement('button');
    share.className = 'primary gold';
    share.textContent = 'Kartu Hasil';
    share.onclick = () => showShareCard(res);
    actions.append(share);
  }
  const close = document.createElement('button');
  close.className = 'primary';
  close.textContent = 'Tutup';
  close.onclick = closeTryout;
  actions.append(close);
  box.append(actions);
}
