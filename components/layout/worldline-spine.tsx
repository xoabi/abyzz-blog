"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Stop = { id: string; label: string; element: HTMLElement };

function readStops(main: HTMLElement): Stop[] {
  const sections = [
    ...main.querySelectorAll<HTMLElement>(
      "[data-spine][id], .prose-content :is(h2,h3,h4,h5,h6)"
    ),
  ];
  const heading = main.querySelector<HTMLElement>("h1");
  if (sections.length === 0 && heading) sections.push(heading);
  const ids = new Set<string>();

  return sections.flatMap((element) => {
    const label = element.dataset.spine || element.textContent?.trim();
    if (!label) return [];
    if (!element.id) {
      const base =
        label
          .toLowerCase()
          .replace(/[^\p{L}\p{N}]+/gu, "-")
          .replace(/^-|-$/g, "") || "section";
      let id = base;
      for (let suffix = 2; document.getElementById(id); suffix++)
        id = base + "-" + suffix;
      element.id = id;
    }
    if (ids.has(element.id)) return [];
    ids.add(element.id);
    return [{ id: element.id, label, element }];
  });
}

export function WorldlineSpine() {
  const pathname = usePathname();
  const [state, setState] = useState<{ stops: Stop[]; active: string }>({
    stops: [],
    active: "",
  });
  const track = useRef<HTMLElement>(null);

  useEffect(() => {
    const rail = track.current;
    const content = document.getElementById("page-content");
    if (!rail || !content) return;

    let stops: Stop[] = [];
    let index = 0;
    let frame = 0;
    let readingLine = 0;
    let pageEnd = 0;

    const update = () => {
      frame = 0;
      if (!stops.length) return;
      const line =
        window.scrollY >= pageEnd - 1 && pageEnd > 0
          ? window.innerHeight
          : readingLine;
      const top = (stop: Stop) => stop.element.getBoundingClientRect().top;
      while (index + 1 < stops.length && top(stops[index + 1]!) <= line)
        index++;
      while (index > 0 && top(stops[index]!) > line) index--;
      const current = stops[index]!;
      const start = top(current);
      const next = stops[index + 1];
      const end = next ? top(next) : content.getBoundingClientRect().bottom;
      const ratio = Math.min(
        1,
        Math.max(0, (line - start) / Math.max(1, end - start))
      );
      rail.style.setProperty("--segment", String(ratio));
      setState((previous) =>
        previous.stops === stops && previous.active === current.id
          ? previous
          : { stops, active: current.id }
      );
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resize = () => {
      const headerHeight =
        document.querySelector(".site-header")?.getBoundingClientRect()
          .height ?? 0;
      readingLine = headerHeight + 40;
      pageEnd = document.documentElement.scrollHeight - window.innerHeight;
      schedule();
    };
    const intersection = new IntersectionObserver(schedule);
    const measure = new ResizeObserver(resize);
    const refresh = () => {
      intersection.disconnect();
      const main = content.querySelector("main");
      stops = main ? readStops(main) : [];
      index = 0;
      if (!stops.length) setState({ stops, active: "" });
      for (const stop of stops) intersection.observe(stop.element);
      resize();
    };
    const mutations = new MutationObserver(refresh);
    mutations.observe(content, { childList: true, subtree: true });
    measure.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", resize);
    refresh();

    return () => {
      cancelAnimationFrame(frame);
      measure.disconnect();
      mutations.disconnect();
      intersection.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resize);
    };
  }, [pathname]);

  return (
    <nav
      ref={track}
      aria-label="On this page"
      className="worldline-spine"
      hidden={!state.stops.length}
    >
      <ol>
        {state.stops.map(({ id, label }) => (
          <li key={id}>
            <a
              href={"#" + encodeURIComponent(id)}
              aria-label={label}
              aria-current={state.active === id ? "location" : undefined}
            >
              <span className="spine-label">{label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
