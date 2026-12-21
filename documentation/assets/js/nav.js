/*
 * Navigation structure of the documentation website (single source of truth for
 * the Sidebar, Breadcrumb and Previous/Next links).
 *
 * FORMAT
 *   window.BUI_DOCS_NAV = [ { title: 'Section', items: [ item, item, ... ] }, ... ];
 *   item = 'Title'                         -> disabled placeholder (no page yet)
 *        | { title: 'Title' }              -> disabled placeholder
 *        | { title: 'Title', href: '...' } -> active link
 *
 * HREF RULES
 *   - `href` is relative to the SITE ROOT (the folder that contains index.html).
 *   - No leading slash, no "../", no protocol: the site is served from the
 *     sub-path /Baset-UI/ on GitHub Pages and may be opened from file://.
 *   - docs.js prefixes the site root, so one value works from any page depth.
 *   - Pages live in the folder that matches their Sidebar section (ARCHITECTURE.md).
 *
 * TO ACTIVATE A PAGE
 *   1. Create the page from instructions/templates/DOC_PAGE_TEMPLATE.html.
 *   2. Replace the item string with an object, for example:
 *        'Button'  ->  { title: 'Button', href: 'documentation/components/button.html' }
 *   3. Edit nothing else: order here = Sidebar order = Previous/Next order.
 *
 * See instructions/COMPONENT_DOCUMENTATION.md for the full procedure.
 */
window.BUI_DOCS_NAV = [
    { title: 'Get Started', items: [{ title: 'Introduction', href: 'documentation/getting-started/introduction.html' }, { title: 'Installation', href: 'documentation/getting-started/installation.html' }, { title: 'Quick Start', href: 'documentation/getting-started/quick-start.html' }, { title: 'Download', href: 'documentation/getting-started/download.html' }, { title: 'Browser Support', href: 'documentation/getting-started/browser-support.html' }] },
    { title: 'Layout', items: [{ title: 'Breakpoints', href: 'documentation/layout/breakpoints.html' }, { title: 'Container', href: 'documentation/layout/container.html' }, { title: 'Grid', href: 'documentation/layout/grid.html' }, { title: 'Flexbox', href: 'documentation/layout/flexbox.html' }, { title: 'Spacing', href: 'documentation/layout/spacing.html' }] },
    { title: 'Customization', items: [{ title: 'Colors', href: 'documentation/customization/colors.html' }, { title: 'Typography', href: 'documentation/customization/typography.html' }, { title: 'CSS Variables', href: 'documentation/customization/css-variables.html' }, { title: 'Themes', href: 'documentation/customization/themes.html' }, { title: 'Dark Mode', href: 'documentation/customization/dark-mode.html' }] },
    { title: 'Components', items: [{ title: 'Accordion', href: 'documentation/components/accordion.html' }, { title: 'Alert', href: 'documentation/components/alert.html' }, { title: 'Avatar', href: 'documentation/components/avatar.html' }, { title: 'Badge', href: 'documentation/components/badge.html' }, { title: 'Button', href: 'documentation/components/button.html' }, { title: 'Button Group', href: 'documentation/components/button-group.html' }, { title: 'Card', href: 'documentation/components/card.html' }, { title: 'Carousel', href: 'documentation/components/carousel.html' }, { title: 'Close Button', href: 'documentation/components/close-button.html' }, { title: 'Dialog', href: 'documentation/components/dialog.html' }, { title: 'Drawer', href: 'documentation/components/drawer.html' }, { title: 'Menu', href: 'documentation/components/menu.html' }, { title: 'Pagination', href: 'documentation/components/pagination.html' }, { title: 'Popover', href: 'documentation/components/popover.html' }, { title: 'Progress', href: 'documentation/components/progress.html' }, { title: 'List Group', href: 'documentation/components/list-group.html' }, { title: 'Tabs', href: 'documentation/components/tabs.html' }, { title: 'Toast', href: 'documentation/components/toast.html' }, { title: 'Tooltip', href: 'documentation/components/tooltip.html' }] },
    { title: 'Forms', items: [{ title: 'Form Controls', href: 'documentation/components/form-controls.html' }, { title: 'Input', href: 'documentation/components/input.html' }, { title: 'Select', href: 'documentation/components/select.html' }, { title: 'Rich Text Editor', href: 'documentation/components/rich-text-editor.html' }, { title: 'Tags Input', href: 'documentation/components/tags-input.html' }, { title: 'Advanced Select', href: 'documentation/components/advanced-select.html' }, { title: 'File Upload', href: 'documentation/components/file-upload.html' }, { title: 'Checkbox', href: 'documentation/components/checkbox.html' }, { title: 'Radio', href: 'documentation/components/radio.html' }, { title: 'Switch', href: 'documentation/components/switch.html' }, { title: 'Date Picker', href: 'documentation/components/date-picker.html' }, { title: 'Time Picker', href: 'documentation/components/time-picker.html' }] },
    { title: 'Data Display', items: [{ title: 'DataTable', href: 'documentation/components/datatable.html' }, { title: 'Charts', href: 'documentation/components/charts.html' }, { title: 'Calendar', href: 'documentation/components/calendar.html' }, { title: 'Maps', href: 'documentation/components/maps.html' }] },
    { title: 'Media', items: [{ title: 'Image Editor', href: 'documentation/components/image-editor.html' }, { title: 'Video Player', href: 'documentation/components/video-player.html' }, { title: 'QR & Barcode', href: 'documentation/components/qr-barcode.html' }] },
    { title: 'Utilities', items: [{ title: 'Display', href: 'documentation/utilities/display.html' }, { title: 'Position', href: 'documentation/utilities/position.html' }, { title: 'Overflow', href: 'documentation/utilities/overflow.html' }, { title: 'Visibility', href: 'documentation/utilities/visibility.html' }, { title: 'Borders', href: 'documentation/utilities/borders.html' }] },
    { title: 'JavaScript', items: [{ title: 'Introduction', href: 'documentation/javascript/introduction.html' }, { title: 'Initialization', href: 'documentation/javascript/initialization.html' }, { title: 'Events', href: 'documentation/javascript/events.html' }, { title: 'API Reference', href: 'documentation/javascript/api-reference.html' }] },
    { title: 'Extensions', items: [{ title: 'Overview', href: 'documentation/extensions/overview.html' }] },
    { title: 'Accessibility', items: [{ title: 'Guidelines', href: 'documentation/accessibility/guidelines.html' }, { title: 'Keyboard Navigation', href: 'documentation/accessibility/keyboard-navigation.html' }] },
    { title: 'Advanced', items: [{ title: 'RTL & LTR', href: 'documentation/advanced/rtl-ltr.html' }, { title: 'Internationalization', href: 'documentation/advanced/internationalization.html' }, { title: 'Icons', href: 'documentation/advanced/icons.html' }] },
    { title: 'Development', items: [{ title: 'Changelog', href: 'documentation/development/changelog.html' }, { title: 'Contributing', href: 'documentation/development/contributing.html' }] }
];
