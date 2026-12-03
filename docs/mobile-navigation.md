# Section-page navigation

## Pages and layout

The portfolio has five section pages, in order: Personal projects, Hackathons, Education, Work, and About me. Only the current page is shown. Each page repeats the full introduction above its heading and cards.

Cards keep their centered responsive layout, without a reserved navigation gutter: one column on phones and three from the small-screen breakpoint.

## Boundary paging

Scroll normally through a page. At the start or end, a small additional outward push reveals a boundary cue naming the adjacent page and then changes pages.

- Downward paging enters the next page at its top.
- Upward paging enters the previous page at its bottom.
- One gesture can change pages only once; remaining momentum is ignored. Wheel input rearms after a brief quiet gap.
- Reversing direction or abandoning a partial push cancels the cue.
- A page that fits on screen still accepts outward scrolling to change pages.
- The sequence stops at the first and last pages, without wrapping.
- Page changes use a brief directional vertical slide; reduced motion disables it.

## Index jumps and history

The section index is transparent text over the page, without a panel, backdrop, border, shadow, or markers. It appears during scrolling and disappears completely after two idle seconds. Hidden navigation does not block cards beneath it. The current section is larger and bold; keyboard focus and touch interaction keep the links usable.

Selecting an index link opens that page at its top and adds a browser-history entry. Boundary paging updates the current fragment without adding an entry. Direct fragments such as `#hackathons` and `#work` open their section page without a full-page reload. Browser Back and Forward restore the recorded visit's reading position rather than the directional paging arrival.

## Scroll controls

No scrollbar is shown. Scrolling remains available through wheel, trackpad, touch, and keyboard input. Arrow keys, Page Up/Down, Space, Home, and End move within the current page; the floating index provides direct keyboard-accessible page navigation.

## Verification targets

Verify long and short pages, forward/backward boundary paging, threshold cancellation, momentum locking, first/last page limits, direct links, index-history behavior, reading-position restoration, real touch input, hidden scrollbars, keyboard control, both themes, responsive card widths, and reduced motion.
