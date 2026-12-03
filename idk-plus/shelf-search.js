document.querySelector("#collections").addEventListener("click", event => {
  const app = event.target.closest("[data-find-app]");
  if (!app) return;
  const search = document.querySelector("#app-search");
  document.querySelector('[data-pick-category="all"]')?.click();
  search.value = app.dataset.findApp;
  search.dispatchEvent(new Event("input", { bubbles: true }));
  search.focus({ preventScroll: true });
  search.scrollIntoView({ block: "center" });
});
