let T = null;
let tryoutOwner = null;
const LOCAL_TRYOUT = 'luluscpns.tryout.v1';
const exam = byId('tryoutOverlay');
const EMPTY_TRYOUT_COPY = 'Belum login atau belum ada tryout aktif yang bisa ditampilkan. Mulai dari halaman latihan untuk melanjutkan.';

function setTryoutView(view) {
  const empty = byId('tEmptyState');
  const quiz = byId('tQuiz');
  const score = byId('tScore');
  if (!empty || !quiz || !score) return;
  const quizVisible = view === 'quiz' && !!T;
  empty.hidden = quizVisible || view === 'score';
  quiz.hidden = !quizVisible;
  if (view !== 'score') score.hidden = true;
}

function focusTryoutDialog() {
  if (!exam?.open) return;
  const target = T && !byId('tQuiz')?.hidden ? byId('tStem') : byId('tEmptyReload');
  target?.focus({preventScroll: true});
}

// The dialog must never expose CAT controls before a valid session exists.
setTryoutView('empty');
exam.addEventListener('toggle', () => {
  if (exam.open) setTimeout(focusTryoutDialog, 0);
});
exam.addEventListener('cancel', event => {
  event.preventDefault();
  if (!byId('tScore').hidden) closeTryout();
  else showTryoutSubmit();
});

async function localTryoutOwner(me) {
  const id = me?.chat_id ?? me?.id;
  if (id != null) return 'account:' + String(id);
  // Scope the local copy to this login without duplicating its credential.
  const token = sessTok();
  if (!token || !window.crypto?.subtle) return 'browser';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return 'login:' + [...new Uint8Array(digest)].map(n => n.toString(16).padStart(2, '0')).join('');
}

function readLocalTryout() {
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_TRYOUT));
    if (!saved || saved.version !== 1 || !tryoutOwner || saved.owner !== tryoutOwner) return null;
    const count = saved.questions?.length;
    if (!count || !saved.session || !Array.isArray(saved.sections) || saved.sections.length !== count
        || !saved.questions.every(q => q && typeof q.stem === 'string' && Array.isArray(q.options))
        || !Array.isArray(saved.answers) || saved.answers.length !== count
        || !saved.answers.every((a, i) => a === null || (Number.isInteger(a) && a >= 0 && a < saved.questions[i].options.length))
        || !Array.isArray(saved.doubts) || saved.doubts.length !== count || !saved.doubts.every(v => typeof v === 'boolean')
        || !Array.isArray(saved.acknowledged) || saved.acknowledged.length !== count || !saved.acknowledged.every(v => typeof v === 'boolean')
        || !Number.isInteger(saved.q) || saved.q < 0 || saved.q >= count
        || !Number.isFinite(saved.startedAt) || !Number.isFinite(saved.deadline)
        || saved.deadline <= saved.startedAt) return null;
    if (saved.deadline <= Date.now()) {
      localStorage.removeItem(LOCAL_TRYOUT);
      return null;
    }
    return saved;
  } catch { return null; }
}

function forgetLocalTryout(session) {
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_TRYOUT));
    if (saved?.session === session.session && saved.owner === session.owner) localStorage.removeItem(LOCAL_TRYOUT);
    sessionStorage.removeItem('tryout');
  } catch { /* Storage can be blocked. */ }
}

function saveLocalTryout() {
  if (!T || T.complete) return;
  const {session, owner, questions, sections, branch, answers, doubts, acknowledged, q, startedAt, deadline, minutes} = T;
  if (!owner) {
    // Owner not resolved yet (e2e consult fix): PENDING, not "unavailable".
    // Retry once the owner resolves (resumeLocalTryout).
    T.locallySaved = undefined;
    T.localSavePending = true;
    updateTryoutSaveStatus();
    return;
  }
  T.localSavePending = false;
  try {
    localStorage.setItem(LOCAL_TRYOUT, JSON.stringify({version: 1, session, owner, questions, sections, branch,
      answers, doubts, acknowledged, q, startedAt, deadline, minutes}));
    T.locallySaved = true;
  } catch { T.locallySaved = false; }
  updateTryoutSaveStatus();
}

