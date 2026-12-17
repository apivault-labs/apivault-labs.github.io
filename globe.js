// The textures stay on the GPU. Each frame only changes the longitude.
function gpuRenderer(canvas, lookup, texture, colors) {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(
    gl.VERTEX_SHADER,
    `#version 300 es
    void main(){
      vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
      gl_Position = vec4(p, 0.0, 1.0);
    }`,
  );
  attach(
    gl.FRAGMENT_SHADER,
    `#version 300 es
    precision highp float;
    precision highp int;
    uniform highp usampler2D projection, world, palette;
    uniform ivec2 rotation;
    out vec4 pixel;
    void main(){
      ivec2 pos = ivec2(gl_FragCoord.xy);
      pos.y = textureSize(projection, 0).y - 1 - pos.y;
      uint key = texelFetch(projection, pos, 0).r;
      if(key == 0xffffffffu){pixel=vec4(0.0);return;}
      int x = (int(key) + rotation.x) & 2047;
      int y = int(key >> 11u) & 1023;
      int a = int(texelFetch(world, ivec2(x,y),0).r);
      int b = int(texelFetch(world, ivec2((x+1)&2047,y),0).r);
      int shade = a + (((b-a)*rotation.y + 128) >> 8);
      pixel = vec4(texelFetch(palette, ivec2(shade,int(key >> 21u)),0)) / 255.0;
    }`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.disable(gl.DITHER);
  function upload(unit, name, w, h, format, data) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      format,
      w,
      h,
      0,
      format === gl.RGBA8UI ? gl.RGBA_INTEGER : gl.RED_INTEGER,
      data instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_BYTE,
      data,
    );
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
  }
  upload(0, "projection", canvas.width, canvas.height, gl.R32UI, lookup);
  upload(1, "world", 2048, 1024, gl.R8UI, texture);
  upload(2, "palette", 256, 256, gl.RGBA8UI, new Uint8Array(colors.buffer));
  if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) return null;
  const rotation = gl.getUniformLocation(program, "rotation");
  return (offset, fraction) => {
    gl.uniform2i(rotation, offset, fraction);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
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
    Math.round(
      image.clientWidth * Math.min(2, Math.max(1.6, devicePixelRatio)),
    ),
  );
  if (!size) return;
  const canvas = document.createElement("canvas");
  canvas.className = "earth";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = canvas.height = size;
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

    // Pack the 21-bit texture coordinate and 8-bit lighting index once.
    const lookup = new Uint32Array(size * size).fill(0xffffffff);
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
    for (let i = 0; i < lookup.length; i++) {
      const x = (2 * ((i % size) + 0.5)) / size - 1,
        y = (2 * (Math.floor(i / size) + 0.5)) / size - 1;
      const z = Math.sqrt(1 - x * x - y * y);
      if (!(z > 0)) continue;
      const lon = Math.atan2(x, z * cos + y * sin);
      const lat = Math.asin(z * sin - y * cos);
      lookup[i] =
        (Math.min(1023, Math.floor(512 - (lat * 1024) / Math.PI)) << 11) |
        (Math.floor(1024 + (lon * 1024) / Math.PI) & 2047);
      lookup[i] |=
        Math.round(
          255 * Math.min(1, Math.max(0, 0.54 * z - 0.39 * x - 0.59 * y + 0.17)),
        ) << 21;
    }
    let surface = canvas;
    let render = gpuRenderer(canvas, lookup, texture, colors);
    function useCanvas() {
      surface = canvas.cloneNode(false);
      const ctx = surface.getContext("2d");
      const frame = ctx.createImageData(size, size);
      const output = new Uint32Array(frame.data.buffer);
      render = (offset, fraction) => {
        for (let i = 0; i < lookup.length; i++) {
          const coord = lookup[i];
          if (coord === 0xffffffff) continue;
          const row = coord & 0x1ff800;
          const column = (coord + offset) & 2047;
          const left = texture[row | column];
          const right = texture[row | ((column + 1) & 2047)];
          const shade = left + (((right - left) * fraction + 128) >> 8);
          output[i] = colors[((coord >>> 21) << 8) + shade];
        }
        ctx.putImageData(frame, 0, 0);
      };
    }
    let position = 0;
    function paint() {
      const offset = Math.floor(position);
      render(offset & 2047, Math.round((position - offset) * 256));
      if (image.isConnected) image.replaceWith(surface);
    }
    if (!render) useCanvas();
    else
      canvas.addEventListener(
        "webglcontextlost",
        () => {
          useCanvas();
          paint();
          if (canvas.isConnected) canvas.replaceWith(surface);
        },
        { once: true },
      );
    return (elapsed) => {
      position = (2048 * spin(elapsed)) / 360;
      paint();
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
  const orbits = [...figure.querySelectorAll(".front path")];
  for (const path of orbits) {
    path.setAttribute("pathLength", "1");
    path.setAttribute("stroke-linecap", "round");
  }
  let orbitKey = "";
  const flash = figure.querySelector(".pin-flash");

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
  function project(event, count, time = elapsed) {
    const sites = count === 2 ? mobileLand : desktopLand;
    return projectLocation(sites[event % sites.length], time);
  }
  function projectLocation([latitude, longitude], time) {
    const lat = latitude * radians;
    const delta = (longitude - spin(time)) * radians;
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
  const drawDuration = 900;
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
    paintOrbits(step, count, t, x, y);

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
      const { left, australia } = labelPosition(event, count, pin);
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

    // Keep the glow on the same geographic point and clock as the orbit lock.
    const impact = t - meeting;
    const rise = ease(impact / 300);
    const fade = 1 - ease((impact - 380) / 920);
    flash.setAttribute("opacity", rise * fade);
    if (rise * fade > 0) {
      flash.setAttribute("transform", "translate(" + x + " " + y + ")");
    }
  }

  function labelPosition(event, count, pin) {
    const i = event % count;
    // Move the label aside for the Australian landfalls, keeping the pin fixed.
    const sites = count === 2 ? mobileLand : desktopLand;
    const [, longitude] = sites[event % sites.length];
    const australia = i === count - 1 && longitude >= 115 && longitude <= 153;
    const offset = australia ? -39 : i === 1 ? 10 : -10;
    const left = Math.max(
      australia && count === 3 ? 22 : 26,
      Math.min(74, pin.x / 5.6 + offset),
    );

    return { left, australia };
  }

  // Illustrative city coordinates, grouped by region. No visitor data.
  // prettier-ignore
  const cities=[
    [49,-123],[37.77,-122.42],[34,-118],[39.74,-105],[41.88,-87.63],[43.65,-79.38],[40.71,-74],[29.76,-95.37],[19.43,-99.13],[9,-79.5],
    [4.71,-74.07],[-12.05,-77.04],[-33.45,-70.67],[-34.6,-58.38],[-23.55,-46.63],[-15.79,-47.88],[-3.1,-60.02],
    [64.15,-21.94],[51.51,-0.13],[40.42,-3.7],[48.86,2.35],[52.52,13.4],[59.33,18.07],[41.9,12.5],[41,29],[55.75,37.62],
    [33.57,-7.59],[14.72,-17.47],[6.52,3.38],[30.04,31.24],[9.03,38.74],[-1.29,36.82],[-4.32,15.31],[-26.2,28.05],[-33.92,18.42],
    [25.2,55.27],[41.3,69.24],[55,82.92],[62.03,129.73],[47.92,106.92],[28.61,77.21],[19.08,72.88],[13.76,100.5],[1.35,103.82],[39.9,116.41],[31.23,121.47],[22.32,114.17],[37.57,126.98],[35.68,139.69],[14.6,120.98],[-6.2,106.85],
    [-31.95,115.86],[-12.46,130.84],[-33.87,151.21],[-37.81,144.96],[-36.85,174.76],[-18.14,178.44],[-17.54,-149.57],[21.31,-157.86],[61.22,-149.9]
  ];
  function node(layer, tag) {
    const parent = figure.querySelector(".network ." + layer);
    const el = document.createElementNS(parent.namespaceURI, tag);
    parent.append(el);
    return el;
  }
  const dots = cities.map(() => node("cities", "circle"));
  const signals = orbits.map(() => node("signals", "circle"));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // Pick nearby pairs on the sphere, independent of the viewing angle.
  const sphere = cities.map((city) => projectLocation(city, 0));
  const links = sphere.flatMap((p, i) => {
    const j = sphere.findIndex(
      (q, j) =>
        j > i && Math.hypot(distance(p, q), 198.8 * (p.depth - q.depth)) < 83,
    );
    return j < 0 ? [] : [{ i, j, line: node("links", "line") }];
  });
  function chooseSources(step, count) {
    const time = step * interval + meeting;
    const pin = project(step, count, time);
    const labels = [];
    for (let event = Math.max(0, step - count); event < step; event++) {
      const p = project(event, count, time - 650);
      if (p.depth > 0)
        labels.push({
          x: labelPosition(event, count, p).left * 5.6,
          y: p.y - 47,
        });
    }
    const candidates = cities
      .map((city, i) => {
        const p = projectLocation(city, time);
        const covered = labels.some(
          (box) => Math.abs(p.x - box.x) < 118 && Math.abs(p.y - box.y) < 49,
        );
        return {
          ...p,
          i,
          covered,
          angle: Math.atan2(p.y - pin.y, p.x - pin.x),
        };
      })
      .filter((p) => p.depth > 0.32 && distance(pin, p) > 65);
    const chosen = [];
    for (const path of orbits) {
      function score(p) {
        const spacing = Math.min(160, ...chosen.map((q) => distance(p, q)));
        const spread = Math.min(
          1,
          ...chosen.map((q) => 1 - Math.cos(p.angle - q.angle)),
        );
        return (
          spacing +
          spread * 90 +
          distance(p, pin) * 0.45 -
          (p.covered ? 320 : 0)
        );
      }
      candidates.sort((a, b) => score(b) - score(a));
      chosen.push(candidates.shift());
    }
    return chosen.map(({ i, x, y }) => ({
      i,
      bend:
        ((pin.x - x) * (y - 240) - (pin.y - y) * (x - 280) > 0 ? 1 : -1) * 0.34,
    }));
  }
  let sources = [];
  function paintOrbits(step, count, t, x, y) {
    const key = step + ":" + count;
    if (orbitKey !== key) {
      sources = chooseSources(step, count);
      orbitKey = key;
    }
    const points = cities.map((city) => projectLocation(city, elapsed));
    points.forEach(({ x, y, depth }, i) => {
      const dot = dots[i];
      dot.setAttribute("opacity", 0.88 * ease(depth / 0.32));
      if (depth <= 0) return;
      dot.setAttribute("cx", x);
      dot.setAttribute("cy", y);
      dot.setAttribute("r", 1.9 + 0.35 * Math.sin(elapsed * 0.002 + i));
    });
    for (const { i, j, line } of links) {
      const a = points[i],
        b = points[j];
      const pulse = ease((Math.sin(elapsed * 0.0016 + i * 2.4) - 0.68) / 0.32);
      const opacity = 0.46 * pulse * ease(Math.min(a.depth, b.depth) / 0.32);
      line.setAttribute("opacity", opacity);
      if (!opacity) continue;
      line.setAttribute("x1", a.x);
      line.setAttribute("y1", a.y);
      line.setAttribute("x2", b.x);
      line.setAttribute("y2", b.y);
    }
    orbits.forEach((path, i) => {
      const { i: city, bend } = sources[i];
      const start = points[city];
      const delay = meeting - drawDuration + 80 * i;
      const progress = ease((t - delay) / (meeting - delay));
      const fade = 1 - ease((t - meeting - 230 - 80 * i) / 680);
      const light =
        ease((t - delay + 380) / 360) * (1 - ease((t - delay - 280) / 850));
      const signal = signals[i];
      signal.setAttribute("cx", start.x);
      signal.setAttribute("cy", start.y);
      signal.setAttribute("opacity", light);
      signal.setAttribute("r", 5 + 11 * light);
      path.setAttribute("opacity", fade * Math.min(1, progress * 8));
      if (!fade) return;
      const dx = x - start.x,
        dy = y - start.y;
      const cx = start.x + dx * 0.5 - dy * bend,
        cy = start.y + dy * 0.5 + dx * bend;
      path.setAttribute(
        "d",
        "M" +
          start.x +
          "," +
          start.y +
          " Q" +
          cx +
          "," +
          cy +
          " " +
          x +
          "," +
          y,
      );
      path.setAttribute("stroke-dasharray", progress + " 2");
    });
  }
  // Keep the globe, pins and counters on one clock during deceleration.
  const phone = matchMedia(
    "(pointer: coarse) and (max-width: 760px), (pointer: coarse) and (orientation: landscape) and (max-height: 500px)",
  );
  const idleDelay = 60000,
    brakingTime = 3000;
  let lastActivity = performance.now(),
    resting = false;
  function tick(now) {
    if (last && now - last < 32) {
      raf = requestAnimationFrame(tick);
      return;
    }
    const braking = phone.matches
      ? (now - lastActivity - idleDelay) / brakingTime
      : 0;
    if (last) elapsed += Math.min(100, now - last) * (1 - ease(braking));
    last = now;
    draw?.(elapsed);
    paintScene();
    if (braking >= 1) {
      resting = true;
      updateControl();
      return;
    }
    raf = requestAnimationFrame(tick);
  }
  function updateControl() {
    const stopped = paused || resting;
    control.hidden = false;
    control.textContent = stopped ? "▶" : "Ⅱ";
    control.setAttribute(
      "aria-label",
      stopped ? "Play animation" : "Pause animation",
    );
  }
  function sync() {
    cancelAnimationFrame(raf);
    last = 0;
    updateControl();
    paintScene();
    if (paused || resting || !visible || document.hidden) return;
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
    paused = !resting && !paused;
    resting = false;
    lastActivity = performance.now();
    sync();
  };
  reduced.onchange = () => {
    resting = false;
    lastActivity = performance.now();
    paused = reduced.matches;
    if (paused) elapsed = stillFrame();
    sync();
  };
  narrow.onchange = () => {
    if (paused && reduced.matches) elapsed = stillFrame();
    sync();
  };
  function activity(event) {
    // Let the button's click handle playback exactly once.
    if (paused || control.contains(event.target)) return;
    lastActivity = performance.now();
    if (resting) {
      resting = false;
      sync();
    }
  }
  function configureIdle() {
    for (const type of ["pointerdown", "scroll", "keydown"]) {
      if (phone.matches)
        document.addEventListener(type, activity, { passive: true });
      else document.removeEventListener(type, activity);
    }
    lastActivity = performance.now();
    resting = false;
    sync();
  }
  phone.onchange = configureIdle;
  configureIdle();
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(figure);
})();
