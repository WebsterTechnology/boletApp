import { useEffect, useRef, type PointerEvent } from "react";
import styles from "../style/BetForm.module.css";

const pageBaselines = new WeakMap<HTMLElement, number>();

// The OS supplies the numeric keypad; use the visual viewport rather than
// the full layout viewport to fit the entry fields and scrollable fich above it.
export function useDraftKeyboard() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    const viewport = window.visualViewport;
    if (!root || !viewport) return;
    const page = root.closest<HTMLElement>("[data-draft-page]");
    let baseline = Math.max(window.innerHeight, document.documentElement.clientHeight, viewport.height, page ? pageBaselines.get(page) ?? 0 : 0);
    const clearPage = () => { if (page) delete page.dataset.draftPageKeyboardOpen; };
    let frame = 0;
    const measure = () => {
      const active = document.activeElement;
      const focused = active instanceof HTMLInputElement && root.contains(active) && active.inputMode === "numeric";
      if (!focused && viewport.height >= baseline - 100) baseline = Math.max(window.innerHeight, document.documentElement.clientHeight, viewport.height);
      const layoutHeight = Math.max(window.innerHeight, document.documentElement.clientHeight, baseline);
      const open = focused && viewport.scale === 1 && layoutHeight - viewport.height > 100;
      if (open) {
        root.dataset.draftKeyboardOpen = "true";
        root.style.setProperty("--draft-viewport-height", Math.floor(viewport.height) + "px");
        root.style.setProperty("--draft-viewport-top", Math.max(0, viewport.offsetTop) + "px");
        if (page) {
          pageBaselines.set(page, layoutHeight);
          page.dataset.draftPageKeyboardOpen = "true";
          page.style.setProperty("--draft-viewport-height", Math.floor(viewport.height) + "px");
          page.style.setProperty("--draft-viewport-top", Math.max(0, viewport.offsetTop) + "px");
        }
      } else {
        clearPage();
        if (page && !focused && viewport.height >= layoutHeight - 100) pageBaselines.delete(page);
        delete root.dataset.draftKeyboardOpen;
      }
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    root.addEventListener("focusin", schedule);
    root.addEventListener("focusout", schedule);
    viewport.addEventListener("resize", schedule);
    viewport.addEventListener("scroll", schedule);
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("focusin", schedule);
      root.removeEventListener("focusout", schedule);
      viewport.removeEventListener("resize", schedule);
      viewport.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      delete root.dataset.draftKeyboardOpen;
      clearPage();
    };
  }, []);
  return ref;
}

export function keepDraftInputFocus(event: PointerEvent<HTMLButtonElement>) {
  const active = document.activeElement;
  if (active instanceof HTMLInputElement && active.inputMode === "numeric" &&
      event.currentTarget.closest("[data-draft-form]")?.contains(active)) {
    event.preventDefault();
  }
}

export function DraftKeyboardClose() {
  return <button type="button" className={styles.keyboardClose} onClick={() => {
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
  }}>Fèmen klavye ⌄</button>;
}