function updateTryoutSaveStatus() {
  if (!T) return;
  const pending = T.answers.filter((answer, i) => answer !== null && !T.acknowledged[i]).length;
  const saveLabel = T.locallySaved === true ? 'Tersimpan di perangkat ini.'
    : T.locallySaved === false ? 'Penyimpanan perangkat tidak tersedia. Salinan lokal belum tersimpan.'
    : 'Menyiapkan salinan lokal…';
  byId('tSaveStatus').textContent = (navigator.onLine === false ? 'Offline. ' : '')
    + saveLabel
    + (pending ? ` ${pending} jawaban belum dikonfirmasi server.` : '')
    + ' Jawaban dan tanda ragu-ragu tersimpan di server.';
}

let serverResume = null;

async function fetchServerResume() {
  const a = await api('/tryout/active');
  if (!a?.active) return a;
  const count = a.questions.length;
  const answers = new Array(count).fill(null);
  const acknowledged = new Array(count).fill(false);
  // Resume contract G2: /tryout/active answers keys and uncertain entries are
  // zero-based array indexes. POST /tryout/answer and /tryout/flag qnum stays
  // one-based, so the final question is index count - 1 and must be restored.
  for (const [qnum, chosen] of Object.entries(a.answers || {})) {
    const index = Number(qnum);
    if (!Number.isInteger(index) || index < 0 || index >= count) continue;
    if (!Number.isInteger(chosen) || chosen < 0 || chosen >= a.questions[index].options.length) continue;
    answers[index] = chosen;
    acknowledged[index] = true;
  }
  const doubts = new Array(count).fill(false);
  for (const qnum of a.uncertain || []) {
    const index = Number(qnum);
    if (Number.isInteger(index) && index >= 0 && index < count) doubts[index] = true;
  }
  // Server is authoritative for time left; never parse its naive deadline
  // in the browser timezone.
  // Time contract: remaining = deadline_ms - server_now_ms (epoch math,
  // timezone-free), ticked locally from receipt. remaining_seconds is the
  // same value for older clients. Never parse the naive deadline string.
  const remaining = Number.isFinite(a.deadline_ms) && Number.isFinite(a.server_now_ms)
    ? Math.max(0, a.deadline_ms - a.server_now_ms)
    : Number.isFinite(a.remaining_seconds) ? a.remaining_seconds * 1000 : 0;
  const deadline = Date.now() + remaining;
  const minutes = a.duration_minutes || (a.branch ? 90 : 100);
  return {...a, minutes, saved: {answers, doubts, acknowledged, q: 0,
    startedAt: deadline - minutes * 60000, deadline}};
}

