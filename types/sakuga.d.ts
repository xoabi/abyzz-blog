import type { DetailedHTMLProps, HTMLAttributes } from "react";

export type SakugaFeedbackKind = "info" | "success" | "error";

export interface SakugaButtonElement extends HTMLElement {
  impact?(anchor: HTMLElement): void;
}

export interface SakugaToastElement extends HTMLElement {
  showAt?(anchor: HTMLElement, kind: SakugaFeedbackKind): void;
}

type EffectProps<Element extends HTMLElement> = DetailedHTMLProps<
  HTMLAttributes<Element>,
  Element
> & {
  "effect-only": string;
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "sakuga-button": EffectProps<SakugaButtonElement> & {
        variant?: "secondary";
      };
      "sakuga-toast": EffectProps<SakugaToastElement>;
    }
  }
}
