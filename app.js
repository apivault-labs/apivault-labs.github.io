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
let actors = [],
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
    img.src = "/brands/" + brand + ".svg";
  }
}

function displayCopy(a) {
  const copy = typeof cardCopy !== "undefined" && cardCopy[a.name];
  return [
    a.title || copy?.[0] || a.name,
    copy?.[1] || a.description,
    copy?.[2],
  ];
}

const $ = (id) => document.getElementById(id);
const drawer = $("filterDrawer"),
  prices = $("prices"),
  suggestions = $("suggestions");
const groups = {
  category: "Categories",
  platform: "Platforms",
  rating: "Rating",
  pricing: "Pricing",
};
const selected = {
  category: new Set(),
  platform: new Set(),
  rating: new Set(),
  pricing: new Set(),
};
const models = {
  FREE: "Free",
  PAY_PER_EVENT: "Pay per event",
  PAY_PER_RESULT: "Pay per result",
  FLAT_PRICE_PER_MONTH: "Monthly rental",
};
const platforms =
  "Facebook|Google|Instagram|WhatsApp|YouTube|LinkedIn|Shopify|TikTok|WooCommerce|Amazon|Trustpilot|Reddit|Zillow|GitHub|Threads|Wix|Yelp|Indeed|Walmart|Temu|Substack|Glassdoor|Airbnb|Telegram|Pinterest|Crunchbase|WordPress|Upwork|Fiverr|BigCommerce|Squarespace|Magento|Bluesky|Steam|Bilibili|Joomla|Mailchimp".split(
    "|",
  );
let bookmarks = new Set(),
  onlySaved = false,
  activeOption = -1;
