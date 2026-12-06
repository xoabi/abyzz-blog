export const overlayOpened = "abyzz:overlay-opened";
export type Overlay = "player" | "settings";

export function announceOverlay(overlay: Overlay) {
  document.dispatchEvent(
    new CustomEvent<Overlay>(overlayOpened, { detail: overlay })
  );
}
