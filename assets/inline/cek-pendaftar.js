
const DATA = {"updated": "2026-12-25", "source": "Sumber: BKN/SSCASN (@bkngoidofficial) per 25 Desember 2026 pukul 10.30 WIB — dirangkum CNBC Indonesia & liputan6.com. Total: 3.572.881 pelamar / 3.120.245 submit. Angka bersifat berkala, bukan real-time.", "instansi": [{"type": "kementerian", "name": "Kementerian Kehutanan", "slot": 70000, "pendaftar": 575517, "submit": 496334, "jabatan": ["Polisi Kehutanan", "Manggala Agni"]}, {"type": "kementerian", "name": "Kementerian Kesehatan", "slot": 12612, "pendaftar": 85324, "submit": 74789, "jabatan": ["Tenaga Kesehatan / Pelayanan Pemenuhan Gizi"]}, {"type": "kementerian", "name": "Kementerian Imigrasi dan Pemasyarakatan", "slot": 10629, "pendaftar": 470332, "submit": 409359, "jabatan": ["Pemeriksa Keimigrasian", "Pengaman Pemasyarakatan"]}, {"type": "kementerian", "name": "Kementerian Pendidikan Tinggi, Sains, dan Teknologi", "slot": 10456, "pendaftar": 166753, "submit": 152365, "jabatan": ["Dosen", "Tenanis Teknis Kependidikan Tinggi"]}, {"type": "kementerian", "name": "Kementerian Agama", "slot": 5840, "pendaftar": 55936, "submit": 52787, "jabatan": []}, {"type": "kementerian", "name": "Kementerian Pendidikan Dasar dan Menengah", "slot": 3187, "pendaftar": 167992, "submit": 139851, "jabatan": ["Guru", "Tenaga Kependidikan"]}, {"type": "kementerian", "name": "Kementerian Pertanian", "slot": 2364, "pendaftar": 218918, "submit": 195443, "jabatan": []}, {"type": "kementerian", "name": "Kementerian Kelautan dan Perikanan", "slot": 2132, "pendaftar": 109421, "submit": 99079, "jabatan": []}, {"type": "kementerian", "name": "Kementerian Keuangan", "slot": 1915, "pendaftar": 84478, "submit": 74372, "jabatan": ["Penerimaan dan Pengawasan Keuangan"]}, {"type": "kementerian", "name": "Kementerian Hukum", "slot": 1297, "pendaftar": 327571, "submit": 291661, "jabatan": ["Jabatan Hukum"]}, {"type": "kementerian", "name": "Kementerian Kependudukan dan Pembangunan Keluarga (BKKBN)", "slot": 1049, "pendaftar": 43371, "submit": 38507, "jabatan": []}, {"type": "kementerian", "name": "Kementerian Hak Asasi Manusia", "slot": 1000, "pendaftar": 234851, "submit": 202887, "jabatan": []}, {"type": "kementerian", "name": "Kementerian Koperasi", "slot": 986, "pendaftar": 109321, "submit": 96282, "jabatan": ["Pengawas Koperasi"]}, {"type": "kementerian", "name": "Kementerian Luar Negeri", "slot": 285, "pendaftar": 14301, "submit": 12157, "jabatan": ["Diplomasi / Keamanan"]}, {"type": "lembaga", "name": "Badan Pusat Statistik (BPS)", "slot": 7285, "pendaftar": 331838, "submit": 305928, "jabatan": ["Korwas", "Ahli Statistik"]}, {"type": "lembaga", "name": "Mahkamah Agung", "slot": 4430, "pendaftar": 117332, "submit": 95887, "jabatan": []}, {"type": "lembaga", "name": "Badan Pengawasan Keuangan dan Pembangunan (BPKP)", "slot": 2007, "pendaftar": 149108, "submit": 132661, "jabatan": ["Audit Internal Pemerintah"]}, {"type": "lembaga", "name": "Kejaksaan Agung", "slot": 1660, "pendaftar": 15933, "submit": 13950, "jabatan": []}, {"type": "lembaga", "name": "Badan Gizi Nasional (BGN)", "slot": 1618, "pendaftar": 148458, "submit": 127763, "jabatan": ["Pelayanan Pemenuhan Gizi"]}, {"type": "lembaga", "name": "Badan Pemeriksa Keuangan (BPK)", "slot": 952, "pendaftar": 82534, "submit": 69310, "jabatan": []}, {"type": "lembaga", "name": "Kepolisian Negara Republik Indonesia (Polri)", "slot": 750, "pendaftar": 25654, "submit": 19976, "jabatan": []}, {"type": "lembaga", "name": "Badan Intelijen Negara (BIN)", "slot": 300, "pendaftar": 10214, "submit": 5718, "jabatan": []}, {"type": "lembaga", "name": "Badan Siber dan Sandi Negara (BSSN)", "slot": 200, "pendaftar": 27724, "submit": 13479, "jabatan": ["Tenaga Siber dan Sandi"]}], "totals": {"pelamar": 3572881, "submit": 3120545, "as_of": "2026-12-25T10:30:00+07:00"}};

