<!--
DRAFT. Not for publishing yet.
The first release is ON HOLD until the design update task is finished. No version number has been chosen,
no tag has been prepared, and the version strings in the files are unchanged (0.0.0-foundation).
Delete this comment, fill in the version and the date, re-check every number against the files, and
re-run the audit before pasting this text into a GitHub Release.
-->

# Baset-UI (version to be decided)

Baset-UI is a component library written in plain CSS and JavaScript. It runs directly in the browser with no build step and no framework. Right-to-left layouts, dark mode and translations are part of the foundation, not add-ons.

## Highlights

- **No build tools.** Link `assets/css/baset-ui.css` and `assets/js/baset-ui.js`. The only global the library creates is `BUI`.
- **RTL and LTR from the start.** Logical properties and direction-aware keyboard handling.
- **Themes and dark mode.** Design tokens drive all colors. A default and an ocean theme ship today, each in light and dark.
- **Three languages.** English, Arabic and French message files with identical keys, checked by `node tests/i18n-keys.js`.
- **Icons.** 67 icons in six weights, from Phosphor Icons (MIT), delivered as a CSS-only extension.
- **Components in the Core.** Layout, utilities, Button, Badge, Avatar, Progress, Card, List Group, Alert, Toast, Dialog, Drawer, Popover, Menu, Tooltip, Tabs, Accordion, Pagination, Select (single, multiple, searchable, remote), form controls and a Range slider.
- **Extensions, loaded only where needed.** Carousel, Calendar, Date Picker and Time Picker, DataTable, Charts, Maps (Leaflet with OpenStreetMap tiles), Tags Input, File Upload, Image Editor, Rich Text Editor, Video Player controls, and QR and barcode generators.
- **Documentation.** A page for every component with a live Customize playground, plus Get Started, Accessibility and Extensions pages.
- **Examples.** Three standalone pages in `examples/`: a landing page, a support dashboard and a validated form.

## Accessibility

The target is WCAG 2.2 AA. Each component page documents its keyboard behavior and ARIA. The audit before this release found no keyboard traps, no unnamed controls and no text below the required contrast ratio across the documentation pages and examples, in both themes and both modes. See the limits below for what was not tested.

## Known limits

- Everything was tested in Chromium only. Firefox and Safari have not been tested.
- No screen reader has been used on any component.
- Touch behavior was tested by emulation only, and Windows Forced Colors by Chromium emulation only.
- Map tiles come from the public OpenStreetMap servers, which are not a guaranteed production service. Use your own tile provider for a product (the `tiles` option).
- Files are served unminified, and no CDN link exists. The decision on a minification tool is pending.
- Client-side validation (forms, file upload, rich text filtering) never replaces checks on the server.

## Third-party material

Phosphor Icons (MIT) and Leaflet 1.9.4 (BSD-2-Clause) are copied into the repository, not loaded from a network. Map tiles are loaded from OpenStreetMap at run time. Details and licenses: `THIRD_PARTY.md`.

## License

MIT, provisional. The owner has not yet confirmed the license.
