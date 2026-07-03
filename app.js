const criteria = [
  {
    id: "cerita",
    label: "Cerita",
    description: "alur, konflik, dan konsistensi plot",
  },
  {
    id: "akting",
    label: "Akting",
    description: "ekspresi, dialog, dan chemistry pemain",
  },
  {
    id: "visual",
    label: "Visual",
    description: "sinematografi, warna, efek, dan lokasi",
  },
  {
    id: "audio",
    label: "Audio",
    description: "musik, efek suara, dan kejernihan dialog",
  },
  {
    id: "kesan",
    label: "Kesan",
    description: "kepuasan, emosi, dan rekomendasi penonton",
  },
];

const fuzzyLabels = {
  sangatRendah: { label: "Sangat Rendah", score: 1 },
  rendah: { label: "Rendah", score: 2 },
  sedang: { label: "Sedang", score: 3 },
  tinggi: { label: "Tinggi", score: 4 },
  sangatTinggi: { label: "Sangat Tinggi", score: 5 },
};

const criteriaList = document.querySelector("#criteria-list");
const filmList = document.querySelector("#film-list");
const filmSearch = document.querySelector("#film-search");
const selectedFilmPanel = document.querySelector("#selected-film");
const ratingFieldset = document.querySelector("#rating-fieldset");
const membershipTable = document.querySelector("#membership-table");
const rulesList = document.querySelector("#rules-list");
const inferenceLog = document.querySelector("#inference-log");
const finalRating = document.querySelector("#final-rating");
const finalCategory = document.querySelector("#final-category");
const averageInput = document.querySelector("#average-input");
const activeRulesCount = document.querySelector("#active-rules-count");
const alphaTotal = document.querySelector("#alpha-total");
const meterFill = document.querySelector("#meter-fill");

