# Reader interaction corrections

6 December 2026. Follow-up to Corey's eight screenshots; issue #82. This records the local review, not a production deployment.

## Corrected behavior

- Verse selection is explicit reader state, so opening Notes marks the entire verse immediately. Saved highlight colors retain their own background. Wrapped lines use cloned decorations. Hash targets no longer add a second colored halo.
- Translation, verse, comparison translation, and typeface share an anchored selection control. It supports arrow keys, Home/End, typing a label, Enter/Space, Escape, Tab, and click-away dismissal. Escape closes a nested menu before its containing study panel.
- Overview, the selected word’s language, and Notes are visible buttons. In Daniel 2:4, selecting “answered” shows Hebrew and “O king” shows Aramaic. More opens References, Commentary, Places, and Art. Back to Overview restores the previous position and focused control. Editions without aligned study tools still open Notes only.
- On phones, swipe up on the handle to expand the panel. Swipe down to return to half height, then down again to dismiss. The handle and arrow button also toggle the size. Check that focusing the note expands the sheet and that Save note remains reachable with the keyboard open.
- Choose a verse number, then Save. Bookmark saves the verse in the current edition; a named collection groups related study items. The View link opens that collection in the library. The chapter’s note and trail counts reveal their links on demand.
- Passage selection changes between book search and a chapter grid inside one popover. There is no native book select overlaid on a second panel.
- Popovers reposition after content/trigger resizing, viewport resizing, or scrolling. Menus choose the available space above or below their trigger.
- Appearance typeface and size controls align to the same column. Theme selection stays within the swatch border. Search uses a contained, subtle focus treatment; keyboard focus remains visible.
- The tour links directly to books, a BSB study passage, the library, plans, the plan builder, and offline settings.
- Book navigation and study occupy animated grid columns (rows on phones). Closed panes become inert immediately. Hover, press, menu, book-expansion, and tour-step feedback respects reduced motion.

## Direct browser checks

Chrome for Testing was used with real screenshots at desktop width and a 320 CSS-pixel responsive viewport. Light and Dark were checked. These are desktop browser responsive checks, not physical-device tests.

- Reproduced the public John 3 Notes selection problem before editing.
- Selected John 3:2 in the updated reader; its wrapped lines received the selection background.
- Opened the translation list in Dark. Arrow Down and Enter changed BSB to WEB and navigated to the correct edition.
- Opened the chapter picker, changed to book search, typed `1 Thess`, selected the result, and navigated to 1 Thessalonians 1. Full names were readable in the picker; the 320-pixel navbar used `1 Thess 1` without overlap.
- Opened appearance in Dark, changed to Light, and opened the typeface list. The nested list remained inside the viewport. Escape closed the typeface list, then the appearance panel, returning focus to the trigger.
- Opened the book sidebar; the reader occupied the remaining width. Current book/chapter, expansion chevrons, and chapter links were visible.
- Restarted the tour, checked its word-study/library/plan links, and used “Build a plan” to reach `/plans/new`.
- At 320 pixels, selected 1 Thessalonians 1:2; the Notes controls fit in the lower pane while the selected verse remained visible above.
- Saved a gold highlight, reloaded, and observed the color on the passage. This was local QA data.
- Cmd+K focused the sidebar search input at phone width with the revised border/ring.

Browser inspection exposed an aria-hidden/focus warning during sidebar dismissal. The redundant aria-hidden attributes were removed; inert supplies the closed-pane accessibility behavior. Existing development-mode framework messages and form-audit suggestions are not claimed as production console results.

## Validation and limits

Run ESLint, TypeScript, formatting, the web test suite, and the complete CI build on the final changes. Native app behavior, physical touch devices, and final logo approval are outside this correction. The current production identity remains unchanged.

## Final browser follow-up

Safari screenshots confirmed the full John 3:2 selection and the revised Notes controls, including a custom verse list with inset chevrons and option padding. Its keyboard retest was inconclusive because another automation session changed the active Safari window. No Safari keyboard pass is claimed.

The combobox now explicitly focuses its trigger on a pointer click, matching its keyboard/aria-activedescendant model on browsers that do not focus clicked buttons. The platform distinction is documented by [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button#clicking_and_focus).

The browser also exposed Next's smooth-scroll routing warning. The root html element now declares the existing behavior with `data-scroll-behavior="smooth"`, following the installed Next guide, so route resets can bypass smooth scrolling. In-page scrolling and reduced-motion CSS remain supported.

The final logo comparison was opened and visually confirmed in regular Chrome. Concept selection remains a separate review from production release approval.
