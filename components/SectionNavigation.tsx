"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BoundaryGesture, type BoundaryFeedback, type Direction } from "./boundary-gesture";

type Section = { id: string; label: string; content: ReactNode };
type NavigationMode = "initial" | "index" | "boundary" | "history";
type SectionVisit = { key: string; id: string; top: number };
type PageView = {
  index: number;
  position: number | "end";
  direction: Direction | 0;
  revision: number;
  mode: NavigationMode;
};

const WIDE_QUERY = "(min-width: 64rem)";

export function SectionNavigation({
  sections,
  introduction,
}: {
  sections: Section[];
  introduction: ReactNode;
}) {
  // Desktop (>= lg) pages between sections with the boundary bar and index;
  // narrow screens are one long document. Server renders desktop, then the
  // live query takes over on mount and on every breakpoint change.
  const [isWide, setIsWide] = useState(true);
  const wideRef = useRef(true);
  useLayoutEffect(() => {
    const query = matchMedia(WIDE_QUERY);
    const sync = () => {
      if (query.matches === wideRef.current) return;
      if (query.matches) {
        // Entering desktop: hand the section being read to the pager.
        const index = visibleSectionIndex(sections);
        window.history.replaceState(
          window.history.state, "", `#${sections[index].id}`,
        );
      }
      wideRef.current = query.matches;
      setIsWide(query.matches);
    };
    query.addEventListener("change", sync);
    sync();
    return () => query.removeEventListener("change", sync);
  }, [sections]);
  return isWide
    ? <PagedSections sections={sections} introduction={introduction} />
    : <LongScroll sections={sections} introduction={introduction} />;
}

function visibleSectionIndex(sections: Section[]): number {
  let index = 0;
  sections.forEach((section, i) => {
    const heading = document.getElementById(`heading-${section.id}`);
    if (heading && heading.getBoundingClientRect().top <= 96) index = i;
  });
  return index;
}

function LongScroll({
  sections,
  introduction,
}: {
  sections: Section[];
  introduction: ReactNode;
}) {
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (sections.some((section) => section.id === id)) {
      document.getElementById(id)?.scrollIntoView();
    }
  }, [sections]);
  return (
    <main className="mx-auto w-full max-w-3xl px-6 pb-24 pt-16">
      {introduction}
      {sections.map((section) => (
        <section key={section.id} id={section.id} className="mt-16 scroll-mt-8">
          <h2 id={`heading-${section.id}`} className="mb-6 text-2xl font-semibold tracking-tight">
            {section.label}
          </h2>
          {section.content}
        </section>
      ))}
    </main>
  );
}

