(() => {
  const header = $("siteHeader"),
    nav = $("nav"),
    menuButton = $("menu");
  const mobile = $("mobileNav"),
    quick = $("quickSearch"),
    input = $("quickQuery"),
    results = $("quickResults");
  const small = matchMedia("(max-width: 1080px)");
  const bar = $("siteHeader").querySelector(".bar-inner");
  const slots = header.querySelector(".bar-buttons");
  const sections = [...nav.querySelectorAll("details")];
  const collapse = (except) =>
    sections.forEach((item) => {
      if (item !== except) item.open = false;
    });
  function compactBar() {
    header.classList.toggle("condensed", scrollY > 32);
  }
  compactBar();
  window.addEventListener("scroll", compactBar, { passive: true });
  for (const item of sections) {
    item.ontoggle = () => {
      if (item.open && !small.matches) collapse(item);
    };
    item.querySelector("summary").onkeydown = (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        item.open = true;
        item.querySelector("a").focus();
      }
    };
  }
  document.addEventListener("pointerdown", (e) => {
    if (!small.matches && !nav.contains(e.target)) collapse();
  });
  document.addEventListener("focusin", (e) => {
    if (!small.matches) collapse(e.target.closest("#nav details"));
  });
  nav.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !small.matches) {
      const item = e.target.closest("details");
      collapse();
      item?.querySelector("summary").focus();
    }
  });
  const closeNav = () => {
    if (mobile.open) mobile.close();
    collapse();
  };
  function positionNav() {
    closeNav();
    if (small.matches) $("mobileLinks").append(nav);
    else bar.insertBefore(nav, slots);
  }
  small.onchange = positionNav;
  positionNav();
  menuButton.onclick = () => {
    const theme = header.querySelector(".theme-toggle");
    if (theme) $("mobileTheme").append(theme);
    sections.forEach((section) => (section.open = true));
    menuButton.setAttribute("aria-expanded", "true");
    mobile.showModal();
    mobile.scrollTop = 0;
  };
  mobile.onclose = () => {
    const theme = $("mobileTheme").querySelector(".theme-toggle");
    if (theme) header.querySelector(".header-actions").prepend(theme);
    menuButton.setAttribute("aria-expanded", "false");
    collapse();
  };
  for (const dialog of [mobile, quick]) {
    dialog.querySelector(".exit-nav").onclick = () => dialog.close();
    dialog.onclick = (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close();
    };
  }
  let requestedTab = null;
  function showFeature() {
    if (requestedTab === null) return;
    const tab = $("show-tab-" + requestedTab);
    if (tab) {
      tab.click();
      requestedTab = null;
    }
  }
  const tabs = new MutationObserver(showFeature);
  if (grid)
    tabs.observe(document.querySelector(".show-tabs"), { childList: true });
  function catalog(saved, query = "") {
    closeNav();
    if (!grid) {
      location.href = saved ? "/?saved=1#catalog" : "/#catalog";
      return;
    }
    searchInput.value = query;
    if (!offline) sortSelect.value = "popular";
    onlySaved = savedRow.input.checked = saved;
    Object.values(selected).forEach((set) => set.clear());
    if (actors.length) {
      buildFilters();
      resetPage();
    }
    location.hash = "catalog";
    $("catalog").scrollIntoView();
    $("catalog").tabIndex = -1;
    $("catalog").focus({ preventScroll: true });
  }
  const hero = $("heroSearch");
  if (hero) {
    const query = $("heroQuery");
    function actorCount() {
      if (actors.length)
        query.placeholder =
          "Search " + actors.length + " Actors by platform or task";
    }
    actorCount();
    document.addEventListener("catalog-ready", actorCount);
    hero.onsubmit = (e) => {
      e.preventDefault();
      catalog(false, query.value.trim());
    };
    for (const button of document.querySelectorAll(".popular-queries button")) {
      button.onclick = () => {
        query.value = button.textContent.trim();
        hero.requestSubmit();
      };
    }
    const params = new URLSearchParams(location.search);
    if (params.has("saved")) catalog(true);
    if (params.has("feature") && /^[0-3]$/.test(params.get("feature"))) {
      requestedTab = params.get("feature");
      showFeature();
    }
  }
  nav.onclick = (e) => {
    const a = e.target.closest("a");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    closeNav();
    if (!grid) return;
    if (a.id === "allActors") {
      e.preventDefault();
      catalog(false);
    }
    if (a.dataset.feature !== undefined) {
      requestedTab = a.dataset.feature;
      showFeature();
    }
  };
  $("goSaved").onclick = $("mobileSaved").onclick = () => catalog(true);
  function populate() {
    results.replaceChildren();
    const { list, score } =
      typeof searchActors === "function"
        ? searchActors(input.value)
        : { list: [], score: () => 0 };
    const top = list
      .sort(
        (a, b) =>
          score(b) - score(a) ||
          (b.stats?.totalUsers || 0) - (a.stats?.totalUsers || 0),
      )
      .slice(0, 8);
    $("quickLabel").textContent = !actors.length
      ? searchInput?.disabled || (!grid && offline)
        ? "Catalog unavailable"
        : "Loading Actors…"
      : !top.length
        ? "No matches. Try a platform or task."
        : input.value.trim()
          ? "Top matches"
          : "Popular Actors";
    for (const a of top) {
      const button = document.createElement("button"),
        icon = document.createElement("span"),
        name = document.createElement("span"),
        rating = document.createElement("small");
      button.type = "button";
      button.setAttribute("aria-haspopup", "dialog");
      icon.className = "tool-logo";
      actorIcon(icon, a);
      const image = icon.querySelector("img");
      if (image) image.loading = "eager";
      name.textContent = displayCopy(a)[0];
      if (a.stats?.actorReviewRating > 0)
        rating.textContent =
          "★ " + Number(a.stats.actorReviewRating).toFixed(1);
      button.append(icon, name, rating);
      button.onclick = () => {
        quick.close();
        openPreview(
          a,
          { href: "https://apify.com/" + a.username + "/" + a.name },
          priceSummary(a).caption,
        );
      };
      results.append(button);
    }
    results.scrollTop = 0;
  }
  function search() {
    closeNav();
    if (!quick.open) {
      input.value = "";
      document.dispatchEvent(new Event("request-catalog"));
      quick.showModal();
      populate();
    }
    input.focus();
    input.select();
  }
  input.oninput = populate;
  $("findActor").onclick = $("mobileFind").onclick = search;
  document.addEventListener("catalog-ready", () => {
    if (quick.open) populate();
  });
  document.addEventListener("keydown", (e) => {
    if (
      (e.ctrlKey || e.metaKey) &&
      e.code === "KeyK" &&
      !e.altKey &&
      !e.shiftKey
    ) {
      if (
        document.querySelector("dialog[open]:not(#quickSearch):not(#mobileNav)")
      )
        return;
      e.preventDefault();
      search();
    }
  });
  quick.onkeydown = (e) => {
    if (e.isComposing) return;
    const current = document.activeElement;
    if (e.key === "Enter" && current === input) {
      e.preventDefault();
      results.firstElementChild?.click();
    }
    if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const choices = [input, ...results.children],
      index = choices.indexOf(current);
    choices[
      (index + (e.key === "ArrowDown" ? 1 : -1) + choices.length) %
        choices.length
    ].focus();
  };
})();
