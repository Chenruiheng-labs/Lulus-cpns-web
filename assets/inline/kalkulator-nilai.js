
    (function () {
      var inTwk = document.getElementById('inTwk');
      var inTiu = document.getElementById('inTiu');
      var inTkp = document.getElementById('inTkp');
      var inSkbType = document.getElementById('inSkbType');
      var inSkb = document.getElementById('inSkb');
      var lblSkb = document.getElementById('lblSkb');

      var skdErr = document.getElementById('skdErr');
      var skbErr = document.getElementById('skbErr');

      var outTwk = document.getElementById('outTwk');
      var outTiu = document.getElementById('outTiu');
      var outTkp = document.getElementById('outTkp');
      var outSkdTotal = document.getElementById('outSkdTotal');
      var outGabungan = document.getElementById('outGabungan');
      var barGabungan = document.getElementById('barGabungan');

      var stUmumTwk = document.getElementById('stUmumTwk');
      var stUmumTiu = document.getElementById('stUmumTiu');
      var stUmumTkp = document.getElementById('stUmumTkp');
      var stUmum = document.getElementById('stUmum');
      var stCumlaude = document.getElementById('stCumlaude');
      var stDisab = document.getElementById('stDisab');

      function setBadge(el, ok) {
        el.textContent = ok ? 'Lolos' : 'Belum';
        if (ok) {
          el.style.background = '#e6f4ea';
          el.style.color = '#137333';
        } else {
          el.style.background = '#fce8e6';
          el.style.color = '#a50e0e';
        }
      }

      function setBadgeNeutral(el) {
        el.textContent = '—';
        el.style.background = '#eef1f6';
        el.style.color = '#4a5568';
      }

      function parseStrict(raw) {
        if (raw === null || raw === undefined) return NaN; raw = String(raw).trim(); if (raw === '') return NaN;
        var v = Number(String(raw).replace(',', '.'));
        return Number.isFinite(v) ? v : NaN;
      }

      function formatPct(pct) {
        return pct.toFixed(1).replace('.', ',') + '%';
      }

      function update() {
        var twkRaw = parseStrict(inTwk.value);
        var tiuRaw = parseStrict(inTiu.value);
        var tkpRaw = parseStrict(inTkp.value);

        var skdErrors = [];
        if (!Number.isFinite(twkRaw) || twkRaw < 0 || twkRaw > 30 || Math.floor(twkRaw) !== twkRaw) {
          skdErrors.push('Benar TWK harus bilangan bulat 0–30.');
        }
        if (!Number.isFinite(tiuRaw) || tiuRaw < 0 || tiuRaw > 35 || Math.floor(tiuRaw) !== tiuRaw) {
          skdErrors.push('Benar TIU harus bilangan bulat 0–35.');
        }
        if (!Number.isFinite(tkpRaw) || tkpRaw < 1 || tkpRaw > 5) {
          skdErrors.push('Rata-rata TKP harus angka antara 1–5.');
        }

        var skdValid = skdErrors.length === 0;
        var skdTotal = 0;

        if (!skdValid) {
          skdErr.textContent = skdErrors.join(' ');
          skdErr.style.display = 'block';
          outTwk.textContent = '—';
          outTiu.textContent = '—';
          outTkp.textContent = '—';
          outSkdTotal.textContent = '— / 550';
          setBadgeNeutral(stUmumTwk);
          setBadgeNeutral(stUmumTiu);
          setBadgeNeutral(stUmumTkp);
          setBadgeNeutral(stUmum);
          setBadgeNeutral(stCumlaude);
          setBadgeNeutral(stDisab);
        } else {
          skdErr.style.display = 'none';
          var twkScore = Math.round(twkRaw) * 5;
          var tiuScore = Math.round(tiuRaw) * 5;
          var tkpScore = Math.round(tkpRaw * 45);
          skdTotal = twkScore + tiuScore + tkpScore;

          outTwk.textContent = String(twkScore);
          outTiu.textContent = String(tiuScore);
          outTkp.textContent = String(tkpScore);
          outSkdTotal.textContent = skdTotal + ' / 550';

          var okUmumTwk = twkScore >= 65;
          var okUmumTiu = tiuScore >= 80;
          var okUmumTkp = tkpScore >= 166;
          var okUmumAll = okUmumTwk && okUmumTiu && okUmumTkp && skdTotal >= 311;
          var okCumlaude = skdTotal >= 311 && tiuScore >= 85;
          var okDisab = skdTotal >= 286 && tiuScore >= 60;

          setBadge(stUmumTwk, okUmumTwk);
          setBadge(stUmumTiu, okUmumTiu);
          setBadge(stUmumTkp, okUmumTkp);
          setBadge(stUmum, okUmumAll);
          setBadge(stCumlaude, okCumlaude);
          setBadge(stDisab, okDisab);
        }

        var skbMax = Number(inSkbType.value) === 400 ? 400 : 500;
        inSkb.max = String(skbMax);
        lblSkb.textContent = 'Nilai SKB mentah (0–' + skbMax + ')';

        var skbRaw = parseStrict(inSkb.value);
        if (!Number.isFinite(skbRaw) || skbRaw < 0 || skbRaw > skbMax) {
          skbErr.textContent = 'Nilai SKB harus antara 0 dan ' + skbMax + '.';
          skbErr.style.display = 'block';
          outGabungan.textContent = '— / ' + (550 + skbMax);
          barGabungan.style.width = '0%';
          return;
        }
        skbErr.style.display = 'none';

        if (!skdValid) {
          outGabungan.textContent = '— / ' + (550 + skbMax);
          barGabungan.style.width = '0%';
          return;
        }

        var skbScore = Math.round(skbRaw);
        var maxTotal = 550 + skbMax;
        var combined = skdTotal + skbScore;
        var pct = maxTotal > 0 ? (combined / maxTotal) * 100 : 0;
        var pctClamped = Math.max(0, Math.min(100, pct));

        outGabungan.textContent = combined + ' / ' + maxTotal + ' (' + formatPct(pctClamped) + ')';
        barGabungan.style.width = pctClamped.toFixed(1) + '%';
      }

      [inTwk, inTiu, inTkp, inSkb].forEach(function (el) {
        el.addEventListener('input', update);
        el.addEventListener('change', update);
      });
      inSkbType.addEventListener('change', function () {
        var maxVal = Number(inSkbType.value) === 400 ? 400 : 500;
        var cur = parseStrict(inSkb.value);
        if (Number.isFinite(cur) && cur > maxVal) {
          inSkb.value = String(maxVal);
        }
        update();
      });

      update();
    })();
  