try {
  bookmarks = new Set(JSON.parse(localStorage.getItem("av-saved") || "[]"));
} catch {}
const normalize = (s) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
function prepare(a) {
  const [title, copy, brand] = displayCopy(a);
  const tags = a.categories || [];
  a.category = tags.filter((c) => CATEGORY_LABELS[c]);
  if (!a.category.length) a.category = ["OTHER"];
  const names =
    " " + normalize([a.name, title, brand, ...tags].join(" ")) + " ";
  a.platform = platforms.filter((n) =>
    names.includes(" " + n.toLowerCase() + " "),
  );
  if (tags.includes("X_TWITTER")) a.platform.push("X / Twitter");
  if (tags.includes("GOOGLE_MAPS")) a.platform.push("Google Maps");
  if (tags.includes("APPLE_APP_STORE")) a.platform.push("App Store");
  if (tags.includes("GOOGLE_PLAY")) a.platform.push("Google Play");
  if (!a.platform.length) a.platform = ["Other"];
  const model = a.currentPricingInfo?.pricingModel;
  a.pricing = [models[model] || "See Apify"];
  const rating = a.stats?.actorReviewRating;
  a.rating = [4, 4.5].filter((n) => rating >= n).map((n) => n + " & up");
  const tasks = [];
  if (
    tags.includes("EMAIL_PHONE_EXTRACTION") ||
    /emails?/i.test(title + " " + copy)
  )
    tasks.push("find emails email finder extract email");
  if (
    tags.includes("TRACK_PRODUCTS_AND_PRICES") ||
    /prices?/i.test(title + " " + copy)
  )
    tasks.push("track prices price monitoring");
  if (tags.includes("GENERATE_LEADS")) tasks.push("find leads");
  a.search = normalize(
    [
      a.username,
      a.name,
      title,
      copy,
      a.description,
      ...tags,
      ...a.platform,
      ...a.category.map((c) => CATEGORY_LABELS[c]),
      ...tasks,
    ].join(" "),
  );
}
function matches(a, exclude) {
  return (
    (!onlySaved || bookmarks.has(a.name)) &&
    Object.keys(groups).every(
      (k) =>
        k === exclude ||
        !selected[k].size ||
        a[k].some((v) => selected[k].has(v)),
    )
  );
}
function row(name, text, type = "checkbox") {
  const label = document.createElement("label"),
    input = document.createElement("input"),
    count = document.createElement("small");
  input.type = type;
  input.name = name;
  input.value = text;
  label.append(
    input,
    document.createTextNode(CATEGORY_LABELS[text] || text),
    count,
  );
  return { label, input, count };
}
const savedRow = row("saved", "Saved");
savedRow.input.onchange = () => {
  onlySaved = savedRow.input.checked;
  resetPage();
};
function buildFilters() {
  const facets = $("facets");
  facets.replaceChildren(savedRow.label);
  for (const [key, title] of Object.entries(groups)) {
    const options = [...new Set(actors.flatMap((a) => a[key]))];
    if (!options.length || (key === "pricing" && offline && !actors[0]?.savedAt)) continue;
    const counts = (v) => actors.filter((a) => a[key].includes(v)).length;
    options.sort((a, b) =>
      a === "Other" || a === "OTHER"
        ? 1
        : b === "Other" || b === "OTHER"
          ? -1
          : key === "rating"
            ? a.localeCompare(b)
            : counts(b) - counts(a) || a.localeCompare(b),
    );
    const section = document.createElement("fieldset"),
      legend = document.createElement("legend");
    legend.textContent = title;
    section.append(legend);
    if (key === "rating") options.unshift("Any rating");
    for (const value of options) {
      const { label, input } = row(
        key,
        value,
        key === "rating" ? "radio" : "checkbox",
      );
      input.checked =
        value === "Any rating"
          ? !selected.rating.size
          : selected[key].has(value);
      input.onchange = () => {
        if (key === "rating") selected.rating.clear();
        if (input.checked && value !== "Any rating") selected[key].add(value);
        else selected[key].delete(value);
        resetPage();
      };
      section.append(label);
    }
    if (options.length > 7) {
      const toggle = document.createElement("button");
      toggle.setAttribute("aria-expanded", "false");
      toggle.textContent = "Show all (" + options.length + ")";
      toggle.onclick = () => {
        const full = section.classList.toggle("expanded");
        toggle.textContent = full
          ? "Show fewer"
          : "Show all (" + options.length + ")";
        toggle.setAttribute("aria-expanded", full);
      };
      section.append(toggle);
    }
    facets.append(section);
  }
}
function updateCounts(list) {
  updateSavedCount();
  for (const input of $("facets").querySelectorAll("fieldset input")) {
    const key = input.name;
    const n = list.filter(
      (a) =>
        matches(a, key) &&
        (input.value === "Any rating" || a[key].includes(input.value)),
    ).length;
    input.parentElement.lastElementChild.textContent = n;
    input.disabled = !n && !input.checked && input.value !== "Any rating";
  }
  const count =
    Number(onlySaved) + Object.values(selected).reduce((n, v) => n + v.size, 0);
  $("openFilters").textContent = count ? "Filters (" + count + ")" : "Filters";
}
function resetPage() {
  visible = 12;
  closeSuggestions();
  render();
}
function clearFilters() {
  onlySaved = false;
  savedRow.input.checked = false;
  Object.values(selected).forEach((set) => set.clear());
  buildFilters();
  resetPage();
}
if (grid) $("resetFilters").onclick = clearFilters;
function searchActors(query) {
  const words = normalize(query).split(" ").filter(Boolean);
  const exact = actors.find(
    (a) => a.name === query.trim().toLowerCase() && a.name.includes("-"),
  );
  const list = exact
    ? [exact]
    : actors.filter((a) => words.every((w) => a.search.includes(w)));
  const score = (a) =>
    words.reduce(
      (n, w) => n + Number(normalize(a.title || a.name).includes(w)),
      0,
    );
  return { list, score };
}
function filtered() {
  const { list, score } = searchActors(searchInput.value);
  updateCounts(list);
  return list
    .filter((a) => matches(a))
    .sort((a, b) => {
      if (sortSelect.value === "name") return a.title.localeCompare(b.title);
      if (sortSelect.value === "rating")
        return (
          (b.stats?.actorReviewRating || 0) -
            (a.stats?.actorReviewRating || 0) ||
          (b.stats?.totalUsers || 0) - (a.stats?.totalUsers || 0)
        );
      if (sortSelect.value === "trending")
        return (
          (b.stats?.totalUsers30Days || 0) - (a.stats?.totalUsers30Days || 0)
        );
      return (
        score(b) - score(a) ||
        (b.stats?.totalUsers || 0) - (a.stats?.totalUsers || 0)
      );
    });
}
function actorIcon(el, a) {
  const fallback = () => toolIcon(el, a.name, displayCopy(a)[2]);
  if (!a.pictureUrl?.startsWith("https://images.apifyusercontent.com/"))
    return fallback();
  const img = new Image();
  img.alt = "";
  img.loading = "lazy";
  img.onerror = fallback;
  img.src = a.pictureUrl;
  el.dataset.icon = "original";
  el.replaceChildren(img);
}
const usd = (n) =>
  "$" +
  n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 9,
  });
