(() => {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const key = "apivault-theme";
  let choice, button;
  try {
    choice = localStorage.getItem(key);
  } catch {
    /* Storage can be disabled. */
  }

  function apply() {
    const dark = choice === "dark" || (choice !== "light" && system.matches);
    root.dataset.theme = dark ? "dark" : "light";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#101113" : "#ffffff";
    if (button) {
      button.title = dark ? "Switch to light theme" : "Switch to dark theme";
      button.setAttribute("aria-label", button.title);
    }
  }
  apply();
  system.addEventListener("change", apply);
  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) {
      choice = event.newValue;
      apply();
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    const header = document.querySelector("header");
    button = document.createElement("button");
    button.type = "button";
    button.className = "theme-toggle";
    button.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path class="moon" d="M20.8 13.1A9 9 0 0 1 10.9 3.2a9 9 0 1 0 9.9 9.9Z"/><g class="sun"><circle cx="12" cy="12" r="4.3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g></svg>';
    button.onclick = () => {
      choice = root.dataset.theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(key, choice);
      } catch {}
      apply();
    };
    const store = header.querySelector(".btn.dark");
    if (store) {
      const actions = document.createElement("div");
      actions.className = "header-actions";
      store.replaceWith(actions);
      actions.append(button, store);
    } else header.append(button);
    apply();
  });
})();
