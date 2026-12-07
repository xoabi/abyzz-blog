"use client";

import { useReducedMotion } from "@/lib/reduced-motion";
import { useEffect, useRef } from "react";
import { useReadingSettings } from "./reading-preferences";

const exclusions =
  "pre, code, input, textarea, select, [contenteditable]:not([contenteditable=false]), [data-no-trace]";
const idleTime = 600;
const nodeCount = 28;
const lineCount = 7;

type DataConnection = EventTarget & { saveData?: boolean };
type Point = { x: number; y: number };
type Node = Point & { vx: number; vy: number };

export function WorldlineTrace() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { cursor } = useReadingSettings();
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !cursor || reduced) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const media = matchMedia("(hover: hover) and (pointer: fine)");
    const connection = (
      navigator as Navigator & { connection?: DataConnection }
    ).connection;
    const style = getComputedStyle(document.documentElement);
    const orange = style.getPropertyValue("--accent");
    const red = style.getPropertyValue("--red-art");
    let lines: Node[][] = [];
    let pointer: Point | null = null;
    let frame = 0;
    let lastMove = 0;
    let lastFrame = 0;
    let visibility = 1;
    let excluded = false;
    let width = 0;
    let height = 0;

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
      pointer = null;
      lines = [];
      canvas!.dataset.active = "false";
      context!.clearRect(0, 0, width, height);
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      context!.setTransform(dpr, 0, 0, dpr, 0, 0);
      context!.globalCompositeOperation = "lighter";
      context!.lineCap = "round";
      context!.lineJoin = "round";
    }

    function draw(now: number) {
      const idle = now - lastMove;
      if (!pointer || idle >= idleTime) {
        stop();
        return;
      }
      const step = lastFrame ? Math.min(1.5, (now - lastFrame) / 16.67) : 1;
      lastFrame = now;
      visibility += ((excluded ? 0 : 1) - visibility) * 0.22 * step;
      const fade = visibility * Math.min(1, (idleTime - idle) / 300);
      const ctx = context!;
      ctx.clearRect(0, 0, width, height);
      lines.forEach((line, index) => {
        const twin = index === lineCount - 1;
        const stiffness = 0.28 + index * 0.029;
        const damping = Math.pow(0.56 + index * 0.021, step);
        let target = { x: pointer!.x, y: pointer!.y + (twin ? 2 : 0) };
        ctx.strokeStyle = twin ? red : orange;
        ctx.globalAlpha = (twin ? 0.25 : 0.12 + index * 0.026) * fade;
        ctx.lineWidth = twin ? 0.65 : 0.9;
        ctx.beginPath();
        line.forEach((node, i) => {
          node.vx =
            (node.vx + (target.x - node.x) * stiffness * step) * damping;
          node.vy =
            (node.vy + (target.y - node.y) * stiffness * step) * damping;
          node.x += node.vx * step;
          node.y += node.vy * step;
          if (i === 0) ctx.moveTo(node.x, node.y);
          else ctx.lineTo(node.x, node.y);
          target = node;
        });
        ctx.stroke();
      });
      if (excluded && visibility < 0.015) stop();
      else frame = requestAnimationFrame(draw);
    }

    function allowed() {
      return media.matches && !connection?.saveData && !document.hidden;
    }

    function move(event: PointerEvent) {
      if (event.pointerType === "touch" || !allowed()) return;
      excluded =
        event.target instanceof Element &&
        Boolean(event.target.closest(exclusions));
      if (excluded) return;
      const { clientX: x, clientY: y } = event;
      if (pointer?.x === x && pointer.y === y) return;
      if (width !== window.innerWidth || height !== window.innerHeight)
        resize();
      pointer = { x, y };
      lastMove = performance.now();
      if (frame) return;
      visibility = 1;
      lines = Array.from({ length: lineCount }, () =>
        Array.from({ length: nodeCount }, () => ({ x, y, vx: 0, vy: 0 }))
      );
      canvas!.dataset.active = "true";
      frame = requestAnimationFrame(draw);
    }

    function gate() {
      if (!allowed()) stop();
    }

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", stop, { passive: true });
    window.addEventListener("resize", stop, { passive: true });
    document.addEventListener("visibilitychange", gate);
    connection?.addEventListener("change", gate);
    media.addEventListener("change", gate);
    return () => {
      stop();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", stop);
      window.removeEventListener("resize", stop);
      document.removeEventListener("visibilitychange", gate);
      connection?.removeEventListener("change", gate);
      media.removeEventListener("change", gate);
    };
  }, [cursor, reduced]);

  return (
    <canvas
      className="worldline-trace"
      aria-hidden="true"
      data-active="false"
      ref={ref}
    />
  );
}
