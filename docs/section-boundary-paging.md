# Section boundary paging

Research notes and design contract for replacing the boundary progress cue
with a sticky adjacent-section preview plus damped overscroll progress.
Design direction supplied by the user, 2026-12-02; example and platform
evidence gathered from primary sources. The pattern is a design choice for
this portfolio, not a pattern proven best by the sources below.

## The pattern

- Natural scroll within each section so tall content is not trapped.
- At the section edge, outward scrolling is consumed by a tiny clickable bar
  at the viewport edge (no visible words): it fills with damped gain as
  outward input continues, and 100% transitions to the adjacent section;
  stopping early decays the bar back to zero and the page eases back toward
  rest.
- Clicking the bar jumps immediately, like an index link, and pushes a
  history entry.
- Mirrored at the top of every page for backward paging; crossing upward
  enters the previous page at its bottom.

## Wheel lock starvation (the "must click to scroll again" bug)

The 2026-12-02 paging change locks all wheel input after a committed
transition and requires 240ms of complete silence before rearming
(`WHEEL_REARM_SILENCE_MS` in `components/boundary-gesture.ts`). The wheel
timestamp is refreshed by every event, including events the lock discards,
and `applyInput` swallows all wheel input while locked. A trackpad momentum
stream delivers events continuously, so the silence requirement is never
met and the lock renews itself indefinitely; a click restores scrolling only
because it interrupts the stream. Reproduced headlessly against the static
build: a 20-event, 60ms-interval stream after a committed transition left
`scrollTop` unchanged (`starvedWhileStreaming: true`), while a 500ms pause
followed by the same stream scrolled normally.

No browser specification makes 240ms a gesture boundary, and `WheelEvent`
exposes no transaction or release signal ([UI Events wheel
spec](https://w3c.github.io/uievents/split/wheel-events.html), [MDN
wheel](https://developer.mozilla.org/en-US/docs/Web/API/Element/wheel_event)),
so "exactly one transition per physical trackpad gesture" is not a promise the
event model can guarantee. The fix is to let the destination scroll
immediately and suppress only repeat page changes, with any suppression window
bounded so discarded input can never extend it.

## Example evidence

- Swiper's documented `resistance` applies only outside the bounds of the
  whole non-looping slider, not between every pair of slides: the resistance
  power curve is applied when the computed translate passes `minTranslate()` /
  `maxTranslate()`, which bound the entire snap grid. A per-section boundary
  pull is therefore a custom contract, not Swiper's built-in behavior
  ([Swiper API](https://swiperjs.com/swiper-api#param-resistance); source at
  pinned commit `3b2b85f904789b14628f65c89edb4991c3bf5859`).
- Swiper's release snapping uses duration/distance ratios
  (`longSwipesRatio`, default 0.5), not a resistance meter
  ([Swiper API](https://swiperjs.com/swiper-api#param-longswipesratio)).
- A commercial Framer component, [Next Page On
  Scroll](https://www.framer.com/marketplace/components/next-page-on-scroll/),
  ships the same proposed product pattern: reaching the page bottom turns
  further scrolling into a scroll-driven gateway to the next destination, with
  "Dynamic Progress Indicators — Interactive circle and bar animations that
  display scroll completion" (first-party listing, inspected 2026-12-02;
  behavior not exercised live).
- `touch-action` is decided at gesture start; a gesture that began as native
  scrolling cannot be handed to custom pointer handling when it reaches the
  edge ([MDN touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action)).
  Wheel interception at the boundary has no such problem because wheel input
  is delivered as discrete cancelable events.
- Native `scrollTop` clamps at 0 in Chrome/Firefox; Safari-only beyond-bounds
  values cannot serve as a cross-browser overscroll meter
  ([MDN scrollTop](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollTop)).
  Boundary progress must come from the controller's own accumulated deltas.
- CSS `overscroll-behavior` controls chaining/bounce only; it implements no
  preview, threshold, or page change
  [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overscroll-behavior),
  [spec](https://drafts.csswg.org/css-scroll-snap-1/#overscroll-behavior)).
- `scrollend` does not fire when the position never changes — exactly the
  clamped-boundary case — so it cannot detect boundary-push completion
  ([MDN scrollend](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollend_event)).

## Interaction contract (settled decisions)

- The scroll that reaches the boundary contributes its excess to the bar; one
  continuous gesture can cross.
- Damping: sub-linear gain (each pixel adds less as the bar fills) plus time
  decay when input stops; the page also eases back toward rest.
- The page itself moves with the push (elastic page pull alongside the
  preview and bar), matching the chosen "elastic page + preview" direction.
- After a page change the new page comes to rest at zero velocity: the
  crossing gesture's residual stream is dropped while it keeps arriving
  (that drop IS the stopping point — the destination never flings), and
  scrolling resumes with the next deliberate gesture — after GESTURE_GAP_MS
  of wheel/keyboard silence, or on the next touchstart. A hard cap
  (REST_MAX_MS) releases the page even mid-stream so no input source can be
  starved indefinitely. This replaces the earlier fixed 250ms swallow.
- Preview clicks behave like index clicks: immediate navigation plus a history
  entry.
- Backward paging mirrors the pattern at the top; the sequence still stops at
  the first and last pages without wrapping.
- Reduced motion: the bar remains, transitions become instant, the
  page does not pull; keyboard input fills the meter like wheel does.
- The section index stays transparent text; scrollbars stay hidden.

## Boundary affordance (settled in round 3)

- A tiny bar at the viewport edge only — no visible words. It is the preview
  and the meter in one: at the boundary it appears, fills with damped gain as
  outward input continues, and is clickable to jump immediately (history
  entry, like an index click). It gets a screen-reader accessible name
  ("Next section: Education") even without visible text.
- Appears only while a boundary push is active.
- Velocity reset after a page change: the destination rests at zero
  velocity while the crossing gesture's stream keeps arriving; the next
  deliberate gesture scrolls (gap for wheel/keyboard, touchstart for touch),
  with REST_MAX_MS as an anti-starvation cap.
