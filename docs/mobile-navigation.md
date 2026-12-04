# Section navigation

## Modes

At 64rem (lg) and wider, the portfolio is a desktop pager: five Section Pages — Personal projects, Hackathons, Education, Work, About me — shown one at a time. Below 64rem, it is one long scrollable document: the introduction, then every section with its heading, in order. Crossing the breakpoint live (resize or rotate) switches modes and keeps the section being read: entering desktop opens it as its page; entering mobile resumes the document near it.

The introduction (with the draggable hua) appears above the first section — the Personal projects page on desktop, the top of the document on mobile.

Cards keep their centered responsive layout, without a reserved navigation gutter: one column on phones and three from the small-screen breakpoint.

## Boundary paging (desktop only)

Scroll normally through a page. At the start or end, a tiny clickable bar appears at that viewport edge. Further outward input pulls the page slightly against the push and fills the bar with damped resistance: each additional input adds less, and stopping lets the progress decay back to zero. A full bar changes pages; clicking the bar jumps immediately like an index selection.

- Downward paging enters the next page at its top.
- Upward paging enters the previous page at its bottom.
- The scroll that reaches the edge counts toward the bar; one continuous gesture can cross.
- Landing is a hard stop: after a page change the new page rests at zero scroll velocity. The crossing gesture's residual input is dropped while it keeps arriving, so the page never flings; scrolling resumes with the next deliberate gesture — after a quiet gap for wheel/keyboard, or on the next touchstart. A hard time cap guarantees the page is never starved even by a never-ending stream.
- Reversing direction, scrolling away from the edge, or stopping cancels and decays the bar.
- A page that fits on screen still accepts outward scrolling to change pages.
- The sequence stops at the first and last pages, without wrapping.
- The bar names the adjacent section only to screen readers; it shows no visible text.
- Boundary paging starts as soon as the push completes and eases the next page into place with a 400 ms directional slide. Reduced motion removes the slide and page pull but keeps the bar and instant transitions.

## Section index and history

On desktop the section index is transparent text over the page, without a panel, backdrop, border, shadow, or markers. From the extra-large breakpoint, where it clears the centered column, it stays visible; between lg and xl it appears during scrolling and disappears after two idle seconds. The current section is larger and bold; keyboard focus keeps the links usable. Selecting an index link opens that page at its top and adds a browser-history entry. Boundary paging updates the current fragment without adding an entry. Direct fragments such as `#hackathons` and `#work` open their section page without a full-page reload. Browser Back and Forward restore the recorded visit's reading position rather than the directional paging arrival.

On mobile there is no section index and no boundary bar. The page behaves like a plain document: fragments scroll to their section heading, and the browser's native scroll restoration and Back/Forward handle history.

## Scroll controls

No scrollbar is shown in either mode. Scrolling remains available through wheel, trackpad, touch, and keyboard input. On desktop, arrow keys, Page Up/Down, Space, Home, and End move within the current page, and the index provides keyboard-accessible page navigation.

## Verification targets

Desktop: long and short pages, forward/backward boundary paging, bar decay, velocity reset after a page change, first/last page limits, direct links, index-history behavior, reading-position restoration, hidden scrollbars, keyboard control, both themes, card widths, reduced motion. Mobile: one long document with all five sections and no index or bar, fragment scrolling, native history, live mode switching across the breakpoint.
