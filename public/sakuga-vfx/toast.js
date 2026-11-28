// Effect-only adaptation of the Sakuga toast (MIT). The live region owns the message.
(() => {
  const fx = window.SakugaFX;
  if (!fx || customElements.get("sakuga-toast")) return;

  class SakugaToast extends HTMLElement {
    showAt(anchor, kind) {
      if (!this.hasAttribute("effect-only")) return;
      const point = fx.locate(anchor, 0.93, 0.35);
      if (!point) return;

      if (kind === "error") {
        fx.ticks(point, {
          n: 2,
          angle: Math.PI,
          length: 9,
          duration: 200,
          accent: false,
        });
        return;
      }
      fx.ring(point, { radius: kind === "success" ? 10 : 7, duration: 200 });
    }
  }

  customElements.define("sakuga-toast", SakugaToast);
})();