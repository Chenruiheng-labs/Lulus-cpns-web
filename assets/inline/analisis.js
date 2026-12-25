
    (function () {
      const root = document.getElementById("analysis-content");
      const sections = ["TWK", "TIU", "TKP"];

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
        const value = topic.section === "TKP"
          ? topic.score_ratio
          : topic.accuracy;

        if (typeof value !== "number" || !isFinite(value)) {
          return null;
        }

        return Math.max(0, Math.min(100, value * 100));
      }

      function topicName(topic) {
        return String(topic.topic_tag || "Topik lainnya")
          .replace(/[_-]+/g, " ")
          .replace(/\b\w/g, function (letter) {
            return letter.toUpperCase();
          });
      }

      function weakestTopic(topics) {
        const qualifying = topics
          .filter(function (topic) {
            return Number(topic.attempts || 0) >= 5 && percentage(topic) !== null;
          })
          .sort(function (a, b) {
            const scoreDifference = percentage(a) - percentage(b);
            if (scoreDifference !== 0) {
              return scoreDifference;
            }

            const attemptsDifference = Number(b.attempts || 0) - Number(a.attempts || 0);
            if (attemptsDifference !== 0) {
              return attemptsDifference;
            }

            return String(a.topic_tag || "").localeCompare(String(b.topic_tag || ""));
          });

        return qualifying.length ? qualifying[0] : null;
      }

      function renderTopic(topic) {
        const item = document.createElement("div");
        item.style.marginTop = "1rem";

        const heading = document.createElement("p");
        heading.style.marginBottom = "0.35rem";

        const strong = document.createElement("strong");
        strong.textContent = topicName(topic);
        heading.appendChild(strong);

        const attempts = Number(topic.attempts || 0);
        const score = percentage(topic);

        heading.appendChild(document.createTextNode(
          " · " + (score === null ? "—" : Math.round(score) + "%") +
          " · " + attempts + " soal"
        ));
        item.appendChild(heading);

        const barBackground = document.createElement("div");
        barBackground.setAttribute("aria-hidden", "true");
        barBackground.style.width = "100%";
        barBackground.style.height = "8px";
        barBackground.style.overflow = "hidden";
        barBackground.style.borderRadius = "999px";
        barBackground.style.background = "var(--surface-muted, #e8edf3)";

        const bar = document.createElement("div");
        bar.style.width = (score === null ? 0 : score) + "%";
        bar.style.height = "100%";
        bar.style.borderRadius = "999px";
        bar.style.background = "var(--primary, #2563eb)";
        barBackground.appendChild(bar);
        item.appendChild(barBackground);

        if (attempts < 5) {
          const insufficient = document.createElement("p");
          insufficient.className = "hint";
          insufficient.textContent = "Data belum cukup — kerjakan minimal 5 soal per topik.";
          item.appendChild(insufficient);
        }

        return item;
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
          averageText.textContent = "Rata-rata " + Math.round(average) + "%";
          card.appendChild(averageText);
        }

        topics
          .slice()
          .sort(function (a, b) {
            return String(a.topic_tag || "").localeCompare(String(b.topic_tag || ""));
          })
          .forEach(function (topic) {
            card.appendChild(renderTopic(topic));
          });

        const weakest = weakestTopic(topics);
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
            throw new Error("Gagal memuat analisis");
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
  