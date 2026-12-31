
    function loadLeaderboardRows() {
      var statusEl = document.getElementById('lbStatus');
      var wrapEl = document.getElementById('lbWrap');
      var bodyEl = document.getElementById('lbBody');
      var GUEST_NOTICE = 'Papan skor lengkap terbuka setelah tryout pertama Anda.';
      var EMPTY_HTML = 'Belum ada skor tercatat. Kerjakan tryout di <a href="/#tryoutCard">Beranda</a>.';

      function showEmpty() {
        wrapEl.style.display = 'none';
        statusEl.style.display = 'block';
        statusEl.innerHTML = EMPTY_HTML;
      }

      function showError() {
        wrapEl.style.display = 'none';
        statusEl.style.display = 'block';
        statusEl.textContent = 'Papan skor sedang tidak tersedia — coba lagi sebentar.';
      }

      function showLoginRequired() {
        wrapEl.style.display = 'none';
        statusEl.style.display = 'block';
        statusEl.textContent = GUEST_NOTICE + ' Masuk dulu untuk melihat leaderboard. ';
        var link = document.createElement('a');
        link.href = '/#login';
        link.textContent = 'Masuk / daftar';
        statusEl.appendChild(link);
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

      function renderRows(rows) {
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
          var numScore = (scoreVal===null||scoreVal===undefined||scoreVal==='') ? NaN : Number(scoreVal);
          tdScore.textContent = Number.isFinite(numScore) ? Math.round(numScore) + ' / 550' : 'Belum tersedia';

          var tdCount = document.createElement('td');
          tdCount.style.cssText = 'padding:10px 8px;border-bottom:1px solid #e7ebf3;text-align:right';
          var countVal = row.completed !== undefined ? row.completed : (row.tryout_count !== undefined ? row.tryout_count : (row.sessions !== undefined ? row.sessions : row.count));
          var numCount = (countVal===null||countVal===undefined||countVal==='') ? NaN : Number(countVal);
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

      if (typeof fetch !== 'function') {
        showError();
        return;
      }

      var controller = typeof AbortController === 'function' ? new AbortController() : null;
      var timeout = setTimeout(function () {
        if (controller) controller.abort();
      }, 8000);

      var session = '';
      try { session = localStorage.getItem('sess') || ''; } catch (ignored) {}
      fetch('https://api.luluscpns.biz.id/api/leaderboard', {
        headers: { Accept: 'application/json', 'X-Session': session },
        credentials: 'include',
        signal: controller ? controller.signal : undefined
      })
        .then(function (res) {
          if (res.status === 401) {
            showLoginRequired();
            throw new Error('AUTH_REQUIRED');
          }
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          var rows = extractRows(data);
          renderRows(rows);
        })
        .catch(function (error) {
          if (error && error.message === 'AUTH_REQUIRED') return;
          showError();
        })
        .finally(function () {
          clearTimeout(timeout);
        });
    }

    window.loadLeaderboardRows = loadLeaderboardRows;

    (async function () {
      var guard = document.getElementById('leaderboardGuard');
      var board = document.getElementById('leaderboardBoard');
      try {
        await api('/me');
        guard.hidden = true;
        board.hidden = false;
        loadLeaderboardRows();
      } catch (error) {
        guard.hidden = false;
        guard.textContent = '';
        var guestNotice = document.createElement('p');
        guestNotice.textContent = GUEST_NOTICE;
        guard.appendChild(guestNotice);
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

