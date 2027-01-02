// El aviso sigue en su sitio. Se desplaza la página solo si se corta la acción con foco.
export function revealAction({ currentTarget: action }: { currentTarget: HTMLElement }) {
  if (!action.matches(":focus-visible")) return;

  requestAnimationFrame(() => {
    if (document.activeElement !== action || !action.matches(":focus-visible")) return;
    const box = action.getBoundingClientRect();
    const cover = document.querySelector('section[aria-labelledby="marketing-title"]')?.getBoundingClientRect();
    const overlaps = cover && box.right > cover.left && box.left < cover.right && box.top < cover.bottom;
    const bottom = overlaps ? cover.top : window.innerHeight;
    if (box.bottom <= bottom + 1) return;

    const header = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const delta = Math.min(box.bottom - bottom + 8, box.top - header);
    if (delta > 0) window.scrollBy({ top: Math.ceil(delta), behavior: "instant" });
  });
}