const formatter = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const filmCatalog = Array.isArray(window.filmCatalog) ? window.filmCatalog : [];
let selectedFilm = null;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function formatNumber(value) {
  return formatter.format(Number.isFinite(value) ? value : 0);
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setOutput(element, value) {
  element.value = value;
  element.textContent = value;
}

function normalizeRatingInput(value) {
  return clamp(Number.parseFloat(value) || 1, 1, 5);
}

function commitRatingInput(input) {
  input.value = normalizeRatingInput(input.value).toFixed(1);
}

function getMembership(value) {
  const sangatRendah = value <= 1 ? 1 : value >= 2 ? 0 : 2 - value;
  const rendah = 1 - Math.abs(value - 2);
  const sedang = 1 - Math.abs(value - 3);
  const tinggi = 1 - Math.abs(value - 4);
  const sangatTinggi = value <= 4 ? 0 : value >= 5 ? 1 : value - 4;

  return {
    sangatRendah: clamp(sangatRendah, 0, 1),
    rendah: clamp(rendah, 0, 1),
    sedang: clamp(sedang, 0, 1),
    tinggi: clamp(tinggi, 0, 1),
    sangatTinggi: clamp(sangatTinggi, 0, 1),
  };
}

function getConsequent(ruleScore) {
  if (ruleScore < 1.5) {
    return "sangatKurang";
  }

  if (ruleScore < 2.5) {
    return "kurang";
  }

  if (ruleScore < 3.5) {
    return "cukup";
  }

  if (ruleScore < 4.5) {
    return "bagus";
  }

  return "sangatBagus";
}

function getCrispOutput(alpha, consequent) {
  if (consequent === "sangatKurang") {
    return 2 - alpha;
  }

  if (consequent === "kurang") {
    return 3 - alpha;
  }

  if (consequent === "cukup") {
    return 2.5 + 0.5 * alpha;
  }

  if (consequent === "bagus") {
    return 3 + alpha;
  }

  return 4 + alpha;
}

function getRuleEvaluation(selectedLabels, alpha) {
  const ruleScore =
    selectedLabels.reduce((sum, { key }) => sum + fuzzyLabels[key].score, 0) /
    selectedLabels.length;
  const consequent = getConsequent(ruleScore);

  return {
    ruleScore,
    consequent,
    z: clamp(getCrispOutput(alpha, consequent), 1, 5),
  };
}

function getCategory(rating) {
  if (rating < 1.8) {
    return "Sangat Kurang";
  }

  if (rating < 2.6) {
    return "Kurang";
  }

  if (rating < 3.5) {
    return "Cukup";
  }

  if (rating < 4.35) {
    return "Bagus";
  }

  return "Sangat Bagus";
}

function createCriteriaInputs() {
  criteriaList.innerHTML = criteria
    .map(
      (item) => `
        <section class="criterion">
          <div class="criterion-title">
            <label for="${item.id}">${item.label}</label>
            <span>${item.description}</span>
          </div>
          <div class="rating-input-wrap">
            <input id="${item.id}" name="${item.id}" type="number" min="1" max="5" step="0.1" value="3.0" inputmode="decimal" />
            <span class="input-range">1.0 - 5.0</span>
          </div>
          <output class="value-badge" for="${item.id}" id="${item.id}-value">3.0</output>
        </section>
      `,
    )
    .join("");
}

function attachPosterFallbacks(container) {
  container.querySelectorAll("img").forEach((image) => {
    image.addEventListener("error", () => {
      const holder = image.closest(".film-card, .selected-film");

      if (holder) {
        holder.classList.add("is-missing-poster");
      }

      image.remove();
    });
  });
}

function renderFilmList(query = "") {
  const normalizedQuery = query.trim().toLowerCase();
  const filteredFilms = filmCatalog.filter((film) => {
    const searchable = `${film.title} ${film.year} ${film.director} ${film.genre}`.toLowerCase();
    return searchable.includes(normalizedQuery);
  });

  if (filteredFilms.length === 0) {
    filmList.innerHTML = '<p class="empty-state">Film tidak ditemukan.</p>';
    return;
  }

  filmList.innerHTML = filteredFilms
    .map((film) => {
      const isSelected = selectedFilm?.id === film.id;
      return `
        <button
          class="film-card${isSelected ? " is-selected" : ""}"
          type="button"
          data-film-id="${escapeHTML(film.id)}"
          role="option"
          aria-selected="${isSelected}"
        >
          <span class="poster-frame">
            <img src="${escapeHTML(film.poster)}" alt="Poster ${escapeHTML(film.title)}" loading="lazy" />
          </span>
          <span class="film-card-copy">
            <strong>${escapeHTML(film.title)}</strong>
            <span>${escapeHTML(film.year)} - ${escapeHTML(film.genre)}</span>
          </span>
        </button>
      `;
    })
    .join("");

  attachPosterFallbacks(filmList);
}

function renderSelectedFilm() {
  if (!selectedFilm) {
    selectedFilmPanel.hidden = true;
    selectedFilmPanel.innerHTML = "";
    return;
  }

  selectedFilmPanel.hidden = false;
  selectedFilmPanel.innerHTML = `
    <span class="poster-frame selected-poster">
      <img src="${escapeHTML(selectedFilm.poster)}" alt="Poster ${escapeHTML(selectedFilm.title)}" />
    </span>
    <span class="selected-film-copy">
      <span class="selected-label">Film Terpilih</span>
      <strong>${escapeHTML(selectedFilm.title)} (${escapeHTML(selectedFilm.year)})</strong>
      <span>${escapeHTML(selectedFilm.director)} - ${escapeHTML(selectedFilm.genre)}</span>
      <a href="${escapeHTML(selectedFilm.sourceUrl)}" target="_blank" rel="noopener noreferrer">Sumber Wikipedia</a>
    </span>
  `;

  attachPosterFallbacks(selectedFilmPanel);
}

function selectFilm(filmId) {
  selectedFilm = filmCatalog.find((film) => film.id === filmId) ?? null;
  ratingFieldset.disabled = !selectedFilm;
  renderSelectedFilm();
  renderFilmList(filmSearch.value);
  updateApp();
}

function getInputValues() {
  return criteria.reduce((values, item) => {
    values[item.id] = normalizeRatingInput(document.querySelector(`#${item.id}`).value);
    return values;
  }, {});
}

function buildActiveRules(memberships) {
  const activeRules = [];

  function visit(index, selectedLabels, alphaValues) {
    if (index === criteria.length) {
      const alpha = Math.min(...alphaValues);

      if (alpha <= 0) {
        return;
      }

      const evaluation = getRuleEvaluation(selectedLabels, alpha);

      activeRules.push({
        alpha,
        z: evaluation.z,
        consequent: evaluation.consequent,
        ruleScore: evaluation.ruleScore,
        labels: selectedLabels,
      });
      return;
    }

    const criterion = criteria[index];
    Object.entries(fuzzyLabels).forEach(([key, meta]) => {
      const membership = memberships[criterion.id][key];

      visit(
        index + 1,
        [...selectedLabels, { criterion, key, label: meta.label, membership }],
        [...alphaValues, membership],
      );
    });
  }

  visit(0, [], []);

  return activeRules.sort((a, b) => b.alpha - a.alpha || b.z - a.z);
}

function calculate(values) {
  const memberships = criteria.reduce((result, item) => {
    result[item.id] = getMembership(values[item.id]);
    return result;
  }, {});

  const rules = buildActiveRules(memberships);
  const totalAlpha = rules.reduce((sum, rule) => sum + rule.alpha, 0);
  const weightedOutput = rules.reduce((sum, rule) => sum + rule.alpha * rule.z, 0);
  const rating = totalAlpha > 0 ? weightedOutput / totalAlpha : 0;
  const average = criteria.reduce((sum, item) => sum + values[item.id], 0) / criteria.length;

  return {
    memberships,
    rules,
    totalAlpha,
    rating: clamp(rating, 1, 5),
    average,
  };
}

function renderMembershipTable(memberships) {
  membershipTable.innerHTML = criteria
    .map((item) => {
      const membership = memberships[item.id];
      return `
        <tr>
          <td>${item.label}</td>
          <td>${formatNumber(membership.sangatRendah)}</td>
          <td>${formatNumber(membership.rendah)}</td>
          <td>${formatNumber(membership.sedang)}</td>
          <td>${formatNumber(membership.tinggi)}</td>
          <td>${formatNumber(membership.sangatTinggi)}</td>
        </tr>
      `;
    })
    .join("");
}

function getRuleSentence(rule) {
  const antecedents = rule.labels
    .map(({ criterion, label }) => `${criterion.label} ${label}`)
    .join(", ");
  const consequentLabels = {
    sangatKurang: "Rating Sangat Kurang",
    kurang: "Rating Kurang",
    cukup: "Rating Cukup",
    bagus: "Rating Bagus",
    sangatBagus: "Rating Sangat Bagus",
  };

  return `IF ${antecedents} THEN ${consequentLabels[rule.consequent]}`;
}

function renderRules(rules) {
  if (rules.length === 0) {
    rulesList.innerHTML = '<p class="empty-state">Tidak ada aturan aktif.</p>';
    return;
  }

  rulesList.innerHTML = rules
    .slice(0, 6)
    .map(
      (rule) => `
        <article class="rule-item">
          <p>${getRuleSentence(rule)}</p>
          <div class="rule-meta">
            <span>alpha ${formatNumber(rule.alpha)}</span>
            <span>z ${formatNumber(rule.z)}</span>
            <span>skor ${formatNumber(rule.ruleScore)}</span>
          </div>
        </article>
      `,
    )
    .join("");
}

function renderInferenceLog(values, result) {
  const inputRows = criteria
    .map((item) => `${item.label}: ${formatNumber(values[item.id])}`)
    .join(" | ");
  const dominantRules = result.rules.slice(0, 10);
  const numerator = result.rules.reduce((sum, rule) => sum + rule.alpha * rule.z, 0);

  inferenceLog.innerHTML = `
    <section class="log-step">
      <h3>1. Input</h3>
      <p>${escapeHTML(inputRows)}</p>
    </section>
    <section class="log-step">
      <h3>2. Fuzzifikasi</h3>
      <p>Setiap input diubah menjadi derajat keanggotaan: Sangat Rendah, Rendah, Sedang, Tinggi, dan Sangat Tinggi.</p>
    </section>
    <section class="log-step">
      <h3>3. Inferensi Aturan</h3>
      <p>Aturan aktif dihitung dengan alpha = min(derajat keanggotaan). Nilai z diperoleh dari invers fungsi output monoton. Ditampilkan 10 aturan terkuat dari ${result.rules.length} aturan aktif.</p>
      <div class="log-rule-list">
        ${dominantRules
          .map(
            (rule, index) => `
              <article class="log-rule">
                <strong>Rule ${index + 1}</strong>
                <span>${escapeHTML(getRuleSentence(rule))}</span>
                <small>alpha ${formatNumber(rule.alpha)} | z ${formatNumber(rule.z)} | skor aturan ${formatNumber(rule.ruleScore)}</small>
              </article>
            `,
          )
          .join("")}
      </div>
    </section>
    <section class="log-step">
      <h3>4. Defuzzifikasi</h3>
      <p>Rating akhir = sum(alpha * z) / sum(alpha)</p>
      <p>${formatNumber(numerator)} / ${formatNumber(result.totalAlpha)} = ${formatNumber(result.rating)}</p>
    </section>
  `;
}

function updateApp() {
  if (!selectedFilm) {
    setOutput(finalRating, "-");
    finalCategory.textContent = "Pilih Film";
    averageInput.textContent = "-";
    activeRulesCount.textContent = "-";
    alphaTotal.textContent = "-";
    meterFill.style.width = "0%";
    membershipTable.innerHTML = "";
    rulesList.innerHTML = '<p class="empty-state">Pilih film untuk melihat aturan aktif.</p>';
    inferenceLog.innerHTML = '<p class="empty-state">Pilih film untuk melihat log perhitungan.</p>';
    return;
  }

  const values = getInputValues();

  criteria.forEach((item) => {
    const displayValue = values[item.id].toFixed(1);
    setOutput(document.querySelector(`#${item.id}-value`), displayValue);
  });

  const result = calculate(values);
  const rating = result.rating;

  setOutput(finalRating, formatNumber(rating));
  finalCategory.textContent = getCategory(rating);
  averageInput.textContent = formatNumber(result.average);
  activeRulesCount.textContent = result.rules.length;
  alphaTotal.textContent = formatNumber(result.totalAlpha);
  meterFill.style.width = `${((rating - 1) / 4) * 100}%`;

  renderMembershipTable(result.memberships);
  renderRules(result.rules);
  renderInferenceLog(values, result);
}

createCriteriaInputs();
renderFilmList();
document.querySelectorAll('.rating-input-wrap input[type="number"]').forEach((input) => {
  input.addEventListener("input", updateApp);
  input.addEventListener("change", () => {
    commitRatingInput(input);
    updateApp();
  });
});
filmSearch.addEventListener("input", () => {
  renderFilmList(filmSearch.value);
});
filmList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-film-id]");

  if (button) {
    selectFilm(button.dataset.filmId);
  }
});
updateApp();