async function resumeLocalTryout(me) {
  const owner = await localTryoutOwner(me).catch(() => null);
  tryoutOwner = owner;
  if (T && T.localSavePending) saveLocalTryout();
  if (T) {
    const session = T;
    if (!me || !session.awaitingLogin || session.complete) return;
    if (!owner || session.owner !== owner) {
      byId('login').hidden = byId('signIn').hidden = false;
      showError(byId('startMsg') || byId('loginMsg'),
        new Error('Masuk kembali dengan akun yang memulai tryout ini.'), null, {scroll:true});
      return;
    }
    session.awaitingLogin = false;
    showActiveTryout();
    try { await sendPendingTryoutAnswers(session); }
    catch (error) { if (T === session) showTryoutAnswerError(error); }
    return;
  }
  const saved = readLocalTryout();
  // Server is the source of truth. A local copy only wins when the server
  // cannot be asked (offline / older backend 404-405); a 409 BANK_CHANGED
  // or 401/500 must surface, never silently split into a fresh session.
  let a = null, serverError = null;
  const startBtn0 = byId('tStartBtn'), pendingMsg = byId('startMsg');
  const setPending = on => {
    if (startBtn0 && !T) startBtn0.disabled = on;
    if (pendingMsg && on && !pendingMsg.textContent) pendingMsg.textContent = 'Memeriksa sesi Anda…';
    if (pendingMsg && !on && pendingMsg.textContent === 'Memeriksa sesi Anda…') pendingMsg.textContent = '';
  };
  setPending(true);
  try { a = await fetchServerResume(); }
  catch (error) { serverError = error; }
  finally { setPending(false); }
  const olderBackend = serverError && (serverError.status === 404 || serverError.status === 405);
  if (saved && (olderBackend || serverError?.status === undefined
      || (a && !a.active))) {
    if (a && !a.active) {
      // Server says no live session (finished/expired elsewhere): the
      // local copy is stale, discard it instead of resurrecting it.
      try { localStorage.removeItem(LOCAL_TRYOUT); } catch { /* blocked */ }
    } else {
      openTryout(saved, saved);
      byId('tMsg').textContent = 'Sesi dilanjutkan dari perangkat ini. Waktu tetap dihitung sejak sesi dimulai.';
      if (navigator.onLine !== false) {
        try { await sendPendingTryoutAnswers(T); }
        catch (error) { showTryoutAnswerError(error); }
      }
      return;
    }
  }
  if (serverError?.status === 401) return;  // logged out: public card stays clean
  if (serverError && !olderBackend) {
    const msg = byId('startMsg');
    if (msg) msg.textContent = serverError.status === 409
      ? 'Bank soal berubah di tengah sesi. Sesi Anda tidak bisa dilanjutkan otomatis — hubungi admin, jangan mulai sesi baru dulu.'
      : 'Status sesi tryout belum bisa dicek ke server. Coba muat ulang halaman.';
    return;
  }
  const resumeBox = byId('tResumeBox');
  const startBtn = byId('tStartBtn');
  if (resumeBox) resumeBox.hidden = !a?.active;
  if (startBtn) startBtn.hidden = !!a?.active;
  if (a?.active) {
    serverResume = a;
    const meta = byId('tResumeMeta');
    if (meta) {
      const d = new Date(a.started);
      const when = isNaN(d) ? '' : ' · Dimulai pukul ' +
        d.toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'}).replace(':', '.');
      meta.textContent = (a.branch ? 'Tryout SKB · ' + a.branch : 'Tryout SKD') + when;
    }
    if (startBtn) startBtn.disabled = false;
    const pending = byId('startMsg');
    if (pending && pending.textContent === 'Memeriksa sesi Anda…') pending.textContent = '';
    if (resumeBox) return;
    const msg = byId('startMsg');
    if (msg) msg.textContent = 'Ada tryout yang masih berjalan. Klik Mulai Tryout untuk melanjutkan sesi yang sama.';
  } else if (a?.expired) {
    if (startBtn) startBtn.disabled = false;
    const msg = byId('startMsg');
    if (msg) msg.textContent = 'Sesi tryout sebelumnya sudah lewat deadline dan akan ditutup otomatis saat Anda mulai sesi baru.';
  } else {
    if (startBtn) startBtn.disabled = false;
    const pending = byId('startMsg');
    if (pending && pending.textContent === 'Memeriksa sesi Anda…') pending.textContent = '';
  }
}

function showTryoutLogin(msg) {
  byId('login').hidden = byId('signIn').hidden = false;
  msg.className = 'notice';
  msg.textContent = 'Masuk dulu untuk mulai tryout — lewat Telegram atau Google di pojok atas.';
  const login = document.createElement('button');
  login.type = 'button';
  login.className = 'primary gold';
  login.textContent = 'Masuk';
  login.addEventListener('click', () => {
    if (T && !T.complete) {
      // Keep answers, local copy and the original deadline while logging in.
      T.awaitingLogin = true;
      stopTryoutTimer(T);
      UiDialog.close(byId('tQuestionPanel'));
      UiDialog.close(byId('tSubmitDialog'));
      if (exam.open) exam.close();
    }
    jumpTo('login');
  });
  msg.append(login);
  msg.scrollIntoView?.({block:'nearest'});
}

