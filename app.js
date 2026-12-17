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
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n ?? "вЂ”");
const symbols = {
  search: "M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
  shop: "M3 9l2-6h14l2 6M4 12v9h16v-9M9 21v-6h6v6M3 9q3 6 6 0 3 6 6 0 3 6 6 0",
  place:
    "M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  photo: "M3 5h14v16H3ZM3 17l5-5 4 4 2-2 3 3M19 1v6M16 4h6",
  mail: "M2 5h20v14H2ZM2 6l10 8L22 6",
  graph: "M3 3v18h18M6 15l4-5 4 2 6-7M15 5h5v5",
  code: "M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18",
};
function toolIcon(node, slug, brand) {
  const symbol = /photo|image|upscal|background|watermark/.test(slug)
    ? "photo"
    : /local|location|real-estate/.test(slug)
      ? "place"
      : /email|contact-page/.test(slug)
        ? "mail"
        : /product|store|seller|temu|walmart/.test(slug)
          ? "shop"
          : /tech|domain|hosting|totp|cisa/.test(slug)
            ? "code"
            : /analy|stock|rates|monitor|traffic/.test(slug)
              ? "graph"
              : "search";
  node.dataset.icon = symbol;
  node.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    symbols[symbol] +
    '"/></svg>';
  if (brand) {
    const img = new Image();
    img.alt = "";
    img.onload = () => {
      node.replaceChildren(img);
      node.dataset.icon = "brand";
    };
    img.src = "brands/" + brand + ".svg";
  }
}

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
      b.textContent = `${key === "ALL" ? "All" : CATEGORY_LABELS[key] || key.replaceAll("_", " ")} Р’В· ${count}`;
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

function displayCopy(a) {
  const copy = typeof cardCopy !== "undefined" && cardCopy[a.name];
  return [
    a.title || copy?.[0] || a.name,
    copy?.[1] || a.description,
    copy?.[2],
  ];
}

function filtered() {
  const q = searchInput.value.trim().toLowerCase();
  const list = actors.filter(
    (a) =>
      (activeCategory === "ALL" || a.categories?.includes(activeCategory)) &&
      (!q ||
        `${a.username}/${a.name} ${a.title} ${a.description} ${displayCopy(a)[1]} ${(a.categories || []).join(" ")}`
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
      s = a.stats || {};

    const id = a.username + "/" + a.name;
    card.querySelector(".actor-id").textContent = id;
    const [title, summary, brand] = displayCopy(a);
    toolIcon(card.querySelector(".tool-logo"), a.name, brand);
    card.querySelector("h3").textContent = title;
    card.querySelector("p").textContent = /under maintenance/i.test(
      a.description,
    )
      ? "Collection is under maintenance. Check Apify for updates."
      : summary;
    const users = card.querySelector(".users"),
      rating = card.querySelector(".rating");
    users.hidden = offline || s.totalUsers == null;
    rating.hidden = offline || !(s.actorReviewRating > 0);
    if (!users.hidden) {
      users.querySelector("b").textContent = compact(s.totalUsers);
      users.title = s.totalUsers.toLocaleString("en-US") + " users";
      users.setAttribute("aria-label", users.title);
    }
    if (!rating.hidden) {
      const value = Number(s.actorReviewRating).toFixed(1);
      const count = s.actorReviewCount;
      rating.querySelector("b").textContent =
        value +
        (count != null ? " (" + count.toLocaleString("en-US") + ")" : "");
      rating.title = value + " out of 5";
      rating.setAttribute("aria-label", rating.title);
    }
    const link = card.querySelector(".card-link");
    link.href = "https://apify.com/" + a.username + "/" + a.name;
    link.setAttribute("aria-label", "Open " + title + " on Apify");
    link.title = "Open on Apify В· " + id;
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
        '<div class="empty"><a href="https://apify.com/apivault_labs">Browse tools on Apify в†—</a></div>';
      searchInput.disabled = sortSelect.disabled = true;
      return;
    }
  }
  buildFilters();
  render();
  initShowcase(actors, offline);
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
