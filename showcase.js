async function initShowcase(catalog, saved) {
  const panel = document.querySelector("#showcase");
  const controls = document.querySelector("#showcase-controls");
  const tabs = controls.querySelector(".show-tabs");
  const context = document.querySelector("#show-context");
  const pages = document.querySelector(".show-pages");
  const picks = [
    "google-maps-scraper-emails-contact-details-leads",
    "shopify-leads-database",
    "youtube-transcripts-scraper",
  ];
  let archive = {};
  try {
    archive = await (await fetch("showcase-data.json")).json();
  } catch {
    /* Live stats still work. */
  }
  // Keep one public audience snapshot per visit day, in this browser only.
  const key = "av-audience-v1";
  const today = saved ? "2026-12-17" : new Date().toISOString().slice(0, 10);
  let history = {};
  try {
    history = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  const days = Object.keys(history)
    .filter((d) => d < today && d > "2026-12-17")
    .sort()
    .slice(-60);
  const dayMs = 86400000;
  const fmt = (d) =>
    new Date(d).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  const data = catalog
    .filter((a) => !/under maintenance/i.test(a.description))
    .map((actor) => {
      const [listed, old = [], snapshot = []] = archive[actor.name] || [];
      const [
        totalUsers,
        totalUsers30Days,
        actorReviewRating,
        actorReviewCount,
      ] = snapshot;
      const stats = saved
        ? { totalUsers, totalUsers30Days, actorReviewRating, actorReviewCount }
        : actor.stats || {};
      const series = [
        ["2026-11-15", old[0]],
        ["2026-11-20", old[1]],
        ["2026-11-23", old[2]],
        ["2026-12-17", totalUsers30Days],
        ...days.map((d) => [d, history[d][actor.name]]),
      ].filter(([d, n]) => d < today && Number.isFinite(n));
      if (Number.isFinite(stats.totalUsers30Days))
        series.push([today, stats.totalUsers30Days]);
      return { actor, listed, series, ...stats };
    });
  if (!saved) {
    const snapshots = Object.fromEntries(
      days.map((day) => [day, history[day]]),
    );
    snapshots[today] = Object.fromEntries(
      data.map((a) => [a.actor.name, a.totalUsers30Days]),
    );
    try {
      localStorage.setItem(key, JSON.stringify(snapshots));
    } catch {}
  }
  const baseline = [...new Set(data.flatMap((a) => a.series.map(([d]) => d)))]
    .filter((d) => d < today)
    .sort(
      (a, b) =>
        Math.abs((Date.parse(today) - Date.parse(a)) / dayMs - 30) -
        Math.abs((Date.parse(today) - Date.parse(b)) / dayMs - 30),
    )[0];
  for (const a of data) {
    const prev = a.series.find(([d]) => d === baseline);
    if (prev && Number.isFinite(a.totalUsers30Days))
      a.change = a.totalUsers30Days - prev[1];
  }
  const popular = (a, b) => (b.totalUsers ?? -1) - (a.totalUsers ?? -1);
  const modes = [
    [
      "Most popular",
      "Ranked by all-time users.",
      () => data.filter((a) => Number.isFinite(a.totalUsers)).sort(popular),
    ],
    [
      "Trending",
      baseline
        ? "Growth in 30-day users since " + fmt(baseline) + "."
        : "No comparison available.",
      () =>
        data
          .filter((a) => a.change > 0)
          .sort((a, b) => b.change - a.change || popular(a, b)),
    ],
    [
      "New releases",
      "Most recently listed on Apify.",
      () =>
        data
          .filter((a) => a.listed)
          .sort((a, b) => b.listed.localeCompare(a.listed) || popular(a, b)),
    ],
    [
      "Top rated",
      "Ranked by rating, then by number of reviews.",
      () =>
        data
          .filter((a) => a.actorReviewRating > 0)
          .sort(
            (a, b) =>
              b.actorReviewRating - a.actorReviewRating ||
              b.actorReviewCount - a.actorReviewCount ||
              popular(a, b),
          ),
    ],
    [
      "Our picks",
      "Selected by Apivault Labs.",
      () =>
        picks
          .map((name) => data.find((a) => a.actor.name === name))
          .filter(Boolean),
    ],
  ];
  function chart(series) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const values = series.map((p) => p[1]),
      low = Math.min(...values),
      range = Math.max(...values) - low;
    const start = Date.parse(series[0][0]),
      duration = Date.parse(series.at(-1)[0]) - start;
    const points = series.map(([d, v]) => [
      4 + (100 * (Date.parse(d) - start)) / duration,
      range ? 29 - (24 * (v - low)) / range : 17,
    ]);
    svg.setAttribute("viewBox", "0 0 108 34");
    svg.setAttribute("role", "img");
    const label =
      "30-day users — " + series.map(([d, v]) => fmt(d) + ": " + v).join(", ");
    svg.setAttribute("aria-label", label);
    svg.innerHTML =
      '<title></title><polyline fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2" points="' +
      points.map((p) => p.join(",")).join(" ") +
      '"/>' +
      points
        .map(
          ([x, y]) =>
            '<circle cx="' +
            x +
            '" cy="' +
            y +
            '" r="2.8" fill="currentColor"/>',
        )
        .join("");
    svg.firstChild.textContent = label;
    return svg;
  }
  function card(a, mode) {
    const [title, copy, logo] = displayCopy(a.actor);
    const link = document.createElement("a");
    link.href = "https://apify.com/" + a.actor.username + "/" + a.actor.name;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.innerHTML =
      '<div class="show-top"><div class="tool-logo"></div><span class="show-rating"></span></div><h3></h3><p></p><div class="show-metrics"><span></span></div><div class="show-bottom"><span></span><b>Open on Apify ↗</b></div>';
    toolIcon(link.querySelector(".tool-logo"), a.actor.name, logo);
    link.querySelector("h3").textContent = title;
    link.querySelector("p").textContent = copy;
    const rating = link.querySelector(".show-rating");
    if (a.actorReviewRating > 0)
      rating.textContent =
        Number(a.actorReviewRating).toFixed(1) +
        (a.actorReviewCount != null ? " (" + a.actorReviewCount + ")" : "");
    const metric = link.querySelector(".show-metrics");
    const monthly = a.totalUsers30Days;
    metric.firstChild.textContent =
      mode === 2
        ? "Listed " + fmt(a.listed)
        : mode === 1
          ? "+" +
            a.change +
            (a.change === 1 ? " monthly user" : " monthly users")
          : Number.isFinite(monthly)
            ? monthly.toLocaleString("en-US") +
              (monthly === 1 ? " user" : " users") +
              " in 30 days"
            : "";
    if (a.series.length > 1 && a.series.at(-1)[0] === today && mode !== 2)
      metric.append(chart(a.series));
    link.querySelector(".show-bottom span").textContent = Number.isFinite(
      a.totalUsers,
    )
      ? compact(a.totalUsers) +
        (a.totalUsers === 1 ? " total user" : " total users")
      : "";
    return link;
  }
  let selected = 0;
  function select(index) {
    selected = index;
    const [, note, rank] = modes[index];
    [...tabs.children].forEach((tab, i) => {
      tab.setAttribute("aria-selected", i === index);
      tab.tabIndex = i === index ? 0 : -1;
    });
    panel.setAttribute("aria-labelledby", "show-tab-" + index);
    const top = rank().slice(0, 3);
    context.textContent = note + (saved ? " Saved Dec 17, 2026." : "");
    panel.replaceChildren(...top.map((a) => card(a, index)));
    if (!top.length) panel.textContent = "No matching data available.";
    panel.scrollLeft = 0;
    pages.replaceChildren();
    top.forEach((a, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", displayCopy(a.actor)[0]);
      dot.setAttribute("aria-current", i === 0);
      dot.onclick = () =>
        panel.scrollTo({
          left: i * (panel.children[0].offsetWidth + 16),
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        });
      pages.append(dot);
    });
  }
  panel.addEventListener("scroll", () => {
    if (!panel.children.length) return;
    const active =
      panel.scrollLeft >= panel.scrollWidth - panel.clientWidth - 1 &&
      panel.scrollLeft > 0
        ? panel.children.length - 1
        : Math.round(panel.scrollLeft / (panel.children[0].offsetWidth + 16));
    [...pages.children].forEach((dot, i) =>
      dot.setAttribute("aria-current", i === active),
    );
  });
  modes.forEach(([label], i) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.id = "show-tab-" + i;
    tab.textContent = label;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", "showcase");
    tab.onclick = () => {
      if (selected !== i) select(i);
    };
    tabs.append(tab);
  });
  tabs.onkeydown = (e) => {
    const dest = {
      ArrowLeft: (selected + 4) % 5,
      ArrowRight: (selected + 1) % 5,
      Home: 0,
      End: 4,
    }[e.key];
    if (dest === undefined) return;
    e.preventDefault();
    select(dest);
    tabs.children[dest].focus();
  };
  panel.setAttribute("role", "tabpanel");
  controls.hidden = false;
  select(saved && !Object.keys(archive).length ? 4 : 0);
  // Only previously unseen public tools require a lookup for their listing date.
  if (!saved && Object.keys(archive).length) {
    const fresh = data.filter((a) => !a.listed);
    for (const a of fresh) {
      try {
        const r = await fetch(
          "https://api.apify.com/v2/acts/" + encodeURIComponent(a.actor.id),
          { signal: AbortSignal.timeout(6000) },
        );
        if (r.ok) a.listed = (await r.json()).data.listedAt;
      } catch {}
    }
    if (fresh.length && selected === 2) select(2);
  }
}
