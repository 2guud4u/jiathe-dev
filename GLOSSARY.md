# Glossary

## Notes

Domain for the private notes board (notes.jiathe.dev).

### Note
A single unit of note-taking: a title plus a Markdown body. The atomic thing a user writes.

### Stack
A named grouping of Notes. A Note may belong to any number of Stacks (many-to-many); a Note with no Stack is **Unstacked**. Stacks never contain Notes that are Archived.

### Primary Stack
The first Stack a Note joined. It alone determines the Note's sticky color. Reordering a Note's Stacks reassigns the Primary Stack and therefore the color.

### Sticky Color
One of a fixed palette of pastel sticky-note colors. A Note displays its Primary Stack's Sticky Color; a Note never picks its own color.

### Board
The main view: all active Notes on one grid in a single manual global order (drag to reorder; filtered views preserve that relative order). Stack chips filter the Board — selecting a Stack shows ONLY Notes in that Stack (AND logic across multi-stack notes); chips for Stacks whose Notes are all archived still appear. Not organized into Stack sections.

### Archive
The restorable resting place for Notes the user is finished with. An Archived Note leaves the Board, can be viewed and unarchived back into its Stacks. Notes are never hard-deleted; Archiving is the only removal.

## Portfolio

The personal portfolio presents projects, education, work, and personal information.

### Language

**Section Page**:
A self-contained part of the portfolio shown on its own screen in the desktop pager: Personal projects, Hackathons, Education, Work, or About me. On small screens these are sections of one Long Scroll document instead.
_Avoid_: Project tab, website route

**Long Scroll**:
The small-screen presentation below lg: one scrollable document containing the introduction and every Section in order, with no section index or boundary bar.
_Avoid_: Continuous document (desktop), infinite scrolling

**Boundary Paging**:
Desktop-only navigation between adjacent Section Pages by scrolling beyond the beginning or end of the current page's content.
_Avoid_: Infinite scrolling, Long Scroll

**Boundary Bar**:
The tiny clickable meter at the viewport edge that appears at a Section Page's start or end. Continuing outward input fills it with damped resistance; a full bar or a click performs Boundary Paging.
_Avoid_: Boundary Cue, Loading indicator, Progress bar

**Index Jump**:
Direct navigation to a Section Page selected from the floating section index.
_Avoid_: Boundary Paging