async function startTryout(branch) {
  const msg = byId('startMsg');
  clearNotice(msg);
  const button = document.querySelector('#tryoutCard button, #skbCard .gold');
  if (T || button?.disabled) return;
  if (button) button.disabled = true;
  try {
    const saved = readLocalTryout();
    if (saved) return openTryout(saved, saved);
    if (!serverResume) {
      try {
        const a = await fetchServerResume();
        if (a?.active) serverResume = a;
      } catch (error) {
        // Only an older backend (404/405) may fall through to fresh start.
        // 409 BANK_CHANGED / 401 / 500 abort here: starting fresh would
        // burn quota and split the session state.
        if (error.status !== 404 && error.status !== 405) throw error;
      }
    }
    if (serverResume) {
      const a = serverResume;
      serverResume = null;
      openTryout(a, a.saved);
      byId('tMsg').textContent = 'Sesi dilanjutkan dari server. Jawaban dan tanda ragu-ragu Anda tersimpan.';
      return;
    }
    const s = branch ? await api('/skb/tryout/start', {branch}, 'POST') : await api('/tryout/start', {}, 'POST');
    openTryout(s);
  } catch (error) {
    if (error.status === 401) { showTryoutLogin(msg); return; }
    if (error.status >= 500 || error instanceof TypeError) {
      showTryoutEmptyState('Tryout belum bisa dibuka sekarang. Coba lagi dari tombol Mulai Tryout.');
      return;
    }
    showError(msg, error, null, {scroll:true});
  }
  finally { if (button) button.disabled = false; }
}

function openTryout(s, saved) {
  const validQuestions = s?.session != null && Array.isArray(s?.questions) && s.questions.length > 0
    && Array.isArray(s.sections) && s.sections.length === s.questions.length
    && s.questions.every(q => q && (typeof q.stem === 'string' && q.stem.trim()
      || (q.figural && q.id != null)) && Array.isArray(q.options) && q.options.length >= 2
      && q.options.every(option => typeof option === 'string' ? option.trim()
        : option && typeof option.text === 'string' && option.text.trim()));
  if (!validQuestions) {
    showTryoutEmptyState();
    return;
  }
  const startedAt = saved?.startedAt ?? Date.now();
  stopTryoutTimer(T);
  T = {session: s.session, owner: tryoutOwner, questions: s.questions, sections: s.sections, branch: s.branch,
    answers: saved?.answers ?? new Array(s.questions.length).fill(null),
    doubts: saved?.doubts ?? new Array(s.questions.length).fill(false),
    acknowledged: saved?.acknowledged ?? new Array(s.questions.length).fill(false),
    startedAt, q: saved?.q ?? 0, timer: null, minutes: s.minutes || 100,
    deadline: saved?.deadline ?? startedAt + (Number.isFinite(s.deadline_ms)
        && Number.isFinite(s.server_now_ms)
      ? Math.max(0, s.deadline_ms - s.server_now_ms)
      : Number.isFinite(s.remaining_seconds)
        ? s.remaining_seconds * 1000 : (s.minutes || 100) * 60000)};
  showActiveTryout();
}

function stopTryoutTimer(session) {
  if (session?.timer != null) {
    clearInterval(session.timer);
    session.timer = null;
  }
}

function showActiveTryout() {
  if (!T || T.complete) return;
  stopTryoutTimer(T);
  setTryoutView('quiz');
  byId('tTitle').textContent = T.branch ? 'Tryout SKB' : 'Tryout CAT';
  byId('tTotal').textContent = T.questions.length;
  byId('progress').max = T.questions.length;
  clearNotice(byId('tMsg'));
  clearNotice(byId('tSubmitMsg'));
  if (!exam.open) exam.showModal();
  syncTryoutNavigation(true);
  renderTQ();
  saveLocalTryout();
  T.timer = setInterval(tTick, 1000);
  tTick();
  byId('tStem').focus({preventScroll: true});
}

