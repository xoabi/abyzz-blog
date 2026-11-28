// Adapted from Sakuga VFX, copyright (c) 2026 Justin Finkelman (MIT).
// Pinned upstream source and adaptation notes are in README.md.
(() => {
  if (window.SakugaFX) return;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const tau = Math.PI * 2;
  const clamp = (value) => Math.min(1, Math.max(0, value));
  const out = (t) => 1 - (1 - t) ** 3;
  const canAnimate = () => !motion.matches && !document.hidden;

  let canvas;
  let context;
  let pixelRatio = 1;
  let frame;
  let effects = [];

  function resize() {
    if (!canvas) return;
    pixelRatio = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * pixelRatio);
    canvas.height = Math.floor(window.innerHeight * pixelRatio);
  }

  function layer() {
    if (context) return true;
    if (!document.body) return false;

    const element = document.createElement("canvas");
    const drawing = element.getContext("2d");
    if (!drawing) return false;

    element.className = "sakuga-fx";
    element.setAttribute("aria-hidden", "true");
    Object.assign(element.style, {
      position: "fixed",
      inset: "0",
      width: "100%",
      height: "100%",
      pointerEvents: "none",
      zIndex: "25",
    });
    document.body.append(element);
    canvas = element;
    context = drawing;
    resize();
    return true;
  }

  function clear() {
    if (!context) return;
    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
  }

  function stop() {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
    effects = [];
    clear();
    if (canvas) canvas.hidden = true;
  }

  function draw(now) {
    frame = undefined;
    if (!canAnimate()) {
      stop();
      return;
    }

    clear();
    effects = effects.filter(({ started, duration }) => now - started < duration);
    if (!effects.length) {
      canvas.hidden = true;
      return;
    }

    context.setTransform(
      pixelRatio, 0, 0, pixelRatio,
      -window.scrollX * pixelRatio,
      -window.scrollY * pixelRatio
    );
    for (const { started, duration, paint } of effects) {
      context.save();
      paint(context, clamp((now - started) / duration));
      context.restore();
    }
    frame = window.requestAnimationFrame(draw);
  }

  function add(duration, paint) {
    if (!canAnimate() || !layer()) return;
    effects.push({ started: performance.now(), duration, paint });
    canvas.hidden = false;
    if (frame === undefined) frame = window.requestAnimationFrame(draw);
  }

  // Match the native theme at the start of each effect without reading styles per frame.
  function locate(anchor, horizontal, vertical) {
    if (!canAnimate() || !anchor?.isConnected) return;
    const { left, top, width, height } = anchor.getBoundingClientRect();
    if (!width || !height) return;

    const x = left + width * horizontal;
    const y = top + height * vertical;
    if (x < 0 || x > window.innerWidth || y < 0 || y > window.innerHeight) return;

    const theme = getComputedStyle(document.documentElement);
    const token = (name, fallback) => theme.getPropertyValue(name).trim() || fallback;
    const ink = token("--sk-ink", theme.color);
    const paper = token("--sk-card", theme.backgroundColor);
    return {
      x: x + window.scrollX,
      y: y + window.scrollY,
      color: {
        fill: token("--sk-fill", paper),
        shade: token("--sk-soft", paper),
        line: token("--sk-btn-line", ink),
        accent: token("--sk-acc", ink),
      },
    };
  }

  // Sakuga's small wedges move outward and recede.
  function ticks({ x, y, color }, { n, angle, length, duration, accent = true }) {
    add(duration, (g, k) => {
      const leading = out(clamp(k / 0.5));
      const trailing = clamp((k - 0.38) / 0.62) ** 3;
      g.fillStyle = accent ? color.accent : color.line;
      g.beginPath();
      for (let index = 0; index < n; index++) {
        const a = angle + (index - (n - 1) / 2) * 0.36;
        const tail = 3 + length * trailing;
        const tip = 3 + length * leading;
        if (tip - tail < 0.5) continue;
        const half = 0.06 + 0.8 / (tip + 4);
        g.moveTo(x + Math.cos(a) * tail, y + Math.sin(a) * tail);
        g.lineTo(x + Math.cos(a - half) * tip, y + Math.sin(a - half) * tip);
        g.lineTo(x + Math.cos(a + half) * tip, y + Math.sin(a + half) * tip);
        g.closePath();
      }
      g.fill();
    });
  }

  // A small two-tone shock ring, drawn away from the native control label.
  function ring({ x, y, color }, { radius, duration }) {
    add(duration, (g, k) => {
      const r = radius * (0.3 + out(k));
      g.globalAlpha = 1 - k;
      g.beginPath();
      g.ellipse(x, y, r, r * 0.56, 0, 0, tau);
      g.lineWidth = 1.7;
      g.strokeStyle = color.shade;
      g.stroke();
      g.lineWidth = 0.8;
      g.strokeStyle = color.fill;
      g.stroke();
    });
  }

  window.addEventListener("resize", resize, { passive: true });
  const updateMotion = () => {
    if (!canAnimate()) stop();
  };
  motion.addEventListener?.("change", updateMotion);
  document.addEventListener("visibilitychange", updateMotion);

  // One clock and front canvas serve all selected decorations.
  window.SakugaFX = { locate, ring, ticks };
})();