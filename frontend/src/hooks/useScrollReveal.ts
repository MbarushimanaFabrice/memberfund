import { useEffect } from "react";

/**
 * Fades blocks up as they are scrolled into view. The blocks are marked after mount, so the page is
 * fully visible without JavaScript, and nothing is hidden for people who ask for reduced motion.
 * Target the content inside a section, not the section, so menu links still land in the right place.
 */
export function useScrollReveal(selector: string) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const blocks = [...document.querySelectorAll<HTMLElement>(selector)].filter(
      (block) => block.getBoundingClientRect().top > window.innerHeight,
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.reveal = "shown";
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    for (const block of blocks) {
      block.dataset.reveal = "hidden";
      observer.observe(block);
    }
    return () => {
      observer.disconnect();
      for (const block of blocks) delete block.dataset.reveal;
    };
  }, [selector]);
}