function showTryoutEmptyState(copy = EMPTY_TRYOUT_COPY) {
  stopTryoutTimer(T);
  T = null;
  const message = byId('tEmptyState')?.querySelector('p');
  if (message) message.textContent = copy;
  setTryoutView('empty');
  if (!exam.open) exam.showModal();
  syncTryoutNavigation(true);
  focusTryoutDialog();
}

function syncTryoutNavigation(open) {
  if (typeof window.syncNavigationCurrent === 'function') {
    window.syncNavigationCurrent();
    return;
  }
  const pageNav = document.querySelector('.mobile-site-nav');
  const examNav = document.querySelector('.mobile-exam-nav');
  const examLink = examNav?.querySelector('[data-tryout-current]');
  if (open) {
    pageNav?.querySelectorAll('[aria-current="page"]').forEach(link => link.removeAttribute('aria-current'));
    examNav?.querySelectorAll('[aria-current="page"]').forEach(link => link.removeAttribute('aria-current'));
    examLink?.setAttribute('aria-current', 'page');
  } else {
    examLink?.removeAttribute('aria-current');
    const pageCurrent = pageNav?.querySelector('[data-page-current="true"]');
    pageCurrent?.setAttribute('aria-current', 'page');
  }
}

exam.addEventListener('close', () => syncTryoutNavigation(false));

