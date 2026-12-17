/**
 * Scroll an element into view by scrolling only its nearest scrollable parent.
 * (element.scrollIntoView() also scrolls the whole page, which shifts the dashboard layout.)
 */
export function scrollWithin(el, offset = 8) {
  if (!el || typeof window === "undefined") return;
  let parent = el.parentElement;
  while (parent && parent !== document.body) {
    const oy = getComputedStyle(parent).overflowY;
    if ((oy === "auto" || oy === "scroll") && parent.scrollHeight > parent.clientHeight) break;
    parent = parent.parentElement;
  }
  if (!parent || parent === document.body) return;
  const top = el.getBoundingClientRect().top - parent.getBoundingClientRect().top + parent.scrollTop - offset;
  parent.scrollTo({ top, behavior: "smooth" });
}
