(() => {
  "use strict";
  const DURATION = 620;
  function play(type = "white") {
    const layer = document.createElement("div");
    layer.className = "hoshi-transition-overlay " + (type === "black" ? "black-fade" : "white-slide");
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
    window.setTimeout(() => layer.remove(), DURATION + 80);
  }
  window.hoshiPageTransition = play;
  window.hoshiNavigate = (url, type = "white") => {
    play(type);
    window.setTimeout(() => window.location.assign(url), DURATION - 70);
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
    window.hoshiNavigate(destination.href, "white");
  });
})();