function tryoutTimeLeft() {
  const seconds = Math.max(0, Math.ceil((T.deadline - Date.now()) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function tTick() {
  if (!T || T.complete) return;
  byId('tClock').textContent = tryoutTimeLeft();
  if (byId('tSubmitDialog').open) byId('tSubmitTime').textContent = tryoutTimeLeft();
  if (Date.now() >= T.deadline && !T.expiryHandled) {
    T.expiryHandled = true;
    finishTryout();
  }
}

function updateTryoutOverview() {
  if (!T) return;
  const done = T.answers.filter(answer => answer !== null).length;
  const doubts = T.doubts.filter(Boolean).length;
  byId('progress').value = done;
  byId('tProg').textContent = `${done}/${T.questions.length} terjawab · ${doubts} ragu-ragu`;
  const mark = byId('tDoubt');
  mark.setAttribute('aria-pressed', String(T.doubts[T.q]));
  mark.textContent = T.doubts[T.q] ? 'Hapus Tanda Ragu-ragu' : 'Tandai Ragu-ragu';
  mark.disabled = !!T.finishing || Date.now() >= T.deadline;
  document.querySelectorAll('.tDoubtNav').forEach(btn => {
    btn.setAttribute('aria-pressed', String(T.doubts[T.q]));
    btn.textContent = T.doubts[T.q] ? 'Hapus ragu' : 'Ragu-ragu';
    btn.disabled = mark.disabled;
  });
  if (byId('tQuestionPanel').open) renderQuestionGrid();
  if (byId('tSubmitDialog').open) updateTryoutSummary();
  updateTryoutSaveStatus();
}

function renderTQ() {
  const i = T.q, q = T.questions[i];
  const section = String(T.sections[i] ?? '').trim();
  byId('tSec').textContent = section;
  byId('tSec').hidden = !section;
  byId('tQnum').textContent = i + 1;
  renderStem(byId('tStem'), q);
  renderOptions(byId('tOpts'), q.options, pickT, 'tOpt');
  const locked = T.answers[i] !== null || T.finishing || Date.now() >= T.deadline;
  for (const button of byId('tOpts').children) button.disabled = !!locked;
  if (T.answers[i] !== null) markOption(byId('tOpts').children[T.answers[i]], 'picked');
  const last = i === T.questions.length - 1;
  byId('tPrev').disabled = i === 0 || !!T.finishing;
  byId('tNext').disabled = byId('tNextBtn').disabled = !!T.finishing;
  byId('tNext').hidden = !last;
  byId('tNextBtn').hidden = last;
  byId('tSubmitOpen').disabled = !!T.finishing;
  updateTryoutOverview();
}

async function sendPendingTryoutAnswers(session) {
  if (session.saving) return session.saving;
  session.saving = (async () => {
    let i;
    while ((i = session.answers.findIndex((answer, index) => answer !== null && !session.acknowledged[index])) !== -1) {
      if (Date.now() >= session.deadline) return;
      if (navigator.onLine === false) throw new TypeError('Offline');
      const ack = await api('/tryout/answer', {session: session.session, qnum: i + 1, item_id: session.questions[i].id,
        chosen: session.answers[i]}, 'POST');
      // First answer wins server-side: adopt what the server actually
      // holds if this send was a replay of a different choice.
      if (Number.isInteger(ack?.saved_choice)) session.answers[i] = ack.saved_choice;
      session.acknowledged[i] = true;
      if (T === session) saveLocalTryout();
    }
  })();
  try { await session.saving; }
  finally {
    session.saving = null;
    if (T === session) updateTryoutOverview();
  }
}

function showTryoutAnswerError(error) {
  if (!T || T.complete) return;
  const message = new Error('Jawaban belum dikonfirmasi server. '
    + (T.locallySaved ? 'Salinan jawaban tetap tersimpan di perangkat ini. ' : '')
    + 'Periksa koneksi lalu coba kirim lagi.');
  message.status = error.status;
  showError(byId('tMsg'), message, async () => {
    try { await sendPendingTryoutAnswers(T); }
    catch (retryError) { showTryoutAnswerError(retryError); }
  }, {scroll:true});
}

async function pickT(choice) {
  const session = T;
  if (!session || session.answers[session.q] !== null || session.finishing || Date.now() >= session.deadline) return;
  clearNotice(byId('tMsg'));
  session.answers[session.q] = choice;
  saveLocalTryout();
  renderTQ();
  byId('tStem').focus({preventScroll: true});
  try { await sendPendingTryoutAnswers(session); }
  catch (error) { if (T === session) showTryoutAnswerError(error); }
}

function goToTryoutQuestion(index) {
  if (!T || T.finishing || index < 0 || index >= T.questions.length) return;
  T.q = index;
  saveLocalTryout();
  renderTQ();
  UiDialog.close(byId('tQuestionPanel'));
  UiDialog.close(byId('tSubmitDialog'));
  exam.scrollTop = 0;
  byId('tStem').focus({preventScroll: true});
}

function tNav(delta) {
  if (!T || T.finishing) return;
  if (!delta) return showTryoutSubmit();
  goToTryoutQuestion(T.q + delta);
}

function toggleTryoutDoubt() {
  if (!T || T.finishing || Date.now() >= T.deadline) return;
  T.doubts[T.q] = !T.doubts[T.q];
  saveLocalTryout();
  updateTryoutOverview();
  // Persist server-side too, serialized so rapid toggles cannot land out
  // of order; one retry, then say so instead of pretending it saved.
  const session = T, qnum = T.q + 1, uncertain = T.doubts[T.q];
  session.flagQueue = (session.flagQueue || Promise.resolve()).then(async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await api('/tryout/flag', {session: session.session, qnum, uncertain}, 'POST');
        return;
      } catch { if (attempt === 1 && T === session && !session.complete) {
        byId('tMsg').textContent = 'Tanda ragu-ragu tersimpan di perangkat ini, belum terkonfirmasi server.';
      } }
    }
  });
}

function tryoutReturnFocus() {
  return byId(byId('tQuiz').hidden ? 'tScore' : 'tStem');
}

function renderQuestionGrid() {
  const grid = byId('tQuestionGrid');
  grid.replaceChildren();
  T.questions.forEach((question, i) => {
    const answered = T.answers[i] !== null;
    const active = T.q === i;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'question-number' + (answered ? ' is-answered' : '') + (T.doubts[i] ? ' is-doubt' : '');
    button.setAttribute('aria-label', `Soal ${i + 1}, ${active ? 'aktif, ' : ''}${answered ? 'dijawab' : 'kosong'}${T.doubts[i] ? ', ragu-ragu' : ''}`);
    if (active) button.setAttribute('aria-current', 'true');
    button.innerHTML = `<b aria-hidden="true">${i + 1}</b><span aria-hidden="true">${T.doubts[i] ? 'Ragu' : answered ? 'Dijawab' : 'Kosong'}</span><small aria-hidden="true">${active ? 'Aktif' : '&nbsp;'}</small>`;
    button.onclick = () => goToTryoutQuestion(i);
    grid.append(button);
  });
}

