
    (function () {
      var statusEl = document.getElementById('lbStatus');
      var wrapEl = document.getElementById('lbWrap');
      var bodyEl = document.getElementById('lbBody');
      var EMPTY_HTML = 'Belum ada skor — jadilah yang pertama! Kerjakan tryout di <a href="/#tryoutCard">Beranda</a>.';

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

      function extractRows(payload) {
        if (Array.isArray(payload)) return payload;
        if (!payload || typeof payload !== 'object') return [];
        if (Array.isArray(payload.leaderboard)) return payload.leaderboard;
        if (Array.isArray(payload.rows)) return payload.rows;
        if (Array.isArray(payload.items)) return payload.items;
        if (Array.isArray(payload.data)) return payload.data;
        return [];
      }

      function renderRows(rows) {
        if (rows.length < 3) {
          showEmpty();
          return;
        }
        bodyEl.textContent = '';
        for (var i = 0; i < rows.length; i++) {
          var row = rows[i] || {};
          var tr = document.createElement('tr');

          var tdRank = document.createElement('td');
          tdRank.style.cssText = 'padding:10px 8px;border-bottom:1px solid #e7ebf3;font-weight:600';
          var rankVal = row.rank !== undefined && row.rank !== null ? row.rank : (i + 1);
          tdRank.textContent = '#' + String(rankVal);

          var tdUser = document.createElement('td');
          tdUser.style.cssText = 'padding:10px 8px;border-bottom:1px solid #e7ebf3';
          var alias = row.alias || row.username || row.name || row.user || 'ASN•XXXX';
          tdUser.textContent = String(alias);

          var tdScore = document.createElement('td');
          tdScore.style.cssText = 'padding:10px 8px;border-bottom:1px solid #e7ebf3;text-align:right;font-weight:700';
          var scoreVal = row.score !== undefined ? row.score : (row.best_score !== undefined ? row.best_score : (row.nilai !== undefined ? row.nilai : 0));
          var numScore = (scoreVal===null||scoreVal===undefined||scoreVal==="") ? NaN : Number(scoreVal);
          tdScore.textContent = Number.isFinite(numScore) ? Math.round(numScore) + ' / 550' : '—';

          var tdCount = document.createElement('td');
          tdCount.style.cssText = 'padding:10px 8px;border-bottom:1px solid #e7ebf3;text-align:right';
          var countVal = row.completed !== undefined ? row.completed : (row.tryout_count !== undefined ? row.tryout_count : (row.sessions !== undefined ? row.sessions : (row.count !== undefined ? row.count : 0)));
          var numCount = (countVal===null||countVal===undefined||countVal==="") ? NaN : Number(countVal);
          tdCount.textContent = Number.isFinite(numCount) ? String(Math.round(numCount)) : '—';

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

      fetch('/api/leaderboard/public', { headers: { Accept: 'application/json' } })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          var rows = extractRows(data);
          renderRows(rows);
        })
        .catch(function () {
          showError();
        });
    })();
  