(function () {
  var fmt = new Intl.NumberFormat("id-ID");

  function formatNumber(n) {
    return fmt.format(n);
  }

  function formatIndonesianAsOf(isoStr) {
    var months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    var parts = isoStr.split("T");
    var dateParts = parts[0].split("-");
    var timeParts = parts[1].split(":");
    var year = dateParts[0];
    var month = months[parseInt(dateParts[1], 10) - 1];
    var day = parseInt(dateParts[2], 10);
    var hour = timeParts[0];
    var minute = timeParts[1];
    return day + " " + month + " " + year + ", pukul " + hour + "." + minute + " WIB";
  }

  function getTierBadge(ratio) {
    if (ratio >= 100) return "Ketat";
    if (ratio >= 30) return "Ramai";
    if (ratio >= 10) return "Sedang";
    return "Longgar";
  }

  function renderTotals() {
    var totalPelamar = DATA.totals.pelamar;
    var totalSubmit = DATA.totals.submit;
    var belumSubmit = totalPelamar - totalSubmit;
    var asOfFormatted = formatIndonesianAsOf(DATA.totals.as_of);

    document.getElementById("hero-subline").textContent = "Data dari unggahan resmi BKN per " + asOfFormatted;
    document.getElementById("total-pelamar").textContent = formatNumber(totalPelamar);
    document.getElementById("total-submit").textContent = formatNumber(totalSubmit);
    document.getElementById("total-belum-submit").textContent = formatNumber(belumSubmit);
    document.getElementById("data-source").textContent = DATA.source;
    document.getElementById("updated-stamp").textContent = "Pembaruan data: " + asOfFormatted;
  }

  function createStatBox(label, valueText) {
    var box = document.createElement("div");
    var labelEl = document.createElement("div");
    labelEl.className = "hint";
    labelEl.textContent = label;
    var valEl = document.createElement("div");
    valEl.style.fontWeight = "700";
    valEl.textContent = valueText;
    box.appendChild(labelEl);
    box.appendChild(valEl);
    return box;
  }

  function renderList() {
    var query = document.getElementById("search-input").value.trim().toLowerCase();
    var sortMode = document.getElementById("sort-select").value;
    var container = document.getElementById("instansi-list");
    var countEl = document.getElementById("result-count");

    var items = DATA.instansi.filter(function (item) {
      return item.name.toLowerCase().indexOf(query) !== -1;
    });

    items.sort(function (a, b) {
      var ratioA = a.pendaftar / a.slot;
      var ratioB = b.pendaftar / b.slot;
      if (sortMode === "pendaftar-asc") return a.pendaftar - b.pendaftar;
      if (sortMode === "persaingan-desc") return ratioB - ratioA;
      if (sortMode === "persaingan-asc") return ratioA - ratioB;
      return b.pendaftar - a.pendaftar;
    });

    countEl.textContent = "Menampilkan " + formatNumber(items.length) + " dari " + formatNumber(DATA.instansi.length) + " instansi.";
    container.textContent = "";

    if (items.length === 0) {
      var emptyCard = document.createElement("div");
      emptyCard.className = "card";
      var emptyMsg = document.createElement("p");
      emptyMsg.style.margin = "0 0 12px";
      emptyMsg.textContent = "Tidak ada instansi yang cocok dengan pencarian Anda.";
      var resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "btn quiet";
      resetBtn.textContent = "Reset pencarian";
      resetBtn.addEventListener("click", function () {
        document.getElementById("search-input").value = "";
        renderList();
      });
      emptyCard.appendChild(emptyMsg);
      emptyCard.appendChild(resetBtn);
      container.appendChild(emptyCard);
      return;
    }

    items.forEach(function (item) {
      var ratio = item.slot > 0 ? item.pendaftar / item.slot : 0;
      var roundedRatio = Math.round(ratio);
      var tier = getTierBadge(ratio);
      var submitPct = item.pendaftar > 0 ? (item.submit / item.pendaftar) * 100 : 0;
      var submitPctClamped = Math.max(0, Math.min(100, submitPct));
      var submitPctLabel = submitPctClamped.toFixed(1).replace(".", ",") + "%";

      var card = document.createElement("article");
      card.className = "card";

      var topRow = document.createElement("div");
      topRow.style.display = "flex";
      topRow.style.justifyContent = "space-between";
      topRow.style.alignItems = "flex-start";
      topRow.style.gap = "10px";
      topRow.style.marginBottom = "10px";

      var titleWrap = document.createElement("div");
      var title = document.createElement("h2");
      title.style.margin = "0 0 4px";
      title.style.fontSize = "1.05rem";
      title.textContent = item.name;
      titleWrap.appendChild(title);

      var typeText = document.createElement("div");
      typeText.className = "hint";
      typeText.textContent = item.type === "kementerian" ? "Kementerian" : "Lembaga";
      if (item.jabatan && item.jabatan.length > 0) {
        typeText.textContent += " • " + item.jabatan.join(", ");
      }
      titleWrap.appendChild(typeText);

      var badge = document.createElement("span");
      badge.className = "badge";
      badge.style.flexShrink = "0";
      badge.textContent = tier;

      topRow.appendChild(titleWrap);
      topRow.appendChild(badge);
      card.appendChild(topRow);

      var metricsGrid = document.createElement("div");
      metricsGrid.style.display = "grid";
      metricsGrid.style.gridTemplateColumns = "repeat(auto-fit,minmax(130px,1fr))";
      metricsGrid.style.gap = "10px";
      metricsGrid.style.marginBottom = "12px";

      metricsGrid.appendChild(createStatBox("Kuota / Formasi", formatNumber(item.slot)));
      metricsGrid.appendChild(createStatBox("Pendaftar", formatNumber(item.pendaftar)));
      metricsGrid.appendChild(createStatBox("Submit", formatNumber(item.submit)));
      metricsGrid.appendChild(createStatBox("Persaingan", "±" + formatNumber(roundedRatio) + " pelamar per kuota"));
      card.appendChild(metricsGrid);

      var progressHeader = document.createElement("div");
      progressHeader.style.display = "flex";
      progressHeader.style.justifyContent = "space-between";
      progressHeader.style.alignItems = "center";
      progressHeader.style.marginBottom = "6px";

      var progressLabel = document.createElement("span");
      progressLabel.className = "hint";
      progressLabel.textContent = "Progres submit dari pendaftar";

      var progressValue = document.createElement("span");
      progressValue.className = "hint";
      progressValue.style.fontWeight = "700";
      progressValue.textContent = submitPctLabel;

      progressHeader.appendChild(progressLabel);
      progressHeader.appendChild(progressValue);
      card.appendChild(progressHeader);

      var track = document.createElement("div");
      track.style.width = "100%";
      track.style.height = "8px";
      track.style.background = "rgba(11,42,107,0.12)";
      track.style.borderRadius = "999px";
      track.style.overflow = "hidden";

      var fill = document.createElement("div");
      fill.style.width = submitPctClamped.toFixed(2) + "%";
      track.setAttribute("aria-valuenow", String(Math.round(submitPctClamped)));
      fill.style.height = "100%";
      fill.style.background = "#0B2A6B";
      fill.style.borderRadius = "999px";

      track.appendChild(fill);
      card.appendChild(track);

      container.appendChild(card);
    });
  }

  renderTotals();
  renderList();

  document.getElementById("search-input").addEventListener("input", renderList);
  document.getElementById("sort-select").addEventListener("change", renderList);
})();
