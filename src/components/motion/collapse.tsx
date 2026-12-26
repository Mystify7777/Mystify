"use client";

import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { animate } from "framer-motion";
import { useMotionAllowed } from "./use-motion-allowed";

/**
 * A disclosure body that eases its height. Children stay mounted, and a closed
 * body is `hidden`, so it is out of the tab order as it was before.
 */
export function Collapse({
  id,
  open,
  className,
  children,
}: {
  id?: string;
  open: boolean;
  className?: string;
  children: ReactNode;
}) {
  const allowed = useMotionAllowed();
  const ref = useRef<HTMLDivElement>(null);
  const [rendered, setRendered] = useState(open);
  const previous = useRef(open);

  if (open && !rendered) setRendered(true);

  useEffect(() => {
    if (previous.current === open) return;
    previous.current = open;
    const element = ref.current;
    if (!element || !allowed) {
      setRendered(open);
      return;
    }
    element.style.overflow = "hidden";
    const full = element.scrollHeight;
    let cancelled = false;
    const reset = () => {
      element.style.height = "";
      element.style.overflow = "";
      element.style.opacity = "";
    };
    // Own these styles directly. Stopping a native animation can commit its
    // last frame after cleanup and leave the newly opened content clipped.
    const controls = animate(open ? 0 : 1, open ? 1 : 0, {
      duration: 0.24,
      ease: [0, 0, 0.2, 1],
      onUpdate: (progress) => {
        if (cancelled) return;
        element.style.height = `${full * progress}px`;
        element.style.opacity = String(progress);
      },
    });
    controls.then(() => {
      if (cancelled) return;
      reset();
      if (!open) setRendered(false);
    });
    return () => {
      cancelled = true;
      controls.stop();
      reset();
    };
  }, [open, allowed]);

  return (
    <div ref={ref} id={id} hidden={!open && !(rendered && allowed)}>
      <div className={className}>{children}</div>
    </div>
  );
}
