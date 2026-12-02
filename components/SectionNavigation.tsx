"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

type SectionChild = {
  id: string;
  label: string;
  content: ReactNode;
};

type Section = {
  id: string;
  label: string;
  // Sections with categories render their children instead of content.
  content?: ReactNode;
  children?: SectionChild[];
};

function SectionContent({ section }: { section: Section }) {
  const [selected, setSelected] = useState(section.children?.[0]?.id);
  const children = section.children;
  if (!children?.length) return section.content;

  const current = children.find((child) => child.id === selected) ?? children[0];

  return (
    <>
      <div
        role="tablist"
        aria-label={`${section.label} categories`}
        className="mb-6 flex flex-wrap gap-1 border-b border-[var(--border)]"
      >
        {children.map((child, index) => (
          <button
            key={child.id}
            type="button"
            role="tab"
            id={`tab-${section.id}-${child.id}`}
            aria-selected={child.id === current.id}
            aria-controls={`panel-${section.id}-${child.id}`}
            tabIndex={child.id === current.id ? 0 : -1}
            onClick={() => setSelected(child.id)}
            onKeyDown={(event) => {
              let next: number;
              switch (event.key) {
                case "ArrowRight":
                  next = (index + 1) % children.length;
                  break;
                case "ArrowLeft":
                  next = (index - 1 + children.length) % children.length;
                  break;
                case "Home":
                  next = 0;
                  break;
                case "End":
                  next = children.length - 1;
                  break;
                default:
                  return;
              }
              event.preventDefault();
              setSelected(children[next].id);
              document.getElementById(`tab-${section.id}-${children[next].id}`)?.focus();
            }}
            className={`min-h-11 border-b-2 px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
              child.id === current.id
                ? "border-current font-semibold text-[var(--foreground)]"
                : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {child.label}
          </button>
        ))}
      </div>
      {children.map((child) => (
        <div
          key={child.id}
          role="tabpanel"
          id={`panel-${section.id}-${child.id}`}
          aria-labelledby={`tab-${section.id}-${child.id}`}
          tabIndex={0}
          hidden={child.id !== current.id}
        >
          {child.content}
        </div>
      ))}
    </>
  );
}

export function SectionNavigation({ sections }: { sections: Section[] }) {
  const [active, setActive] = useState(sections.at(0)?.id);
  const [revealed, setRevealed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const railPressed = useRef(false);

  const reveal = useCallback(() => {
    setRevealed(true);
    clearTimeout(hideTimer.current);
    if (!railPressed.current) {
      hideTimer.current = window.setTimeout(() => setRevealed(false), 2000);
    }
  }, []);

  const releaseRail = () => {
    railPressed.current = false;
    reveal();
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const elements = Array.from(container.querySelectorAll<HTMLElement>(":scope > section"));
    const desktopRail = window.matchMedia("(hover: hover) and (pointer: fine)");
    let frame = 0;

    const updateActive = () => {
      frame = 0;
      let current = elements.at(0)?.id;
      for (const element of elements) {
        if (element.getBoundingClientRect().top > window.innerHeight / 3) break;
        current = element.id;
      }
      setActive(current);
    };

    const scheduleUpdate = () => {
      if (!frame) frame = requestAnimationFrame(updateActive);
    };
    const onScroll = () => {
      if (!desktopRail.matches) reveal();
      scheduleUpdate();
    };

    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(container);
    for (const element of elements) observer.observe(element);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    scheduleUpdate();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", scheduleUpdate);
      cancelAnimationFrame(frame);
      clearTimeout(hideTimer.current);
    };
  }, [reveal]);

  return (
    <div ref={containerRef} className="mt-16 space-y-24 sm:space-y-32">
      <nav
        aria-label="Sections"
        data-revealed={revealed}
        className="section-rail fixed left-1 top-1/2 z-20 w-[5.5rem] -translate-y-1/2 xl:left-6 xl:w-40"
        onPointerDown={() => {
          railPressed.current = true;
          reveal();
        }}
        onPointerUp={releaseRail}
        onPointerCancel={releaseRail}
        onPointerLeave={releaseRail}
        onFocusCapture={reveal}
        onBlurCapture={reveal}
      >
        {sections.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            aria-current={active === section.id ? "location" : undefined}
            className="section-link relative flex min-h-11 items-center pl-2 pr-1 text-xs text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
          >
            <span aria-hidden="true" className="section-marker absolute left-0 h-1 w-1 rounded-full bg-current" />
            <span className="section-label">{section.label}</span>
          </a>
        ))}
      </nav>

      {sections.map((section) => (
        <section
          key={section.id}
          id={section.id}
          aria-labelledby={`heading-${section.id}`}
          tabIndex={-1}
          className="scroll-mt-8 last:min-h-[calc(100svh-2rem)] focus:outline-none"
        >
          <h2 id={`heading-${section.id}`} className="mb-6 text-2xl font-semibold tracking-tight">
            {section.label}
          </h2>
          <SectionContent section={section} />
        </section>
      ))}
    </div>
  );
}
