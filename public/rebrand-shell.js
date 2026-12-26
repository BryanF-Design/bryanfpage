// Las rutas HTML conservan el menú y los enlaces en el HTML inicial.
// El panel lateral reutiliza los mismos enlaces en escritorio y teléfono.
(() => {
  const header = document.querySelector(".bf-head");
  const dialog = document.querySelector("#bf-nav");
  if (!header || !dialog || typeof dialog.showModal !== "function") return;
  const toggle = header.querySelector(".bf-actions .bf-menu");
  const desktop = header.querySelector(".studio-desktop");
  const services = desktop.querySelector("details");
  const mobile = desktop.cloneNode(true);
  mobile.className = "studio-mobile";
  dialog.querySelector(".studio-secondary").before(mobile);
  document.documentElement.classList.add("studio-ready");

  toggle.addEventListener("click", () => {
    services.open = false;
    mobile.querySelector("details").open = false;
    dialog.showModal();
    dialog.scrollTop = 0;
    toggle.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("menu-open");
  });
  dialog.addEventListener("close", () => {
    toggle.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("menu-open");
    if (document.activeElement === document.body) toggle.focus({ preventScroll: true });
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog || event.target.closest("a")) dialog.close();
  });

  function closeOutside(event) {
    if (!services.contains(event.target)) services.open = false;
  }
  document.addEventListener("pointerdown", closeOutside);
  document.addEventListener("focusin", closeOutside);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && services.open) {
      services.open = false;
      services.querySelector("summary").focus();
    }
  });
  function reset() {
    dialog.close();
    services.open = false;
  }
  window.matchMedia("(min-width: 1024px)").addEventListener("change", reset);
  window.addEventListener("pageshow", reset);
})();
