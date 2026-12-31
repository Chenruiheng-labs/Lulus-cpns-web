const LETTERS = ['A','B','C','D','E'];

function renderStem(box, question, label) {
  clearNotice(box);
  if (label) {
    const tag = document.createElement('span');
    tag.className = 'cardTag';
    tag.textContent = label;
    box.append(tag);
  }
  box.append(question.stem);
  if (question.figural) {
    const img = document.createElement('img');
    img.alt = 'Gambar soal';
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    box.append(img, status);
    loadApiImage(img, `/figural/${encodeURIComponent(question.id)}.png`, status,
      'Gambar soal belum tampil. Cek koneksi lalu muat ulang gambarnya.');
  }
}

function renderOptions(box, options, onPick, className = 'opt') {
  box.replaceChildren();
  options.forEach((option, i) => {
    const button = document.createElement('button');
    button.className = className;
    if (box.id === 'skbOpts') button.id = 'skbOpt' + i;
    button.innerHTML = `<b class="letter">${LETTERS[i]}</b><span>${escT(option.text ?? option)}</span>`;
    button.onclick = () => onPick(i, button);
    box.append(button);
  });
}

function markOption(button, state) {
  const [symbol, label] = {correct:['✓','Benar'], wrong:['×','Belum tepat'], picked:['●','Pilihanmu']}[state];
  button.classList.add(state);
  button.insertAdjacentHTML('beforeend', `<span class="verdict" aria-hidden="true">${symbol}</span><span class="sr-only">${label}</span>`);
}

function showAnswer(box, rationale, chosen, res) {
  for (const b of box.children) b.disabled = true;
  const weighted = res.correct == null;
  markOption(box.children[chosen], weighted ? 'picked' : res.correct ? 'correct' : 'wrong');
  const verdict = weighted ? `Bobot: ${res.weight}/5` : res.correct ? 'Benar!' : 'Belum tepat.';
  rationale.innerHTML = `<strong>${verdict}</strong>${escT(res.rationale)}`;
}

let gi = 0, gscore = 0, gweight = null;
function gLoad() {
  const q = GUEST_QS[gi];
  if (!q || !byId('guestCard')) return;
  byId('guestCard').hidden = false;
  byId('gnext').hidden = true;
  byId('gw').textContent = '';
  byId('guestProgress').textContent = `Soal ${gi + 1}/${GUEST_QS.length}`;
  renderStem(byId('gq'), q, q.tag);
  if (gi) jumpTo('gq');
  const box = byId('gopts');
  renderOptions(box, q.opts, i => {
    const correct = i === q.c;
    const weighted = q.tag === 'TKP';
    const weight = weighted ? q.weights[i] : undefined;
    showAnswer(box, byId('gw'), i, {correct:weighted ? null : correct, weight, rationale:q.why});
    if (weighted) gweight = weight;
    else if (correct) gscore++;
    if (!weighted && !correct) markOption(box.children[q.c], 'correct');
    gi++;
    if (gi === GUEST_QS.length) {
      byId('gw').insertAdjacentHTML('beforeend', `<p class="score">TWK/TIU ${gscore}/2 · TKP ${gweight}/5</p>
        <strong>${gscore === 2 && gweight >= 4 ? 'Mantap, gas terus!' : 'Lumayan! Masih ada ruang buat naik.'}</strong>
        <p>Login dengan Telegram untuk lanjut <b>10 soal gratis setiap hari</b> + simpan progres di bot @Lulus_cpns_bot.</p>
        <a class="primary gold" href="#login">Login &amp; lanjut latihan</a>`);
      try { localStorage.setItem('guestDone', '1'); } catch {}
    } else byId('gnext').hidden = false;
    byId('gw').scrollIntoView({block: 'nearest'});
  });
}

function showDrillQuota(headers, ok) {
  const hint = byId('drillRemaining');
  const left = headers.get('X-Drill-Remaining');
  if (!hint || (!ok && left === null)) return;
  hint.hidden = left === null;
  hint.textContent = left === null ? '' : `Sisa hari ini ${left} soal SKD berbeda. Kuota direset pukul 00.00 WIB.`;
}

const DRILL_SECTIONS = ['', 'TWK', 'TIU', 'TKP'];
function getDrillSection() {
  let section = '';
  try { section = localStorage.getItem('drillSection') ?? ''; } catch {}
  if (!DRILL_SECTIONS.includes(section)) {
    section = '';
  }
  try { localStorage.setItem('drillSection', section); } catch {}
  return section;
}

