const preference = window.matchMedia("(prefers-color-scheme: dark)");
function initialTheme() {
  let theme;
  try {
    theme = localStorage.getItem("theme");
  } catch {}
  document.documentElement.dataset.theme =
    theme || (preference.matches ? "dark" : "light");
}
initialTheme();
