// Dotted equirectangular texture derived from Natural Earth land (world-atlas 110m).
// Cache the sphere projection and lighting. Only longitude changes per frame.
function rotatingEarth(image) {
  const size = Math.min(
    800,
    Math.round(image.clientWidth * Math.max(1.6, devicePixelRatio)),
  );
  if (!size) return;
  const canvas = document.createElement("canvas");
  canvas.className = "earth";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const map = new Image();
  map.src = "dots.png";
  return map.decode().then(() => {
    const source = document.createElement("canvas");
    source.width = 2048;
    source.height = 1024;
    const reader = source.getContext("2d");
    reader.drawImage(map, 0, 0);
    const pixels = reader.getImageData(0, 0, 2048, 1024).data;
    const texture = new Uint8Array(2048 * 1024);
    for (let i = 0; i < texture.length; i++) texture[i] = pixels[i * 4];

    const frame = ctx.createImageData(size, size);
    const output = new Uint32Array(frame.data.buffer);
    const uv = new Int32Array(output.length).fill(-1);
    const light = new Uint16Array(output.length);
    const colors = new Uint32Array(65536);
    const palette = [
      [10, 45, 184],
      [25, 86, 242],
      [63, 141, 255],
      [149, 208, 255],
      [219, 245, 255],
    ];
    for (let h = 0; h < 256; h++) {
      const level = h / 64,
        k = Math.floor(level);
      for (let d = 0; d < 256; d++) {
        const rgb = palette[k].map((v, c) => {
          const ocean = v + (palette[k + 1][c] - v) * (level - k);
          const ink = d < 128 ? [9, 64, 237][c] : [162, 213, 255][c];
          return Math.round(ocean + ((ink - ocean) * Math.abs(d - 128)) / 128);
        });
        colors[h * 256 + d] =
          0xff000000 | (rgb[2] << 16) | (rgb[1] << 8) | rgb[0];
      }
    }
    const tilt = (24 * Math.PI) / 180,
      sin = Math.sin(tilt),
      cos = Math.cos(tilt);
    for (let i = 0; i < uv.length; i++) {
      const x = (2 * ((i % size) + 0.5)) / size - 1,
        y = (2 * (Math.floor(i / size) + 0.5)) / size - 1;
      const z = Math.sqrt(1 - x * x - y * y);
      if (!(z > 0)) continue;
      const lon = Math.atan2(x, z * cos + y * sin);
      const lat = Math.asin(z * sin - y * cos);
      uv[i] =
        (Math.min(1023, Math.floor(512 - (lat * 1024) / Math.PI)) << 11) |
        (Math.floor(1024 + (lon * 1024) / Math.PI) & 2047);
      light[i] =
        Math.round(
          255 * Math.min(1, Math.max(0, 0.54 * z - 0.39 * x - 0.59 * y + 0.17)),
        ) << 8;
    }
    return (elapsed) => {
      const position = 2048 * (12 / 360 + elapsed / 52000);
      const offset = Math.floor(position);
      const fraction = position - offset;
      for (let i = 0; i < uv.length; i++) {
        const coord = uv[i];
        if (coord < 0) continue;
        const row = coord & ~2047;
        const column = (coord + offset) & 2047;
        const left = texture[row | column];
        const right = texture[row | ((column + 1) & 2047)];
        const shade = Math.round(left + (right - left) * fraction);
        output[i] = colors[light[i] + shade];
      }
      ctx.putImageData(frame, 0, 0);
      if (image.isConnected) image.replaceWith(canvas);
    };
  });
}
(() => {
  const figure = document.querySelector(".hero figure");
  const control = figure.querySelector(".motion");

  const cards = [...figure.querySelectorAll(".callout")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width:760px)");
  // Examples, not production counts. Keep the first three in sync with static HTML.
  const stories = [
    [
      "trustpilot",
      "Trustpilot",
      28940,
      "reviews",
      "trustpilot-reviews-scraper",
    ],
    ["shopify", "Shopify", 8420, "stores", "shopify-leads-database"],
    [
      "google-maps",
      "Google Maps",
      12480,
      "places",
      "google-maps-scraper-emails-contact-details-leads",
    ],
    ["youtube-icon", "YouTube", 3680, "videos", "youtube-transcripts-scraper"],
    [
      "instagram-icon",
      "Instagram",
      38290,
      "profiles",
      "instagram-profile-scraper",
    ],
    ["facebook", "Facebook", 15680, "posts", "facebook-profile-scraper"],
  ];
  for (const [logo] of stories) {
    const img = new Image();
    img.src = "brands/" + logo + ".svg";
  }
  const trails = [...figure.querySelectorAll(".front path")].map((path) => {
    const tail = path.cloneNode();
    tail.setAttribute("pathLength", 1);
    tail.setAttribute("stroke", "white");
    tail.setAttribute("stroke-width", 3);
    tail.setAttribute("stroke-linecap", "round");
    tail.setAttribute("stroke-dasharray", "0.06 1");
    path.parentNode.append(tail);
    return tail;
  });
  const back = figure.querySelectorAll("g[mask] path");
  const front = figure.querySelectorAll(".front path");
  const dots = figure.querySelectorAll(".signals circle");
  const wave = figure.querySelector(".wave");

  const format = new Intl.NumberFormat("en-US");
  // Each set stays in separate vertical bands so mixed rounds fit during swaps.
  const desktopTargets = [
    [
      [25, 32],
      [75, 59],
      [29, 86],
    ],
    [
      [49, 32],
      [25, 59],
      [68, 86],
    ],
    [
      [73, 31],
      [35, 59],
      [55, 86],
    ],
    [
      [36, 31],
      [73, 59],
      [27, 86],
    ],
  ];
  const phoneTargets = [
    [
      [29, 38],
      [71, 72],
    ],
    [
      [68, 40],
      [30, 75],
    ],
    [
      [42, 35],
      [67, 78],
    ],
    [
      [60, 38],
      [34, 71],
    ],
  ];
  const interval = 4200;
  const meeting = 1450;
  const departure = 3050;
  const stillFrame = () => (narrow.matches ? 1 : 2) * interval + departure;
  let paused = reduced.matches,
    visible = false,
    raf = 0,
    last = 0,
    elapsed = paused ? stillFrame() : 0,
    draw,
    loading = false;
  function ease(t) {
    t = Math.min(1, Math.max(0, t));
    return t * t * (3 - 2 * t);
  }

  // Keep the orbit, card and counter on the same pausable timeline.
  function paintScene() {
    const count = narrow.matches ? 2 : 3;
    const step = Math.floor(elapsed / interval);
    const t = elapsed % interval;
    const active = step % count;
    const targets = narrow.matches ? phoneTargets : desktopTargets;
    const round = Math.floor(step / count);
    const [u, v] = targets[round % targets.length][active];
    const x = u * 5.6,
      y = v * 4.8;
    const approach = ease(t / meeting);
    const release = ease((t - departure) / (interval - departure));
    const lock = approach * (1 - release);
    const pulse = ease((t - meeting) / 1200);
    cards.slice(0, count).forEach((card, i) => {
      // Only the card at the intersection changes. Keep the others readable.
      const lastStep = step - ((step - i + count) % count);
      const age = t - meeting;
      const arriving = i === active && age >= 0;
      const waiting =
        lastStep < 0 || (lastStep < count && i === active && age < 0);
      // Move a replacement only after its predecessor has faded out.
      const cycle = Math.max(
        0,
        Math.floor(lastStep / count) - (i === active && age < 0 ? 1 : 0),
      );
      const [left, top] = targets[cycle % targets.length][i];
      card.style.setProperty("--x", left + "%");
      card.style.setProperty("--y", top + "%");
      const index = cycle <= 0 ? i : (i + cycle * count) % stories.length;
      const [logo, name, total, unit, slug] = stories[index];
      if (card.dataset.logo !== logo) {
        card.dataset.logo = logo;
        card.querySelector("img").src = "brands/" + logo + ".svg";
        card.querySelector(".callout-service").textContent = name;
        card.href = "https://apify.com/apivault_labs/" + slug;
        card.setAttribute(
          "aria-label",
          name +
            " — sample result, " +
            format.format(total) +
            " " +
            unit +
            ". Open on Apify",
        );
      }
      const reveal = waiting
        ? 0
        : i !== active
          ? 1
          : age < 0
            ? 1 - ease((age + 700) / 700)
            : ease(age / 1050);
      card.style.visibility = reveal > 0 ? "visible" : "hidden";
      card.style.opacity = reveal;
      card.style.setProperty("--zoom", 0.84 + 0.16 * reveal);
      const progress = arriving ? ease(age / 1500) : 1;
      const metric = card.querySelector(".callout-metric");
      const text = format.format(Math.round(total * progress)) + " " + unit;
      if (metric.textContent !== text) metric.textContent = text;
    });
    wave.setAttribute("cx", x);
    wave.setAttribute("cy", y);
    wave.setAttribute("r", 8 + 42 * pulse);
    wave.setAttribute("opacity", lock * (1 - pulse));

    // Solve the projected minor radius so every front arc passes through (x,y).
    // The rear half disappears behind the globe.
    const signalOpacity = ease(t / 480) * ease((interval - t) / 480);
    dots.forEach((dot, i) => {
      const angle =
        [-0.55, 0.46, 1.35][i] + 0.26 * Math.sin(elapsed / 3600 + i);
      const c = Math.cos(angle),
        s = Math.sin(angle);
      const radius = 248 - i * 7;
      const along = (x - 280) * c + (y - 240) * s;
      const across = (y - 240) * c - (x - 280) * s;
      const target = Math.acos(along / radius);
      const minor =
        (1 - lock) * [96, 85, 110][i] + (lock * across) / Math.sin(target);
      const point = (a) => [
        280 + radius * Math.cos(a) * c - minor * Math.sin(a) * s,
        240 + radius * Math.cos(a) * s + minor * Math.sin(a) * c,
      ];
      const start = point(0),
        end = point(Math.PI);
      const arc =
        "M" +
        start +
        " A" +
        radius +
        " " +
        Math.max(0.01, Math.abs(minor)) +
        " " +
        (angle * 180) / Math.PI +
        " 0 ";
      front[i].setAttribute("d", arc + (minor >= 0 ? 1 : 0) + " " + end);
      back[i].setAttribute("d", arc + (minor >= 0 ? 0 : 1) + " " + end);
      const from = i === 1 ? 2.95 : 0.18;
      const a =
        from + (target - from) * approach + (Math.PI - from - target) * release;
      const [px, py] = point(a);
      const fraction = a / Math.PI;
      trails[i].setAttribute("d", front[i].getAttribute("d"));
      trails[i].setAttribute("stroke-dashoffset", 0.03 - fraction);
      trails[i].setAttribute("opacity", signalOpacity * (1 - lock));
      dot.setAttribute("cx", px);
      dot.setAttribute("cy", py);
      dot.setAttribute("opacity", signalOpacity);
    });
  }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (last && now - last < 32) return;
    if (last) elapsed += Math.min(100, now - last);
    last = now;
    draw?.(elapsed);
    paintScene();
  }
  function sync() {
    cancelAnimationFrame(raf);
    last = 0;
    control.hidden = false;
    control.textContent = paused ? "▶" : "Ⅱ";
    control.setAttribute(
      "aria-label",
      paused ? "Play animation" : "Pause animation",
    );
    paintScene();
    if (paused || !visible || document.hidden) return;
    if (!loading) {
      loading = true;
      rotatingEarth(figure.querySelector("img"))
        ?.then((render) => {
          draw = render;
        })
        .catch(() => {});
    }
    raf = requestAnimationFrame(tick);
  }
  control.onclick = () => {
    paused = !paused;
    sync();
  };
  reduced.onchange = () => {
    paused = reduced.matches;
    if (paused) elapsed = stillFrame();
    sync();
  };
  narrow.onchange = () => {
    if (paused && reduced.matches) elapsed = stillFrame();
    sync();
  };
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(figure);
})();