function renderDrillSections(section = getDrillSection()) {
  const filters = byId('drillSections');
  if (!filters) return;
  filters.setAttribute('role', 'group');
  const selected = DRILL_SECTIONS.includes(section) ? section : '';
  filters.querySelectorAll('button').forEach(button => {
    const active = button.dataset.drillSection === selected;
    button.classList.toggle('on', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

if (byId('drillSections')) renderDrillSections();

function setDrillSection(section) {
  const selected = DRILL_SECTIONS.includes(section) ? section : '';
  try { localStorage.setItem('drillSection', selected); } catch {}
  renderDrillSections(selected);
  loadQ();
}

async function loadQ() {
  const stem = byId('q'), box = byId('opts');
  const next = !byId('nextBtn').hidden;
  const section = getDrillSection();
  renderDrillSections(section);
  byId('nextBtn').hidden = true;
  clearNotice(byId('rat'));
  box.replaceChildren();
  skeleton(stem);
  if (next) jumpTo('drillCard');
  try {
    const path = section ? `/drill/next?section=${encodeURIComponent(section)}` : '/drill/next';
    const q = await api(path, undefined, 'GET', 'json', showDrillQuota);
    byId('quota').textContent = q.section || 'SOAL';
    renderStem(stem, q);
    renderOptions(box, q.options, (i, b) => answer(q.id, i, b));
  } catch (e) {
    if (e.status === 404) showError(byId('rat'), e);
    else showError(stem, e, loadQ);
  }
  finally { stem.removeAttribute('aria-busy'); }
}

async function answer(id, chosen, btn) {
  const box = btn.parentElement;
  const skb = box.id === 'skbOpts';
  const rationale = byId(skb ? 'skbRat' : 'rat');
  clearNotice(rationale);
  for (const b of box.children) b.disabled = true;
  btn.classList.add('picked');
  try {
    const res = await api('/drill/answer', {item_id:id, chosen}, 'POST', 'json', skb ? null : showDrillQuota);
    if (!btn.isConnected) return; // the user may already have switched banks
    btn.classList.remove('picked');
    if (skb) renderSkbDrill(res, chosen);
    else showAnswer(box, rationale, chosen, res);
    byId(skb ? 'skbNext' : 'nextBtn').hidden = false;
    rationale.scrollIntoView({block: 'nearest'});
  } catch (e) {
    if (!btn.isConnected) return;
    btn.classList.remove('picked');
    if (e.status === 404) byId(skb ? 'skbNext' : 'nextBtn').hidden = false;
    else for (const b of box.children) b.disabled = false;
    showError(rationale, e);
  }
}

let skbBranchSel = '', SD = null, drillRequest = 0, skbBranchesLoading = false, skbBranchesLoaded = false;
async function loadSkbBranches() {
  if (skbBranchesLoading || skbBranchesLoaded) return;
  skbBranchesLoading = true;
  const picker = byId('skbBranch');
  const buttons = document.querySelectorAll('#skbCard .actions button');
  buttons.forEach(b => b.disabled = true);
  skeleton(picker);
  try {
    const {branches} = await api('/skb/branches');
    picker.replaceChildren();
    if (!branches.length) {
      picker.innerHTML = '<p class="empty">Bank soal sedang ditambah — coba lagi nanti.</p>';
      return;
    }
    try { skbBranchSel = localStorage.getItem('skbBranch'); } catch {}
    if (!branches.includes(skbBranchSel)) skbBranchSel = branches[0];
    for (const branch of branches) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'branch';
      input.value = branch;
      input.checked = branch === skbBranchSel;
      input.onchange = saveBranch;
      label.append(input, branch);
      picker.append(label);
    }
    skbBranchesLoaded = true;
    buttons.forEach(b => b.disabled = false);
  } catch (e) { showError(picker, e, loadSkbBranches); }
  finally {
    picker.removeAttribute('aria-busy');
    skbBranchesLoading = false;
  }
}
function saveBranch() {
  skbBranchSel = byId('skbBranch').querySelector(':checked')?.value || '';
  try { localStorage.setItem('skbBranch', skbBranchSel); } catch {}
  if (!byId('skbDrillBox').hidden) skbDrill(false);
}
async function skbDrill(move = true) {
  const request = ++drillRequest;
  const stem = byId('skbQ');
  byId('skbDrillBox').hidden = false;
  byId('skbNext').hidden = true;
  byId('skbOpts').replaceChildren();
  clearNotice(byId('skbRat'));
  SD = null;
  if (!skbBranchSel) {
    stem.textContent = 'Pilih formasi dulu di atas.';
    return;
  }
  skeleton(stem);
  if (move) jumpTo('skbDrillBox');
  try {
    const q = await api('/drill/next?branch=' + encodeURIComponent(skbBranchSel));
    if (request !== drillRequest) return;
    SD = q;
    renderSkbDrill(null);
  } catch (e) {
    if (request === drillRequest) showError(stem, e, skbDrill);
  } finally {
    if (request === drillRequest) stem.removeAttribute('aria-busy');
  }
}
function renderSkbDrill(res, chosen) {
  if (res) return showAnswer(byId('skbOpts'), byId('skbRat'), chosen, res);
  renderStem(byId('skbQ'), SD, `${SD.section || 'SKB'} · ${skbBranchSel}`);
  renderOptions(byId('skbOpts'), SD.options, skbPick);
  byId('skbNext').hidden = false;
}
function skbPick(oi) {
  if (SD) return answer(SD.id, oi, byId('skbOpt' + oi));
}
function startSkbTryout() {
  if (!skbBranchSel) return;
  return startTryout(skbBranchSel);
}

if (byId('skbCard')) loadSkbBranches();
