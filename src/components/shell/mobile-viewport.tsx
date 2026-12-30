import { useEffect, useState } from "react";
import { Maximize, Minimize } from "lucide-react";
import {
  canOfferFullscreen,
  enterFullscreen,
} from "@/features/observatory-boot/fullscreen";

// A mobile browser needs live activation. Never recapture after a refusal or exit.
export function useMobileViewport() {
  useEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    const mobile = window.matchMedia?.("(max-width: 1023px)");
    function first(event: MouseEvent) {
      if (!mobile?.matches || !event.isTrusted) return;
      document.removeEventListener("click", first, true);
      if (
        event.target instanceof Element &&
        event.target.closest(
          "[data-fullscreen-toggle],a,input,textarea,select,[contenteditable]",
        )
      )
        return;
      if (canOfferFullscreen()) enterFullscreen();
    }
    document.addEventListener("click", first, true);
    let raf = 0;
    function measure() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const focused = document.activeElement;
        const typing =
          mobile?.matches &&
          focused instanceof HTMLElement &&
          focused.matches("input,textarea") &&
          focused.closest("[data-window]");
        root.toggleAttribute("data-mobile-typing", !!typing);
        if (typing && viewport && viewport.scale === 1) {
          root.style.setProperty("--visual-height", viewport.height + "px");
          root.style.setProperty("--visual-top", viewport.offsetTop + "px");
        } else {
          root.style.removeProperty("--visual-height");
          root.style.removeProperty("--visual-top");
        }
      });
    }
    function reveal() {
      measure();
      if (mobile?.matches)
        requestAnimationFrame(() => {
          const field = document.activeElement;
          if (
            field instanceof HTMLElement &&
            field.matches("input,textarea") &&
            field.closest("[data-window]")
          )
            field.scrollIntoView?.({ block: "nearest" });
        });
    }
    document.addEventListener("focusin", reveal);
    document.addEventListener("focusout", measure);
    viewport?.addEventListener("resize", reveal);
    viewport?.addEventListener("scroll", measure);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("click", first, true);
      document.removeEventListener("focusin", reveal);
      document.removeEventListener("focusout", measure);
      viewport?.removeEventListener("resize", reveal);
      viewport?.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      root.removeAttribute("data-mobile-typing");
      root.style.removeProperty("--visual-height");
      root.style.removeProperty("--visual-top");
    };
  }, []);
}
export function FullscreenToggle() {
  const [state, setState] = useState<"on" | "off" | null>(null);
  useEffect(() => {
    const sync = () =>
      setState(
        document.fullscreenElement ? "on" : canOfferFullscreen() ? "off" : null,
      );
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  if (!state) return null;
  const Icon = state === "on" ? Minimize : Maximize;
  return (
    <button
      type="button"
      data-fullscreen-toggle=""
      aria-label={state === "on" ? "Exit full screen" : "Enter full screen"}
      className="grid size-11 shrink-0 place-items-center rounded-xl text-observatory-muted hover:bg-white/10"
      onClick={() => {
        if (document.fullscreenElement)
          void document.exitFullscreen().catch(() => {});
        else enterFullscreen();
      }}
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  );
}
