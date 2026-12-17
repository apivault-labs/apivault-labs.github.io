(() => {
  const setText = (selector, value) => document.querySelectorAll(selector).forEach((node) => { node.textContent = value; });
  const format = (value) => Number(value).toLocaleString("en-US");
  function update(stats) {
    const profile = stats.profile || {};
    for (const [key, value] of Object.entries({total: profile.totalUsers, monthly: profile.monthlyUsers, actors: profile.publicActors})) {
      if (value != null) setText(`[data-stat="${key}"]`, format(value));
    }
    if (profile.successfulRuns != null) setText('[data-stat="success"]', Number(profile.successfulRuns).toLocaleString("en-US", {maximumFractionDigits: 1}) + "%");
    document.querySelectorAll("[data-platform-stat]").forEach((node) => {
      const platform = stats.platforms?.[node.dataset.platformStat];
      if (platform) node.textContent = platform.label;
    });
    if (stats.sourceLabel) setText("[data-stat-source]", stats.sourceLabel);
  }
  function animate() {
    const block = document.querySelector(".profile-stats dl");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (!block || reduced.matches || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.3) return;
      observer.disconnect();
      const integer = new Intl.NumberFormat("en-US");
      const counters = Array.from(block.querySelectorAll("dd"), (cell) => {
        const label = cell.textContent;
        const percent = label.endsWith("%");
        const value = Number(label.replace(/[,%]/g, ""));
        const fixed = document.createElement("span");
        fixed.textContent = label;
        fixed.style.opacity = "0";
        const animated = document.createElement("span");
        animated.setAttribute("aria-hidden", "true");
        cell.replaceChildren(fixed, animated);
        return (progress) => {
          if (progress === 1) return cell.replaceChildren(document.createTextNode(label));
          const n = value * progress;
          animated.textContent = percent ? n.toFixed(1) + "%" : integer.format(Math.round(n));
        };
      });
      const start = performance.now();
      const draw = (now) => {
        const t = Math.min(1, Math.max(0, now - start) / 1200);
        counters.forEach((counter) => counter(1 - (1 - t) ** 3));
        if (t < 1) requestAnimationFrame(draw);
      };
      draw(start);
    }, {threshold: 0.3});
    observer.observe(block);
  }
  fetch("/stats.json", {cache: "no-cache"}).then((response) => {
    if (!response.ok) throw Error("Statistics unavailable");
    return response.json();
  }).then((stats) => { update(stats); animate(); }).catch(() => {});
})();
