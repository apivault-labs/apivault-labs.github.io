const API = "https://api.apify.com/v2/store?username=apivault_labs&limit=100";
const CATEGORY_LABELS = {
  GENERATE_LEADS: "Lead generation",
  RESEARCH_MARKETS_AND_COMPETITORS: "Market research",
  DEVELOPER_TOOLS: "Developer tools",
  COLLECT_AND_DISTRIBUTE_CONTENT: "Content",
  TRACK_PRODUCTS_AND_PRICES: "Price tracking",
  BRAND_MONITORING: "Brand monitoring",
  ANALYZE_SEO_AND_MARKETING: "SEO & marketing",
  B2B_AND_COMPANY_DATA: "Company data",
  SOCIAL_MEDIA: "Social media",
  ECOMMERCE: "E-commerce",
  AI_TOOLS: "AI tools",
  OTHER: "Other",
};
const menu = document.querySelector("#menu");
menu.onclick = () =>
  menu.setAttribute(
    "aria-expanded",
    menu.getAttribute("aria-expanded") !== "true",
  );
document.querySelector("#nav").onclick = () =>
  menu.setAttribute("aria-expanded", "false");
let actors = [],
  activeCategory = "ALL",
  visible = 12;
const grid = document.querySelector("#actorGrid");
const template = document.querySelector("#cardTemplate");
const filters = document.querySelector("#filters");
const searchInput = document.querySelector("#searchInput");
const sortSelect = document.querySelector("#sortSelect");
const resultCount = document.querySelector("#resultCount");
const loadMore = document.querySelector("#loadMore");
let offline = false;

const compact = (n) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n ?? "—");
const success = (a) => {
  const s = a.stats?.publicActorRunStats30Days || {};
  return s.TOTAL ? Math.round(((s.SUCCEEDED || 0) / s.TOTAL) * 100) : null;
};
const category = (a) => a.categories?.[0] || "OTHER";

function buildFilters() {
  const counts = actors.reduce((m, a) => {
    (a.categories || ["OTHER"]).forEach((c) => (m[c] = (m[c] || 0) + 1));
    return m;
  }, {});
  const keys = Object.keys(CATEGORY_LABELS)
    .filter((k) => counts[k])
    .sort((a, b) => counts[b] - counts[a]);
  filters.innerHTML = "";
  [["ALL", actors.length], ...keys.map((k) => [k, counts[k]])].forEach(
    ([key, count]) => {
      const b = document.createElement("button");
      b.className = `filter${key === activeCategory ? " active" : ""}`;
      b.textContent = `${key === "ALL" ? "All" : CATEGORY_LABELS[key] || key.replaceAll("_", " ")} В· ${count}`;
      b.setAttribute("aria-pressed", key === activeCategory);
      b.onclick = () => {
        activeCategory = key;
        visible = 12;
        buildFilters();
        render();
        filters.querySelector(".active").focus({ preventScroll: true });
      };
      filters.appendChild(b);
    },
  );
}

function filtered() {
  const q = searchInput.value.trim().toLowerCase();
  const list = actors.filter(
    (a) =>
      (activeCategory === "ALL" || a.categories?.includes(activeCategory)) &&
      (!q ||
        `${a.title} ${a.description} ${(a.categories || []).join(" ")}`
          .toLowerCase()
          .includes(q)),
  );
  return list.sort((a, b) => {
    if (sortSelect.value === "name") return a.title.localeCompare(b.title);
    if (sortSelect.value === "rating")
      return (
        (b.stats?.actorReviewRating || 0) - (a.stats?.actorReviewRating || 0) ||
        (b.stats?.totalUsers || 0) - (a.stats?.totalUsers || 0)
      );
    if (sortSelect.value === "trending")
      return (
        (b.stats?.totalUsers30Days || 0) - (a.stats?.totalUsers30Days || 0)
      );
    return (b.stats?.totalUsers || 0) - (a.stats?.totalUsers || 0);
  });
}

function render() {
  const list = filtered();
  grid.innerHTML = "";
  resultCount.textContent = `${list.length} Actor${list.length === 1 ? "" : "s"} found`;
  if (!list.length) {
    grid.innerHTML =
      '<div class="empty">No Actors match this search. Try a platform name or a broader category.</div>';
    loadMore.hidden = true;
    return;
  }
  list.slice(0, visible).forEach((a) => {
    const card = template.content.firstElementChild.cloneNode(true),
      cat = category(a),
      s = a.stats || {};

    card.querySelector(".card-category").textContent =
      CATEGORY_LABELS[cat] || cat.replaceAll("_", " ");
    card.querySelector("h3").textContent = a.title;
    card.querySelector("p").textContent = a.description;
    const metrics = card.querySelector(".card-stats");
    if (!offline) {
      const rate = success(a);
      metrics.textContent = [
        compact(s.totalUsers) + " users",
        rate === null ? "" : rate + "% success (30d)",
        s.actorReviewRating
          ? Number(s.actorReviewRating).toFixed(1) + " / 5"
          : "",
      ]
        .filter(Boolean)
        .join("   ·   ");
    }
    const link = card.querySelector(".card-link");
    link.href = `https://apify.com/${a.username}/${a.name}`;
    grid.appendChild(card);
  });
  loadMore.hidden = visible >= list.length;
}

async function fetchCatalog() {
  const pages = [];
  const signal = AbortSignal.timeout(9000);
  do {
    const response = await fetch(API + "&offset=" + pages.length, { signal });
    if (!response.ok) throw Error("Store unavailable");
    const { data } = await response.json();
    if (!data.items.length) throw Error("Missing page");
    pages.push(...data.items);
    if (pages.length >= data.total) break;
  } while (true);
  return [...new Map(pages.map((a) => [a.name, a])).values()];
}

async function init() {
  const status = document.querySelector(".live-dot");
  try {
    actors = await fetchCatalog();
    status.textContent = "Live from Apify";
  } catch {
    offline = true;
    try {
      actors = await (await fetch("catalog.json")).json();
      status.textContent = "Saved catalog";
      sortSelect.value = "name";
      sortSelect.disabled = true;
    } catch {
      resultCount.textContent = "Catalog unavailable";
      grid.innerHTML =
        '<div class="empty"><a href="https://apify.com/apivault_labs">Browse tools on Apify ↗</a></div>';
      searchInput.disabled = sortSelect.disabled = true;
      return;
    }
  }
  buildFilters();
  render();
}

searchInput.addEventListener("input", () => {
  visible = 12;
  render();
});
sortSelect.addEventListener("change", () => {
  visible = 12;
  render();
});
loadMore.addEventListener("click", () => {
  visible += 12;
  render();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement !== searchInput) {
    e.preventDefault();
    searchInput.focus();
  }
});
init();