function rates(event) {
  if (Number.isFinite(event.eventPriceUsd))
    return [["All plans", event.eventPriceUsd]];
  return Object.entries(event.eventTieredPricingUsd || {})
    .map(([k, v]) => [k, v.tieredEventPriceUsd])
    .filter(([, v]) => Number.isFinite(v));
}
function priceSummary(a) {
  const info = a.currentPricingInfo;
  const events = Object.values(info?.pricingPerEvent?.actorChargeEvents || {});
  const primary = events.find((e) => e.isPrimaryEvent);
  const amounts = primary ? rates(primary).map(([, v]) => v) : [];
  const min = Math.min(...amounts);
  const caption = amounts.length
    ? (min < Math.max(...amounts) ? "From " : "") +
      usd(min * 1000) +
      " / 1K events"
    : a.pricing[0];
  return { caption, primary };
}
function pricing(btn, a, url) {
  const { caption, primary } = priceSummary(a);
  btn.textContent = caption;
  if (primary)
    btn.title =
      primary.eventTitle +
      " · Rate per 1,000 primary events. View all charges.";
  btn.setAttribute("aria-label", "Pricing for " + a.title + ": " + caption);
  btn.onclick = () => {
    $("priceTitle").textContent = a.title;
    renderCharges($("events"), a);
    prices.querySelector("a").href = url;
    prices.showModal();
    prices.scrollTop = 0;
  };
  return caption;
}
function renderCharges(body, a) {
  const info = a.currentPricingInfo;
  const events = Object.values(info?.pricingPerEvent?.actorChargeEvents || {});
  body.replaceChildren();
  function add(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    body.append(el);
  }
  add("p", a.pricing[0] + (events.length ? " · USD per event" : ""));
  for (const e of events) {
    add("strong", e.eventTitle + (e.isPrimaryEvent ? " · Primary" : ""));
    if (e.eventDescription) add("p", e.eventDescription);
    for (const [plan, n] of rates(e)) {
      const line = document.createElement("div"),
        name = document.createElement("span");
      name.textContent = plan === "FREE" ? "Free plan" : plan;
      line.append(name, document.createTextNode(usd(n)));
      body.append(line);
    }
  }
  if (info?.isPPEPlatformUsagePaidByUser)
    add("p", "Apify platform usage is charged separately.");
  if (!events.length)
    add("p", "Check Apify for platform usage and current terms.");
}
function placeBadge(card) {
  const badge = card.querySelector(".badge");
  if (grid.dataset.view === "list")
    card.querySelector(".card-link").prepend(badge);
  else card.querySelector(".save").before(badge);
}
function showBadge(card, a) {
  const badge = card.querySelector(".badge");
  badge.hidden = !a.badge;
  badge.textContent = a.badge || "";
  badge.title = a.badgeInfo || "";
  badge.dataset.kind = a.badge || "";
}
function refreshBadges() {
  if (offline) {
    actors.forEach(prepare);
    buildFilters();
    render();
    return;
  }
  for (const card of grid.querySelectorAll(".actor-card"))
    showBadge(
      card,
      actors.find((a) => a.name === card.dataset.name),
    );
}
function bookmark(btn, a) {
  const saved = bookmarks.has(a.name);
  btn.setAttribute("aria-pressed", saved);
  btn.title = (saved ? "Remove from saved: " : "Save: ") + a.title;
  btn.setAttribute("aria-label", btn.title);
  btn.onclick = () => {
    toggleSaved(a);
    if (!onlySaved) bookmark(btn, a);
  };
}
function updateSavedCount() {
  const count = actors.length
    ? actors.filter((a) => bookmarks.has(a.name)).length
    : bookmarks.size;
  savedRow.count.textContent = count;
  for (const badge of document.querySelectorAll(".saved-count")) {
    badge.hidden = !count;
    badge.textContent = count;
  }
  $("goSaved").setAttribute("aria-label", "Saved Actors (" + count + ")");
}
function toggleSaved(a) {
  if (bookmarks.has(a.name)) bookmarks.delete(a.name);
  else bookmarks.add(a.name);
  try {
    localStorage.setItem("av-saved", JSON.stringify([...bookmarks]));
  } catch {}
  updateSavedCount();
  if (onlySaved) render();
}
function closeSuggestions() {
  suggestions.hidden = true;
  activeOption = -1;
  searchInput.setAttribute("aria-expanded", "false");
  searchInput.removeAttribute("aria-activedescendant");
}
function suggest(list) {
  closeSuggestions();
  if (
    !searchInput.value.trim() ||
    !list.length ||
    !document.activeElement.matches("input,textarea,select")
  )
    return;
  suggestions.replaceChildren();
  list.slice(0, 5).forEach((a, i) => {
    const option = document.createElement("div"),
      icon = document.createElement("span");
    option.id = "suggest-" + i;
    option.setAttribute("role", "option");
    icon.className = "tool-logo";
    actorIcon(icon, a);
    option.append(icon, document.createTextNode(a.title));
    option.onpointerdown = (e) => e.preventDefault();
    option.onclick = () => {
      searchInput.value = a.name;
      resetPage();
      searchInput.focus();
      closeSuggestions();
    };
    suggestions.append(option);
  });
  suggestions.hidden = false;
  searchInput.setAttribute("aria-expanded", "true");
}
if (grid) {
  searchInput.onkeydown = (e) => {
    if (suggestions.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeSuggestions();
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (activeOption >= 0) suggestions.children[activeOption].click();
      else closeSuggestions();
    }
    if (["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      const n = suggestions.children.length;
      activeOption =
        activeOption < 0
          ? e.key === "ArrowUp"
            ? n - 1
            : 0
          : (activeOption + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
      [...suggestions.children].forEach((el, i) =>
        el.setAttribute("aria-selected", activeOption === i),
      );
      const opt = suggestions.children[activeOption];
      searchInput.setAttribute("aria-activedescendant", opt.id);
      opt.scrollIntoView({ block: "nearest" });
    }
  };
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest(".search")) closeSuggestions();
  });
  searchInput.onblur = closeSuggestions;
  $("openFilters").onclick = () => {
    drawer.insertBefore(filters, drawer.querySelector("form"));
    drawer.showModal();
  };
  drawer.onclose = () => $("rail").append(filters);
  matchMedia("(min-width: 941px)").onchange = (e) => {
    if (e.matches) drawer.close();
  };
}
for (const dialog of [drawer, prices, $("preview")].filter(Boolean)) {
  dialog.querySelector(".dismiss").onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close();
    }
  };
}
function render(autocomplete = false) {
  const list = filtered();
  if (autocomplete) suggest(list);
  $("applyFilters").textContent =
    "Show " + list.length + " Actor" + (list.length === 1 ? "" : "s");
  grid.innerHTML = "";
  resultCount.textContent = `${list.length} Actor${list.length === 1 ? "" : "s"} found`;
  if (!list.length) {
    grid.innerHTML =
      '<div class="empty">No Actors match this search. Try a platform name or a broader category.</div>';
    if (onlySaved && !bookmarks.size)
      grid.firstChild.textContent =
        "No saved Actors yet. Use the bookmark on a card to save it in this browser.";
    const clear = document.createElement("button");
    clear.textContent = "Clear search and filters";
    clear.onclick = () => {
      searchInput.value = "";
      clearFilters();
    };
    grid.firstChild.append(clear);
    loadMore.hidden = true;
    return;
  }
  list.slice(0, visible).forEach((a) => {
    const card = template.content.firstElementChild.cloneNode(true),
      s = a.stats || {};

    const id = a.username + "/" + a.name;
    card.querySelector(".actor-id").textContent = id;
    const [title, summary] = displayCopy(a);
    actorIcon(card.querySelector(".tool-logo"), a);
    card.dataset.name = a.name;
    showBadge(card, a);
    placeBadge(card);
    bookmark(card.querySelector(".save"), a);
    card.querySelector("h3").textContent = title;
    card.querySelector("p").textContent = /under maintenance/i.test(
      a.description,
    )
      ? "Collection is under maintenance. Check Apify for updates."
      : summary;
    const users = card.querySelector(".users"),
      rating = card.querySelector(".rating");
    users.hidden = s.totalUsers == null;
    rating.hidden = !(s.actorReviewRating > 0);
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
    link.setAttribute("aria-label", "Quick view: " + title);
    link.setAttribute("aria-haspopup", "dialog");
    link.title = "Quick view · " + id;
    const caption = pricing(card.querySelector(".event-price"), a, link.href);
    link.onclick = (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      openPreview(a, link, caption);
    };
    grid.appendChild(card);
  });
  loadMore.hidden = visible >= list.length;
}

