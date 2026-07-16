# Google Stitch prompt

TO DONE uses a tactile physical-object design: warm gallery-white background, receipt-white thermal paper (`#fdf8f7`), ink black (`#2b2622`), image-backed brushed silver trays from `public/tray.png`, visible under-tray filed receipt stacks, subtle paper grain, realistic soft shadows, Courier Prime-style monospaced data, and compact heavy sans-serif brand headers. Manual APPROVED stamps are red. Automatic APPROVED stamps are orange. Shapes are sharp and separators are dotted. Avoid generic SaaS cards, rounded panels, gradients, glassmorphism, colorful badges, glossy 3D styling, needles, piercing, or spike metaphors.

Generate source states for these layouts:

1. Today before approval: active editable receipt on the silver tray.
2. Manual approval impact: red physical APPROVED stamp touching receipt.
3. Automatic approval impact: orange physical APPROVED stamp touching receipt.
4. Receipt lifted above tray with realistic separated shadow.
5. Receipt sliding downward from tray toward the visible under-tray filed stack.
6. Receipt settled into the under-tray filed stack, with only the latest same-day approved receipt visibly peeking out.
7. Two/three-layer pending bundle sliding into the filed stack.
8. Archive Month-focused view with filed archive stack.
9. One historical receipt removed from the filed archive stack and floating centered for read-only inspection; do not place it on the tray.
10. Two historical receipts floating left/right.
11. Future receipt raised for direct editing above the chronological tray stack, with Today remaining the highest-priority sheet.
12. Roadmap ledger page at page-turn start, midpoint, and final state.
13. Profile Personal Registry receipt with Preferences paper peeking behind and a modal overlay state.
14. Reduced-motion final states for approval, archive selection, future selection, roadmap page change, and profile overlay.

Responsive requirements:

- Desktop: fixed camera, visible left sidebar with TODAY, ARCHIVE, ROADMAP, PROFILE, + TASK, APPROVE, and SIGN OUT. Objects move within a large stage.
- Smartphone: collapsible navigation; APPROVE becomes a stamp icon. Today displays tray, active receipt, future list stack, and the visible under-tray filed receipt. Archive uses Month, tray, and filed archive stack viewpoints. Roadmap shows one page.
- iPad follows smartphone object separation with calmer motion.

Also provide a compact design-token summary for colors, typography, spacing, paper shadows, image-backed tray surface, CSS mask edge fades, tray drop shadow, stamp ink, filed stack depth, and object depth. Do not provide new feature proposals.
