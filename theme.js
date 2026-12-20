// Light/dark switch. Follows the system until you pick the other one.
// Loaded in <head> without defer, so the theme is set before the page draws.
{
  const root = document.documentElement, system = matchMedia("(prefers-color-scheme: dark)");
  const button = document.createElement("button");
  const systemTheme = () => (system.matches ? "dark" : "light");
  const other = { light: "dark", dark: "light" };
  let saved = null;

  const apply = () => {
    if (saved) root.dataset.theme = saved;
    else delete root.dataset.theme;
    button.textContent = other[saved || systemTheme()];
    button.setAttribute("aria-label", `Switch to ${button.textContent} mode`);
  };
  const load = () => {
    try { saved = localStorage.getItem("theme"); } catch {}
    if (!other[saved]) saved = null;
    apply();
  };

  button.type = "button";
  button.className = "theme";
  button.addEventListener("click", () => {
    const next = other[saved || systemTheme()];
    saved = next === systemTheme() ? null : next;
    try { saved ? localStorage.setItem("theme", saved) : localStorage.removeItem("theme"); } catch {}
    apply();
  });
  system.addEventListener("change", apply);
  addEventListener("storage", load);
  addEventListener("pageshow", load); // the back button can restore an old copy of the page
  addEventListener("DOMContentLoaded", () => document.querySelector("nav").append(button));
  load();
}
