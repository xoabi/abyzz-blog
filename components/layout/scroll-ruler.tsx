"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { usePathname } from "next/navigation";

const ticks = Array.from({ length: 11 }, (_, index) => index);
const initial = {
  maximum: 0,
  percent: 0,
  thumb: 40,
  offset: 0,
  heading: "",
  readoutTop: 0,
  readoutFits: false,
};

export function ScrollRuler() {
  const path = usePathname();
  const track = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ pointer: number; inset: number } | null>(null);
  const [position, setPosition] = useState(initial);
  const [engaged, setEngaged] = useState(false);
  const [interactive, setInteractive] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const rail = track.current;
    const display = readout.current;
    if (!rail || !display) return;
    const media = matchMedia("(hover: hover) and (pointer: fine)");
    const entryRoute = /^\/(notes|experiments)\//.test(path);
    let prose: Element | null = null;
    let headings: HTMLElement[] = [];
    const masthead = document.querySelector(".folio-head");
    const footer = document.querySelector(".folio-footer");
    let idle: ReturnType<typeof setTimeout>;
    let frame = 0;

    function measure() {
      frame = 0;
      if (entryRoute && !prose?.isConnected) {
        // A loading boundary can be present when the pathname first changes.
        prose = document.querySelector("[data-entry-prose]");
        headings = Array.from(
          prose?.querySelectorAll<HTMLElement>("h2,h3,h4,h5,h6") ?? []
        );
      }
      const root = document.documentElement;
      const viewport = root.clientHeight;
      const maximum = Math.max(0, root.scrollHeight - viewport);
      const fraction = maximum
        ? Math.min(1, Math.max(0, scrollY / maximum))
        : 0;
      const length = rail!.clientHeight;
      const thumb = Math.round(
        Math.min(length, Math.max(40, (length * viewport) / root.scrollHeight))
      );
      const mastheadEnd = masthead?.getBoundingClientRect().bottom ?? 0;
      const threshold = mastheadEnd + 36;
      let active = headings[0];
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > threshold) break;
        active = heading;
      }
      if (maximum && scrollY >= maximum - 2) active = headings.at(-1)!;
      const offset = Math.round(fraction * (length - thumb));
      const railTop = rail!.getBoundingClientRect().top;
      const readoutHeight = display!.offsetHeight;
      const footerStart = footer?.getBoundingClientRect().top ?? viewport;
      const readoutMin = Math.ceil(Math.max(0, mastheadEnd) + 4 - railTop);
      const readoutMax = Math.floor(
        Math.min(viewport, footerStart) - 4 - railTop - readoutHeight
      );
      const next = {
        maximum,
        thumb,
        percent: Math.round(fraction * 100),
        offset,
        heading: active?.textContent?.trim() ?? "",
        readoutTop: Math.max(
          readoutMin,
          Math.min(readoutMax, Math.round(offset + (thumb - readoutHeight) / 2))
        ),
        readoutFits: readoutMin <= readoutMax,
      };
      setPosition((current) =>
        current.maximum === next.maximum &&
        current.thumb === next.thumb &&
        current.percent === next.percent &&
        current.offset === next.offset &&
        current.heading === next.heading &&
        current.readoutTop === next.readoutTop &&
        current.readoutFits === next.readoutFits
          ? current
          : next
      );
    }

    function queue() {
      if (!frame) frame = requestAnimationFrame(measure);
    }

    function show() {
      setEngaged(true);
      clearTimeout(idle);
      idle = setTimeout(() => setEngaged(false), 1500);
      queue();
    }

    function updatePointer() {
      setInteractive(media.matches);
    }

    const observer = new ResizeObserver(queue);
    observer.observe(document.body);
    observer.observe(rail);
    observer.observe(display);
    media.addEventListener("change", updatePointer);
    window.addEventListener("resize", queue);
    window.addEventListener("scroll", show, { passive: true });
    frame = requestAnimationFrame(() => {
      updatePointer();
      show();
      measure();
    });
    return () => {
      clearTimeout(idle);
      cancelAnimationFrame(frame);
      observer.disconnect();
      media.removeEventListener("change", updatePointer);
      window.removeEventListener("resize", queue);
      window.removeEventListener("scroll", show);
    };
  }, [path]);

  function scroll(top: number) {
    window.scrollTo({ top, behavior: "instant" });
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || event.button !== 0 || drag.current)
      return;
    const rail = event.currentTarget;
    const y = event.clientY - rail.getBoundingClientRect().top;
    rail.focus({ preventScroll: true });
    if (y >= position.offset && y <= position.offset + position.thumb) {
      rail.setPointerCapture(event.pointerId);
      drag.current = { pointer: event.pointerId, inset: y - position.offset };
      setDragging(true);
    } else {
      const direction = y < position.offset ? -1 : 1;
      scroll(
        window.scrollY + direction * document.documentElement.clientHeight
      );
    }
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    const rail = event.currentTarget;
    const travel = rail.clientHeight - position.thumb;
    const top =
      event.clientY - rail.getBoundingClientRect().top - drag.current.inset;
    if (travel > 0) scroll((top / travel) * position.maximum);
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
  }

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    const page = document.documentElement.clientHeight;
    const targets: Record<string, number> = {
      ArrowDown: scrollY + 40,
      ArrowUp: scrollY - 40,
      PageDown: scrollY + page,
      PageUp: scrollY - page,
      Home: 0,
      End: position.maximum,
    };
    const target = targets[event.key];
    if (typeof target !== "number") return;
    event.preventDefault();
    scroll(target);
  }

  const accessible = Boolean(interactive && position.maximum);
  const value = position.percent + "%";

  return (
    <aside aria-label="Reading progress" aria-hidden={!accessible}>
      <div
        id="scroll-ruler"
        className="scroll-ruler"
        ref={track}
        data-scrollable={Boolean(position.maximum)}
        data-engaged={engaged}
        data-dragging={dragging}
        style={
          {
            "--ruler-offset": `${position.offset}px`,
            "--ruler-thumb-height": `${position.thumb}px`,
          } as CSSProperties
        }
        role={accessible ? "scrollbar" : undefined}
        tabIndex={accessible ? 0 : undefined}
        aria-hidden={accessible ? undefined : true}
        aria-label={accessible ? "Page scroll position" : undefined}
        aria-controls={accessible ? "folio-scroll-content" : undefined}
        aria-orientation={accessible ? "vertical" : undefined}
        aria-valuemin={accessible ? 0 : undefined}
        aria-valuemax={accessible ? 100 : undefined}
        aria-valuenow={accessible ? position.percent : undefined}
        aria-valuetext={
          accessible
            ? [value, position.heading].filter(Boolean).join(", ")
            : undefined
        }
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
        onKeyDown={keyDown}
      >
        <span className="scroll-ruler-ticks" aria-hidden="true">
          <span className="scroll-ruler-dots" />
          {ticks.map((tick) => (
            <i key={tick} />
          ))}
        </span>
        <span className="scroll-ruler-thumb" aria-hidden="true">
          <span className="scroll-ruler-marker scoop" />
        </span>
        <span
          ref={readout}
          className="scroll-ruler-readout"
          data-fits={position.readoutFits}
          style={{ top: position.readoutTop }}
          aria-hidden="true"
        >
          {value}
          {position.heading && <span>{position.heading}</span>}
        </span>
      </div>
    </aside>
  );
}
