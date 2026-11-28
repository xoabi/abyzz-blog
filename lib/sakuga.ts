type Effect = "button" | "toast";
type Script = "core" | Effect;

const loads = new Map<Script, Promise<boolean>>();

function canAnimate(): boolean {
  return (
    typeof window !== "undefined" &&
    "customElements" in window &&
    !document.hidden &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function loadScript(name: Script): Promise<boolean> {
  const previous = loads.get(name);
  if (previous) return previous;

  const loading = new Promise<boolean>((resolve) => {
    const script = document.createElement("script");
    script.src = "/sakuga-vfx/" + name + ".js";
    script.async = true;
    script.addEventListener("load", () => resolve(true), { once: true });
    script.addEventListener("error", () => resolve(false), { once: true });
    document.head.appendChild(script);
  }).catch(() => false);
  loads.set(name, loading);
  return loading;
}

export async function prepareSakuga(effect: Effect): Promise<boolean> {
  if (!canAnimate()) return false;
  return (await loadScript("core")) && canAnimate() && loadScript(effect);
}

export function playSakuga(effect: Effect, play: () => void): void {
  if (!canAnimate()) return;
  function decorate() {
    try {
      play();
    } catch {
      // The native action is independent of canvas and custom elements.
    }
  }

  if (window.customElements.get("sakuga-" + effect)) {
    decorate();
    return;
  }
  void prepareSakuga(effect).then((ready) => {
    if (ready && canAnimate()) decorate();
  });
}
