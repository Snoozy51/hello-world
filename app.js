const CRITERIA = [
  { key: "aroma", label: "Aroma & Freshness", desc: "Does it smell like it just came off the comal?" },
  { key: "texture", label: "Texture & Pliability", desc: "The tear test — soft, sturdy, no cracking." },
  { key: "flavor", label: "Flavor Complexity", desc: "Toasted corn, buttery flour, subtle sweetness..." },
  { key: "char", label: "Griddle Character", desc: "Those little toasted spots and blister marks." },
  { key: "finish", label: "Aftertaste & Finish", desc: "What lingers after the last bite?" },
];

const STORAGE_KEY = "tortilla-critic-entries";

const BADGES = [
  { min: 90, label: "★ Michelin Masa ★", color: "#e8552a" },
  { min: 75, label: "Taquería Approved", color: "#5a8f3c" },
  { min: 60, label: "Solid Wrap", color: "#d9a24b" },
  { min: 40, label: "Needs Work", color: "#8a7360" },
  { min: 0, label: "Back to the Comal", color: "#6b3f2a" },
];

const criteriaEl = document.getElementById("criteria");
const form = document.getElementById("ratingForm");
const entryList = document.getElementById("entryList");
const emptyState = document.getElementById("emptyState");
const sortSelect = document.getElementById("sortSelect");
const toast = document.getElementById("toast");

const ratings = {};

function buildCriteria() {
  CRITERIA.forEach((c) => {
    ratings[c.key] = 0;

    const row = document.createElement("div");
    row.className = "criterion";

    const label = document.createElement("div");
    label.innerHTML = `<span class="crit-label">${c.label}</span><span class="crit-desc">${c.desc}</span>`;

    const starsWrap = document.createElement("div");
    starsWrap.className = "stars";
    starsWrap.dataset.key = c.key;

    for (let i = 1; i <= 5; i++) {
      const star = document.createElement("span");
      star.className = "star";
      star.textContent = "★";
      star.dataset.value = i;
      starsWrap.appendChild(star);
    }

    starsWrap.addEventListener("click", (e) => {
      const target = e.target.closest(".star");
      if (!target) return;
      const value = Number(target.dataset.value);
      ratings[c.key] = value;
      paintStars(starsWrap, value);
    });

    row.appendChild(label);
    row.appendChild(starsWrap);
    criteriaEl.appendChild(row);
  });
}

function paintStars(wrap, value) {
  [...wrap.children].forEach((star) => {
    star.classList.toggle("filled", Number(star.dataset.value) <= value);
  });
}

function resetForm() {
  form.reset();
  CRITERIA.forEach((c) => (ratings[c.key] = 0));
  document.querySelectorAll(".stars").forEach((wrap) => paintStars(wrap, 0));
}

function getBadge(score) {
  return BADGES.find((b) => score >= b.min);
}

function loadEntries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveEntries(entries) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove("show"), 2200);
}

function computeScore(entry) {
  const total = CRITERIA.reduce((sum, c) => sum + entry.ratings[c.key], 0);
  return Math.round((total / (CRITERIA.length * 5)) * 100);
}

function sortEntries(entries) {
  const mode = sortSelect.value;
  const sorted = [...entries];
  if (mode === "score-desc") sorted.sort((a, b) => computeScore(b) - computeScore(a));
  else if (mode === "score-asc") sorted.sort((a, b) => computeScore(a) - computeScore(b));
  else sorted.sort((a, b) => b.createdAt - a.createdAt);
  return sorted;
}

function render() {
  const entries = loadEntries();
  entryList.innerHTML = "";
  emptyState.style.display = entries.length ? "none" : "block";

  sortEntries(entries).forEach((entry) => {
    const score = computeScore(entry);
    const badge = getBadge(score);

    const li = document.createElement("li");
    li.className = "entry";

    const breakdown = CRITERIA.map(
      (c) => `<span class="chip">${c.label.split(" ")[0]}: ${entry.ratings[c.key]}★</span>`
    ).join("");

    li.innerHTML = `
      <button class="delete-btn" title="Remove entry">✕</button>
      <div class="entry-top">
        <div>
          <div class="entry-name">${escapeHtml(entry.name)}</div>
          <span class="entry-type">${escapeHtml(entry.type)}</span>
        </div>
        <div class="entry-score">
          <div class="num">${score}</div>
          <div class="label">/ 100</div>
        </div>
      </div>
      <span class="badge" style="background:${badge.color}">${badge.label}</span>
      ${entry.notes ? `<p class="entry-notes">"${escapeHtml(entry.notes)}"</p>` : ""}
      <div class="entry-breakdown">${breakdown}</div>
    `;

    li.querySelector(".delete-btn").addEventListener("click", () => {
      const remaining = loadEntries().filter((e) => e.id !== entry.id);
      saveEntries(remaining);
      render();
      showToast("Entry removed 🗑️");
    });

    entryList.appendChild(li);
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = document.getElementById("tName").value.trim();
  const type = document.getElementById("tType").value;
  const notes = document.getElementById("tNotes").value.trim();

  if (!name) return;

  const anyRated = CRITERIA.some((c) => ratings[c.key] > 0);
  if (!anyRated) {
    showToast("Rate at least one category first! ⭐");
    return;
  }

  const entry = {
    id: Date.now() + Math.random().toString(16).slice(2),
    name,
    type,
    notes,
    ratings: { ...ratings },
    createdAt: Date.now(),
  };

  const entries = loadEntries();
  entries.push(entry);
  saveEntries(entries);

  resetForm();
  render();

  const score = computeScore(entry);
  showToast(`${name} scored ${score}/100 — ${getBadge(score).label} 🌮`);
});

sortSelect.addEventListener("change", render);

buildCriteria();
render();