function showTryoutQuestions() {
  if (!T || T.finishing) return;
  renderQuestionGrid();
  UiDialog.open(byId('tQuestionPanel'), tryoutReturnFocus);
}

function updateTryoutSummary() {
  const answered = T.answers.filter(answer => answer !== null).length;
  const empty = T.questions.length - answered;
  byId('tSubmitAnswered').textContent = answered;
  byId('tSubmitEmpty').textContent = empty;
  byId('tSubmitDoubts').textContent = T.doubts.filter(Boolean).length;
  byId('tSubmitTime').textContent = tryoutTimeLeft();
  byId('tCheckEmpty').disabled = !empty || !!T.finishing;
}

function showTryoutSubmit() {
  if (!T || T.finishing || T.complete) return;
  if (Date.now() >= T.deadline) return finishTryout();
  updateTryoutSummary();
  clearNotice(byId('tSubmitMsg'));
  UiDialog.open(byId('tSubmitDialog'), tryoutReturnFocus);
}

function checkFirstEmptyTryout() {
  if (!T) return;
  const index = T.answers.findIndex(answer => answer === null);
  if (index !== -1) goToTryoutQuestion(index);
}

function setTryoutSubmitting(busy) {
  const dialog = byId('tSubmitDialog');
  dialog.setAttribute('aria-busy', String(busy));
  dialog.querySelectorAll('button').forEach(button => { button.disabled = busy; });
  byId('tSubmitConfirm').textContent = busy ? 'Mengumpulkan…' : 'Kumpulkan Sekarang';
  byId('tQuestionOpen').disabled = busy;
  updateTryoutSummary();
  renderTQ();
}

async function finishTryout() {
  const session = T;
  if (!session || session.finishing || session.complete) return;
  session.finishing = true;
  clearNotice(byId('tSubmitMsg'));
  clearNotice(byId('tMsg'));
  setTryoutSubmitting(true);
  let finishingOnServer = false;
  try {
    try { await sendPendingTryoutAnswers(session); }
    catch (error) { if (Date.now() < session.deadline) throw error; }
    finishingOnServer = true;
    session.finishedAt = Math.min(Date.now(), session.deadline);
    const res = await api('/tryout/finish/' + session.session, {}, 'POST');
    stopTryoutTimer(session);
    session.complete = true;
    forgetLocalTryout(session);
    byId('tQuiz').hidden = true;
    UiDialog.close(byId('tQuestionPanel'));
    UiDialog.close(byId('tSubmitDialog'));
    const box = byId('tScore');
    box.hidden = false;
    renderResult(box, res);
    if (session.answers.some((answer, i) => answer !== null && !session.acknowledged[i])) {
      const notice = document.createElement('p');
      notice.className = 'note';
      notice.textContent = 'Sebagian jawaban belum dikonfirmasi server saat waktu habis. Hasil ini mengikuti jawaban yang diterima server.';
      box.prepend(notice);
    }
    box.focus({preventScroll: true});
    exam.scrollTop = 0;
  } catch (error) {
    session.finishing = false;
    if (error.status === 401 && !finishingOnServer) {
      showTryoutLogin(byId('tSubmitDialog').open ? byId('tSubmitMsg') : byId('tMsg'));
      return;
    }
    const ended = error.status === 404 || error.status === 401;
    if (finishingOnServer && (ended || Date.now() >= session.deadline)) {
      stopTryoutTimer(session);
      if (ended) forgetLocalTryout(session);
      byId('tQuiz').hidden = true;
      UiDialog.close(byId('tQuestionPanel'));
      UiDialog.close(byId('tSubmitDialog'));
      const box = byId('tScore');
      box.hidden = false;
      box.innerHTML = '<h2>Hasil tryout belum bisa dibuka</h2><div role="status"></div><button class="primary" onclick="closeTryout()">Tutup</button>';
      showError(box.querySelector('[role="status"]'), error, ended ? null : finishTryout, {scroll:true});
      box.focus();
    } else {
      const box = byId('tSubmitDialog').open ? byId('tSubmitMsg') : byId('tMsg');
      showError(box, new Error('Tryout belum terkumpul. Periksa koneksi lalu coba lagi. '
        + (session.locallySaved === true ? 'Salinan jawaban tersimpan di perangkat ini.' : session.locallySaved === false ? 'Penyimpanan lokal tidak tersedia.' : '')), finishTryout, {scroll:true});
    }
  } finally {
    if (!session.complete && !byId('tQuiz').hidden) setTryoutSubmitting(false);
  }
}

