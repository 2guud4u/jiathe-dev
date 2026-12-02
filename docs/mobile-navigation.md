# Mobile section navigation

## Layout

Projects, Education, Work, and About me form one continuous page. A fixed left rail tracks the section whose heading has crossed the upper third of the viewport. Reaching the end selects the final section even when it is short.

On phones and touch tablets, the rail rests as small markers. Scrolling reveals its labels until two seconds after scrolling stops. Touching, keyboard focus, and pointer hover keep labels visible. Markers remain visible beside the labels. The current section has a larger, bold label and a stronger marker. Selecting a link scrolls to that section and supports a direct URL fragment.

With a mouse or trackpad, rail labels stay visible even in a narrow window. Content reserves a left gutter below the desktop breakpoint so neither labels nor markers cover cards. Personal / Hackathons remain category tabs inside Projects, with arrow-key, Home, and End navigation. Reduced-motion preferences disable smooth scrolling and rail fades.

## Primary-source guidance

- [Material Design: navigation bars](https://m3.material.io/components/navigation-bar/guidelines) recommends bottom navigation for three to five main destinations on mobile or tablet, with a label and icon per destination and one destination active.
- [Material Design: tabs](https://m3.material.io/components/tabs/guidelines) says tabs group related content at the same hierarchy level. Secondary tabs belong within a content area to establish hierarchy.

These are application design guidelines, not a requirement that every portfolio use bottom navigation. A bottom bar was considered, but a scroll-following left rail retains this site's existing desktop navigation style while allowing uninterrupted reading.

## Verification targets

Check narrow phones, both themes, long sections scrolled to the end, Projects category switching, keyboard focus, direct section links, and reduced-motion preferences.
