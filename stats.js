(() => {
  const block = document.querySelector(".profile-stats dl");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (!block || reduced.matches || !window.IntersectionObserver) return;

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.intersectionRatio < 0.3) return;
      observer.disconnect();
      if (reduced.matches) return;
      const integer = new Intl.NumberFormat("en-US");
      const counters = Array.from(block.querySelectorAll("dd"), (cell) => {
        const label = cell.textContent;
        const percent = label.endsWith("%");
        const value = Number(label.replace(/[,%]/g, ""));
        // Reserve the final width and expose only the real number to assistive technology.
        const fixed = document.createElement("span");
        fixed.textContent = label;
        fixed.style.opacity = "0";
        const animated = document.createElement("span");
        animated.setAttribute("aria-hidden", "true");
        cell.replaceChildren(fixed, animated);
        return (progress) => {
          if (progress === 1) {
            cell.textContent = label;
            return;
          }
          const n = value * progress;
          const text = percent
            ? n.toFixed(1) + "%"
            : integer.format(Math.round(n));
          if (animated.textContent !== text) animated.textContent = text;
        };
      });
      const start = performance.now();
      function draw(now) {
        const t = reduced.matches
          ? 1
          : Math.min(1, Math.max(0, now - start) / 1200);
        for (const update of counters) update(1 - (1 - t) ** 3);
        if (t < 1) requestAnimationFrame(draw);
      }
      draw(start);
    },
    { threshold: 0.3 },
  );
  observer.observe(block);
})();
