# TO DONE — Tactile Registry design system

## Identity

The interface feels like honest physical objects staged on a quiet surface: thermal paper, brushed metal trays, a steel spindle, ink stamps, and a heavy archival ledger. The object metaphor is functional, not decorative.

## Tokens

- Ink Black: `#2b2622`
- Receipt White: `#fdf8f7`
- Manual APPROVED: red stamp ink
- Automatic APPROVED: orange stamp ink
- Background: warm gallery white, never cool blue-white
- Metal: neutral brushed silver with restrained realistic highlights

Use Courier Prime or a close monospaced fallback for data, timestamps, labels, and receipt content. Use compact heavy sans serif with generous tracking for brand headers.

Use sharp paper corners, heavy rectangular black actions, dotted/perforated separators, subtle paper grain, thermal-print imperfection, and realistic contact shadows. Do not use rounded SaaS cards, glassmorphism, colorful badges, or generic dashboard panels.

## Object language

- Silver tray: active/current/future work.
- Spindle: finalized historical record.
- Floating receipt: history temporarily removed for inspection.
- Red stamp: user-finalized record.
- Orange stamp: system-finalized record.
- Ledger page: directly editable long-term record.

## Responsive composition

Desktop uses a fixed camera and moves objects. The left navigation stays visible.

Smartphone moves the viewpoint between object stations. Today contains only tray and active receipt. Archive travels among Month, tray, and spindle. Roadmap shows one ledger page.

iPad follows the smartphone object separation and one-page Roadmap, with shorter and subtler viewpoint movement. Navigation is collapsible.

Never shrink the whole desktop scene to fit a small screen. Preserve receipt readability and recompose objects.

## Accessibility

Maintain contrast, visible keyboard focus, semantic labels, conventional hit targets, safe areas, and touch targets. Stamp color cannot be the only indication of manual versus automatic approval.