function closeTryout() {
  stopTryoutTimer(T);
  UiDialog.close(byId('tQuestionPanel'));
  UiDialog.close(byId('tSubmitDialog'));
  exam.close();
  syncTryoutNavigation(false);
  T = null;
  setTryoutView('empty');
  boot();
}

window.addEventListener('pagehide', saveLocalTryout);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveLocalTryout(); });
window.addEventListener('offline', updateTryoutSaveStatus);
window.addEventListener('online', async () => {
  updateTryoutSaveStatus();
  const session = T;
  if (!session || session.complete || session.finishing || Date.now() >= session.deadline) return;
  try { await sendPendingTryoutAnswers(session); }
  catch (error) { if (T === session) showTryoutAnswerError(error); }
});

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

// Resume can finish SKD on pages that do not load the richer recap renderer.
// Keep the received score visible and use the same tab-local recap contract.
function renderSkdSummary(box, res, skd, session) {
  const {maximum, short, pg, needed} = skd;
  const numeric = value => typeof value === 'number' || typeof value === 'string' && value.trim()
    ? Number(value) : NaN;
  const rows = skd.sections.filter(([, , max]) => max).map(([name, points, max, pg]) => ({
    name, points: numeric(points), max, pg,
    attempts: session.sections.reduce((n, section, i) => n + (section === name && session.answers[i] != null), 0)
  }));
  const total = numeric(res.total);
  box.innerHTML = `<div class="celebrate"><h2>Hasil Tryout SKD</h2>
    <b>${escT(Number.isFinite(total) ? total : 'Belum tersedia')} / ${escT(maximum)}</b></div>
    <div class="results">${rows.map(row => `<div class="stat"><span>${escT(row.name)}</span>
      <b>${escT(Number.isFinite(row.points) ? row.points : 'Belum tersedia')}/${escT(row.max)}</b></div>`).join('')}</div>
    <p>Terjawab: <b>${resultCount(res)}</b> soal.</p>`;
  const report = {rows, maximum, short, pg, needed,
    seconds: Math.floor((session.finishedAt - session.startedAt) / 1000),
    answered: numeric(res.answered), total};
  if (![report.maximum, report.pg, report.needed, report.seconds, report.answered, report.total,
    ...rows.map(row => row.points)].every(Number.isFinite)) return;
  let last;
  try { last = JSON.parse(sessionStorage.getItem('skdResult')); } catch { /* Ignore an unreadable previous recap. */ }
  if (last && Number.isFinite(last.total) && last.maximum === maximum && !short && !last.short) report.previous = last.total;
  try {
    sessionStorage.setItem('skdResult', JSON.stringify(report));
    const link = byId('lastResult');
    if (link) link.hidden = false;
  } catch { /* A blocked recap store must not hide the received result. */ }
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
    const confirmedExam = {...T, answers: T.answers.map((answer, i) => T.acknowledged[i] ? answer : null)};
    const skd = skdResult(res);
    if (typeof SkdUI !== 'undefined' && typeof SkdUI.finish === 'function') {
      try { SkdUI.finish(box, res, skd, confirmedExam); }
      catch { renderSkdSummary(box, res, skd, confirmedExam); }
    } else {
      renderSkdSummary(box, res, skd, confirmedExam);
    }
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
