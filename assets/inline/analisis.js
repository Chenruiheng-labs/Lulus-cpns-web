
    (function () {
      const root = document.getElementById("analysis-content");
      const sections = ["TWK", "TIU", "TKP"];
      const tiuSlugs = new Set([
        "silogisme", "penalaran-induktif", "analitis", "berhitung", "deret-angka",
        "deret-angka-tabel", "perbandingan-kuantitatif", "soal-cerita", "kecukupan-data",
        "analogi-gambar", "serial-gambar", "penalaran-matriks"
      ]);

      function tiuUrl(topic) {
        const slug = String(topic.topic_tag || "").trim().toLowerCase()
          .replace(/[\s_-]+/g, "-").replace(/^tiu-/, "").replace(/^(verbal|numerik|figural)-/, "")
          .replace(/^penalaran-analitis$/, "analitis").replace(/^deret-angka-bentuk-tabel$/, "deret-angka-tabel");
        return tiuSlugs.has(slug) ? "/latihan-tiu-" + slug : "/latihan-tiu";
      }

      function showLogin() {
        root.innerHTML = "";
        const card = document.createElement("div");
        card.className = "card";

        const title = document.createElement("h2");
        title.textContent = "Login untuk melihat analisis";
        card.appendChild(title);

        const text = document.createElement("p");
        text.textContent = "Login pakai Telegram atau Google — akunmu langsung kepakai di sini.";
        card.appendChild(text);

        const link = document.createElement("a");
        link.className = "primary";
        link.href = "/#login";
        link.textContent = "Login sekarang";
        card.appendChild(link);

        root.appendChild(card);
      }

      function percentage(topic) {
        const weighted = String(topic.section).toUpperCase() === "TKP";
        const value = weighted ? topic.score_ratio : topic.accuracy;

        if (typeof value !== "number" || !isFinite(value)) {
          return null;
        }

        // Accuracy is a percentage, TKP is a ratio. Counts also disambiguate 1% from 1/1.
        const percent = !weighted && Number.isFinite(topic.correct) && topic.attempts > 0
          ? 100 * topic.correct / topic.attempts
          : value <= 1 ? value * 100 : value;
        return Math.max(0, Math.min(100, percent));
      }

      function topicName(topic) {
        return String(topic.topic_tag || "Topik lainnya")
          .replace(/[_-]+/g, " ")
          .replace(/\b\w/g, function (letter) {
            return letter.toUpperCase();
          });
      }

      function compareTopics(a, b) {
        return (percentage(a) ?? 101) - (percentage(b) ?? 101)
          || Number(b.attempts || 0) - Number(a.attempts || 0)
          || String(a.topic_tag || "").localeCompare(String(b.topic_tag || ""));
      }

      function renderTopic(section, topic, focused) {
        const item = document.createElement("li");
        if (focused) item.className = "is-focus";
        const tag = document.createElement("span");
        tag.className = "cardTag";
        tag.textContent = section;
        const strong = document.createElement("strong");
        strong.append(tag, " " + topicName(topic));

        const attempts = Number(topic.attempts || 0);
        const score = percentage(topic);
        const value = document.createElement("span");
        item.append(strong, value);

        if (score === null) {
          value.textContent = "— · " + attempts + " soal";
        } else {
          const total = section === "TKP" ? 5 * attempts : attempts;
          value.textContent = Math.round(score * total / 100) + "/" + total + " · " + Math.round(score) + "%";
          if (section === "TKP") value.title = "Poin dari " + attempts + " soal";
          if (score >= 80) item.classList.add("is-strong");
          const track = document.createElement("div");
          track.className = "diag-bar";
          track.setAttribute("aria-hidden", "true");
          const bar = document.createElement("span");
          bar.style.width = score + "%";
          track.appendChild(bar);
          item.appendChild(track);
        }

        if (attempts < 5) {
          const insufficient = document.createElement("p");
          insufficient.className = "hint";
          insufficient.textContent = "Data belum cukup — kerjakan minimal 5 soal per topik.";
          item.appendChild(insufficient);
        }

        return item;
      }

      function renderRecommendation(topic) {
        const recommendation = document.createElement("div");
        recommendation.className = "reco-card";
        const heading = document.createElement("h3");
        heading.textContent = "Fokus berikutnya: " + topicName(topic);
        const reason = document.createElement("p");
        reason.className = "hint";
        reason.textContent = "Skormu " + Math.round(percentage(topic)) + "% dari " + topic.attempts + " soal.";
        const link = document.createElement("a");
        link.className = "primary";
        link.href = tiuUrl(topic);
        link.textContent = "Latihan TIU";
        link.setAttribute("aria-label", "Latihan TIU: " + topicName(topic));
        recommendation.append(heading, reason, link);
        return recommendation;
      }

      function renderSection(section, topics) {
        const card = document.createElement("article");
        card.className = "card";

        const title = document.createElement("h2");
        title.textContent = section;
        card.appendChild(title);

        const available = topics
          .map(percentage)
          .filter(function (value) {
            return value !== null;
          });

        if (available.length) {
          const average = available.reduce(function (sum, value) {
            return sum + value;
          }, 0) / available.length;

          const averageText = document.createElement("p");
          averageText.className = "hint";
          averageText.textContent = "Rata-rata " + Math.round(average) + "% · " + (section === "TKP" ? "poin" : "jawaban benar");
          card.appendChild(averageText);
        }

        const sorted = topics.slice().sort(compareTopics);
        const qualifying = sorted.filter(function (topic) {
          return Number(topic.attempts || 0) >= 5 && percentage(topic) !== null;
        });
        const weakest = qualifying[0];
        if (sorted.length) {
          const list = document.createElement("ol");
          list.className = "diag-bar-list";
          sorted.forEach(function (topic) {
            list.appendChild(renderTopic(section, topic, topic === weakest));
          });
          card.appendChild(list);
        }

        if (!weakest) {
          const empty = document.createElement("p");
          empty.className = "note";
          empty.textContent = topics.length
            ? "Belum ada data yang cukup untuk menentukan titik lemah."
            : "Belum ada jawaban di bagian ini. Yuk mulai latihan!";
          card.appendChild(empty);
        } else if (percentage(weakest) >= 80) {
          const strong = document.createElement("p");
          strong.className = "note";
          strong.textContent = "Belum ada titik lemah yang jelas — pertahankan!";
          card.appendChild(strong);
        } else if (section === "TIU") {
          qualifying.slice(0, 2).forEach(function (topic) {
            if (percentage(topic) < 80) card.appendChild(renderRecommendation(topic));
          });
        } else {
          const cta = document.createElement("p");
          cta.className = "note";
          cta.appendChild(document.createTextNode(
            "Topik yang paling perlu diasah: " + topicName(weakest) + ". "
          ));

          const link = document.createElement("a");
          link.className = "quiet";
          link.href = "/#drillCard";
          link.textContent = "Latihan topik ini";
          cta.appendChild(link);
          card.appendChild(cta);
        }

        return card;
      }

      function render(data) {
        const topics = Array.isArray(data.topics) ? data.topics : [];
        root.innerHTML = "";

        sections.forEach(function (section) {
          const sectionTopics = topics.filter(function (topic) {
            return String(topic.section || "").toUpperCase() === section;
          });
          root.appendChild(renderSection(section, sectionTopics));
        });
      }

      fetch("https://api.luluscpns.biz.id/api/drill/weakness?bank=skd", {
        method: "GET",
        credentials: "include",
        headers: {
          "Accept": "application/json"
        }
      })
        .then(function (response) {
          if (response.status === 401 || response.status === 403) {
            showLogin();
            return null;
          }

          if (!response.ok) {
            throw new Error("Analisis belum bisa dimuat");
          }

          return response.json();
        })
        .then(function (data) {
          if (data) {
            render(data);
          }
        })
        .catch(function () {
          root.innerHTML = "";
          const card = document.createElement("div");
          card.className = "card";

          const title = document.createElement("h2");
          title.textContent = "Analisis belum bisa dimuat";
          card.appendChild(title);

          const text = document.createElement("p");
          text.textContent = "Coba muat ulang halaman beberapa saat lagi.";
          card.appendChild(text);

          const link = document.createElement("a");
          link.className = "quiet";
          link.href = "/analisis.html";
          link.textContent = "Muat ulang";
          card.appendChild(link);

          root.appendChild(card);
        });
    }());