const preview = $("preview");
function layout(view) {
  grid.dataset.view = view === "list" ? "list" : "grid";
  grid.querySelectorAll(".actor-card").forEach(placeBadge);
  for (const button of $("viewSwitch").children) {
    button.setAttribute(
      "aria-pressed",
      button.dataset.view === grid.dataset.view,
    );
    button.onclick = () => {
      layout(button.dataset.view);
      try {
        localStorage.setItem("av-layout", button.dataset.view);
      } catch {}
    };
  }
}
try {
  if (grid) layout(localStorage.getItem("av-layout"));
} catch {
  layout("grid");
}

function exampleJson(raw) {
  try {
    const value = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (value && typeof value === "object" && Object.keys(value).length)
      return JSON.stringify(value, null, 2);
  } catch {}
}
function documentedOutput(markdown) {
  if (typeof markdown !== "string") return;
  const sections = markdown.replaceAll("\r", "").split(/^#{1,6}\s+/m);
  for (const section of sections) {
    const heading = section.split("\n", 1)[0];
    if (
      !/\b(output|results?|dataset)\b/i.test(heading) ||
      /\binput\b/i.test(heading)
    )
      continue;
    const block = section.match(/^```(?:json)?[ \t]*\n([\s\S]*?)^```/im);
    if (block) {
      const text = exampleJson(block[1]);
      if (text) return text;
    }
  }
}
function outputFields(build) {
  const dataset = build?.actorDefinition?.storages?.dataset;
  const fields = Object.keys(dataset?.fields?.properties || {});
  if (fields.length) return fields;
  return Object.values(dataset?.views || {}).find((view) =>
    Array.isArray(view.transformation?.fields),
  )?.transformation.fields;
}
let pendingExamples;
const exampleCache = new Map();
async function loadExamples(actor) {
  const body = $("examples");
  body.textContent = "Loading examples from Apify…";
  const id = actor.id || actor.username + "~" + actor.name;
  let examples = exampleCache.get(id);
  if (!examples && id) {
    const controller = new AbortController();
    pendingExamples = controller;
    const timeout = setTimeout(() => controller.abort(), 9000);
    async function fetchData(path) {
      const result = await fetch(
        "https://api.apify.com/v2/acts/" + encodeURIComponent(id) + path,
        { signal: controller.signal },
      );
      if (!result.ok) throw Error("Unavailable");
      return (await result.json()).data;
    }
    const [details, build] = await Promise.allSettled([
      fetchData(""),
      fetchData("/builds/default"),
    ]);
    clearTimeout(timeout);
    if (pendingExamples !== controller) return;
    pendingExamples = null;
    const input = exampleJson(details.value?.exampleRunInput?.body);
    const output = documentedOutput(build.value?.readme);
    const fields = outputFields(build.value);
    examples = { input, output, fields };
    if (details.status === "fulfilled" && build.status === "fulfilled")
      exampleCache.set(id, examples);
  }
  body.replaceChildren();
  function add(title, text) {
    const label = document.createElement("h4"),
      content = document.createElement(text ? "pre" : "p");
    label.textContent = title;
    content.textContent =
      text ||
      "No example available here. See the Actor documentation on Apify.";
    body.append(label, content);
  }
  add("Example input", examples?.input);
  if (!examples?.output && examples?.fields?.length)
    add("Output fields", examples.fields.join(", "));
  else add("Example output", examples?.output);
}
preview.addEventListener("close", () => {
  pendingExamples?.abort();
  pendingExamples = null;
});
function openPreview(a, link, caption) {
  const title = displayCopy(a)[0];
  $("previewTitle").textContent = title;
  preview.querySelector(".actor-id").textContent = a.username + "/" + a.name;
  const icon = preview.querySelector(".tool-logo").cloneNode(false);
  preview.querySelector(".tool-logo").replaceWith(icon);
  actorIcon(icon, a);
  $("description").textContent = a.description || displayCopy(a)[1];
  const metrics = $("previewStats"),
    s = a.stats || {};
  metrics.replaceChildren();
  function stat(label, value) {
    if (value == null) return;
    const item = document.createElement("div"),
      term = document.createElement("dt"),
      number = document.createElement("dd");
    term.textContent = label;
    number.textContent = value.toLocaleString("en-US");
    item.append(term, number);
    metrics.append(item);
  }
  stat("Total users", s.totalUsers);
  stat("In 30 days", s.totalUsers30Days);
  stat("Runs", s.totalRuns);
  if (s.actorReviewRating > 0)
    stat(
      "Rating",
      Number(s.actorReviewRating).toFixed(1) +
        (s.actorReviewCount != null ? " (" + s.actorReviewCount + ")" : ""),
    );
  preview.querySelector(".preview-actions a").href = link.href;
  if (a.name === "website-leads-database" && !document.querySelector("main.store")) {
    const demo = document.createElement("a");
    demo.href = "/actors/website-leads-database/";
    demo.textContent = "Try the interactive store search →";
    demo.style.cssText = "display:block;color:var(--blue);font-weight:700;margin-top:12px";
    $("description").append(demo);
  }
  const save = $("previewSave");
  function syncSave() {
    const saved = bookmarks.has(a.name);
    save.textContent = saved ? "✓ Saved" : "Save";
    save.setAttribute("aria-pressed", saved);
  }
  syncSave();
  save.onclick = () => {
    toggleSaved(a);
    syncSave();
    if (grid && !onlySaved) {
      const card = [...grid.querySelectorAll(".actor-card")].find(
        (card) => card.dataset.name === a.name,
      );
      if (card) bookmark(card.querySelector(".save"), a);
    }
  };
  let requested = false;
  function pane(name) {
    for (const button of preview.querySelectorAll("[data-pane]")) {
      const on = button.dataset.pane === name;
      button.setAttribute("aria-pressed", on);
      $(button.dataset.pane).hidden = !on;
      button.onclick = () => pane(button.dataset.pane);
    }
    preview.querySelector(".preview-body").scrollTop = 0;
    if (name === "examples" && !requested) {
      requested = true;
      loadExamples(a);
    }
  }
  $("previewPrice").textContent = caption + " · Pricing details →";
  $("previewPrice").onclick = () => pane("charges");
  renderCharges($("charges"), a);
  pane("overview");
  preview.showModal();
}

async function fetchCatalog() {
  const pages = [];
  const signal = AbortSignal.timeout(9000);
  do {
    const response = await fetch(API + "&offset=" + pages.length, { signal, cache: "no-cache" });
    if (!response.ok) throw Error("Store unavailable");
    const { data } = await response.json();
    if (!data.items.length) throw Error("Missing page");
    pages.push(...data.items);
    if (pages.length >= data.total) break;
  } while (true);
  if (new Set(pages.map(a => a.name)).size !== pages.length ||
      pages.some(a => a.username !== "apivault_labs")) throw Error("Inconsistent Store results");
  return pages;
}

async function init() {
  const status = document.querySelector(".live-dot");
  try {
    actors = await fetchCatalog();
    if (status) status.textContent = "Live from Apify";
  } catch {
    offline = true;
    try {
      actors = await (await fetch("/catalog.json", { cache: "no-cache" })).json();
      if (status) status.textContent = "Saved catalog";
      if (grid && !actors[0]?.savedAt) {
        sortSelect.value = "name";
        sortSelect.disabled = true;
      }
    } catch {
      if (grid) {
        resultCount.textContent = "Catalog unavailable";
        grid.innerHTML =
          '<div class="empty"><a href="https://apify.com/apivault_labs">Browse tools on Apify ↗</a></div>';
        searchInput.disabled = sortSelect.disabled = true;
      }
      document.dispatchEvent(new Event("catalog-ready"));
      return;
    }
  }
  actors.forEach(prepare);
  if (!grid) {
    updateSavedCount();
    document.dispatchEvent(new Event("catalog-ready"));
    return;
  }
  buildFilters();
  render();
  document.dispatchEvent(new Event("catalog-ready"));
  initShowcase(actors, offline);
}

if (grid) {
  searchInput.addEventListener("input", () => {
    visible = 12;
    render(true);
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
    if (
      e.key === "/" &&
      !document.querySelector("dialog[open]") &&
      !document.activeElement.matches("input,textarea,select")
    ) {
      e.preventDefault();
      searchInput.focus();
    }
  });
  init();
} else {
  updateSavedCount();
  document.addEventListener(
    "request-catalog",
    () => {
      if (!actors.length) init();
    },
    { once: true },
  );
}
