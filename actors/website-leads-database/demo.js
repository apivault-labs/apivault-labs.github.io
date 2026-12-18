(() => {
  const byId = (id) => document.getElementById(id);
  const demo = document.querySelector(".demo");
  const [region, shop, mail, tel, play, status, rows, code, download, qty] = [
    "region",
    "shop",
    "mail",
    "tel",
    "play",
    "status",
    "rows",
    "code",
    "download",
    "qty",
  ].map(byId);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const names = {
    US: [
      "Pine & Oak",
      "Fieldnote",
      "Sunloom",
      "Ember Co",
      "Sage Row",
      "Studio Ivy",
      "Clay House",
      "Paper Sky",
    ],
    GB: [
      "Soft Tide",
      "Kite Works",
      "Ash Hill",
      "Elm & Co",
      "Fern Lane",
      "Brass Bell",
      "Studio Vale",
      "Mill End",
    ],
    CA: [
      "Fir Lane",
      "Lake North",
      "Pearl Studio",
      "Grey Dock",
      "Birch Co",
      "Pinecone",
      "Salt Loft",
      "Maple Sky",
    ],
  };
  const sample = Object.entries(names).flatMap(([country, list]) =>
    list.map((store, i) => {
      const domain = store.replace(/[^a-z]/gi, "").toLowerCase() + ".example";
      const prefix = {
        US: "+1 415 555 01",
        CA: "+1 416 555 01",
        GB: "+44 20 7946 00",
      }[country];
      return {
        store,
        domain,
        country,
        platform: i < 4 ? "Shopify" : "WooCommerce",
        email: i === 7 ? null : "hi@" + domain,
        phone: i === 2 || i === 5 ? null : prefix + (10 + i),
      };
    }),
  );
  let format = "Table",
    shown = [],
    jobs = [],
    timer,
    remaining = 0,
    started = 0,
    paused = false;
  const table = rows.closest("table");
  const formats = Array.from(byId("formats").children);
  const fields = Object.keys(sample[0]);
  function serialize() {
    if (format === "JSON") return JSON.stringify(shown, null, 2);
    // Only the fixed, fictional data above is exported.
    return [
      fields.join(","),
      ...shown.map((r) =>
        fields.map((k) => JSON.stringify(r[k] ?? "")).join(","),
      ),
    ].join("\r\n");
  }
  function addRow(item, motion) {
    const slot = rows.querySelector(".placeholder");
    const tr = rows.insertRow(slot ? slot.sectionRowIndex : -1);
    slot?.remove();
    if (motion) tr.className = "appear";
    for (const key of ["store", "platform", "email", "phone"]) {
      const cell = tr.insertCell();
      if (key === "platform") {
        const img = new Image();
        img.src =
          "/brands/" +
          (item.platform === "Shopify" ? "shopify" : "woo-mark") +
          ".svg";
        img.alt = "";
        cell.append(img);
      }
      cell.append(item[key] || "—");
      if (key === "email") {
        const phone = document.createElement("small");
        phone.textContent = item.phone || "—";
        cell.append(phone);
      }
    }
  }
  function output() {
    table.hidden = format !== "Table";
    code.hidden = !table.hidden;
    if (table.hidden) code.textContent = serialize();
    download.disabled = !shown.length;
    download.title = "Download sample " + (format === "JSON" ? "JSON" : "CSV");
    download.setAttribute("aria-label", download.title);
  }
  function display(list, motion = false) {
    const extra =
      list.length === shown.length + 1 &&
      shown.every((item, i) => item === list[i]);
    shown = list;
    if (extra) addRow(list.at(-1), motion);
    else {
      rows.replaceChildren();
      list.forEach((item) => addRow(item, false));
    }
    output();
  }
  function matches() {
    return sample.filter(
      (r) =>
        (!region.value || r.country === region.value) &&
        (!shop.value || shop.value === r.platform) &&
        (!mail.checked || r.email) &&
        (!tel.checked || r.phone),
    );
  }
  const pointer = demo.querySelector(".guidePointer");
  const menu = demo.querySelector(".choices");
  const search = byId("searchDemo");
  const track = demo.querySelector(".track");
  function aim(target, fraction = 0.72) {
    const box = target.getBoundingClientRect(),
      frame = demo.getBoundingClientRect();
    const x = box.left - frame.left + box.width * fraction;
    const y = box.top - frame.top + box.height * 0.6;
    pointer.style.transform = "translate(" + x + "px," + y + "px)";
    pointer.classList.add("visible");
  }
  // Let visitors pick a displayed option without clicking the controls behind it.
  menu.addEventListener("click", (event) => {
    const option = event.target.closest("div");
    const index = Array.from(menu.children).indexOf(option);
    if (index < 0) return;
    const field = region.classList.contains("lit") ? region : shop;
    field.selectedIndex = index;
    run(false);
    field.focus();
  });
  function tap() {
    pointer.classList.remove("tap");
    void pointer.offsetWidth;
    pointer.classList.add("tap");
  }
  function dismiss() {
    menu.hidden = true;
    pointer.classList.remove("visible", "tap");
    demo.querySelectorAll(".lit").forEach((el) => el.classList.remove("lit"));
  }
  function resultsLabel(count) {
    return count + " sample " + (count === 1 ? "row" : "rows");
  }
  function reset() {
    clearTimeout(timer);
    jobs = [];
    paused = false;
    dismiss();
    demo.classList.remove("busy", "paused", "complete");
    track.style.transform = "scaleX(0)";
    rows.querySelectorAll(".placeholder").forEach((row) => row.remove());
    play.textContent = reduced.matches ? "Reset filters" : "Replay demo";
  }
  function finish() {
    reset();
    const result = matches();
    if (
      shown.length !== result.length ||
      result.some((item, i) => item !== shown[i])
    )
      display(result);
    status.textContent = resultsLabel(result.length);
    demo.classList.add("complete");
  }
  function schedule() {
    if (!jobs.length) {
      finish();
      return;
    }
    if (paused) return;
    if (document.hidden) {
      demo.classList.add("paused");
      paused = true;
      play.textContent = "Resume demo";
      return;
    }
    started = performance.now();
    timer = setTimeout(() => {
      jobs.shift()[1]();
      remaining = jobs[0]?.[0] ?? 0;
      schedule();
    }, remaining);
  }
  function pause() {
    clearTimeout(timer);
    remaining = Math.max(0, remaining - (performance.now() - started));
    paused = true;
    play.textContent = "Resume demo";
    demo.classList.add("paused");
  }
  function run(auto) {
    reset();
    if (auto) {
      region.value = shop.value = "";
      mail.checked = tel.checked = false;
    }
    const setDefaults = () => {
      region.value = "US";
      shop.value = "Shopify";
      mail.checked = true;
    };
    if (reduced.matches) {
      if (auto) setDefaults();
      finish();
      return;
    }
    display([]);

    if (!table.hidden) {
      for (let i = 0; i < 4; i++) {
        const placeholder = rows.insertRow();
        placeholder.className = "placeholder";
        placeholder.setAttribute("aria-hidden", "true");
        for (let j = 0; j < 4; j++)
          placeholder.insertCell().append(document.createElement("i"));
      }
    }
    demo.querySelector(".viewport").scrollTo(0, 0);
    play.textContent = "Pause demo";
    status.textContent = auto ? "Setting filters…" : "Searching samples…";
    const step = (ms, fn) => jobs.push([ms, fn]);
    if (auto) {
      function select(field, value) {
        step(280, () => aim(field));
        step(440, () => {
          tap();
          field.classList.add("lit");
          const rect = field.getBoundingClientRect(),
            frame = demo.getBoundingClientRect();
          menu.style.left = rect.left - frame.left - 1 + "px";
          menu.style.top = rect.bottom - frame.top + 4 + "px";
          menu.style.width = rect.width + "px";
          menu.replaceChildren(
            ...Array.from(field.options, (option) => {
              const line = document.createElement("div");
              line.textContent = option.textContent;
              if (field === shop && option.value) {
                const logo = new Image();
                logo.src =
                  option.value === "Shopify"
                    ? "/brands/shopify.svg"
                    : "/brands/woo-mark.svg";
                logo.alt = "";
                line.prepend(logo);
              }
              return line;
            }),
          );
          menu.hidden = false;
        });
        step(240, () => aim(menu.children[1], 0.8));
        step(310, () => menu.children[1].classList.add("picked"));
        step(160, () => {
          tap();
          field.value = value;
        });
        step(260, () => {
          menu.hidden = true;
          field.classList.remove("lit");
        });
      }
      select(region, "US");
      select(shop, "Shopify");
      step(130, () => aim(mail, 0.5));
      step(460, () => {
        tap();
        mail.checked = true;
        mail.classList.add("lit");
      });
      step(410, () => {
        mail.classList.remove("lit");
        aim(search, 0.82);
      });
      step(460, () => {
        tap();
        search.classList.add("lit");
      });
    }
    const result = auto ? sample.slice(0, 4) : matches();
    step(auto ? 260 : 0, () => {
      dismiss();
      demo.classList.add("busy");
      track.style.transform = "scaleX(.12)";
      status.textContent = "Searching samples…";
    });
    result.forEach((_, i) =>
      step(i ? Math.min(520, 2350 / result.length) : 560, () => {
        display(result.slice(0, i + 1), true);
        track.style.transform =
          "scaleX(" + (0.12 + (0.88 * (i + 1)) / result.length) + ")";
        if (result.length <= 4) status.textContent = resultsLabel(i + 1);
      }),
    );
    step(710, () => {});
    remaining = jobs[0][0];
    schedule();
  }
  play.onclick = () => {
    if (!jobs.length) {
      formats[0].click();
      run(true);
    } else if (paused) {
      paused = false;
      play.textContent = "Pause demo";
      demo.classList.remove("paused");
      schedule();
    } else pause();
  };
  for (const el of [region, shop, mail, tel]) {
    el.onchange = () => run(false);
    el.onpointerdown = el.onkeydown = () => {
      if (jobs.length) finish();
    };
  }
  byId("searchDemo").onclick = () => run(false);
  formats.forEach(
    (btn) =>
      (btn.onclick = () => {
        if (jobs.length) finish();
        format = btn.textContent;
        formats.forEach((b) =>
          b.setAttribute("aria-pressed", String(b === btn)),
        );
        output();
        demo.querySelector(".viewport").scrollTo(0, 0);
      }),
  );
  download.onclick = () => {
    if (jobs.length) finish();
    const json = format === "JSON";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([serialize()], {
        type: json ? "application/json" : "text/csv;charset=utf-8",
      }),
    );
    a.download = "sample-stores." + (json ? "json" : "csv");
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  // Stop scripted gestures when the layout changes or a visitor takes control.
  let previousWidth = demo.clientWidth;
  window.addEventListener("resize", () => {
    if (previousWidth !== demo.clientWidth && jobs.length) finish();
    previousWidth = demo.clientWidth;
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && jobs.length && !paused) pause();
  });
  reduced.onchange = () => {
    if (reduced.matches) finish();
    else play.textContent = "Replay demo";
  };
  if (reduced.matches || !("IntersectionObserver" in window)) run(true);
  else {
    const start = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.intersectionRatio >= 0.45)) return;
        start.disconnect();
        run(true);
      },
      { threshold: 0.45 },
    );
    start.observe(demo);
    for (const action of ["pointerdown", "focusin"])
      demo.addEventListener(action, () => {
        start.disconnect();
        if (!jobs.length && !shown.length) finish();
      }, { once: true });
  }

  let price;
  const money = (n) =>
    n.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 5,
    });
  function estimate() {
    const n = qty.valueAsNumber;
    const valid = qty.validity.valid && Number.isInteger(n);
    byId("sum").textContent = valid && price != null ? money(n * price) : "—";
    qty.setAttribute("aria-invalid", String(!valid));
    for (const btn of byId("presets").children)
      btn.setAttribute("aria-pressed", String(n === +btn.dataset.n));
  }
  qty.oninput = estimate;
  for (const btn of byId("presets").children)
    btn.onclick = () => {
      qty.value = btn.dataset.n;
      estimate();
    };
  estimate();
  fetch("/stats.json", { cache: "no-cache" })
    .then((r) => r.json())
    .then((data) => {
      const a = data.storeLeads;
      if (!a) throw Error();
      if (a.rating > 0 && a.reviews)
        byId("rating").textContent =
          a.rating.toFixed(1) + " (" + a.reviews + " reviews)";
      if (a.users != null)
        byId("users").textContent = a.users.toLocaleString("en-US") + " users";
      if (a.coverage)
        byId("coverage").textContent =
          a.coverage +
          " indexed records across all sources, including other platforms. A store can appear in more than one source.";
      if (!(a.rate > 0)) throw Error();
      price = a.rate;
      byId("rate").textContent =
        money(price * 1000).replace(/\.00$/, "") + " / 1,000 records";
      byId("fees").textContent =
        "Based on Apify pricing from " +
        data.updatedAt +
        ". " +
        (a.start != null
          ? "Add " +
            money(a.start) +
            " per GB of memory at startup (1 GB minimum)."
          : "Startup is separate.") +
        " Other usage fees may apply.";
      estimate();
    })
    .catch(() => {
      byId("fees").textContent =
        "Estimate unavailable. Check current pricing on Apify.";
    });
})();
