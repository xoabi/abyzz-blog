"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./reading.module.css";

export function EntryContents() {
  const [headings, setHeadings] = useState<
    { id: string; title: string; level: string }[]
  >([]);
  const [current, setCurrent] = useState("");
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    const prose = nav.current
      ?.closest("article")
      ?.querySelector("[data-entry-prose]");
    if (!prose) return;
    const elements = Array.from(
      prose.querySelectorAll<HTMLElement>("h2,h3,h4,h5,h6")
    );
    const ids = new Set<string>();
    const items = elements.map((heading, index) => {
      const title = heading.textContent?.trim() ?? "";
      const base =
        heading.id ||
        title
          .toLowerCase()
          .replace(/[^\p{L}\p{N}]+/gu, "-")
          .replace(/^-|-$/g, "") ||
        "section-" + (index + 1);
      let id = base;
      for (let suffix = 2; ids.has(id); suffix++) id = base + "-" + suffix;
      ids.add(id);
      heading.id = id;
      return { id, title, level: heading.tagName };
    });
    let frame = 0;
    function update() {
      frame = 0;
      const threshold =
        (document.querySelector(".folio-head")?.getBoundingClientRect()
          .bottom ?? 0) + 36;
      let active = elements[0];
      for (const heading of elements) {
        if (heading.getBoundingClientRect().top > threshold) break;
        active = heading;
      }
      if (
        scrollY > 0 &&
        scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      )
        active = elements.at(-1);
      setCurrent(active?.id ?? "");
    }
    const initial = requestAnimationFrame(() => {
      setHeadings(items);
      update();
    });
    function queue() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(initial);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);

  return (
    <nav
      ref={nav}
      hidden={!headings.length}
      aria-label="On this page"
      className={styles.contents}
      data-open={open}
    >
      <h2>On this page</h2>
      <button
        type="button"
        className="scoop"
        aria-expanded={open}
        aria-controls="entry-contents"
        onClick={() => setOpen((value) => !value)}
      >
        On this page <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      <ol id="entry-contents">
        {headings.map(({ id, title, level }) => (
          <li key={id} data-level={level}>
            <a
              href={"#" + encodeURIComponent(id)}
              aria-current={current === id ? "location" : undefined}
            >
              {title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
