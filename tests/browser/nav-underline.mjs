// Runs in the browser. Mirror the actual pseudo-element into a measuring
// span, then compare it with the range of the final label text.
export function underlineFits(link) {
  const label = link.lastChild;
  if (label?.nodeType !== Node.TEXT_NODE) return false;
  const bounds = document.createRange();
  bounds.selectNodeContents(label);
  const text = bounds.getBoundingClientRect();
  const ink = getComputedStyle(link, "::after");
  const scale = innerWidth >= 1024 ? 0.82 : 1;
  if (
    ink.content === "none" ||
    ink.height !== "3px" ||
    Math.abs(parseFloat(ink.bottom) + 8 * scale) > 0.05
  )
    return false;

  const probe = document.createElement("span");
  Object.assign(probe.style, {
    position: "absolute",
    left: ink.left,
    right: ink.right,
    bottom: ink.bottom,
    height: ink.height,
    transform: ink.transform,
    transformOrigin: ink.transformOrigin,
  });
  link.append(probe);
  const rule = probe.getBoundingClientRect();
  probe.remove();
  return (
    Math.abs(rule.left - link.getBoundingClientRect().left) <= 1 &&
    Math.abs(rule.right - text.right) <= 1
  );
}
