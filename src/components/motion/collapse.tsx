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
    const controls = animate(
      element,
      { height: open ? [0, full] : [full, 0], opacity: open ? [0, 1] : [1, 0] },
      { duration: 0.24, ease: [0, 0, 0.2, 1] },
    );
    let cancelled = false;
    controls.then(() => {
      if (cancelled) return;
      element.style.height = "";
      element.style.overflow = "";
      element.style.opacity = "";
      if (!open) setRendered(false);
    });
    return () => {
      cancelled = true;
      controls.stop();
      // A preference change can interrupt an opening panel mid-frame.
      // The next effect may skip animation entirely, so release the clip here.
      element.style.height = "";
      element.style.overflow = "";
      element.style.opacity = "";
    };
  }, [open, allowed]);

  return (
    <div ref={ref} id={id} hidden={!open && !(rendered && allowed)}>
      <div className={className}>{children}</div>
    </div>
  );
}
