"use client";

import React, { useEffect, useRef } from "react";
import { useMotionAllowed } from "@/components/motion/use-motion-allowed";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { createStars, FIELDS, shootingDelay, starAt } from "./stardust-field";
import { useIdle } from "./use-idle";

/** How long without input before the dust brightens. */
export const STARDUST_IDLE_MS = 30 * 1000;
/** The furthest the nearest layer shifts with the mouse, in pixels. */
const PARALLAX = 12;
/** Seconds a shooting star takes to cross. */
const STREAK = 1.2;

/**
 * Stardust behind every mode. It is atmosphere, not data: it carries no text,
 * takes no input and is hidden from assistive technology. It stands still with
 * reduced motion and stops drawing in a hidden tab. See docs/motion.md.
 */
function Field({ mode }: { mode: ObservatoryMode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const moving = useMotionAllowed();
  const idle = useIdle(STARDUST_IDLE_MS, moving);
  const idleRef = useRef(idle);
  idleRef.current = idle;

  useEffect(() => {
    if (typeof CanvasRenderingContext2D === "undefined") return;
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let color = "";
    let stars = createStars(mode, false);
    let seconds = 0;
    let last: number | null = null;
    let frame = 0;
    let glow = 1;
    const pointer = { x: 0, y: 0 };
    const eased = { x: 0, y: 0 };
    let nextStreak = shootingDelay(true);
    let streak: { start: number; x: number; y: number; way: 1 | -1 } | null =
      null;

    const draw = () => {
      context.clearRect(0, 0, width, height);
      context.fillStyle = color;
      for (const star of stars) {
        const at = starAt(star, seconds, width, height);
        const x = at.x + eased.x * star.depth * PARALLAX;
        const y = at.y + eased.y * star.depth * PARALLAX;
        // A faint halo around each speck, so it reads as light, not noise.
        context.globalAlpha = Math.min(1, at.alpha * glow) * 0.18;
        context.beginPath();
        context.arc(x, y, star.radius * 3, 0, Math.PI * 2);
        context.fill();
        context.globalAlpha = Math.min(1, at.alpha * glow);
        context.beginPath();
        context.arc(x, y, star.radius, 0, Math.PI * 2);
        context.fill();
      }
      if (streak) {
        const progress = (seconds - streak.start) / STREAK;
        const x = streak.x + streak.way * progress * 220;
        const y = streak.y + progress * 90;
        const tail = context.createLinearGradient(
          x - streak.way * 90,
          y - 37,
          x,
          y,
        );
        tail.addColorStop(0, "transparent");
        tail.addColorStop(1, color);
        context.globalAlpha = Math.sin(Math.PI * Math.min(1, progress));
        context.strokeStyle = tail;
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(x - streak.way * 90, y - 37);
        context.lineTo(x, y);
        context.stroke();
      }
      context.globalAlpha = 1;
    };

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      color = getComputedStyle(canvas).color;
      stars = createStars(mode, width <= 640);
      draw();
    };

    const tick = (now: number) => {
      // Capped, so returning to the tab never makes the sky jump.
      const step = last === null ? 0 : Math.min((now - last) / 1000, 0.1);
      last = now;
      seconds += step;
      const ease = Math.min(1, step * 3);
      eased.x += (pointer.x - eased.x) * ease;
      eased.y += (pointer.y - eased.y) * ease;
      glow += ((idleRef.current ? 1.35 : 1) - glow) * Math.min(1, step);
      if (streak && seconds - streak.start > STREAK) streak = null;
      if (FIELDS[mode].shootingStars && seconds >= nextStreak) {
        // Kept to the upper corners, clear of the content in the middle.
        const fromLeft = Math.random() < 0.5;
        streak = {
          start: seconds,
          x: width * (fromLeft ? 0.02 : 0.98),
          y: height * (0.06 + Math.random() * 0.18),
          way: fromLeft ? 1 : -1,
        };
        nextStreak = seconds + shootingDelay(false);
      }
      draw();
      frame = requestAnimationFrame(tick);
    };

    const run = () => {
      cancelAnimationFrame(frame);
      last = null;
      if (moving && !document.hidden) frame = requestAnimationFrame(tick);
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer.x = event.clientX / window.innerWidth - 0.5;
      pointer.y = event.clientY / window.innerHeight - 0.5;
    };

    resize();
    run();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", run);
    if (moving)
      window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", run);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [mode, moving]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="stardust"
      data-mode={mode}
      data-idle={idle}
    />
  );
}

export function Stardust({ mode }: { mode: ObservatoryMode | null }) {
  return mode ? <Field mode={mode} /> : null;
}
