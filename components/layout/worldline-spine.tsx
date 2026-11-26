"use client";

import { createFrameQueue } from "@/lib/gsap-frame";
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

    const desktop = window.matchMedia("(min-width: 768px)");
    const header = document.querySelector<HTMLElement>(".site-header");
    let stops: Stop[] = [];
    let displayedStops: Stop[] = [];
    let offsets: number[] = [];
    let index = 0;
    let active = "";
    let readingLine = 0;
    let pageEnd = 0;
    let contentEnd = 0;
    let lastRatio = -1;
    let needsMeasure = true;

    const { schedule, cancel } = createFrameQueue(() => {
      if (!stops.length || !desktop.matches) return;
      const scrollY = window.scrollY;
      if (needsMeasure) {
        readingLine = (header?.getBoundingClientRect().height ?? 0) + 40;
        pageEnd = document.documentElement.scrollHeight - window.innerHeight;
        contentEnd = content.getBoundingClientRect().bottom + scrollY;
        offsets = stops.map(
          ({ element }) => element.getBoundingClientRect().top + scrollY
        );
        needsMeasure = false;
      }
      const line =
        scrollY +
        (scrollY >= pageEnd - 1 && pageEnd > 0
          ? window.innerHeight
          : readingLine);
      while (index + 1 < offsets.length && offsets[index + 1]! <= line) index++;
      while (index > 0 && offsets[index]! > line) index--;
      const current = stops[index]!;
      const start = offsets[index]!;
      const end = offsets[index + 1] ?? contentEnd;
      const ratio = Math.min(
        1,
        Math.max(0, (line - start) / Math.max(1, end - start))
      );
      if (ratio !== lastRatio) {
        lastRatio = ratio;
        rail.style.setProperty("--segment", String(ratio));
      }
      if (displayedStops !== stops || active !== current.id) {
        displayedStops = stops;
        active = current.id;
        setState({ stops, active });
      }
    });
    const invalidate = () => {
      needsMeasure = true;
      schedule();
    };
    const intersection = new IntersectionObserver(invalidate);
    const measure = new ResizeObserver(invalidate);
    const refresh = () => {
      const main =
        content.querySelector<HTMLElement>(
          ".worldline-page[data-phase='enter'] main"
        ) ?? content.querySelector("main");
      const next = main ? readStops(main) : [];
      if (
        next.length === stops.length &&
        next.every(
          (stop, i) =>
            stop.element === stops[i]?.element && stop.label === stops[i]?.label
        )
      )
        return;

      intersection.disconnect();
      stops = next;
      index = 0;
      if (!stops.length) setState({ stops, active: "" });
      for (const stop of stops) intersection.observe(stop.element);
      invalidate();
    };
    const mutations = new MutationObserver(refresh);
    mutations.observe(content, { childList: true, subtree: true });
    measure.observe(document.body);
    measure.observe(content);
    if (header) measure.observe(header);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", invalidate);
    refresh();

    return () => {
      cancel();
      measure.disconnect();
      mutations.disconnect();
      intersection.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", invalidate);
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
