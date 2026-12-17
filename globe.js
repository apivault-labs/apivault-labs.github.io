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
  const stories = [
    ["⌖", "Google Maps Scraper", "12,480 places found", "in London, UK"],
    ["S", "Shopify Leads", "8,420 stores found", "with contact data"],
    ["▶", "YouTube Transcripts", "3,680 videos parsed", "ready for research"],
    ["★", "Review Monitor", "28,940 reviews found", "with ratings and text"],
    ["$", "Price Tracker", "6,240 products checked", "in 30 seconds"],
    ["</>", "Tech Stack Lookup", "15,870 websites scanned", "with CMS details"],
  ];
  let paused = reduced.matches,
    visible = false,
    raf = 0,
    last = 0,
    elapsed = 0,
    storyIndex = -1,
    draw,
    loading = false;
  function setStory(index) {
    const [icon, service, metric, detail] = stories[index];
    callout.querySelector(".callout-icon").textContent = icon;
    callout.querySelector(".callout-service").textContent = service;
    callout.querySelector(".callout-metric").textContent = metric;
    callout.querySelector(".callout-detail").textContent = detail;
    callout.classList.remove("is-visible");
    void callout.offsetWidth;
    callout.classList.add("is-visible");
  }
  function paintScene() {
    const cycle = 7200;
    const phase = (elapsed % cycle) / cycle;
    const nextStory = Math.floor(elapsed / cycle) % stories.length;
    if (nextStory !== storyIndex) {
      storyIndex = nextStory;
      setStory(storyIndex);
    }
    const convergence =
      phase < 0.22
        ? phase / 0.22
        : phase < 0.42
          ? 1 - (phase - 0.22) / 0.2
          : phase > 0.78
            ? (phase - 0.78) / 0.22
            : 0;
    figure.style.setProperty("--convergence", convergence.toFixed(3));
    figure.classList.toggle("converging", convergence > 0.02);
    figure.classList.toggle("is-paused", paused || !visible || document.hidden);
    const angle = phase * Math.PI * 2 - Math.PI / 2;
    const x = 50 + Math.cos(angle) * (8 + convergence * 10);
    const y = 44 + Math.sin(angle) * (7 + convergence * 9);
    figure.style.setProperty("--callout-x", x + "%");
    figure.style.setProperty("--callout-y", y + "%");
    callout.classList.toggle(
      "is-visible",
      phase > 0.16 && phase < 0.76 && !paused && visible,
    );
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
    sync();
  };
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(figure);
})();
