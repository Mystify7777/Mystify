"use client";

import { useEffect } from "react";
import { startChromeReveal } from "@/components/shell/chrome-reveal";
import { useChromeAutoHides } from "@/components/shell/chrome-visibility";

/** Mounted once by the shell. Renders nothing; drives <html data-chrome>. */
export function ChromeController() {
  const autoHides = useChromeAutoHides();
  useEffect(() => (autoHides ? startChromeReveal() : undefined), [autoHides]);
  return null;
}
