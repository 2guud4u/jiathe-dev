# Section-page navigation

## Pages and layout

The portfolio has five section pages, in order: Personal projects, Hackathons, Education, Work, and About me. The first page, Personal projects, shows the introduction above its heading and cards; the other pages begin at their heading. The introduction scrolls with its page.

Cards keep their centered responsive layout, without a reserved navigation gutter: one column on phones and three from the small-screen breakpoint.

## Boundary paging

Scroll normally through a page. At the start or end, a tiny clickable bar appears at that viewport edge. Further outward input pulls the page slightly against the push and fills the bar with damped resistance: each additional input adds less, and stopping lets the progress decay back to zero. A full bar changes pages; clicking the bar jumps immediately like an index selection.

- Downward paging enters the next page at its top.
- Upward paging enters the previous page at its bottom.
- The scroll that reaches the edge counts toward the bar; one continuous gesture can cross.
- After a page change the triggering gesture's residual scroll velocity is reset: input is swallowed for a fixed 250ms window that discarded input cannot extend, so fresh scrolling resumes even mid-stream. A new touch ends the window early.
- Reversing direction, scrolling away from the edge, or stopping cancels and decays the bar.
- A page that fits on screen still accepts outward scrolling to change pages.
- The sequence stops at the first and last pages, without wrapping.
- The bar names the adjacent section only to screen readers; it shows no visible text.
- Page changes use a brief directional vertical slide; reduced motion removes the slide and the page pull but keeps the bar and instant transitions.

## Index jumps and history

The section index is transparent text over the page, without a panel, backdrop, border, shadow, or markers. On phones and other narrow screens it appears during scrolling and disappears completely after two idle seconds; hidden navigation does not block cards beneath it. From the extra-large breakpoint, where the index clears the centered column, it stays visible. The current section is larger and bold; keyboard focus and touch interaction keep the links usable.

Selecting an index link opens that page at its top and adds a browser-history entry. Boundary paging updates the current fragment without adding an entry. Direct fragments such as `#hackathons` and `#work` open their section page without a full-page reload. Browser Back and Forward restore the recorded visit's reading position rather than the directional paging arrival.

## Scroll controls

No scrollbar is shown. Scrolling remains available through wheel, trackpad, touch, and keyboard input. Arrow keys, Page Up/Down, Space, Home, and End move within the current page; the floating index provides direct keyboard-accessible page navigation.

## Verification targets

Verify long and short pages, forward/backward boundary paging, threshold cancellation, momentum locking, first/last page limits, direct links, index-history behavior, reading-position restoration, real touch input, hidden scrollbars, keyboard control, both themes, responsive card widths, and reduced motion.
