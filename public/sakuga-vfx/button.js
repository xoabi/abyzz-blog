// Effect-only adaptation of the Sakuga button (MIT). The visible control stays native.
(() => {
  const fx = window.SakugaFX;
  if (!fx || customElements.get("sakuga-button")) return;

  class SakugaButton extends HTMLElement {
    impact(anchor) {
      if (!this.hasAttribute("effect-only")) return;
      const point = fx.locate(anchor, 0.89, 0.2);
      if (!point) return;
      const quiet = this.getAttribute("variant") === "secondary";

      fx.ticks(point, {
        n: quiet ? 2 : 3,
        angle: -0.9,
        length: quiet ? 10 : 15,
        duration: quiet ? 180 : 250,
      });
      if (!quiet) fx.ring(point, { radius: 9, duration: 240 });
    }
  }

  customElements.define("sakuga-button", SakugaButton);
})();