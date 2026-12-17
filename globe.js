// Shared by the texture sampler and the geographic marker projection.
const tilt = (24 * Math.PI) / 180;
// One revolution per 18 reveals, keeping each landfall in view.
const interval = 4200;
const spin = (ms) => 12 + (360 * ms) / (18 * interval);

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

    // The dot grid skips these small islands. Mark them in map space so
    // they rotate with the texture even when no card is visible.
    for (const [lat, lon] of [
      [19.65, -155.5],
      [-18, 178],
      [-20.9, 164.68],
    ]) {
      const col = Math.round(((180 + lon) * 2048) / 360);
      const row = Math.round(((90 - lat) * 1024) / 180);
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          if (dx * dx + dy * dy <= 8) texture[(row + dy) * 2048 + col + dx] = 0;
        }
      }
    }

    const frame = ctx.createImageData(size, size);
    const output = new Uint32Array(frame.data.buffer);
    const uv = new Int32Array(output.length).fill(-1);
    const light = new Uint16Array(output.length);
    const colors = new Uint32Array(65536);
    const palette = [
      [40, 116, 229],
      [60, 148, 251],
      [89, 173, 255],
      [149, 208, 255],
      [219, 245, 255],
    ];
    for (let h = 0; h < 256; h++) {
      const level = h / 64,
        k = Math.floor(level);
      // Keep land darker than the water even at the shadow terminator.
      const land = [5, 28 + h * 0.14, 111 + h * 0.49];
      for (let d = 0; d < 256; d++) {
        const rgb = palette[k].map((v, c) => {
          const ocean = v + (palette[k + 1][c] - v) * (level - k);
          const ink = d < 128 ? land[c] : [151, 209, 255][c];
          return Math.round(ocean + ((ink - ocean) * Math.abs(d - 128)) / 128);
        });
        colors[h * 256 + d] =
          0xff000000 | (rgb[2] << 16) | (rgb[1] << 8) | rgb[0];
      }
    }
    const sin = Math.sin(tilt),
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
      const position = (2048 * spin(elapsed)) / 360;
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

  const flash = figure.querySelector(".pin-flash");
  const halo = flash.querySelector(".halo");
  const core = flash.querySelector(".core");
  const wave = flash.querySelector(".wave");

  const format = new Intl.NumberFormat("en-US");
  const anchors = [...figure.querySelectorAll(".anchors g")];
  const radians = Math.PI / 180;
  // Latitude and longitude verified against Natural Earth land (110m).
  // These are illustrative locations, not the origin of the sample data.
  const desktopLand = [
    [52, 49],
    [18.5, 76],
    [-25, 116],
    [52, 109],
    [12, 108],
    [-30, 149],
    [54, 158],
    [19.65, -155.5],
    [-18, 178],
    [52, -126],
    [15, -91],
    [-28, -69],
    [52, -71],
    [9, -63],
    [-28, -53],
    [53, -8],
    [12, 9],
    [-30, 29],
  ];
  const mobileLand = [
    [34, 39],
    [-19, 48],
    [34, 79],
    [-22, 117],
    [34, 119],
    [-20, 139],
    [36, 139],
    [-20.9, 164.68],
    [37, -121],
    [-18, 178],
    [34, -117],
    [-20, -69],
    [34, -81],
    [-20, -61],
    [32, -8],
    [-19, -41],
    [34, -1],
    [-20, 19],
  ];
  function project(event, count) {
    const sites = count === 2 ? mobileLand : desktopLand;
    const [latitude, longitude] = sites[event % sites.length];
    const lat = latitude * radians;
    const delta = (longitude - spin(elapsed)) * radians;
    const along = Math.cos(lat) * Math.cos(delta);
    const depth = along * Math.cos(tilt) + Math.sin(lat) * Math.sin(tilt);
    return {
      x: 280 + 198.8 * Math.cos(lat) * Math.sin(delta),
      y:
        240 + 198.8 * (along * Math.sin(tilt) - Math.sin(lat) * Math.cos(tilt)),
      depth,
    };
  }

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
    const { x, y } = project(step, count);
    anchors[2].style.display = count === 2 ? "none" : "";
    const approach = ease(t / meeting);
    const release = ease((t - departure) / (interval - departure));
    const lock = approach * (1 - release);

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
      const event = cycle * count + i;
      const pin = project(event, count);
      // Move the label aside for the Australian landfalls, keeping the pin fixed.
      const sites = count === 2 ? mobileLand : desktopLand;
      const [, longitude] = sites[event % sites.length];
      const australia = i === count - 1 && longitude >= 115 && longitude <= 153;
      const offset = australia ? -39 : i === 1 ? 10 : -10;
      const left = Math.max(
        australia && count === 3 ? 22 : 26,
        Math.min(74, pin.x / 5.6 + offset),
      );
      const top = pin.y / 4.8;
      card.style.setProperty("--x", left + "%");
      card.style.setProperty("--y", top + "%");
      const anchor = anchors[i];
      const line = anchor.firstElementChild,
        marker = anchor.lastElementChild;
      line.setAttribute("x1", left * 5.6 + (australia ? 75 : 0));
      line.setAttribute("y1", top * 4.8 - 21);
      line.setAttribute("x2", pin.x);
      line.setAttribute("y2", pin.y);
      marker.setAttribute("cx", pin.x);
      marker.setAttribute("cy", pin.y);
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
      const reveal =
        waiting || pin.depth <= 0
          ? 0
          : i !== active
            ? 1
            : age < 0
              ? 1 - ease((age + 700) / 700)
              : ease(age / 1050);
      card.style.visibility = reveal > 0 ? "visible" : "hidden";
      anchor.setAttribute("opacity", reveal);
      card.style.opacity = reveal;
      card.style.setProperty("--zoom", 0.84 + 0.16 * reveal);
      const progress = arriving ? ease(age / 1500) : 1;
      const metric = card.querySelector(".callout-metric");
      const text = format.format(Math.round(total * progress)) + " " + unit;
      if (metric.textContent !== text) metric.textContent = text;
    });

    // Keep the burst on the same geographic point and clock as the orbit lock.
    const impact = t - meeting;
    const rise = ease(impact / 160);
    const fade = 1 - ease((impact - 200) / 1100);
    flash.setAttribute("opacity", rise * fade);
    if (rise * fade > 0) {
      flash.setAttribute("transform", "translate(" + x + " " + y + ")");
      const spread = 1 - (1 - Math.min(impact / 1250, 1)) ** 2;
      halo.setAttribute("r", 14 + 28 * rise + 8 * spread);
      core.setAttribute("r", 6 + 4 * rise * fade);
      wave.setAttribute("r", 9 + 38 * spread);
      wave.setAttribute("opacity", 1 - spread * 0.8);
    }

    // Solve the projected minor radius so every front arc passes through (x,y).
    // The rear half disappears behind the globe.
    const signalOpacity = ease(t / 480) * ease((interval - t) / 480);
    trails.forEach((trail, i) => {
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

      const fraction = a / Math.PI;
      trail.setAttribute("d", front[i].getAttribute("d"));
      trail.setAttribute("stroke-dashoffset", 0.03 - fraction);
      trail.setAttribute("opacity", signalOpacity * (1 - lock));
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