function PagedSections({
  sections,
  introduction,
}: {
  sections: Section[];
  introduction: ReactNode;
}) {
  const [view, setView] = useState<PageView>({
    index: 0, position: 0, direction: 0, revision: 0, mode: "initial",
  });
  const [revealed, setRevealed] = useState(false);
  const [cue, setCue] = useState<BoundaryFeedback | null>(null);
  const [gesture] = useState(() => new BoundaryGesture());
  const [visits] = useState(() => new Map<string, SectionVisit>());
  const currentVisit = useRef<SectionVisit | null>(null);
  const viewportRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  const lastInputSource = useRef<"wheel" | "touch">("wheel");
  const pendingRef = useRef(false);
  const initializedRef = useRef(false);
  const heldRef = useRef(false);
  const hideTimer = useRef<number | undefined>(undefined);
  const historyTimer = useRef<number | undefined>(undefined);

  const reveal = useCallback(() => {
    setRevealed(true);
    clearTimeout(hideTimer.current);
    if (!heldRef.current) {
      hideTimer.current = window.setTimeout(() => setRevealed(false), 2000);
    }
  }, []);

  const holdControls = useCallback((held: boolean) => {
    heldRef.current = held;
    reveal();
  }, [reveal]);

  const releaseControls = () => {
    if (heldRef.current) holdControls(false);
  };

  const rememberPosition = useCallback(() => {
    if (viewportRef.current && currentVisit.current && !pendingRef.current) {
      currentVisit.current.top = viewportRef.current.scrollTop;
    }
  }, []);

  const saveVisit = useCallback(() => {
    clearTimeout(historyTimer.current);
    rememberPosition();
    const visit = currentVisit.current;
    const recorded = window.history.state?.portfolioVisit as SectionVisit | undefined;
    if (!visit || recorded?.key !== visit.key) return;
    if (recorded.id === visit.id && recorded.top === visit.top) return;
    window.history.replaceState(
      { ...window.history.state, portfolioVisit: visit }, "", `#${visit.id}`,
    );
  }, [rememberPosition]);

  const navigate = useCallback((
    index: number,
    mode: NavigationMode,
    position: number | "end" = 0,
  ) => {
    const previous = activeRef.current;
    clearTimeout(historyTimer.current);
    pendingRef.current = false;
    if (mode !== "history" && mode !== "initial") saveVisit();
    pendingRef.current = true;
    activeRef.current = index;
    setCue(null);
    contentRef.current?.style.setProperty("--boundary-pull", "0px");
    if (mode !== "initial") {
      gesture.suppress(performance.now(), lastInputSource.current);
      reveal();
    }
    const recorded = window.history.state?.portfolioVisit as SectionVisit | undefined;
    const visit = {
      key: mode === "index" || (mode !== "boundary" && recorded?.id !== sections[index].id)
        ? crypto.randomUUID() : recorded?.key ?? crypto.randomUUID(),
      id: sections[index].id,
      top: position === "end" ? 0 : position,
    };
    currentVisit.current = visit;
    visits.set(visit.key, visit);
    const state = { ...window.history.state, portfolioVisit: visit };
    if (mode === "index") {
      window.history.pushState(state, "", `#${visit.id}`);
    } else {
      window.history.replaceState(state, "", `#${visit.id}`);
    }
    setView((current) => ({
      index, position,
      direction: mode === "initial" ? 0 : index >= previous ? 1 : -1,
      revision: current.revision + 1,
      mode,
    }));
  }, [gesture, reveal, saveVisit, sections, visits]);

  useLayoutEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const index = Math.max(0, sections.findIndex((section) => `#${section.id}` === location.hash));
    const visit = window.history.state?.portfolioVisit;
    navigate(index, "initial", visit?.id === sections[index].id ? visit.top : 0);
  }, [navigate, sections]);

  useLayoutEffect(() => {
    if (view.index !== activeRef.current) return;
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;
    viewport.scrollTo({
      top: view.position === "end" ? viewport.scrollHeight - viewport.clientHeight : view.position,
      behavior: "instant",
    });
    pendingRef.current = false;
    saveVisit();
    if (view.mode !== "initial") viewport.focus({ preventScroll: true });
    if (!view.direction || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = content.animate(
      [
        { transform: `translateY(${view.direction * 48}px)`, opacity: 0.65 },
        { transform: "translateY(0)", opacity: 1 },
      ],
      { duration: view.mode === "boundary" ? 400 : 220, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" },
    );
    return () => animation.cancel();
  }, [saveVisit, view]);

  useEffect(() => {
    const restoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    const onLocation = (event: Event) => {
      clearTimeout(historyTimer.current);
      rememberPosition();
      const index = Math.max(0, sections.findIndex((section) => `#${section.id}` === location.hash));
      if (event.type === "hashchange" && index === activeRef.current) return;
      const visit = window.history.state?.portfolioVisit as SectionVisit | undefined;
      const top = visit?.id === sections[index].id
        ? visits.get(visit.key)?.top ?? visit.top : 0;
      navigate(index, "history", top);
    };
    window.addEventListener("popstate", onLocation);
    window.addEventListener("hashchange", onLocation);
    window.addEventListener("pagehide", saveVisit);
    return () => {
      window.history.scrollRestoration = restoration;
      window.removeEventListener("popstate", onLocation);
      window.removeEventListener("hashchange", onLocation);
      window.removeEventListener("pagehide", saveVisit);
    };
  }, [navigate, rememberPosition, saveVisit, sections, visits]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    let touch: { id: number; x: number; y: number } | null = null;
    let touchTarget: EventTarget | null = null;
    let resumeFrame = 0;
    let pull = 0;
    let raf = 0;

    const detachTouch = () => {
      touchTarget?.removeEventListener("touchmove", onTouchMove as EventListener);
      touchTarget?.removeEventListener("touchend", onTouchEnd);
      touchTarget?.removeEventListener("touchcancel", onTouchEnd);
      touchTarget = null;
    };

    const renderCue = (next: BoundaryFeedback | null) => {
      setCue((current) => (
        current === null || next === null
          ? next
          : current.direction === next.direction
            && current.progress === next.progress ? current : next
      ));
      // Pull the page against the push: downward content moves up.
      const signed = next && !matchMedia("(prefers-reduced-motion: reduce)").matches
        ? -next.direction * next.pull : 0;
      if (signed === pull) return;
      pull = signed;
      contentRef.current?.style.setProperty("--boundary-pull", `${pull}px`);
    };

    // Decay an abandoned push back to zero while nothing else moves it.
    const tick = () => {
      raf = 0;
      const next = gesture.tick(performance.now());
      renderCue(next);
      if (next) scheduleTick();
    };
    const scheduleTick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      reveal();
      rememberPosition();
      clearTimeout(historyTimer.current);
      historyTimer.current = window.setTimeout(saveVisit, 180);
    };

    const applyInput = (delta: number, source: "wheel" | "touch") => {
      lastInputSource.current = source;
      reveal();
      if (pendingRef.current) return true;
      const index = activeRef.current;
      const maximum = viewport.scrollHeight - viewport.clientHeight;
      let edge: Direction | null = null;
      if (delta < 0 && viewport.scrollTop <= 1 && index > 0) edge = -1;
      if (delta > 0 && viewport.scrollTop >= maximum - 1 && index < sections.length - 1) edge = 1;
      const now = performance.now();
      // Landing is a hard stop: the page comes to rest at zero velocity.
      // The crossing gesture's residual stream is dropped while it keeps
      // arriving; scrolling resumes at the next deliberate gesture (after
      // a quiet gap, or on the next touchstart).
      if (gesture.isSuppressed(source, now)) return true;
      if (edge === null) {
        renderCue(null);
        gesture.cancelPush();
        return false;
      }
      const feedback = gesture.feed(delta, edge, now, source);
      if (!feedback) return true;
      scheduleTick();
      if (feedback.commit) {
        // Cancel the native pan before the touched content is replaced.
        if (source === "touch") viewport.style.overflowY = "hidden";
        navigate(index + feedback.direction, "boundary", feedback.direction === 1 ? 0 : "end");
      } else {
        renderCue(feedback);
      }
      return true;
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (event.target instanceof Element) {
        if (event.target.closest("input, textarea, select, [contenteditable=true]")) return;
        const control = event.target.closest<HTMLElement>("[data-page-control]");
        if (control && control.scrollHeight > control.clientHeight) return;
      }
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1);
      if (!delta) return;
      event.preventDefault();
      if (!applyInput(delta, "wheel")) viewport.scrollBy({ top: delta, behavior: "instant" });
    };

    const onTouchStart = (event: TouchEvent) => {
      detachTouch();
      cancelAnimationFrame(resumeFrame);
      resumeFrame = 0;
      viewport.style.overflowY = "";
      if (event.touches.length !== 1) {
        onTouchEnd(event);
        return;
      }
      const point = event.touches[0];
      touch = { id: point.identifier, x: point.clientX, y: point.clientY };
      gesture.beginTouch(performance.now());
      renderCue(null);
      // Touch events keep their original target even after that page is removed.
      touchTarget = event.target;
      touchTarget?.addEventListener("touchmove", onTouchMove as EventListener, { passive: false });
      touchTarget?.addEventListener("touchend", onTouchEnd, { passive: false });
      touchTarget?.addEventListener("touchcancel", onTouchEnd, { passive: false });
    };
    const onTouchMove = (event: TouchEvent) => {
      if (!touch) return;
      if (event.touches.length !== 1) {
        onTouchEnd(event);
        return;
      }
      const point = event.touches[0];
      if (point.identifier !== touch.id) return;
      const delta = touch.y - point.clientY;
      const horizontal = Math.abs(touch.x - point.clientX) > Math.abs(delta);
      touch.x = point.clientX;
      touch.y = point.clientY;
      if (horizontal || !delta) return;
      if (applyInput(delta, "touch") && event.cancelable) event.preventDefault();
    };
    const onTouchEnd = (event: Event) => {
      const cancelledPan = viewport.style.overflowY === "hidden";
      if (cancelledPan && event.cancelable) event.preventDefault();
      detachTouch();
      touch = null;
      gesture.releaseTouch();
      scheduleTick();
      if (cancelledPan) {
        // Keep the old native pan cancelled through the browser's release frame.
        resumeFrame = requestAnimationFrame(() => {
          resumeFrame = requestAnimationFrame(() => {
            resumeFrame = 0;
            viewport.style.overflowY = "";
          });
        });
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof Element && event.target.closest("input, textarea, select, button, a, [contenteditable=true]")) return;
      let delta: number;
      switch (event.key) {
        case "ArrowDown": delta = 40; break;
        case "ArrowUp": delta = -40; break;
        case "PageDown": delta = viewport.clientHeight * 0.9; break;
        case "PageUp": delta = -viewport.clientHeight * 0.9; break;
        case " ": delta = viewport.clientHeight * (event.shiftKey ? -0.9 : 0.9); break;
        case "Home":
        case "End":
          event.preventDefault();
          renderCue(null);
          reveal();
          viewport.scrollTo({ top: event.key === "Home" ? 0 : viewport.scrollHeight, behavior: "instant" });
          return;
        default: return;
      }
      event.preventDefault();
      if (!applyInput(delta, "wheel")) viewport.scrollBy({ top: delta, behavior: "instant" });
    };
    // Navigation focuses the viewport from script, which browsers may mark
    // :focus-visible even after wheel or touch paging. Record the last input
    // kind so the CSS ring only draws for keyboard users.
    const markInput = (event: Event) => {
      viewport.dataset.input = event.type === "keydown" ? "keyboard" : "pointer";
    };
    const modalityEvents = ["keydown", "pointerdown", "wheel", "touchstart"] as const;
    for (const type of modalityEvents) window.addEventListener(type, markInput, { capture: true, passive: true });

    viewport.addEventListener("scroll", onScroll, { passive: true });
    viewport.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      viewport.removeEventListener("scroll", onScroll);
      viewport.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      for (const type of modalityEvents) window.removeEventListener(type, markInput, { capture: true });
      detachTouch();
      viewport.style.overflowY = "";
      cancelAnimationFrame(resumeFrame);
      cancelAnimationFrame(raf);
      renderCue(null);
      clearTimeout(hideTimer.current);
      clearTimeout(historyTimer.current);
    };
  }, [gesture, navigate, rememberPosition, reveal, saveVisit, sections]);

  const current = sections[view.index];
  const adjacent = cue && sections[view.index + cue.direction];

  return (
    <div className="section-pager">
      <main
        ref={viewportRef}
        id="section-viewport"
        tabIndex={0}
        aria-labelledby={`heading-${current.id}`}
        className="section-viewport"
      >
        <div ref={contentRef} className="section-page mx-auto min-h-full w-full max-w-3xl px-6 pb-24 pt-16 xl:pt-20" data-page={current.id}>
          {view.index === 0 && introduction}
          <section id={`page-${current.id}`} className={view.index === 0 ? "mt-16" : ""}>
            <h2 id={`heading-${current.id}`} className="mb-6 text-2xl font-semibold tracking-tight">
              {current.label}
            </h2>
            {current.content}
          </section>
        </div>
      </main>

      <nav
        aria-label="Sections"
        data-page-control
        data-revealed={revealed}
        className="section-rail fixed left-3 top-1/2 z-20 w-44 -translate-y-1/2 sm:left-6"
        onPointerDown={() => holdControls(true)}
        onPointerUp={releaseControls}
        onPointerCancel={releaseControls}
        onPointerLeave={releaseControls}
        onFocusCapture={reveal}
        onBlurCapture={reveal}
      >
        {sections.map((section, index) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            aria-current={index === view.index ? "page" : undefined}
            onClick={(event) => {
              if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              navigate(index, "index");
            }}
            className="section-link flex min-h-11 items-center pr-2 text-sm text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
          >
            {section.label}
          </a>
        ))}
      </nav>

      {cue && adjacent && (
        <button
          type="button"
          data-direction={cue.direction}
          aria-label={`${cue.direction === 1 ? "Next" : "Previous"} section: ${adjacent.label}`}
          onClick={() => navigate(
            view.index + cue.direction,
            "index",
            cue.direction === 1 ? 0 : "end",
          )}
          className="boundary-bar fixed left-1/2 z-40 h-10 w-44 -translate-x-1/2 cursor-pointer appearance-none border-0 bg-transparent p-0"
        >
          <span
            aria-hidden="true"
            className="boundary-bar-track block h-1 w-full overflow-hidden rounded-full bg-[var(--track)]"
          >
            <span
              className="block h-full rounded-full bg-[var(--foreground)] transition-[width] duration-100 ease-out"
              style={{ width: `${Math.round(cue.progress * 100)}%` }}
            />
          </span>
        </button>
      )}
    </div>
  );
}
