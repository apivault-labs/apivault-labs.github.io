(() => {
  const el = (id) => document.getElementById(id);
  const codes =
    "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(
      " ",
    );
  const region = new Intl.DisplayNames(["en"], { type: "region" });
  const countries = codes
    .map((code) => [region.of(code), code])
    .sort(([a], [b]) => a.localeCompare(b));
  countries.unshift(["All countries", ""]);
  const countryMap = new Map([
    ["uk", "GB"],
    ["usa", "US"],
  ]);
  for (const [name, code] of countries) {
    countryMap.set(name.toLowerCase(), code);
    if (code) countryMap.set(code.toLowerCase(), code);
    el("countries").append(new Option(code, name));
  }
  const country = el("country");
  country.onfocus = () => country.select();

  function update() {
    const count = el("mode").value === "count",
      qty = el("qty"),
      dedupe = el("dedupe");
    qty.disabled = dedupe.disabled = count;
    const code = countryMap.get(country.value.trim().toLowerCase());
    const error =
      code === undefined
        ? "Choose a country, a two-letter code or All countries."
        : !count && !qty.checkValidity()
          ? "Enter a whole number from 1 to 250,000."
          : "";
    country.setAttribute("aria-invalid", code === undefined);
    qty.setAttribute("aria-invalid", !count && !qty.checkValidity());
    el("status").textContent = error;
    el("copy").disabled = !!error;
    const spec = {
      workflow: el("mode").value,
      platforms: [el("platform").value + "_sites"],
      country: code ? [code] : [],
      hasEmail: el("email").checked,
      hasPhone: el("phone").checked,
    };
    if (count) spec.countOnly = true;
    else
      Object.assign(spec, {
        outputPreset: "contacts",
        maxItems: qty.valueAsNumber,
        dedupeByDomain: dedupe.checked,
      });
    el("price").textContent = error
      ? "—"
      : (count ? 0 : spec.maxItems * 0.003).toLocaleString("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 3,
        });
    el("rows").textContent = error
      ? "—"
      : count
        ? "Count only"
        : spec.maxItems.toLocaleString("en-US");
    el("json").textContent = error || JSON.stringify(spec, null, 2);
    el("guide").textContent =
      "Copy the JSON into the Actor input on Apify. " +
      (count
        ? "Run it to see matches in the COUNT_SUMMARY key. Counts can include duplicates. Only the startup fee applies."
        : "Run it to export matching records to a dataset. The row limit caps delivery.") +
      " No run starts here.";
    for (const cell of document.querySelectorAll(".sample-platform"))
      cell.textContent = el("platform").selectedOptions[0].text;
    for (const cell of document.querySelectorAll(".sample-country"))
      cell.textContent = code === undefined ? "—" : code || "US";
    el("samplePhone").textContent = spec.hasPhone ? "Yes" : "—";
  }
  el("settings").oninput = update;
  update();
  el("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(el("json").textContent);
      el("status").textContent = "Copied. Paste into the JSON input on Apify.";
    } catch {
      el("status").textContent = "Select the JSON above and copy it manually.";
    }
  };
  const raw = el("raw"),
    cleaned = el("cleaned"),
    csv = el("csv");
  raw.oninput = () => {
    cleaned.value = "";
    csv.disabled = true;
    el("summary").textContent = "";
  };
  el("dedup").onclick = () => {
    const seen = new Set();
    let invalid = 0,
      duplicates = 0;
    for (const line of raw.value.split(/\r?\n/)) {
      const s = line.trim();
      if (!s) continue;
      if (/\s|@/.test(s) || (/:\/\//.test(s) && !/^https?:\/\//i.test(s))) {
        invalid++;
        continue;
      }
      try {
        const u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s);
        const host = u.hostname
          .toLowerCase()
          .replace(/^www\./, "")
          .replace(/\.$/, "");
        if (
          host.length > 253 ||
          !host
            .split(".")
            .every((label) =>
              /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label),
            ) ||
          !/[.](?:[a-z]{2,63}|xn--[a-z0-9-]+)$/.test(host)
        ) {
          invalid++;
          continue;
        }
        if (seen.has(host)) duplicates++;
        seen.add(host);
      } catch {
        invalid++;
      }
    }
    cleaned.value = [...seen].join("\n");
    csv.disabled = !seen.size;
    el("summary").textContent =
      seen.size +
      " unique · " +
      duplicates +
      " duplicate · " +
      invalid +
      " invalid";
  };
  csv.onclick = () => {
    const text = "domain\r\n" + cleaned.value.split("\n").join("\r\n") + "\r\n";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([text], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "domains.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
})();
