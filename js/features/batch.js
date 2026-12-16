// Render long lists 12 at a time (keeps iOS Safari memory low)
import { $ } from "../util.js";
export function batched(container, items, rowFn, { size = 12, empty = "" } = {}) {
  let shown = 0, io = null;
  const more = () => {
    const next = items.slice(shown, shown + size); shown += next.length;
    const btn = $(".batch-more", container); if (btn) btn.remove();
    container.insertAdjacentHTML("beforeend", next.map(rowFn).join(""));
    if (shown < items.length) {
      container.insertAdjacentHTML("beforeend", '<button class="btn sm ghost block batch-more">Show ' + Math.min(size, items.length - shown) + ' more</button>');
      const b = $(".batch-more", container); b.onclick = more;
      if ("IntersectionObserver" in window) { io && io.disconnect(); io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); more(); } }, { rootMargin: "300px" }); io.observe(b); }
    }
    container.dispatchEvent(new CustomEvent("batch"));
  };
  container.innerHTML = items.length ? "" : empty;
  if (items.length) more();
  return () => io && io.disconnect();
}
