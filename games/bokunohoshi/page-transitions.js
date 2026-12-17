(() => {
  "use strict";
  const FADE_MS = 1000;
  function overlay(className) {
    const layer = document.createElement("div");
    layer.className = "hoshi-transition-overlay " + className;
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
    return layer;
  }
  function pageFadeIn() {
    try {
      if (sessionStorage.getItem("hoshi-page-enter") !== "1") return;
      sessionStorage.removeItem("hoshi-page-enter");
    } catch (_) { return; }
    const layer = overlay("hoshi-fade-in");
    window.setTimeout(() => layer.remove(), FADE_MS + 100);
  }
  pageFadeIn();
  window.hoshiPageTransition = () => {
    const layer = overlay("hoshi-fade-through");
    window.setTimeout(() => layer.remove(), 2050);
  };
  window.hoshiNavigate = (url) => {
    try { sessionStorage.setItem("hoshi-page-enter", "1"); } catch (_) {}
    overlay("hoshi-fade-to-black");
    window.setTimeout(() => window.location.assign(url), FADE_MS);
  };
  document.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (!link || link.target === "_blank" || link.hasAttribute("download") ||
        event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const destination = new URL(link.href, window.location.href);
    if (destination.origin !== window.location.origin ||
        !destination.pathname.includes("/games/bokunohoshi/")) return;
    if (destination.pathname === window.location.pathname &&
        destination.search === window.location.search &&
        destination.hash === window.location.hash) return;
    event.preventDefault();
    window.hoshiNavigate(destination.href);
  });
})();