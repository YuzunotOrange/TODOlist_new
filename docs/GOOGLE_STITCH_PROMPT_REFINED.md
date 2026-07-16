# Google Stitch refined prompt

Create high-fidelity source states for TO DONE, a tactile receipt-and-ledger task planning app.

## Visual Identity

- warm gallery-white background
- receipt-white thermal paper (`#fdf8f7`)
- ink black (`#2b2622`)
- image-backed brushed silver trays from `public/tray.png`, with CSS mask edge fades and drop shadow
- visible under-tray filed receipt stacks
- red manual APPROVED stamp ink
- orange automatic APPROVED stamp ink
- heavy compact sans-serif brand headers
- Courier Prime-style monospaced labels and receipt text
- sharp paper corners, dotted separators, subtle paper grain, realistic contact shadows

Do not use needles, piercing, spikes, spindle metaphors, glossy 3D styling, gradients as the main visual idea, rounded SaaS cards, glassmorphism, colorful badges, or generic dashboard panels.

Do not draw the metal tray texture purely with CSS. The tray surface should come from the PNG asset, while the dark printer/slot detail is a separate CSS-styled layer.

## Required Source States

1. `desktop-primary.png` - desktop Today staging with silver tray, active editable receipt, future list stack, and latest approved receipt peeking from the under-tray filed stack.
2. `desktop-archive.png` - Archive month sheet, tray/work area, filed archive stack, and floating receipt behavior.
3. `desktop-overview.png` - active Today list, future lists, and filed records shown in the order Today active list, future lists, approved filed receipt under tray.
4. `desktop-roadmap.png` - Roadmap ledger spread.
5. `desktop-profile.png` - Profile Personal Registry and Preferences papers.
6. `mobile-today.png` - smartphone Today with tray, active receipt, future list stack, and visible under-tray filed receipt.
7. `mobile-overview.png` - smartphone overview state after approval.
8. `mobile-roadmap.png` - smartphone one-page roadmap.
9. `login.png` - authentication receipt and tray.

## Approval Motion States

1. Active editable receipt on tray.
2. Manual red stamp contacting receipt.
3. Automatic orange stamp contacting receipt.
4. Receipt lifted above tray with separated shadow.
5. Receipt sliding downward into the under-tray filed stack.
6. Receipt tucked into the filed stack, with paper edge still visible.
7. Final state with latest approved receipt peeking under tray and older same-day receipts available only through Archive.

Multiple deferred approvals should appear as a compact two/three-layer bundle that slides and tucks once.

## Archive Motion States

- Month selector focuses selected date.
- Filed archive stack loosens the selected historical receipt.
- Historical receipt floats centered for read-only inspection and never lands on the tray.
- Two historical receipts may float left/right.
- Returning a receipt places it back into the filed archive stack.

## Responsive Rules

- Desktop keeps camera fixed and moves objects.
- Smartphone uses compact object stations for Month, tray, filed archive stack, Roadmap, and Profile.
- iPad follows smartphone separation with calmer movement.

## Output Notes

Provide visual source states only, not new product features. Preserve existing navigation labels and object scale from the repository references.
