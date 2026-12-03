# Mobile section navigation

## Layout

Projects, Education, Work, and About me form one continuous page. Cards use the centered content area without a navigation gutter: one column on phones and three columns from the small-screen breakpoint.

The section index floats over the page while scrolling and disappears completely two seconds after scrolling stops, including its markers. Hidden navigation does not block taps on cards underneath. Touching or keyboard-focusing the index keeps it available during interaction.

The current section has a larger, bold label. Selecting a link scrolls to that section and supports a direct URL fragment. Personal / Hackathons remain category tabs inside Projects, with arrow-key, Home, and End navigation. Reduced-motion preferences disable smooth scrolling and index fades.

## Primary-source guidance

- [Material Design: navigation bars](https://m3.material.io/components/navigation-bar/guidelines) recommends bottom navigation for three to five main destinations on mobile or tablet, with a label and icon per destination and one destination active.
- [Material Design: tabs](https://m3.material.io/components/tabs/guidelines) says tabs group related content at the same hierarchy level. Secondary tabs belong within a content area to establish hierarchy.

These are application design guidelines, not a requirement that every portfolio use bottom navigation. The floating index leaves the card layout unchanged while making section navigation available during scrolling.

## Verification targets

Check narrow phones and desktop widths, both themes, reveal and complete dismissal after a pause, taps passing through the hidden index, category switching, keyboard focus, direct section links, and reduced-motion preferences.
