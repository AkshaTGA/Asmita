import { useEffect } from "react";

export default function ScrollAnimations() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const selector = [
      "main > section",
      "main > div > section",
      "main article",
      "main > div > div",
      "main [data-scroll-reveal]",
    ].join(",");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("scroll-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -25px 0px",
      },
    );

    const observed = new WeakSet();

    const scan = () => {
      document.querySelectorAll(selector).forEach((element) => {
        if (observed.has(element)) return;
        // The homepage runs its own reveal system.
        if (element.closest(".ax-home")) return;

        observed.add(element);
        element.classList.add("scroll-reveal");
        observer.observe(element);
      });
    };

    scan();

    const mutations = new MutationObserver(scan);
    mutations.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, []);

  return null;
}
