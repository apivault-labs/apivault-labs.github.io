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
  const callout = figure.querySelector(".callout");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  // Illustrative examples only. Each result gets its own intersection.
  const stories = [
    ["⌖", "Google Maps Scraper", 12480, "places", "#1856ee", 364, 281],
    ["S", "Shopify Leads", 8420, "stores", "#438419", 194, 297],
    ["▶", "YouTube Transcripts", 3680, "transcripts", "#e51838", 333, 190],
    ["★", "Trustpilot Reviews", 28940, "reviews", "#007961", 216, 211],
    ["$", "Shopify Products", 6240, "products", "#438419", 355, 311],
    ["</>", "Tech Stack Lookup", 15870, "websites", "#6342d4", 201, 259],
  ];
  const back = figure.querySelectorAll("g[mask] path");
  const front = figure.querySelectorAll(".front path");
  const dots = figure.querySelectorAll(".signals circle");
  const wave = figure.querySelector(".wave");
  const metric = callout.querySelector(".callout-metric");
  const format = new Intl.NumberFormat("en-US");
  let paused = reduced.matches,
    visible = false,
    raf = 0,
    last = 0,
    elapsed = paused ? 3000 : 0,
    storyIndex = -1,
    draw,
    loading = false;
  function ease(t) {
    t = Math.min(1, Math.max(0, t));
    return t * t * (3 - 2 * t);
  }
  function paintScene() {
    const t = elapsed % 6000;
    const index = Math.floor(elapsed / 6000) % stories.length;
    const [icon, service, total, unit, tint, x, y] = stories[index];
    if (index !== storyIndex) {
      storyIndex = index;
      callout.querySelector(".callout-icon").textContent = icon;
      callout.querySelector(".callout-service").textContent = service;
      callout.style.setProperty("--tint", tint);
      callout.style.setProperty("--callout-x", (100 * x) / 560 + "%");
      callout.style.setProperty("--callout-y", (100 * y) / 480 + "%");
    }
    const lock = ease(t / 1550) * (1 - ease((t - 4900) / 1100));
    const reveal = ease((t - 1550) / 410) * (1 - ease((t - 4500) / 400));
    callout.style.opacity = reveal;
    callout.style.setProperty(
      "--zoom",
      0.18 + 0.82 * reveal + 0.04 * Math.sin(Math.PI * ease((t - 1820) / 400)),
    );
    const text =
      format.format(Math.round(total * ease((t - 1600) / 850))) + " " + unit;
    if (metric.textContent !== text) metric.textContent = text;
    const pulse = ease((t - 1490) / 950);
    wave.setAttribute("cx", x);
    wave.setAttribute("cy", y);
    wave.setAttribute("r", 8 + 42 * pulse);
    wave.setAttribute("opacity", lock * (1 - pulse));

    // Solve the projected minor radius so every front arc passes through (x,y).
    // The rear half disappears behind the globe.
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
        from +
        (target - from) * ease(t / 1550) +
        (Math.PI - from - target) * ease((t - 4900) / 1100);
      const [px, py] = point(a);
      dot.setAttribute("cx", px);
      dot.setAttribute("cy", py);
      dot.setAttribute("opacity", ease(t / 320) * (1 - ease((t - 5640) / 360)));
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
    if (paused) elapsed = 3000;
    sync();
  };
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(figure);
})();
