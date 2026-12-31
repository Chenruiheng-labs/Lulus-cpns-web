(function () {
  var currentBoard = 'skor';
  var currentPeriod = 'weekly';
  var activeController = null;
  var requestSequence = 0;
  var GUEST_NOTICE = 'Papan skor lengkap terbuka setelah tryout pertama Anda.';
  var EMPTY_HTML = 'Belum ada skor tercatat. Kerjakan tryout di <a href="/#tryoutCard">Beranda</a>.';

  function showEmpty() {
    var statusEl = document.getElementById('lbStatus');
    var wrapEl = document.getElementById('lbWrap');
    var bodyEl = document.getElementById('lbBody');
    bodyEl.textContent = '';
    wrapEl.style.display = 'none';
    statusEl.style.display = 'block';
    statusEl.innerHTML = EMPTY_HTML;
  }

  function showError() {
    document.getElementById('lbWrap').style.display = 'none';
    var statusEl = document.getElementById('lbStatus');
    statusEl.style.display = 'block';
    statusEl.textContent = 'Papan skor sedang tidak tersedia — coba lagi sebentar.';
  }

  function showLoginRequired() {
    document.getElementById('lbWrap').style.display = 'none';
    var statusEl = document.getElementById('lbStatus');
    statusEl.style.display = 'block';
    statusEl.textContent = GUEST_NOTICE + ' Masuk dulu untuk melihat leaderboard. ';
    var link = document.createElement('a');
    link.href = '/#login';
    link.textContent = 'Masuk / daftar';
    statusEl.appendChild(link);
  }

  function syncControls() {
    var isSkor = currentBoard === 'skor';
    var tabSkor = document.getElementById('lbTabSkor');
    var tabTryout = document.getElementById('lbTabTryout');
    var periodControl = document.getElementById('lbPeriodControl');
    var explainSkor = document.getElementById('lbExplainSkor');
    var explainTryout = document.getElementById('lbExplainTryout');
    var scoreHeader = document.getElementById('lbScoreHeader');
    var countHeader = document.getElementById('lbCountHeader');

    tabSkor.classList.toggle('on', isSkor);
    tabSkor.setAttribute('aria-selected', String(isSkor));
    tabTryout.classList.toggle('on', !isSkor);
    tabTryout.setAttribute('aria-selected', String(!isSkor));
    periodControl.hidden = !isSkor;
    explainSkor.hidden = !isSkor;
    explainTryout.hidden = isSkor;
    scoreHeader.textContent = isSkor ? 'Skor' : 'Skor /550';
    countHeader.textContent = isSkor ? 'Soal dijawab' : 'Tryout selesai';

    var periodButtons = periodControl.querySelectorAll('[data-period]');
    for (var i = 0; i < periodButtons.length; i++) {
      var selected = periodButtons[i].getAttribute('data-period') === currentPeriod;
      periodButtons[i].classList.toggle('on', selected);
      periodButtons[i].setAttribute('aria-pressed', String(selected));
    }
  }

  function extractRows(payload) {
    if (Array.isArray(payload)) return payload;
    if (!payload || typeof payload !== 'object') return [];
    if (Array.isArray(payload.leaders)) return payload.leaders;
    if (Array.isArray(payload.leaderboard)) return payload.leaderboard;
    if (Array.isArray(payload.rows)) return payload.rows;
    if (Array.isArray(payload.items)) return payload.items;
    if (Array.isArray(payload.data)) return payload.data;
    return [];
  }

  function renderMyRank(payload) {
    var rankEl = document.getElementById('lbMyRank');
    if (!payload || !payload.my_rank) {
      rankEl.hidden = true;
      return;
    }
    var myRank = payload.my_rank;
    var rankText = 'Peringkat Anda: #' + String(myRank.pos);
    rankText += currentBoard === 'tryout'
      ? ' · ' + String(myRank.score) + '/550'
      : ' · skor ' + String(myRank.score);
    rankEl.textContent = rankText;
    rankEl.hidden = false;
  }

  function renderRows(rows) {
    var statusEl = document.getElementById('lbStatus');
    var wrapEl = document.getElementById('lbWrap');
    var bodyEl = document.getElementById('lbBody');
    if (rows.length === 0) {
      showEmpty();
      return;
    }

    bodyEl.textContent = '';
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i] || {};
      var tr = document.createElement('tr');

      var tdRank = document.createElement('td');
      tdRank.style.cssText = 'padding:10px 8px;border-bottom:1px solid #e7ebf3;font-weight:600';
      var rankVal = row.rank !== undefined && row.rank !== null && row.rank !== ''
        ? row.rank : (row.pos !== undefined && row.pos !== null && row.pos !== '' ? row.pos : (i + 1));
      tdRank.textContent = '#' + String(rankVal);

      var tdUser = document.createElement('td');
      tdUser.style.cssText = 'padding:10px 8px;border-bottom:1px solid #e7ebf3';
      var alias = row.alias || row.id || row.username || row.name || row.user || 'Alias tidak tersedia';
      tdUser.textContent = String(alias);

      var tdScore = document.createElement('td');
      tdScore.style.cssText = 'padding:10px 8px;border-bottom:1px solid #e7ebf3;text-align:right;font-weight:700';
      var scoreVal = row.score !== undefined ? row.score : (row.best_score !== undefined ? row.best_score : row.nilai);
      var numScore = (scoreVal === null || scoreVal === undefined || scoreVal === '') ? NaN : Number(scoreVal);
      if (Number.isFinite(numScore)) {
        tdScore.textContent = currentBoard === 'skor'
          ? String(numScore)
          : Math.round(numScore) + ' / 550';
      } else {
        tdScore.textContent = 'Belum tersedia';
      }

      var tdCount = document.createElement('td');
      tdCount.style.cssText = 'padding:10px 8px;border-bottom:1px solid #e7ebf3;text-align:right';
      var countVal = currentBoard === 'skor'
        ? row.answered
        : (row.completed !== undefined ? row.completed : (row.tryout_count !== undefined ? row.tryout_count : (row.sessions !== undefined ? row.sessions : row.count)));
      var numCount = (countVal === null || countVal === undefined || countVal === '') ? NaN : Number(countVal);
      tdCount.textContent = Number.isFinite(numCount) ? String(Math.round(numCount)) : 'Belum tersedia';

      tr.appendChild(tdRank);
      tr.appendChild(tdUser);
      tr.appendChild(tdScore);
      tr.appendChild(tdCount);
      bodyEl.appendChild(tr);
    }
    statusEl.style.display = 'none';
    wrapEl.style.display = 'block';
  }

  function loadLeaderboardRows() {
    var statusEl = document.getElementById('lbStatus');
    var wrapEl = document.getElementById('lbWrap');
    var rankEl = document.getElementById('lbMyRank');
    var thisRequest = ++requestSequence;
    if (activeController) activeController.abort();
    rankEl.hidden = true;

    if (typeof fetch !== 'function') {
      showError();
      return;
    }

    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    activeController = controller;
    var timeout = setTimeout(function () {
      if (controller) controller.abort();
    }, 8000);

    var session = '';
    try { session = localStorage.getItem('sess') || ''; } catch (ignored) {}
    statusEl.textContent = 'Memuat…';
    statusEl.style.display = 'block';
    wrapEl.style.display = 'none';
    fetch('https://api.luluscpns.biz.id/api/leaderboard?board=' + encodeURIComponent(currentBoard) + '&period=' + encodeURIComponent(currentPeriod), {
      headers: { Accept: 'application/json', 'X-Session': session },
      credentials: 'include',
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        if (res.status === 401) {
          if (thisRequest === requestSequence) showLoginRequired();
          throw new Error('AUTH_REQUIRED');
        }
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (thisRequest !== requestSequence) return;
        renderMyRank(data);
        renderRows(extractRows(data));
      })
      .catch(function (error) {
        if (thisRequest !== requestSequence || (error && error.message === 'AUTH_REQUIRED')) return;
        showError();
      })
      .finally(function () {
        clearTimeout(timeout);
        if (thisRequest === requestSequence) activeController = null;
      });
  }

  function chooseBoard(board) {
    currentBoard = board;
    syncControls();
    loadLeaderboardRows();
  }

  document.getElementById('lbTabSkor').addEventListener('click', function () {
    chooseBoard('skor');
  });
  document.getElementById('lbTabTryout').addEventListener('click', function () {
    chooseBoard('tryout');
  });
  var periodButtons = document.querySelectorAll('#lbPeriodControl [data-period]');
  for (var i = 0; i < periodButtons.length; i++) {
    periodButtons[i].addEventListener('click', function () {
      currentPeriod = this.getAttribute('data-period');
      syncControls();
      loadLeaderboardRows();
    });
  }

  syncControls();
  window.loadLeaderboardRows = loadLeaderboardRows;

  (async function () {
    var guard = document.getElementById('leaderboardGuard');
    var board = document.getElementById('leaderboardBoard');
    var guestCard = document.querySelector('.guest-only-card');
    if (guestCard && sessTok()) guestCard.style.display = 'none';
    try {
      await api('/me');
      if (guestCard) guestCard.style.display = 'none';
      guard.hidden = true;
      board.hidden = false;
      loadLeaderboardRows();
    } catch (error) {
      guard.hidden = false;
      guard.textContent = '';
      var guestNotice = document.createElement('p');
      guestNotice.textContent = GUEST_NOTICE;
      guard.appendChild(guestNotice);
      if (guestCard && sessTok()) guestCard.style.display = ''; // stale token — restore guest card
      var guardMessage = document.createElement('span');
      guardMessage.textContent = error && (error.status === 401 || error.status === 403)
        ? 'Masuk dulu untuk melihat leaderboard. '
        : 'Leaderboard belum bisa dimuat. Coba lagi sebentar. ';
      guard.appendChild(guardMessage);
      var link = document.createElement('a');
      link.href = '/#login';
      link.textContent = ' Masuk / daftar';
      guard.append(link);
      board.hidden = true;
    }
  })();
})();
